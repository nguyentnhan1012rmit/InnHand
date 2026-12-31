import React from "react";
import Button from "../ui/Button";
import Input from "../ui/Input";
import CurrencyInput from "../ui/CurrencyInput";
import HouseBankQrFields from "./HouseBankQrFields";
import { hasHouseBillingInfo } from "../../utils/vietqr";

function HouseSettingsForm({
  houseForm,
  setHouseForm,
  handleUpdateHouse,
  handleDeleteHouse,
  loadingHouse,
  onClose,
  activeTab = "pricing",
  setActiveTab,
}) {
  const hasBankConfigured = hasHouseBillingInfo(houseForm);

  return (
    <div className="space-y-5">
      {/* Thanh chuyển tab giữa Đơn giá & Ngân hàng VietQR */}
      {setActiveTab && (
        <div
          className="flex bg-slate-100 p-1 rounded-xl gap-1"
          role="tablist"
          aria-label="Phân mục cấu hình nhà trọ"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "pricing"}
            onClick={() => setActiveTab("pricing")}
            className={`flex-1 min-h-[40px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeTab === "pricing"
                ? "bg-white text-primary shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Đơn giá & Dịch vụ
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "bank"}
            onClick={() => setActiveTab("bank")}
            className={`flex-1 min-h-[40px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === "bank"
                ? "bg-white text-primary shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <span>Ngân hàng & Mã VietQR</span>
            <span
              className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                hasBankConfigured
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              {hasBankConfigured ? "Đã cài" : "Chưa cài"}
            </span>
          </button>
        </div>
      )}

      {activeTab === "bank" ? (
        <div className="space-y-3">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 leading-relaxed">
            Tài khoản ngân hàng và mã QR dưới đây chỉ áp dụng riêng cho phiếu thu của{" "}
            <b className="text-slate-900">{houseForm.tenNhaTro || "nhà trọ này"}</b>, không ảnh hưởng đến các nhà trọ khác.
          </div>
          <HouseBankQrFields
            value={houseForm}
            onChange={(patch) => setHouseForm((prev) => ({ ...prev, ...patch }))}
            houseName={houseForm.tenNhaTro}
          />
        </div>
      ) : (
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
        </div>
      )}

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
