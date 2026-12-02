import React from "react";
import Button from "../ui/Button";
import Input from "../ui/Input";
import CurrencyInput from "../ui/CurrencyInput";

function HouseSettingsForm({
  houseForm,
  setHouseForm,
  handleUpdateHouse,
  handleDeleteHouse,
  loadingHouse,
  onClose,
}) {
  return (
    <div className="space-y-4">
      <Input
        label="Tên nhà trọ"
        value={houseForm.tenNhaTro}
        onChange={(e) => setHouseForm({ ...houseForm, tenNhaTro: e.target.value })}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <CurrencyInput
          label="Đơn giá điện (đ/kWh)"
          value={houseForm.giaDien}
          onChange={(e) => setHouseForm({ ...houseForm, giaDien: e.target.value })}
          className="!mb-0"
        />
        <CurrencyInput
          label="Đơn giá nước (đ/m³)"
          value={houseForm.giaNuoc}
          onChange={(e) => setHouseForm({ ...houseForm, giaNuoc: e.target.value })}
          className="!mb-0"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <CurrencyInput
          label="Tiền rác (đ/phòng/tháng)"
          value={houseForm.phiRac}
          onChange={(e) => setHouseForm({ ...houseForm, phiRac: e.target.value })}
          className="!mb-0"
        />
        <CurrencyInput
          label="Internet (đ/phòng/tháng)"
          value={houseForm.phiInternet}
          onChange={(e) => setHouseForm({ ...houseForm, phiInternet: e.target.value })}
          className="!mb-0"
        />
      </div>

      <Input
        label="Ngày chốt sổ hàng tháng"
        type="number"
        min="1"
        max="31"
        placeholder="VD: 15"
        value={houseForm.ngayTinhTien}
        onChange={(e) => setHouseForm({ ...houseForm, ngayTinhTien: e.target.value })}
      />

      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-5 border-t border-slate-200">
        <button
          type="button"
          className="min-h-[44px] px-3 py-2 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded-xl font-semibold transition-colors cursor-pointer"
          onClick={handleDeleteHouse}
          disabled={loadingHouse}
        >
          Xóa vĩnh viễn nhà trọ
        </button>

        <div className="flex items-center gap-2.5">
          {onClose && (
            <Button variant="secondary" onClick={onClose} className="flex-1 sm:flex-initial">
              Đóng
            </Button>
          )}
          <Button onClick={handleUpdateHouse} disabled={loadingHouse} className="flex-1 sm:flex-initial">
            {loadingHouse ? "Đang lưu..." : "Lưu cấu hình"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default HouseSettingsForm;
