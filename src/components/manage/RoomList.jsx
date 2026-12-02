import React from 'react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import CurrencyInput from '../ui/CurrencyInput';
import { getZaloLink } from '../../utils/vietqr';

const STATUS_LABEL = { occupied: 'Đang ở', vacant: 'Trống', maintenance: 'Đang sửa' };
const getRoomStatus = (r) => r.trangThai || (r.tenKhach ? 'occupied' : 'vacant');

function RoomList({
    rooms,
    selectedRoomId,
    handleSelectRoom,
    isAddingRoom,
    setIsAddingRoom,
    newRoomForm,
    setNewRoomForm,
    handleAddRoom,
    loadingRoom
}) {
    const getSortKey = (soPhong) => {
        const parsed = parseInt(String(soPhong).replace(/\D/g, '')) || 0;
        return parsed;
    };

    const occupiedCount = rooms.filter(r => getRoomStatus(r) === 'occupied').length;
    const vacantCount = rooms.filter(r => getRoomStatus(r) === 'vacant').length;
    const sortedRooms = [...rooms].sort((a, b) => getSortKey(a.soPhong) - getSortKey(b.soPhong));

    return (
        <>
            <div className="flex items-center justify-between mb-6 border-b border-gray-100 pb-3">
                <div className="flex items-center gap-2">
                    <div className="bg-emerald-50 p-2 rounded-lg">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 text-emerald-600">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 21v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21m0 0h4.5V3.545M12.75 21h7.5V10.75M2.25 21h1.5m18 0h-18M2.25 9l4.5-1.636M18.75 3l-1.5.545m0 6.205 3 1m1.5.5-1.5-.5M6.75 7.364V3h-3v18m3-13.636 10.5-3.819" />
                        </svg>
                    </div>
                    <h5 className="text-lg font-bold text-gray-800">Danh sách phòng</h5>
                </div>

                {!isAddingRoom && !selectedRoomId && (
                    <Button
                        onClick={() => setIsAddingRoom(true)}
                        variant="success"
                        className="text-sm py-2 px-4"
                    >
                        + Thêm phòng
                    </Button>
                )}
            </div>

            {rooms.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-3 text-xs font-semibold">
                    <span className="px-2.5 py-1 rounded-full bg-gray-100 text-gray-700">Tất cả: {rooms.length}</span>
                    <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">Đang ở: {occupiedCount}</span>
                    <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700">Trống: {vacantCount}</span>
                </div>
            )}

            <select
                className="form-input mb-4 bg-gray-50 cursor-pointer"
                onChange={e => handleSelectRoom(e.target.value)}
                value={selectedRoomId}
                disabled={isAddingRoom}
                aria-label="Chọn phòng để sửa"
            >
                <option value="">-- Chọn phòng để sửa --</option>
                {sortedRooms.map(r => (
                    <option key={r.id} value={r.id}>
                        Phòng {r.soPhong} — {STATUS_LABEL[getRoomStatus(r)]}{r.tenKhach ? ` — ${r.tenKhach}` : ''}
                    </option>
                ))}
            </select>

            {/* Danh sách gửi Zalo nhanh cho các phòng có SĐT */}
            {!isAddingRoom && !selectedRoomId && sortedRooms.some(r => getZaloLink(r.soDienThoai)) && (
                <div className="mb-6 border border-sky-100 bg-sky-50/50 rounded-lg p-3">
                    <p className="text-xs font-bold text-sky-800 uppercase mb-2">Gửi Zalo nhanh</p>
                    <div className="flex flex-wrap gap-2">
                        {sortedRooms.filter(r => getZaloLink(r.soDienThoai)).map(r => (
                            <a
                                key={r.id}
                                href={getZaloLink(r.soDienThoai)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-white border border-sky-200 text-sky-700 text-xs font-semibold hover:bg-sky-100 transition"
                                title={`${r.tenKhach || 'Khách'} — ${r.soDienThoai}`}
                            >
                                P.{r.soPhong}{r.tenKhach ? ` · ${r.tenKhach}` : ''}
                            </a>
                        ))}
                    </div>
                </div>
            )}

            {/* FORM THÊM PHÒNG */}
            {isAddingRoom && (
                <div className="animate-fade-in bg-emerald-50 p-5 rounded-xl border border-emerald-200 shadow-sm mb-6">
                    <div className="flex justify-between items-center mb-4">
                        <h6 className="font-bold text-emerald-800">Thêm phòng mới</h6>
                        <button onClick={() => setIsAddingRoom(false)} className="text-gray-400 hover:text-gray-600 font-bold px-2">✕</button>
                    </div>
                    <div className="space-y-4">
                        <Input
                            label="Số phòng"
                            className="border-emerald-200 focus:ring-emerald-500"
                            placeholder="VD: 101"
                            value={newRoomForm.soPhong}
                            onChange={e => setNewRoomForm({ ...newRoomForm, soPhong: e.target.value })}
                        />

                        <CurrencyInput
                            label="Giá phòng (VNĐ)"
                            className="border-emerald-200 focus:ring-emerald-500"
                            placeholder="Nhập giá tiền..."
                            value={newRoomForm.giaPhong}
                            onChange={e => setNewRoomForm({ ...newRoomForm, giaPhong: e.target.value })}
                        />

                        <div className="grid grid-cols-2 gap-3">
                            <Input
                                label="Điện (kWh)"
                                type="number"
                                className="border-emerald-200"
                                placeholder="0"
                                value={newRoomForm.chiSoDien}
                                onChange={e => setNewRoomForm({ ...newRoomForm, chiSoDien: e.target.value })}
                            />
                            <Input
                                label="Nước (m³)"
                                type="number"
                                className="border-emerald-200"
                                placeholder="0"
                                value={newRoomForm.chiSoNuoc}
                                onChange={e => setNewRoomForm({ ...newRoomForm, chiSoNuoc: e.target.value })}
                            />
                        </div>

                        <Button
                            variant="success"
                            fullWidth
                            onClick={handleAddRoom}
                            disabled={loadingRoom}
                        >
                            Xác nhận thêm
                        </Button>
                    </div>
                </div>
            )}
        </>
    );
}

export default RoomList;
