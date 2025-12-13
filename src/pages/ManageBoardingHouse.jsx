import React, { useEffect, useState } from 'react';
import { db } from '../firebaseConfig';
import { collection, getDocs, doc, updateDoc, writeBatch, query, where } from 'firebase/firestore';
import { toast } from 'react-toastify';
import { formatCurrency, unformatCurrency } from '../utils/formatters';

function ManageBoardingHouse() {
  const [houses, setHouses] = useState([]);
  const [selectedHouseId, setSelectedHouseId] = useState('');
  const [houseForm, setHouseForm] = useState({ tenNhaTro: '', phiRac: '', phiInternet: '', giaDien: '', giaNuoc: '', ngayTinhTien: '' });

  const [rooms, setRooms] = useState([]);
  const [selectedRoomId, setSelectedRoomId] = useState('');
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
      const q = query(collection(db, 'rooms'), where('houseId', '==', selectedHouseId));
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setRooms(data);
    };
    fetchRooms();
  }, [selectedHouseId, houses]);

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
      await updateDoc(doc(db, 'boarding_houses', selectedHouseId), {
        ...houseForm,
        phiRac: parseInt(houseForm.phiRac),
        phiInternet: parseInt(houseForm.phiInternet),
        giaDien: parseInt(houseForm.giaDien),
        giaNuoc: parseInt(houseForm.giaNuoc)
      });
      toast.success('✅ Đã cập nhật thông tin nhà trọ');
    } catch (err) {
      toast.error('❌ Lỗi khi lưu nhà trọ');
      console.error(err);
    } finally {
      setLoadingHouse(false);
    }
  };

  const handleUpdateRoom = async () => {
    if (!window.confirm("Bạn có chắc muốn cập nhật thông tin phòng này?")) return;
    try {
      setLoadingRoom(true);
      await updateDoc(doc(db, 'rooms', selectedRoomId), {
        ...roomForm,
        giaPhong: parseInt(roomForm.giaPhong),
        chiSoDienCu: parseFloat(roomForm.chiSoDienCu),
        chiSoNuocCu: parseFloat(roomForm.chiSoNuocCu)
      });
      toast.success('✅ Đã cập nhật thông tin phòng');
    } catch (err) {
      toast.error('❌ Lỗi khi lưu phòng');
    } finally {
      setLoadingRoom(false);
    }
  };

  const handleDeleteHouse = async () => {
    if (!window.confirm("CẢNH BÁO: Bạn có chắc muốn xóa nhà trọ này?\nTất cả phòng và hóa đơn liên quan sẽ bị xóa vĩnh viễn!")) return;
    try {
      setLoadingHouse(true);
      const batch = writeBatch(db);

      // 1. Xóa phòng
      const qRooms = query(collection(db, 'rooms'), where('houseId', '==', selectedHouseId));
      const roomSnapshot = await getDocs(qRooms);
      roomSnapshot.forEach(doc => batch.delete(doc.ref));

      // 2. Xóa hóa đơn
      const qBills = query(collection(db, 'bills'), where('houseId', '==', selectedHouseId));
      const billSnapshot = await getDocs(qBills);
      billSnapshot.forEach(doc => batch.delete(doc.ref));

      // 3. Xóa nhà trọ
      batch.delete(doc(db, 'boarding_houses', selectedHouseId));

      await batch.commit();

      setHouses(houses.filter(h => h.id !== selectedHouseId));
      setSelectedHouseId('');
      setRooms([]);
      toast.success('✅ Đã xóa hoàn toàn nhà trọ!');
    } catch (err) {
      toast.error('❌ Lỗi khi xóa nhà trọ');
      console.error(err);
    } finally {
      setLoadingHouse(false);
    }
  };

  const getSortKey = (soPhong) => {
    if (soPhong === '12A') return 12.5;
    const parsed = parseInt(soPhong.toString().replace(/\D/g, '')) || 0;
    return parsed;
  };

  const inputClass = "w-full border border-gray-300 rounded px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none transition";
  const labelClass = "block text-sm font-medium text-gray-700 mb-1";
  const sectionClass = "bg-white p-6 rounded-lg shadow-sm border border-gray-200 mb-6";

  return (
    <div className="max-w-4xl mx-auto mt-4">
      <div className={sectionClass}>
        <h3 className="text-xl font-bold text-gray-800 mb-4 border-b pb-2">Chọn nhà trọ cần quản lý</h3>
        <select 
          className={inputClass} 
          onChange={e => setSelectedHouseId(e.target.value)} 
          value={selectedHouseId}
        >
          <option value="">-- Chọn nhà trọ --</option>
          {houses.map(h => <option key={h.id} value={h.id}>{h.tenNhaTro}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {selectedHouseId && (
          <div className={sectionClass}>
            <h5 className="text-lg font-bold text-blue-700 mb-4">Sửa thông tin nhà trọ</h5>
            <div className="space-y-3">
              <div>
                <label className={labelClass}>Tên nhà trọ</label>
                <input className={inputClass} value={houseForm.tenNhaTro} onChange={e => setHouseForm({ ...houseForm, tenNhaTro: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Tiền rác</label>
                  <input className={inputClass} value={formatCurrency(houseForm.phiRac)} onChange={e => setHouseForm({ ...houseForm, phiRac: unformatCurrency(e.target.value) })} />
                </div>
                <div>
                  <label className={labelClass}>Internet</label>
                  <input className={inputClass} value={formatCurrency(houseForm.phiInternet)} onChange={e => setHouseForm({ ...houseForm, phiInternet: unformatCurrency(e.target.value) })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Giá điện</label>
                  <input className={inputClass} value={formatCurrency(houseForm.giaDien)} onChange={e => setHouseForm({ ...houseForm, giaDien: unformatCurrency(e.target.value) })} />
                </div>
                <div>
                  <label className={labelClass}>Giá nước</label>
                  <input className={inputClass} value={formatCurrency(houseForm.giaNuoc)} onChange={e => setHouseForm({ ...houseForm, giaNuoc: unformatCurrency(e.target.value) })} />
                </div>
              </div>
              <div>
                <label className={labelClass}>Ngày chốt số</label>
                <input className={inputClass} type="number" value={houseForm.ngayTinhTien} onChange={e => setHouseForm({ ...houseForm, ngayTinhTien: e.target.value })} />
              </div>
              
              <div className="flex gap-2 mt-4">
                <button 
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded transition" 
                  onClick={handleUpdateHouse} 
                  disabled={loadingHouse}
                >
                  {loadingHouse ? "Lưu..." : "Lưu Thay Đổi"}
                </button>
                <button 
                  className="px-3 bg-red-100 hover:bg-red-200 text-red-700 rounded transition border border-red-300" 
                  onClick={handleDeleteHouse} 
                  disabled={loadingHouse}
                  title="Xóa nhà trọ"
                >
                  Xoá Nhà Trọ
                </button>
              </div>
            </div>
          </div>
        )}

        {rooms.length > 0 && (
          <div className={sectionClass}>
            <h5 className="text-lg font-bold text-green-700 mb-4">Sửa thông tin phòng</h5>
            <select 
              className={`${inputClass} mb-4`} 
              onChange={e => handleSelectRoom(e.target.value)} 
              value={selectedRoomId}
            >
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
              <div className="space-y-3 animate-fade-in">
                <div>
                  <label className={labelClass}>Giá phòng (VND)</label>
                  <input
                    className={inputClass}
                    value={formatCurrency(roomForm.giaPhong)}
                    onChange={e => setRoomForm({ ...roomForm, giaPhong: unformatCurrency(e.target.value) })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Chỉ số Điện</label>
                    <input type="number" className={inputClass} value={roomForm.chiSoDienCu} onChange={e => setRoomForm({ ...roomForm, chiSoDienCu: e.target.value })} />
                  </div>
                  <div>
                    <label className={labelClass}>Chỉ số Nước</label>
                    <input type="number" className={inputClass} value={roomForm.chiSoNuocCu} onChange={e => setRoomForm({ ...roomForm, chiSoNuocCu: e.target.value })} />
                  </div>
                </div>
                <div className="flex items-center mt-2">
                  <input
                    type="checkbox"
                    className="w-4 h-4 text-green-600 rounded focus:ring-green-500 border-gray-300"
                    id="noInternet"
                    checked={roomForm.khongInternet}
                    onChange={() => setRoomForm({ ...roomForm, khongInternet: !roomForm.khongInternet })}
                  />
                  <label className="ml-2 text-sm text-gray-700 cursor-pointer" htmlFor="noInternet">
                    Không sử dụng Internet
                  </label>
                </div>
                <button 
                  className="w-full mt-4 bg-green-600 hover:bg-green-700 text-white py-2 rounded transition" 
                  onClick={handleUpdateRoom} 
                  disabled={loadingRoom}
                >
                  {loadingRoom ? "Lưu..." : "Cập Nhật Phòng"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default ManageBoardingHouse;