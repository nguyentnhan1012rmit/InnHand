import React, { useEffect, useState, useMemo } from "react";
import { db } from "../firebaseConfig";
import { collection, getDocs } from "firebase/firestore";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import { formatCurrency } from "../utils/formatters";

// Import components
import ExportInvoiceAsImage from "../components/ExportInvoiceAsImage";
import ExportAllInvoicesAsZip from "../components/ExportAllInvoicesAsZip";

function InvoiceManager() {
  const [bills, setBills] = useState([]);
  const [houses, setHouses] = useState([]);
  const [filteredBills, setFilteredBills] = useState([]);
  const [selectedHouseId, setSelectedHouseId] = useState("");
  const [filterDate, setFilterDate] = useState(new Date());
  const [selectedMonth, setSelectedMonth] = useState(filterDate.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(filterDate.getFullYear());
  
  // State quản lý sắp xếp: mặc định sắp theo thời gian giảm dần (mới nhất lên đầu)
  const [sortConfig, setSortConfig] = useState({ key: 'time', direction: 'desc' });

  useEffect(() => {
    const fetchHouses = async () => {
      const snapshot = await getDocs(collection(db, "boarding_houses"));
      const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setHouses(data);
    };
    fetchHouses();
  }, []);

  useEffect(() => {
    const fetchBills = async () => {
      const snapshot = await getDocs(collection(db, "bills"));
      const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setBills(data);
    };
    fetchBills();
  }, []);

  useEffect(() => {
    let filtered = bills;

    if (selectedHouseId) {
      filtered = filtered.filter((b) => b.houseId === selectedHouseId);
    }
    if (selectedMonth) {
      filtered = filtered.filter((b) => b.thang === parseInt(selectedMonth));
    }
    if (selectedYear) {
      filtered = filtered.filter((b) => b.nam === parseInt(selectedYear));
    }

    // Giữ hóa đơn mới nhất cho mỗi roomId
    const uniqueLatest = {};
    filtered.forEach((bill) => {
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
  }, [selectedHouseId, selectedMonth, selectedYear, bills]);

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

        // Xử lý các kiểu dữ liệu đặc biệt
        switch (sortConfig.key) {
          case 'time': // Sắp xếp theo Năm -> Tháng
            aValue = a.nam * 100 + a.thang;
            bValue = b.nam * 100 + b.thang;
            break;
          case 'house': // Sắp xếp tên nhà trọ (A-Z)
            aValue = (houses.find(h => h.id === a.houseId)?.tenNhaTro || "").toLowerCase();
            bValue = (houses.find(h => h.id === b.houseId)?.tenNhaTro || "").toLowerCase();
            break;
          case 'room': // Sắp xếp số phòng (1, 2, 10 thay vì 1, 10, 2)
            const getNum = (str) => parseInt(str.toString().replace(/\D/g, '')) || 0;
            aValue = getNum(a.soPhong);
            bValue = getNum(b.soPhong);
            break;
          default: // Các trường số tiền (tienPhong, tienDien, tongTien...)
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

  // Component hiển thị icon mũi tên
// Component hiển thị icon mũi tên SVG xịn xò
  const SortIcon = ({ column }) => {
    // Trường hợp chưa sort cột này (hiện mũi tên 2 chiều mờ)
    if (sortConfig.key !== column) {
      return (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4 text-gray-300 ml-1 inline-block">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 15 12 18.75 15.75 15m-7.5-6L12 5.25 15.75 9" />
        </svg>
      );
    }

    // Trường hợp đang sort tăng dần (Mũi tên lên đậm)
    if (sortConfig.direction === 'asc') {
      return (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 text-blue-600 ml-1 inline-block">
          <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 15.75 7.5-7.5 7.5 7.5" />
        </svg>
      );
    }

    // Trường hợp đang sort giảm dần (Mũi tên xuống đậm)
    return (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 text-blue-600 ml-1 inline-block">
        <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
      </svg>
    );
  };

  // --- KẾT THÚC LOGIC SẮP XẾP ---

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
    const houseName = house ? house.tenNhaTro : "tat_ca";

    // Xuất dữ liệu ĐÃ ĐƯỢC SẮP XẾP (sortedBills) thay vì filteredBills
    const data = sortedBills.map((b) => {
      const houseDetails = houses.find(h => h.id === b.houseId);
      const tienDien = houseDetails ? houseDetails.giaDien * b.chiSoDienCu : 0;
      const tienNuoc = houseDetails ? houseDetails.giaNuoc * b.chiSoNuocCu : 0;

      return {
        "Tháng": b.thang,
        "Năm": b.nam,
        "Phòng": b.soPhong,
        "Tiền phòng": b.tienPhong || 0,
        "Tiền điện": tienDien || 0,
        "Tiền nước": tienNuoc || 0,
        "Tiền Internet": b.tienInternet || 0,
        "Tiền rác": b.tienRac || 0,
        "Điều chỉnh": b.adjustmentAmount || 0,
        "Tổng cộng": b.tongTien || 0,
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Hóa đơn");
    const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
    const blob = new Blob([excelBuffer], { type: "application/octet-stream" });
    saveAs(blob, `hoa_don_${houseName}_${selectedMonth}_${selectedYear}.xlsx`);
  };

  const totalRevenue = sortedBills.reduce((sum, b) => sum + (b.tongTien || 0), 0);

  const inputClass = "w-full border border-gray-300 rounded px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none transition";
  const labelClass = "block text-sm font-medium text-gray-700 mb-1";
  
  // Style cho Header có thể sort được
  const thSortable = "px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider bg-gray-100 border-b cursor-pointer hover:bg-gray-200 transition select-none";
  const thClass = "px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider bg-gray-100 border-b";
  const tdClass = "px-4 py-3 whitespace-nowrap text-sm text-gray-700 border-b";

  return (
    <div className="max-w-6xl mx-auto p-4 mt-6">
      <h2 className="text-2xl font-bold mb-6 text-gray-800 border-b pb-4">📄 Quản lý hóa đơn</h2>

      <div className="bg-white p-5 rounded-lg shadow-sm border border-gray-200 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 align-items-end">
          <div>
            <label className={labelClass}>Lọc theo Nhà trọ</label>
            <select
              className={inputClass}
              value={selectedHouseId}
              onChange={(e) => setSelectedHouseId(e.target.value)}
            >
              <option value="">-- Tất cả nhà trọ --</option>
              {houses.map((house) => (
                <option key={house.id} value={house.id}>{house.tenNhaTro}</option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass}>Chọn tháng & năm</label>
            <div className="w-full">
              <DatePicker
                selected={filterDate}
                onChange={(date) => {
                  setFilterDate(date);
                  setSelectedMonth(date.getMonth() + 1);
                  setSelectedYear(date.getFullYear());
                }}
                dateFormat="MM/yyyy"
                showMonthYearPicker
                showFullMonthYearPicker
                className={inputClass}
                wrapperClassName="w-full"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <button
              className="w-full bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded transition flex items-center justify-center gap-2"
              onClick={exportToExcel}
              disabled={sortedBills.length === 0}
            >
              📊 Xuất Excel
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

      {sortedBills.length > 0 ? (
        <div className="bg-white shadow-md rounded-lg overflow-hidden border border-gray-200">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead>
                <tr>
                  <th className={thSortable} onClick={() => requestSort('time')}>
                    Tháng <SortIcon column="time" />
                  </th>
                  <th className={thSortable} onClick={() => requestSort('house')}>
                    Nhà trọ <SortIcon column="house" />
                  </th>
                  <th className={thSortable} onClick={() => requestSort('room')}>
                    Phòng <SortIcon column="room" />
                  </th>
                  <th className={thSortable} onClick={() => requestSort('tienPhong')}>
                    Tiền phòng <SortIcon column="tienPhong" />
                  </th>
                  <th className={thSortable} onClick={() => requestSort('tienDien')}>
                    Điện <SortIcon column="tienDien" />
                  </th>
                  <th className={thSortable} onClick={() => requestSort('tienNuoc')}>
                    Nước <SortIcon column="tienNuoc" />
                  </th>
                  <th className={thSortable} onClick={() => requestSort('tienInternet')}>
                    Internet <SortIcon column="tienInternet" />
                  </th>
                  <th className={thSortable} onClick={() => requestSort('tongTien')}>
                    Tổng cộng <SortIcon column="tongTien" />
                  </th>
                  <th className={thClass}>Thao tác</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {sortedBills.map((bill) => (
                  <tr key={bill.id} className="hover:bg-gray-50 transition">
                    <td className={tdClass}>{bill.thang}/{bill.nam}</td>
                    <td className={tdClass}>{getHouseName(bill.houseId)}</td>
                    <td className={tdClass}><span className="font-bold text-blue-600">{bill.soPhong}</span></td>
                    <td className={tdClass}>{formatCurrency(bill.tienPhong)}</td>
                    <td className={tdClass}>{formatCurrency(bill.tienDien)}</td>
                    <td className={tdClass}>{formatCurrency(bill.tienNuoc)}</td>
                    <td className={tdClass}>{formatCurrency(bill.tienInternet)}</td>
                    <td className={tdClass}>
                      <span className="font-bold text-red-600 text-base">{formatCurrency(bill.tongTien)}</span>
                    </td>
                    <td className={tdClass}>
                      <div className="flex gap-2">
                        <ExportInvoiceAsImage bill={bill} houseDetails={getHouseDetails(bill.houseId)} />
                      </div>
                    </td>
                  </tr>
                ))}
                
                <tr className="bg-gray-100 font-bold">
                  <td colSpan="7" className="px-4 py-3 text-right text-gray-700 uppercase">Tổng doanh thu:</td>
                  <td className="px-4 py-3 text-red-600 text-lg">{formatCurrency(totalRevenue)} đ</td>
                  <td className="px-4 py-3"></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="text-center p-10 bg-gray-50 rounded-lg border border-dashed border-gray-300">
          <p className="text-gray-500 text-lg">📭 Không có hóa đơn nào khớp với điều kiện lọc.</p>
        </div>
      )}
    </div>
  );
}

export default InvoiceManager;