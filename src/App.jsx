import React from "react";
import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom";

import CreateBoardingHouse from "./pages/CreateBoardingHouse";
import BillingCalculator from "./pages/BillingCalculator";
import InvoiceManager from "./pages/InvoiceManager";
import ManageBoardingHouse from "./pages/ManageBoardingHouse";

function App() {
  return (
    <Router>
      <div className="container">
        <h1 className="mt-4 mb-4">QUẢN LÝ NHÀ TRỌ</h1>

        <nav className="mb-4">
          <Link to="/create-house" className="btn btn-outline-dark me-2">🏠 Tạo nhà trọ</Link>
          <Link to="/calculate" className="btn btn-outline-dark me-2">💰 Tính tiền</Link>
          <Link to="/invoices" className="btn btn-outline-dark me-2">📄 Quản lý hóa đơn</Link>
          <Link to="/manage" className="btn btn-outline-dark me-2">🛠 Quản lý nhà trọ & phòng</Link>
        </nav>

        <Routes>
          <Route path="/create-house" element={<CreateBoardingHouse />} />
          <Route path="/calculate" element={<BillingCalculator />} />
          <Route path="/invoices" element={<InvoiceManager />} />
          <Route path="/manage" element={<ManageBoardingHouse />} />
          <Route path="/" element={<InvoiceManager />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;