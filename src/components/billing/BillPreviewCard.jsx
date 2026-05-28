import React from "react";
import { formatCurrency } from "../../utils/formatters";
import Button from "../ui/Button";

/**
 * Bill preview card showing calculated totals + save button.
 * Used in manual billing mode after calculation.
 */
function BillPreviewCard({ tongTien, onSave, isProcessing }) {
  if (!tongTien) return null;

  return (
    <div className="border-t-2 border-dashed border-gray-200 pt-6 mt-6 animate-fade-in-up">
      <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm relative overflow-hidden">
        <h4 className="font-bold text-center text-gray-800 text-lg mb-6 pb-2 border-b">
          HÓA ĐƠN TẠM TÍNH
        </h4>
        <div className="space-y-3 text-sm text-gray-600">
          <div className="flex justify-between">
            <span>Tiền phòng</span>
            <b className="text-gray-900">{formatCurrency(tongTien.tienPhong)}</b>
          </div>
          <div className="flex justify-between">
            <span>Điện ({tongTien.chiSoDienMoi - tongTien.chiSoDienCu} số)</span>
            <b className="text-gray-900">{formatCurrency(tongTien.tienDien)}</b>
          </div>
          <div className="flex justify-between">
            <span>Nước ({tongTien.chiSoNuocMoi - tongTien.chiSoNuocCu} khối)</span>
            <b className="text-gray-900">{formatCurrency(tongTien.tienNuoc)}</b>
          </div>
          <div className="flex justify-between">
            <span>Dịch vụ</span>
            <b className="text-gray-900">{formatCurrency(tongTien.tienRac + tongTien.tienInternet)}</b>
          </div>
          {tongTien.adjustmentAmount !== 0 && (
            <div className={`flex justify-between font-bold ${tongTien.adjustmentAmount > 0 ? "text-orange-600" : "text-green-600"}`}>
              <span>{tongTien.adjustmentNote}</span>
              <span>{formatCurrency(tongTien.adjustmentAmount)}</span>
            </div>
          )}
          <div className="flex justify-between text-xl font-bold text-primary-dark border-t pt-3 mt-3">
            <span>TỔNG CỘNG</span>
            <span>{formatCurrency(tongTien.tongTien)} đ</span>
          </div>
        </div>
        <div className="flex justify-center mt-6">
          <Button onClick={onSave} variant="success" className="w-full max-w-sm" disabled={isProcessing}>
            {isProcessing ? "Đang xử lý..." : "Lưu & Cập nhật"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default BillPreviewCard;
