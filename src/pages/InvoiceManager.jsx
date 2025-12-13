import React, { useEffect, useState } from "react";
import { db } from "../firebaseConfig";
import { collection, getDocs } from "firebase/firestore";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import ExportInvoiceAsImage from "../components/ExportInvoiceAsImage";
import ExportAllInvoicesAsZip from "../components/ExportAllInvoicesAsZip";
import EditBillForm from "../components/EditBillForm";

function InvoiceManager() {
  const [bills, setBills] = useState([]);
  const [houses, setHouses] = useState([]);
  const [filteredBills, setFilteredBills] = useState([]);
  const [selectedHouseId, setSelectedHouseId] = useState("");
  const [filterDate, setFilterDate] = useState(new Date());
  const [selectedMonth, setSelectedMonth] = useState(filterDate.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(filterDate.getFullYear());
  const [editingBillId, setEditingBillId] = useState(null);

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

    filtered.sort((a, b) => {
      if (b.nam !== a.nam) return b.nam - a.nam;
      if (b.thang !== a.thang) return b.thang - a.thang;
      return parseInt(a.soPhong.toString().replace(/\D/g, "")) - parseInt(b.soPhong.toString().replace(/\D/g, ""));
    });

    // Giữ hóa đơn mới nhất cho mỗi roomId theo tháng/năm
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

  // Lấy đầy đủ thông tin của nhà trọ
  const getHouseDetails = (houseId) => {
    const house = houses.find((h) => h.id === houseId);
    return house ? house : {};  // Trả về đối tượng nhà trọ đầy đủ, bao gồm giaDien, giaNuoc
  };

  const exportToExcel = () => {
    const house = houses.find((h) => h.id === selectedHouseId);
    const houseName = house ? house.tenNhaTro : "tat_ca";

    const data = filteredBills.map((b) => {
      // Lấy thông tin giá điện và nước từ houseDetails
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

  const getHouseName = (houseId) => {
    const house = houses.find((h) => h.id === houseId);
    return house ? house.tenNhaTro : "";
  };

  const totalRevenue = filteredBills.reduce((sum, b) => sum + (b.tongTien || 0), 0);

  return (
    <div className="container mt-5">
      <h2>Quản lý hóa đơn</h2>

      {/* Bộ lọc */}
      <div className="row mb-4">
        <div className="col-md-4 mb-2">
          <label className="form-label">Nhà trọ</label>
          <select
            className="form-select"
            value={selectedHouseId}
            onChange={(e) => setSelectedHouseId(e.target.value)}
          >
            <option value="">-- Tất cả --</option>
            {houses.map((house) => (
              <option key={house.id} value={house.id}>{house.tenNhaTro}</option>
            ))}
          </select>
        </div>

        <div className="col-md-4 mb-2">
          <label className="form-label">Chọn tháng & năm</label>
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
            showYearDropdown
            scrollableYearDropdown
            yearDropdownItemNumber={10}
            className="form-control"
          />
        </div>

        <div className="col-md-4 d-flex flex-column gap-2 justify-content-end mb-2">
          <button
            className="btn btn-success w-100"
            onClick={exportToExcel}
            disabled={filteredBills.length === 0}
          >
            📄 Xuất Excel
          </button>

          <ExportAllInvoicesAsZip
            bills={filteredBills}
            houseName={getHouseName(selectedHouseId)}
            thang={selectedMonth}
            nam={selectedYear}
          />
        </div>
      </div>

      {/* Danh sách hóa đơn */}
      {filteredBills.length > 0 ? (
        <div className="table-responsive">
          <table className="table table-bordered table-striped">
            <thead>
              <tr>
                <th>Tháng/Năm</th>
                <th>Tên nhà trọ</th>
                <th>Phòng</th>
                <th>Tiền phòng</th>
                <th>Điện</th>
                <th>Nước</th>
                <th>Internet</th>
                <th>Rác</th>
                <th>Điều chỉnh giá</th>
                <th>Tổng cộng</th>
                <th>Xuất ảnh</th>
                <th>Sửa hóa đơn</th>
              </tr>
            </thead>
            <tbody>
              {filteredBills.map((bill) => (
                <React.Fragment key={bill.id}>
                  <tr>
                    <td>{bill.thang}/{bill.nam}</td>
                    <td>{getHouseName(bill.houseId)}</td>
                    <td>{bill.soPhong}</td>
                    <td>{bill.tienPhong?.toLocaleString()}đ</td>
                    <td>{bill.tienDien?.toLocaleString()}đ</td>
                    <td>{bill.tienNuoc?.toLocaleString()}đ</td>
                    <td>{bill.tienInternet?.toLocaleString()}đ</td>
                    <td>{bill.tienRac?.toLocaleString()}đ</td>
                    <td>{bill.adjustmentAmount?.toLocaleString()}đ</td>
                    <td><strong>{bill.tongTien?.toLocaleString()}đ</strong></td>
                    <td>
                      <ExportInvoiceAsImage bill={bill} houseDetails={getHouseDetails(bill.houseId)} />
                    </td>
                    <td>
                      <button
                        className="btn btn-sm btn-outline-warning"
                        onClick={() =>
                          setEditingBillId(editingBillId === bill.id ? null : bill.id)
                        }
                      >
                        🖉
                      </button>
                    </td>
                  </tr>
                  {editingBillId === bill.id && (
                    <tr>
                      <td colSpan="12">
                        <EditBillForm bill={bill} onClose={() => setEditingBillId(null)} />
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}

              <tr>
                <td colSpan="11" className="text-end"><strong>Tổng doanh thu:</strong></td>
                <td><strong>{totalRevenue.toLocaleString()}đ</strong></td>
              </tr>
            </tbody>
          </table>
        </div>
      ) : (
        <p>Không có hóa đơn nào khớp với điều kiện lọc.</p>
      )}
    </div>
  );
}

export default InvoiceManager;
