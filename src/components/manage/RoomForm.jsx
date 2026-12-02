import React from 'react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import CurrencyInput from '../ui/CurrencyInput';
import { getZaloLink } from '../../utils/vietqr';

const ROOM_STATUS_OPTIONS = [
    { value: 'occupied', label: 'Đang ở', cls: 'bg-emerald-600 text-white border-emerald-600' },
    { value: 'vacant', label: 'Phòng trống', cls: 'bg-amber-500 text-white border-amber-500' },
    { value: 'maintenance', label: 'Đang sửa', cls: 'bg-gray-600 text-white border-gray-600' },
];

function RoomForm({ roomForm, setRoomForm, handleUpdateRoom, handleDeleteSingleRoom, loadingRoom }) {
    const zaloLink = getZaloLink(roomForm.soDienThoai);
    return (
        <div className="space-y-5 animate-fade-in">
            {/* ROOM BADGE HIỂN THỊ SỐ PHÒNG ĐANG CHỌN */}
            <div className="text-center mb-4">
                <span className="inline-block bg-white text-primary font-bold px-4 py-2 rounded-lg border border-primary/20 shadow-sm text-lg">
                    Phòng {roomForm.soPhong}
                </span>
            </div>

            {/* Trạng thái phòng */}
            <div>
                <span className="block text-sm font-medium text-gray-700 mb-1">Trạng thái phòng</span>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Trạng thái phòng">
                    {ROOM_STATUS_OPTIONS.map(opt => {
                        const active = (roomForm.trangThai || 'vacant') === opt.value;
                        return (
                            <button
                                key={opt.value}
                                type="button"
                                role="radio"
                                aria-checked={active}
                                onClick={() => setRoomForm({ ...roomForm, trangThai: opt.value })}
                                className={`px-3 py-2 rounded-lg text-sm font-semibold border transition ${active ? opt.cls : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'}`}
                            >
                                {opt.label}
                            </button>
                        );
                    })}
                </div>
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
                    <div className="flex items-end gap-2">
                        <Input
                            label="Số điện thoại"
                            type="tel"
                            value={roomForm.soDienThoai || ''}
                            onChange={e => setRoomForm({ ...roomForm, soDienThoai: e.target.value })}
                            placeholder="Nhập SĐT..."
                            className="flex-1"
                        />
                        {zaloLink && (
                            <a
                                href={zaloLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mb-4 inline-flex items-center justify-center min-h-[42px] px-3 rounded-lg bg-sky-500 hover:bg-sky-600 text-white text-sm font-bold transition"
                                aria-label="Mở Zalo khách thuê"
                            >
                                Zalo
                            </a>
                        )}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <CurrencyInput
                            label="Tiền cọc (VNĐ)"
                            value={roomForm.tienCoc}
                            onChange={e => setRoomForm({ ...roomForm, tienCoc: e.target.value })}
                            placeholder="0"
                        />
                        <Input
                            label="Số người ở"
                            type="number"
                            min="0"
                            value={roomForm.soNguoi ?? ''}
                            onChange={e => setRoomForm({ ...roomForm, soNguoi: e.target.value })}
                            placeholder="0"
                        />
                    </div>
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
