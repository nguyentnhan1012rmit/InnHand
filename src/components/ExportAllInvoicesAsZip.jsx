import React, { useRef } from "react";
import html2canvas from "html2canvas";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import InvoiceImagePreview from "./InvoiceImagePreview";

function ExportAllInvoicesAsZip({ bills, houseName, thang, nam }) {
  const containerRef = useRef();

  const handleExportAll = async () => {
    const zip = new JSZip();
    const canvasPromises = [];

    for (let i = 0; i < bills.length; i++) {
      const node = document.getElementById(`invoice-hidden-${i}`);
      if (!node) continue;

      const promise = html2canvas(node, { scale: 2, useCORS: true }).then((canvas) => {
        return new Promise((resolve) => {
          canvas.toBlob((blob) => {
            const filename = `${houseName}_Phong${bills[i].soPhong}.png`.replace(/\s+/g, "_");
            zip.file(filename, blob);
            resolve();
          });
        });
      });

      canvasPromises.push(promise);
    }

    // Chờ tất cả các hóa đơn được chụp ảnh và nén vào ZIP
    await Promise.all(canvasPromises);
    const content = await zip.generateAsync({ type: "blob" });
    saveAs(content, `HoaDon_${houseName}_${thang}_${nam}.zip`.replace(/\s+/g, "_"));
  };

  return (
    <>
      <button className="btn btn-outline-primary w-100" onClick={handleExportAll}>
        📦 Xuất tất cả hóa đơn thành ảnh ZIP
      </button>

      {/* Hidden area render hóa đơn */}
      <div style={{ position: "absolute", left: "-9999px", top: 0 }} ref={containerRef}>
        {bills.map((bill, index) => (
          <div key={bill.id} id={`invoice-hidden-${index}`}>
            <InvoiceImagePreview bill={bill} houseName={houseName} />
          </div>
        ))}
      </div>
    </>
  );
}

export default ExportAllInvoicesAsZip;
