import React, { useState, useRef, useEffect } from "react";
import { NavLink, useLocation, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

function Navigation() {
  const location = useLocation();
  const { currentUser, logout } = useAuth();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    }
    function handleEscape(event) {
      if (event.key === "Escape") {
        setIsDropdownOpen(false);
        setIsMobileMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsDropdownOpen(false);
  }, [location.pathname]);

  if (
    location.pathname === "/login" ||
    location.pathname === "/register" ||
    location.pathname === "/forgot-password"
  ) {
    return null;
  }

  const navLinks = currentUser
    ? [
        { to: "/dashboard", label: "Tổng quan" },
        { to: "/calculate", label: "Tính tiền" },
        { to: "/invoices", label: "Hóa đơn" },
        { to: "/manage", label: "Quản lý phòng" },
      ]
    : [
        { to: "/calculate", label: "Tính tiền" },
        { to: "/invoices", label: "Hóa đơn" },
        { to: "/manage", label: "Quản lý phòng" },
      ];

  return (
    <nav
      aria-label="Điều hướng chính"
      className="bg-white/90 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50"
    >
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <NavLink
              to="/"
              className="text-xl font-extrabold text-primary tracking-tight flex items-center gap-2 hover:text-primary-dark transition-colors"
            >
              <span className="bg-primary/10 p-1.5 rounded-lg text-primary">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 21v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21m0 0h4.5V3.545M12.75 21h7.5V10.75M2.25 21h1.5m18 0h-18M2.25 9l4.5-1.636M18.75 3l-1.5.545m0 6.205 3 1m1.5.5-1.5-.5M6.75 7.364V3h-3v18m3-13.636 10.5-3.819" />
                </svg>
              </span>
              InnHand
            </NavLink>
          </div>

          {/* Desktop Nav Links */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `nav-link ${isActive ? "nav-link-active" : "nav-link-inactive"}`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            {currentUser ? (
              <>
                <Link
                  to="/dashboard"
                  className="hidden sm:inline-flex items-center min-h-[40px] px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-dark transition-colors"
                >
                  Bảng điều khiển
                </Link>

                <div className="relative" ref={dropdownRef}>
                  <button
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded={isDropdownOpen}
                    aria-label="Mở menu tài khoản"
                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                    className="flex items-center gap-2 min-h-[44px] hover:bg-slate-100 px-2.5 py-1.5 rounded-xl transition cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold border border-primary/20 overflow-hidden shrink-0">
                      {currentUser.photoURL ? (
                        <img
                          src={currentUser.photoURL}
                          alt="Ảnh đại diện"
                          className="w-full h-full object-cover"
                        />
                      ) : currentUser.displayName ? (
                        currentUser.displayName.charAt(0).toUpperCase()
                      ) : currentUser.email ? (
                        currentUser.email.charAt(0).toUpperCase()
                      ) : (
                        "U"
                      )}
                    </div>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {isDropdownOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-xl border border-slate-200 py-1.5 z-50 animate-fade-in"
                    >
                      <div className="px-4 py-3 border-b border-slate-100">
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {currentUser.displayName || "Chủ nhà trọ"}
                        </p>
                        <p className="text-xs text-slate-500 truncate">{currentUser.email}</p>
                      </div>

                      <Link
                        to="/dashboard"
                        role="menuitem"
                        onClick={() => setIsDropdownOpen(false)}
                        className="px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                      >
                        Tổng quan hệ thống
                      </Link>

                      <Link
                        to="/profile"
                        role="menuitem"
                        onClick={() => setIsDropdownOpen(false)}
                        className="px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                      >
                        Thiết lập tài khoản & VietQR
                      </Link>

                      {currentUser.role === "admin" && (
                        <Link
                          to="/admin"
                          role="menuitem"
                          onClick={() => setIsDropdownOpen(false)}
                          className="px-4 py-2.5 text-sm text-purple-700 bg-purple-50 hover:bg-purple-100 flex items-center gap-2.5 font-semibold"
                        >
                          Trang Quản trị
                        </Link>
                      )}

                      <div className="border-t border-slate-100 mt-1 pt-1">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => logout()}
                          className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2.5 font-medium cursor-pointer"
                        >
                          Đăng xuất
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <NavLink
                  to="/login"
                  className="min-h-[40px] inline-flex items-center px-4 py-2 text-sm font-semibold text-slate-700 hover:text-primary transition hidden sm:inline-flex"
                >
                  Đăng nhập
                </NavLink>
                <NavLink to="/register" className="btn btn-primary !min-h-[40px] !py-2">
                  Đăng ký miễn phí
                </NavLink>
              </div>
            )}

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              aria-label={isMobileMenuOpen ? "Đóng menu" : "Mở menu điều hướng"}
              aria-expanded={isMobileMenuOpen}
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-6 h-6" aria-hidden="true">
                {isMobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-slate-100 bg-white animate-fade-in">
          <div className="px-4 py-3 space-y-1">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `block px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-slate-700 hover:bg-slate-50"
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            {!currentUser && (
              <NavLink
                to="/login"
                className="block px-4 py-3 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:hidden"
              >
                Đăng nhập
              </NavLink>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}

export default Navigation;
