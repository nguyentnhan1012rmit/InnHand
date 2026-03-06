import React from 'react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import CurrencyInput from '../ui/CurrencyInput';

function HouseSettingsForm({ houseForm, setHouseForm, handleUpdateHouse, handleDeleteHouse, loadingHouse }) {
    return (
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm h-fit">
            <div className="flex items-center gap-2 mb-6 border-b border-gray-100 pb-3">
                <div className="bg-primary/10 p-2 rounded-lg">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 text-primary">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 3.75h.008v.008h-.008v-.008Zm0 3h.008v.008h-.008v-.008Zm0 3h.008v.008h-.008v-.008Z" />
                    </svg>
                </div>
                <h5 className="text-lg font-bold text-gray-800">Cấu hình chung</h5>
            </div>

            <div className="space-y-5">
                <Input label="Tên nhà trọ" value={houseForm.tenNhaTro} onChange={e => setHouseForm({ ...houseForm, tenNhaTro: e.target.value })} />

                <div className="grid grid-cols-2 gap-5">
                    <CurrencyInput label="Tiền rác (đ/phòng)" value={houseForm.phiRac} onChange={e => setHouseForm({ ...houseForm, phiRac: e.target.value })} />
                    <CurrencyInput label="Internet (đ/phòng)" value={houseForm.phiInternet} onChange={e => setHouseForm({ ...houseForm, phiInternet: e.target.value })} />
                </div>

                <div className="grid grid-cols-2 gap-5">
                    <CurrencyInput label="Giá điện (đ/kWh)" value={houseForm.giaDien} onChange={e => setHouseForm({ ...houseForm, giaDien: e.target.value })} />
                    <CurrencyInput label="Giá nước (đ/m³)" value={houseForm.giaNuoc} onChange={e => setHouseForm({ ...houseForm, giaNuoc: e.target.value })} />
                </div>

                <Input label="Ngày chốt số hàng tháng" type="number" placeholder="VD: 15" value={houseForm.ngayTinhTien} onChange={e => setHouseForm({ ...houseForm, ngayTinhTien: e.target.value })} />

                <div className="flex flex-col gap-3 mt-6 pt-6 border-t border-gray-100">
                    <Button fullWidth onClick={handleUpdateHouse} disabled={loadingHouse}>
                        {loadingHouse ? "Đang lưu..." : "Lưu Cấu Hình"}
                    </Button>
                    <button
                        className="text-sm text-red-500 hover:text-red-700 font-medium text-center mt-2 hover:underline"
                        onClick={handleDeleteHouse}
                        disabled={loadingHouse}
                    >
                        Xoá vĩnh viễn nhà trọ này
                    </button>
                </div>
            </div>
        </div>
    );
}

export default HouseSettingsForm;
