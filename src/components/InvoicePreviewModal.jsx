import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { saveAs } from "file-saver";
import { toast } from "react-toastify";
import InvoiceImagePreview from "./InvoiceImagePreview";
import { hasHouseBillingInfo } from "../utils/vietqr";
import {
  captureInvoiceBlob,
  copyBlobToClipboard,
  sanitizeInvoiceFilePart,
} from "../utils/invoiceExport";

function InvoicePreviewModal({ isOpen, onClose, bill, houseDetails, billingInfo }) {
  const previewRef = useRef();
  const [isCapturing, setIsCapturing] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !bill) return null;

  const hasBankInfo = hasHouseBillingInfo(billingInfo || houseDetails);

  const handleCopy = async () => {
    if (!previewRef.current || isCapturing) return;
    try {
      setIsCapturing(true);
      await copyBlobToClipboard(() => captureInvoiceBlob(previewRef.current, { pixelRatio: 3 }));
      toast.success("Đã sao chép ảnh phiếu thu!");
    } catch (error) {
      console.error("Lỗi copy:", error);
      toast.error("Trình duyệt không hỗ trợ sao chép ảnh này");
    } finally {
      setIsCapturing(false);
    }
  };

  const handleDownload = async () => {
    if (!previewRef.current || isCapturing) return;
    try {
      setIsCapturing(true);
      const blob = await captureInvoiceBlob(previewRef.current, { pixelRatio: 3 });
      const safeHouse = sanitizeInvoiceFilePart(houseDetails?.tenNhaTro, "Nha");
      const safeRoom = sanitizeInvoiceFilePart(bill.soPhong, "Phong");
      const fileName = `${safeHouse}_Phong${safeRoom}.png`;
      saveAs(blob, fileName);
      toast.success("Đã tải ảnh phiếu thu!");
    } catch (error) {
      console.error("Lỗi download:", error);
      toast.error("Lỗi khi tải ảnh");
    } finally {
      setIsCapturing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-3 sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invoice-preview-modal-title"
    >
      <div className="bg-transparent w-full max-w-4xl h-full flex flex-col">
        <div className="flex flex-wrap justify-between items-center gap-3 text-white mb-3 px-1">
          <div>
            <h3 id="invoice-preview-modal-title" className="text-base sm:text-lg font-bold text-white">
              {houseDetails?.tenNhaTro} — Phòng {bill.soPhong}
            </h3>
            <p className="text-xs sm:text-sm text-slate-300">
              Kỳ tháng {bill.thang}/{bill.nam}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              disabled={isCapturing}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-sm font-semibold disabled:opacity-60 transition-colors cursor-pointer"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H9.75" />
              </svg>
              <span>Copy ảnh</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              disabled={isCapturing}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 bg-primary-light hover:bg-primary rounded-xl text-sm font-semibold disabled:opacity-60 transition-colors cursor-pointer"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
              </svg>
              <span>{isCapturing ? "Đang tạo..." : "Tải PNG"}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng xem trước hóa đơn"
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] ml-1 hover:bg-white/15 rounded-xl transition-colors cursor-pointer"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {!hasBankInfo && bill.houseId && (
          <div className="mb-3 mx-1 px-4 py-2.5 rounded-xl bg-amber-950/80 border border-amber-500/40 text-amber-100 text-xs flex flex-wrap items-center justify-between gap-2">
            <span>
              Nhà trọ <b>{houseDetails?.tenNhaTro || "này"}</b> chưa cài đặt tài khoản ngân hàng riêng nên phiếu thu không hiển thị mã QR.
            </span>
            <Link
              to={`/manage?houseId=${bill.houseId}&tab=bank`}
              onClick={onClose}
              className="font-bold text-amber-300 hover:text-white underline whitespace-nowrap"
            >
              Cài đặt VietQR cho nhà trọ này →
            </Link>
          </div>
        )}

        <div
          className="flex-1 overflow-auto flex items-start justify-center p-2 sm:p-4 py-6"
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <div ref={previewRef} className="shadow-2xl mb-8">
            <InvoiceImagePreview
              bill={bill}
              houseName={houseDetails}
              billingInfo={billingInfo}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default InvoicePreviewModal;
