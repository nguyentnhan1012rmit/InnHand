import React, { useEffect, useState } from "react";
import { NavLink, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

function Sidebar() {
  const { currentUser, logout } = useAuth();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useEffect(() => {
    if (!isMobileOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setIsMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobileOpen]);

  const routes = [
    {
      path: "/dashboard",
      name: "Tổng quan",
      icon: "M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25",
    },
    {
      path: "/calculate",
      name: "Tính tiền phòng",
      icon: "M15.75 15.75V21m-7.5-5.25V21m3-12h.008v.008H11.25V8.25Zm0 3.75h.008v.008H11.25V12Zm0 3.75h.008v.008H11.25v-.008Zm0 3.75h.008v.008H11.25v-.008ZM7.5 8.25h.008v.008H7.5V8.25Zm0 3.75h.008v.008H7.5V12Zm0 3.75h.008v.008H7.5v-.008Zm0 3.75h.008v.008H7.5v-.008Zm7.5-11.25h.008v.008h-.008V8.25Zm0 3.75h.008v.008h-.008V12Zm0 3.75h.008v.008h-.008v-.008Zm0 3.75h.008v.008h-.008v-.008Z",
    },
    {
      path: "/invoices",
      name: "Lịch sử hóa đơn",
      icon: "M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z",
    },
    {
      path: "/manage",
      name: "Quản lý nhà trọ",
      icon: "M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 3.75h.008v.008h-.008v-.008Zm0 3h.008v.008h-.008v-.008Zm0 3h.008v.008h-.008v-.008Z",
    },
    {
      path: "/create-house",
      name: "Thêm nhà trọ",
      icon: "M12 4.5v15m7.5-7.5h-15",
    },
  ];

  return (
    <>
      {/* Mobile Topbar */}
      <div className="md:hidden fixed top-0 w-full bg-white/95 backdrop-blur-md border-b border-slate-200 z-50 px-4 h-16 flex justify-between items-center">
        <Link to="/" className="text-lg font-extrabold text-primary flex items-center gap-2">
          <span className="bg-primary/10 p-1.5 rounded-lg text-primary">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 21v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21m0 0h4.5V3.545M12.75 21h7.5V10.75M2.25 21h1.5m18 0h-18M2.25 9l4.5-1.636M18.75 3l-1.5.545m0 6.205 3 1m1.5.5-1.5-.5M6.75 7.364V3h-3v18m3-13.636 10.5-3.819" />
            </svg>
          </span>
          InnHand
        </Link>
        <button
          type="button"
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          aria-label={isMobileOpen ? "Đóng menu điều hướng" : "Mở menu điều hướng"}
          aria-expanded={isMobileOpen}
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center bg-slate-100 rounded-xl text-slate-700 cursor-pointer"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-6 h-6" aria-hidden="true">
            {isMobileOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
            )}
          </svg>
        </button>
      </div>

      {/* Sidebar */}
      <aside
        aria-label="Menu quản lý"
        className={`fixed inset-y-0 left-0 z-40 w-68 bg-white border-r border-slate-200 transform transition-transform duration-200 ease-out flex flex-col pt-16 md:pt-0 ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        } md:relative shrink-0`}
      >
        <div className="hidden md:flex h-16 items-center px-6 border-b border-slate-100">
          <Link to="/" className="text-xl font-extrabold text-primary flex items-center gap-2.5 hover:opacity-85 transition-opacity">
            <span className="bg-primary/10 p-1.5 rounded-xl text-primary">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 21v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21m0 0h4.5V3.545M12.75 21h7.5V10.75M2.25 21h1.5m18 0h-18M2.25 9l4.5-1.636M18.75 3l-1.5.545m0 6.205 3 1m1.5.5-1.5-.5M6.75 7.364V3h-3v18m3-13.636 10.5-3.819" />
              </svg>
            </span>
            <span className="tracking-tight">InnHand</span>
          </Link>
        </div>

        <nav aria-label="Điều hướng quản trị" className="flex-1 overflow-y-auto py-5 px-3.5 flex flex-col gap-1.5">
          {routes.map((route) => (
            <NavLink
              key={route.path}
              to={route.path}
              onClick={() => setIsMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  isActive
                    ? "bg-primary text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`
              }
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.6} stroke="currentColor" className="w-5 h-5 shrink-0" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d={route.icon} />
              </svg>
              {route.name}
            </NavLink>
          ))}

          {currentUser?.role === "admin" && (
            <div className="mt-auto pt-3 border-t border-slate-100">
              <NavLink
                to="/admin"
                onClick={() => setIsMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    isActive
                      ? "bg-purple-600 text-white shadow-xs"
                      : "text-purple-700 hover:bg-purple-50"
                  }`
                }
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.6} stroke="currentColor" className="w-5 h-5 shrink-0" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                Bảng Quản trị
              </NavLink>
            </div>
          )}
        </nav>

        {currentUser && (
          <div className="p-3.5 border-t border-slate-100">
            <div className="bg-slate-50 border border-slate-200/80 p-3 rounded-xl">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-full bg-slate-200 overflow-hidden flex items-center justify-center font-bold shrink-0 border border-white">
                  {currentUser.photoURL ? (
                    <img src={currentUser.photoURL} alt="Ảnh đại diện" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-primary text-white flex items-center justify-center text-sm">
                      {currentUser.displayName
                        ? currentUser.displayName.charAt(0).toUpperCase()
                        : currentUser.email
                          ? currentUser.email.charAt(0).toUpperCase()
                          : "U"}
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {currentUser.displayName || "Người dùng"}
                  </p>
                  <p className="text-xs text-slate-500 truncate">{currentUser.email}</p>
                </div>
              </div>

              <div className="flex gap-2">
                <Link
                  to="/profile"
                  onClick={() => setIsMobileOpen(false)}
                  className="flex-1 min-h-[38px] inline-flex items-center justify-center bg-white border border-slate-200 text-slate-700 text-xs font-semibold py-2 px-3 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  Cài đặt
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="flex-1 min-h-[38px] inline-flex items-center justify-center bg-red-50 border border-red-200 text-red-600 text-xs font-semibold py-2 px-3 rounded-lg hover:bg-red-100 transition-colors cursor-pointer"
                >
                  Đăng xuất
                </button>
              </div>
            </div>
          </div>
        )}
      </aside>

      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs z-30 md:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}
    </>
  );
}

export default Sidebar;
