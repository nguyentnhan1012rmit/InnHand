import React from "react";
import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom";

import CreateBoardingHouse from "./CreateBoardingHouse";
import BillingCalculator from "./BillingCalculator";
import InvoiceManager from "./InvoiceManager";

function App() {
  return (
    <Router>
      <div className="container">
        <h1 className="mt-4 mb-4">QUẢN LÝ NHÀ TRỌ ONLINE</h1>

        {/* Tạm thời dùng nav đơn giản */}
        <nav className="mb-4">
          <Link to="/create-house" className="btn btn-outline-primary me-2">🏠 Tạo nhà trọ</Link>
          <Link to="/calculate" className="btn btn-outline-success me-2">💰 Tính tiền</Link>
          <Link to="/invoices" className="btn btn-outline-dark">📄 Quản lý hóa đơn</Link>
        </nav>

        <Routes>
          <Route path="/create-house" element={<CreateBoardingHouse />} />
          <Route path="/calculate" element={<BillingCalculator />} />
          <Route path="/invoices" element={<InvoiceManager />} />
          <Route path="/" element={<InvoiceManager />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
