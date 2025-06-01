import React, { useRef } from "react";
import html2canvas from "html2canvas";
import { saveAs } from "file-saver";
import InvoiceImagePreview from "./InvoiceImagePreview";

function ExportInvoiceAsImage({ bill, houseDetails }) {
  const hiddenRef = useRef();

  const handleExport = async () => {
    if (!hiddenRef.current) return;

    try {
      // Đảm bảo DOM đã render xong trước khi chụp ảnh
      const canvas = await html2canvas(hiddenRef.current, {
        scale: 2, // Độ nét cao hơn
        useCORS: true, // Sử dụng CORS nếu có hình ảnh từ nguồn ngoài
        logging: true, // Ghi log nếu có lỗi khi chụp
      });

      // Tạo ảnh blob và tải về dưới dạng file PNG
      canvas.toBlob((blob) => {
        const fileName = `${houseDetails.tenNhaTro}_Phong${bill.soPhong}.png`.replace(/\s+/g, "_");
        saveAs(blob, fileName);
      });
    } catch (error) {
      console.error("Lỗi khi xuất ảnh: ", error);
    }
  };

  return (
    <>
      <button className="btn btn-outline-secondary btn-sm" onClick={handleExport}>
        📷 Xuất ảnh
      </button>

      {/* Vùng render ẩn hóa đơn để chụp */}
      <div style={{ position: "absolute", left: "-9999px", top: 0 }}>
        <div ref={hiddenRef}>
          <InvoiceImagePreview bill={bill} houseName={houseDetails} />
        </div>
      </div>
    </>
  );
}

export default ExportInvoiceAsImage;
