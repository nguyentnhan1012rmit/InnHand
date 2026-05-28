import React from "react";
import { formatCurrency } from "../../utils/formatters";
import Button from "../ui/Button";

/**
 * Excel mode: template download, drag-drop upload, preview table, and bulk save.
 * Extracted from BillingCalculator for maintainability.
 */
function ExcelBillingSection({
  // Template & upload
  downloadTemplate,
  processExcelFile,
  excelFile,
  isDragging,
  isReadingFile,
  onDragOver,
  onDragLeave,
  onDrop,
  // Preview data
  excelPreviewData,
  // Save
  saveBulkData,
  isProcessing,
}) {
  return (
    <div className="animate-fade-in space-y-6">
      {/* Step 1: Download Template */}
      <div className="bg-emerald-50 border border-emerald-100 p-5 rounded-xl flex items-center justify-between">
        <div>
          <h4 className="font-bold text-emerald-900 mb-1">Bước 1: Tải file mẫu</h4>
          <p className="text-sm text-emerald-700">Điền chỉ số mới vào file này.</p>
        </div>
        <Button onClick={downloadTemplate} variant="secondary" className="border-emerald-200 text-emerald-700 hover:bg-emerald-100">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
          </svg>
          Tải file mẫu
        </Button>
      </div>

      {/* Step 2: Drag & Drop */}
      <div
        className={`border-2 border-dashed rounded-2xl p-10 transition-all duration-300 flex flex-col items-center justify-center text-center cursor-pointer relative min-h-[200px] shadow-sm hover:shadow-md
          ${isDragging ? "border-emerald-500 bg-emerald-50 scale-[1.02] ring-4 ring-emerald-500/20" : "border-gray-300 bg-white hover:border-emerald-400 hover:bg-emerald-50/30"}
        `}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
      >
        {isReadingFile ? (
          <div className="flex flex-col items-center animate-fade-in">
            <svg className="animate-spin h-10 w-10 text-primary mb-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <span className="text-primary font-bold">Đang đọc file...</span>
          </div>
        ) : (
          <>
            <input type="file" accept=".xlsx, .xls" onChange={(e) => processExcelFile(e.target.files[0])} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
            <div className="pointer-events-none">
              <div className="bg-primary/20 text-primary w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
                </svg>
              </div>
              <h4 className="font-bold text-gray-800 text-lg">{excelFile ? excelFile.name : "Kéo thả file Excel vào đây"}</h4>
              <p className="text-sm text-gray-500 mt-1">{excelFile ? "Thả file khác để thay đổi" : "Hoặc bấm vào để chọn file từ máy tính"}</p>
            </div>
          </>
        )}
      </div>

      {/* Step 3: Preview Table */}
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

/**
 * The preview table showing validation results for each room.
 */
function ExcelPreviewTable({ excelPreviewData, saveBulkData, isProcessing }) {
  const validCount = excelPreviewData.filter((i) => i.status === "valid").length;
  const missingCount = excelPreviewData.filter((i) => i.status === "missing").length;
  const errorCount = excelPreviewData.filter((i) => i.status === "error").length;

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden animate-fade-in-up">
      {/* Header */}
      <div className="p-5 border-b bg-gray-50 flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-primary text-white font-bold w-8 h-8 flex items-center justify-center rounded-full">3</div>
          <h4 className="font-bold text-gray-800">Kiểm tra &amp; Xác nhận</h4>
        </div>
        <div className="flex gap-2 text-sm">
          <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full font-medium">Hợp lệ: {validCount}</span>
          <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full font-medium">Chưa nhập: {missingCount}</span>
          <span className="px-3 py-1 bg-red-100 text-red-800 rounded-full font-medium">Lỗi: {errorCount}</span>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left text-gray-600">
          <thead className="text-xs text-gray-500 uppercase bg-gray-50 border-b">
            <tr>
              <th className="px-6 py-4 font-bold text-center">Phòng</th>
              <th className="px-6 py-4 font-bold">Điện (Cũ → Mới)</th>
              <th className="px-6 py-4 font-bold">Nước (Cũ → Mới)</th>
              <th className="px-6 py-4 font-bold">Điều chỉnh &amp; Lý do</th>
              <th className="px-6 py-4 font-bold">Tổng Cộng</th>
              <th className="px-6 py-4 font-bold text-center">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {excelPreviewData.map((item, index) => (
              <tr
                key={index}
                className={`hover:bg-gray-50 transition-colors ${item.status === "error" ? "bg-red-50" : item.status === "missing" ? "bg-yellow-50" : ""}`}
              >
                <td className="px-6 py-4 font-bold text-gray-900 text-center">
                  <span className="inline-block bg-white text-primary px-3 py-1 rounded-lg border border-primary/20 shadow-sm">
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
                    <td className="px-6 py-4">
                      {item.data.adjustmentAmount !== 0 ? (
                        <div className="flex flex-col">
                          <span className={`font-bold ${item.data.adjustmentAmount > 0 ? "text-orange-600" : "text-emerald-600"}`}>
                            {formatCurrency(item.data.adjustmentAmount)}
                          </span>
                          <span className="text-xs text-gray-500 italic">{item.data.adjustmentNote}</span>
                        </div>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 font-bold text-primary-dark text-base">
                      {formatCurrency(item.data.tongTien)}
                    </td>
                  </>
                ) : (
                  <td colSpan="4" className="px-6 py-4 italic text-sm">
                    {item.status === "missing" ? (
                      <span className="text-yellow-600">Chưa có dữ liệu trong file Excel</span>
                    ) : (
                      <span className="text-red-600 font-medium">Lỗi logic: {item.error}</span>
                    )}
                  </td>
                )}

                <td className="px-6 py-4 text-center">
                  {item.status === "valid" && <span className="inline-flex px-2 py-1 rounded-md text-xs font-bold bg-green-100 text-green-700 border border-green-200">HỢP LỆ</span>}
                  {item.status === "missing" && <span className="inline-flex px-2 py-1 rounded-md text-xs font-bold bg-yellow-100 text-yellow-700 border border-yellow-200">CHƯA NHẬP</span>}
                  {item.status === "error" && <span className="inline-flex px-2 py-1 rounded-md text-xs font-bold bg-red-100 text-red-700 border border-red-200">LỖI</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Save Button */}
      <div className="p-4 bg-gray-50 border-t flex justify-end">
        <Button onClick={saveBulkData} variant="success" disabled={isProcessing || validCount === 0}>
          {isProcessing ? "Đang lưu..." : `Lưu ${validCount} hóa đơn hợp lệ`}
        </Button>
      </div>
    </div>
  );
}

/**
 * Reusable meter reading cell (Điện/Nước) with deviation warning icon.
 */
function MeterCell({ label, oldValue, newValue, originalOld, unit }) {
  const hasDeviation = originalOld !== undefined && oldValue !== parseFloat(originalOld);

  return (
    <td className="px-6 py-4">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <span>{label}:</span>
          <span className="font-medium text-gray-700">
            <span className={hasDeviation ? "text-orange-500 font-bold" : ""}>{oldValue}</span>
            {" → "}<b className="text-primary">{newValue}</b>
          </span>
          {hasDeviation && (
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-orange-500" title={`Chỉ số hệ thống gốc: ${originalOld}`}>
              <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
            </svg>
          )}
        </div>
        <span className="text-xs text-gray-400">Tiêu thụ: {newValue - oldValue} {unit}</span>
      </div>
    </td>
  );
}

export default ExcelBillingSection;
