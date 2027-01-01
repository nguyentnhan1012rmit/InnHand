import { describe, it, expect, vi, afterEach } from "vitest";
import {
  fetchExternalImageAsPngDataUrl,
  normalizeVietQrImageUrl,
  sanitizeInvoiceFilePart,
} from "../utils/invoiceExport";

describe("invoiceExport helpers", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("upgrades legacy img.vietqr.io .png and .jpg URLs to .svg while preserving query params", () => {
    expect(
      normalizeVietQrImageUrl(
        "https://img.vietqr.io/image/970422-0123456789-compact2.png?amount=3355000&addInfo=P101"
      )
    ).toBe(
      "https://img.vietqr.io/image/970422-0123456789-compact2.svg?amount=3355000&addInfo=P101"
    );
    expect(
      normalizeVietQrImageUrl("https://img.vietqr.io/image/970436-111-compact2.jpg")
    ).toBe("https://img.vietqr.io/image/970436-111-compact2.svg");
  });

  it("sanitizes invoice filenames so slashes and illegal characters cannot break ZIP folder structure", () => {
    expect(sanitizeInvoiceFilePart("Nhà trọ 12/5 * Quận 7")).toBe("Nhà_trọ_12-5_-_Quận_7");
    expect(sanitizeInvoiceFilePart("101/A")).toBe("101-A");
    expect(sanitizeInvoiceFilePart("", "Default")).toBe("Default");
  });

  it("caches fetched VietQR images by full URL including query parameters so different rooms never share QR codes", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
      const svgBody = `<svg xmlns="http://www.w3.org/2000/svg"><text>${url}</text></svg>`;
      return {
        ok: true,
        status: 200,
        blob: async () => new Blob([svgBody], { type: "image/svg+xml; charset=utf-8" }),
      };
    });

    const urlRoom101 =
      "https://img.vietqr.io/image/970422-0123456789-compact2.svg?amount=3000000&addInfo=P101";
    const urlRoom102 =
      "https://img.vietqr.io/image/970422-0123456789-compact2.svg?amount=4200000&addInfo=P102";

    const data101 = await fetchExternalImageAsPngDataUrl(urlRoom101);
    const data102 = await fetchExternalImageAsPngDataUrl(urlRoom102);
    const data101Cached = await fetchExternalImageAsPngDataUrl(urlRoom101);

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(data101.startsWith("data:image/")).toBe(true);
    expect(data102.startsWith("data:image/")).toBe(true);
    expect(data101).not.toBe(data102);
    expect(data101Cached).toBe(data101);
  });
});
