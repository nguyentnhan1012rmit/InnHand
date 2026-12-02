import React, { useEffect, useState, useMemo } from "react";
import { db } from "../firebaseConfig";
import { collection, getDocs, query, where, doc, getDoc, deleteDoc, updateDoc, Timestamp } from "firebase/firestore";

import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import * as XLSX from "xlsx";
import { formatCurrency } from "../utils/formatters";
import { useAuth } from "../context/AuthContext";

// Import components
import ExportInvoiceAsImage from "../components/ExportInvoiceAsImage";
import ExportAllInvoicesAsZip from "../components/ExportAllInvoicesAsZip";
import InvoicePreviewModal from "../components/InvoicePreviewModal";
import ConfirmModal from "../components/ui/ConfirmModal";
import Skeleton from "../components/ui/Skeleton";
import { useConfirm } from "../hooks/useConfirm";
import { useHouses } from "../hooks/useHouses";
import Button from "../components/ui/Button";
import { toast } from "react-toastify";
import { getZaloLink } from "../utils/vietqr";

function InvoiceManager() {
  const { currentUser } = useAuth();
  const { houses, loadingHouses } = useHouses();
  const [bills, setBills] = useState([]);
  const [filteredBills, setFilteredBills] = useState([]);
  const [selectedHouseId, setSelectedHouseId] = useState("");

  const [filterDate, setFilterDate] = useState(new Date());
  const [selectedMonth, setSelectedMonth] = useState(filterDate.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(filterDate.getFullYear());
  const [loading, setLoading] = useState(false);

  const [sortConfig, setSortConfig] = useState({ key: 'house', direction: 'asc' });
  const [statusFilter, setStatusFilter] = useState("all"); // 'all' | 'unpaid' | 'paid'
  const [roomsMap, setRoomsMap] = useState({});
  const [togglingId, setTogglingId] = useState(null);

  // State thông tin thanh toán (Bank + QR)
  const [billingInfo, setBillingInfo] = useState({
    bankBin: "",
    bankName: "",
    bankAccount: "",
    bankHolder: "",
    qrCodeUrl: ""
  });

  const [previewBill, setPreviewBill] = useState(null); // State cho modal preview
  const { confirmState, showConfirm, hideConfirm } = useConfirm();

  // --- XÓA HÓA ĐƠN ---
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
          setBills(prev => prev.filter(b => b.id !== bill.id));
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
      }
    });
  };

  // 0. Tải thông tin thanh toán của chủ trọ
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
            qrCodeUrl: data.qrCodeUrl || ""
          });
        }
      } catch (error) {
        console.error("Lỗi tải thông tin thanh toán:", error);
      }
    };
    fetchBillingInfo();
  }, [currentUser]);

  // 1. Tải hóa đơn
  useEffect(() => {
    const fetchBillsByMonth = async () => {
      setLoading(true);
      try {
        const userHouseIds = houses.map(h => h.id);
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
                where("thang", "==", parseInt(selectedMonth)),
                where("nam", "==", parseInt(selectedYear))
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

  // 1b. Tải danh sách phòng (lấy tên khách + SĐT để gửi Zalo nhanh)
  useEffect(() => {
    const fetchRooms = async () => {
      if (loadingHouses || houses.length === 0) {
        setRoomsMap({});
        return;
      }
      try {
        const ids = houses.map(h => h.id);
        const chunks = [];
        for (let i = 0; i < ids.length; i += 30) chunks.push(ids.slice(i, i + 30));
        const snaps = await Promise.all(
          chunks.map(chunk => getDocs(query(collection(db, "rooms"), where("houseId", "in", chunk))))
        );
        const map = {};
        snaps.forEach(snap => snap.docs.forEach(d => { map[d.id] = { id: d.id, ...d.data() }; }));
        setRoomsMap(map);
      } catch (error) {
        console.error("Lỗi tải phòng:", error);
      }
    };
    fetchRooms();
  }, [houses, loadingHouses]);

  // --- ĐỔI TRẠNG THÁI THANH TOÁN ---
  const handleToggleStatus = async (bill) => {
    if (togglingId) return;
    const nextStatus = bill.status === "paid" ? "unpaid" : "paid";
    const paidAt = nextStatus === "paid" ? Timestamp.now() : null;
    setTogglingId(bill.id);
    try {
      await updateDoc(doc(db, "bills", bill.id), { status: nextStatus, paidAt });
      setBills(prev => prev.map(b => (b.id === bill.id ? { ...b, status: nextStatus, paidAt } : b)));
      toast.success(nextStatus === "paid" ? `Phòng ${bill.soPhong}: Đã thu tiền` : `Phòng ${bill.soPhong}: Chuyển về Chưa thu`);
    } catch (error) {
      console.error("Lỗi cập nhật trạng thái:", error);
      toast.error("Không thể cập nhật trạng thái thanh toán.");
    } finally {
      setTogglingId(null);
    }
  };

  // 3. Lọc Client-side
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

  // Thống kê theo trạng thái (trên tập đã lọc theo nhà trọ)
  const statusStats = useMemo(() => {
    let total = 0, paid = 0, paidCount = 0;
    filteredBills.forEach(b => {
      const amount = Number(b.tongTien) || 0;
      total += amount;
      if (b.status === "paid") { paid += amount; paidCount += 1; }
    });
    return { total, paid, unpaid: total - paid, paidCount, unpaidCount: filteredBills.length - paidCount, count: filteredBills.length };
  }, [filteredBills]);

  // --- SORTING ---
  const requestSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const sortedBills = useMemo(() => {
    let sortableItems = filteredBills.filter(b => {
      if (statusFilter === "paid") return b.status === "paid";
      if (statusFilter === "unpaid") return b.status !== "paid";
      return true;
    });
    if (sortConfig.key !== null) {
      sortableItems.sort((a, b) => {
        let aValue, bValue;
        switch (sortConfig.key) {
          case 'time':
            aValue = a.nam * 100 + a.thang;
            bValue = b.nam * 100 + b.thang;
            break;
          case 'house':
            aValue = (houses.find(h => h.id === a.houseId)?.tenNhaTro || "").toLowerCase();
            bValue = (houses.find(h => h.id === b.houseId)?.tenNhaTro || "").toLowerCase();
            break;
          case 'room':
            return sortConfig.direction === 'asc' 
                ? String(a.soPhong).localeCompare(String(b.soPhong), undefined, { numeric: true, sensitivity: 'base' })
                : String(b.soPhong).localeCompare(String(a.soPhong), undefined, { numeric: true, sensitivity: 'base' });
          case 'adjustmentAmount':
            aValue = a.adjustmentAmount || 0;
            bValue = b.adjustmentAmount || 0;
            break;
          case 'status':
            aValue = a.status === "paid" ? 1 : 0;
            bValue = b.status === "paid" ? 1 : 0;
            break;
          default:
            aValue = a[sortConfig.key] || 0;
            bValue = b[sortConfig.key] || 0;
        }

        if (sortConfig.key !== 'room') {
            if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
            if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
            // Fallback: nếu bằng nhau (vd trùng Nhà Trọ) thì luôn ưu tiên sắp xếp số phòng tăng dần
            return String(a.soPhong).localeCompare(String(b.soPhong), undefined, { numeric: true, sensitivity: 'base' });
        }
        return 0;
      });
    }
    return sortableItems;
  }, [filteredBills, sortConfig, houses, statusFilter]);

  const SortIcon = ({ column }) => {
    if (sortConfig.key !== column) return <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3.5 h-3.5 text-gray-300 ml-1"><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 15 12 18.75 15.75 15m-7.5-6L12 5.25 15.75 9" /></svg>;
    if (sortConfig.direction === 'asc') return <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5 text-primary ml-1"><path strokeLinecap="round" strokeLinejoin="round" d="m4.5 15.75 7.5-7.5 7.5 7.5" /></svg>;
    return <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5 text-primary ml-1"><path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" /></svg>;
  };

  const getHouseDetails = (houseId) => houses.find((h) => h.id === houseId) || {};
  const getHouseName = (houseId) => houses.find((h) => h.id === houseId)?.tenNhaTro || "";

  const exportToExcel = () => {
    const house = houses.find((h) => h.id === selectedHouseId);
    const houseNameStr = house ? house.tenNhaTro : "Tat_ca";
    const data = sortedBills.map((b) => {
      const dienCu = Number(b.chiSoDienCu) || 0;
      const dienMoi = Number(b.chiSoDienMoi) || 0;
      const nuocCu = Number(b.chiSoNuocCu) || 0;
      const nuocMoi = Number(b.chiSoNuocMoi) || 0;
      return {
        "Ngày & Tháng": `${b.thang}/${b.nam}`,
        "Nhà trọ": getHouseName(b.houseId),
        "Phòng": b.soPhong,
        "Tiền phòng": Number(b.tienPhong) || 0,
        "Điện cũ": dienCu,
        "Điện mới": dienMoi,
        "Số điện (kWh)": Math.max(0, dienMoi - dienCu),
        "Điện": Number(b.tienDien) || 0,
        "Nước cũ": nuocCu,
        "Nước mới": nuocMoi,
        "Số nước (m³)": Math.max(0, nuocMoi - nuocCu),
        "Nước": Number(b.tienNuoc) || 0,
        "Tiền rác": Number(b.tienRac) || 0,
        "Internet": Number(b.tienInternet) || 0,
        "Điều chỉnh": Number(b.adjustmentAmount) || 0,
        "Tổng cộng": Number(b.tongTien) || 0,
        "Trạng thái": b.status === "paid" ? "Đã thu" : "Chưa thu",
        "Ghi chú": b.adjustmentNote || "",
      };
    });
    const worksheet = XLSX.utils.json_to_sheet(data);
    worksheet['!cols'] = [
      { wch: 14 }, { wch: 20 }, { wch: 10 }, { wch: 15 },
      { wch: 10 }, { wch: 10 }, { wch: 14 }, { wch: 15 },
      { wch: 10 }, { wch: 10 }, { wch: 14 }, { wch: 15 },
      { wch: 14 }, { wch: 14 }, { wch: 15 }, { wch: 18 },
      { wch: 14 }, { wch: 35 }
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Hóa đơn");
    XLSX.writeFile(workbook, `Hoa_don_${houseNameStr}_${selectedMonth}_${selectedYear}.xlsx`);
  };

  // --- STYLES ĐỒNG BỘ ---
  const thBase = "px-3 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition select-none group whitespace-nowrap align-middle border-b";
  const tdBase = "px-3 py-3 whitespace-nowrap text-sm text-gray-700 align-middle border-b";

  const thCenter = `${thBase} text-center`;
  const thLeft = `${thBase} text-left`;
  const tdCenter = `${tdBase} text-center`;
  const tdLeft = `${tdBase} text-left`;
  const thRight = `${thBase} text-right`;
  const tdRight = `${tdBase} text-right`;

  const divCenter = "flex items-center justify-center gap-1";
  const divLeft = "flex items-center justify-start gap-1";
  const divRight = "flex items-center justify-end gap-1";

  return (
    <div className="section-card">
      <div className="flex justify-center mb-6">
        <h2 className="page-title border-none mb-0">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-primary inline-block mr-2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
          </svg>
          Quản lý hóa đơn
        </h2>
      </div>

      {/* Thống kê Tổng / Đã thu / Còn nợ */}
      {filteredBills.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
            <p className="text-xs font-bold uppercase text-primary">Tổng doanh thu T{selectedMonth}/{selectedYear}</p>
            <p className="text-2xl font-bold text-primary-dark tabular-nums mt-1">{formatCurrency(statusStats.total)} đ</p>
            <p className="text-xs text-gray-500 mt-1">{statusStats.count} hóa đơn</p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-xs font-bold uppercase text-emerald-700">Đã thu</p>
            <p className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">{formatCurrency(statusStats.paid)} đ</p>
            <p className="text-xs text-emerald-700/80 mt-1">{statusStats.paidCount} phòng đã đóng</p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-xs font-bold uppercase text-amber-700">Còn phải thu (Công nợ)</p>
            <p className="text-2xl font-bold text-amber-700 tabular-nums mt-1">{formatCurrency(statusStats.unpaid)} đ</p>
            <p className="text-xs text-amber-700/80 mt-1">{statusStats.unpaidCount} phòng chưa đóng</p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-4 items-end mb-6">
        <div className="form-group mb-0 w-full sm:w-auto min-w-[200px]">
          <label className="form-label">Lọc theo Nhà trọ</label>
          <select
            className="form-input"
            value={selectedHouseId}
            onChange={(e) => setSelectedHouseId(e.target.value)}
          >
            <option value="">-- Tất cả nhà trọ --</option>
            {houses.map((house) => (
              <option key={house.id} value={house.id}>{house.tenNhaTro}</option>
            ))}
          </select>
        </div>

        <div className="form-group mb-0 w-full sm:w-auto min-w-[180px]">
          <label className="form-label">Chọn tháng & năm</label>
          <div className="w-full">
            <DatePicker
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
              className="form-input w-full"
              wrapperClassName="w-full"
            />
          </div>
        </div>

        <div className="form-group mb-0 w-full sm:w-auto min-w-[160px]">
          <label className="form-label" htmlFor="status-filter">Trạng thái</label>
          <select
            id="status-filter"
            className="form-input"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">Tất cả ({statusStats.count})</option>
            <option value="unpaid">Chưa thu ({statusStats.unpaidCount})</option>
            <option value="paid">Đã thu ({statusStats.paidCount})</option>
          </select>
        </div>

        <div className="flex gap-2 pb-0.5 w-full sm:w-auto">
          <Button
            variant="success"
            onClick={exportToExcel}
            disabled={sortedBills.length === 0}
            className="whitespace-nowrap"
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

      {loading || loadingHouses ? (
        <div className="py-4">
          <Skeleton.Table rows={6} cols={6} />
        </div>
      ) : sortedBills.length > 0 ? (
        <div className="bg-white shadow-sm border border-gray-200 rounded-xl overflow-hidden animate-fade-in-up">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className={`${thCenter}`} onClick={() => requestSort('time')}>
                    <div className={divCenter}>Ngày <SortIcon column="time" /></div>
                  </th>
                  <th className={`${thLeft}`} onClick={() => requestSort('house')}>
                    <div className={divLeft}>Nhà trọ <SortIcon column="house" /></div>
                  </th>
                  <th className={`${thCenter}`} onClick={() => requestSort('room')}>
                    <div className={divCenter}>Phòng <SortIcon column="room" /></div>
                  </th>
                  <th className={thRight} onClick={() => requestSort('tienPhong')}>
                    <div className={divRight}>Tiền phòng <SortIcon column="tienPhong" /></div>
                  </th>
                  <th className={thRight} onClick={() => requestSort('tienDien')}>
                    <div className={divRight}>Điện <SortIcon column="tienDien" /></div>
                  </th>
                  <th className={thRight} onClick={() => requestSort('tienNuoc')}>
                    <div className={divRight}>Nước <SortIcon column="tienNuoc" /></div>
                  </th>
                  <th className={thRight} onClick={() => requestSort('tienRac')}>
                    <div className={divRight}>Tiền rác <SortIcon column="tienRac" /></div>
                  </th>
                  <th className={thRight} onClick={() => requestSort('tienInternet')}>
                    <div className={divRight}>Internet <SortIcon column="tienInternet" /></div>
                  </th>
                  <th className={`${thRight} w-28`} onClick={() => requestSort('adjustmentAmount')}>
                    <div className={divRight}>Điều chỉnh <SortIcon column="adjustmentAmount" /></div>
                  </th>
                  <th className={thRight} onClick={() => requestSort('tongTien')}>
                    <div className={divRight}>Tổng cộng <SortIcon column="tongTien" /></div>
                  </th>
                  <th className={thCenter} onClick={() => requestSort('status')}>
                    <div className={divCenter}>Trạng thái <SortIcon column="status" /></div>
                  </th>
                  <th className="px-4 py-4 w-14"></th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {sortedBills.map((bill) => (
                  <tr key={bill.id} className="hover:bg-gray-50 transition duration-150">
                    <td className={tdCenter}><span className="text-gray-500 font-medium">{bill.thang}/{bill.nam}</span></td>
                    <td className={`${tdLeft} font-medium text-gray-800`} title={getHouseName(bill.houseId)}>{getHouseName(bill.houseId)}</td>

                    {/* UI CỘT PHÒNG MỚI - ĐỒNG BỘ VỚI BILLING CALCULATOR */}
                    <td className={tdCenter}>
                      <span className="inline-block bg-white text-primary font-bold px-3 py-1 rounded-lg border border-primary/20 shadow-sm text-base">
                        {bill.soPhong}
                      </span>
                    </td>

                    <td className={tdRight}>{formatCurrency(bill.tienPhong)}</td>
                    <td className={tdRight}>{formatCurrency(bill.tienDien)}</td>
                    <td className={tdRight}>{formatCurrency(bill.tienNuoc)}</td>
                    <td className={tdRight}>{formatCurrency(bill.tienRac)}</td>
                    <td className={tdRight}>{formatCurrency(bill.tienInternet)}</td>

                    {/* UI CỘT ĐIỀU CHỈNH MỚI */}
                    <td className={`${tdRight} whitespace-normal max-w-[120px]`}>
                      {bill.adjustmentAmount !== 0 ? (
                        <div className="flex flex-col items-end">
                          <span className={`font-bold ${bill.adjustmentAmount > 0 ? "text-orange-600" : "text-emerald-600"}`}>
                            {formatCurrency(bill.adjustmentAmount)}
                          </span>
                          {bill.adjustmentNote && (
                            <span className="text-[10px] text-gray-500 italic break-words leading-tight text-right">{bill.adjustmentNote}</span>
                          )}
                        </div>
                      ) : <span className="text-gray-300 pr-2">-</span>}
                    </td>

                    <td className={tdRight}>
                      <span className="font-bold text-primary-dark text-base tabular-nums">{formatCurrency(bill.tongTien)}</span>
                    </td>
                    <td className={tdCenter}>
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(bill)}
                        disabled={togglingId === bill.id}
                        aria-label={`Đổi trạng thái thanh toán phòng ${bill.soPhong}`}
                        title={bill.status === "paid" ? "Bấm để chuyển về Chưa thu" : "Bấm để đánh dấu Đã thu"}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold border transition disabled:opacity-50 ${bill.status === "paid"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                          : "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${bill.status === "paid" ? "bg-emerald-500" : "bg-amber-500"}`} />
                        {bill.status === "paid" ? "Đã thu" : "Chưa thu"}
                      </button>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-center">
                      <div className="flex items-center justify-center gap-1">
                        {/* Nút Xem Trước (Mắt) */}
                        <button
                          onClick={() => setPreviewBill(bill)}
                          className="btn-icon-hover"
                          title="Xem trước hóa đơn"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                          </svg>
                        </button>

                        <ExportInvoiceAsImage
                          bill={bill}
                          houseDetails={getHouseDetails(bill.houseId)}
                          billingInfo={billingInfo}
                        />

                        {/* Nút gửi Zalo nhanh */}
                        {getZaloLink(roomsMap[bill.roomId]?.soDienThoai || bill.soDienThoai) && (
                          <a
                            href={getZaloLink(roomsMap[bill.roomId]?.soDienThoai || bill.soDienThoai)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-icon-hover text-sky-600 hover:text-sky-700 hover:bg-sky-50 font-bold text-[11px]"
                            title={`Gửi Zalo cho ${roomsMap[bill.roomId]?.tenKhach || "khách"} (${roomsMap[bill.roomId]?.soDienThoai || bill.soDienThoai})`}
                            aria-label={`Mở Zalo phòng ${bill.soPhong}`}
                          >
                            Zalo
                          </a>
                        )}

                        {/* Nút Xóa hóa đơn */}
                        <button
                          onClick={() => handleDeleteBill(bill)}
                          className="btn-icon-hover text-red-400 hover:text-red-600 hover:bg-red-50"
                          title="Xóa hóa đơn"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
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
      ) : (
        <div className="text-center p-12 bg-white rounded-xl border border-dashed border-gray-300">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-12 h-12 text-gray-300 mx-auto mb-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
          </svg>
          <p className="text-gray-500">
            {filteredBills.length > 0
              ? "Không có hóa đơn nào khớp bộ lọc trạng thái."
              : `Không có hóa đơn nào cho tháng ${selectedMonth}/${selectedYear}.`}
          </p>
        </div>
      )}
      {/* Modal Preview */}
      {previewBill && (
        <InvoicePreviewModal
          isOpen={!!previewBill}
          onClose={() => setPreviewBill(null)}
          bill={previewBill}
          houseDetails={getHouseDetails(previewBill.houseId)}
          billingInfo={billingInfo}
        />
      )}

      {/* Confirm Modal */}
      <ConfirmModal {...confirmState} onCancel={hideConfirm} />
    </div>
  );
}

export default InvoiceManager;