import React, { useState } from "react";
import { db } from "../firebaseConfig";
import { collection, addDoc } from "firebase/firestore";

const formatCurrency = (value) => {
  if (!value) return "";
  return Number(value).toLocaleString("en-US");
};

const unformatCurrency = (formatted) => {
  return formatted.replace(/,/g, "");
};

function CreateBoardingHouse() {
  const [tenNhaTro, setTenNhaTro] = useState("");
  const [soPhong, setSoPhong] = useState(0);
  const [phiRac, setPhiRac] = useState("");
  const [phiInternet, setPhiInternet] = useState("");
  const [giaDien, setGiaDien] = useState("");  // Thêm đơn giá điện
  const [giaNuoc, setGiaNuoc] = useState("");  // Thêm đơn giá nước
  const [ngayTinhTien, setNgayTinhTien] = useState("");
  const [phongData, setPhongData] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleSoPhongChange = (e) => {
    const count = parseInt(e.target.value);
    setSoPhong(count);
    const danhSachPhong = [];
    for (let i = 1; i <= count; i++) {
      const soPhong = i === 13 ? "12A" : i > 13 ? i : i;
      danhSachPhong.push({ soPhong, gia: "", khongInternet: false });
    }
    setPhongData(danhSachPhong);
  };

  const handleChangeGiaPhong = (index, value) => {
    const newData = [...phongData];
    newData[index].gia = value;
    setPhongData(newData);
  };

  const handleToggleInternet = (index) => {
    const newData = [...phongData];
    newData[index].khongInternet = !newData[index].khongInternet;
    setPhongData(newData);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (!window.confirm("Bạn có chắc muốn tạo nhà trọ này?")) return;
      setLoading(true);

      const houseRef = await addDoc(collection(db, "boarding_houses"), {
        tenNhaTro,
        phiRac: parseInt(unformatCurrency(phiRac)),
        phiInternet: parseInt(unformatCurrency(phiInternet)),
        giaDien: parseInt(unformatCurrency(giaDien)),  // Lưu đơn giá điện
        giaNuoc: parseInt(unformatCurrency(giaNuoc)),  // Lưu đơn giá nước
        ngayTinhTien: parseInt(ngayTinhTien),
        soPhong,
        createdAt: new Date(),
      });

      const roomsRef = collection(db, "rooms");
      for (const phong of phongData) {
        await addDoc(roomsRef, {
          houseId: houseRef.id,
          soPhong: phong.soPhong,
          giaPhong: parseInt(unformatCurrency(phong.gia)),
          chiSoDienCu: 0,
          chiSoNuocCu: 0,
          khongInternet: phong.khongInternet || false,
          createdAt: new Date(),
        });
      }

      alert("✅ Đã lưu nhà trọ và các phòng vào Firebase!");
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
      alert("❌ Có lỗi xảy ra, vui lòng thử lại!");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h2 className="text-2xl font-semibold mb-4">Tạo thông tin nhà trọ</h2>
      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Tên nhà trọ</label>
          <input
            type="text"
            value={tenNhaTro}
            onChange={(e) => setTenNhaTro(e.target.value)}
            required
            className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Số lượng phòng</label>
          <input
            type="number"
            value={soPhong}
            onChange={handleSoPhongChange}
            min="1"
            required
            className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Tiền rác (VNĐ)</label>
          <input
            type="text"
            value={formatCurrency(phiRac)}
            onChange={(e) => setPhiRac(unformatCurrency(e.target.value))}
            required
            className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Tiền Internet (VNĐ)</label>
          <input
            type="text"
            value={formatCurrency(phiInternet)}
            onChange={(e) => setPhiInternet(unformatCurrency(e.target.value))}
            required
            className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Thêm các trường cho đơn giá điện, nước */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Đơn giá điện (VNĐ/kWh)</label>
          <input
            type="text"
            value={formatCurrency(giaDien)}
            onChange={(e) => setGiaDien(unformatCurrency(e.target.value))}
            required
            className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Đơn giá nước (VNĐ/m³)</label>
          <input
            type="text"
            value={formatCurrency(giaNuoc)}
            onChange={(e) => setGiaNuoc(unformatCurrency(e.target.value))}
            required
            className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-1">Ngày tính tiền hàng tháng</label>
          <input
            type="number"
            value={ngayTinhTien}
            onChange={(e) => setNgayTinhTien(e.target.value)}
            min="1"
            max="31"
            required
            className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {phongData.length > 0 && (
          <>
            <h4 className="text-lg font-semibold mb-2">Danh sách phòng</h4>
            {phongData.map((phong, index) => (
              <div className="border border-gray-300 rounded p-4 mb-4" key={index}>
                <h5 className="font-medium mb-2">Phòng {phong.soPhong}</h5>

                <label className="block text-sm text-gray-700 mb-1">Giá thuê (VNĐ)</label>
                <input
                  type="text"
                  value={formatCurrency(phong.gia)}
                  onChange={(e) =>
                    handleChangeGiaPhong(index, unformatCurrency(e.target.value))
                  }
                  required
                  className="w-full border border-gray-300 rounded px-3 py-2 mb-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id={`no-internet-${index}`}
                    checked={phong.khongInternet}
                    onChange={() => handleToggleInternet(index)}
                    className="form-checkbox h-4 w-4 text-blue-600"
                  />
                  <label htmlFor={`no-internet-${index}`} className="text-sm text-gray-700">
                    Không sử dụng Internet
                  </label>
                </div>
              </div>
            ))}
          </>
        )}

        <button
          type="submit"
          className="mt-4 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition"
          disabled={loading}
        >
          {loading ? "Đang lưu..." : "💾 Lưu nhà trọ"}
        </button>
      </form>
    </div>
  );
}

export default CreateBoardingHouse;
