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

            {/* Tenant Management Section */}
            <div className="mt-4 pt-4 border-t border-gray-100">
                <h4 className="text-sm font-bold text-gray-600 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
                    </svg>
                    Thông tin khách thuê
                </h4>
                <div className="space-y-3">
                    <Input
                        label="Tên khách thuê"
                        type="text"
                        value={roomForm.tenKhach || ''}
                        onChange={e => setRoomForm({ ...roomForm, tenKhach: e.target.value })}
                        placeholder="Nhập tên khách..."
                    />
                    <Input
                        label="Số điện thoại"
                        type="tel"
                        value={roomForm.soDienThoai || ''}
                        onChange={e => setRoomForm({ ...roomForm, soDienThoai: e.target.value })}
                        placeholder="Nhập SĐT..."
                    />
                    <Input
                        label="Ngày vào ở"
                        type="date"
                        value={roomForm.ngayVaoO || ''}
                        onChange={e => setRoomForm({ ...roomForm, ngayVaoO: e.target.value })}
                    />
                </div>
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
