import React, { useEffect, useState } from 'react';
import { db } from '../firebaseConfig';
import {
  collection,
  getDocs,
  doc,
  updateDoc,
  query,
  where,
  addDoc
} from 'firebase/firestore';
import { createChunkedBatch } from '../utils/chunkedBatch';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';
import { unformatCurrency } from '../utils/formatters';
import ConfirmModal from '../components/ui/ConfirmModal';
import { useConfirm } from '../hooks/useConfirm';
import { useHouses } from '../hooks/useHouses';

// Subcomponents
import HouseSettingsForm from '../components/manage/HouseSettingsForm';
import RoomList from '../components/manage/RoomList';
import RoomForm from '../components/manage/RoomForm';

function ManageBoardingHouse() {
  const { currentUser } = useAuth();
  const { houses, setHouses, refetchHouses } = useHouses();
  const [selectedHouseId, setSelectedHouseId] = useState('');
  const [houseForm, setHouseForm] = useState({ tenNhaTro: '', phiRac: '', phiInternet: '', giaDien: '', giaNuoc: '', ngayTinhTien: '' });

  const [rooms, setRooms] = useState([]);
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [roomForm, setRoomForm] = useState({ giaPhong: '', chiSoDienCu: '', chiSoNuocCu: '', khongInternet: false, soPhong: '', tenKhach: '', soDienThoai: '', ngayVaoO: '', trangThai: 'vacant', tienCoc: '', soNguoi: '' });

  // State thêm phòng
  const [isAddingRoom, setIsAddingRoom] = useState(false);
  const [newRoomForm, setNewRoomForm] = useState({ soPhong: '', giaPhong: '', chiSoDien: '', chiSoNuoc: '' });

  const [loadingHouse, setLoadingHouse] = useState(false);
  const [loadingRoom, setLoadingRoom] = useState(false);
  const { confirmState, showConfirm, hideConfirm } = useConfirm();

  // --- LẤY DATA PHÒNG ---
  const fetchRooms = async (houseId) => {
    if (!houseId) return;
    const q = query(collection(db, 'rooms'), where('houseId', '==', houseId));
    const snapshot = await getDocs(q);
    const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    setRooms(data);
  };

  useEffect(() => {
    if (!selectedHouseId) return;
    const house = houses.find(h => h.id === selectedHouseId);
    if (house) {
      setHouseForm({
        tenNhaTro: house.tenNhaTro || '',
        phiRac: house.phiRac ?? '',
        phiInternet: house.phiInternet ?? '',
        giaDien: house.giaDien ?? '',
        giaNuoc: house.giaNuoc ?? '',
        ngayTinhTien: house.ngayTinhTien ?? ''
      });
    }
    fetchRooms(selectedHouseId);
    setSelectedRoomId('');
    setIsAddingRoom(false);
  }, [selectedHouseId, houses]);

  const handleSelectRoom = (roomId) => {
    setSelectedRoomId(roomId);
    setIsAddingRoom(false);
    const room = rooms.find(r => r.id === roomId);
    if (room) {
      setRoomForm({
        soPhong: room.soPhong ?? '',
        giaPhong: room.giaPhong ?? '',
        chiSoDienCu: room.chiSoDienCu ?? '',
        chiSoNuocCu: room.chiSoNuocCu ?? '',
        khongInternet: room.khongInternet || false,
        tenKhach: room.tenKhach || '',
        soDienThoai: room.soDienThoai || '',
        ngayVaoO: room.ngayVaoO || '',
        trangThai: room.trangThai || (room.tenKhach ? 'occupied' : 'vacant'),
        tienCoc: room.tienCoc ?? '',
        soNguoi: room.soNguoi ?? ''
      });
    }
  };

  // --- ACTIONS NHÀ ---
  const handleUpdateHouse = async () => {
    showConfirm({
      title: "Cập nhật nhà trọ",
      message: "Cập nhật thông tin nhà trọ?",
      confirmText: "Cập nhật",
      variant: "primary",
      onConfirm: async () => {
        hideConfirm();
        try {
          setLoadingHouse(true);
          await updateDoc(doc(db, 'boarding_houses', selectedHouseId), {
            tenNhaTro: houseForm.tenNhaTro.trim(),
            phiRac: Number(unformatCurrency(houseForm.phiRac)) || 0,
            phiInternet: Number(unformatCurrency(houseForm.phiInternet)) || 0,
            giaDien: Number(unformatCurrency(houseForm.giaDien)) || 0,
            giaNuoc: Number(unformatCurrency(houseForm.giaNuoc)) || 0,
            ngayTinhTien: parseInt(houseForm.ngayTinhTien, 10) || 1
          });
          toast.success('Đã lưu cấu hình!');
          refetchHouses();
        } catch (error) {
          toast.error('Lỗi khi lưu.');
          console.error(error);
        } finally {
          setLoadingHouse(false);
        }
      }
    });
  };

  const handleDeleteHouse = async () => {
    showConfirm({
      title: "Xóa nhà trọ",
      message: "CẢNH BÁO: Xóa nhà trọ sẽ xóa vĩnh viễn tất cả phòng và hóa đơn!\nBạn chắc chắn chứ?",
      confirmText: "Xóa vĩnh viễn",
      variant: "danger",
      onConfirm: async () => {
        hideConfirm();
        try {
          setLoadingHouse(true);
          const batch = createChunkedBatch();

          const qRooms = query(collection(db, 'rooms'), where('houseId', '==', selectedHouseId));
          const roomSnapshot = await getDocs(qRooms);
          roomSnapshot.forEach(d => batch.delete(d.ref));

          const qBills = query(collection(db, 'bills'), where('houseId', '==', selectedHouseId));
          const billSnapshot = await getDocs(qBills);
          billSnapshot.forEach(d => batch.delete(d.ref));

          batch.delete(doc(db, 'boarding_houses', selectedHouseId));

          await batch.commit();
          setHouses(houses.filter(h => h.id !== selectedHouseId));
          setSelectedHouseId('');
          setRooms([]);
          toast.success('Đã xóa nhà trọ thành công!');
        } catch (err) {
          toast.error('Lỗi khi xóa.');
          console.error(err);
        } finally {
          setLoadingHouse(false);
        }
      }
    });
  };

  // --- ACTIONS PHÒNG ---
  const handleUpdateRoom = async () => {
    showConfirm({
      title: "Cập nhật phòng",
      message: "Cập nhật thông tin phòng này?",
      confirmText: "Cập nhật",
      variant: "primary",
      onConfirm: async () => {
        hideConfirm();
        try {
          setLoadingRoom(true);
          await updateDoc(doc(db, 'rooms', selectedRoomId), {
            ...roomForm,
            giaPhong: Number(unformatCurrency(roomForm.giaPhong)) || 0,
            chiSoDienCu: parseFloat(roomForm.chiSoDienCu) || 0,
            chiSoNuocCu: parseFloat(roomForm.chiSoNuocCu) || 0,
            tienCoc: Number(unformatCurrency(roomForm.tienCoc)) || 0,
            soNguoi: parseInt(roomForm.soNguoi, 10) || 0,
            trangThai: ['occupied', 'vacant', 'maintenance'].includes(roomForm.trangThai) ? roomForm.trangThai : 'vacant',
            tenKhach: (roomForm.tenKhach || '').trim(),
            soDienThoai: (roomForm.soDienThoai || '').trim()
          });
          toast.success('Đã cập nhật phòng!');
          fetchRooms(selectedHouseId);
        } catch (error) {
          toast.error('Lỗi khi lưu phòng.');
          console.error(error);
        } finally {
          setLoadingRoom(false);
        }
      }
    });
  };

  const handleDeleteSingleRoom = async () => {
    showConfirm({
      title: "Xóa phòng",
      message: "CẢNH BÁO: Xóa phòng sẽ xóa luôn lịch sử hóa đơn của nó.\nTiếp tục?",
      confirmText: "Xóa phòng",
      variant: "danger",
      onConfirm: async () => {
        hideConfirm();
        try {
          setLoadingRoom(true);
          const batch = createChunkedBatch();
          const qBills = query(collection(db, 'bills'), where('roomId', '==', selectedRoomId));
          const billSnapshot = await getDocs(qBills);
          billSnapshot.forEach(d => batch.delete(d.ref));
          batch.delete(doc(db, 'rooms', selectedRoomId));
          await batch.commit();

          toast.success("Đã xóa phòng!");
          setSelectedRoomId('');
          fetchRooms(selectedHouseId);
        } catch (error) {
          console.error(error);
          toast.error("Lỗi khi xóa phòng.");
        } finally {
          setLoadingRoom(false);
        }
      }
    });
  };

  const handleAddRoom = async () => {
    if (!newRoomForm.soPhong || !newRoomForm.giaPhong) {
      toast.warning("Vui lòng nhập số phòng và giá phòng");
      return;
    }

    const isDuplicate = rooms.some(r => String(r.soPhong) === String(newRoomForm.soPhong));
    if (isDuplicate) {
      toast.error(`Phòng ${newRoomForm.soPhong} đã tồn tại!`);
      return;
    }

    try {
      setLoadingRoom(true);
      await addDoc(collection(db, 'rooms'), {
        houseId: selectedHouseId,
        ownerId: currentUser.uid,
        soPhong: newRoomForm.soPhong,
        giaPhong: Number(unformatCurrency(newRoomForm.giaPhong)) || 0,
        chiSoDienCu: parseFloat(newRoomForm.chiSoDien) || 0,
        chiSoNuocCu: parseFloat(newRoomForm.chiSoNuoc) || 0,
        khongInternet: false,
        tenKhach: '',
        soDienThoai: '',
        ngayVaoO: '',
        trangThai: 'vacant',
        tienCoc: 0,
        soNguoi: 0,
        createdAt: new Date()
      });

      toast.success("Thêm phòng thành công!");
      setIsAddingRoom(false);
      setNewRoomForm({ soPhong: '', giaPhong: '', chiSoDien: '', chiSoNuoc: '' });
      fetchRooms(selectedHouseId);
    } catch (error) {
      console.error(error);
      toast.error("Lỗi khi thêm phòng.");
    } finally {
      setLoadingRoom(false);
    }
  };

  return (
    <>
      <div className="section-card">
        <div className="flex justify-center items-center mb-6">
          <h2 className="page-title border-none mb-0">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-primary inline-block mr-2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75" />
            </svg>
            Quản lý & Cấu hình
          </h2>
        </div>

        <div className="mb-8">
          <label className="form-label text-base mb-2">Chọn nhà trọ cần quản lý</label>
          <select
            className="form-input text-lg py-3 shadow-sm border-gray-300"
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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <HouseSettingsForm
              houseForm={houseForm}
              setHouseForm={setHouseForm}
              handleUpdateHouse={handleUpdateHouse}
              handleDeleteHouse={handleDeleteHouse}
              loadingHouse={loadingHouse}
            />

            <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm h-fit">
              <RoomList
                rooms={rooms}
                selectedRoomId={selectedRoomId}
                handleSelectRoom={handleSelectRoom}
                isAddingRoom={isAddingRoom}
                setIsAddingRoom={setIsAddingRoom}
                newRoomForm={newRoomForm}
                setNewRoomForm={setNewRoomForm}
                handleAddRoom={handleAddRoom}
                loadingRoom={loadingRoom}
              />

              {selectedRoomId && (
                <RoomForm
                  roomForm={roomForm}
                  setRoomForm={setRoomForm}
                  handleUpdateRoom={handleUpdateRoom}
                  handleDeleteSingleRoom={handleDeleteSingleRoom}
                  loadingRoom={loadingRoom}
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* Confirm Modal */}
      <ConfirmModal {...confirmState} onCancel={hideConfirm} />
    </>
  );
}

export default ManageBoardingHouse;