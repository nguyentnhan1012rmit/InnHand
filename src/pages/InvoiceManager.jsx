import React, { useEffect, useState, useMemo } from "react";
import { db } from "../firebaseConfig";
import { collection, getDocs, query, where } from "firebase/firestore";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import * as XLSX from "xlsx";
import { formatCurrency } from "../utils/formatters";

// Import components
import ExportInvoiceAsImage from "../components/ExportInvoiceAsImage";
import ExportAllInvoicesAsZip from "../components/ExportAllInvoicesAsZip";

function InvoiceManager() {
  const [bills, setBills] = useState([]);
  const [houses, setHouses] = useState([]);
  const [filteredBills, setFilteredBills] = useState([]);
  const [selectedHouseId, setSelectedHouseId] = useState("");
  
  // Mặc định chọn tháng/năm hiện tại
  const [filterDate, setFilterDate] = useState(new Date());
  const [selectedMonth, setSelectedMonth] = useState(filterDate.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(filterDate.getFullYear());
  const [loading, setLoading] = useState(false);

  // State quản lý sắp xếp
  const [sortConfig, setSortConfig] = useState({ key: 'time', direction: 'desc' });

  // 1. Tải danh sách nhà trọ (Load 1 lần)
  useEffect(() => {
    const fetchHouses = async () => {
      try {
        const snapshot = await getDocs(collection(db, "boarding_houses"));
        const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        setHouses(data);
      } catch (error) {
        console.error("Lỗi tải danh sách nhà:", error);
      }
    };
    fetchHouses();
  }, []);

  // 2. Tải hóa đơn theo Tháng & Năm (Server-side Filtering)
  useEffect(() => {
    const fetchBillsByMonth = async () => {
      setLoading(true);
      try {
        // Chỉ query hóa đơn của tháng và năm đang chọn
        // Lưu ý: Firebase cần có dữ liệu kiểu number cho thang/nam để so sánh chính xác
        const q = query(
          collection(db, "bills"),
          where("thang", "==", parseInt(selectedMonth)),
          where("nam", "==", parseInt(selectedYear))
        );

        const snapshot = await getDocs(q);
        const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        setBills(data);
      } catch (error) {
        console.error("Lỗi tải hóa đơn:", error);
      } finally {
        setLoading(false);
      }
    };

    if (selectedMonth && selectedYear) {
      fetchBillsByMonth();
    }
  }, [selectedMonth, selectedYear]);

  // 3. Lọc Client-side (Theo nhà trọ & Xử lý trùng lặp)
  useEffect(() => {
    let tempBills = bills;

    // Lọc theo nhà trọ nếu có chọn
    if (selectedHouseId) {
      tempBills = tempBills.filter((b) => b.houseId === selectedHouseId);
    }

    // Logic giữ lại bản ghi mới nhất (uniqueLatest)
    // Giúp xử lý trường hợp tính tiền lại nhiều lần trong cùng 1 tháng
    const uniqueLatest = {};
    tempBills.forEach((bill) => {
      const key = `${bill.roomId}-${bill.thang}-${bill.nam}`;
      const current = uniqueLatest[key];
      // So sánh thời gian tạo để lấy cái mới nhất
      if (
        !current ||
        (bill.createdAt?.toDate?.() || 0) > (current.createdAt?.toDate?.() || 0)
      ) {
        uniqueLatest[key] = bill;
      }
    });

    setFilteredBills(Object.values(uniqueLatest));
  }, [selectedHouseId, bills]);

  // --- LOGIC SẮP XẾP ---
  const requestSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const sortedBills = useMemo(() => {
    let sortableItems = [...filteredBills];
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
            const getNum = (str) => parseInt(String(str).replace(/\D/g, '')) || 0;
            aValue = getNum(a.soPhong);
            bValue = getNum(b.soPhong);
            break;
          case 'adjustmentAmount':
            aValue = a.adjustmentAmount || 0;
            bValue = b.adjustmentAmount || 0;
            break;
          default:
            aValue = a[sortConfig.key] || 0;
            bValue = b[sortConfig.key] || 0;
        }
        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return sortableItems;
  }, [filteredBills, sortConfig, houses]);

  // Icon sắp xếp
  const SortIcon = ({ column }) => {
    if (sortConfig.key !== column) {
      return (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3.5 h-3.5 text-gray-300 ml-1">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 15 12 18.75 15.75 15m-7.5-6L12 5.25 15.75 9" />
        </svg>
      );
    }
    if (sortConfig.direction === 'asc') {
      return (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5 text-indigo-600 ml-1">
          <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 15.75 7.5-7.5 7.5 7.5" />
        </svg>
      );
    }
    return (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5 text-indigo-600 ml-1">
        <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
      </svg>
    );
  };

  const getHouseDetails = (houseId) => {
    const house = houses.find((h) => h.id === houseId);
    return house ? house : {};
  };

  const getHouseName = (houseId) => {
    const house = houses.find((h) => h.id === houseId);
    return house ? house.tenNhaTro : "";
  };

  const exportToExcel = () => {
    const house = houses.find((h) => h.id === selectedHouseId);
    const houseNameStr = house ? house.tenNhaTro : "Tat_ca";

    const data = sortedBills.map((b) => {
      return {
        "Ngày & Tháng": `${b.thang}/${b.nam}`,
        "Nhà trọ": getHouseName(b.houseId),
        "Phòng": b.soPhong,
        "Tiền phòng": Number(b.tienPhong) || 0,
        "Điện": Number(b.tienDien) || 0,
        "Nước": Number(b.tienNuoc) || 0,
        "Internet": Number(b.tienInternet) || 0,
        "Điều chỉnh": Number(b.adjustmentAmount) || 0,
        "Tổng cộng": Number(b.tongTien) || 0,
        "Ghi chú": b.adjustmentNote || "",
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(data);

    const wscols = [
      { wch: 15 },
      { wch: 20 },
      { wch: 10 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 20 },
      { wch: 40 },
    ];
    worksheet['!cols'] = wscols;

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Hóa đơn");

    XLSX.writeFile(workbook, `Hoa_don_${houseNameStr}_${selectedMonth}_${selectedYear}.xlsx`);
  };

  const totalRevenue = sortedBills.reduce((sum, b) => sum + (b.tongTien || 0), 0);

  // --- STYLES CĂN CHỈNH BẢNG (COMPACT) ---
  const thBase = "px-3 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition select-none group whitespace-nowrap align-middle";
  const tdBase = "px-3 py-3 whitespace-nowrap text-sm text-gray-900 align-middle";

  const thCenter = `${thBase} text-center`;
  const thLeft = `${thBase} text-left`;
  const tdCenter = `${tdBase} text-center`;
  const tdLeft = `${tdBase} text-left`;
  const divCenter = "flex items-center justify-center gap-1";
  const divLeft = "flex items-center justify-start gap-1";

  return (
    <div className="max-w-7xl mx-auto">
      <h2 className="page-title">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-indigo-600">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
        </svg>
        Quản lý hóa đơn
      </h2>

      {/* Bộ lọc */}
      <div className="section-card">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
          <div className="form-group mb-0">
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

          <div className="form-group mb-0">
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

          <div className="flex flex-col gap-3 pb-0.5">
            <button
              className="btn btn-success w-full"
              onClick={exportToExcel}
              disabled={sortedBills.length === 0}
            >
              Xuất Excel
            </button>

            <ExportAllInvoicesAsZip
              bills={sortedBills}
              houseName={getHouseName(selectedHouseId) || "All"}
              thang={selectedMonth}
              nam={selectedYear}
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-600"></div>
          <p className="mt-2 text-gray-500">Đang tải dữ liệu...</p>
        </div>
      ) : sortedBills.length > 0 ? (
        <div className="bg-white shadow-sm border border-gray-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 table-fixed">
              <thead className="bg-gray-50">
                <tr>
                  <th className={`${thCenter} w-24`} onClick={() => requestSort('time')}>
                    <div className={divCenter}>Ngày <SortIcon column="time" /></div>
                  </th>
                  <th className={`${thLeft} w-32`} onClick={() => requestSort('house')}>
                    <div className={divLeft}>Nhà trọ <SortIcon column="house" /></div>
                  </th>
                  <th className={`${thCenter} w-20`} onClick={() => requestSort('room')}>
                    <div className={divCenter}>Phòng <SortIcon column="room" /></div>
                  </th>
                  <th className={thLeft} onClick={() => requestSort('tienPhong')}>
                    <div className={divLeft}>Tiền phòng <SortIcon column="tienPhong" /></div>
                  </th>
                  <th className={thLeft} onClick={() => requestSort('tienDien')}>
                    <div className={divLeft}>Điện <SortIcon column="tienDien" /></div>
                  </th>
                  <th className={thLeft} onClick={() => requestSort('tienNuoc')}>
                    <div className={divLeft}>Nước <SortIcon column="tienNuoc" /></div>
                  </th>
                  <th className={thLeft} onClick={() => requestSort('tienInternet')}>
                    <div className={divLeft}>Internet <SortIcon column="tienInternet" /></div>
                  </th>
                  <th className={thLeft} onClick={() => requestSort('adjustmentAmount')}>
                    <div className={divLeft}>Điều chỉnh <SortIcon column="adjustmentAmount" /></div>
                  </th>
                  <th className={thLeft} onClick={() => requestSort('tongTien')}>
                    <div className={divLeft}>Tổng cộng <SortIcon column="tongTien" /></div>
                  </th>
                  <th className="px-3 py-3 text-center text-xs font-bold text-gray-500 uppercase tracking-wider w-14 whitespace-nowrap">
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {sortedBills.map((bill) => (
                  <tr key={bill.id} className="hover:bg-gray-50 transition duration-150">
                    <td className={tdCenter}>{bill.thang}/{bill.nam}</td>
                    <td className={`${tdLeft} truncate`} title={getHouseName(bill.houseId)}>{getHouseName(bill.houseId)}</td>
                    <td className={tdCenter}>
                      <span className="font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded text-xs">
                        {bill.soPhong}
                      </span>
                    </td>
                    <td className={tdLeft}>{formatCurrency(bill.tienPhong)}</td>
                    <td className={tdLeft}>{formatCurrency(bill.tienDien)}</td>
                    <td className={tdLeft}>{formatCurrency(bill.tienNuoc)}</td>
                    <td className={tdLeft}>{formatCurrency(bill.tienInternet)}</td>
                    <td className={tdLeft}>
                      <div className="flex flex-col items-start">
                        {bill.adjustmentAmount !== 0 ? (
                          <span className={bill.adjustmentAmount > 0 ? "text-orange-600 font-medium" : "text-emerald-600 font-medium"}>
                            {formatCurrency(bill.adjustmentAmount)}
                          </span>
                        ) : (
                          <span className="text-gray-300">-</span>
                        )}
                        {bill.adjustmentNote && (
                          <span className="text-[10px] text-gray-400 italic max-w-[100px] truncate" title={bill.adjustmentNote}>
                            {bill.adjustmentNote}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className={tdLeft}>
                      <span className="font-bold text-gray-900">{formatCurrency(bill.tongTien)}</span>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-center text-sm font-medium">
                      <ExportInvoiceAsImage bill={bill} houseDetails={getHouseDetails(bill.houseId)} />
                    </td>
                  </tr>
                ))}
                <tr className="bg-gray-50 border-t-2 border-gray-200">
                  <td colSpan="8" className="px-3 py-3 text-right text-xs font-bold text-gray-700 uppercase">Tổng doanh thu:</td>
                  <td className="px-3 py-3 whitespace-nowrap text-base font-bold text-indigo-700 text-left">{formatCurrency(totalRevenue)} đ</td>
                  <td className="px-3 py-3"></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="text-center p-12 bg-white rounded-xl border border-dashed border-gray-300">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-12 h-12 text-gray-300 mx-auto mb-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
          </svg>
          <p className="text-gray-500">Không có hóa đơn nào cho tháng {selectedMonth}/{selectedYear}.</p>
        </div>
      )}
    </div>
  );
}

export default InvoiceManager;