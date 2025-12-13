import React, { useEffect, useState, useMemo } from "react";
import { db } from "../firebaseConfig";
import { collection, getDocs } from "firebase/firestore";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import * as XLSX from "xlsx";
// import { saveAs } from "file-saver"; // Đã bỏ dòng này vì dùng XLSX.writeFile tiện hơn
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

  // State quản lý sắp xếp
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
            const getNum = (str) => parseInt(str.toString().replace(/\D/g, '')) || 0;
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
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4 text-gray-300 ml-1">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 15 12 18.75 15.75 15m-7.5-6L12 5.25 15.75 9" />
        </svg>
      );
    }
    if (sortConfig.direction === 'asc') {
      return (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 text-blue-600 ml-1">
          <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 15.75 7.5-7.5 7.5 7.5" />
        </svg>
      );
    }
    return (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 text-blue-600 ml-1">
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

  // --- [FIX] XUẤT EXCEL CHUẨN ---
  const exportToExcel = () => {
    const house = houses.find((h) => h.id === selectedHouseId);
    const houseNameStr = house ? house.tenNhaTro : "Tat_ca";

    // Map dữ liệu theo thứ tự cột mong muốn
    const data = sortedBills.map((b) => {
      // Ép kiểu Number để Excel hiểu là số (căn phải) thay vì text
      return {
        "Ngày & Tháng": `${b.thang}/${b.nam}`,
        "Nhà trọ": getHouseName(b.houseId),
        "Phòng": b.soPhong,
        "Tiền phòng": Number(b.tienPhong) || 0,
        "Điện": Number(b.tienDien) || 0,
        "Nước": Number(b.tienNuoc) || 0,
        "Internet": Number(b.tienInternet) || 0,
        "Điều chỉnh": Number(b.adjustmentAmount) || 0, // Chỉ lấy số tiền
        "Tổng cộng": Number(b.tongTien) || 0,          // Tổng cộng nằm trước ghi chú
        "Ghi chú": b.adjustmentNote || "",             // Ghi chú nằm cuối cùng
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(data);
    
    // Cấu hình độ rộng cột (wch = width characters)
    // Đặt rộng ra để tiêu đề KHÔNG bị xuống dòng
    const wscols = [
        { wch: 15 }, // Ngày & Tháng
        { wch: 20 }, // Nhà trọ
        { wch: 10 }, // Phòng
        { wch: 15 }, // Tiền phòng
        { wch: 15 }, // Điện
        { wch: 15 }, // Nước
        { wch: 15 }, // Internet
        { wch: 15 }, // Điều chỉnh
        { wch: 20 }, // Tổng cộng
        { wch: 40 }, // Ghi chú (để rộng nhất)
    ];
    worksheet['!cols'] = wscols;

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Hóa đơn");
    
    // Xuất file trực tiếp (không cần file-saver saveAs)
    XLSX.writeFile(workbook, `Hoa_don_${houseNameStr}_${selectedMonth}_${selectedYear}.xlsx`);
  };

  const totalRevenue = sortedBills.reduce((sum, b) => sum + (b.tongTien || 0), 0);

  const inputClass = "w-full border border-gray-300 rounded px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none transition";
  const labelClass = "block text-sm font-medium text-gray-700 mb-1";

  // --- STYLES CĂN CHỈNH ---
  // Style chung cho Header: align-middle để căn dọc
  const thBase = "px-4 py-3 text-xs font-bold text-gray-600 uppercase tracking-wider bg-gray-100 border-b cursor-pointer hover:bg-gray-200 transition select-none align-middle";
  
  // Header Căn Giữa (Center) - dùng flex để căn icon và text
  const thCenter = `${thBase} text-center`;
  const divCenter = "flex items-center justify-center gap-1"; // Wrapper cho nội dung header

  // Header Căn Trái (Left)
  const thLeft = `${thBase} text-left`;
  const divLeft = "flex items-center justify-start gap-1"; // Wrapper cho nội dung header

  // Style cho ô dữ liệu (Body): align-middle để căn dọc
  const tdBase = "px-4 py-3 whitespace-nowrap text-sm text-gray-700 border-b align-middle";
  const tdCenter = `${tdBase} text-center`;
  const tdLeft = `${tdBase} text-left`;

  return (
    <div className="max-w-7xl mx-auto p-4 mt-6">
      <h2 className="text-2xl font-bold mb-6 text-gray-800 border-b pb-4">Quản lý hóa đơn</h2>

      {/* Bộ lọc */}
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

      {sortedBills.length > 0 ? (
        <div className="bg-white shadow-md rounded-lg overflow-hidden border border-gray-200">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead>
                <tr>
                  {/* NGÀY & THÁNG: Căn Giữa */}
                  <th className={thCenter} onClick={() => requestSort('time')}>
                    <div className={divCenter}>NGÀY & THÁNG <SortIcon column="time" /></div>
                  </th>

                  {/* NHÀ TRỌ: Căn Trái */}
                  <th className={thLeft} onClick={() => requestSort('house')}>
                    <div className={divLeft}>NHÀ TRỌ <SortIcon column="house" /></div>
                  </th>

                  {/* PHÒNG: Căn Giữa */}
                  <th className={thCenter} onClick={() => requestSort('room')}>
                    <div className={divCenter}>PHÒNG <SortIcon column="room" /></div>
                  </th>

                  {/* CÁC CỘT TIỀN: Căn Trái (Theo yêu cầu) */}
                  <th className={thLeft} onClick={() => requestSort('tienPhong')}>
                    <div className={divLeft}>TIỀN PHÒNG <SortIcon column="tienPhong" /></div>
                  </th>
                  <th className={thLeft} onClick={() => requestSort('tienDien')}>
                    <div className={divLeft}>ĐIỆN <SortIcon column="tienDien" /></div>
                  </th>
                  <th className={thLeft} onClick={() => requestSort('tienNuoc')}>
                    <div className={divLeft}>NƯỚC <SortIcon column="tienNuoc" /></div>
                  </th>
                  <th className={thLeft} onClick={() => requestSort('tienInternet')}>
                    <div className={divLeft}>INTERNET <SortIcon column="tienInternet" /></div>
                  </th>
                  <th className={thLeft} onClick={() => requestSort('adjustmentAmount')}>
                    <div className={divLeft}>ĐIỀU CHỈNH <SortIcon column="adjustmentAmount" /></div>
                  </th>
                  <th className={thLeft} onClick={() => requestSort('tongTien')}>
                    <div className={divLeft}>TỔNG CỘNG <SortIcon column="tongTien" /></div>
                  </th>

                  {/* THAO TÁC: Căn Giữa */}
                  <th className={`${thBase} text-center`}>THAO TÁC</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {sortedBills.map((bill) => (
                  <tr key={bill.id} className="hover:bg-gray-50 transition">
                    <td className={tdCenter}>{bill.thang}/{bill.nam}</td>
                    <td className={tdLeft}>{getHouseName(bill.houseId)}</td>
                    <td className={tdCenter}><span className="font-bold text-blue-600">{bill.soPhong}</span></td>
                    
                    <td className={tdLeft}>{formatCurrency(bill.tienPhong)}</td>
                    <td className={tdLeft}>{formatCurrency(bill.tienDien)}</td>
                    <td className={tdLeft}>{formatCurrency(bill.tienNuoc)}</td>
                    <td className={tdLeft}>{formatCurrency(bill.tienInternet)}</td>
                    
                    <td className={tdLeft}>
                      <div className="flex flex-col items-start">
                        {bill.adjustmentAmount !== 0 ? (
                          <span className={bill.adjustmentAmount > 0 ? "text-orange-600 font-medium" : "text-green-600 font-medium"}>
                             {formatCurrency(bill.adjustmentAmount)}
                          </span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                        {bill.adjustmentNote && (
                          <span className="text-xs text-gray-500 italic max-w-[120px] truncate text-left" title={bill.adjustmentNote}>
                            {bill.adjustmentNote}
                          </span>
                        )}
                      </div>
                    </td>
                    
                    <td className={tdLeft}>
                      <span className="font-bold text-red-600 text-base">{formatCurrency(bill.tongTien)}</span>
                    </td>
                    
                    <td className={tdCenter}>
                      <div className="flex justify-center">
                        <ExportInvoiceAsImage bill={bill} houseDetails={getHouseDetails(bill.houseId)} />
                      </div>
                    </td>
                  </tr>
                ))}

                <tr className="bg-gray-100 font-bold">
                  <td colSpan="8" className="px-4 py-3 text-right text-gray-700 uppercase align-middle">Tổng doanh thu:</td>
                  <td className="px-4 py-3 text-red-600 text-lg align-middle text-left">{formatCurrency(totalRevenue)} đ</td>
                  <td className="px-4 py-3"></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="text-center p-10 bg-gray-50 rounded-lg border border-dashed border-gray-300">
          <p className="text-gray-500 text-lg">Không có hóa đơn nào khớp với điều kiện lọc.</p>
        </div>
      )}
    </div>
  );
}

export default InvoiceManager;