import React, { useMemo, useState } from "react";
import { formatCurrency } from "../../utils/formatters";
import { getRoomStatus } from "../../utils/billingLogic";

const STATUS_META = {
  occupied: {
    label: "Đang ở",
    badgeCls: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dotCls: "bg-emerald-500",
    cardBorder: "border-slate-200 hover:border-emerald-400",
  },
  vacant: {
    label: "Phòng trống",
    badgeCls: "bg-amber-50 text-amber-700 border-amber-200",
    dotCls: "bg-amber-500",
    cardBorder: "border-slate-200 hover:border-amber-400",
  },
  maintenance: {
    label: "Đang sửa",
    badgeCls: "bg-slate-100 text-slate-700 border-slate-300",
    dotCls: "bg-slate-500",
    cardBorder: "border-slate-200 hover:border-slate-400",
  },
};

function RoomList({ rooms, selectedRoomId, handleSelectRoom, onOpenAddRoom }) {
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const counts = useMemo(() => {
    let occupied = 0;
    let vacant = 0;
    let maintenance = 0;
    rooms.forEach((r) => {
      const st = getRoomStatus(r);
      if (st === "occupied") occupied += 1;
      else if (st === "maintenance") maintenance += 1;
      else vacant += 1;
    });
    return { all: rooms.length, occupied, vacant, maintenance };
  }, [rooms]);

  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = rooms.filter((r) => {
      const st = getRoomStatus(r);
      if (statusFilter !== "all" && st !== statusFilter) return false;
      if (q) {
        const matchRoom = String(r.soPhong || "").toLowerCase().includes(q);
        const matchTenant = String(r.tenKhach || "").toLowerCase().includes(q);
        const matchPhone = String(r.soDienThoai || "").toLowerCase().includes(q);
        return matchRoom || matchTenant || matchPhone;
      }
      return true;
    });

    return list.sort((a, b) =>
      String(a.soPhong).localeCompare(String(b.soPhong), undefined, {
        numeric: true,
        sensitivity: "base",
      })
    );
  }, [rooms, statusFilter, searchQuery]);

  const filterTabs = [
    { id: "all", label: `Tất cả (${counts.all})` },
    { id: "occupied", label: `Đang ở (${counts.occupied})` },
    { id: "vacant", label: `Phòng trống (${counts.vacant})` },
    ...(counts.maintenance > 0
      ? [{ id: "maintenance", label: `Đang sửa (${counts.maintenance})` }]
      : []),
  ];

  if (rooms.length === 0) {
    return (
      <div className="text-center py-14 px-4 bg-white rounded-2xl border border-dashed border-slate-300">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.3} stroke="currentColor" className="w-12 h-12 text-slate-300 mx-auto mb-3" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 21v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21m0 0h4.5V3.545M12.75 21h7.5V10.75M2.25 21h1.5m18 0h-18M2.25 9l4.5-1.636M18.75 3l-1.5.545m0 6.205 3 1m1.5.5-1.5-.5M6.75 7.364V3h-3v18m3-13.636 10.5-3.819" />
        </svg>
        <p className="text-sm font-medium text-slate-700 mb-3">
          Nhà trọ này chưa có phòng nào.
        </p>
        <button
          type="button"
          onClick={onOpenAddRoom}
          className="btn btn-success"
        >
          + Thêm phòng đầu tiên
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Thanh lọc trạng thái & tìm kiếm */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Lọc phòng theo trạng thái">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === tab.id
                  ? "bg-primary text-white shadow-xs"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-72">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm phòng, tên khách, SĐT..."
            aria-label="Tìm kiếm phòng hoặc khách thuê"
            className="w-full min-h-[42px] pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-light/25 focus:border-primary-light"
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

      {/* Lưới thẻ phòng (Bento Room Grid) */}
      {filteredRooms.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-slate-300 text-sm text-slate-500">
          Không tìm thấy phòng nào khớp bộ lọc hiện tại.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredRooms.map((room) => {
            const st = getRoomStatus(room);
            const meta = STATUS_META[st] || STATUS_META.vacant;
            const isSelected = selectedRoomId === room.id;

            return (
              <button
                key={room.id}
                type="button"
                onClick={() => handleSelectRoom(room.id)}
                aria-label={`Chỉnh sửa phòng ${room.soPhong}, ${meta.label}`}
                className={`group text-left bg-white rounded-2xl border p-4 shadow-xs transition-all flex flex-col justify-between gap-3.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-light ${
                  isSelected
                    ? "border-primary ring-2 ring-primary/15"
                    : meta.cardBorder
                }`}
              >
                <div className="w-full space-y-3">
                  {/* Header thẻ: Số phòng + Trạng thái */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center justify-center bg-primary/10 text-primary font-extrabold px-3 py-1 rounded-xl text-base tabular-nums">
                      P.{room.soPhong}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${meta.badgeCls}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${meta.dotCls}`} aria-hidden="true" />
                      {meta.label}
                    </span>
                  </div>

                  {/* Thông tin khách thuê */}
                  <div className="min-h-[42px]">
                    {room.tenKhach ? (
                      <>
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {room.tenKhach}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 tabular-nums truncate">
                          {room.soDienThoai ? room.soDienThoai : "Chưa lưu SĐT"}
                          {Number(room.soNguoi) > 0 ? ` · ${room.soNguoi} người` : ""}
                        </p>
                      </>
                    ) : (
                      <p className="text-sm text-slate-400 italic">Chưa có khách thuê</p>
                    )}
                  </div>

                  {/* Giá thuê */}
                  <div className="flex items-baseline justify-between pt-2 border-t border-slate-100">
                    <span className="text-xs text-slate-500">Giá phòng</span>
                    <span className="text-base font-extrabold text-slate-900 tabular-nums">
                      {formatCurrency(room.giaPhong || 0)} đ
                    </span>
                  </div>
                </div>

                {/* Footer chỉ số công tơ hiện tại */}
                <div className="w-full pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 tabular-nums">
                  <span title="Chỉ số điện hiện tại">
                    Điện: <b className="text-slate-800">{room.chiSoDienCu ?? 0}</b> kWh
                  </span>
                  <span title="Chỉ số nước hiện tại">
                    Nước: <b className="text-slate-800">{room.chiSoNuocCu ?? 0}</b> m³
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default RoomList;
