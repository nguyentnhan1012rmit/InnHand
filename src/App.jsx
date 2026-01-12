import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { AuthProvider } from "./context/AuthContext";

// Components
import Navigation from "./components/layout/Navigation";
import PrivateRoute from "./components/routes/PrivateRoute";
import AdminRoute from "./components/routes/AdminRoute";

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