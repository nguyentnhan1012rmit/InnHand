import React, { useRef, useState } from "react";
import { toBlob } from "html-to-image";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import InvoiceImagePreview from "./InvoiceImagePreview";
import { toast } from "react-toastify";

const BATCH_SIZE = 3;

const waitForBatchRender = async (batchBills, refsMap) => {
  for (let attempt = 0; attempt < 30; attempt++) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
    const allMounted = batchBills.every((b) => Boolean(refsMap[b.id]));
    if (allMounted) break;
  }

  await new Promise((resolve) => requestAnimationFrame(resolve));

  const images = batchBills.flatMap((b) => {
    const node = refsMap[b.id];
    return node ? Array.from(node.querySelectorAll("img")) : [];
  });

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
};

function ExportAllInvoicesAsZip({ bills, houseName, thang, nam, houses = [], billingInfo }) {
  const batchRefs = useRef({});
  const [activeBatch, setActiveBatch] = useState([]);
  const [exportProgress, setExportProgress] = useState(null);

  const isExporting = Boolean(exportProgress);

  const handleExportAll = async () => {
    if (isExporting) return;
    if (bills.length === 0) {
      toast.warning("Không có hóa đơn để xuất!");
      return;
    }

    const zip = new JSZip();
    const folderName = `HoaDon_${houseName}_${thang}_${nam}`.replace(/\s+/g, "_");
    const imgFolder = zip.folder(folderName);

    setExportProgress({ current: 0, total: bills.length });

    try {
      let completed = 0;

      for (let i = 0; i < bills.length; i += BATCH_SIZE) {
        const chunk = bills.slice(i, i + BATCH_SIZE);
        batchRefs.current = {};
        setActiveBatch(chunk);

        await waitForBatchRender(chunk, batchRefs.current);

        for (const bill of chunk) {
          const node = batchRefs.current[bill.id];
          if (node) {
            const blob = await toBlob(node, {
              cacheBust: true,
              pixelRatio: 2,
              backgroundColor: "white",
            });

            if (blob) {
              const currentHouse = houses.find((h) => h.id === bill.houseId);
              const currentHouseName = currentHouse ? currentHouse.tenNhaTro : houseName;
              const filename = `${currentHouseName}_Phong${bill.soPhong}.png`.replace(/\s+/g, "_");
              imgFolder.file(filename, blob);
            }
          }

          completed += 1;
          setExportProgress({ current: completed, total: bills.length });
        }

        // Nhường luồng chính để cập nhật thanh tiến trình mượt mà
        await new Promise((resolve) => setTimeout(resolve, 25));
      }

      const content = await zip.generateAsync({ type: "blob" });
      saveAs(content, `${folderName}.zip`);
      toast.success("📦 Đã tải xuống file ZIP!");
    } catch (err) {
      console.error(err);
      toast.error("❌ Lỗi khi nén ảnh.");
    } finally {
      setActiveBatch([]);
      batchRefs.current = {};
      setExportProgress(null);
    }
  };

  const progressPercent = exportProgress
    ? Math.round((exportProgress.current / exportProgress.total) * 100)
    : 0;

  return (
    <div className="flex flex-col gap-1.5">
      <button
        className="btn btn-primary whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        onClick={handleExportAll}
        disabled={isExporting || bills.length === 0}
      >
        {isExporting ? (
          <>
            <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            <span>Đang tạo ảnh {exportProgress.current}/{exportProgress.total}...</span>
          </>
        ) : (
          "Tải tất cả ảnh (ZIP)"
        )}
      </button>

      {isExporting && (
        <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
          <div
            className="bg-primary h-full transition-all duration-200 rounded-full"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      )}

      {/* Chỉ render lô hóa đơn hiện tại khi đang xuất ZIP */}
      {activeBatch.length > 0 && (
        <div style={{ position: "fixed", left: "-9999px", top: 0, pointerEvents: "none" }} aria-hidden="true">
          {activeBatch.map((bill) => {
            const currentHouse = houses.find((h) => h.id === bill.houseId);
            return (
              <div
                key={bill.id}
                ref={(el) => {
                  if (el) batchRefs.current[bill.id] = el;
                }}
                className="bg-white p-4"
              >
                <InvoiceImagePreview bill={bill} houseName={currentHouse} billingInfo={billingInfo} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ExportAllInvoicesAsZip;