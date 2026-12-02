import React, { useEffect, useState } from "react";
import { db } from "../firebaseConfig";
import {
  collection,
  getDocs,
  query,
  where,
  doc,
  Timestamp,
} from "firebase/firestore";
import { createChunkedBatch } from "../utils/chunkedBatch";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { toast } from "react-toastify";
import { useAuth } from "../context/AuthContext";
import * as XLSX from "xlsx";
import { calculateBillLogic } from "../utils/billingLogic";
import { Link } from "react-router-dom";
import ConfirmModal from "../components/ui/ConfirmModal";
import Skeleton from "../components/ui/Skeleton";
import { useConfirm } from "../hooks/useConfirm";
import { useHouses } from "../hooks/useHouses";

import ExcelBillingSection from "../components/billing/ExcelBillingSection";
import QuickGridBilling from "../components/billing/QuickGridBilling";

/**
 * Tải toàn bộ hóa đơn của một nhà trọ trong tháng/năm, trả về map { roomId: bill } (lấy bản mới nhất).
 */
const loadMonthBillsMap = async (houseId, thang, nam) => {
  const q = query(
    collection(db, "bills"),
    where("houseId", "==", houseId),
    where("thang", "==", thang),
    where("nam", "==", nam)
  );
  const snapshot = await getDocs(q);
  const map = {};
  snapshot.docs.forEach((d) => {
    const bill = { id: d.id, ...d.data() };
    const current = map[bill.roomId];
    const billTime = bill.createdAt?.toDate?.() || 0;
    const currentTime = current?.createdAt?.toDate?.() || 0;
    if (!current || billTime > currentTime) {
      map[bill.roomId] = bill;
    }
  });
  return map;
};

const tenantSnapshot = (room) => ({
  tenKhach: room?.tenKhach || "",
});

function BillingCalculator() {
  const { currentUser } = useAuth();
  const { confirmState, showConfirm, hideConfirm } = useConfirm();
  const { houses } = useHouses();

  const [selectedHouseId, setSelectedHouseId] = useState("");
  const [houseData, setHouseData] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [loadingData, setLoadingData] = useState(false);

  const [selectedDate, setSelectedDate] = useState(new Date());
  const thang = selectedDate.getMonth() + 1;
  const nam = selectedDate.getFullYear();
  const [isProcessing, setIsProcessing] = useState(false);
  const [mode, setMode] = useState("direct"); // 'direct' | 'excel'

  const [monthBillsMap, setMonthBillsMap] = useState({});

  // Excel State
  const [excelPreviewData, setExcelPreviewData] = useState([]);
  const [excelFile, setExcelFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isReadingFile, setIsReadingFile] = useState(false);

  useEffect(() => {
    if (!selectedHouseId) {
      setHouseData(null);
      return;
    }
    const house = houses.find((h) => h.id === selectedHouseId) || null;
    setHouseData(house);
  }, [selectedHouseId, houses]);

  // Tải song song danh sách phòng + hóa đơn trong tháng khi đổi nhà trọ hoặc tháng/năm
  useEffect(() => {
    let cancelled = false;
    const fetchAll = async () => {
      if (!selectedHouseId) {
        setRooms([]);
        setMonthBillsMap({});
        return;
      }
      setLoadingData(true);
      try {
        const [roomSnap, billsMap] = await Promise.all([
          getDocs(query(collection(db, "rooms"), where("houseId", "==", selectedHouseId))),
          loadMonthBillsMap(selectedHouseId, thang, nam),
        ]);
        if (cancelled) return;
        const roomList = roomSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        roomList.sort((a, b) =>
          String(a.soPhong).localeCompare(String(b.soPhong), undefined, { numeric: true })
        );
        setRooms(roomList);
        setMonthBillsMap(billsMap);
      } catch (error) {
        console.error("Lỗi tải dữ liệu tính tiền:", error);
        toast.error("Không thể tải dữ liệu phòng.");
      } finally {
        if (!cancelled) setLoadingData(false);
      }
    };
    fetchAll();
    return () => {
      cancelled = true;
    };
  }, [selectedHouseId, thang, nam]);

  const refreshAfterSave = async () => {
    const [roomSnap, map] = await Promise.all([
      getDocs(query(collection(db, "rooms"), where("houseId", "==", selectedHouseId))),
      loadMonthBillsMap(selectedHouseId, thang, nam),
    ]);
    const newRooms = roomSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    newRooms.sort((a, b) =>
      String(a.soPhong).localeCompare(String(b.soPhong), undefined, { numeric: true })
    );
    setRooms(newRooms);
    setMonthBillsMap(map);
  };

  // ==========================================
  // 1. LƯU TRỰC TIẾP (LẺ 1 PHÒNG HOẶC HÀNG LOẠT)
  // ==========================================
  const commitDirectItems = async (items) => {
    setIsProcessing(true);
    try {
      const batch = createChunkedBatch();
      items.forEach(({ data, room, existingBillId }) => {
        const billRef = existingBillId
          ? doc(db, "bills", existingBillId)
          : doc(collection(db, "bills"));
        const payload = {
          ...data,
          ...tenantSnapshot(room),
          thang,
          nam,
          ownerId: currentUser.uid,
          updatedAt: Timestamp.now(),
        };
        if (!existingBillId) {
          payload.createdAt = Timestamp.now();
        }
        batch.set(billRef, payload, { merge: true });
        batch.update(doc(db, "rooms", data.roomId), {
          chiSoDienCu: data.chiSoDienMoi,
          chiSoNuocCu: data.chiSoNuocMoi,
        });
      });
      await batch.commit();
      if (items.length === 1) {
        toast.success(`Đã lưu hóa đơn phòng ${items[0].room.soPhong}!`);
      } else {
        toast.success(`Đã lưu ${items.length} hóa đơn!`);
      }
      await refreshAfterSave();
    } catch (error) {
      console.error(error);
      toast.error("Lỗi khi lưu: " + error.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSaveDirectItems = (items, { isSingle = false } = {}) => {
    if (!items.length) {
      toast.warning("Không có thay đổi nào cần lưu.");
      return;
    }

    const deviatedCount = items.filter((i) => i.hasDeviation).length;
    const updateCount = items.filter((i) => i.existingBillId).length;
    const newCount = items.length - updateCount;

    // Nếu chỉ lưu lẻ 1 phòng mới và không sửa chỉ số cũ -> lưu tức thì không cần hộp thoại thừa
    if (isSingle && items.length === 1 && !items[0].existingBillId && deviatedCount === 0) {
      commitDirectItems(items);
      return;
    }

    let message = "";
    if (isSingle && items.length === 1) {
      const roomNo = items[0].room.soPhong;
      message = items[0].existingBillId
        ? `Phòng ${roomNo} đã có hóa đơn tháng ${thang}/${nam}. Bạn có muốn cập nhật lại theo số liệu mới?`
        : `Lưu hóa đơn phòng ${roomNo} cho tháng ${thang}/${nam}?`;
    } else {
      message = `Tạo mới ${newCount} hóa đơn${
        updateCount ? ` và cập nhật ${updateCount} hóa đơn đã có` : ""
      } cho tháng ${thang}/${nam}?`;
    }

    if (deviatedCount > 0) {
      message += `\nLưu ý: Có ${deviatedCount} phòng đã chỉnh sửa chỉ số Điện/Nước cũ so với dữ liệu gốc.`;
    }

    showConfirm({
      title: deviatedCount > 0 ? "Xác nhận thay đổi chỉ số cũ" : "Xác nhận lưu hóa đơn",
      message,
      confirmText: isSingle ? `Lưu phòng ${items[0].room.soPhong}` : `Lưu ${items.length} hóa đơn`,
      variant: deviatedCount > 0 ? "warning" : "primary",
      onConfirm: async () => {
        hideConfirm();
        await commitDirectItems(items);
      },
    });
  };

  // ==========================================
  // 2. NHẬP TỪ EXCEL
  // ==========================================
  const downloadTemplate = () => {
    if (!rooms.length) {
      toast.warning("Chưa có phòng nào.");
      return;
    }
    const data = rooms.map((room) => {
      const existing = monthBillsMap[room.id];
      return {
        "Số Phòng": room.soPhong,
        "Giá Phòng": room.giaPhong,
        "Điện Cũ": existing ? existing.chiSoDienCu : room.chiSoDienCu,
        "Nước Cũ": existing ? existing.chiSoNuocCu : room.chiSoNuocCu,
        "Điện Mới": existing ? existing.chiSoDienMoi : "",
        "Nước Mới": existing ? existing.chiSoNuocMoi : "",
        "Điều chỉnh (Thêm/Bớt)": existing ? existing.adjustmentAmount || 0 : 0,
        "Ghi chú điều chỉnh": existing ? existing.adjustmentNote || "" : "",
      };
    });
    const worksheet = XLSX.utils.json_to_sheet(data);
    worksheet["!cols"] = [
      { wch: 10 }, { wch: 15 }, { wch: 10 }, { wch: 10 },
      { wch: 12 }, { wch: 12 }, { wch: 25 }, { wch: 30 },
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "NhapLieu");
    XLSX.writeFile(workbook, `Mau_Tinh_Tien_${houseData.tenNhaTro}_T${thang}_${nam}.xlsx`);
  };

  const processExcelFile = (file) => {
    if (!file) return;
    setExcelFile(file);
    setIsReadingFile(true);
    setTimeout(() => {
      const reader = new FileReader();
      reader.onload = (evt) => {
        const bstr = evt.target.result;
        const workbook = XLSX.read(bstr, { type: "binary" });
        const wsname = workbook.SheetNames[0];
        const ws = workbook.Sheets[wsname];
        const excelData = XLSX.utils.sheet_to_json(ws);

        const processed = rooms.map((room) => {
          const roomNameSystem = String(room.soPhong).trim();
          const row = excelData.find(
            (r) => String(r["Số Phòng"] || "").trim() === roomNameSystem
          );
          if (!row) return { status: "missing", data: { ...room, soPhong: room.soPhong } };

          const existing = monthBillsMap[room.id];
          const baseDienCu = existing ? existing.chiSoDienCu : room.chiSoDienCu;
          const baseNuocCu = existing ? existing.chiSoNuocCu : room.chiSoNuocCu;

          const dienCuExcel =
            row["Điện Cũ"] !== undefined && row["Điện Cũ"] !== ""
              ? parseFloat(row["Điện Cũ"])
              : parseFloat(baseDienCu);
          const nuocCuExcel =
            row["Nước Cũ"] !== undefined && row["Nước Cũ"] !== ""
              ? parseFloat(row["Nước Cũ"])
              : parseFloat(baseNuocCu);
          const dienMoi = row["Điện Mới"];
          const nuocMoi = row["Nước Mới"];
          const adjAmount = row["Điều chỉnh (Thêm/Bớt)"];
          const adjNote = row["Ghi chú điều chỉnh"];

          if (dienMoi === undefined || nuocMoi === undefined || String(dienMoi).trim() === "") {
            return { status: "missing", data: { ...room, soPhong: room.soPhong } };
          }

          const tempRoom = { ...room, chiSoDienCu: dienCuExcel, chiSoNuocCu: nuocCuExcel };
          const isDienCuDeviated = dienCuExcel !== parseFloat(baseDienCu);
          const isNuocCuDeviated = nuocCuExcel !== parseFloat(baseNuocCu);
          const hasDeviation = isDienCuDeviated || isNuocCuDeviated;
          const result = calculateBillLogic(
            tempRoom,
            houseData,
            dienMoi,
            nuocMoi,
            adjAmount,
            adjNote
          );
          const extra = {
            ...tenantSnapshot(room),
            originalChiSoDienCu: baseDienCu,
            originalChiSoNuocCu: baseNuocCu,
          };

          if (result.isValid) {
            return { status: "valid", hasDeviation, ...result, data: { ...result.data, ...extra } };
          }
          return { status: "error", hasDeviation, ...result, data: { ...result.data, ...extra } };
        });

        setExcelPreviewData(processed);
        setIsReadingFile(false);
      };
      reader.readAsBinaryString(file);
    }, 300);
  };

  const onDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };
  const onDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };
  const onDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && (file.name.endsWith(".xlsx") || file.name.endsWith(".xls"))) {
      processExcelFile(file);
    } else {
      toast.error("Vui lòng chỉ thả file Excel (.xlsx, .xls)");
    }
  };

  const saveBulkData = async () => {
    const validItems = excelPreviewData.filter((i) => i.status === "valid");
    if (validItems.length === 0) {
      toast.warning("Không có dữ liệu hợp lệ để lưu.");
      return;
    }

    const deviatedItems = validItems.filter((i) => i.hasDeviation);
    const confirmMessage =
      deviatedItems.length > 0
        ? `Phát hiện ${deviatedItems.length} phòng có chỉ số cũ bị thay đổi so với hệ thống.\nBạn có chắc chắn muốn lưu?`
        : `Xác nhận lưu ${validItems.length} hóa đơn hợp lệ cho tháng ${thang}/${nam}?`;

    showConfirm({
      title: deviatedItems.length > 0 ? "Chỉ số cũ đã thay đổi" : "Xác nhận lưu hóa đơn",
      message: confirmMessage,
      confirmText: `Lưu ${validItems.length} hóa đơn`,
      variant: deviatedItems.length > 0 ? "warning" : "primary",
      onConfirm: async () => {
        hideConfirm();
        setIsProcessing(true);
        try {
          const qExisting = query(
            collection(db, "bills"),
            where("houseId", "==", selectedHouseId),
            where("thang", "==", thang),
            where("nam", "==", nam)
          );
          const existingDocs = await getDocs(qExisting);
          const existingMap = {};
          existingDocs.forEach((d) => {
            existingMap[d.data().roomId] = d.id;
          });

          const batch = createChunkedBatch();
          validItems.forEach(({ data }) => {
            const existingBillId = existingMap[data.roomId];
            const billRef = existingBillId
              ? doc(db, "bills", existingBillId)
              : doc(collection(db, "bills"));
            // eslint-disable-next-line no-unused-vars
            const { originalChiSoDienCu, originalChiSoNuocCu, ...billData } = data;
            const payload = {
              ...billData,
              thang,
              nam,
              ownerId: currentUser.uid,
              updatedAt: Timestamp.now(),
            };
            if (!existingBillId) {
              payload.createdAt = Timestamp.now();
            }
            batch.set(billRef, payload, { merge: true });
            batch.update(doc(db, "rooms", data.roomId), {
              chiSoDienCu: data.chiSoDienMoi,
              chiSoNuocCu: data.chiSoNuocMoi,
            });
          });

          await batch.commit();
          toast.success(`Đã lưu xong ${validItems.length} hóa đơn!`);
          setExcelPreviewData([]);
          setExcelFile(null);
          await refreshAfterSave();
        } catch (error) {
          console.error(error);
          toast.error("Lỗi: " + error.message);
        } finally {
          setIsProcessing(false);
        }
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tính tiền phòng</h1>
          <p className="text-sm text-slate-600 mt-1">
            Chốt chỉ số điện nước trực tiếp trên bảng hoặc tải lên từ file Excel
          </p>
        </div>
        <Link
          to="/invoices"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary-dark bg-white border border-slate-200 px-4 py-2.5 rounded-xl shadow-xs hover:bg-slate-50 transition-colors w-fit"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.6} stroke="currentColor" className="w-4 h-4" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
          </svg>
          Xem lịch sử hóa đơn
        </Link>
      </div>

      <div className="section-card">
        {/* Bộ chọn Nhà trọ & Kỳ tính tiền */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end mb-6">
          <div className="md:col-span-5">
            <label className="form-label" htmlFor="calc-house-select">
              Nhà trọ cần chốt sổ
            </label>
            <select
              id="calc-house-select"
              className="form-input"
              value={selectedHouseId}
              onChange={(e) => {
                setSelectedHouseId(e.target.value);
                setExcelPreviewData([]);
                setExcelFile(null);
              }}
            >
              <option value="">-- Chọn nhà trọ --</option>
              {houses.map((house) => (
                <option key={house.id} value={house.id}>
                  {house.tenNhaTro}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="form-label" htmlFor="calc-month-picker">
              Kỳ tính tiền
            </label>
            <DatePicker
              id="calc-month-picker"
              selected={selectedDate}
              onChange={(date) => {
                if (!date) return;
                setSelectedDate(date);
                setExcelPreviewData([]);
                setExcelFile(null);
              }}
              dateFormat="MM/yyyy"
              showMonthYearPicker
              showFullMonthYearPicker
              className="form-input w-full tabular-nums"
              wrapperClassName="w-full"
            />
          </div>

          {selectedHouseId && (
            <div className="md:col-span-4 flex md:justify-end">
              <div className="inline-flex bg-slate-100 p-1 rounded-xl w-full sm:w-auto" role="tablist" aria-label="Phương thức nhập chỉ số">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "direct"}
                  onClick={() => setMode("direct")}
                  className={`flex-1 sm:flex-initial min-h-[40px] px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                    mode === "direct"
                      ? "bg-white text-primary shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Nhập trực tiếp
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "excel"}
                  onClick={() => setMode("excel")}
                  className={`flex-1 sm:flex-initial min-h-[40px] px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                    mode === "excel"
                      ? "bg-white text-emerald-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Nhập từ Excel
                </button>
              </div>
            </div>
          )}
        </div>

        {!selectedHouseId ? (
          <div className="text-center text-slate-500 py-14 bg-slate-50 rounded-2xl border border-dashed border-slate-300">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.3} stroke="currentColor" className="w-12 h-12 text-slate-300 mx-auto mb-3" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 15.75V18m-7.5-6.75h.008v.008H8.25v-.008Zm0 2.25h.008v.008H8.25V13.5Zm0 2.25h.008v.008H8.25v-.008Zm0 2.25h.008v.008H8.25V18Zm2.498-6.75h.007v.008h-.007v-.008Zm0 2.25h.007v.008h-.007V13.5Zm0 2.25h.007v.008h-.007v-.008Zm0 2.25h.007v.008h-.007V18Zm2.504-6.75h.008v.008h-.008v-.008Zm0 2.25h.008v.008h-.008V13.5Zm0 2.25h.008v.008h-.008v-.008Zm0 2.25h.008v.008h-.008V18Zm2.498-6.75h.008v.008H15.75v-.008Zm0 2.25h.008v.008H15.75V13.5ZM8.25 6h7.5v2.25h-7.5V6ZM12 2.25c-1.892 0-3.758.11-5.593.322C5.307 2.7 4.5 3.65 4.5 4.757V19.5a2.25 2.25 0 0 0 2.25 2.25h10.5a2.25 2.25 0 0 0 2.25-2.25V4.757c0-1.108-.806-2.057-1.907-2.185A48.507 48.507 0 0 0 12 2.25Z" />
            </svg>
            <p className="text-sm font-medium text-slate-600">
              Chọn một nhà trọ ở trên để bắt đầu nhập chỉ số điện nước.
            </p>
          </div>
        ) : loadingData || !houseData ? (
          <div className="py-6">
            <Skeleton.Table rows={5} cols={6} />
          </div>
        ) : mode === "direct" ? (
          <QuickGridBilling
            key={`${selectedHouseId}-${thang}-${nam}`}
            rooms={rooms}
            houseData={houseData}
            existingBillsMap={monthBillsMap}
            onSaveItems={handleSaveDirectItems}
            isProcessing={isProcessing}
            thang={thang}
            nam={nam}
          />
        ) : (
          <ExcelBillingSection
            downloadTemplate={downloadTemplate}
            processExcelFile={processExcelFile}
            excelFile={excelFile}
            isDragging={isDragging}
            isReadingFile={isReadingFile}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            excelPreviewData={excelPreviewData}
            saveBulkData={saveBulkData}
            isProcessing={isProcessing}
          />
        )}
      </div>

      <ConfirmModal {...confirmState} onCancel={hideConfirm} />
    </div>
  );
}

export default BillingCalculator;
