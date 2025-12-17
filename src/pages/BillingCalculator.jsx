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

  const [isProcessing, setIsProcessing] = useState(false);

  // Xử lý nhập tiền điều chỉnh
  const handleFormattedInputChange = (input) => {
    setAdjustmentAmountFormatted(input);
    const raw = unformatCurrency(input);
    const parsed = parseFloat(raw);
    setAdjustmentAmount(isNaN(parsed) ? 0 : parsed);
  };

  useEffect(() => {
    const fetchHouses = async () => {
      try {
        const snapshot = await getDocs(collection(db, "boarding_houses"));
        const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        setHouses(data);
      } catch (error) {
        console.error("Lỗi lấy danh sách nhà:", error);
      }
    };
    fetchHouses();
  }, []);

  useEffect(() => {
    const fetchRooms = async () => {
      if (!selectedHouseId) return;
      try {
        const house = houses.find((h) => h.id === selectedHouseId);
        setHouseData(house);
        const q = query(collection(db, "rooms"), where("houseId", "==", selectedHouseId));
        const snapshot = await getDocs(q);
        const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        setRooms(data);
      } catch (error) {
        console.error("Lỗi lấy danh sách phòng:", error);
      }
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
      toast.warning("Vui lòng nhập chỉ số điện/nước hợp lệ");
      return;
    }

    const soDien = dienMoi - dienCu;
    const soNuoc = nuocMoi - nuocCu;

    if (soDien < 0 || soNuoc < 0) {
      toast.error("Chỉ số mới không được nhỏ hơn chỉ số cũ");
      return;
    }

    if (hasAdjustment && !adjustmentNote.trim()) {
      toast.warning("Vui lòng nhập lý do điều chỉnh");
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
      toast.warning("Vui lòng tính tiền trước khi lưu");
      return;
    }

    setIsProcessing(true);
    try {
      // 1. Chuẩn bị dữ liệu hóa đơn
      const billData = {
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
        thang: thang,
        nam: nam,
      };

      // 2. KIỂM TRA TRÙNG LẶP (Logic mới thêm vào)
      const qCheck = query(
        collection(db, "bills"),
        where("houseId", "==", selectedHouseId),
        where("roomId", "==", selectedRoom.id),
        where("thang", "==", thang),
        where("nam", "==", nam)
      );

      const snapshotCheck = await getDocs(qCheck);

      if (!snapshotCheck.empty) {
        // Nếu đã có hóa đơn -> Hỏi xác nhận
        const confirmUpdate = window.confirm(
          `CẢNH BÁO: Phòng ${selectedRoom.soPhong} đã có hóa đơn trong tháng ${thang}/${nam}.\n\nBạn có muốn CẬP NHẬT (Ghi đè) hóa đơn cũ bằng số liệu mới này không?`
        );

        if (!confirmUpdate) {
          setIsProcessing(false);
          toast.info("Đã hủy thao tác lưu.");
          return;
        }

        // Người dùng chọn OK -> Cập nhật hóa đơn cũ
        const oldBillId = snapshotCheck.docs[0].id;
        await updateDoc(doc(db, "bills", oldBillId), {
          ...billData,
          updatedAt: new Date() // Ghi lại thời gian cập nhật
        });
        toast.success("Đã cập nhật lại hóa đơn cũ thành công!");

      } else {
        // Chưa có hóa đơn -> Tạo mới
        await addDoc(collection(db, "bills"), {
          ...billData,
          createdAt: new Date()
        });
        toast.success("Đã tạo hóa đơn mới thành công!");
      }

      // 3. Cập nhật chỉ số mới vào thông tin phòng (Luôn thực hiện để đồng bộ)
      await updateDoc(doc(db, "rooms", selectedRoom.id), {
        chiSoDienCu: parseFloat(chiSoDienMoi),
        chiSoNuocCu: parseFloat(chiSoNuocMoi),
      });

      // Reset state
      setTongTien(null);
      setChiSoDienMoi("");
      setChiSoNuocMoi("");
      setSelectedRoom(null);
      
    } catch (err) {
      console.error(err);
      toast.error("Lỗi khi lưu hóa đơn: " + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="section-card max-w-4xl mx-auto">
      <h2 className="page-title">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-indigo-600">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
        </svg>
        Tính tiền phòng
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div className="form-group">
          <label className="form-label">Chọn tháng & năm</label>
          <div className="relative">
            <DatePicker
              selected={selectedDate}
              onChange={(date) => setSelectedDate(date)}
              dateFormat="MM/yyyy"
              showMonthYearPicker
              showFullMonthYearPicker
              className="form-input"
              wrapperClassName="w-full"
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Chọn nhà trọ</label>
          <select
            className="form-input"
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
        <div className="form-group mb-6">
          <label className="form-label">Chọn phòng cần tính</label>
          <select
            className="form-input"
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
        <div className="animate-fade-in">
          {/* Current Info Card */}
          <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-5 mb-6 text-sm text-indigo-900 grid grid-cols-1 md:grid-cols-3 gap-4 shadow-sm">
            <div className="flex flex-col">
              <span className="text-indigo-500 text-xs uppercase font-bold tracking-wider">Giá thuê</span>
              <span className="text-lg font-bold">{formatCurrency(selectedRoom.giaPhong)} đ</span>
            </div>
            <div className="flex flex-col">
              <span className="text-indigo-500 text-xs uppercase font-bold tracking-wider">Điện cũ</span>
              <span className="text-lg font-bold">{selectedRoom.chiSoDienCu} kWh</span>
            </div>
            <div className="flex flex-col">
              <span className="text-indigo-500 text-xs uppercase font-bold tracking-wider">Nước cũ</span>
              <span className="text-lg font-bold">{selectedRoom.chiSoNuocCu} m³</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="form-group">
              <label className="form-label">Chỉ số điện mới</label>
              <input
                type="number"
                className="form-input"
                value={chiSoDienMoi}
                onChange={(e) => setChiSoDienMoi(e.target.value)}
                min="0"
                placeholder="Nhập số điện mới..."
              />
            </div>
            <div className="form-group">
              <label className="form-label">Chỉ số nước mới</label>
              <input
                type="number"
                className="form-input"
                value={chiSoNuocMoi}
                onChange={(e) => setChiSoNuocMoi(e.target.value)}
                min="0"
                placeholder="Nhập số nước mới..."
              />
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg mb-6 border border-gray-200 shadow-sm">
            <div className="form-checkbox-wrapper mb-3">
              <input
                type="checkbox"
                className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500 border-gray-300"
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
              <label className="text-sm font-medium text-gray-700 ml-2" htmlFor="adjustmentCheck">
                Điều chỉnh thêm/bớt tiền (Giảm giá, phạt...)
              </label>
            </div>

            {hasAdjustment && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 animate-fade-in">
                <div className="form-group">
                  <label className="form-label">Lý do</label>
                  <input
                    type="text"
                    className="form-input"
                    value={adjustmentNote}
                    onChange={(e) => setAdjustmentNote(e.target.value)}
                    placeholder="VD: Giảm tiền tết"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Số tiền (VND)</label>
                  <input
                    type="text"
                    className="form-input"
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
            className="btn btn-primary w-full py-3 text-base font-semibold shadow-lg mb-8"
            onClick={tinhTien}
          >
            Tính tiền ngay
          </button>
        </div>
      )}

      {tongTien && (
        <div className="border-t-2 border-dashed border-gray-300 pt-6 animate-fade-in-up">
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-6 shadow-sm relative overflow-hidden">
            {/* Decorative Receipt jagged edge - optional */}
            <h5 className="text-xl font-bold text-gray-800 text-center mb-6 pb-2 border-b border-gray-300 tracking-tight">
              HÓA ĐƠN TẠM TÍNH {thang}/{nam}
            </h5>
            <div className="space-y-3 text-sm text-gray-700">
              <div className="flex justify-between border-b border-gray-200 pb-2 border-dashed">
                <span>Tiền phòng</span>
                <span className="font-medium">{formatCurrency(tongTien.tienPhong)} đ</span>
              </div>
              <div className="flex justify-between border-b border-gray-200 pb-2 border-dashed">
                <span>Tiền rác</span>
                <span className="font-medium">{formatCurrency(tongTien.tienRac)} đ</span>
              </div>
              <div className="flex justify-between border-b border-gray-200 pb-2 border-dashed">
                <span>Tiền Internet</span>
                <span className="font-medium">{formatCurrency(tongTien.tienInternet)} đ</span>
              </div>
              <div className="flex justify-between border-b border-gray-200 pb-2 border-dashed">
                <span>Tiền điện</span>
                <span className="font-medium">{formatCurrency(tongTien.tienDien)} đ</span>
              </div>
              <div className="flex justify-between border-b border-gray-200 pb-2 border-dashed">
                <span>Tiền nước</span>
                <span className="font-medium">{formatCurrency(tongTien.tienNuoc)} đ</span>
              </div>

              {tongTien.adjustmentAmount !== 0 && (
                <div className={`flex justify-between font-medium ${tongTien.adjustmentAmount > 0 ? "text-orange-600" : "text-emerald-600"}`}>
                  <span>Điều chỉnh ({tongTien.adjustmentNote})</span>
                  <span>{formatCurrency(tongTien.adjustmentAmount)} đ</span>
                </div>
              )}

              <div className="mt-4 pt-2 flex justify-between items-center text-xl font-bold text-indigo-700 bg-indigo-50 p-3 rounded-lg border border-indigo-100">
                <span>TỔNG CỘNG</span>
                <span>{formatCurrency(tongTien.tong)} đ</span>
              </div>
            </div>

            <button
              className="btn btn-success w-full py-3 mt-6 text-base font-semibold shadow-md"
              onClick={handleLuuHoaDon}
              disabled={isProcessing}
            >
              {isProcessing ? "Đang xử lý..." : "Lưu & Cập nhật chỉ số"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default BillingCalculator;