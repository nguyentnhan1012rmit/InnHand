import React, { useEffect, useState } from 'react';
import { db } from '../firebaseConfig';
import { collection, getDocs, doc, updateDoc, writeBatch, query, where } from 'firebase/firestore';  // Import đúng query và where

function ManageBoardingHouse() {
  const [houses, setHouses] = useState([]);
  const [selectedHouseId, setSelectedHouseId] = useState('');
  const [houseForm, setHouseForm] = useState({ tenNhaTro: '', phiRac: '', phiInternet: '', giaDien: '', giaNuoc: '', ngayTinhTien: '' });

  const [rooms, setRooms] = useState([]);
  const [selectedRoomId, setSelectedRoomId] = useState('');  // Đảm bảo selectedRoomId có giá trị ban đầu
  const [roomForm, setRoomForm] = useState({ giaPhong: '', chiSoDienCu: '', chiSoNuocCu: '', khongInternet: false });

  const [loadingHouse, setLoadingHouse] = useState(false);
  const [loadingRoom, setLoadingRoom] = useState(false);

  useEffect(() => {
    const fetchHouses = async () => {
      const snapshot = await getDocs(collection(db, 'boarding_houses'));
      const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setHouses(data);
    };
    fetchHouses();
  }, []);

  useEffect(() => {
    if (!selectedHouseId) return;
    const house = houses.find(h => h.id === selectedHouseId);
    if (house) {
      setHouseForm({
        tenNhaTro: house.tenNhaTro || '',
        phiRac: house.phiRac || '',
        phiInternet: house.phiInternet || '',
        giaDien: house.giaDien || '',
        giaNuoc: house.giaNuoc || '',
        ngayTinhTien: house.ngayTinhTien || ''
      });
    }

    const fetchRooms = async () => {
      const q = query(collection(db, 'rooms'), where('houseId', '==', selectedHouseId));  // Query rooms by houseId
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setRooms(data);
    };
    fetchRooms();
  }, [selectedHouseId]);

  // Hàm xử lý khi người dùng chọn phòng
  const handleSelectRoom = (roomId) => {
    setSelectedRoomId(roomId);
    const room = rooms.find(r => r.id === roomId);
    if (room) {
      setRoomForm({
        giaPhong: room.giaPhong || '',
        chiSoDienCu: room.chiSoDienCu || '',
        chiSoNuocCu: room.chiSoNuocCu || '',
        khongInternet: room.khongInternet || false
      });
    }
  };

  const handleUpdateHouse = async () => {
    if (!window.confirm("Bạn có chắc muốn cập nhật thông tin nhà trọ này?")) return;
    try {
      setLoadingHouse(true);
      await updateDoc(doc(db, 'boarding_houses', selectedHouseId), houseForm);
      alert('✅ Đã cập nhật thông tin nhà trọ');
    } catch (err) {
      alert('❌ Lỗi khi lưu nhà trọ');
    } finally {
      setLoadingHouse(false);
    }
  };

  const handleUpdateRoom = async () => {
    if (!window.confirm("Bạn có chắc muốn cập nhật thông tin phòng này?")) return;
    try {
      setLoadingRoom(true);
      await updateDoc(doc(db, 'rooms', selectedRoomId), roomForm);
      alert('✅ Đã cập nhật thông tin phòng');
    } catch (err) {
      alert('❌ Lỗi khi lưu phòng');
    } finally {
      setLoadingRoom(false);
    }
  };

  const handleDeleteHouse = async () => {
    if (!window.confirm("Bạn có chắc muốn xóa nhà trọ này và tất cả các phòng, hóa đơn liên quan?")) return;
    try {
      setLoadingHouse(true);

      // Tạo batch để thực hiện các thao tác xóa
      const batch = writeBatch(db);

      // Xóa tất cả các phòng của nhà trọ
      const qRooms = query(collection(db, 'rooms'), where('houseId', '==', selectedHouseId));
      const roomSnapshot = await getDocs(qRooms);
      roomSnapshot.forEach(doc => {
        batch.delete(doc.ref); // Xóa từng phòng
      });

      // Xóa tất cả các hóa đơn của nhà trọ
      const qBills = query(collection(db, 'bills'), where('houseId', '==', selectedHouseId));
      const billSnapshot = await getDocs(qBills);
      billSnapshot.forEach(doc => {
        batch.delete(doc.ref); // Xóa từng hóa đơn
      });

      // Xóa nhà trọ
      batch.delete(doc(db, 'boarding_houses', selectedHouseId));

      // Thực hiện batch xóa
      await batch.commit();

      // Cập nhật lại danh sách nhà trọ và phòng
      setHouses(houses.filter(h => h.id !== selectedHouseId));
      setSelectedHouseId('');
      setRooms([]);

      alert('✅ Nhà trọ và tất cả các phòng, hóa đơn đã được xóa');
    } catch (err) {
      alert('❌ Lỗi khi xóa nhà trọ');
    } finally {
      setLoadingHouse(false);
    }
  };

  const getSortKey = (soPhong) => {
    if (soPhong === '12A') return 12.5;
    const parsed = parseInt(soPhong.toString().replace(/\D/g, '')) || 0;
    return parsed;
  };

  const formatCurrency = (val) => val ? Number(val).toLocaleString("en-US") : "";
  const unformatCurrency = (val) => val.replace(/[^0-9]/g, "");

  return (
    <div>
      <h3>🛠 Quản lý nhà trọ & phòng</h3>

      <label className="form-label">Chọn nhà trọ:</label>
      <select className="form-select mb-3" onChange={e => setSelectedHouseId(e.target.value)} value={selectedHouseId}>
        <option value="">-- Chọn nhà trọ --</option>
        {houses.map(h => <option key={h.id} value={h.id}>{h.tenNhaTro}</option>)}
      </select>

      {selectedHouseId && (
        <div className="mb-5">
          <h5>Chỉnh sửa nhà trọ</h5>
          <div className="mb-2">
            <label className="form-label">Tên nhà trọ</label>
            <input className="form-control" value={houseForm.tenNhaTro} onChange={e => setHouseForm({ ...houseForm, tenNhaTro: e.target.value })} />
          </div>
          <div className="mb-2">
            <label className="form-label">Tiền rác</label>
            <input className="form-control" value={formatCurrency(houseForm.phiRac)} onChange={e => setHouseForm({ ...houseForm, phiRac: unformatCurrency(e.target.value) })} />
          </div>
          <div className="mb-2">
            <label className="form-label">Tiền Internet</label>
            <input className="form-control" value={formatCurrency(houseForm.phiInternet)} onChange={e => setHouseForm({ ...houseForm, phiInternet: unformatCurrency(e.target.value) })} />
          </div>
          <div className="mb-2">
            <label className="form-label">Đơn giá điện (VNĐ/kWh)</label>
            <input className="form-control" value={formatCurrency(houseForm.giaDien)} onChange={e => setHouseForm({ ...houseForm, giaDien: unformatCurrency(e.target.value) })} />
          </div>
          <div className="mb-2">
            <label className="form-label">Đơn giá nước (VNĐ/m³)</label>
            <input className="form-control" value={formatCurrency(houseForm.giaNuoc)} onChange={e => setHouseForm({ ...houseForm, giaNuoc: unformatCurrency(e.target.value) })} />
          </div>
          <div className="mb-2">
            <label className="form-label">Ngày chốt số (1–31)</label>
            <input className="form-control" value={houseForm.ngayTinhTien} onChange={e => setHouseForm({ ...houseForm, ngayTinhTien: e.target.value })} />
          </div>
          <button className="btn btn-primary" onClick={handleUpdateHouse} disabled={loadingHouse}>
            {loadingHouse ? "Đang lưu..." : "💾 Lưu nhà trọ"}
          </button>
          <button className="btn btn-danger ml-2" onClick={handleDeleteHouse} disabled={loadingHouse}>
            {loadingHouse ? "Đang xóa..." : "🗑️ Xóa nhà trọ"}
          </button>
        </div>
      )}

      {rooms.length > 0 && (
        <div>
          <h5>Danh sách phòng</h5>
          <select className="form-select mb-3" onChange={e => handleSelectRoom(e.target.value)} value={selectedRoomId}>
            <option value="">-- Chọn phòng --</option>
            {[...rooms]
              .sort((a, b) => getSortKey(a.soPhong) - getSortKey(b.soPhong))
              .map(r => (
                <option key={r.id} value={r.id}>
                  Phòng {r.soPhong === '13' ? '12A' : r.soPhong}
                </option>
              ))}
          </select>

          {selectedRoomId && (
            <div>
              <h6>Chỉnh sửa phòng</h6>
              <div className="mb-2">
                <label className="form-label">Giá phòng (VND)</label>
                <input
                  className="form-control"
                  value={formatCurrency(roomForm.giaPhong)}
                  onChange={e => setRoomForm({
                    ...roomForm,
                    giaPhong: unformatCurrency(e.target.value)
                  })}
                />
              </div>
              <div className="mb-2">
                <label className="form-label">Chỉ số điện cũ</label>
                <input className="form-control" value={roomForm.chiSoDienCu} onChange={e => setRoomForm({ ...roomForm, chiSoDienCu: e.target.value })} />
              </div>
              <div className="mb-2">
                <label className="form-label">Chỉ số nước cũ</label>
                <input className="form-control" value={roomForm.chiSoNuocCu} onChange={e => setRoomForm({ ...roomForm, chiSoNuocCu: e.target.value })} />
              </div>
              <div className="form-check mb-3">
                <input
                  type="checkbox"
                  className="form-check-input"
                  id="noInternet"
                  checked={roomForm.khongInternet}
                  onChange={() => setRoomForm({ ...roomForm, khongInternet: !roomForm.khongInternet })}
                />
                <label className="form-check-label" htmlFor="noInternet">
                  Không sử dụng Internet
                </label>
              </div>
              <button className="btn btn-success" onClick={handleUpdateRoom} disabled={loadingRoom}>
                {loadingRoom ? "Đang lưu..." : "💾 Lưu phòng"}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default ManageBoardingHouse;
