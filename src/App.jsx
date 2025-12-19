import React from "react";
import { BrowserRouter as Router, Routes, Route, NavLink, useLocation, Navigate } from "react-router-dom";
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

// --- Component bảo vệ Route (Bắt buộc đăng nhập) ---
function PrivateRoute({ children }) {
  const { currentUser } = useAuth();
  // Nếu chưa đăng nhập, chuyển hướng về trang Login
  return currentUser ? children : <Navigate to="/login" />;
}

// --- Component Navbar (Hiển thị có điều kiện) ---
function Navigation() {
  const location = useLocation();
  const { currentUser, logout } = useAuth();

  // Ẩn Navbar hoàn toàn khi ở trang Login hoặc Register để giao diện sạch sẽ
  if (location.pathname === "/login" || location.pathname === "/register") {
    return null;
  }

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo / Home */}
          <div className="flex items-center">
            <NavLink to="/" className="text-xl font-bold text-indigo-700 uppercase tracking-wide flex items-center gap-2 hover:text-indigo-800 transition">
               <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 21v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21m0 0h4.5V3.545M12.75 21h7.5V10.75M2.25 21h1.5m18 0h-18M2.25 9l4.5-1.636M18.75 3l-1.5.545m0 6.205 3 1m1.5.5-1.5-.5M6.75 7.364V3h-3v18m3-13.636 10.5-3.819" />
              </svg>
              Quản Lý Nhà Trọ
            </NavLink>
          </div>

          {/* Desktop Menu (Chỉ hiện khi màn hình đủ rộng) */}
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

          {/* User Auth Actions (Góc phải) */}
          <div className="flex items-center gap-3">
            {currentUser ? (
              // Đã đăng nhập: Hiện Email + Nút đăng xuất
              <div className="flex items-center gap-4">
                <span className="text-sm font-medium text-gray-700 hidden sm:block">
                  {currentUser.email}
                </span>
                <button 
                  onClick={() => logout()}
                  className="px-4 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-md transition"
                >
                  Đăng xuất
                </button>
              </div>
            ) : (
              // Chưa đăng nhập: Hiện Đăng nhập / Đăng ký
              <div className="flex items-center gap-2">
                 <NavLink 
                    to="/login" 
                    className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-indigo-600 hover:bg-gray-50 rounded-md transition"
                 >
                   Đăng nhập
                 </NavLink>
                 <NavLink 
                    to="/register" 
                    className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-md shadow transition"
                 >
                   Đăng ký
                 </NavLink>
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

          {/* Main Content */}
          <div className="flex-grow page-container py-0"> 
            <Routes>
              {/* --- Public Routes --- */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* --- Private Routes (Cần đăng nhập) --- */}
              <Route 
                path="/create-house" 
                element={
                  <PrivateRoute>
                    <div className="py-8"><CreateBoardingHouse /></div>
                  </PrivateRoute>
                } 
              />
              <Route 
                path="/calculate" 
                element={
                  <PrivateRoute>
                    <div className="py-8"><BillingCalculator /></div>
                  </PrivateRoute>
                } 
              />
              <Route 
                path="/invoices" 
                element={
                  <PrivateRoute>
                    <div className="py-8"><InvoiceManager /></div>
                  </PrivateRoute>
                } 
              />
              <Route 
                path="/manage" 
                element={
                  <PrivateRoute>
                    <div className="py-8"><ManageBoardingHouse /></div>
                  </PrivateRoute>
                } 
              />
            </Routes>
          </div>

          <ToastContainer position="top-right" autoClose={3000} hideProgressBar={false} />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;