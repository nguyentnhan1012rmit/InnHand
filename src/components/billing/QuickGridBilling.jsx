import React, { useEffect, useMemo, useState } from "react";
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
    const baseDienCu = bill ? parseFloat(bill.chiSoDienCu) || 0 : parseFloat(room.chiSoDienCu) || 0;
    const baseNuocCu = bill ? parseFloat(bill.chiSoNuocCu) || 0 : parseFloat(room.chiSoNuocCu) || 0;
    rows[room.id] = {
      baseDienCu,
      baseNuocCu,
      dienCu: toInputValue(baseDienCu),
      nuocCu: toInputValue(baseNuocCu),
      dienMoi: bill ? toInputValue(bill.chiSoDienMoi) : "",
      nuocMoi: bill ? toInputValue(bill.chiSoNuocMoi) : "",
      adjAmount: bill && Number(bill.adjustmentAmount) !== 0 ? String(bill.adjustmentAmount) : "",
      adjNote: bill ? bill.adjustmentNote || "" : "",
    };
  });
  return rows;
};

const isRowChangedFromBill = (row, bill) => {
  if (!bill) return true;
  const adj = Number(unformatCurrency(row.adjAmount)) || 0;
  const dienCuNum = row.dienCu === "" ? row.baseDienCu : parseFloat(row.dienCu);
  const nuocCuNum = row.nuocCu === "" ? row.baseNuocCu : parseFloat(row.nuocCu);
  return (
    dienCuNum !== (parseFloat(bill.chiSoDienCu) || 0) ||
    nuocCuNum !== (parseFloat(bill.chiSoNuocCu) || 0) ||
    parseFloat(row.dienMoi) !== parseFloat(bill.chiSoDienMoi) ||
    parseFloat(row.nuocMoi) !== parseFloat(bill.chiSoNuocMoi) ||
    adj !== (Number(bill.adjustmentAmount) || 0) ||
    (row.adjNote || "").trim() !== (bill.adjustmentNote || "").trim()
  );
};

/**
 * Chế độ Nhập trực tiếp hợp nhất (kết hợp Bảng nhập nhanh & Nhập tay từng phòng):
 * - Nhập nhanh hàng loạt trên bảng (Enter để nhảy dòng, Lưu tất cả 1 chạm)
 * - Tìm kiếm/lọc nhanh phòng, mở rộng xem bảng kê chi tiết từng phòng, sửa chỉ số cũ khi cần và Lưu lẻ từng phòng ngay trên dòng.
 */
function QuickGridBilling({
  rooms,
  houseData,
  existingBillsMap,
  onSaveItems,
  isProcessing,
  thang,
  nam,
}) {
  const [rows, setRows] = useState(() => buildInitialRows(rooms, existingBillsMap));
  const [filterMode, setFilterMode] = useState("all"); // 'all' | 'pending' | 'billed'
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedRoomIds, setExpandedRoomIds] = useState({});

  // Đồng bộ lại mốc chỉ số cũ khi lưu lẻ 1 phòng mà không làm mất dữ liệu đang gõ dở ở các phòng khác
  useEffect(() => {
    setRows((prev) => {
      const next = { ...prev };
      rooms.forEach((room) => {
        const bill = existingBillsMap[room.id];
        if (!next[room.id]) {
          next[room.id] = buildInitialRows([room], existingBillsMap)[room.id];
        } else if (bill) {
          const savedDienCu = parseFloat(bill.chiSoDienCu) || 0;
          const savedNuocCu = parseFloat(bill.chiSoNuocCu) || 0;
          next[room.id] = {
            ...next[room.id],
            baseDienCu: savedDienCu,
            baseNuocCu: savedNuocCu,
          };
        }
      });
      return next;
    });
  }, [rooms, existingBillsMap]);

  const updateRow = (roomId, field, value) => {
    setRows((prev) => ({
      ...prev,
      [roomId]: { ...prev[roomId], [field]: value },
    }));
  };

  const toggleExpand = (roomId) => {
    setExpandedRoomIds((prev) => ({ ...prev, [roomId]: !prev[roomId] }));
  };

  const resetOldReadings = (roomId) => {
    setRows((prev) => {
      const r = prev[roomId];
      if (!r) return prev;
      return {
        ...prev,
        [roomId]: {
          ...r,
          dienCu: toInputValue(r.baseDienCu),
          nuocCu: toInputValue(r.baseNuocCu),
        },
      };
    });
  };

  const computed = useMemo(() => {
    return rooms.map((room) => {
      const row = rows[room.id];
      const existingBill = existingBillsMap[room.id] || null;
      if (!row) return { room, row: null, existingBill, state: "empty", hasDeviation: false };

      const effectiveDienCu = row.dienCu === "" ? row.baseDienCu : parseFloat(row.dienCu);
      const effectiveNuocCu = row.nuocCu === "" ? row.baseNuocCu : parseFloat(row.nuocCu);
      const hasDeviation =
        (!isNaN(effectiveDienCu) && effectiveDienCu !== row.baseDienCu) ||
        (!isNaN(effectiveNuocCu) && effectiveNuocCu !== row.baseNuocCu);

      const hasInput = String(row.dienMoi).trim() !== "" && String(row.nuocMoi).trim() !== "";
      if (!hasInput) {
        return { room, row, existingBill, state: "empty", hasDeviation };
      }

      if (isNaN(effectiveDienCu) || isNaN(effectiveNuocCu) || effectiveDienCu < 0 || effectiveNuocCu < 0) {
        return {
          room,
          row,
          existingBill,
          state: "error",
          error: "Chỉ số cũ không hợp lệ",
          hasDeviation,
        };
      }

      const adjAmountNumber = row.adjAmount === "-" ? 0 : Number(unformatCurrency(row.adjAmount)) || 0;
      const tempRoom = {
        ...room,
        chiSoDienCu: effectiveDienCu,
        chiSoNuocCu: effectiveNuocCu,
      };
      const result = calculateBillLogic(
        tempRoom,
        houseData,
        row.dienMoi,
        row.nuocMoi,
        adjAmountNumber,
        row.adjNote
      );

      if (!result.isValid) {
        return { room, row, existingBill, state: "error", error: result.error, result, hasDeviation };
      }

      const changed = isRowChangedFromBill(row, existingBill);
      return {
        room,
        row,
        existingBill,
        state: existingBill ? (changed ? "update" : "saved") : "new",
        result,
        hasDeviation,
      };
    });
  }, [rooms, rows, existingBillsMap, houseData]);

  const saveableItems = computed.filter((c) => c.state === "new" || c.state === "update");
  const errorCount = computed.filter((c) => c.state === "error").length;
  const billedCount = rooms.filter((r) => existingBillsMap[r.id]).length;
  const pendingCount = rooms.length - billedCount;
  const grandTotal = computed.reduce(
    (sum, c) => sum + (c.result?.isValid ? c.result.data.tongTien : 0),
    0
  );
  const progressPercent = rooms.length > 0 ? Math.round((billedCount / rooms.length) * 100) : 0;

  const visibleRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return computed.filter((c) => {
      if (filterMode === "pending" && c.existingBill) return false;
      if (filterMode === "billed" && !c.existingBill) return false;
      if (q) {
        const matchRoom = String(c.room.soPhong || "").toLowerCase().includes(q);
        const matchTenant = String(c.room.tenKhach || "").toLowerCase().includes(q);
        return matchRoom || matchTenant;
      }
      return true;
    });
  }, [computed, filterMode, searchQuery]);

  const toPayloadItem = (c) => ({
    data: c.result.data,
    room: c.room,
    existingBillId: c.existingBill?.id || null,
    hasDeviation: c.hasDeviation,
  });

  const handleSaveAll = () => {
    onSaveItems(saveableItems.map(toPayloadItem), { isSingle: false });
  };

  const handleSaveSingle = (c) => {
    if (!c.result?.isValid) return;
    onSaveItems([toPayloadItem(c)], { isSingle: true });
  };

  const handleKeyDown = (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const { col, idx } = e.currentTarget.dataset;
    const next = document.querySelector(`[data-col="${col}"][data-idx="${Number(idx) + 1}"]`);
    if (next) next.focus();
  };

  const handleAdjAmountChange = (roomId, rawInput) => {
    const raw = unformatCurrency(rawInput);
    if (raw === "" || raw === "-" || !isNaN(Number(raw))) {
      updateRow(roomId, "adjAmount", raw);
    }
  };

  const formatAdjDisplay = (val) => {
    if (val === "" || val === "-") return val;
    return formatCurrency(unformatCurrency(val));
  };

  const renderStatusBadge = (c) => {
    switch (c.state) {
      case "saved":
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            Đã chốt
          </span>
        );
      case "update":
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            Chờ cập nhật
          </span>
        );
      case "new":
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
            Sẵn sàng lưu
          </span>
        );
      case "error":
        return (
          <span
            className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200"
            title={c.error}
          >
            {c.error}
          </span>
        );
      default:
        return c.existingBill ? (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            Đã chốt
          </span>
        ) : (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-500">
            Chưa nhập
          </span>
        );
    }
  };

  if (rooms.length === 0) {
    return (
      <div className="text-center text-slate-500 py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-300">
        Nhà trọ này chưa có phòng nào. Hãy vào mục Quản lý nhà trọ để thêm phòng trước khi tính tiền.
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-4">
      {/* Thanh tiến độ + Bộ lọc & Tìm kiếm phòng */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-bold text-slate-900">
              Tiến độ chốt sổ tháng {thang}/{nam}:{" "}
              <span className="text-primary tabular-nums">
                {billedCount}/{rooms.length} phòng
              </span>
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              Nhập trực tiếp nhiều phòng rồi bấm Lưu tất cả, hoặc bấm Chi tiết ở từng phòng để sửa chỉ số cũ và lưu lẻ.
            </p>
          </div>
          <span className="text-xs font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-full tabular-nums">
            {progressPercent}%
          </span>
        </div>

        <div
          className="w-full h-2 bg-slate-200 rounded-full overflow-hidden"
          role="progressbar"
          aria-label="Tiến độ chốt sổ phòng trong tháng"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full bg-primary rounded-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Lọc phòng theo trạng thái chốt sổ">
            {[
              { id: "all", label: `Tất cả (${rooms.length})` },
              { id: "pending", label: `Chưa chốt (${pendingCount})` },
              { id: "billed", label: `Đã chốt (${billedCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filterMode === tab.id}
                onClick={() => setFilterMode(tab.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  filterMode === tab.id
                    ? "bg-primary text-white shadow-xs"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative sm:w-64">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm số phòng, tên khách..."
              aria-label="Tìm số phòng hoặc tên khách thuê"
              className="w-full min-h-[40px] pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-light/25 focus:border-primary-light"
            />
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.8}
              stroke="currentColor"
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
            </svg>
          </div>
        </div>
      </div>

      {visibleRows.length === 0 ? (
        <div className="text-center py-10 bg-white rounded-2xl border border-dashed border-slate-300 text-sm text-slate-500">
          Không có phòng nào khớp với bộ lọc hiện tại.
        </div>
      ) : (
        <>
          {/* DESKTOP TABLE (lg+) */}
          <div className="hidden lg:block bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left text-slate-700">
                <thead className="text-xs font-semibold text-slate-600 bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3.5">Phòng & Giá thuê</th>
                    <th className="px-3 py-3.5 text-right">Điện cũ</th>
                    <th className="px-3 py-3.5">Điện mới (kWh)</th>
                    <th className="px-3 py-3.5 text-right">Nước cũ</th>
                    <th className="px-3 py-3.5">Nước mới (m³)</th>
                    <th className="px-3 py-3.5">Điều chỉnh (±)</th>
                    <th className="px-3 py-3.5 text-right">Tổng cộng</th>
                    <th className="px-4 py-3.5 text-right">Trạng thái & Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleRows.map((c, idx) => {
                    const { room, row } = c;
                    if (!row) return null;
                    const isExpanded = Boolean(expandedRoomIds[room.id]);
                    const soDien = c.result?.isValid
                      ? c.result.data.chiSoDienMoi - c.result.data.chiSoDienCu
                      : null;
                    const soNuoc = c.result?.isValid
                      ? c.result.data.chiSoNuocMoi - c.result.data.chiSoNuocCu
                      : null;
                    const canSaveRow = c.state === "new" || c.state === "update";

                    return (
                      <React.Fragment key={room.id}>
                        <tr
                          className={`transition-colors ${
                            c.state === "error"
                              ? "bg-red-50/50"
                              : isExpanded
                                ? "bg-primary/5"
                                : "hover:bg-slate-50/80"
                          }`}
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              <span className="inline-flex items-center justify-center min-w-[44px] px-2.5 py-1 rounded-lg bg-primary/10 text-primary font-bold text-sm tabular-nums">
                                {room.soPhong}
                              </span>
                              <div className="min-w-0">
                                <div className="font-semibold text-slate-900 text-xs tabular-nums">
                                  {formatCurrency(room.giaPhong)} đ
                                </div>
                                {room.tenKhach && (
                                  <div className="text-xs text-slate-500 truncate max-w-[130px]">
                                    {room.tenKhach}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="px-3 py-3 text-right tabular-nums">
                            <span className={c.hasDeviation ? "font-bold text-amber-700" : "text-slate-600"}>
                              {row.dienCu === "" ? row.baseDienCu : row.dienCu}
                            </span>
                          </td>

                          <td className="px-3 py-3">
                            <input
                              type="number"
                              inputMode="decimal"
                              className="form-input !min-h-[40px] !py-1.5 !px-2.5 w-28 tabular-nums"
                              value={row.dienMoi}
                              onChange={(e) => updateRow(room.id, "dienMoi", e.target.value)}
                              onKeyDown={handleKeyDown}
                              data-col="dien"
                              data-idx={idx}
                              aria-label={`Chỉ số điện mới phòng ${room.soPhong}`}
                              placeholder={String(row.dienCu === "" ? row.baseDienCu : row.dienCu)}
                            />
                            {soDien !== null && (
                              <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                                +{soDien} kWh · {formatCurrency(c.result.data.tienDien)}
                              </div>
                            )}
                          </td>

                          <td className="px-3 py-3 text-right tabular-nums">
                            <span className={c.hasDeviation ? "font-bold text-amber-700" : "text-slate-600"}>
                              {row.nuocCu === "" ? row.baseNuocCu : row.nuocCu}
                            </span>
                          </td>

                          <td className="px-3 py-3">
                            <input
                              type="number"
                              inputMode="decimal"
                              className="form-input !min-h-[40px] !py-1.5 !px-2.5 w-28 tabular-nums"
                              value={row.nuocMoi}
                              onChange={(e) => updateRow(room.id, "nuocMoi", e.target.value)}
                              onKeyDown={handleKeyDown}
                              data-col="nuoc"
                              data-idx={idx}
                              aria-label={`Chỉ số nước mới phòng ${room.soPhong}`}
                              placeholder={String(row.nuocCu === "" ? row.baseNuocCu : row.nuocCu)}
                            />
                            {soNuoc !== null && (
                              <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                                +{soNuoc} m³ · {formatCurrency(c.result.data.tienNuoc)}
                              </div>
                            )}
                          </td>

                          <td className="px-3 py-3">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                inputMode="text"
                                className="form-input !min-h-[40px] !py-1.5 !px-2.5 w-28 tabular-nums"
                                value={formatAdjDisplay(row.adjAmount)}
                                onChange={(e) => handleAdjAmountChange(room.id, e.target.value)}
                                aria-label={`Tiền điều chỉnh phòng ${room.soPhong}`}
                                placeholder="0"
                              />
                              {(row.adjAmount && row.adjAmount !== "0") || row.adjNote ? (
                                <input
                                  type="text"
                                  className="form-input !min-h-[40px] !py-1.5 !px-2.5 w-32"
                                  value={row.adjNote}
                                  onChange={(e) => updateRow(room.id, "adjNote", e.target.value)}
                                  aria-label={`Lý do điều chỉnh phòng ${room.soPhong}`}
                                  placeholder="Nhập lý do..."
                                />
                              ) : null}
                            </div>
                          </td>

                          <td className="px-3 py-3 text-right font-bold text-primary text-base tabular-nums whitespace-nowrap">
                            {c.result?.isValid ? (
                              `${formatCurrency(c.result.data.tongTien)} đ`
                            ) : (
                              <span className="text-slate-300">—</span>
                            )}
                          </td>

                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-2">
                              {renderStatusBadge(c)}

                              {canSaveRow && (
                                <button
                                  type="button"
                                  disabled={isProcessing}
                                  onClick={() => handleSaveSingle(c)}
                                  aria-label={`Lưu hóa đơn phòng ${room.soPhong}`}
                                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                                >
                                  Lưu
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => toggleExpand(room.id)}
                                aria-expanded={isExpanded}
                                aria-label={`Mở chi tiết và sửa số cũ phòng ${room.soPhong}`}
                                title="Xem chi tiết hoặc sửa chỉ số cũ"
                                className={`min-h-[36px] px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                                  isExpanded || c.hasDeviation
                                    ? "border-primary/30 bg-white text-primary"
                                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                                }`}
                              >
                                {isExpanded ? "Thu gọn" : "Chi tiết"}
                              </button>
                            </div>
                          </td>
                        </tr>

                        {/* Khung mở rộng: sửa chỉ số cũ + lý do điều chỉnh + bảng kê tạm tính chi tiết */}
                        {isExpanded && (
                          <tr className="bg-slate-50/90">
                            <td colSpan={8} className="px-6 py-4 border-t border-slate-200/80">
                              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                                <div className="xl:col-span-7 space-y-4">
                                  <div className="flex items-center justify-between">
                                    <h4 className="text-xs font-bold text-slate-700">
                                      Chỉnh sửa nâng cao — Phòng {room.soPhong}
                                    </h4>
                                    {c.hasDeviation && (
                                      <button
                                        type="button"
                                        onClick={() => resetOldReadings(room.id)}
                                        className="text-xs font-semibold text-amber-700 hover:underline cursor-pointer"
                                      >
                                        Khôi phục chỉ số cũ gốc ({row.baseDienCu} kWh / {row.baseNuocCu} m³)
                                      </button>
                                    )}
                                  </div>

                                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                    <div>
                                      <label className="block text-xs font-semibold text-slate-600 mb-1" htmlFor={`dien-cu-${room.id}`}>
                                        Điện cũ (kWh)
                                      </label>
                                      <input
                                        id={`dien-cu-${room.id}`}
                                        type="number"
                                        inputMode="decimal"
                                        value={row.dienCu}
                                        onChange={(e) => updateRow(room.id, "dienCu", e.target.value)}
                                        className="form-input !min-h-[40px] !py-1.5 tabular-nums"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-xs font-semibold text-slate-600 mb-1" htmlFor={`nuoc-cu-${room.id}`}>
                                        Nước cũ (m³)
                                      </label>
                                      <input
                                        id={`nuoc-cu-${room.id}`}
                                        type="number"
                                        inputMode="decimal"
                                        value={row.nuocCu}
                                        onChange={(e) => updateRow(room.id, "nuocCu", e.target.value)}
                                        className="form-input !min-h-[40px] !py-1.5 tabular-nums"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-xs font-semibold text-slate-600 mb-1" htmlFor={`adj-amt-${room.id}`}>
                                        Số tiền điều chỉnh
                                      </label>
                                      <input
                                        id={`adj-amt-${room.id}`}
                                        type="text"
                                        value={formatAdjDisplay(row.adjAmount)}
                                        onChange={(e) => handleAdjAmountChange(room.id, e.target.value)}
                                        placeholder="VD: -100,000"
                                        className="form-input !min-h-[40px] !py-1.5 tabular-nums"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-xs font-semibold text-slate-600 mb-1" htmlFor={`adj-note-${room.id}`}>
                                        Lý do điều chỉnh
                                      </label>
                                      <input
                                        id={`adj-note-${room.id}`}
                                        type="text"
                                        value={row.adjNote}
                                        onChange={(e) => updateRow(room.id, "adjNote", e.target.value)}
                                        placeholder="Giảm giá, phụ thu..."
                                        className="form-input !min-h-[40px] !py-1.5"
                                      />
                                    </div>
                                  </div>
                                </div>

                                {/* Bảng kê tạm tính chi tiết (thay thế hoàn hảo cho BillPreviewCard của Nhập tay) */}
                                <div className="xl:col-span-5 bg-white rounded-xl border border-slate-200 p-4">
                                  <h4 className="text-xs font-bold text-slate-700 pb-2 mb-2.5 border-b border-slate-100">
                                    Chi tiết tạm tính phòng {room.soPhong}
                                  </h4>
                                  {c.result?.isValid ? (
                                    <div className="space-y-1.5 text-xs text-slate-600 tabular-nums">
                                      <div className="flex justify-between">
                                        <span>Tiền phòng</span>
                                        <b className="text-slate-900">{formatCurrency(c.result.data.tienPhong)} đ</b>
                                      </div>
                                      <div className="flex justify-between">
                                        <span>
                                          Điện ({c.result.data.chiSoDienMoi - c.result.data.chiSoDienCu} kWh × {formatCurrency(houseData.giaDien)})
                                        </span>
                                        <b className="text-slate-900">{formatCurrency(c.result.data.tienDien)} đ</b>
                                      </div>
                                      <div className="flex justify-between">
                                        <span>
                                          Nước ({c.result.data.chiSoNuocMoi - c.result.data.chiSoNuocCu} m³ × {formatCurrency(houseData.giaNuoc)})
                                        </span>
                                        <b className="text-slate-900">{formatCurrency(c.result.data.tienNuoc)} đ</b>
                                      </div>
                                      <div className="flex justify-between">
                                        <span>Tiền rác</span>
                                        <b className="text-slate-900">{formatCurrency(c.result.data.tienRac)} đ</b>
                                      </div>
                                      <div className="flex justify-between">
                                        <span>Internet</span>
                                        <b className="text-slate-900">{formatCurrency(c.result.data.tienInternet)} đ</b>
                                      </div>
                                      {c.result.data.adjustmentAmount !== 0 && (
                                        <div className="flex justify-between font-semibold text-amber-700">
                                          <span className="font-sans italic">{c.result.data.adjustmentNote}</span>
                                          <span>
                                            {c.result.data.adjustmentAmount > 0
                                              ? `+${formatCurrency(c.result.data.adjustmentAmount)}`
                                              : formatCurrency(c.result.data.adjustmentAmount)}{" "}
                                            đ
                                          </span>
                                        </div>
                                      )}
                                      <div className="flex justify-between items-baseline pt-2 mt-2 border-t border-slate-200 text-sm font-bold text-primary">
                                        <span>Tổng cộng</span>
                                        <span className="text-base">{formatCurrency(c.result.data.tongTien)} đ</span>
                                      </div>
                                    </div>
                                  ) : (
                                    <p className="text-xs text-slate-400 py-3 text-center">
                                      {c.state === "error"
                                        ? `Chưa thể tính: ${c.error}`
                                        : "Nhập chỉ số Điện mới và Nước mới để xem chi tiết tạm tính."}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* MOBILE & TABLET CARDS (< lg) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:hidden">
            {visibleRows.map((c) => {
              const { room, row } = c;
              if (!row) return null;
              const isExpanded = Boolean(expandedRoomIds[room.id]);
              const canSaveRow = c.state === "new" || c.state === "update";

              return (
                <div
                  key={room.id}
                  className={`bg-white rounded-2xl border p-4 shadow-xs space-y-3.5 ${
                    c.state === "error" ? "border-red-300 bg-red-50/20" : "border-slate-200"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex items-center justify-center bg-primary/10 text-primary font-bold px-3 py-1.5 rounded-xl text-base tabular-nums">
                        P.{room.soPhong}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-900 tabular-nums">
                          {formatCurrency(room.giaPhong)} đ/tháng
                        </p>
                        {room.tenKhach && (
                          <p className="text-xs text-slate-500">{room.tenKhach}</p>
                        )}
                      </div>
                    </div>
                    {renderStatusBadge(c)}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1" htmlFor={`m-dien-${room.id}`}>
                        Điện mới <span className="font-normal text-slate-400 tabular-nums">(Cũ: {row.dienCu === "" ? row.baseDienCu : row.dienCu})</span>
                      </label>
                      <input
                        id={`m-dien-${room.id}`}
                        type="number"
                        inputMode="decimal"
                        value={row.dienMoi}
                        onChange={(e) => updateRow(room.id, "dienMoi", e.target.value)}
                        placeholder={String(row.dienCu === "" ? row.baseDienCu : row.dienCu)}
                        className="form-input tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1" htmlFor={`m-nuoc-${room.id}`}>
                        Nước mới <span className="font-normal text-slate-400 tabular-nums">(Cũ: {row.nuocCu === "" ? row.baseNuocCu : row.nuocCu})</span>
                      </label>
                      <input
                        id={`m-nuoc-${room.id}`}
                        type="number"
                        inputMode="decimal"
                        value={row.nuocMoi}
                        onChange={(e) => updateRow(room.id, "nuocMoi", e.target.value)}
                        placeholder={String(row.nuocCu === "" ? row.baseNuocCu : row.nuocCu)}
                        className="form-input tabular-nums"
                      />
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="pt-3 border-t border-slate-100 space-y-3 animate-fade-in">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1" htmlFor={`m-diencu-${room.id}`}>
                            Sửa Điện cũ
                          </label>
                          <input
                            id={`m-diencu-${room.id}`}
                            type="number"
                            inputMode="decimal"
                            value={row.dienCu}
                            onChange={(e) => updateRow(room.id, "dienCu", e.target.value)}
                            className="form-input tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1" htmlFor={`m-nuoccu-${room.id}`}>
                            Sửa Nước cũ
                          </label>
                          <input
                            id={`m-nuoccu-${room.id}`}
                            type="number"
                            inputMode="decimal"
                            value={row.nuocCu}
                            onChange={(e) => updateRow(room.id, "nuocCu", e.target.value)}
                            className="form-input tabular-nums"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1" htmlFor={`m-adj-${room.id}`}>
                            Điều chỉnh (±)
                          </label>
                          <input
                            id={`m-adj-${room.id}`}
                            type="text"
                            value={formatAdjDisplay(row.adjAmount)}
                            onChange={(e) => handleAdjAmountChange(room.id, e.target.value)}
                            placeholder="VD: -100,000"
                            className="form-input tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1" htmlFor={`m-note-${room.id}`}>
                            Lý do
                          </label>
                          <input
                            id={`m-note-${room.id}`}
                            type="text"
                            value={row.adjNote}
                            onChange={(e) => updateRow(room.id, "adjNote", e.target.value)}
                            placeholder="Lý do..."
                            className="form-input"
                          />
                        </div>
                      </div>

                      {c.result?.isValid && (
                        <div className="bg-slate-50 rounded-xl p-3 text-xs text-slate-600 space-y-1 tabular-nums">
                          <div className="flex justify-between">
                            <span>Điện ({c.result.data.chiSoDienMoi - c.result.data.chiSoDienCu} kWh):</span>
                            <b className="text-slate-900">{formatCurrency(c.result.data.tienDien)} đ</b>
                          </div>
                          <div className="flex justify-between">
                            <span>Nước ({c.result.data.chiSoNuocMoi - c.result.data.chiSoNuocCu} m³):</span>
                            <b className="text-slate-900">{formatCurrency(c.result.data.tienNuoc)} đ</b>
                          </div>
                          <div className="flex justify-between">
                            <span>Dịch vụ (Rác + Net):</span>
                            <b className="text-slate-900">
                              {formatCurrency(c.result.data.tienRac + c.result.data.tienInternet)} đ
                            </b>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      <span className="block text-[11px] text-slate-500">Tổng tạm tính</span>
                      <span className="text-base font-extrabold text-primary tabular-nums">
                        {c.result?.isValid ? `${formatCurrency(c.result.data.tongTien)} đ` : "—"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleExpand(room.id)}
                        className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        {isExpanded ? "Thu gọn" : "Chi tiết / Sửa"}
                      </button>

                      {canSaveRow && (
                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() => handleSaveSingle(c)}
                          className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                        >
                          Lưu phòng
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Thanh tổng kết & Lưu hàng loạt (Sticky dưới cùng khi cuộn) */}
      <div className="sticky bottom-3 z-20 bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl p-4 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="text-sm text-slate-600 flex flex-wrap items-center gap-x-5 gap-y-1">
          <span>
            Tổng tạm tính:{" "}
            <b className="text-primary text-base tabular-nums">{formatCurrency(grandTotal)} đ</b>
          </span>
          <span>
            Thay đổi chưa lưu: <b className="text-slate-900 tabular-nums">{saveableItems.length} phòng</b>
          </span>
          {errorCount > 0 && (
            <span className="text-red-600 font-semibold">
              Cần kiểm tra lỗi: <b className="tabular-nums">{errorCount}</b>
            </span>
          )}
        </div>

        <Button
          onClick={handleSaveAll}
          variant="success"
          disabled={isProcessing || saveableItems.length === 0}
          className="w-full sm:w-auto"
        >
          {isProcessing
            ? "Đang lưu hóa đơn..."
            : saveableItems.length > 0
              ? `Lưu tất cả (${saveableItems.length} phòng)`
              : "Đã lưu hết thay đổi"}
        </Button>
      </div>
    </div>
  );
}

export default QuickGridBilling;
