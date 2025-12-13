// src/pages/CreateBoardingHouse.jsx
import React, { useState } from "react";
import { db } from "../firebaseConfig"; // Đã sửa đường dẫn
import { collection, addDoc } from "firebase/firestore";
import { toast } from "react-toastify"; // Import Toast
import { formatCurrency, unformatCurrency } from "../utils/formatters"; // Import Utils

function CreateBoardingHouse() {
  const [tenNhaTro, setTenNhaTro] = useState("");
  const [soPhong, setSoPhong] = useState(0);
  const [phiRac, setPhiRac] = useState("");
  const [phiInternet, setPhiInternet] = useState("");
  const [giaDien, setGiaDien] = useState("");
  const [giaNuoc, setGiaNuoc] = useState("");
  const [ngayTinhTien, setNgayTinhTien] = useState("");
  const [phongData, setPhongData] = useState([]);
  const [loading, setLoading] = useState(false);

  // Xử lý khi nhập số lượng phòng
  const handleSoPhongChange = (e) => {
    const count = parseInt(e.target.value);
    setSoPhong(count);
    const danhSachPhong = [];
    for (let i = 1; i <= count; i++) {
      // Logic đặt tên phòng: tránh số 13
      const tenPhong = i === 13 ? "12A" : i > 13 ? i : i;
      danhSachPhong.push({ soPhong: tenPhong, gia: "", khongInternet: false });
    }
    setPhongData(danhSachPhong);
  };

  // Cập nhật giá từng phòng
  const handleChangeGiaPhong = (index, value) => {
    const newData = [...phongData];
    newData[index].gia = value;
    setPhongData(newData);
  };

  // Toggle Internet
  const handleToggleInternet = (index) => {
    const newData = [...phongData];
    newData[index].khongInternet = !newData[index].khongInternet;
    setPhongData(newData);
  };

  // Xử lý lưu dữ liệu
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate cơ bản
    if (!tenNhaTro || !soPhong) {
      toast.warning("Vui lòng nhập đầy đủ tên nhà trọ và số phòng!");
      return;
    }

    if (!window.confirm("Bạn có chắc muốn tạo nhà trọ này?")) return;

    setLoading(true);
    try {
      // 1. Lưu thông tin nhà trọ
      const houseRef = await addDoc(collection(db, "boarding_houses"), {
        tenNhaTro,
        phiRac: parseInt(unformatCurrency(phiRac)) || 0,
        phiInternet: parseInt(unformatCurrency(phiInternet)) || 0,
        giaDien: parseInt(unformatCurrency(giaDien)) || 0,
        giaNuoc: parseInt(unformatCurrency(giaNuoc)) || 0,
        ngayTinhTien: parseInt(ngayTinhTien) || 1,
        soPhong,
        createdAt: new Date(),
      });

      // 2. Lưu từng phòng (Lưu ý: Tốt hơn nên dùng Batch Write ở Bước 5, nhưng tạm thời giữ nguyên logic cũ để ổn định)
      const roomsRef = collection(db, "rooms");
      const roomPromises = phongData.map((phong) => 
        addDoc(roomsRef, {
          houseId: houseRef.id,
          soPhong: phong.soPhong,
          giaPhong: parseInt(unformatCurrency(phong.gia)) || 0,
          chiSoDienCu: 0,
          chiSoNuocCu: 0,
          khongInternet: phong.khongInternet || false,
          createdAt: new Date(),
        })
      );
      
      await Promise.all(roomPromises);

      toast.success("✅ Tạo nhà trọ thành công!");

      // Reset form
      setTenNhaTro("");
      setSoPhong(0);
      setPhiRac("");
      setPhiInternet("");
      setGiaDien("");
      setGiaNuoc("");
      setNgayTinhTien("");
      setPhongData([]);

    } catch (err) {
      console.error("Lỗi khi lưu:", err);
      toast.error("❌ Có lỗi xảy ra, vui lòng thử lại!");
    } finally {
      setLoading(false);
    }
  };

  // Class chung cho Input để tái sử dụng
  const inputClass = "w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 transition";
  const labelClass = "block text-sm font-medium text-gray-700 mb-1";

  return (
    <div className="max-w-3xl mx-auto p-6 bg-white shadow-md rounded-lg mt-4">
      <h2 className="text-2xl font-bold mb-6 text-gray-800 border-b pb-2">Tạo thông tin nhà trọ mới</h2>
      
      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className={labelClass}>Tên nhà trọ</label>
            <input
              type="text"
              value={tenNhaTro}
              onChange={(e) => setTenNhaTro(e.target.value)}
              required
              className={inputClass}
              placeholder="VD: Nhà trọ Xanh"
            />
          </div>

          <div>
            <label className={labelClass}>Số lượng phòng</label>
            <input
              type="number"
              value={soPhong || ""}
              onChange={handleSoPhongChange}
              min="1"
              required
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className={labelClass}>Tiền rác (VNĐ/tháng)</label>
            <input
              type="text"
              value={formatCurrency(phiRac)}
              onChange={(e) => setPhiRac(unformatCurrency(e.target.value))}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Tiền Internet (VNĐ/tháng)</label>
            <input
              type="text"
              value={formatCurrency(phiInternet)}
              onChange={(e) => setPhiInternet(unformatCurrency(e.target.value))}
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className={labelClass}>Đơn giá điện (VNĐ/kWh)</label>
            <input
              type="text"
              value={formatCurrency(giaDien)}
              onChange={(e) => setGiaDien(unformatCurrency(e.target.value))}
              required
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Đơn giá nước (VNĐ/m³)</label>
            <input
              type="text"
              value={formatCurrency(giaNuoc)}
              onChange={(e) => setGiaNuoc(unformatCurrency(e.target.value))}
              required
              className={inputClass}
            />
          </div>
        </div>

        <div className="mb-6">
          <label className={labelClass}>Ngày tính tiền hàng tháng</label>
          <input
            type="number"
            value={ngayTinhTien}
            onChange={(e) => setNgayTinhTien(e.target.value)}
            min="1"
            max="31"
            required
            className={inputClass}
            placeholder="VD: 15"
          />
        </div>

        {phongData.length > 0 && (
          <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
            <h4 className="text-lg font-semibold mb-3 text-gray-700">Danh sách phòng ({phongData.length})</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {phongData.map((phong, index) => (
                <div className="bg-white border border-gray-300 rounded p-3 shadow-sm" key={index}>
                  <div className="flex justify-between items-center mb-2">
                    <h5 className="font-bold text-blue-600">Phòng {phong.soPhong}</h5>
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id={`no-internet-${index}`}
                        checked={phong.khongInternet}
                        onChange={() => handleToggleInternet(index)}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <label htmlFor={`no-internet-${index}`} className="ml-2 text-xs text-gray-600 cursor-pointer select-none">
                        Không dùng Internet
                      </label>
                    </div>
                  </div>

                  <label className="block text-xs text-gray-500 mb-1">Giá thuê (VNĐ)</label>
                  <input
                    type="text"
                    value={formatCurrency(phong.gia)}
                    onChange={(e) =>
                      handleChangeGiaPhong(index, unformatCurrency(e.target.value))
                    }
                    required
                    className="w-full border border-gray-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="Nhập giá phòng"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        <button
          type="submit"
          className={`w-full mt-6 py-3 rounded-lg font-semibold text-white shadow-md transition duration-200 ${
            loading ? "bg-gray-400 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700"
          }`}
          disabled={loading}
        >
          {loading ? "⏳ Đang xử lý..." : "Lưu Nhà Trọ & Phòng"}
        </button>
      </form>
    </div>
  );
}

export default CreateBoardingHouse;