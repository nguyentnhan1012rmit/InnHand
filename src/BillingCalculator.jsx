import React, { useEffect, useState } from "react";
import db from "./firebaseConfig";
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

const GIA_DIEN = 3500;
const GIA_NUOC = 20000;

function BillingCalculator() {
    const [houses, setHouses] = useState([]);
    const [selectedHouseId, setSelectedHouseId] = useState("");
    const [houseData, setHouseData] = useState(null);
    const [rooms, setRooms] = useState([]);
    const [selectedRoom, setSelectedRoom] = useState(null);

    const [chiSoDienMoi, setChiSoDienMoi] = useState("");
    const [chiSoNuocMoi, setChiSoNuocMoi] = useState("");
    const [tongTien, setTongTien] = useState(null);

    const [selectedDate, setSelectedDate] = useState(new Date());
    const thang = selectedDate.getMonth() + 1;
    const nam = selectedDate.getFullYear();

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
    }, [selectedHouseId]);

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

        const tienDien = soDien * GIA_DIEN;
        const tienNuoc = soNuoc * GIA_NUOC;

        const tong = selectedRoom.giaPhong +
            (houseData.phiRac || 0) +
            (houseData.phiInternet || 0) +
            tienDien + tienNuoc;

        setTongTien({
            tienPhong: selectedRoom.giaPhong,
            tienRac: houseData.phiRac || 0,
            tienInternet: houseData.phiInternet || 0,
            tienDien,
            tienNuoc,
            tong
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

            {/* Chọn tháng/năm bằng lịch xịn */}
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

            {/* Chọn nhà trọ */}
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

            {/* Chọn phòng */}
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
                                const numA = parseInt(a.soPhong.toString().replace(/\D/g, "")) || 0;
                                const numB = parseInt(b.soPhong.toString().replace(/\D/g, "")) || 0;
                                return numA - numB;
                            })
                            .map((room) => (
                                <option key={room.id} value={room.id}>
                                    Phòng {room.soPhong}
                                </option>
                            ))}

                    </select>
                </div>
            )}

            {/* Nhập chỉ số và tính tiền */}
            {selectedRoom && (
                <>
                    <div className="alert alert-info">
                        <p><strong>Giá thuê:</strong> {selectedRoom.giaPhong.toLocaleString()} VND</p>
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
                            required
                        />
                    </div>

                    <div className="mb-2">
                        <label className="form-label">Chỉ số nước mới</label>
                        <input
                            type="number"
                            className="form-control"
                            value={chiSoNuocMoi}
                            onChange={(e) => setChiSoNuocMoi(e.target.value)}
                            required
                        />
                    </div>

                    <button className="btn btn-primary me-2" onClick={tinhTien}>
                        Tính tiền
                    </button>

                    {tongTien && (
                        <button className="btn btn-success" onClick={handleLuuHoaDon}>
                            Lưu hóa đơn
                        </button>
                    )}
                </>
            )}

            {/* Hóa đơn kết quả */}
            {tongTien && (
                <div className="alert alert-success mt-4">
                    <h5>HÓA ĐƠN THÁNG {thang}/{nam}</h5>
                    <p>Tiền phòng: {tongTien.tienPhong.toLocaleString()} VND</p>
                    <p>Tiền rác: {tongTien.tienRac.toLocaleString()} VND</p>
                    <p>Tiền internet: {tongTien.tienInternet.toLocaleString()} VND</p>
                    <p>Tiền điện: {tongTien.tienDien.toLocaleString()} VND</p>
                    <p>Tiền nước: {tongTien.tienNuoc.toLocaleString()} VND</p>
                    <hr />
                    <h5>Tổng cộng: {tongTien.tong.toLocaleString()} VND</h5>
                </div>
            )}
        </div>
    );
}

export default BillingCalculator;
