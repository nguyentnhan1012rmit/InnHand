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
import { toast } from "react-toastify";
import { formatCurrency, unformatCurrency } from "../utils/formatters";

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

  // Xử lý nhập tiền điều chỉnh
  const handleFormattedInputChange = (input) => {
    setAdjustmentAmountFormatted(input);
    const raw = unformatCurrency(input);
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
      toast.warning("Vui lòng nhập chỉ số điện/nước hợp lệ!");
      return;
    }

    // ĐÃ SỬA LỖI Ở DÒNG DƯỚI NÀY (ybMoi -> dienMoi)
    const soDien = dienMoi - dienCu;
    const soNuoc = nuocMoi - nuocCu;

    if (soDien < 0 || soNuoc < 0) {
      toast.error("Chỉ số mới không được nhỏ hơn chỉ số cũ!");
      return;
    }

    if (hasAdjustment && !adjustmentNote.trim()) {
      toast.warning("Vui lòng nhập lý do điều chỉnh!");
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
      toast.warning("Vui lòng tính tiền trước khi lưu!");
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

      toast.success("✅ Đã lưu hóa đơn và cập nhật chỉ số mới!");
      setTongTien(null);
      // Reset input để nhập phòng tiếp theo
      setChiSoDienMoi("");
      setChiSoNuocMoi("");
      setSelectedRoom(null);
    } catch (err) {
      console.error(err);
      toast.error("❌ Lỗi khi lưu hóa đơn.");
    }
  };

  const inputClass = "w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none transition";
  const labelClass = "block text-sm font-medium text-gray-700 mb-1";

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white shadow-lg rounded-xl mt-6">
      <h2 className="text-2xl font-bold mb-6 text-gray-800 border-b pb-4">💰 Tính tiền phòng</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div>
          <label className={labelClass}>Chọn tháng & năm</label>
          <DatePicker
            selected={selectedDate}
            onChange={(date) => setSelectedDate(date)}
            dateFormat="MM/yyyy"
            showMonthYearPicker
            showFullMonthYearPicker
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Chọn nhà trọ</label>
          <select
            className={inputClass}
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
      </div>

      {selectedHouseId && (
        <div className="mb-6">
          <label className={labelClass}>Chọn phòng cần tính</label>
          <select
            className={inputClass}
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
                  Phòng {room.soPhong} (Điện cũ: {room.chiSoDienCu}, Nước cũ: {room.chiSoNuocCu})
                </option>
              ))}
          </select>
        </div>
      )}

      {selectedRoom && (
        <div className="animate-fade-in-up">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 text-sm text-blue-800 grid grid-cols-1 md:grid-cols-3 gap-4">
            <p><strong>🏠 Giá thuê:</strong> {formatCurrency(selectedRoom.giaPhong)} VND</p>
            <p><strong>⚡ Điện cũ:</strong> {selectedRoom.chiSoDienCu} kWh</p>
            <p><strong>💧 Nước cũ:</strong> {selectedRoom.chiSoNuocCu} m³</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
            <div>
              <label className={labelClass}>Chỉ số điện mới</label>
              <input
                type="number"
                className={inputClass}
                value={chiSoDienMoi}
                onChange={(e) => setChiSoDienMoi(e.target.value)}
                min="0"
                placeholder="Nhập số điện mới..."
              />
            </div>
            <div>
              <label className={labelClass}>Chỉ số nước mới</label>
              <input
                type="number"
                className={inputClass}
                value={chiSoNuocMoi}
                onChange={(e) => setChiSoNuocMoi(e.target.value)}
                min="0"
                placeholder="Nhập số nước mới..."
              />
            </div>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg mb-6 border border-gray-200">
            <div className="flex items-center mb-3">
              <input
                type="checkbox"
                className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500 border-gray-300"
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
              <label className="ml-2 text-sm font-medium text-gray-700" htmlFor="adjustmentCheck">
                Có điều chỉnh thêm/bớt tiền? (Giảm giá, phạt,...)
              </label>
            </div>

            {hasAdjustment && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Lý do điều chỉnh</label>
                  <input
                    type="text"
                    className={inputClass}
                    value={adjustmentNote}
                    onChange={(e) => setAdjustmentNote(e.target.value)}
                    placeholder="VD: Giảm tiền tết"
                  />
                </div>
                <div>
                  <label className={labelClass}>Số tiền (VND)</label>
                  <input
                    type="text"
                    className={inputClass}
                    value={adjustmentAmountFormatted}
                    onChange={(e) => handleFormattedInputChange(e.target.value)}
                    onBlur={() => setAdjustmentAmountFormatted(formatCurrency(adjustmentAmount))}
                    placeholder="VD: -50000"
                  />
                </div>
              </div>
            )}
          </div>

          <button
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg shadow transition duration-200"
            onClick={tinhTien}
          >
            🧮 Tính tiền ngay
          </button>
        </div>
      )}

      {tongTien && (
        <div className="mt-8 border-t-2 border-dashed border-gray-300 pt-6">
          <div className="bg-green-50 border border-green-200 rounded-xl p-6 shadow-sm">
            <h5 className="text-xl font-bold text-green-800 text-center mb-4 border-b border-green-200 pb-2">
              HÓA ĐƠN THÁNG {thang}/{nam}
            </h5>
            <div className="space-y-2 text-gray-700">
              <div className="flex justify-between"><span>Tiền phòng:</span> <span>{formatCurrency(tongTien.tienPhong)} đ</span></div>
              <div className="flex justify-between"><span>Tiền rác:</span> <span>{formatCurrency(tongTien.tienRac)} đ</span></div>
              <div className="flex justify-between"><span>Tiền Internet:</span> <span>{formatCurrency(tongTien.tienInternet)} đ</span></div>
              <div className="flex justify-between"><span>Tiền điện:</span> <span>{formatCurrency(tongTien.tienDien)} đ</span></div>
              <div className="flex justify-between"><span>Tiền nước:</span> <span>{formatCurrency(tongTien.tienNuoc)} đ</span></div>
              
              {tongTien.adjustmentAmount !== 0 && (
                <div className="flex justify-between text-orange-600 font-medium">
                  <span>Điều chỉnh ({tongTien.adjustmentNote}):</span>
                  <span>{formatCurrency(tongTien.adjustmentAmount)} đ</span>
                </div>
              )}
              
              <div className="border-t border-gray-300 my-2 pt-2 flex justify-between items-center text-xl font-bold text-red-600">
                <span>TỔNG CỘNG:</span>
                <span>{formatCurrency(tongTien.tong)} VND</span>
              </div>
            </div>
            
            <button
              className="mt-6 w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-lg shadow-md transition duration-200"
              onClick={handleLuuHoaDon}
            >
              💾 Lưu & Cập nhật chỉ số
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default BillingCalculator;