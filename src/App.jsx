import React from "react";
import { BrowserRouter as Router, Routes, Route, NavLink } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import CreateBoardingHouse from "./pages/CreateBoardingHouse";
import BillingCalculator from "./pages/BillingCalculator";
import InvoiceManager from "./pages/InvoiceManager";
import ManageBoardingHouse from "./pages/ManageBoardingHouse";
import LandingPage from "./pages/LandingPage"; // Import trang mới

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gray-50 font-sans text-gray-900">
        {/* Navigation Bar */}
        <nav className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16">
              {/* Logo / Tên ứng dụng -> Click về Trang chủ */}
              <div className="flex items-center">
                <NavLink to="/" className="text-xl font-bold text-indigo-700 uppercase tracking-wide flex items-center gap-2">
                   <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 21v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21m0 0h4.5V3.545M12.75 21h7.5V10.75M2.25 21h1.5m18 0h-18M2.25 9l4.5-1.636M18.75 3l-1.5.545m0 6.205 3 1m1.5.5-1.5-.5M6.75 7.364V3h-3v18m3-13.636 10.5-3.819" />
                  </svg>
                  Quản Lý Nhà Trọ
                </NavLink>
              </div>

              {/* Menu điều hướng */}
              <div className="flex items-center space-x-1 md:space-x-4">
                <NavLink
                  to="/create-house"
                  className={({ isActive }) =>
                    `nav-link ${isActive ? "nav-link-active" : "nav-link-inactive"}`
                  }
                >
                  Tạo mới
                </NavLink>
                <NavLink
                  to="/calculate"
                  className={({ isActive }) =>
                    `nav-link ${isActive ? "nav-link-active" : "nav-link-inactive"}`
                  }
                >
                  Tính tiền
                </NavLink>
                <NavLink
                  to="/invoices"
                  className={({ isActive }) =>
                    `nav-link ${isActive ? "nav-link-active" : "nav-link-inactive"}`
                  }
                >
                  Hóa đơn
                </NavLink>
                <NavLink
                  to="/manage"
                  className={({ isActive }) =>
                    `nav-link ${isActive ? "nav-link-active" : "nav-link-inactive"}`
                  }
                >
                  Quản lý
                </NavLink>
              </div>
            </div>
          </div>
        </nav>

        {/* Main Content Area */}
        <div className="page-container py-0"> {/* Bỏ padding mặc định ở đây để Landing Page full màn hình */}
          <Routes>
            <Route path="/" element={<LandingPage />} /> {/* Trang chủ là Landing Page */}
            <Route path="/create-house" element={<div className="py-8"><CreateBoardingHouse /></div>} />
            <Route path="/calculate" element={<div className="py-8"><BillingCalculator /></div>} />
            <Route path="/invoices" element={<div className="py-8"><InvoiceManager /></div>} />
            <Route path="/manage" element={<div className="py-8"><ManageBoardingHouse /></div>} />
          </Routes>
        </div>

        <ToastContainer position="top-right" autoClose={3000} hideProgressBar={false} />
      </div>
    </Router>
  );
}

export default App;