import React from 'react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import CurrencyInput from '../ui/CurrencyInput';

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

            <select
                className="form-input mb-6 bg-gray-50 cursor-pointer"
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
