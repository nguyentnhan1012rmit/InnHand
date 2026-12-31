import React, { useState } from "react";
import { formatCurrency } from "../utils/formatters";
import { extractHouseBillingInfo, generateVietQrUrl } from "../utils/vietqr";

function InvoiceImagePreview({ bill, houseName, billingInfo }) {
  const { qrCodeUrl, bankBin, bankName, bankAccount, bankHolder } = extractHouseBillingInfo(
    billingInfo || houseName
  );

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
    tenKhach,
  } = bill;

  const giaDien = houseName ? houseName.giaDien : 0;
  const giaNuoc = houseName ? houseName.giaNuoc : 0;
  const tenNha = houseName ? houseName.tenNhaTro : "";

  const soDien = Math.max(0, (Number(chiSoDienMoi) || 0) - (Number(chiSoDienCu) || 0));
  const soNuoc = Math.max(0, (Number(chiSoNuocMoi) || 0) - (Number(chiSoNuocCu) || 0));

  // Ưu tiên mã VietQR động (kèm số tiền + nội dung), fallback ảnh QR tĩnh
  const transferNote = `P${soPhong} T${thang}/${nam}`;
  const dynamicQrUrl = generateVietQrUrl({
    bankBin,
    bankName,
    bankAccount,
    bankHolder,
    amount: tongTien,
    addInfo: transferNote,
  });

  const [failedUrls, setFailedUrls] = useState({});
  const activeQrUrl =
    dynamicQrUrl && !failedUrls[dynamicQrUrl]
      ? dynamicQrUrl
      : qrCodeUrl && !failedUrls[qrCodeUrl]
        ? qrCodeUrl
        : "";
  const isUsingDynamic = Boolean(dynamicQrUrl && activeQrUrl === dynamicQrUrl);
  const imgError = Boolean((dynamicQrUrl || qrCodeUrl) && !activeQrUrl);

  return (
    <div className="relative bg-white w-[560px] mx-auto p-7 font-sans text-slate-800 border border-slate-200">
      {/* Header biên lai */}
      <div className="flex items-start justify-between pb-5 mb-5 border-b-2 border-slate-900">
        <div>
          <p className="text-xs font-semibold text-slate-500">{tenNha || "Nhà trọ"}</p>
          <h1 className="text-2xl font-extrabold text-primary tracking-tight mt-0.5">
            PHIẾU BÁO TIỀN PHÒNG
          </h1>
          <p className="text-xs font-medium text-slate-500 mt-1">
            Kỳ thanh toán: Tháng {thang}/{nam}
          </p>
        </div>
        <div className="text-right bg-primary/5 border border-primary/20 rounded-xl px-4 py-2">
          <span className="block text-[11px] font-semibold text-slate-500">Phòng số</span>
          <span className="text-2xl font-extrabold text-primary tabular-nums leading-tight">
            {soPhong}
          </span>
        </div>
      </div>

      {tenKhach && (
        <div className="mb-4 px-3.5 py-2.5 bg-slate-50 rounded-lg border border-slate-200/80 flex justify-between items-center text-sm">
          <span className="text-slate-500 font-medium">Khách thuê</span>
          <span className="font-bold text-slate-900">{tenKhach}</span>
        </div>
      )}

      {/* Bảng chi tiết khoản thu */}
      <table className="w-full text-sm mb-5 border-collapse">
        <thead>
          <tr className="border-b border-slate-300 text-xs text-slate-500">
            <th className="py-2 text-left font-semibold">Khoản mục</th>
            <th className="py-2 text-left font-semibold">Chi tiết chỉ số / Đơn giá</th>
            <th className="py-2 text-right font-semibold">Thành tiền</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          <tr>
            <td className="py-2.5 font-medium text-slate-800">Tiền phòng</td>
            <td className="py-2.5 text-xs text-slate-500">Theo tháng</td>
            <td className="py-2.5 text-right font-semibold text-slate-900 tabular-nums">
              {formatCurrency(tienPhong)} đ
            </td>
          </tr>

          <tr>
            <td className="py-2.5 font-medium text-slate-800">Tiền điện</td>
            <td className="py-2.5 text-xs text-slate-600 tabular-nums">
              <div>Mới: <b>{chiSoDienMoi}</b> − Cũ: <b>{chiSoDienCu}</b> = <b className="text-primary">{soDien} kWh</b></div>
              <div className="text-slate-400">Đơn giá: {formatCurrency(giaDien)} đ/kWh</div>
            </td>
            <td className="py-2.5 text-right font-semibold text-slate-900 tabular-nums">
              {formatCurrency(tienDien)} đ
            </td>
          </tr>

          <tr>
            <td className="py-2.5 font-medium text-slate-800">Tiền nước</td>
            <td className="py-2.5 text-xs text-slate-600 tabular-nums">
              <div>Mới: <b>{chiSoNuocMoi}</b> − Cũ: <b>{chiSoNuocCu}</b> = <b className="text-primary">{soNuoc} m³</b></div>
              <div className="text-slate-400">Đơn giá: {formatCurrency(giaNuoc)} đ/m³</div>
            </td>
            <td className="py-2.5 text-right font-semibold text-slate-900 tabular-nums">
              {formatCurrency(tienNuoc)} đ
            </td>
          </tr>

          <tr>
            <td className="py-2.5 font-medium text-slate-800">Tiền rác</td>
            <td className="py-2.5 text-xs text-slate-500">Phí vệ sinh hàng tháng</td>
            <td className="py-2.5 text-right font-semibold text-slate-900 tabular-nums">
              {formatCurrency(tienRac)} đ
            </td>
          </tr>

          <tr>
            <td className="py-2.5 font-medium text-slate-800">Internet</td>
            <td className="py-2.5 text-xs text-slate-500">
              {Number(tienInternet) > 0 ? "Phí mạng hàng tháng" : "Không sử dụng / Miễn phí"}
            </td>
            <td className="py-2.5 text-right font-semibold text-slate-900 tabular-nums">
              {formatCurrency(tienInternet)} đ
            </td>
          </tr>

          {Number(adjustmentAmount) !== 0 && (
            <tr>
              <td className="py-2.5 font-medium text-amber-700">Điều chỉnh</td>
              <td className="py-2.5 text-xs text-amber-700 italic">{adjustmentNote || "Phụ thu / Giảm trừ"}</td>
              <td className={`py-2.5 text-right font-bold tabular-nums ${Number(adjustmentAmount) > 0 ? "text-amber-700" : "text-emerald-700"}`}>
                {Number(adjustmentAmount) > 0 ? `+${formatCurrency(adjustmentAmount)}` : formatCurrency(adjustmentAmount)} đ
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {/* Tổng cộng nổi bật */}
      <div className="bg-slate-900 text-white rounded-xl px-5 py-3.5 mb-5 flex items-center justify-between">
        <span className="text-sm font-semibold">Tổng tiền thanh toán</span>
        <span className="text-2xl font-extrabold tabular-nums tracking-tight">
          {formatCurrency(tongTien)} đ
        </span>
      </div>

      {/* Footer: QR & Thông tin chuyển khoản */}
      {(activeQrUrl || imgError || bankName || bankAccount) && (
        <div className="pt-4 border-t border-dashed border-slate-300 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {(activeQrUrl || imgError) && (
              <div className="flex flex-col items-center gap-1 shrink-0">
                <div className="w-28 h-28 border border-slate-200 p-1.5 rounded-lg bg-white flex items-center justify-center overflow-hidden">
                  {activeQrUrl ? (
                    <img
                      src={activeQrUrl}
                      alt="Mã QR chuyển khoản"
                      crossOrigin={isUsingDynamic ? "anonymous" : undefined}
                      className="w-full h-full object-contain"
                      onError={() => setFailedUrls((prev) => ({ ...prev, [activeQrUrl]: true }))}
                    />
                  ) : (
                    <span className="text-[10px] text-red-500 font-semibold text-center px-1">
                      Không tải được QR
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-slate-500 font-semibold">
                  {isUsingDynamic ? "Quét VietQR tự điền tiền" : "Quét mã thanh toán"}
                </span>
              </div>
            )}

            {(bankName || bankAccount) && (
              <div className="text-xs text-slate-600 space-y-1">
                <p className="font-bold text-slate-800 text-sm">Thông tin chuyển khoản</p>
                {bankName && (
                  <p>
                    Ngân hàng: <b className="text-slate-900">{bankName}</b>
                  </p>
                )}
                {bankAccount && (
                  <p>
                    Số TK: <b className="text-primary tabular-nums text-sm">{bankAccount}</b>
                  </p>
                )}
                {bankHolder && (
                  <p>
                    Chủ TK: <b className="text-slate-900 uppercase">{bankHolder}</b>
                  </p>
                )}
                <p>
                  Nội dung: <b className="text-slate-900">{transferNote}</b>
                </p>
              </div>
            )}
          </div>

          <div className="text-right text-[11px] text-slate-400 max-w-[140px] leading-relaxed">
            Vui lòng kiểm tra kỹ chỉ số và nội dung khi chuyển khoản.
          </div>
        </div>
      )}
    </div>
  );
}

export default InvoiceImagePreview;
