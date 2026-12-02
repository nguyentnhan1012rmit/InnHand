import React, { useRef, useState } from "react";
import { toBlob } from "html-to-image";
import { saveAs } from "file-saver";
import InvoiceImagePreview from "./InvoiceImagePreview";
import { toast } from "react-toastify";

const waitForNodeAndImages = async (getNode) => {
  let node = null;
  for (let i = 0; i < 30; i++) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
    node = getNode();
    if (node) break;
  }
  if (!node) return null;

  await new Promise((resolve) => requestAnimationFrame(resolve));

  const images = Array.from(node.querySelectorAll("img"));
  await Promise.all(
    images.map((img) =>
      img.complete
        ? Promise.resolve()
        : new Promise((resolve) => {
            img.addEventListener("load", resolve, { once: true });
            img.addEventListener("error", resolve, { once: true });
          })
    )
  );
  return node;
};

function ExportInvoiceAsImage({ bill, houseDetails, billingInfo }) {
  const hiddenRef = useRef(null);
  const [isRendering, setIsRendering] = useState(false);

  const captureBlob = async () => {
    setIsRendering(true);
    const node = await waitForNodeAndImages(() => hiddenRef.current);
    if (!node) {
      throw new Error("Không tìm thấy vùng tạo ảnh hóa đơn");
    }
    return toBlob(node, {
      cacheBust: true,
      pixelRatio: 3,
      backgroundColor: "white",
    });
  };

  const handleCopy = async () => {
    if (isRendering) return;

    try {
      const blob = await captureBlob();
      await navigator.clipboard.write([
        new ClipboardItem({
          [blob.type]: blob,
        }),
      ]);

      toast.success("Đã copy ảnh hóa đơn!");
    } catch (error) {
      console.error("Lỗi khi copy ảnh: ", error);
      toast.error("Không thể copy ảnh (Trình duyệt không hỗ trợ?)");
    } finally {
      setIsRendering(false);
    }
  };

  const handleExport = async () => {
    if (isRendering) return;

    try {
      const blob = await captureBlob();
      const fileName = `${houseDetails?.tenNhaTro || "NhaTro"}_Phong${bill.soPhong}.png`.replace(/\s+/g, "_");
      saveAs(blob, fileName);
      toast.success("Đã lưu ảnh thành công!");
    } catch (error) {
      console.error("Lỗi khi xuất ảnh: ", error);
      toast.error("Không thể xuất ảnh");
    } finally {
      setIsRendering(false);
    }
  };

  return (
    <>
      <button
        onClick={handleCopy}
        disabled={isRendering}
        className="btn-icon-hover disabled:opacity-50"
        title="Copy ảnh hóa đơn"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H9.75" />
        </svg>
      </button>

      <button
        onClick={handleExport}
        disabled={isRendering}
        className="btn-icon-hover disabled:opacity-50"
        title="Tải ảnh hóa đơn"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
        </svg>
      </button>

      {/* Chỉ render vùng ẩn khi người dùng bấm xuất/copy */}
      {isRendering && (
        <div style={{ position: "fixed", left: "-9999px", top: 0, pointerEvents: "none" }} aria-hidden="true">
          <div ref={hiddenRef} className="bg-white p-4">
            <InvoiceImagePreview bill={bill} houseName={houseDetails} billingInfo={billingInfo} />
          </div>
        </div>
      )}
    </>
  );
}

export default ExportInvoiceAsImage;