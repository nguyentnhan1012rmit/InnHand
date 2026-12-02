import React from "react";
import Button from "../ui/Button";
import Input from "../ui/Input";
import CurrencyInput from "../ui/CurrencyInput";

const ROOM_STATUS_OPTIONS = [
  { value: "occupied", label: "Đang ở", cls: "bg-emerald-600 text-white border-emerald-600" },
  { value: "vacant", label: "Phòng trống", cls: "bg-amber-500 text-white border-amber-500" },
  { value: "maintenance", label: "Đang sửa", cls: "bg-slate-600 text-white border-slate-600" },
];

function RoomForm({
  roomForm,
  setRoomForm,
  handleUpdateRoom,
  handleDeleteSingleRoom,
  loadingRoom,
  onClose,
}) {
  return (
    <div className="space-y-5">
      {/* Trạng thái phòng */}
      <div>
        <span className="block text-sm font-semibold text-slate-700 mb-2">Trạng thái phòng</span>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Trạng thái phòng">
          {ROOM_STATUS_OPTIONS.map((opt) => {
            const active = (roomForm.trangThai || "vacant") === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setRoomForm({ ...roomForm, trangThai: opt.value })}
                className={`min-h-[42px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition cursor-pointer ${
                  active
                    ? opt.cls
                    : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <CurrencyInput
        label="Giá phòng (VNĐ/tháng)"
        inputClassName="font-bold text-base"
        value={roomForm.giaPhong}
        onChange={(e) => setRoomForm({ ...roomForm, giaPhong: e.target.value })}
      />

      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Chỉ số Điện hiện tại (kWh)"
          type="number"
          inputMode="decimal"
          value={roomForm.chiSoDienCu}
          onChange={(e) => setRoomForm({ ...roomForm, chiSoDienCu: e.target.value })}
        />
        <Input
          label="Chỉ số Nước hiện tại (m³)"
          type="number"
          inputMode="decimal"
          value={roomForm.chiSoNuocCu}
          onChange={(e) => setRoomForm({ ...roomForm, chiSoNuocCu: e.target.value })}
        />
      </div>

      <label
        htmlFor="noInternet"
        className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-3 cursor-pointer select-none"
      >
        <input
          type="checkbox"
          className="w-4 h-4 text-primary rounded border-slate-300 cursor-pointer"
          id="noInternet"
          checked={roomForm.khongInternet}
          onChange={() => setRoomForm({ ...roomForm, khongInternet: !roomForm.khongInternet })}
        />
        <span className="text-sm text-slate-700 font-medium">
          Miễn / Không tính phí Internet cho phòng này
        </span>
      </label>

      {/* Thông tin khách thuê */}
      <div className="pt-4 border-t border-slate-200 space-y-3.5">
        <h4 className="text-sm font-bold text-slate-800">Thông tin khách thuê</h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Họ và tên khách thuê"
            type="text"
            value={roomForm.tenKhach || ""}
            onChange={(e) => setRoomForm({ ...roomForm, tenKhach: e.target.value })}
            placeholder="VD: Nguyễn Văn A"
            className="!mb-0"
          />
          <Input
            label="Số điện thoại"
            type="tel"
            value={roomForm.soDienThoai || ""}
            onChange={(e) => setRoomForm({ ...roomForm, soDienThoai: e.target.value })}
            placeholder="VD: 0901234567"
            inputClassName="tabular-nums"
            className="!mb-0"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Số CCCD / CMND"
            type="text"
            value={roomForm.cccd || ""}
            onChange={(e) => setRoomForm({ ...roomForm, cccd: e.target.value })}
            placeholder="Nhập 12 số CCCD..."
            inputClassName="tabular-nums"
            className="!mb-0"
          />
          <Input
            label="Số người ở"
            type="number"
            min="0"
            value={roomForm.soNguoi ?? ""}
            onChange={(e) => setRoomForm({ ...roomForm, soNguoi: e.target.value })}
            placeholder="0"
            className="!mb-0"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <CurrencyInput
            label="Tiền đặt cọc (VNĐ)"
            value={roomForm.tienCoc}
            onChange={(e) => setRoomForm({ ...roomForm, tienCoc: e.target.value })}
            placeholder="0"
            className="!mb-0"
          />
          <Input
            label="Ngày vào ở"
            type="date"
            value={roomForm.ngayVaoO || ""}
            onChange={(e) => setRoomForm({ ...roomForm, ngayVaoO: e.target.value })}
            className="!mb-0"
          />
        </div>

        <div>
          <label htmlFor="room-note" className="block text-sm font-semibold text-slate-700 mb-1.5">
            Ghi chú hợp đồng
          </label>
          <textarea
            id="room-note"
            rows={2}
            value={roomForm.ghiChu || ""}
            onChange={(e) => setRoomForm({ ...roomForm, ghiChu: e.target.value })}
            placeholder="Biển số xe, thời hạn hợp đồng, lưu ý riêng..."
            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm text-slate-900 bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-light/25 focus:border-primary-light"
          />
        </div>
      </div>

      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-5 border-t border-slate-200">
        <button
          type="button"
          className="min-h-[44px] px-3 py-2 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded-xl font-semibold transition-colors cursor-pointer"
          onClick={handleDeleteSingleRoom}
          disabled={loadingRoom}
        >
          Xóa vĩnh viễn phòng này
        </button>

        <div className="flex items-center gap-2.5">
          {onClose && (
            <Button variant="secondary" onClick={onClose} className="flex-1 sm:flex-initial">
              Đóng
            </Button>
          )}
          <Button onClick={handleUpdateRoom} disabled={loadingRoom} className="flex-1 sm:flex-initial">
            {loadingRoom ? "Đang lưu..." : "Lưu thay đổi"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default RoomForm;
