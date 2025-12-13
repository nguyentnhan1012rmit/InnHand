import React, { useRef } from "react";
import { toBlob } from "html-to-image"; // Import thư viện mới
import { saveAs } from "file-saver";
import InvoiceImagePreview from "./InvoiceImagePreview";
import { toast } from "react-toastify";

function ExportInvoiceAsImage({ bill, houseDetails }) {
  const hiddenRef = useRef();

  const handleExport = async () => {
    if (!hiddenRef.current) return;

    try {
      // Dùng toBlob của html-to-image thay cho html2canvas
      const blob = await toBlob(hiddenRef.current, { 
        cacheBust: true, 
        pixelRatio: 3, // Tăng độ nét lên gấp 3 lần
        backgroundColor: "white" // Đảm bảo nền trắng, không bị trong suốt
      });

      const fileName = `${houseDetails.tenNhaTro}_Phong${bill.soPhong}.png`.replace(/\s+/g, "_");
      saveAs(blob, fileName);
      toast.success("📸 Đã lưu ảnh thành công!");
    } catch (error) {
      console.error("Lỗi khi xuất ảnh: ", error);
      toast.error("❌ Không thể xuất ảnh");
    }
  };

  return (
    <>
      <button 
        className="text-xs bg-indigo-100 text-indigo-700 hover:bg-indigo-200 border border-indigo-300 px-2 py-1 rounded transition"
        onClick={handleExport}
      >
        Xuất Ảnh
      </button>

      {/* Vùng render ẩn - vẫn giữ nguyên logic cũ */}
      <div style={{ position: "absolute", left: "-9999px", top: 0 }}>
        <div ref={hiddenRef} className="bg-white p-4"> {/* Thêm bg-white để chắc chắn có nền */}
          <InvoiceImagePreview bill={bill} houseName={houseDetails} />
        </div>
      </div>
    </>
  );
}

export default ExportInvoiceAsImage;