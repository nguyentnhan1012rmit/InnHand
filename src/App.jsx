// src/App.jsx
import React from "react";
import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

// Import các trang từ thư mục pages (theo cấu trúc mới)
import CreateBoardingHouse from "./pages/CreateBoardingHouse";
import BillingCalculator from "./pages/BillingCalculator";
import InvoiceManager from "./pages/InvoiceManager";
import ManageBoardingHouse from "./pages/ManageBoardingHouse";

function App() {
  return (
    <Router>
      {/* Thêm class 'mx-auto' để căn giữa và 'p-4' để tạo khoảng cách lề */}
      <div className="container mx-auto p-4 max-w-6xl">
        <h1 className="text-3xl font-bold text-center mb-6 text-blue-700">QUẢN LÝ NHÀ TRỌ</h1>

        {/* Menu điều hướng được làm đẹp với Tailwind */}
        <nav className="flex flex-wrap justify-center gap-3 mb-6">
          <Link to="/create-house" className="px-4 py-2 border border-gray-600 rounded hover:bg-gray-100 transition">
            🏠 Tạo nhà trọ
          </Link>
          <Link to="/calculate" className="px-4 py-2 border border-gray-600 rounded hover:bg-gray-100 transition">
            💰 Tính tiền
          </Link>
          <Link to="/invoices" className="px-4 py-2 border border-gray-600 rounded hover:bg-gray-100 transition">
            📄 Quản lý hóa đơn
          </Link>
          <Link to="/manage" className="px-4 py-2 border border-gray-600 rounded hover:bg-gray-100 transition">
            🛠 Quản lý nhà & phòng
          </Link>
        </nav>

        <Routes>
          <Route path="/create-house" element={<CreateBoardingHouse />} />
          <Route path="/calculate" element={<BillingCalculator />} />
          <Route path="/invoices" element={<InvoiceManager />} />
          <Route path="/manage" element={<ManageBoardingHouse />} />
          <Route path="/" element={<InvoiceManager />} />
        </Routes>

        {/* Component hiển thị thông báo nằm ở đây */}
        <ToastContainer position="top-right" autoClose={3000} hideProgressBar={false} />
      </div>
    </Router>
  );
}

export default App;