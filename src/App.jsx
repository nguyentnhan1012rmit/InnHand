import React from "react";
import { BrowserRouter as Router, Routes, Route, NavLink } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import CreateBoardingHouse from "./pages/CreateBoardingHouse";
import BillingCalculator from "./pages/BillingCalculator";
import InvoiceManager from "./pages/InvoiceManager";
import ManageBoardingHouse from "./pages/ManageBoardingHouse";

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gray-50 font-sans text-gray-900">
        {/* Navigation Bar */}
        <nav className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16">
              {/* Logo / Tên ứng dụng */}
              <div className="flex items-center">
                <span className="text-xl font-bold text-indigo-700 uppercase tracking-wide">
                  Quản Lý Nhà Trọ
                </span>
              </div>

              {/* Menu điều hướng */}
              <div className="flex items-center space-x-2 overflow-x-auto">
                <NavLink
                  to="/create-house"
                  className={({ isActive }) =>
                    `nav-link ${isActive ? "nav-link-active" : "nav-link-inactive"}`
                  }
                >
                  Tạo nhà trọ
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
        <div className="page-container py-8">
          <Routes>
            <Route path="/create-house" element={<CreateBoardingHouse />} />
            <Route path="/calculate" element={<BillingCalculator />} />
            <Route path="/invoices" element={<InvoiceManager />} />
            <Route path="/manage" element={<ManageBoardingHouse />} />
            <Route path="/" element={<InvoiceManager />} />
          </Routes>
        </div>

        <ToastContainer position="top-right" autoClose={3000} hideProgressBar={false} />
      </div>
    </Router>
  );
}

export default App;