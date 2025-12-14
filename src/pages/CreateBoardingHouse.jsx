import React, { useState } from "react";
import { db } from "../firebaseConfig";
import { collection, addDoc } from "firebase/firestore";
import { toast } from "react-toastify";
import { formatCurrency, unformatCurrency } from "../utils/formatters";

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
      toast.warning("Vui lòng nhập đầy đủ tên nhà trọ và số phòng");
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

      // 2. Lưu từng phòng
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

      toast.success("Tạo nhà trọ thành công");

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
      toast.error("Có lỗi xảy ra, vui lòng thử lại");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="section-card max-w-3xl mx-auto">
      <h2 className="page-title">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-indigo-600">
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
        </svg>
        Tạo thông tin nhà trọ mới
      </h2>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="form-group">
            <label className="form-label">Tên nhà trọ</label>
            <input
              type="text"
              value={tenNhaTro}
              onChange={(e) => setTenNhaTro(e.target.value)}
              required
              className="form-input"
              placeholder="VD: Nhà trọ Xanh"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Số lượng phòng</label>
            <input
              type="number"
              value={soPhong || ""}
              onChange={handleSoPhongChange}
              min="1"
              required
              className="form-input"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="form-group">
            <label className="form-label">Tiền rác (VNĐ/tháng)</label>
            <input
              type="text"
              value={formatCurrency(phiRac)}
              onChange={(e) => setPhiRac(unformatCurrency(e.target.value))}
              className="form-input"
              placeholder="0"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Tiền Internet (VNĐ/tháng)</label>
            <input
              type="text"
              value={formatCurrency(phiInternet)}
              onChange={(e) => setPhiInternet(unformatCurrency(e.target.value))}
              className="form-input"
              placeholder="0"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="form-group">
            <label className="form-label">Đơn giá điện (VNĐ/kWh)</label>
            <input
              type="text"
              value={formatCurrency(giaDien)}
              onChange={(e) => setGiaDien(unformatCurrency(e.target.value))}
              required
              className="form-input"
              placeholder="VD: 3,500"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Đơn giá nước (VNĐ/m³)</label>
            <input
              type="text"
              value={formatCurrency(giaNuoc)}
              onChange={(e) => setGiaNuoc(unformatCurrency(e.target.value))}
              required
              className="form-input"
              placeholder="VD: 20,000"
            />
          </div>
        </div>

        <div className="form-group mb-8">
          <label className="form-label">Ngày tính tiền hàng tháng</label>
          <input
            type="number"
            value={ngayTinhTien}
            onChange={(e) => setNgayTinhTien(e.target.value)}
            min="1"
            max="31"
            required
            className="form-input"
            placeholder="VD: 15"
          />
        </div>

        {phongData.length > 0 && (
          <div className="bg-gray-50 p-6 rounded-xl border border-gray-200 mb-6">
            <h4 className="text-lg font-semibold mb-4 text-gray-800 flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-gray-500">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0ZM3.75 12h.007v.008H3.75V12Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0ZM3.75 17.25h.007v.008H3.75v-.008Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
              </svg>
              Danh sách phòng ({phongData.length})
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {phongData.map((phong, index) => (
                <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow" key={index}>
                  <div className="flex justify-between items-start mb-3">
                    <h5 className="font-bold text-indigo-700 bg-indigo-50 px-2 py-1 rounded text-sm">P. {phong.soPhong}</h5>
                    <div className="form-checkbox-wrapper mt-0">
                      <input
                        type="checkbox"
                        id={`no-internet-${index}`}
                        checked={phong.khongInternet}
                        onChange={() => handleToggleInternet(index)}
                        className="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                      />
                      <label htmlFor={`no-internet-${index}`} className="ml-2 text-xs text-gray-600">
                        No Net
                      </label>
                    </div>
                  </div>

                  <label className="block text-xs font-medium text-gray-500 mb-1">Giá thuê (VNĐ)</label>
                  <input
                    type="text"
                    value={formatCurrency(phong.gia)}
                    onChange={(e) =>
                      handleChangeGiaPhong(index, unformatCurrency(e.target.value))
                    }
                    required
                    className="form-input py-1.5 text-sm"
                    placeholder="Nhập giá"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        <button
          type="submit"
          className="btn btn-primary w-full py-3 text-base shadow-lg hover:shadow-xl transform transition hover:-translate-y-0.5"
          disabled={loading}
        >
          {loading ? "Đang xử lý..." : "Lưu Nhà Trọ & Phòng"}
        </button>
      </form>
    </div>
  );
}

export default CreateBoardingHouse;