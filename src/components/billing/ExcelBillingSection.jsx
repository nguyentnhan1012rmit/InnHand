import React from "react";
import { formatCurrency } from "../../utils/formatters";
import Button from "../ui/Button";

function ExcelBillingSection({
  downloadTemplate,
  processExcelFile,
  excelFile,
  isDragging,
  isReadingFile,
  onDragOver,
  onDragLeave,
  onDrop,
  excelPreviewData,
  saveBulkData,
  isProcessing,
}) {
  return (
    <div className="animate-fade-in space-y-6">
      <div className="bg-emerald-50/70 border border-emerald-200 p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-emerald-950 text-base">Bước 1: Tải file Excel mẫu</h3>
          <p className="text-sm text-emerald-800 mt-0.5">
            File mẫu đã điền sẵn danh sách phòng và chỉ số cũ của nhà trọ đang chọn.
          </p>
        </div>
        <Button
          onClick={downloadTemplate}
          variant="secondary"
          className="border-emerald-300 text-emerald-800 hover:bg-emerald-100 shrink-0"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.6} stroke="currentColor" className="w-5 h-5" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
          </svg>
          Tải file mẫu (.xlsx)
        </Button>
      </div>

      <div
        className={`border-2 border-dashed rounded-2xl p-10 transition-colors flex flex-col items-center justify-center text-center cursor-pointer relative min-h-[190px] ${
          isDragging
            ? "border-emerald-500 bg-emerald-50"
            : "border-slate-300 bg-slate-50/60 hover:border-emerald-400 hover:bg-emerald-50/30"
        }`}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
      >
        {isReadingFile ? (
          <div className="flex flex-col items-center animate-fade-in">
            <svg className="animate-spin h-9 w-9 text-primary mb-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            <span className="text-primary font-semibold text-sm">Đang đọc dữ liệu từ file Excel...</span>
          </div>
        ) : (
          <>
            <input
              type="file"
              accept=".xlsx, .xls"
              aria-label="Chọn file Excel chỉ số điện nước"
              onChange={(e) => e.target.files[0] && processExcelFile(e.target.files[0])}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <div className="pointer-events-none">
              <div className="bg-primary/10 text-primary w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-3">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.6} stroke="currentColor" className="w-6 h-6" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
                </svg>
              </div>
              <p className="font-bold text-slate-900 text-base">
                {excelFile ? excelFile.name : "Bước 2: Kéo thả file Excel đã điền vào đây"}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {excelFile ? "Bấm hoặc thả file khác để tải lại" : "Hoặc bấm vào khung này để chọn file từ thiết bị"}
              </p>
            </div>
          </>
        )}
      </div>

      {excelPreviewData.length > 0 && (
        <ExcelPreviewTable
          excelPreviewData={excelPreviewData}
          saveBulkData={saveBulkData}
          isProcessing={isProcessing}
        />
      )}
    </div>
  );
}

function ExcelPreviewTable({ excelPreviewData, saveBulkData, isProcessing }) {
  const validCount = excelPreviewData.filter((i) => i.status === "valid").length;
  const missingCount = excelPreviewData.filter((i) => i.status === "missing").length;
  const errorCount = excelPreviewData.filter((i) => i.status === "error").length;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden animate-fade-in-up">
      <div className="p-5 border-b border-slate-200 bg-slate-50 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
        <h4 className="font-bold text-slate-900 text-base">Bước 3: Kiểm tra kết quả & Lưu</h4>
        <div className="flex flex-wrap gap-2 text-xs font-semibold tabular-nums">
          <span className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full">
            Hợp lệ: {validCount}
          </span>
          <span className="px-3 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-full">
            Chưa nhập: {missingCount}
          </span>
          <span className="px-3 py-1 bg-red-50 text-red-700 border border-red-200 rounded-full">
            Lỗi: {errorCount}
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left text-slate-600">
          <thead className="text-xs font-semibold text-slate-600 bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-5 py-3.5 text-center">Phòng</th>
              <th className="px-5 py-3.5">Điện (Cũ → Mới)</th>
              <th className="px-5 py-3.5">Nước (Cũ → Mới)</th>
              <th className="px-5 py-3.5">Điều chỉnh</th>
              <th className="px-5 py-3.5 text-right">Tổng cộng</th>
              <th className="px-5 py-3.5 text-center">Kết quả</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {excelPreviewData.map((item, index) => (
              <tr
                key={index}
                className={`hover:bg-slate-50/80 transition-colors ${
                  item.status === "error"
                    ? "bg-red-50/50"
                    : item.status === "missing"
                      ? "bg-amber-50/40"
                      : ""
                }`}
              >
                <td className="px-5 py-3.5 font-bold text-slate-900 text-center tabular-nums">
                  <span className="inline-block bg-primary/10 text-primary px-3 py-1 rounded-lg text-sm">
                    {item.data.soPhong}
                  </span>
                </td>

                {item.status === "valid" ? (
                  <>
                    <MeterCell
                      label="Điện"
                      oldValue={item.data.chiSoDienCu}
                      newValue={item.data.chiSoDienMoi}
                      originalOld={item.data.originalChiSoDienCu}
                      unit="kWh"
                    />
                    <MeterCell
                      label="Nước"
                      oldValue={item.data.chiSoNuocCu}
                      newValue={item.data.chiSoNuocMoi}
                      originalOld={item.data.originalChiSoNuocCu}
                      unit="m³"
                    />
                    <td className="px-5 py-3.5 tabular-nums">
                      {item.data.adjustmentAmount !== 0 ? (
                        <div className="flex flex-col">
                          <span
                            className={`font-bold ${
                              item.data.adjustmentAmount > 0 ? "text-amber-700" : "text-emerald-700"
                            }`}
                          >
                            {item.data.adjustmentAmount > 0
                              ? `+${formatCurrency(item.data.adjustmentAmount)}`
                              : formatCurrency(item.data.adjustmentAmount)}
                          </span>
                          <span className="font-sans text-xs text-slate-500 italic">
                            {item.data.adjustmentNote}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-primary text-base tabular-nums">
                      {formatCurrency(item.data.tongTien)} đ
                    </td>
                  </>
                ) : (
                  <td colSpan={4} className="px-5 py-3.5 italic text-sm">
                    {item.status === "missing" ? (
                      <span className="text-amber-700">Chưa có chỉ số mới trong file Excel</span>
                    ) : (
                      <span className="text-red-600 font-medium">Lỗi dữ liệu: {item.error}</span>
                    )}
                  </td>
                )}

                <td className="px-5 py-3.5 text-center">
                  {item.status === "valid" && (
                    <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Hợp lệ
                    </span>
                  )}
                  {item.status === "missing" && (
                    <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                      Chưa nhập
                    </span>
                  )}
                  {item.status === "error" && (
                    <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
                      Lỗi
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
        <Button onClick={saveBulkData} variant="success" disabled={isProcessing || validCount === 0}>
          {isProcessing ? "Đang lưu..." : `Lưu ${validCount} hóa đơn hợp lệ`}
        </Button>
      </div>
    </div>
  );
}

function MeterCell({ label, oldValue, newValue, originalOld, unit }) {
  const hasDeviation = originalOld !== undefined && oldValue !== parseFloat(originalOld);

  return (
    <td className="px-5 py-3.5 tabular-nums">
      <div className="flex flex-col gap-0.5">
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <span>{label}:</span>
          <span className="font-medium text-slate-800">
            <span className={hasDeviation ? "text-amber-700 font-bold" : ""}>{oldValue}</span>
            {" → "}
            <b className="text-primary">{newValue}</b>
          </span>
          {hasDeviation && (
            <span
              className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded"
              title={`Chỉ số gốc trên hệ thống: ${originalOld}`}
            >
              Sửa số cũ
            </span>
          )}
        </div>
        <span className="text-xs text-slate-400">
          Tiêu thụ: {newValue - oldValue} {unit}
        </span>
      </div>
    </td>
  );
}

export default ExcelBillingSection;
