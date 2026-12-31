import React, { useEffect, useMemo, useState } from "react";
import { db } from "../firebaseConfig";
import { collection, getDocs, query, where } from "firebase/firestore";
import { useAuth } from "../context/AuthContext";
import { formatCurrency } from "../utils/formatters";
import { Link } from "react-router-dom";
import Skeleton from "../components/ui/Skeleton";
import { useHouses } from "../hooks/useHouses";
import { getRoomStatus } from "../utils/billingLogic";

const buildLastSixMonths = (currentMonth, currentYear) => {
  const list = [];
  for (let offset = 5; offset >= 0; offset--) {
    const d = new Date(currentYear, currentMonth - 1 - offset, 1);
    list.push({
      thang: d.getMonth() + 1,
      nam: d.getFullYear(),
      label: `T${d.getMonth() + 1}/${String(d.getFullYear()).slice(-2)}`,
    });
  }
  return list;
};

const formatCompactVnd = (val) => {
  if (!val) return "0";
  if (val >= 1_000_000) {
    const tr = val / 1_000_000;
    return `${Number.isInteger(tr) ? tr : tr.toFixed(1)}tr`;
  }
  if (val >= 1_000) {
    return `${Math.round(val / 1_000)}k`;
  }
  return String(val);
};

function Dashboard() {
  const { currentUser } = useAuth();
  const { houses, loadingHouses } = useHouses();
  const [rooms, setRooms] = useState([]);
  const [recentYearBills, setRecentYearBills] = useState([]);
  const [loading, setLoading] = useState(true);

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const sixMonthBuckets = useMemo(
    () => buildLastSixMonths(currentMonth, currentYear),
    [currentMonth, currentYear]
  );

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!currentUser || loadingHouses) return;
      setLoading(true);
      try {
        const houseIds = houses.map((h) => h.id);
        if (houseIds.length === 0) {
          setRooms([]);
          setRecentYearBills([]);
          return;
        }

        const chunks = [];
        for (let i = 0; i < houseIds.length; i += 30) {
          chunks.push(houseIds.slice(i, i + 30));
        }

        const yearsNeeded = Array.from(new Set(sixMonthBuckets.map((b) => b.nam)));

        const [roomSnapshots, billSnapshots] = await Promise.all([
          Promise.all(
            chunks.map((chunk) =>
              getDocs(query(collection(db, "rooms"), where("houseId", "in", chunk)))
            )
          ),
          Promise.all(
            chunks.map((chunk) =>
              getDocs(
                query(
                  collection(db, "bills"),
                  where("houseId", "in", chunk),
                  where("nam", "in", yearsNeeded)
                )
              )
            )
          ),
        ]);

        const allRooms = roomSnapshots.flatMap((snap) =>
          snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        );
        const rawBills = billSnapshots.flatMap((snap) =>
          snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        );

        // Khử trùng lặp theo (roomId - tháng - năm), giữ bản mới nhất giống trang Lịch sử hóa đơn
        const latestMap = {};
        rawBills.forEach((b) => {
          const key = `${b.roomId}-${b.thang}-${b.nam}`;
          const cur = latestMap[key];
          const bTime = b.createdAt?.toDate?.() || 0;
          const cTime = cur?.createdAt?.toDate?.() || 0;
          if (!cur || bTime > cTime) {
            latestMap[key] = b;
          }
        });

        setRooms(allRooms);
        setRecentYearBills(Object.values(latestMap));
      } catch (error) {
        console.error("Lỗi tải dashboard:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, [currentUser, houses, loadingHouses, sixMonthBuckets]);

  const getHouseName = (houseId) =>
    houses.find((h) => h.id === houseId)?.tenNhaTro || "";

  // Phân tích phòng & tỷ lệ lấp đầy
  const occupancy = useMemo(() => {
    let occupied = 0;
    let vacant = 0;
    let maintenance = 0;
    rooms.forEach((r) => {
      const st = getRoomStatus(r);
      if (st === "occupied") occupied += 1;
      else if (st === "maintenance") maintenance += 1;
      else vacant += 1;
    });
    const total = rooms.length;
    const rate = total > 0 ? Math.round((occupied / total) * 100) : 0;
    return { total, occupied, vacant, maintenance, rate };
  }, [rooms]);

  // Hóa đơn tháng hiện tại & danh sách phòng chưa chốt sổ
  const currentMonthData = useMemo(() => {
    const bills = recentYearBills.filter(
      (b) => Number(b.thang) === currentMonth && Number(b.nam) === currentYear
    );
    const revenue = bills.reduce((sum, b) => sum + (Number(b.tongTien) || 0), 0);
    const billedRoomIds = new Set(bills.map((b) => b.roomId));
    const unbilledRooms = rooms
      .filter((r) => !billedRoomIds.has(r.id))
      .sort((a, b) =>
        String(a.soPhong).localeCompare(String(b.soPhong), undefined, { numeric: true })
      );

    const latestBills = [...bills].sort((a, b) => {
      const aTime = a.createdAt?.toDate?.() || new Date(0);
      const bTime = b.createdAt?.toDate?.() || new Date(0);
      return bTime - aTime;
    });

    const billedPercent =
      rooms.length > 0 ? Math.round(((rooms.length - unbilledRooms.length) / rooms.length) * 100) : 0;

    return {
      bills,
      revenue,
      recentBills: latestBills.slice(0, 6),
      unbilledRooms,
      billedCount: rooms.length - unbilledRooms.length,
      billedPercent,
    };
  }, [recentYearBills, rooms, currentMonth, currentYear]);

  // Doanh thu 6 tháng gần nhất
  const revenueSeries = useMemo(() => {
    const data = sixMonthBuckets.map((bucket) => {
      const monthTotal = recentYearBills
        .filter((b) => Number(b.thang) === bucket.thang && Number(b.nam) === bucket.nam)
        .reduce((sum, b) => sum + (Number(b.tongTien) || 0), 0);
      return { ...bucket, total: monthTotal };
    });
    const maxVal = Math.max(...data.map((d) => d.total), 1);
    return { data, maxVal };
  }, [sixMonthBuckets, recentYearBills]);

  if (loading || loadingHouses) {
    return <Skeleton.Page />;
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Xin chào, {currentUser?.displayName || currentUser?.email?.split("@")[0]}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tổng quan vận hành nhà trọ kỳ tháng {currentMonth}/{currentYear}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/calculate" className="btn btn-primary">
            Chốt điện nước tháng {currentMonth}
          </Link>
        </div>
      </div>

      {/* 4 Thẻ chỉ số chính */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Tổng số nhà trọ</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1.5 tabular-nums">
            {houses.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Quy mô {occupancy.total} phòng
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Tỷ lệ lấp đầy phòng</p>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1.5 tabular-nums">
            {occupancy.rate}%
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {occupancy.occupied} đang ở · {occupancy.vacant} phòng trống
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">
            Tiến độ lập hóa đơn T{currentMonth}
          </p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1.5 tabular-nums">
            {currentMonthData.billedCount}/{occupancy.total}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {currentMonthData.unbilledRooms.length === 0 && occupancy.total > 0
              ? "Đã chốt đủ tất cả phòng"
              : `Còn ${currentMonthData.unbilledRooms.length} phòng chưa chốt`}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">
            Tổng doanh thu T{currentMonth}/{currentYear}
          </p>
          <p className="text-2xl font-extrabold text-primary mt-1.5 tabular-nums">
            {formatCurrency(currentMonthData.revenue)} đ
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Từ {currentMonthData.bills.length} hóa đơn đã lập
          </p>
        </div>
      </div>

      {/* Hàng 2: Biểu đồ doanh thu 6 tháng + Tỷ lệ lấp đầy & Phòng chưa chốt */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Biểu đồ doanh thu 6 tháng */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-base font-bold text-slate-900">Biểu đồ doanh thu 6 tháng gần nhất</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tổng giá trị hóa đơn phát sinh theo từng kỳ (VNĐ)
              </p>
            </div>
          </div>

          <div
            className="grid grid-cols-6 gap-2 sm:gap-4 items-end h-52 pt-6 pb-2 px-1 border-b border-slate-100"
            role="img"
            aria-label="Biểu đồ cột doanh thu 6 tháng gần nhất"
          >
            {revenueSeries.data.map((item) => {
              const isCurrent = item.thang === currentMonth && item.nam === currentYear;
              const heightPct = item.total > 0 ? Math.max(8, Math.round((item.total / revenueSeries.maxVal) * 100)) : 3;
              return (
                <div key={item.label} className="flex flex-col items-center justify-end h-full gap-2 group">
                  <span
                    className={`text-[11px] font-semibold tabular-nums ${
                      isCurrent ? "text-primary font-bold" : "text-slate-500"
                    }`}
                    title={`${formatCurrency(item.total)} đ`}
                  >
                    {formatCompactVnd(item.total)}
                  </span>
                  <div className="w-full max-w-[48px] h-36 bg-slate-100 rounded-t-lg flex items-end overflow-hidden">
                    <div
                      className={`w-full rounded-t-lg transition-all duration-300 ${
                        isCurrent
                          ? "bg-primary"
                          : item.total > 0
                            ? "bg-primary-light/75 group-hover:bg-primary-light"
                            : "bg-slate-200"
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-6 gap-2 sm:gap-4 pt-2.5 text-center">
            {revenueSeries.data.map((item) => {
              const isCurrent = item.thang === currentMonth && item.nam === currentYear;
              return (
                <span
                  key={item.label}
                  className={`text-xs tabular-nums ${
                    isCurrent ? "font-bold text-primary" : "font-medium text-slate-500"
                  }`}
                >
                  {item.label}
                </span>
              );
            })}
          </div>
        </div>

        {/* Trạng thái phòng & Tiến độ chốt sổ */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-base font-bold text-slate-900">Tình trạng khai thác phòng</h2>
              <Link to="/manage" className="text-xs font-semibold text-primary hover:underline">
                Quản lý phòng
              </Link>
            </div>

            {occupancy.total > 0 ? (
              <>
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex mt-3">
                  {occupancy.occupied > 0 && (
                    <div
                      className="bg-emerald-500 h-full"
                      style={{ width: `${(occupancy.occupied / occupancy.total) * 100}%` }}
                      title={`Đang ở: ${occupancy.occupied}`}
                    />
                  )}
                  {occupancy.vacant > 0 && (
                    <div
                      className="bg-amber-400 h-full"
                      style={{ width: `${(occupancy.vacant / occupancy.total) * 100}%` }}
                      title={`Phòng trống: ${occupancy.vacant}`}
                    />
                  )}
                  {occupancy.maintenance > 0 && (
                    <div
                      className="bg-slate-400 h-full"
                      style={{ width: `${(occupancy.maintenance / occupancy.total) * 100}%` }}
                      title={`Đang sửa: ${occupancy.maintenance}`}
                    />
                  )}
                </div>

                <div className="flex flex-wrap gap-4 mt-3 text-xs text-slate-600 tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    Đang ở: <b className="text-slate-900">{occupancy.occupied}</b>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                    Trống: <b className="text-slate-900">{occupancy.vacant}</b>
                  </span>
                  {occupancy.maintenance > 0 && (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
                      Đang sửa: <b className="text-slate-900">{occupancy.maintenance}</b>
                    </span>
                  )}
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-500 mt-2">Chưa có dữ liệu phòng.</p>
            )}
          </div>

          <div className="pt-5 border-t border-slate-100">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-slate-900">
                Phòng chưa lập hóa đơn T{currentMonth}/{currentYear}
              </h3>
              <span className="text-xs font-semibold text-slate-500 tabular-nums">
                {currentMonthData.billedPercent}% hoàn tất
              </span>
            </div>

            {occupancy.total === 0 ? (
              <p className="text-xs text-slate-500">Hãy thêm nhà trọ để bắt đầu theo dõi.</p>
            ) : currentMonthData.unbilledRooms.length === 0 ? (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                Tất cả {occupancy.total} phòng đã được chốt chỉ số điện nước trong tháng {currentMonth}.
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {currentMonthData.unbilledRooms.slice(0, 12).map((r) => (
                    <span
                      key={r.id}
                      title={getHouseName(r.houseId)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold tabular-nums"
                    >
                      P.{r.soPhong}
                    </span>
                  ))}
                  {currentMonthData.unbilledRooms.length > 12 && (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 text-slate-500 text-xs font-medium">
                      +{currentMonthData.unbilledRooms.length - 12} phòng khác
                    </span>
                  )}
                </div>
                <Link
                  to="/calculate"
                  className="inline-flex items-center text-xs font-semibold text-primary hover:underline"
                >
                  Đi tới trang Tính tiền để chốt số
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Hàng 3: Thao tác nhanh + Hóa đơn gần nhất */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 mb-4">Lối tắt quản lý</h2>
          <div className="space-y-2.5">
            <Link
              to="/calculate"
              className="flex items-center gap-3 p-3 rounded-xl border border-slate-200/80 hover:border-primary/30 hover:bg-primary/5 transition-colors"
            >
              <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.6} stroke="currentColor" className="w-5 h-5" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 15.75V18m-7.5-6.75h.008v.008H8.25v-.008Zm0 2.25h.008v.008H8.25V13.5Zm0 2.25h.008v.008H8.25v-.008Zm0 2.25h.008v.008H8.25V18Zm2.498-6.75h.007v.008h-.007v-.008Zm0 2.25h.007v.008h-.007V13.5Zm0 2.25h.007v.008h-.007v-.008Zm0 2.25h.007v.008h-.007V18Zm2.504-6.75h.008v.008h-.008v-.008Zm0 2.25h.008v.008h-.008V13.5Zm0 2.25h.008v.008h-.008v-.008Zm0 2.25h.008v.008h-.008V18Zm2.498-6.75h.008v.008H15.75v-.008Zm0 2.25h.008v.008H15.75V13.5ZM8.25 6h7.5v2.25h-7.5V6ZM12 2.25c-1.892 0-3.758.11-5.593.322C5.307 2.7 4.5 3.65 4.5 4.757V19.5a2.25 2.25 0 0 0 2.25 2.25h10.5a2.25 2.25 0 0 0 2.25-2.25V4.757c0-1.108-.806-2.057-1.907-2.185A48.507 48.507 0 0 0 12 2.25Z" />
                </svg>
              </div>
              <div>
                <p className="font-semibold text-slate-900 text-sm">Tính tiền phòng</p>
                <p className="text-xs text-slate-500">Ghi chỉ số trực tiếp hoặc tải Excel</p>
              </div>
            </Link>

            <Link
              to="/invoices"
              className="flex items-center gap-3 p-3 rounded-xl border border-slate-200/80 hover:border-primary/30 hover:bg-primary/5 transition-colors"
            >
              <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600 shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.6} stroke="currentColor" className="w-5 h-5" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                </svg>
              </div>
              <div>
                <p className="font-semibold text-slate-900 text-sm">Lịch sử hóa đơn</p>
                <p className="text-xs text-slate-500">Xuất ảnh VietQR, ZIP và báo cáo Excel</p>
              </div>
            </Link>

            <Link
              to="/manage"
              className="flex items-center gap-3 p-3 rounded-xl border border-slate-200/80 hover:border-primary/30 hover:bg-primary/5 transition-colors"
            >
              <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.6} stroke="currentColor" className="w-5 h-5" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 21v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21m0 0h4.5V3.545M12.75 21h7.5V10.75M2.25 21h1.5m18 0h-18M2.25 9l4.5-1.636M18.75 3l-1.5.545m0 6.205 3 1m1.5.5-1.5-.5M6.75 7.364V3h-3v18m3-13.636 10.5-3.819" />
                </svg>
              </div>
              <div>
                <p className="font-semibold text-slate-900 text-sm">Quản lý phòng & Khách thuê</p>
                <p className="text-xs text-slate-500">Cập nhật khách ở, tiền cọc, đơn giá</p>
              </div>
            </Link>

            <Link
              to="/manage?tab=bank"
              className="flex items-center gap-3 p-3 rounded-xl border border-slate-200/80 hover:border-primary/30 hover:bg-primary/5 transition-colors"
            >
              <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600 shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.6} stroke="currentColor" className="w-5 h-5" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z" />
                </svg>
              </div>
              <div>
                <p className="font-semibold text-slate-900 text-sm">Cấu hình VietQR từng nhà trọ</p>
                <p className="text-xs text-slate-500">Thiết lập ngân hàng nhận tiền riêng cho mỗi nhà trọ</p>
              </div>
            </Link>
          </div>
        </div>

        {/* Hóa đơn mới lập trong tháng */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">
              Hóa đơn vừa lập (Tháng {currentMonth}/{currentYear})
            </h2>
            {currentMonthData.recentBills.length > 0 && (
              <Link to="/invoices" className="text-xs font-semibold text-primary hover:underline">
                Xem tất cả
              </Link>
            )}
          </div>

          {currentMonthData.recentBills.length > 0 ? (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="text-left pb-3">Nhà trọ</th>
                      <th className="text-center pb-3">Phòng</th>
                      <th className="text-right pb-3">Tiền phòng</th>
                      <th className="text-right pb-3">Điện + Nước</th>
                      <th className="text-right pb-3">Dịch vụ</th>
                      <th className="text-right pb-3">Tổng cộng</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {currentMonthData.recentBills.map((bill) => (
                      <tr key={bill.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 font-sans font-medium text-slate-800">
                          <div>{getHouseName(bill.houseId)}</div>
                          {bill.tenKhach && (
                            <div className="text-xs text-slate-400 font-normal">{bill.tenKhach}</div>
                          )}
                        </td>
                        <td className="py-3 text-center">
                          <span className="inline-block bg-primary/10 text-primary font-bold px-2.5 py-0.5 rounded-lg text-xs">
                            P.{bill.soPhong}
                          </span>
                        </td>
                        <td className="py-3 text-right text-slate-600">{formatCurrency(bill.tienPhong)}</td>
                        <td className="py-3 text-right text-slate-600">
                          {formatCurrency((Number(bill.tienDien) || 0) + (Number(bill.tienNuoc) || 0))}
                        </td>
                        <td className="py-3 text-right text-slate-600">
                          {formatCurrency((Number(bill.tienRac) || 0) + (Number(bill.tienInternet) || 0))}
                        </td>
                        <td className="py-3 text-right font-bold text-primary">
                          {formatCurrency(bill.tongTien)} đ
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="space-y-3 md:hidden">
                {currentMonthData.recentBills.map((bill) => (
                  <div
                    key={bill.id}
                    className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="inline-flex items-center justify-center bg-primary/10 text-primary font-bold px-2.5 py-1 rounded-lg text-xs tabular-nums shrink-0">
                        P.{bill.soPhong}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {getHouseName(bill.houseId)}
                        </p>
                        {bill.tenKhach && (
                          <p className="text-xs text-slate-500 truncate">{bill.tenKhach}</p>
                        )}
                      </div>
                    </div>
                    <span className="text-sm font-extrabold text-primary tabular-nums shrink-0">
                      {formatCurrency(bill.tongTien)} đ
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="text-center py-10 text-slate-500 border border-dashed border-slate-200 rounded-xl">
              <p className="text-sm">Chưa có hóa đơn nào được lập trong tháng {currentMonth}/{currentYear}.</p>
              <Link to="/calculate" className="text-primary text-sm font-semibold hover:underline mt-2 inline-block">
                Bắt đầu tính tiền tháng {currentMonth}
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
