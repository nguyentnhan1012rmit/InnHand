import React from 'react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import CurrencyInput from '../ui/CurrencyInput';

function RoomForm({ roomForm, setRoomForm, handleUpdateRoom, handleDeleteSingleRoom, loadingRoom }) {
    return (
        <div className="space-y-5 animate-fade-in">
            {/* ROOM BADGE HIỂN THỊ SỐ PHÒNG ĐANG CHỌN */}
            <div className="text-center mb-4">
                <span className="inline-block bg-white text-primary font-bold px-4 py-2 rounded-lg border border-primary/20 shadow-sm text-lg">
                    Phòng {roomForm.soPhong}
                </span>
            </div>

            <CurrencyInput
                label="Giá phòng (VND)"
                className="font-bold text-gray-800 text-lg"
                value={roomForm.giaPhong}
                onChange={e => setRoomForm({ ...roomForm, giaPhong: e.target.value })}
            />

            <div className="grid grid-cols-2 gap-5">
                <Input label="Chỉ số Điện" type="number" value={roomForm.chiSoDienCu} onChange={e => setRoomForm({ ...roomForm, chiSoDienCu: e.target.value })} />
                <Input label="Chỉ số Nước" type="number" value={roomForm.chiSoNuocCu} onChange={e => setRoomForm({ ...roomForm, chiSoNuocCu: e.target.value })} />
            </div>

            <div className="form-checkbox-wrapper p-3 bg-gray-50 rounded-lg border border-gray-200 flex items-center">
                <input
                    type="checkbox"
                    className="w-5 h-5 text-emerald-600 rounded focus:ring-emerald-500 border-gray-300 cursor-pointer"
                    id="noInternet"
                    checked={roomForm.khongInternet}
                    onChange={() => setRoomForm({ ...roomForm, khongInternet: !roomForm.khongInternet })}
                />
                <label className="ml-3 text-sm text-gray-700 cursor-pointer font-medium select-none" htmlFor="noInternet">
                    Không tính tiền Internet
                </label>
            </div>

            <div className="flex flex-col gap-3 mt-6 pt-6 border-t border-gray-100">
                <Button fullWidth onClick={handleUpdateRoom} disabled={loadingRoom}>
                    Lưu thay đổi
                </Button>
                <button
                    className="text-sm text-red-500 hover:text-red-700 font-medium text-center mt-2 hover:underline"
                    onClick={handleDeleteSingleRoom}
                    disabled={loadingRoom}
                    title="Xóa phòng này"
                >
                    Xoá vĩnh viễn phòng này
                </button>
            </div>
        </div>
    );
}

export default RoomForm;
