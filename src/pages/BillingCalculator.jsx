import React, { useEffect, useState } from "react";
import { db } from "../firebaseConfig";
import {
  collection,
  getDocs,
  query,
  where,
  addDoc,
  doc,
  updateDoc,
} from "firebase/firestore";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

function BillingCalculator() {
  const [houses, setHouses] = useState([]);
  const [selectedHouseId, setSelectedHouseId] = useState("");
  const [houseData, setHouseData] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState(null);

  const [chiSoDienMoi, setChiSoDienMoi] = useState("");
  const [chiSoNuocMoi, setChiSoNuocMoi] = useState("");
  const [tongTien, setTongTien] = useState(null);

  const [adjustmentNote, setAdjustmentNote] = useState("");
  const [adjustmentAmountFormatted, setAdjustmentAmountFormatted] = useState("");
  const [adjustmentAmount, setAdjustmentAmount] = useState(0);
  const [hasAdjustment, setHasAdjustment] = useState(false);

  const [selectedDate, setSelectedDate] = useState(new Date());
  const thang = selectedDate.getMonth() + 1;
  const nam = selectedDate.getFullYear();

  const formatCurrency = (val) => {
    if (val === "" || isNaN(val)) return "";
    return Number(val).toLocaleString("en-US");
  };

  const handleFormattedInputChange = (input) => {
    setAdjustmentAmountFormatted(input);
    const raw = input.replace(/,/g, "");
    const parsed = parseFloat(raw);
    setAdjustmentAmount(isNaN(parsed) ? 0 : parsed);
  };

  useEffect(() => {
    const fetchHouses = async () => {
      const snapshot = await getDocs(collection(db, "boarding_houses"));
      const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setHouses(data);
    };
    fetchHouses();
  }, []);

  useEffect(() => {
    const fetchRooms = async () => {
      if (!selectedHouseId) return;
      const house = houses.find((h) => h.id === selectedHouseId);
      setHouseData(house);
      const q = query(collection(db, "rooms"), where("houseId", "==", selectedHouseId));
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setRooms(data);
    };
    fetchRooms();
  }, [selectedHouseId, houses]);

  const tinhTien = () => {
    if (!selectedRoom || !houseData) return;

    const dienCu = parseFloat(selectedRoom.chiSoDienCu || 0);
    const nuocCu = parseFloat(selectedRoom.chiSoNuocCu || 0);
    const dienMoi = parseFloat(chiSoDienMoi);
    const nuocMoi = parseFloat(chiSoNuocMoi);

    if (isNaN(dienMoi) || isNaN(nuocMoi)) {
      alert("Vui lòng nhập chỉ số hợp lệ!");
      return;
    }

    const soDien = dienMoi - dienCu;
    const soNuoc = nuocMoi - nuocCu;

    if (soDien < 0 || soNuoc < 0) {
      alert("Chỉ số mới không được nhỏ hơn cũ!");
      return;
    }

    if (hasAdjustment && !adjustmentNote.trim()) {
      alert("Vui lòng nhập lý do điều chỉnh!");
      return;
    }

    const giaDien = Number(houseData.giaDien || 3500);
    const giaNuoc = Number(houseData.giaNuoc || 20000);
    const tienDien = soDien * giaDien;
    const tienNuoc = soNuoc * giaNuoc;
    const tienInternet = selectedRoom.khongInternet ? 0 : Number(houseData.phiInternet || 0);
    const giaPhong = Number(selectedRoom.giaPhong || 0);
    const phiRac = Number(houseData.phiRac || 0);
    const adjustment = hasAdjustment ? Number(adjustmentAmount) : 0;

    const tong =
      giaPhong + phiRac + tienInternet + tienDien + tienNuoc + adjustment;

    setTongTien({
      tienPhong: giaPhong,
      tienRac: phiRac,
      tienInternet,
      tienDien,
      tienNuoc,
      adjustmentAmount: adjustment,
      adjustmentNote: hasAdjustment ? adjustmentNote : "",
      tong,
    });
  };

  const handleLuuHoaDon = async () => {
    if (!tongTien) {
      alert("Vui lòng tính tiền trước khi lưu!");
      return;
    }

    try {
      await addDoc(collection(db, "bills"), {
        houseId: selectedHouseId,
        roomId: selectedRoom.id,
        soPhong: selectedRoom.soPhong,
        chiSoDienCu: selectedRoom.chiSoDienCu || 0,
        chiSoDienMoi: parseFloat(chiSoDienMoi),
        chiSoNuocCu: selectedRoom.chiSoNuocCu || 0,
        chiSoNuocMoi: parseFloat(chiSoNuocMoi),
        tienDien: tongTien.tienDien,
        tienNuoc: tongTien.tienNuoc,
        tienPhong: tongTien.tienPhong,
        tienRac: tongTien.tienRac,
        tienInternet: tongTien.tienInternet,
        adjustmentAmount: tongTien.adjustmentAmount,
        adjustmentNote: tongTien.adjustmentNote,
        tongTien: tongTien.tong,
        thang,
        nam,
        createdAt: new Date(),
      });

      await updateDoc(doc(db, "rooms", selectedRoom.id), {
        chiSoDienCu: parseFloat(chiSoDienMoi),
        chiSoNuocCu: parseFloat(chiSoNuocMoi),
      });

      alert("✅ Đã lưu hóa đơn và cập nhật chỉ số mới!");
      setTongTien(null);
    } catch (err) {
      console.error(err);
      alert("❌ Lỗi khi lưu hóa đơn.");
    }
  };

  return (
    <div className="container mt-5">
      <h2>Tính tiền phòng</h2>

      <div className="mb-3">
        <label className="form-label">Chọn tháng & năm</label>
        <DatePicker
          selected={selectedDate}
          onChange={(date) => setSelectedDate(date)}
          dateFormat="MM/yyyy"
          showMonthYearPicker
          showFullMonthYearPicker
          showYearDropdown
          scrollableYearDropdown
          yearDropdownItemNumber={10}
          className="form-control"
        />
      </div>

      <div className="mb-3">
        <label className="form-label">Chọn nhà trọ</label>
        <select
          className="form-select"
          value={selectedHouseId}
          onChange={(e) => {
            setSelectedHouseId(e.target.value);
            setSelectedRoom(null);
            setTongTien(null);
          }}
        >
          <option value="">-- Chọn nhà trọ --</option>
          {houses.map((house) => (
            <option key={house.id} value={house.id}>{house.tenNhaTro}</option>
          ))}
        </select>
      </div>

      {selectedHouseId && (
        <div className="mb-3">
          <label className="form-label">Chọn phòng</label>
          <select
            className="form-select"
            value={selectedRoom?.id || ""}
            onChange={(e) => {
              const room = rooms.find((r) => r.id === e.target.value);
              setSelectedRoom(room);
              setChiSoDienMoi("");
              setChiSoNuocMoi("");
              setTongTien(null);
            }}
          >
            <option value="">-- Chọn phòng --</option>
            {[...rooms]
              .sort((a, b) => {
                const nameA = String(a.soPhong);
                const nameB = String(b.soPhong);
                return nameA.localeCompare(nameB, undefined, { numeric: true });
              })
              .map((room) => (
                <option key={room.id} value={room.id}>
                  Phòng {room.soPhong}
                </option>
              ))}
          </select>
        </div>
      )}

      {selectedRoom && (
        <>
          <div className="alert alert-info">
            <p><strong>Giá thuê:</strong> {selectedRoom.giaPhong.toLocaleString("vi-VN")} VND</p>
            <p><strong>Chỉ số điện cũ:</strong> {selectedRoom.chiSoDienCu || 0} kWh</p>
            <p><strong>Chỉ số nước cũ:</strong> {selectedRoom.chiSoNuocCu || 0} m³</p>
          </div>

          <div className="mb-2">
            <label className="form-label">Chỉ số điện mới</label>
            <input
              type="number"
              className="form-control"
              value={chiSoDienMoi}
              onChange={(e) => setChiSoDienMoi(e.target.value)}
              min="0"
            />
          </div>

          <div className="mb-2">
            <label className="form-label">Chỉ số nước mới</label>
            <input
              type="number"
              className="form-control"
              value={chiSoNuocMoi}
              onChange={(e) => setChiSoNuocMoi(e.target.value)}
              min="0"
            />
          </div>

          <div className="form-check mb-2">
            <input
              type="checkbox"
              className="form-check-input"
              id="adjustmentCheck"
              checked={hasAdjustment}
              onChange={() => {
                setHasAdjustment(!hasAdjustment);
                if (!hasAdjustment) {
                  setAdjustmentNote("");
                  setAdjustmentAmount(0);
                  setAdjustmentAmountFormatted("");
                }
              }}
            />
            <label className="form-check-label" htmlFor="adjustmentCheck">
              Có điều chỉnh thêm/bớt tiền?
            </label>
          </div>

          {hasAdjustment && (
            <>
              <div className="mb-2">
                <label className="form-label">Lý do điều chỉnh (bắt buộc)</label>
                <input
                  type="text"
                  className="form-control"
                  value={adjustmentNote}
                  onChange={(e) => setAdjustmentNote(e.target.value)}
                />
              </div>

              <div className="mb-2">
                <label className="form-label">Số tiền điều chỉnh (có thể âm hoặc dương)</label>
                <input
                  type="text"
                  className="form-control"
                  value={adjustmentAmountFormatted}
                  onChange={(e) => handleFormattedInputChange(e.target.value)}
                  onBlur={() => setAdjustmentAmountFormatted(formatCurrency(adjustmentAmount))}
                  placeholder="VD: -50000 hoặc 100000"
                />
              </div>
            </>
          )}

          <button className="btn btn-primary me-2" onClick={tinhTien}>
            Tính tiền
          </button>
        </>
      )}

      {tongTien && (
        <>
          <div className="alert alert-success mt-4">
            <h5>HÓA ĐƠN THÁNG {thang}/{nam}</h5>
            <p>Tiền phòng: {tongTien.tienPhong.toLocaleString("vi-VN")} VND</p>
            <p>Tiền rác: {tongTien.tienRac.toLocaleString("vi-VN")} VND</p>
            <p>Tiền internet: {tongTien.tienInternet.toLocaleString("vi-VN")} VND</p>
            <p>Tiền điện: {tongTien.tienDien.toLocaleString("vi-VN")} VND</p>
            <p>Tiền nước: {tongTien.tienNuoc.toLocaleString("vi-VN")} VND</p>
            {tongTien.adjustmentAmount !== 0 && (
              <p>
                Điều chỉnh: {tongTien.adjustmentAmount.toLocaleString("vi-VN")} VND
                ({tongTien.adjustmentNote})
              </p>
            )}
            <hr />
            <h5>Tổng cộng: {tongTien.tong.toLocaleString("vi-VN")} VND</h5>
          </div>

          <button className="btn btn-success mt-2" onClick={handleLuuHoaDon}>
            Lưu hóa đơn
          </button>
        </>
      )}
    </div>
  );
}

export default BillingCalculator;
