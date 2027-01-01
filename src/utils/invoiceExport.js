import { getFontEmbedCSS, toBlob } from "html-to-image";

const TRANSPARENT_1X1_PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

const MAX_QR_CACHE_ENTRIES = 150;
const qrDataUrlCache = new Map();
let cachedFontCssPromise = null;

export const sanitizeInvoiceFilePart = (value, fallback = "Phiếu") => {
  const cleaned = String(value || "")
    .trim()
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, "_");
  return cleaned || fallback;
};

export const copyBlobToClipboard = async (blobPromiseFactory) => {
  if (!navigator.clipboard || typeof ClipboardItem === "undefined") {
    throw new Error("Clipboard image API unsupported");
  }
  const blobPromise = Promise.resolve().then(blobPromiseFactory);
  try {
    await navigator.clipboard.write([
      new ClipboardItem({
        "image/png": blobPromise,
      }),
    ]);
  } catch (err) {
    if (err instanceof TypeError) {
      const blob = await blobPromise;
      await navigator.clipboard.write([
        new ClipboardItem({
          [blob.type || "image/png"]: blob,
        }),
      ]);
      return;
    }
    throw err;
  }
};

/**
 * Chuẩn hóa URL img.vietqr.io cũ (.png / .jpg) sang .svg để tránh lỗi HTTP 301 thiếu CORS header.
 */
export const normalizeVietQrImageUrl = (url) => {
  if (!url || typeof url !== "string") return "";
  if (url.includes("img.vietqr.io/image/")) {
    return url.replace(/\.(png|jpe?g)(\?|$)/i, ".svg$2");
  }
  return url;
};

const blobToRawDataUrl = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const raw = typeof reader.result === "string" ? reader.result : "";
      resolve(raw.replace(/^data:image\/svg\+xml[^,]*;base64,/, "data:image/svg+xml;base64,"));
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

/**
 * Tải ảnh QR từ xa qua CORS và chuyển thành data:image/png sắc nét.
 * Cache theo đúng toàn bộ URL (bao gồm ?amount=...&addInfo=...) để không bị trùng QR giữa các phòng.
 */
export const fetchExternalImageAsPngDataUrl = async (rawUrl) => {
  const targetUrl = normalizeVietQrImageUrl(rawUrl);
  if (!targetUrl || targetUrl.startsWith("data:")) {
    return targetUrl || "";
  }

  if (qrDataUrlCache.has(targetUrl)) {
    return qrDataUrlCache.get(targetUrl);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(targetUrl, {
      mode: "cors",
      credentials: "omit",
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} when fetching ${targetUrl}`);
    }

    const blob = await res.blob();
    let pngDataUrl = "";
    let objectUrl = "";
    const isJsdom =
      typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent || "");

    try {
      if (isJsdom) {
        throw new Error("Skip canvas rasterization in jsdom");
      }
      objectUrl = URL.createObjectURL(blob);
      pngDataUrl = await new Promise((resolve, reject) => {
        const img = new Image();
        const decodeTimer = setTimeout(() => {
          reject(new Error("Timed out decoding QR image blob"));
        }, 2500);
        img.onload = () => {
          clearTimeout(decodeTimer);
          try {
            const width = Math.max(img.naturalWidth || 540, 540);
            const height = Math.max(img.naturalHeight || 640, 640);
            const canvas = document.createElement("canvas");
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext("2d");
            if (!ctx) {
              reject(new Error("Canvas 2D context unavailable"));
              return;
            }
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, width, height);
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL("image/png"));
          } catch (canvasErr) {
            reject(canvasErr);
          }
        };
        img.onerror = () => {
          clearTimeout(decodeTimer);
          reject(new Error("Failed to decode QR image blob"));
        };
        img.src = objectUrl;
      });
    } catch {
      pngDataUrl = await blobToRawDataUrl(blob);
    } finally {
      if (objectUrl && typeof URL.revokeObjectURL === "function") {
        URL.revokeObjectURL(objectUrl);
      }
    }

    if (pngDataUrl) {
      if (qrDataUrlCache.size >= MAX_QR_CACHE_ENTRIES) {
        const oldestKey = qrDataUrlCache.keys().next().value;
        qrDataUrlCache.delete(oldestKey);
      }
      qrDataUrlCache.set(targetUrl, pngDataUrl);
    }

    return pngDataUrl || TRANSPARENT_1X1_PNG;
  } catch (err) {
    console.warn("Không thể tải trước ảnh QR để nhúng:", err);
    return TRANSPARENT_1X1_PNG;
  } finally {
    clearTimeout(timeoutId);
  }
};

const getResolvedFontEmbedCSS = async (node) => {
  if (!cachedFontCssPromise) {
    cachedFontCssPromise = getFontEmbedCSS(node).catch((err) => {
      console.warn("Bỏ qua nhúng webfont khi xuất ảnh:", err);
      return "";
    });
  }
  return cachedFontCssPromise;
};

const waitForImgElement = (img, timeoutMs = 6000) => {
  if (img.complete && img.naturalWidth > 0) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      img.removeEventListener("load", done);
      img.removeEventListener("error", done);
      resolve();
    };
    const timer = setTimeout(done, timeoutMs);
    img.addEventListener("load", done, { once: true });
    img.addEventListener("error", done, { once: true });
  });
};

/**
 * Đợi vùng DOM phiếu thu mount xong và toàn bộ ảnh bên trong sẵn sàng.
 */
export const waitForNodeAndImages = async (getNode) => {
  let node = null;
  for (let i = 0; i < 30; i++) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
    node = getNode();
    if (node) break;
  }
  if (!node) return null;

  await new Promise((resolve) => requestAnimationFrame(resolve));

  if (typeof document !== "undefined" && document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready.catch(() => {}),
      new Promise((resolve) => setTimeout(resolve, 2000)),
    ]);
  }

  const images = Array.from(node.querySelectorAll("img"));
  await Promise.all(images.map((img) => waitForImgElement(img)));
  return node;
};

/**
 * Chụp một node DOM phiếu thu thành PNG Blob ổn định trên mọi trình duyệt:
 * - Tự nhúng trước ảnh VietQR từ xa thành data:image/png (tránh lỗi CORS 301 & lỗi cache trùng URL của html-to-image).
 * - Tái sử dụng font CSS đã cache và tự fallback nếu trình duyệt chặn đọc stylesheet ngoài.
 */
export const captureInvoiceBlob = async (node, { pixelRatio = 3 } = {}) => {
  if (!node) {
    throw new Error("Không tìm thấy vùng tạo ảnh hóa đơn");
  }

  const externalImgs = Array.from(node.querySelectorAll("img")).filter((img) => {
    const src = img.getAttribute("src") || "";
    return /^https?:\/\//i.test(src);
  });

  const originalAttrs = [];

  try {
    if (externalImgs.length > 0) {
      await Promise.all(
        externalImgs.map(async (img) => {
          const originalSrc = img.getAttribute("src") || "";
          const originalCrossOrigin = img.getAttribute("crossorigin");
          const inlinedDataUrl = await fetchExternalImageAsPngDataUrl(originalSrc);
          if (inlinedDataUrl) {
            originalAttrs.push({ img, originalSrc, originalCrossOrigin });
            img.removeAttribute("crossorigin");
            img.setAttribute("src", inlinedDataUrl);
            await waitForImgElement(img, 3000);
          }
        })
      );
    }

    const fontEmbedCSS = await getResolvedFontEmbedCSS(node);
    const baseOptions = {
      pixelRatio,
      backgroundColor: "#ffffff",
      cacheBust: false,
      includeQueryParams: true,
      imagePlaceholder: TRANSPARENT_1X1_PNG,
      onImageErrorHandler: () => true,
    };

    let blob = null;
    try {
      blob = await toBlob(
        node,
        fontEmbedCSS ? { ...baseOptions, fontEmbedCSS } : { ...baseOptions, skipFonts: true }
      );
    } catch (firstErr) {
      console.warn("Thử xuất lại ảnh hóa đơn ở chế độ skipFonts:", firstErr);
      blob = await toBlob(node, { ...baseOptions, skipFonts: true });
    }

    if (!blob) {
      throw new Error("Không thể khởi tạo dữ liệu ảnh PNG từ phiếu thu");
    }
    return blob;
  } finally {
    originalAttrs.forEach(({ img, originalSrc, originalCrossOrigin }) => {
      if (originalCrossOrigin !== null) {
        img.setAttribute("crossorigin", originalCrossOrigin);
      } else {
        img.removeAttribute("crossorigin");
      }
      img.setAttribute("src", originalSrc);
    });
  }
};
