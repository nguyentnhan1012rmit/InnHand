import React, { useEffect, useState } from 'react';
import { db } from '../firebaseConfig';
import { 
  collection, 
  getDocs, 
  doc, 
  updateDoc, 
  writeBatch, 
  query, 
  where, 
  addDoc 
} from 'firebase/firestore';
import { toast } from 'react-toastify';
import { formatCurrency, unformatCurrency } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';

function ManageBoardingHouse() {
  const { currentUser } = useAuth(); // Lấy user hiện tại để lọc dữ liệu
  const [houses, setHouses] = useState([]);
  const [selectedHouseId, setSelectedHouseId] = useState('');
  const [houseForm, setHouseForm] = useState({ tenNhaTro: '', phiRac: '', phiInternet: '', giaDien: '', giaNuoc: '', ngayTinhTien: '' });

  const [rooms, setRooms] = useState([]);
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [roomForm, setRoomForm] = useState({ giaPhong: '', chiSoDienCu: '', chiSoNuocCu: '', khongInternet: false });

  // State cho thêm phòng mới
  const [isAddingRoom, setIsAddingRoom] = useState(false);
  const [newRoomForm, setNewRoomForm] = useState({ soPhong: '', giaPhong: '', chiSoDien: '', chiSoNuoc: '' });

  const [loadingHouse, setLoadingHouse] = useState(false);
  const [loadingRoom, setLoadingRoom] = useState(false);

  // --- LOGIC LẤY DANH SÁCH NHÀ TRỌ (Chỉ lấy của User đang đăng nhập) ---
  const fetchHouses = async () => {
    if (!currentUser) return;
    try {
      // Query: select * from boarding_houses where ownerId == currentUser.uid
      const q = query(collection(db, 'boarding_houses'), where('ownerId', '==', currentUser.uid));
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setHouses(data);
    } catch (error) {
      console.error("Lỗi tải danh sách nhà:", error);
      toast.error("Không thể tải danh sách nhà trọ.");
    }
  };

  useEffect(() => {
    fetchHouses();
  }, [currentUser]);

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
    fetchRooms(selectedHouseId);
    setSelectedRoomId('');
    setIsAddingRoom(false);
  }, [selectedHouseId, houses]);

  const fetchRooms = async (houseId) => {
    if (!houseId) return;
    const q = query(collection(db, 'rooms'), where('houseId', '==', houseId));
    const snapshot = await getDocs(q);
    const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    setRooms(data);
  };

  const handleSelectRoom = (roomId) => {
    setSelectedRoomId(roomId);
    setIsAddingRoom(false);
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
      toast.success('Đã cập nhật thông tin nhà trọ');
    } catch (err) {
      toast.error('Lỗi khi lưu nhà trọ');
      console.error(err);
    } finally {
      setLoadingHouse(false);
    }
  };

  const handleDeleteHouse = async () => {
    if (!window.confirm("CẢNH BÁO: Bạn có chắc muốn xóa nhà trọ này?\nTất cả phòng và hóa đơn liên quan sẽ bị xóa vĩnh viễn!")) return;
    try {
      setLoadingHouse(true);
      const batch = writeBatch(db);

      const qRooms = query(collection(db, 'rooms'), where('houseId', '==', selectedHouseId));
      const roomSnapshot = await getDocs(qRooms);
      roomSnapshot.forEach(doc => batch.delete(doc.ref));

      const qBills = query(collection(db, 'bills'), where('houseId', '==', selectedHouseId));
      const billSnapshot = await getDocs(qBills);
      billSnapshot.forEach(doc => batch.delete(doc.ref));

      batch.delete(doc(db, 'boarding_houses', selectedHouseId));

      await batch.commit();

      setHouses(houses.filter(h => h.id !== selectedHouseId));
      setSelectedHouseId('');
      setRooms([]);
      toast.success('Đã xóa hoàn toàn nhà trọ!');
    } catch (err) {
      toast.error('Lỗi khi xóa nhà trọ');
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
      toast.success('Đã cập nhật thông tin phòng');
      fetchRooms(selectedHouseId);
    } catch (err) {
      toast.error('Lỗi khi lưu phòng');
    } finally {
      setLoadingRoom(false);
    }
  };

  const handleDeleteSingleRoom = async () => {
    if (!window.confirm("CẢNH BÁO: Xóa phòng này sẽ xóa luôn tất cả hóa đơn lịch sử của nó.\nBạn có chắc chắn không?")) return;
    
    try {
      setLoadingRoom(true);
      const batch = writeBatch(db);
      const qBills = query(collection(db, 'bills'), where('roomId', '==', selectedRoomId));
      const billSnapshot = await getDocs(qBills);
      billSnapshot.forEach(doc => batch.delete(doc.ref));
      batch.delete(doc(db, 'rooms', selectedRoomId));
      await batch.commit();
      
      toast.success("Đã xóa phòng thành công");
      setSelectedRoomId('');
      fetchRooms(selectedHouseId);

    } catch (error) {
      console.error(error);
      toast.error("Lỗi khi xóa phòng");
    } finally {
      setLoadingRoom(false);
    }
  };

  const handleAddRoom = async () => {
    if (!newRoomForm.soPhong || !newRoomForm.giaPhong) {
      toast.warning("Vui lòng nhập số phòng và giá phòng");
      return;
    }
    
    const isDuplicate = rooms.some(r => r.soPhong.toString() === newRoomForm.soPhong.toString());
    if (isDuplicate) {
      toast.error(`Phòng số ${newRoomForm.soPhong} đã tồn tại!`);
      return;
    }

    try {
      setLoadingRoom(true);
      await addDoc(collection(db, 'rooms'), {
        houseId: selectedHouseId,
        soPhong: newRoomForm.soPhong,
        giaPhong: parseInt(unformatCurrency(newRoomForm.giaPhong)) || 0,
        chiSoDienCu: parseFloat(newRoomForm.chiSoDien) || 0,
        chiSoNuocCu: parseFloat(newRoomForm.chiSoNuoc) || 0,
        khongInternet: false,
        createdAt: new Date()
      });
      
      toast.success("Thêm phòng mới thành công!");
      setIsAddingRoom(false);
      setNewRoomForm({ soPhong: '', giaPhong: '', chiSoDien: '', chiSoNuoc: '' });
      fetchRooms(selectedHouseId);
    } catch (error) {
      console.error(error);
      toast.error("Lỗi khi thêm phòng");
    } finally {
      setLoadingRoom(false);
    }
  };

  const getSortKey = (soPhong) => {
    if (soPhong === '12A') return 12.5;
    const parsed = parseInt(soPhong.toString().replace(/\D/g, '')) || 0;
    return parsed;
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h2 className="page-title mb-0 border-b-0">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-indigo-600">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75" />
          </svg>
          Quản lý & Cấu hình
        </h2>
        
        {/* Đã xóa nút "Đồng bộ dữ liệu cũ" ở đây */}
      </div>

      <div className="section-card mb-6">
        <label className="form-label text-lg">Chọn nhà trọ cần quản lý</label>
        <select
          className="form-input text-lg py-3"
          onChange={e => setSelectedHouseId(e.target.value)}
          value={selectedHouseId}
        >
          <option value="">-- Chọn nhà trọ --</option>
          {houses.map(h => <option key={h.id} value={h.id}>{h.tenNhaTro}</option>)}
        </select>
        {houses.length === 0 && (
          <p className="text-sm text-gray-500 mt-2">
            Bạn chưa có nhà trọ nào. Hãy vào menu <b>Tạo mới</b> để thêm.
          </p>
        )}
      </div>

      {selectedHouseId && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="section-card h-fit">
            <div className="flex items-center gap-2 mb-4 border-b border-gray-100 pb-2">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 text-indigo-600">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 3.75h.008v.008h-.008v-.008Zm0 3h.008v.008h-.008v-.008Zm0 3h.008v.008h-.008v-.008Z" />
              </svg>
              <h5 className="text-lg font-bold text-gray-800">Thông tin chung</h5>
            </div>

            <div className="space-y-4">
              <div className="form-group">
                <label className="form-label">Tên nhà trọ</label>
                <input className="form-input" value={houseForm.tenNhaTro} onChange={e => setHouseForm({ ...houseForm, tenNhaTro: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="form-group">
                  <label className="form-label">Tiền rác</label>
                  <input className="form-input" value={formatCurrency(houseForm.phiRac)} onChange={e => setHouseForm({ ...houseForm, phiRac: unformatCurrency(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Internet</label>
                  <input className="form-input" value={formatCurrency(houseForm.phiInternet)} onChange={e => setHouseForm({ ...houseForm, phiInternet: unformatCurrency(e.target.value) })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="form-group">
                  <label className="form-label">Giá điện</label>
                  <input className="form-input" value={formatCurrency(houseForm.giaDien)} onChange={e => setHouseForm({ ...houseForm, giaDien: unformatCurrency(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Giá nước</label>
                  <input className="form-input" value={formatCurrency(houseForm.giaNuoc)} onChange={e => setHouseForm({ ...houseForm, giaNuoc: unformatCurrency(e.target.value) })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Ngày chốt số</label>
                <input className="form-input" type="number" value={houseForm.ngayTinhTien} onChange={e => setHouseForm({ ...houseForm, ngayTinhTien: e.target.value })} />
              </div>

              <div className="flex flex-col gap-3 mt-6 pt-4 border-t border-gray-100">
                <button
                  className="btn btn-primary w-full"
                  onClick={handleUpdateHouse}
                  disabled={loadingHouse}
                >
                  {loadingHouse ? "Đang lưu..." : "Lưu Cập Nhật"}
                </button>
                <button
                  className="btn btn-danger w-full opacity-80 hover:opacity-100"
                  onClick={handleDeleteHouse}
                  disabled={loadingHouse}
                >
                  Xoá Toàn Bộ Nhà Trọ
                </button>
              </div>
            </div>
          </div>

          <div className="section-card h-fit">
            <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-2">
              <div className="flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 text-emerald-600">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 21v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21m0 0h4.5V3.545M12.75 21h7.5V10.75M2.25 21h1.5m18 0h-18M2.25 9l4.5-1.636M18.75 3l-1.5.545m0 6.205 3 1m1.5.5-1.5-.5M6.75 7.364V3h-3v18m3-13.636 10.5-3.819" />
                </svg>
                <h5 className="text-lg font-bold text-gray-800">Danh sách phòng</h5>
              </div>
              
              {!isAddingRoom && !selectedRoomId && (
                <button 
                  onClick={() => setIsAddingRoom(true)}
                  className="text-sm bg-emerald-50 text-emerald-600 px-3 py-1.5 rounded-lg hover:bg-emerald-100 font-medium transition"
                >
                  + Thêm phòng
                </button>
              )}
            </div>

            <select
              className="form-input mb-4 bg-gray-50"
              onChange={e => handleSelectRoom(e.target.value)}
              value={selectedRoomId}
              disabled={isAddingRoom}
            >
              <option value="">-- Chọn phòng để sửa --</option>
              {[...rooms]
                .sort((a, b) => getSortKey(a.soPhong) - getSortKey(b.soPhong))
                .map(r => (
                  <option key={r.id} value={r.id}>
                    Phòng {r.soPhong}
                  </option>
                ))}
            </select>

            {/* FORM THÊM PHÒNG MỚI */}
            {isAddingRoom && (
              <div className="animate-fade-in bg-emerald-50 p-4 rounded-xl border border-emerald-100">
                <div className="flex justify-between items-center mb-3">
                  <h6 className="font-bold text-emerald-800">Thêm phòng mới</h6>
                  <button onClick={() => setIsAddingRoom(false)} className="text-gray-400 hover:text-gray-600">✕</button>
                </div>
                <div className="space-y-3">
                  <div className="form-group">
                    <label className="form-label text-xs">Số phòng</label>
                    <input 
                      className="form-input" 
                      placeholder="VD: 15" 
                      value={newRoomForm.soPhong}
                      onChange={e => setNewRoomForm({...newRoomForm, soPhong: e.target.value})}
                    />
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label text-xs">Giá phòng (VNĐ)</label>
                    <input 
                      className="form-input" 
                      placeholder="Nhập giá tiền..." 
                      value={formatCurrency(newRoomForm.giaPhong)}
                      onChange={e => setNewRoomForm({...newRoomForm, giaPhong: unformatCurrency(e.target.value)})}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="form-group">
                      <label className="form-label text-xs">Điện đầu vào (kWh)</label>
                      <input 
                        type="number" 
                        className="form-input" 
                        placeholder="0" 
                        value={newRoomForm.chiSoDien}
                        onChange={e => setNewRoomForm({...newRoomForm, chiSoDien: e.target.value})}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label text-xs">Nước đầu vào (m³)</label>
                      <input 
                        type="number" 
                        className="form-input" 
                        placeholder="0" 
                        value={newRoomForm.chiSoNuoc}
                        onChange={e => setNewRoomForm({...newRoomForm, chiSoNuoc: e.target.value})}
                      />
                    </div>
                  </div>

                  <button 
                    className="btn btn-success w-full mt-2"
                    onClick={handleAddRoom}
                    disabled={loadingRoom}
                  >
                    Xác nhận thêm
                  </button>
                </div>
              </div>
            )}

            {selectedRoomId && (
              <div className="space-y-4 animate-fade-in">
                <div className="form-group">
                  <label className="form-label">Giá phòng (VND)</label>
                  <input
                    className="form-input font-bold text-gray-800"
                    value={formatCurrency(roomForm.giaPhong)}
                    onChange={e => setRoomForm({ ...roomForm, giaPhong: unformatCurrency(e.target.value) })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="form-group">
                    <label className="form-label">Chỉ số Điện</label>
                    <input type="number" className="form-input" value={roomForm.chiSoDienCu} onChange={e => setRoomForm({ ...roomForm, chiSoDienCu: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Chỉ số Nước</label>
                    <input type="number" className="form-input" value={roomForm.chiSoNuocCu} onChange={e => setRoomForm({ ...roomForm, chiSoNuocCu: e.target.value })} />
                  </div>
                </div>

                <div className="form-checkbox-wrapper p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <input
                    type="checkbox"
                    className="w-5 h-5 text-emerald-600 rounded focus:ring-emerald-500 border-gray-300"
                    id="noInternet"
                    checked={roomForm.khongInternet}
                    onChange={() => setRoomForm({ ...roomForm, khongInternet: !roomForm.khongInternet })}
                  />
                  <label className="ml-2 text-sm text-gray-700 cursor-pointer font-medium" htmlFor="noInternet">
                    Không sử dụng Internet
                  </label>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    className="btn btn-success flex-1"
                    onClick={handleUpdateRoom}
                    disabled={loadingRoom}
                  >
                    Cập Nhật
                  </button>
                  <button
                    className="btn bg-gray-100 text-gray-600 hover:bg-red-50 hover:text-red-600 px-3"
                    onClick={handleDeleteSingleRoom}
                    disabled={loadingRoom}
                    title="Xóa phòng này"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                    </svg>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default ManageBoardingHouse;