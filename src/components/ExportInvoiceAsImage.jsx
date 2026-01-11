import React, { useRef } from "react";
import { toBlob } from "html-to-image";
import { saveAs } from "file-saver";
import InvoiceImagePreview from "./InvoiceImagePreview";
import { toast } from "react-toastify";

function ExportInvoiceAsImage({ bill, houseDetails, qrCodeUrl }) {
  const hiddenRef = useRef();

  const handleExport = async () => {
    // ... (logic cũ giữ nguyên)
    if (!hiddenRef.current) return;

    try {
      const blob = await toBlob(hiddenRef.current, {
        cacheBust: true,
        pixelRatio: 3,
        backgroundColor: "white"
      });

      const fileName = `${houseDetails.tenNhaTro}_Phong${bill.soPhong}.png`.replace(/\s+/g, "_");
      saveAs(blob, fileName);
      toast.success("Đã lưu ảnh thành công!");
    } catch (error) {
      console.error("Lỗi khi xuất ảnh: ", error);
      toast.error("Không thể xuất ảnh");
    }
  };

  return (
    <>
      <button
        onClick={handleExport}
        className="text-gray-400 hover:text-indigo-600 transition-colors duration-200 p-1 rounded-full hover:bg-indigo-50"
        title="Tải ảnh hóa đơn"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
        </svg>
      </button>

      {/* Vùng render ẩn */}
      <div style={{ position: "absolute", left: "-9999px", top: 0 }}>
        <div ref={hiddenRef} className="bg-white p-4">
          <InvoiceImagePreview bill={bill} houseName={houseDetails} qrCodeUrl={qrCodeUrl} />
        </div>
      </div>
    </>
  );
}

export default ExportInvoiceAsImage;