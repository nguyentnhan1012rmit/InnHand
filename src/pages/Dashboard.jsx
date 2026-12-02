import React, { useEffect, useState } from "react";
import { db } from "../firebaseConfig";
import { collection, getDocs, query, where, doc, updateDoc, Timestamp } from "firebase/firestore";
import { useAuth } from "../context/AuthContext";
import { formatCurrency } from "../utils/formatters";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import Skeleton from "../components/ui/Skeleton";
import { useHouses } from "../hooks/useHouses";

function Dashboard() {
  const { currentUser } = useAuth();
  const { houses, loadingHouses } = useHouses();
  const [stats, setStats] = useState({
    totalHouses: 0,
    totalRooms: 0,
    totalBillsThisMonth: 0,
    totalRevenueThisMonth: 0,
  });
  const [recentBills, setRecentBills] = useState([]);
  const [monthBills, setMonthBills] = useState([]);
  const [togglingId, setTogglingId] = useState(null);
  const [loading, setLoading] = useState(true);

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!currentUser || loadingHouses) return;
      setLoading(true);
      try {
        const houseIds = houses.map((h) => h.id);
        if (houseIds.length === 0) {
          setStats({
            totalHouses: 0,
            totalRooms: 0,
            totalBillsThisMonth: 0,
            totalRevenueThisMonth: 0,
          });
          setRecentBills([]);
          setMonthBills([]);
          return;
        }

        const chunks = [];
        for (let i = 0; i < houseIds.length; i += 30) {
          chunks.push(houseIds.slice(i, i + 30));
        }

        // Fetch rooms and this month's bills in parallel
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
                  where("thang", "==", currentMonth),
                  where("nam", "==", currentYear)
                )
              )
            )
          ),
        ]);

        const totalRooms = roomSnapshots.reduce((sum, snap) => sum + snap.size, 0);
        const allBills = billSnapshots.flatMap((snap) =>
          snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        );

        const totalRevenue = allBills.reduce((sum, b) => sum + (b.tongTien || 0), 0);

        setStats({
          totalHouses: houses.length,
          totalRooms,
          totalBillsThisMonth: allBills.length,
          totalRevenueThisMonth: totalRevenue,
        });

        // Show latest 5 bills
        allBills.sort((a, b) => {
          const aTime = a.createdAt?.toDate?.() || new Date(0);
          const bTime = b.createdAt?.toDate?.() || new Date(0);
          return bTime - aTime;
        });
        setRecentBills(allBills.slice(0, 5));
        setMonthBills(allBills);
      } catch (error) {
        console.error("Lỗi tải dashboard:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, [currentUser, houses, loadingHouses, currentMonth, currentYear]);

  const getHouseName = (houseId) => houses.find((h) => h.id === houseId)?.tenNhaTro || "";

  // Thống kê thu tiền tháng hiện tại
  const paidAmount = monthBills.reduce((sum, b) => sum + (b.status === "paid" ? Number(b.tongTien) || 0 : 0), 0);
  const unpaidAmount = stats.totalRevenueThisMonth - paidAmount;
  const paidPercent = stats.totalRevenueThisMonth > 0 ? Math.round((paidAmount / stats.totalRevenueThisMonth) * 100) : 0;

  const handleToggleStatus = async (bill) => {
    if (togglingId) return;
    const nextStatus = bill.status === "paid" ? "unpaid" : "paid";
    const paidAt = nextStatus === "paid" ? Timestamp.now() : null;
    setTogglingId(bill.id);
    try {
      await updateDoc(doc(db, "bills", bill.id), { status: nextStatus, paidAt });
      const patch = (b) => (b.id === bill.id ? { ...b, status: nextStatus, paidAt } : b);
      setRecentBills((prev) => prev.map(patch));
      setMonthBills((prev) => prev.map(patch));
      toast.success(nextStatus === "paid" ? `Phòng ${bill.soPhong}: Đã thu tiền` : `Phòng ${bill.soPhong}: Chuyển về Chưa thu`);
    } catch (error) {
      console.error("Lỗi cập nhật trạng thái:", error);
      toast.error("Không thể cập nhật trạng thái thanh toán.");
    } finally {
      setTogglingId(null);
    }
  };

  const statCards = [
    {
      label: "Nhà trọ",
      value: stats.totalHouses,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-7 h-7">
          <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
        </svg>
      ),
      color: "from-blue-500 to-blue-600",
      bgLight: "bg-blue-50",
      textColor: "text-blue-600",
    },
    {
      label: "Tổng phòng",
      value: stats.totalRooms,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-7 h-7">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21" />
        </svg>
      ),
      color: "from-emerald-500 to-emerald-600",
      bgLight: "bg-emerald-50",
      textColor: "text-emerald-600",
    },
    {
      label: `Hóa đơn T${currentMonth}`,
      value: stats.totalBillsThisMonth,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-7 h-7">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
        </svg>
      ),
      color: "from-violet-500 to-violet-600",
      bgLight: "bg-violet-50",
      textColor: "text-violet-600",
    },
    {
      label: `Doanh thu T${currentMonth}`,
      value: formatCurrency(stats.totalRevenueThisMonth),
      suffix: "đ",
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-7 h-7">
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 0 0-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 0 1-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 0 0 3 15h-.75M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm3 0h.008v.008H18V10.5Zm-12 0h.008v.008H6V10.5Z" />
        </svg>
      ),
      color: "from-amber-500 to-amber-600",
      bgLight: "bg-amber-50",
      textColor: "text-amber-600",
    },
  ];

  if (loading) {
    return (
      <Skeleton.Page />
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-7 h-7 text-primary">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.05 4.575a1.575 1.575 0 1 0-3.15 0v3.026a5.978 5.978 0 0 0-1.083.862L2.94 7.39a1.575 1.575 0 1 0-1.575 2.728l2.878 1.073a5.978 5.978 0 0 0 0 1.618l-2.878 1.073a1.575 1.575 0 1 0 1.575 2.728l2.877-1.073a5.978 5.978 0 0 0 1.083.862v3.026a1.575 1.575 0 0 0 3.15 0v-3.026a5.978 5.978 0 0 0 1.083-.862l2.877 1.073a1.575 1.575 0 0 0 1.575-2.728l-2.878-1.073a5.978 5.978 0 0 0 0-1.618l2.878-1.073a1.575 1.575 0 1 0-1.575-2.728l-2.877 1.073a5.978 5.978 0 0 0-1.083-.862V4.575ZM8.475 12a3.525 3.525 0 1 1 7.05 0 3.525 3.525 0 0 1-7.05 0Z" />
          </svg>
          Xin chào, {currentUser?.displayName || currentUser?.email?.split("@")[0]}
        </h1>
        <p className="text-gray-500 mt-1">Tổng quan nhà trọ tháng {currentMonth}/{currentYear}</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {statCards.map((card, idx) => (
          <div key={idx} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <div className={`w-12 h-12 ${card.bgLight} rounded-xl flex items-center justify-center ${card.textColor}`}>
                {card.icon}
              </div>
            </div>
            <p className="text-sm font-medium text-gray-500">{card.label}</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{card.value}</p>
          </div>
        ))}
      </div>

      {/* Tiến độ thu tiền */}
      {stats.totalBillsThisMonth > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
            <div>
              <p className="text-sm font-bold text-gray-800">Tiến độ thu tiền T{currentMonth}/{currentYear}</p>
              <p className="text-xs text-gray-500">Đã thu {formatCurrency(paidAmount)} / {formatCurrency(stats.totalRevenueThisMonth)} đ</p>
            </div>
            <div className="flex gap-4 text-sm tabular-nums">
              <span className="text-emerald-700 font-bold">Đã thu: {formatCurrency(paidAmount)} đ</span>
              <span className="text-amber-700 font-bold">Còn nợ: {formatCurrency(unpaidAmount)} đ</span>
            </div>
          </div>
          <div className="w-full h-2.5 bg-amber-100 rounded-full overflow-hidden" role="progressbar" aria-valuenow={paidPercent} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${paidPercent}%` }} />
          </div>
        </div>
      )}

      {/* Quick Actions + Recent Bills */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-amber-500">
              <path strokeLinecap="round" strokeLinejoin="round" d="m3.75 13.5 10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75Z" />
            </svg>
            Thao tác nhanh
          </h3>
          <div className="space-y-3">
            <Link to="/calculate" className="flex items-center gap-3 p-3 rounded-xl bg-primary/5 hover:bg-primary/10 transition-colors group">
              <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 15.75V18m-7.5-6.75h.008v.008H8.25v-.008Zm0 2.25h.008v.008H8.25V13.5Zm0 2.25h.008v.008H8.25v-.008Zm0 2.25h.008v.008H8.25V18Zm2.498-6.75h.007v.008h-.007v-.008Zm0 2.25h.007v.008h-.007V13.5Zm0 2.25h.007v.008h-.007v-.008Zm0 2.25h.007v.008h-.007V18Zm2.504-6.75h.008v.008h-.008v-.008Zm0 2.25h.008v.008h-.008V13.5Zm0 2.25h.008v.008h-.008v-.008Zm0 2.25h.008v.008h-.008V18Zm2.498-6.75h.008v.008H15.75v-.008Zm0 2.25h.008v.008H15.75V13.5ZM8.25 6h7.5v2.25h-7.5V6ZM12 2.25c-1.892 0-3.758.11-5.593.322C5.307 2.7 4.5 3.65 4.5 4.757V19.5a2.25 2.25 0 0 0 2.25 2.25h10.5a2.25 2.25 0 0 0 2.25-2.25V4.757c0-1.108-.806-2.057-1.907-2.185A48.507 48.507 0 0 0 12 2.25Z" />
                </svg>
              </div>
              <div>
                <p className="font-semibold text-gray-800 text-sm">Tính tiền</p>
                <p className="text-xs text-gray-500">Nhập chỉ số & tạo hóa đơn</p>
              </div>
            </Link>

            <Link to="/invoices" className="flex items-center gap-3 p-3 rounded-xl bg-violet-50 hover:bg-violet-100 transition-colors group">
              <div className="w-10 h-10 bg-violet-100 rounded-lg flex items-center justify-center text-violet-600 group-hover:bg-violet-600 group-hover:text-white transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                </svg>
              </div>
              <div>
                <p className="font-semibold text-gray-800 text-sm">Lịch sử hóa đơn</p>
                <p className="text-xs text-gray-500">Xem, xuất & in hóa đơn</p>
              </div>
            </Link>

            <Link to="/manage" className="flex items-center gap-3 p-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 transition-colors group">
              <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75" />
                </svg>
              </div>
              <div>
                <p className="font-semibold text-gray-800 text-sm">Quản lý nhà trọ</p>
                <p className="text-xs text-gray-500">Chỉnh sửa phòng & cài đặt</p>
              </div>
            </Link>

            <Link to="/create-house" className="flex items-center gap-3 p-3 rounded-xl bg-amber-50 hover:bg-amber-100 transition-colors group">
              <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center text-amber-600 group-hover:bg-amber-600 group-hover:text-white transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
              </div>
              <div>
                <p className="font-semibold text-gray-800 text-sm">Thêm nhà trọ</p>
                <p className="text-xs text-gray-500">Tạo nhà trọ mới</p>
              </div>
            </Link>
          </div>
        </div>

        {/* Recent Bills */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-violet-500">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0ZM3.75 12h.007v.008H3.75V12Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm-.375 5.25h.007v.008H3.75v-.008Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
            </svg>
            Hóa đơn gần nhất (T{currentMonth})
          </h3>
          {recentBills.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="text-left text-xs font-bold text-gray-500 uppercase pb-3">Nhà trọ</th>
                    <th className="text-center text-xs font-bold text-gray-500 uppercase pb-3">Phòng</th>
                    <th className="text-right text-xs font-bold text-gray-500 uppercase pb-3">Tiền phòng</th>
                    <th className="text-right text-xs font-bold text-gray-500 uppercase pb-3">Điện</th>
                    <th className="text-right text-xs font-bold text-gray-500 uppercase pb-3">Nước</th>
                    <th className="text-right text-xs font-bold text-gray-500 uppercase pb-3">Dịch vụ</th>
                    <th className="text-right text-xs font-bold text-gray-500 uppercase pb-3 font-extrabold">Tổng</th>
                    <th className="text-center text-xs font-bold text-gray-500 uppercase pb-3">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {recentBills.map((bill) => (
                    <tr key={bill.id} className="hover:bg-gray-50 transition">
                      <td className="py-3 text-sm text-gray-700 font-medium">{getHouseName(bill.houseId)}</td>
                      <td className="py-3 text-center">
                        <span className="inline-block bg-primary/5 text-primary font-bold px-2.5 py-0.5 rounded-lg text-sm border border-primary/10">
                          {bill.soPhong}
                        </span>
                      </td>
                      <td className="py-3 text-sm text-right text-gray-600">{formatCurrency(bill.tienPhong)}</td>
                      <td className="py-3 text-sm text-right text-gray-600">{formatCurrency(bill.tienDien)}</td>
                      <td className="py-3 text-sm text-right text-gray-600">{formatCurrency(bill.tienNuoc)}</td>
                      <td className="py-3 text-sm text-right text-gray-600">{formatCurrency((bill.tienRac || 0) + (bill.tienInternet || 0))}</td>
                      <td className="py-3 text-sm text-right font-bold text-primary-dark tabular-nums">{formatCurrency(bill.tongTien)}</td>
                      <td className="py-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(bill)}
                          disabled={togglingId === bill.id}
                          aria-label={`Đổi trạng thái thanh toán phòng ${bill.soPhong}`}
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border transition disabled:opacity-50 ${bill.status === "paid"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                            : "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"}`}
                        >
                          {bill.status === "paid" ? "Đã thu" : "Chưa thu"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400">
              <p className="text-sm">Chưa có hóa đơn nào trong tháng {currentMonth}.</p>
              <Link to="/calculate" className="text-primary text-sm font-medium hover:underline mt-2 inline-block">
                → Tạo hóa đơn ngay
              </Link>
            </div>
          )}
          {recentBills.length > 0 && (
            <div className="mt-4 text-center">
              <Link to="/invoices" className="text-primary text-sm font-medium hover:underline">
                Xem tất cả hóa đơn →
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
