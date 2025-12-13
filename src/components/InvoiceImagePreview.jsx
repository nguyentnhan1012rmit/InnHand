import React from "react";

function InvoiceImagePreview({ bill, houseName }) {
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

  // Lấy đơn giá điện và nước từ houseName (chứa thông tin houseDetails)
  const giaDien = houseName ? houseName.giaDien : 0;
  const giaNuoc = houseName ? houseName.giaNuoc : 0;
  const tenNha = houseName ? houseName.tenNhaTro : "";

  const format = (v) => {
    return Number(v || 0).toLocaleString("vi-VN") + " đ";
  };

  return (
    // Thêm bg-white và padding để khi chụp ảnh có nền trắng đẹp
    <div id="hoa-don-preview" className="bg-white p-8 max-w-md mx-auto border border-gray-300 text-gray-800 font-sans">
      <div className="text-center mb-6">
        <h3 className="text-xl font-bold uppercase text-blue-800 mb-1">PHIẾU TÍNH TIỀN</h3>
        <p className="text-sm text-gray-500">Tháng {thang}/{nam}</p>
      </div>

      <div className="mb-4 text-sm border-b border-gray-200 pb-4">
        <div className="flex justify-between mb-1">
          <span className="font-semibold">🏠 Nhà trọ:</span>
          <span>{tenNha}</span>
        </div>
        <div className="flex justify-between">
          <span className="font-semibold">🔑 Phòng số:</span>
          <span className="font-bold text-lg">{soPhong}</span>
        </div>
      </div>

      <table className="w-full text-sm mb-4">
        <tbody className="divide-y divide-gray-100">
          <tr className="h-8">
            <td className="font-medium">1. Tiền phòng</td>
            <td className="text-right font-bold">{format(tienPhong)}</td>
          </tr>
          <tr className="h-8">
            <td className="font-medium">2. Tiền rác</td>
            <td className="text-right">{format(tienRac)}</td>
          </tr>
          <tr className="h-8">
            <td className="font-medium">3. Internet</td>
            <td className="text-right">{format(tienInternet)}</td>
          </tr>

          <tr className="h-auto">
            <td className="py-2 align-top">
              <div className="font-medium">4. Điện ({giaDien?.toLocaleString()}đ)</div>
              <div className="text-xs text-gray-500 pl-2">
                Mới: {chiSoDienMoi} - Cũ: {chiSoDienCu}<br/>
                Dùng: {chiSoDienMoi - chiSoDienCu} kWh
              </div>
            </td>
            <td className="text-right py-2 align-top">{format(tienDien)}</td>
          </tr>

          <tr className="h-auto">
            <td className="py-2 align-top">
              <div className="font-medium">5. Nước ({giaNuoc?.toLocaleString()}đ)</div>
              <div className="text-xs text-gray-500 pl-2">
                Mới: {chiSoNuocMoi} - Cũ: {chiSoNuocCu}<br/>
                Dùng: {chiSoNuocMoi - chiSoNuocCu} m³
              </div>
            </td>
            <td className="text-right py-2 align-top">{format(tienNuoc)}</td>
          </tr>

          {adjustmentAmount !== 0 && (
            <tr className="h-8 text-orange-600">
              <td className="font-medium italic">6. Đ/C: {adjustmentNote}</td>
              <td className="text-right">{format(adjustmentAmount)}</td>
            </tr>
          )}
        </tbody>
      </table>

      <div className="border-t-2 border-dashed border-gray-300 pt-3">
        <div className="flex justify-between items-center">
          <span className="text-lg font-bold text-gray-800">TỔNG CỘNG:</span>
          <span className="text-xl font-bold text-red-600">{format(tongTien)}</span>
        </div>
      </div>
      
      <p className="text-center text-xs text-gray-400 mt-6 italic">Cảm ơn quý khách!</p>
    </div>
  );
}

export default InvoiceImagePreview;