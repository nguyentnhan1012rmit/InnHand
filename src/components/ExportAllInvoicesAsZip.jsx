import React, { useRef } from "react";
import { toBlob } from "html-to-image"; // Import thư viện mới
import JSZip from "jszip";
import { saveAs } from "file-saver";
import InvoiceImagePreview from "./InvoiceImagePreview";
import { toast } from "react-toastify";

function ExportAllInvoicesAsZip({ bills, houseName, thang, nam, houses = [], billingInfo }) {
  const containerRef = useRef();

  const handleExportAll = async () => {
    if (bills.length === 0) {
      toast.warning("Không có hóa đơn để xuất!");
      return;
    }

    const zip = new JSZip();
    const folderName = `HoaDon_${houseName}_${thang}_${nam}`.replace(/\s+/g, "_");
    const imgFolder = zip.folder(folderName);

    toast.info("⏳ Đang nén ảnh, vui lòng chờ...");

    try {
      // Xử lý tuần tự để tránh treo trình duyệt nếu danh sách quá dài
      const promises = bills.map(async (bill, i) => {
        const node = document.getElementById(`invoice-hidden-${i}`);
        if (!node) return null;

        const blob = await toBlob(node, {
          cacheBust: true,
          pixelRatio: 2,
          backgroundColor: "white"
        });

        // Tìm tên nhà chính xác cho file name
        const currentHouse = houses.find(h => h.id === bill.houseId);
        const currentHouseName = currentHouse ? currentHouse.tenNhaTro : houseName;

        const filename = `${currentHouseName}_Phong${bill.soPhong}.png`.replace(/\s+/g, "_");
        imgFolder.file(filename, blob);
      });

      await Promise.all(promises);

      const content = await zip.generateAsync({ type: "blob" });
      saveAs(content, `${folderName}.zip`);
      toast.success("📦 Đã tải xuống file ZIP!");
    } catch (err) {
      console.error(err);
      toast.error("❌ Lỗi khi nén ảnh.");
    }
  };

  return (
    <>
      <button
        className="w-full bg-purple-600 hover:bg-purple-700 text-white font-medium py-2 px-4 rounded transition flex items-center justify-center gap-2"
        onClick={handleExportAll}
      >
        Tải tất cả ảnh (ZIP)
      </button>

      {/* Hidden area */}
      <div style={{ position: "absolute", left: "-9999px", top: 0 }} ref={containerRef}>
        {bills.map((bill, index) => {
          // Tìm house object tương ứng với bill
          const currentHouse = houses.find(h => h.id === bill.houseId);
          return (
            <div key={bill.id} id={`invoice-hidden-${index}`} className="bg-white p-4">
              <InvoiceImagePreview bill={bill} houseName={currentHouse} billingInfo={billingInfo} />
            </div>
          );
        })}
      </div>
    </>
  );
}

export default ExportAllInvoicesAsZip;