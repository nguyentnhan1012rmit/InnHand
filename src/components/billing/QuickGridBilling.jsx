import React, { useMemo, useState } from "react";
import { formatCurrency, unformatCurrency } from "../../utils/formatters";
import { calculateBillLogic } from "../../utils/billingLogic";
import Button from "../ui/Button";

const toInputValue = (val) => (val === undefined || val === null ? "" : String(val));

/**
 * Tạo dữ liệu dòng ban đầu cho từng phòng.
 * Nếu phòng đã có hóa đơn trong tháng đang chọn -> nạp lại dữ liệu từ hóa đơn (chế độ cập nhật).
 */
const buildInitialRows = (rooms, existingBillsMap) => {
  const rows = {};
  rooms.forEach((room) => {
    const bill = existingBillsMap[room.id];
    if (bill) {
      rows[room.id] = {
        dienCu: parseFloat(bill.chiSoDienCu) || 0,
        nuocCu: parseFloat(bill.chiSoNuocCu) || 0,
        dienMoi: toInputValue(bill.chiSoDienMoi),
        nuocMoi: toInputValue(bill.chiSoNuocMoi),
        adjAmount: bill.adjustmentAmount ? String(bill.adjustmentAmount) : "",
        adjNote: bill.adjustmentNote || "",
      };
    } else {
      rows[room.id] = {
        dienCu: parseFloat(room.chiSoDienCu) || 0,
        nuocCu: parseFloat(room.chiSoNuocCu) || 0,
        dienMoi: "",
        nuocMoi: "",
        adjAmount: "",
        adjNote: "",
      };
    }
  });
  return rows;
};

const isRowChangedFromBill = (row, bill) => {
  if (!bill) return true;
  const adj = Number(unformatCurrency(row.adjAmount)) || 0;
  return (
    parseFloat(row.dienMoi) !== parseFloat(bill.chiSoDienMoi) ||
    parseFloat(row.nuocMoi) !== parseFloat(bill.chiSoNuocMoi) ||
    adj !== (Number(bill.adjustmentAmount) || 0) ||
    (row.adjNote || "").trim() !== (bill.adjustmentNote || "").trim()
  );
};

/**
 * Bảng nhập nhanh chỉ số điện/nước cho tất cả phòng trên cùng một màn hình.
 * Tính tiền tức thì và lưu hàng loạt.
 */
function QuickGridBilling({ rooms, houseData, existingBillsMap, onSaveAll, isProcessing, thang, nam }) {
  const [rows, setRows] = useState(() => buildInitialRows(rooms, existingBillsMap));
  const [onlyPending, setOnlyPending] = useState(false);

  const updateRow = (roomId, field, value) => {
    setRows((prev) => ({ ...prev, [roomId]: { ...prev[roomId], [field]: value } }));
  };

  // Tính toán tức thì cho từng dòng
  const computed = useMemo(() => {
    return rooms.map((room) => {
      const row = rows[room.id];
      const existingBill = existingBillsMap[room.id] || null;
      if (!row) return { room, row: null, existingBill, state: "empty" };

      const hasInput = String(row.dienMoi).trim() !== "" && String(row.nuocMoi).trim() !== "";
      if (!hasInput) {
        return { room, row, existingBill, state: "empty" };
      }

      const adjAmountNumber = Number(unformatCurrency(row.adjAmount)) || 0;
      const tempRoom = { ...room, chiSoDienCu: row.dienCu, chiSoNuocCu: row.nuocCu };
      const result = calculateBillLogic(tempRoom, houseData, row.dienMoi, row.nuocMoi, adjAmountNumber, row.adjNote);

      if (!result.isValid) {
        return { room, row, existingBill, state: "error", error: result.error, result };
      }

      const changed = isRowChangedFromBill(row, existingBill);
      return {
        room,
        row,
        existingBill,
        state: existingBill ? (changed ? "update" : "saved") : "new",
        result,
      };
    });
  }, [rooms, rows, existingBillsMap, houseData]);

  const saveableItems = computed.filter((c) => c.state === "new" || c.state === "update");
  const errorCount = computed.filter((c) => c.state === "error").length;
  const billedCount = rooms.filter((r) => existingBillsMap[r.id]).length;
  const grandTotal = computed.reduce((sum, c) => sum + (c.result?.isValid ? c.result.data.tongTien : 0), 0);
  const progressPercent = rooms.length > 0 ? Math.round((billedCount / rooms.length) * 100) : 0;

  const visibleRows = onlyPending ? computed.filter((c) => !c.existingBill) : computed;

  const handleSave = () => {
    onSaveAll(
      saveableItems.map((c) => ({
        data: c.result.data,
        room: c.room,
        existingBillId: c.existingBill?.id || null,
      }))
    );
  };

  // Nhấn Enter để nhảy xuống ô cùng cột ở dòng tiếp theo
  const handleKeyDown = (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const { col, idx } = e.currentTarget.dataset;
    const next = document.querySelector(`[data-col="${col}"][data-idx="${Number(idx) + 1}"]`);
    if (next) next.focus();
  };

  const stateBadge = (c) => {
    switch (c.state) {
      case "saved":
        return <span className="inline-flex px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">✓ Đã tính</span>;
      case "update":
        return <span className="inline-flex px-2 py-0.5 rounded-md text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">Sẽ cập nhật</span>;
      case "new":
        return <span className="inline-flex px-2 py-0.5 rounded-md text-[11px] font-bold bg-primary/10 text-primary border border-primary/20">Sẵn sàng lưu</span>;
      case "error":
        return <span className="inline-flex px-2 py-0.5 rounded-md text-[11px] font-bold bg-red-50 text-red-700 border border-red-200" title={c.error}>{c.error}</span>;
      default:
        return c.existingBill
          ? <span className="inline-flex px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">✓ Đã tính</span>
          : <span className="inline-flex px-2 py-0.5 rounded-md text-[11px] font-medium bg-gray-100 text-gray-500">• Chưa tính</span>;
    }
  };

  const inputCls = "form-input py-1.5 px-2 text-sm w-24 tabular-nums";

  if (rooms.length === 0) {
    return (
      <div className="text-center text-gray-500 py-10 bg-gray-50 rounded-lg border border-dashed">
        Nhà trọ này chưa có phòng nào.
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-4">
      {/* Tiến độ chốt sổ */}
      <div className="bg-primary/5 border border-primary/20 rounded-xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <p className="text-sm font-bold text-primary-dark">
            Đã chốt {billedCount}/{rooms.length} phòng trong tháng {thang}/{nam}
          </p>
          <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer select-none">
            <input type="checkbox" checked={onlyPending} onChange={() => setOnlyPending(!onlyPending)} className="w-4 h-4 rounded" />
            Chỉ hiện phòng chưa tính
          </label>
        </div>
        <div className="w-full h-2 bg-white rounded-full overflow-hidden border border-primary/10" role="progressbar" aria-valuenow={progressPercent} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${progressPercent}%` }} />
        </div>
        <p className="text-xs text-gray-500 mt-2">Mẹo: gõ chỉ số rồi nhấn <kbd className="px-1 border rounded bg-white">Enter</kbd> để nhảy xuống phòng tiếp theo.</p>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left text-gray-600">
            <thead className="text-xs text-gray-500 uppercase bg-gray-50 border-b">
              <tr>
                <th className="px-3 py-3 font-bold text-center">Phòng</th>
                <th className="px-3 py-3 font-bold text-right">Điện cũ</th>
                <th className="px-3 py-3 font-bold">Điện mới</th>
                <th className="px-3 py-3 font-bold text-right">Nước cũ</th>
                <th className="px-3 py-3 font-bold">Nước mới</th>
                <th className="px-3 py-3 font-bold">Điều chỉnh</th>
                <th className="px-3 py-3 font-bold">Lý do</th>
                <th className="px-3 py-3 font-bold text-right">Tổng cộng</th>
                <th className="px-3 py-3 font-bold text-center">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {visibleRows.map((c, idx) => {
                const { room, row } = c;
                if (!row) return null;
                const soDien = c.result?.isValid ? c.result.data.chiSoDienMoi - c.result.data.chiSoDienCu : null;
                const soNuoc = c.result?.isValid ? c.result.data.chiSoNuocMoi - c.result.data.chiSoNuocCu : null;
                return (
                  <tr key={room.id} className={`hover:bg-gray-50 ${c.state === "error" ? "bg-red-50/60" : ""}`}>
                    <td className="px-3 py-2 text-center">
                      <span className="inline-block bg-white text-primary font-bold px-2.5 py-1 rounded-lg border border-primary/20 shadow-sm">
                        {room.soPhong}
                      </span>
                      {room.tenKhach && <div className="text-[10px] text-gray-400 mt-0.5 truncate max-w-[90px] mx-auto">{room.tenKhach}</div>}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-gray-500">{row.dienCu}</td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        inputMode="decimal"
                        className={inputCls}
                        value={row.dienMoi}
                        onChange={(e) => updateRow(room.id, "dienMoi", e.target.value)}
                        onKeyDown={handleKeyDown}
                        data-col="dien"
                        data-idx={idx}
                        aria-label={`Điện mới phòng ${room.soPhong}`}
                        placeholder={String(row.dienCu)}
                      />
                      {soDien !== null && <div className="text-[10px] text-gray-400 mt-0.5">+{soDien} kWh</div>}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-gray-500">{row.nuocCu}</td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        inputMode="decimal"
                        className={inputCls}
                        value={row.nuocMoi}
                        onChange={(e) => updateRow(room.id, "nuocMoi", e.target.value)}
                        onKeyDown={handleKeyDown}
                        data-col="nuoc"
                        data-idx={idx}
                        aria-label={`Nước mới phòng ${room.soPhong}`}
                        placeholder={String(row.nuocCu)}
                      />
                      {soNuoc !== null && <div className="text-[10px] text-gray-400 mt-0.5">+{soNuoc} m³</div>}
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        className={`${inputCls} w-28`}
                        value={row.adjAmount === "" || row.adjAmount === "-" ? row.adjAmount : formatCurrency(unformatCurrency(row.adjAmount))}
                        onChange={(e) => {
                          const raw = unformatCurrency(e.target.value);
                          if (raw === "" || raw === "-" || !isNaN(Number(raw))) {
                            updateRow(room.id, "adjAmount", raw);
                          }
                        }}
                        aria-label={`Tiền điều chỉnh phòng ${room.soPhong}`}
                        placeholder="0"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        className="form-input py-1.5 px-2 text-sm w-32"
                        value={row.adjNote}
                        onChange={(e) => updateRow(room.id, "adjNote", e.target.value)}
                        aria-label={`Lý do điều chỉnh phòng ${room.soPhong}`}
                        placeholder="Lý do..."
                      />
                    </td>
                    <td className="px-3 py-2 text-right font-bold text-primary-dark tabular-nums whitespace-nowrap">
                      {c.result?.isValid ? formatCurrency(c.result.data.tongTien) : <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-3 py-2 text-center whitespace-nowrap">{stateBadge(c)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="p-4 bg-gray-50 border-t flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-sm text-gray-600 flex flex-wrap gap-x-4 gap-y-1">
            <span>Tổng tạm tính: <b className="text-primary-dark tabular-nums">{formatCurrency(grandTotal)} đ</b></span>
            <span>Cần lưu: <b>{saveableItems.length}</b></span>
            {errorCount > 0 && <span className="text-red-600">Lỗi: <b>{errorCount}</b></span>}
          </div>
          <Button onClick={handleSave} variant="success" disabled={isProcessing || saveableItems.length === 0}>
            {isProcessing ? "Đang lưu..." : `Lưu tất cả (${saveableItems.length})`}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default QuickGridBilling;
