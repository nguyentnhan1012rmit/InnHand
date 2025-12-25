import React, { useState, useRef, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, NavLink, useLocation, Navigate, Link } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { AuthProvider, useAuth } from "./context/AuthContext";

// Import Pages
import CreateBoardingHouse from "./pages/CreateBoardingHouse";
import BillingCalculator from "./pages/BillingCalculator";
import InvoiceManager from "./pages/InvoiceManager";
import ManageBoardingHouse from "./pages/ManageBoardingHouse";
import LandingPage from "./pages/LandingPage";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import Profile from "./pages/Profile";
import AdminDashboard from "./pages/AdminDashboard";

// --- Component bảo vệ Route: Phải đăng nhập ---
function PrivateRoute({ children }) {
  const { currentUser } = useAuth();
  return currentUser ? children : <Navigate to="/login" />;
}

// --- Component bảo vệ Route: PHẢI LÀ ADMIN ---
function AdminRoute({ children }) {
  const { currentUser } = useAuth();
  
  if (!currentUser) return <Navigate to="/login" />;
  
  // Nếu role không phải admin -> Đá về trang chủ
  if (currentUser.role !== 'admin') {
    return <Navigate to="/" />;
  }
  
  return children;
}

function Navigation() {
  const location = useLocation();
  const { currentUser, logout } = useAuth();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (location.pathname === "/login" || location.pathname === "/register" || location.pathname === "/forgot-password") {
    return null;
  }

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <NavLink to="/" className="text-xl font-bold text-indigo-700 uppercase tracking-wide flex items-center gap-2 hover:text-indigo-800 transition">
               <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 21v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21m0 0h4.5V3.545M12.75 21h7.5V10.75M2.25 21h1.5m18 0h-18M2.25 9l4.5-1.636M18.75 3l-1.5.545m0 6.205 3 1m1.5.5-1.5-.5M6.75 7.364V3h-3v18m3-13.636 10.5-3.819" />
              </svg>
              Quản Lý Nhà Trọ
            </NavLink>
          </div>

          <div className="hidden md:flex items-center space-x-1">
            <NavLink to="/create-house" className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : "nav-link-inactive"}`}>
              Tạo mới
            </NavLink>
            <NavLink to="/calculate" className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : "nav-link-inactive"}`}>
              Tính tiền
            </NavLink>
            <NavLink to="/invoices" className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : "nav-link-inactive"}`}>
              Hóa đơn
            </NavLink>
            <NavLink to="/manage" className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : "nav-link-inactive"}`}>
              Quản lý
            </NavLink>
          </div>

          <div className="flex items-center gap-3">
            {currentUser ? (
              <div className="relative" ref={dropdownRef}>
                <button 
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  className="flex items-center gap-2 focus:outline-none hover:bg-gray-50 px-3 py-2 rounded-lg transition"
                >
                  <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold border border-indigo-200">
                    {currentUser.displayName ? currentUser.displayName.charAt(0).toUpperCase() : (currentUser.email ? currentUser.email.charAt(0).toUpperCase() : "U")}
                  </div>
                  <span className="text-sm font-medium text-gray-700 hidden sm:block max-w-[150px] truncate">
                    {currentUser.displayName || currentUser.email}
                  </span>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {isDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-60 bg-white rounded-md shadow-lg border border-gray-100 py-1 ring-1 ring-black ring-opacity-5 z-50 animate-fade-in">
                    <div className="px-4 py-3 border-b border-gray-100">
                      <p className="text-xs text-gray-500 uppercase">Tài khoản</p>
                      <p className="text-sm font-bold text-gray-900 truncate">{currentUser.displayName || "Chưa đặt tên"}</p>
                      <p className="text-xs text-gray-400 truncate">{currentUser.email}</p>
                      {/* Hiển thị Role */}
                      <p className="text-[10px] uppercase font-bold text-indigo-600 mt-1 border border-indigo-100 bg-indigo-50 inline-block px-1 rounded">
                        {currentUser.role === 'admin' ? 'Quản trị viên' : 'Người dùng'}
                      </p>
                    </div>
                    
                    <Link 
                      to="/profile" 
                      onClick={() => setIsDropdownOpen(false)}
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                    >
                       <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                       Thông tin tài khoản
                    </Link>

                    {/* Link Admin: Hiện cho BẤT KỲ AI có role='admin' */}
                    {currentUser.role === 'admin' && (
                      <Link 
                        to="/admin" 
                        onClick={() => setIsDropdownOpen(false)}
                        className="block px-4 py-2 text-sm text-purple-700 bg-purple-50 hover:bg-purple-100 flex items-center gap-2 font-medium"
                      >
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                          </svg>
                         Trang Quản trị
                      </Link>
                    )}

                    <div className="border-t border-gray-100 mt-1">
                      <button
                        onClick={() => logout()}
                        className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                      >
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                          </svg>
                        Đăng xuất
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                 <NavLink to="/login" className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-indigo-600 transition">Đăng nhập</NavLink>
                 <NavLink to="/register" className="btn btn-primary">Đăng ký</NavLink>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-gray-50 font-sans text-gray-900 flex flex-col">
          <Navigation />
          <div className="flex-grow page-container py-0"> 
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />

              {/* Private Routes */}
              <Route path="/profile" element={<PrivateRoute><div className="py-8"><Profile /></div></PrivateRoute>} />
              
              {/* ADMIN ROUTE: Được bảo vệ bởi check role */}
              <Route path="/admin" element={<AdminRoute><div className="py-8"><AdminDashboard /></div></AdminRoute>} />
              
              <Route path="/create-house" element={<PrivateRoute><div className="py-8"><CreateBoardingHouse /></div></PrivateRoute>} />
              <Route path="/calculate" element={<PrivateRoute><div className="py-8"><BillingCalculator /></div></PrivateRoute>} />
              <Route path="/invoices" element={<PrivateRoute><div className="py-8"><InvoiceManager /></div></PrivateRoute>} />
              <Route path="/manage" element={<PrivateRoute><div className="py-8"><ManageBoardingHouse /></div></PrivateRoute>} />
            </Routes>
          </div>
          <ToastContainer position="top-right" autoClose={3000} hideProgressBar={false} />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;