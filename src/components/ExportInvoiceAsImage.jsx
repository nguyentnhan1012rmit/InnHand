import React, { useRef } from "react";
import html2canvas from "html2canvas";
import { saveAs } from "file-saver";
import InvoiceImagePreview from "./InvoiceImagePreview";

function ExportInvoiceAsImage({ bill, houseName }) {
  const hiddenRef = useRef();

  const handleExport = async () => {
    if (!hiddenRef.current) return;

    const canvas = await html2canvas(hiddenRef.current, {
      scale: 2, // độ nét cao hơn
      useCORS: true,
    });

    canvas.toBlob((blob) => {
      const fileName = `${houseName}_Phong${bill.soPhong}.png`.replace(/\s+/g, "_");
      saveAs(blob, fileName);
    });
  };

  return (
    <>
      <button className="btn btn-outline-secondary btn-sm" onClick={handleExport}>
        📷 Xuất ảnh
      </button>

      {/* Vùng render ẩn hóa đơn để chụp */}
      <div style={{ position: "absolute", left: "-9999px", top: 0 }}>
        <div ref={hiddenRef}>
          <InvoiceImagePreview bill={bill} houseName={houseName} />
        </div>
      </div>
    </>
  );
}

export default ExportInvoiceAsImage;
