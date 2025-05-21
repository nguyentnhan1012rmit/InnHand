import React, { useState } from "react";
import { db } from "./firebaseConfig";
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
  const [phiRac, setPhiRac] = useState(10000);
  const [phiInternet, setPhiInternet] = useState(50000);
  const [ngayTinhTien, setNgayTinhTien] = useState(1);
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
        phiRac: parseInt(phiRac),
        phiInternet: parseInt(phiInternet),
        ngayTinhTien: parseInt(ngayTinhTien),
        soPhong,
        createdAt: new Date(),
      });

      const roomsRef = collection(db, "rooms");
      for (const phong of phongData) {
        await addDoc(roomsRef, {
          houseId: houseRef.id,
          soPhong: phong.soPhong,
          giaPhong: parseInt(phong.gia),
          chiSoDienCu: 0,
          chiSoNuocCu: 0,
          khongInternet: phong.khongInternet || false,
          createdAt: new Date(),
        });
      }

      alert("✅ Đã lưu nhà trọ và các phòng vào Firebase!");
      setTenNhaTro("");
      setSoPhong(0);
      setPhiRac(10000);
      setPhiInternet(50000);
      setNgayTinhTien(1);
      setPhongData([]);
    } catch (err) {
      console.error("Lỗi khi lưu:", err);
      alert("❌ Có lỗi xảy ra, vui lòng thử lại!");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mt-4">
      <h2 className="mb-3">Tạo thông tin nhà trọ</h2>
      <form onSubmit={handleSubmit}>
        <div className="mb-2">
          <label className="form-label">Tên nhà trọ</label>
          <input
            type="text"
            className="form-control"
            value={tenNhaTro}
            onChange={(e) => setTenNhaTro(e.target.value)}
            required
          />
        </div>

        <div className="mb-2">
          <label className="form-label">Số lượng phòng</label>
          <input
            type="number"
            className="form-control"
            value={soPhong}
            onChange={handleSoPhongChange}
            min="1"
            required
          />
        </div>

        <div className="mb-2">
          <label className="form-label">Tiền rác (VNĐ)</label>
          <input
            type="text"
            className="form-control"
            value={formatCurrency(phiRac)}
            onChange={(e) => setPhiRac(unformatCurrency(e.target.value))}
            required
          />
        </div>

        <div className="mb-2">
          <label className="form-label">Tiền Internet (VNĐ)</label>
          <input
            type="text"
            className="form-control"
            value={formatCurrency(phiInternet)}
            onChange={(e) => setPhiInternet(unformatCurrency(e.target.value))}
            required
          />
        </div>

        <div className="mb-3">
          <label className="form-label">Ngày tính tiền hàng tháng</label>
          <input
            type="number"
            className="form-control"
            value={ngayTinhTien}
            onChange={(e) => setNgayTinhTien(e.target.value)}
            min="1"
            max="31"
            required
          />
        </div>

        <hr />
        <h5>Danh sách phòng</h5>
        {phongData.map((phong, index) => (
          <div className="border rounded p-3 mb-3" key={index}>
            <h6>Phòng {phong.soPhong}</h6>
            <label>Giá thuê (VND)</label>
            <input
              type="text"
              className="form-control mb-2"
              value={formatCurrency(phong.gia)}
              onChange={(e) =>
                handleChangeGiaPhong(index, unformatCurrency(e.target.value))
              }
              required
            />
            <div className="form-check">
              <input
                className="form-check-input"
                type="checkbox"
                id={`no-internet-${index}`}
                checked={phong.khongInternet}
                onChange={() => handleToggleInternet(index)}
              />
              <label className="form-check-label" htmlFor={`no-internet-${index}`}>
                Không sử dụng Internet
              </label>
            </div>
          </div>
        ))}

        <button className="btn btn-primary mt-3" type="submit" disabled={loading}>
          {loading ? "Đang lưu..." : "Lưu nhà trọ"}
        </button>
      </form>
    </div>
  );
}

export default CreateBoardingHouse;
