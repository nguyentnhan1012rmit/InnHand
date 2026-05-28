import React from "react";
import { formatCurrency } from "../../utils/formatters";
import Input from "../ui/Input";
import Button from "../ui/Button";

/**
 * Manual billing form: room selection, meter readings, adjustment, and calculate button.
 * Extracted from BillingCalculator for maintainability.
 */
function ManualBillingForm({
  rooms,
  selectedRoom,
  setSelectedRoom,
  resetManualForm,
  chiSoDienCuMoi,
  setChiSoDienCuMoi,
  chiSoNuocCuMoi,
  setChiSoNuocCuMoi,
  chiSoDienMoi,
  setChiSoDienMoi,
  chiSoNuocMoi,
  setChiSoNuocMoi,
  hasAdjustment,
  setHasAdjustment,
  adjustmentNote,
  setAdjustmentNote,
  adjustmentAmountFormatted,
  handleFormattedInputChange,
  adjustmentAmount,
  onFormatBlur,
  onCalculate,
}) {
  return (
    <div className="animate-fade-in">
      <div className="form-group mb-6">
        <label className="form-label">Chọn phòng cần tính</label>
        <select
          className="form-input max-w-md"
          value={selectedRoom?.id || ""}
          onChange={(e) => {
            const room = rooms.find((r) => r.id === e.target.value);
            resetManualForm();
            setSelectedRoom(room);
            setChiSoDienCuMoi(room?.chiSoDienCu ?? "");
            setChiSoNuocCuMoi(room?.chiSoNuocCu ?? "");
          }}
        >
          <option value="">-- Chọn phòng --</option>
          {rooms.map((room) => (
            <option key={room.id} value={room.id}>
              Phòng {room.soPhong} (Cũ: {room.chiSoDienCu} - {room.chiSoNuocCu})
            </option>
          ))}
        </select>
      </div>

      {selectedRoom && (
        <div className="bg-white rounded-lg">
          <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 mb-6 grid grid-cols-1 md:grid-cols-3 gap-4 text-center items-center">
            <div>
              <span className="block text-xs text-primary font-bold uppercase mb-1">Giá thuê</span>
              <span className="font-bold text-gray-800">{formatCurrency(selectedRoom.giaPhong)}</span>
            </div>
            <div className="text-left w-full flex flex-col items-center">
              <Input label="Điện cũ (Sửa)" type="number" value={chiSoDienCuMoi} onChange={(e) => setChiSoDienCuMoi(e.target.value)} placeholder="Nhập số..." className="w-full max-w-[150px]" />
            </div>
            <div className="text-left w-full flex flex-col items-center">
              <Input label="Nước cũ (Sửa)" type="number" value={chiSoNuocCuMoi} onChange={(e) => setChiSoNuocCuMoi(e.target.value)} placeholder="Nhập số..." className="w-full max-w-[150px]" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
            <Input label="Điện mới" type="number" value={chiSoDienMoi} onChange={(e) => setChiSoDienMoi(e.target.value)} placeholder="Nhập số mới..." className="max-w-xs" />
            <Input label="Nước mới" type="number" value={chiSoNuocMoi} onChange={(e) => setChiSoNuocMoi(e.target.value)} placeholder="Nhập số mới..." className="max-w-xs" />
          </div>

          <div className="mb-6 p-4 border rounded-lg bg-gray-50">
            <div className="flex items-center mb-3">
              <input type="checkbox" id="manualAdj" checked={hasAdjustment} onChange={() => setHasAdjustment(!hasAdjustment)} className="w-4 h-4 text-primary rounded cursor-pointer" />
              <label htmlFor="manualAdj" className="ml-2 text-sm font-medium text-gray-700 cursor-pointer">Điều chỉnh (Thêm / Bớt tiền)</label>
            </div>
            {hasAdjustment && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in">
                <Input placeholder="Lý do" value={adjustmentNote} onChange={(e) => setAdjustmentNote(e.target.value)} />
                <Input placeholder="Số tiền" value={adjustmentAmountFormatted} onChange={(e) => handleFormattedInputChange(e.target.value)} onBlur={onFormatBlur} />
              </div>
            )}
          </div>

          <div className="flex justify-center mt-6">
            <Button onClick={onCalculate} className="w-full max-w-sm">Tính tiền ngay</Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManualBillingForm;
