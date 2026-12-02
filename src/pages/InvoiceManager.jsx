import React, { useEffect, useState, useMemo } from "react";
import { db } from "../firebaseConfig";
import { collection, getDocs, query, where, doc, getDoc, deleteDoc, updateDoc } from "firebase/firestore";

import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import * as XLSX from "xlsx";
import { formatCurrency } from "../utils/formatters";
import { useAuth } from "../context/AuthContext";

import ExportInvoiceAsImage from "../components/ExportInvoiceAsImage";
import ExportAllInvoicesAsZip from "../components/ExportAllInvoicesAsZip";
import InvoicePreviewModal from "../components/InvoicePreviewModal";
import ConfirmModal from "../components/ui/ConfirmModal";
import Skeleton from "../components/ui/Skeleton";
import { useConfirm } from "../hooks/useConfirm";
import { useHouses } from "../hooks/useHouses";
import Button from "../components/ui/Button";
import { toast } from "react-toastify";

function InvoiceManager() {
  const { currentUser } = useAuth();
  const { houses, loadingHouses } = useHouses();
  const [bills, setBills] = useState([]);
  const [filteredBills, setFilteredBills] = useState([]);
  const [selectedHouseId, setSelectedHouseId] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const [filterDate, setFilterDate] = useState(new Date());
  const [selectedMonth, setSelectedMonth] = useState(filterDate.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(filterDate.getFullYear());
  const [loading, setLoading] = useState(false);

  const [sortConfig, setSortConfig] = useState({ key: "house", direction: "asc" });

  const [billingInfo, setBillingInfo] = useState({
    bankBin: "",
    bankName: "",
    bankAccount: "",
    bankHolder: "",
    qrCodeUrl: "",
  });

  const [previewBill, setPreviewBill] = useState(null);
  const { confirmState, showConfirm, hideConfirm } = useConfirm();

  const getHouseDetails = (houseId) => houses.find((h) => h.id === houseId) || {};
  const getHouseName = (houseId) => houses.find((h) => h.id === houseId)?.tenNhaTro || "";

  const handleDeleteBill = (bill) => {
    const houseName = getHouseName(bill.houseId);
    showConfirm({
      title: "Xóa hóa đơn",
      message: `Bạn có chắc muốn xóa hóa đơn phòng ${bill.soPhong} (${houseName}) tháng ${bill.thang}/${bill.nam}?\nThao tác này không thể hoàn tác.`,
      checkboxLabel: bill.roomId
        ? `Khôi phục chỉ số cũ cho phòng ${bill.soPhong} (Điện: ${bill.chiSoDienCu ?? 0}, Nước: ${bill.chiSoNuocCu ?? 0})`
        : null,
      defaultChecked: true,
      confirmText: "Xóa hóa đơn",
      variant: "danger",
      onConfirm: async (restoreMeters) => {
        try {
          await deleteDoc(doc(db, "bills", bill.id));
          if (restoreMeters && bill.roomId) {
            await updateDoc(doc(db, "rooms", bill.roomId), {
              chiSoDienCu: parseFloat(bill.chiSoDienCu) || 0,
              chiSoNuocCu: parseFloat(bill.chiSoNuocCu) || 0,
            });
          }
          setBills((prev) => prev.filter((b) => b.id !== bill.id));
          toast.success(
            restoreMeters && bill.roomId
              ? `Đã xóa hóa đơn và khôi phục chỉ số cũ cho phòng ${bill.soPhong}!`
              : "Đã xóa hóa đơn!"
          );
        } catch (error) {
          console.error("Lỗi xóa hóa đơn:", error);
          toast.error("Lỗi khi xóa hóa đơn.");
        } finally {
          hideConfirm();
        }
      },
    });
  };

  useEffect(() => {
    const fetchBillingInfo = async () => {
      if (!currentUser?.uid) return;
      try {
        const userDocRef = doc(db, "users", currentUser.uid);
        const userSnap = await getDoc(userDocRef);
        if (userSnap.exists()) {
          const data = userSnap.data();
          setBillingInfo({
            bankBin: data.bankBin || "",
            bankName: data.bankName || "",
            bankAccount: data.bankAccount || "",
            bankHolder: data.bankHolder || "",
            qrCodeUrl: data.qrCodeUrl || "",
          });
        }
      } catch (error) {
        console.error("Lỗi tải thông tin thanh toán:", error);
      }
    };
    fetchBillingInfo();
  }, [currentUser]);

  useEffect(() => {
    const fetchBillsByMonth = async () => {
      setLoading(true);
      try {
        const userHouseIds = houses.map((h) => h.id);
        const chunks = [];
        for (let i = 0; i < userHouseIds.length; i += 30) {
          chunks.push(userHouseIds.slice(i, i + 30));
        }

        const snapshots = await Promise.all(
          chunks.map((chunk) =>
            getDocs(
              query(
                collection(db, "bills"),
                where("houseId", "in", chunk),
                where("thang", "==", parseInt(selectedMonth, 10)),
                where("nam", "==", parseInt(selectedYear, 10))
              )
            )
          )
        );

        const allBills = snapshots.flatMap((snap) =>
          snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        );

        setBills(allBills);
      } catch (error) {
        console.error("Lỗi tải hóa đơn:", error);
      } finally {
        setLoading(false);
      }
    };

    if (loadingHouses) return;
    if (selectedMonth && selectedYear && houses.length > 0) {
      fetchBillsByMonth();
    } else if (houses.length === 0) {
      setBills([]);
    }
  }, [selectedMonth, selectedYear, houses, loadingHouses]);

  useEffect(() => {
    let tempBills = bills;

    if (selectedHouseId) {
      tempBills = tempBills.filter((b) => b.houseId === selectedHouseId);
    }

    const uniqueLatest = {};
    tempBills.forEach((bill) => {
      const key = `${bill.roomId}-${bill.thang}-${bill.nam}`;
      const current = uniqueLatest[key];
      if (
        !current ||
        (bill.createdAt?.toDate?.() || 0) > (current.createdAt?.toDate?.() || 0)
      ) {
        uniqueLatest[key] = bill;
      }
    });

    setFilteredBills(Object.values(uniqueLatest));
  }, [selectedHouseId, bills]);

  const summaryStats = useMemo(() => {
    let total = 0;
    let roomTotal = 0;
    let utilityTotal = 0;
    filteredBills.forEach((b) => {
      total += Number(b.tongTien) || 0;
      roomTotal += Number(b.tienPhong) || 0;
      utilityTotal +=
        (Number(b.tienDien) || 0) +
        (Number(b.tienNuoc) || 0) +
        (Number(b.tienRac) || 0) +
        (Number(b.tienInternet) || 0);
    });
    return { total, roomTotal, utilityTotal, count: filteredBills.length };
  }, [filteredBills]);

  const requestSort = (key) => {
    let direction = "asc";
    if (sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  const sortedBills = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const sortableItems = filteredBills.filter((b) => {
      if (!q) return true;
      const roomMatch = String(b.soPhong || "").toLowerCase().includes(q);
      const tenantMatch = String(b.tenKhach || "").toLowerCase().includes(q);
      const houseMatch = (houses.find((h) => h.id === b.houseId)?.tenNhaTro || "").toLowerCase().includes(q);
      return roomMatch || tenantMatch || houseMatch;
    });

    if (sortConfig.key !== null) {
      sortableItems.sort((a, b) => {
        let aValue, bValue;
        switch (sortConfig.key) {
          case "time":
            aValue = a.nam * 100 + a.thang;
            bValue = b.nam * 100 + b.thang;
            break;
          case "house":
            aValue = (houses.find((h) => h.id === a.houseId)?.tenNhaTro || "").toLowerCase();
            bValue = (houses.find((h) => h.id === b.houseId)?.tenNhaTro || "").toLowerCase();
            break;
          case "room":
            return sortConfig.direction === "asc"
              ? String(a.soPhong).localeCompare(String(b.soPhong), undefined, { numeric: true, sensitivity: "base" })
              : String(b.soPhong).localeCompare(String(a.soPhong), undefined, { numeric: true, sensitivity: "base" });
          case "adjustmentAmount":
            aValue = a.adjustmentAmount || 0;
            bValue = b.adjustmentAmount || 0;
            break;
          default:
            aValue = a[sortConfig.key] || 0;
            bValue = b[sortConfig.key] || 0;
        }

        if (sortConfig.key !== "room") {
          if (aValue < bValue) return sortConfig.direction === "asc" ? -1 : 1;
          if (aValue > bValue) return sortConfig.direction === "asc" ? 1 : -1;
          return String(a.soPhong).localeCompare(String(b.soPhong), undefined, { numeric: true, sensitivity: "base" });
        }
        return 0;
      });
    }
    return sortableItems;
  }, [filteredBills, sortConfig, houses, searchTerm]);

  const SortIcon = ({ column }) => {
    if (sortConfig.key !== column)
      return (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3.5 h-3.5 text-slate-300 ml-1" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 15 12 18.75 15.75 15m-7.5-6L12 5.25 15.75 9" />
        </svg>
      );
    if (sortConfig.direction === "asc")
      return (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5 text-primary ml-1" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 15.75 7.5-7.5 7.5 7.5" />
        </svg>
      );
    return (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5 text-primary ml-1" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
      </svg>
    );
  };

  const exportToExcel = () => {
    const house = houses.find((h) => h.id === selectedHouseId);
    const houseNameStr = house ? house.tenNhaTro : "Tat_ca";
    const data = sortedBills.map((b) => {
      const dienCu = Number(b.chiSoDienCu) || 0;
      const dienMoi = Number(b.chiSoDienMoi) || 0;
      const nuocCu = Number(b.chiSoNuocCu) || 0;
      const nuocMoi = Number(b.chiSoNuocMoi) || 0;
      return {
        "Kỳ hóa đơn": `${b.thang}/${b.nam}`,
        "Nhà trọ": getHouseName(b.houseId),
        "Phòng": b.soPhong,
        "Khách thuê": b.tenKhach || "",
        "Tiền phòng": Number(b.tienPhong) || 0,
        "Điện cũ": dienCu,
        "Điện mới": dienMoi,
        "Số điện (kWh)": Math.max(0, dienMoi - dienCu),
        "Tiền điện": Number(b.tienDien) || 0,
        "Nước cũ": nuocCu,
        "Nước mới": nuocMoi,
        "Số nước (m³)": Math.max(0, nuocMoi - nuocCu),
        "Tiền nước": Number(b.tienNuoc) || 0,
        "Tiền rác": Number(b.tienRac) || 0,
        "Internet": Number(b.tienInternet) || 0,
        "Điều chỉnh": Number(b.adjustmentAmount) || 0,
        "Tổng cộng": Number(b.tongTien) || 0,
        "Ghi chú": b.adjustmentNote || "",
      };
    });
    const worksheet = XLSX.utils.json_to_sheet(data);
    worksheet["!cols"] = [
      { wch: 12 }, { wch: 20 }, { wch: 10 }, { wch: 20 }, { wch: 15 },
      { wch: 10 }, { wch: 10 }, { wch: 14 }, { wch: 15 },
      { wch: 10 }, { wch: 10 }, { wch: 14 }, { wch: 15 },
      { wch: 14 }, { wch: 14 }, { wch: 15 }, { wch: 18 }, { wch: 32 },
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Hóa đơn");
    XLSX.writeFile(workbook, `Hoa_don_${houseNameStr}_${selectedMonth}_${selectedYear}.xlsx`);
  };

  const thBase = "px-3 py-3 text-xs font-semibold text-slate-600 cursor-pointer hover:bg-slate-100 transition select-none whitespace-nowrap align-middle border-b border-slate-200";
  const tdBase = "px-3 py-3 whitespace-nowrap text-sm text-slate-700 align-middle border-b border-slate-100 tabular-nums";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Lịch sử hóa đơn</h1>
          <p className="text-sm text-slate-600 mt-1">
            Tra cứu, xuất bảng kê Excel hoặc tải phiếu thu hình ảnh kèm mã VietQR
          </p>
        </div>
      </div>

      {/* Bộ lọc & nút xuất dữ liệu */}
      <div className="section-card mb-0">
        <div className="flex flex-wrap gap-4 items-end">
          <div className="form-group mb-0 w-full sm:w-auto min-w-[210px] flex-1 sm:flex-initial">
            <label className="form-label" htmlFor="invoice-house-filter">
              Nhà trọ
            </label>
            <select
              id="invoice-house-filter"
              className="form-input"
              value={selectedHouseId}
              onChange={(e) => setSelectedHouseId(e.target.value)}
            >
              <option value="">Tất cả nhà trọ</option>
              {houses.map((house) => (
                <option key={house.id} value={house.id}>
                  {house.tenNhaTro}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group mb-0 w-full sm:w-auto min-w-[160px]">
            <label className="form-label" htmlFor="invoice-month-picker">
              Kỳ hóa đơn
            </label>
            <DatePicker
              id="invoice-month-picker"
              selected={filterDate}
              onChange={(date) => {
                setFilterDate(date);
                if (date) {
                  setSelectedMonth(date.getMonth() + 1);
                  setSelectedYear(date.getFullYear());
                }
              }}
              dateFormat="MM/yyyy"
              showMonthYearPicker
              showFullMonthYearPicker
              className="form-input w-full tabular-nums"
              wrapperClassName="w-full"
            />
          </div>

          <div className="form-group mb-0 w-full sm:w-auto min-w-[220px] flex-1">
            <label className="form-label" htmlFor="invoice-search-input">
              Tìm phòng / khách thuê
            </label>
            <input
              id="invoice-search-input"
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Nhập số phòng hoặc tên khách..."
              className="form-input"
            />
          </div>

          <div className="flex flex-wrap gap-2.5 w-full sm:w-auto">
            <Button
              variant="success"
              onClick={exportToExcel}
              disabled={sortedBills.length === 0}
              className="whitespace-nowrap flex-1 sm:flex-initial"
            >
              Xuất Excel
            </Button>
            <ExportAllInvoicesAsZip
              bills={sortedBills}
              houseName={getHouseName(selectedHouseId) || "All"}
              thang={selectedMonth}
              nam={selectedYear}
              houses={houses}
              billingInfo={billingInfo}
            />
          </div>
        </div>

        {/* Thống kê tổng hợp kỳ đang chọn */}
        {filteredBills.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-6 border-t border-slate-100">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-semibold text-slate-500">Tổng giá trị hóa đơn T{selectedMonth}/{selectedYear}</p>
              <p className="text-2xl font-bold text-primary tabular-nums mt-1">
                {formatCurrency(summaryStats.total)} đ
              </p>
              <p className="text-xs text-slate-500 mt-1">{summaryStats.count} phòng đã lập hóa đơn</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-semibold text-slate-500">Tổng tiền phòng</p>
              <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">
                {formatCurrency(summaryStats.roomTotal)} đ
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-semibold text-slate-500">Điện, Nước & Dịch vụ</p>
              <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">
                {formatCurrency(summaryStats.utilityTotal)} đ
              </p>
            </div>
          </div>
        )}
      </div>

      {loading || loadingHouses ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <Skeleton.Table rows={6} cols={6} />
        </div>
      ) : sortedBills.length > 0 ? (
        <>
          {/* DESKTOP TABLE VIEW (lg+) */}
          <div className="hidden lg:block bg-white shadow-xs border border-slate-200 rounded-2xl overflow-hidden animate-fade-in">
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <th className={`${thBase} text-center`} onClick={() => requestSort("time")}>
                      <div className="flex items-center justify-center">Kỳ <SortIcon column="time" /></div>
                    </th>
                    <th className={`${thBase} text-left`} onClick={() => requestSort("house")}>
                      <div className="flex items-center justify-start">Nhà trọ <SortIcon column="house" /></div>
                    </th>
                    <th className={`${thBase} text-center`} onClick={() => requestSort("room")}>
                      <div className="flex items-center justify-center">Phòng <SortIcon column="room" /></div>
                    </th>
                    <th className={`${thBase} text-right`} onClick={() => requestSort("tienPhong")}>
                      <div className="flex items-center justify-end">Tiền phòng <SortIcon column="tienPhong" /></div>
                    </th>
                    <th className={`${thBase} text-right`} onClick={() => requestSort("tienDien")}>
                      <div className="flex items-center justify-end">Điện <SortIcon column="tienDien" /></div>
                    </th>
                    <th className={`${thBase} text-right`} onClick={() => requestSort("tienNuoc")}>
                      <div className="flex items-center justify-end">Nước <SortIcon column="tienNuoc" /></div>
                    </th>
                    <th className={`${thBase} text-right`} onClick={() => requestSort("tienRac")}>
                      <div className="flex items-center justify-end">Tiền rác <SortIcon column="tienRac" /></div>
                    </th>
                    <th className={`${thBase} text-right`} onClick={() => requestSort("tienInternet")}>
                      <div className="flex items-center justify-end">Internet <SortIcon column="tienInternet" /></div>
                    </th>
                    <th className={`${thBase} text-right`} onClick={() => requestSort("adjustmentAmount")}>
                      <div className="flex items-center justify-end">Điều chỉnh <SortIcon column="adjustmentAmount" /></div>
                    </th>
                    <th className={`${thBase} text-right`} onClick={() => requestSort("tongTien")}>
                      <div className="flex items-center justify-end">Tổng cộng <SortIcon column="tongTien" /></div>
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold text-slate-600 text-center border-b border-slate-200">
                      Thao tác
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white">
                  {sortedBills.map((bill) => (
                    <tr key={bill.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className={`${tdBase} text-center text-slate-500 font-medium`}>
                        {bill.thang}/{bill.nam}
                      </td>
                      <td className={`${tdBase} text-left font-sans font-medium text-slate-800`} title={getHouseName(bill.houseId)}>
                        <div>{getHouseName(bill.houseId)}</div>
                        {bill.tenKhach && <div className="text-xs text-slate-500 font-normal">{bill.tenKhach}</div>}
                      </td>
                      <td className={`${tdBase} text-center`}>
                        <span className="inline-block bg-primary/5 text-primary font-bold px-2.5 py-1 rounded-lg border border-primary/20 text-sm">
                          {bill.soPhong}
                        </span>
                      </td>
                      <td className={`${tdBase} text-right`}>{formatCurrency(bill.tienPhong)}</td>
                      <td className={`${tdBase} text-right`}>{formatCurrency(bill.tienDien)}</td>
                      <td className={`${tdBase} text-right`}>{formatCurrency(bill.tienNuoc)}</td>
                      <td className={`${tdBase} text-right`}>{formatCurrency(bill.tienRac)}</td>
                      <td className={`${tdBase} text-right`}>{formatCurrency(bill.tienInternet)}</td>
                      <td className={`${tdBase} text-right whitespace-normal max-w-[140px]`}>
                        {Number(bill.adjustmentAmount) !== 0 ? (
                          <div className="flex flex-col items-end">
                            <span className={`font-bold ${bill.adjustmentAmount > 0 ? "text-amber-700" : "text-emerald-700"}`}>
                              {bill.adjustmentAmount > 0 ? `+${formatCurrency(bill.adjustmentAmount)}` : formatCurrency(bill.adjustmentAmount)}
                            </span>
                            {bill.adjustmentNote && (
                              <span className="font-sans text-[11px] text-slate-500 italic break-words leading-tight text-right">
                                {bill.adjustmentNote}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className={`${tdBase} text-right`}>
                        <span className="font-bold text-primary text-base">{formatCurrency(bill.tongTien)}</span>
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap text-center border-b border-slate-100">
                        <div className="flex items-center justify-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => setPreviewBill(bill)}
                            className="btn-icon-hover"
                            title="Xem trước phiếu thu"
                            aria-label={`Xem trước phiếu thu phòng ${bill.soPhong}`}
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5" aria-hidden="true">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
                              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                            </svg>
                          </button>

                          <ExportInvoiceAsImage
                            bill={bill}
                            houseDetails={getHouseDetails(bill.houseId)}
                            billingInfo={billingInfo}
                          />

                          <button
                            type="button"
                            onClick={() => handleDeleteBill(bill)}
                            className="btn-icon-hover text-red-500 hover:text-red-700 hover:bg-red-50"
                            title="Xóa hóa đơn"
                            aria-label={`Xóa hóa đơn phòng ${bill.soPhong}`}
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5" aria-hidden="true">
                              <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* MOBILE & TABLET CARD VIEW (< lg) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:hidden animate-fade-in">
            {sortedBills.map((bill) => (
              <div key={bill.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex items-center justify-center bg-primary/10 text-primary font-bold px-3 py-1.5 rounded-xl text-base tabular-nums">
                        P.{bill.soPhong}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{getHouseName(bill.houseId)}</p>
                        <p className="text-xs text-slate-500">
                          Tháng {bill.thang}/{bill.nam}
                          {bill.tenKhach ? ` · ${bill.tenKhach}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="block text-[11px] font-medium text-slate-500">Tổng cộng</span>
                      <span className="text-lg font-extrabold text-primary tabular-nums">
                        {formatCurrency(bill.tongTien)} đ
                      </span>
                    </div>
                  </div>

                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-slate-600 mt-3 tabular-nums">
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Tiền phòng:</dt>
                      <dd className="font-semibold text-slate-800">{formatCurrency(bill.tienPhong)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Điện:</dt>
                      <dd className="font-semibold text-slate-800">{formatCurrency(bill.tienDien)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Nước:</dt>
                      <dd className="font-semibold text-slate-800">{formatCurrency(bill.tienNuoc)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Rác + Net:</dt>
                      <dd className="font-semibold text-slate-800">
                        {formatCurrency((Number(bill.tienRac) || 0) + (Number(bill.tienInternet) || 0))}
                      </dd>
                    </div>
                    {Number(bill.adjustmentAmount) !== 0 && (
                      <div className="col-span-2 flex justify-between pt-1 border-t border-slate-100">
                        <dt className="text-amber-700 italic truncate pr-2">{bill.adjustmentNote || "Điều chỉnh"}:</dt>
                        <dd className={`font-bold ${bill.adjustmentAmount > 0 ? "text-amber-700" : "text-emerald-700"}`}>
                          {bill.adjustmentAmount > 0 ? `+${formatCurrency(bill.adjustmentAmount)}` : formatCurrency(bill.adjustmentAmount)}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setPreviewBill(bill)}
                    aria-label={`Xem trước phiếu thu phòng ${bill.soPhong}`}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-primary transition-colors flex-1 cursor-pointer"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                    </svg>
                    <span>Xem phiếu</span>
                  </button>

                  <ExportInvoiceAsImage
                    bill={bill}
                    houseDetails={getHouseDetails(bill.houseId)}
                    billingInfo={billingInfo}
                    showLabel
                  />

                  <button
                    type="button"
                    onClick={() => handleDeleteBill(bill)}
                    aria-label={`Xóa hóa đơn phòng ${bill.soPhong}`}
                    className="inline-flex items-center justify-center min-h-[42px] min-w-[42px] p-2 rounded-xl border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 transition-colors cursor-pointer"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="text-center p-12 bg-white rounded-2xl border border-dashed border-slate-300">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.2} stroke="currentColor" className="w-12 h-12 text-slate-300 mx-auto mb-3" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
          </svg>
          <p className="text-sm font-medium text-slate-600">
            {filteredBills.length > 0
              ? `Không có hóa đơn nào khớp từ khóa "${searchTerm}".`
              : `Chưa có hóa đơn nào trong tháng ${selectedMonth}/${selectedYear}.`}
          </p>
        </div>
      )}

      {previewBill && (
        <InvoicePreviewModal
          isOpen={!!previewBill}
          onClose={() => setPreviewBill(null)}
          bill={previewBill}
          houseDetails={getHouseDetails(previewBill.houseId)}
          billingInfo={billingInfo}
        />
      )}

      <ConfirmModal {...confirmState} onCancel={hideConfirm} />
    </div>
  );
}

export default InvoiceManager;
