import React, { useState } from "react";
import { formatCurrency } from "../utils/formatters";

// ⚠️ Đảm bảo file qr.png có trong thư mục public
// const QR_CODE_SRC = "/qr.png"; // Fallback cũ

function InvoiceImagePreview({ bill, houseName, billingInfo }) {
  // ... (khai báo biến)

  // Use prop or fallback
  const { qrCodeUrl, bankName, bankAccount, bankHolder } = billingInfo || {};

  const {
    soPhong,
    thang,
    nam,
    tienPhong,
    tienDien,
    tienNuoc,
    tienInternet,
    tienRac,
    adjustmentAmount,
    adjustmentNote,
    tongTien,
    chiSoDienCu,
    chiSoDienMoi,
    chiSoNuocCu,
    chiSoNuocMoi,
  } = bill;

  const giaDien = houseName ? houseName.giaDien : 0;
  const giaNuoc = houseName ? houseName.giaNuoc : 0;
  const tenNha = houseName ? houseName.tenNhaTro : "";

  // State xử lý lỗi ảnh QR
  const [imgError, setImgError] = useState(false);

  return (
    // Container: Giảm padding xuống p-6 cho gọn, width 550px
    <div id="hoa-don-preview" className="bg-white w-[550px] mx-auto p-6 font-sans text-gray-800 border border-gray-100 shadow-sm">

      {/* 1. Header */}
      <div className="text-center mb-4">
        <h1 className="text-2xl font-bold text-blue-800 uppercase tracking-wide">PHIẾU TÍNH TIỀN</h1>
        <p className="text-gray-500 font-medium text-xs mt-1">Tháng {thang} năm {nam}</p>
        <div className="border-b border-dashed border-gray-300 w-2/3 mx-auto mt-3"></div>
      </div>

      {/* 2. Box Thông Tin: 2 dòng thẳng hàng */}
      <div className="bg-gray-50 rounded-lg p-4 mb-6">
        <div className="flex justify-between items-center mb-2">
          <span className="text-gray-500 font-semibold text-sm">Nhà trọ:</span>
          <span className="text-gray-900 font-bold text-base">{tenNha}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-gray-500 font-semibold text-sm">Phòng số:</span>
          <span className="text-2xl font-bold text-blue-700">{soPhong}</span>
        </div>
      </div>

      {/* 3. Bảng chi tiết: Giảm khoảng cách các dòng */}
      <div className="space-y-3 mb-6 text-sm px-1">
        {/* Tiền phòng */}
        <div className="flex justify-between items-end border-b border-gray-100 pb-1">
          <span className="font-medium text-gray-600">Tiền phòng</span>
          <span className="font-bold text-gray-900 text-base">{formatCurrency(tienPhong)} đ</span>
        </div>

        {/* Dịch vụ cố định */}
        <div className="flex justify-between items-end border-b border-gray-100 pb-1">
          <span className="font-medium text-gray-600">Tiền rác</span>
          <span className="font-medium text-gray-900">{formatCurrency(tienRac)} đ</span>
        </div>
        <div className="flex justify-between items-end border-b border-gray-100 pb-1">
          <span className="font-medium text-gray-600">Tiền Internet</span>
          <span className="font-medium text-gray-900">{formatCurrency(tienInternet)} đ</span>
        </div>

        {/* Điện - Căn trái sát lề */}
        <div className="border-b border-gray-100 pb-2">
          <div className="flex justify-between items-center mb-1">
            <span className="font-medium text-gray-700">Tiền điện <span className="text-gray-400 font-normal text-xs">({formatCurrency(giaDien)}/kWh)</span></span>
            <span className="font-medium text-gray-900">{formatCurrency(tienDien)} đ</span>
          </div>
          {/* Sát lề trái */}
          <div className="text-left border-l-2 border-blue-200 pl-2 ml-0.5 text-xs text-gray-500">
            <div>Mới: {chiSoDienMoi} - Cũ: {chiSoDienCu}</div>
            <div className="text-blue-600 font-medium mt-0.5">Sử dụng: {chiSoDienMoi - chiSoDienCu} kWh</div>
          </div>
        </div>

        {/* Nước - Căn trái sát lề */}
        <div className="border-b border-gray-100 pb-2">
          <div className="flex justify-between items-center mb-1">
            <span className="font-medium text-gray-700">Tiền nước <span className="text-gray-400 font-normal text-xs">({formatCurrency(giaNuoc)}/m³)</span></span>
            <span className="font-medium text-gray-900">{formatCurrency(tienNuoc)} đ</span>
          </div>
          {/* Sát lề trái */}
          <div className="text-left border-l-2 border-blue-200 pl-2 ml-0.5 text-xs text-gray-500">
            <div>Mới: {chiSoNuocMoi} - Cũ: {chiSoNuocCu}</div>
            <div className="text-blue-600 font-medium mt-0.5">Sử dụng: {chiSoNuocMoi - chiSoNuocCu} m³</div>
          </div>
        </div>

        {/* Điều chỉnh */}
        {adjustmentAmount !== 0 && (
          <div className="flex justify-between items-center border-b border-gray-100 pb-1">
            <span className="font-medium text-orange-500 italic">{adjustmentNote}</span>
            <span className="font-bold text-orange-500">{formatCurrency(adjustmentAmount)} đ</span>
          </div>
        )}
      </div>

      {/* 4. Footer */}
      <div className="border-t-2 border-gray-800 pt-4 flex justify-between items-end">

        {/* Left: Payment Info (QR + Bank) */}
        <div className="flex items-start gap-4">
          {/* QR Code */}
          <div className="flex flex-col items-center gap-1">
            <div className="w-28 h-28 border border-gray-200 p-1 rounded bg-white shadow-sm flex items-center justify-center relative overflow-hidden">
              {qrCodeUrl ? (
                <>
                  <img
                    src={qrCodeUrl}
                    alt="QR"
                    className="w-full h-full object-contain"
                    onError={() => setImgError(true)}
                  />
                  {imgError && (
                    <div className="absolute inset-0 bg-gray-50 flex flex-col items-center justify-center text-center p-2">
                      <span className="text-[10px] text-red-400 font-bold">Lỗi ảnh</span>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex flex-col items-center justify-center text-center p-2 bg-gray-50 w-full h-full">
                  <span className="text-[9px] text-gray-400">No QR</span>
                </div>
              )}
            </div>
            <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Quét mã</span>
          </div>

          {/* Bank Info (Small) */}
          {(bankName || bankAccount) && (
            <div className="flex flex-col text-[10px] text-gray-600 space-y-1 mt-1 max-w-[140px]">
              <span className="font-bold text-gray-800 uppercase border-b border-gray-300 pb-0.5 mb-0.5 inline-block w-full">Chuyển khoản</span>
              {bankName && <div className="break-words"><span className="font-semibold text-gray-700">NH:</span> {bankName}</div>}
              {bankAccount && <div className="break-words"><span className="font-semibold text-gray-700">STK:</span> <span className="font-bold text-blue-800">{bankAccount}</span></div>}
              {bankHolder && <div className="break-words"><span className="font-semibold text-gray-700">CTK:</span> <span className="uppercase">{bankHolder}</span></div>}
            </div>
          )}
        </div>

        {/* Right: Tổng tiền */}
        <div className="text-right">
          <div className="flex items-baseline justify-end gap-2">
            <span className="text-base font-bold text-gray-800 uppercase">TỔNG CỘNG:</span>
            <span className="text-3xl font-bold text-red-600 leading-none">{formatCurrency(tongTien)}</span>
          </div>
          <p className="text-[11px] text-gray-400 italic mt-1">(Vui lòng thanh toán đúng hạn)</p>
        </div>
      </div>

    </div>
  );
}

export default InvoiceImagePreview;