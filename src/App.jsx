import React, { Suspense, lazy } from "react";
import ErrorBoundary from "./components/ui/ErrorBoundary";
import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { AuthProvider } from "./context/AuthContext";

import Navigation from "./components/layout/Navigation";
import Sidebar from "./components/layout/Sidebar";
import PrivateRoute from "./components/routes/PrivateRoute";
import AdminRoute from "./components/routes/AdminRoute";
import Skeleton from "./components/ui/Skeleton";

const LandingPage = lazy(() => import("./pages/LandingPage"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Profile = lazy(() => import("./pages/Profile"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const CreateBoardingHouse = lazy(() => import("./pages/CreateBoardingHouse"));
const BillingCalculator = lazy(() => import("./pages/BillingCalculator"));
const InvoiceManager = lazy(() => import("./pages/InvoiceManager"));
const ManageBoardingHouse = lazy(() => import("./pages/ManageBoardingHouse"));

function Layout({ children }) {
  const location = useLocation();
  const isPublicPage = ["/", "/login", "/register", "/forgot-password"].includes(
    location.pathname
  );

  if (isPublicPage) {
    return (
      <div className="min-h-screen flex flex-col relative w-full">
        <a href="#main-content" className="skip-link">
          Chuyển tới nội dung chính
        </a>
        <Navigation />
        <main id="main-content" className="flex-grow flex flex-col w-full">
          {children}
        </main>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <a href="#main-content" className="skip-link">
        Chuyển tới nội dung chính
      </a>
      <Sidebar />
      <main
        id="main-content"
        className="flex-1 overflow-y-auto relative z-0 p-4 sm:p-6 lg:p-8 pt-20 md:pt-7 w-full"
      >
        <div className="max-w-[1400px] mx-auto w-full">{children}</div>
      </main>
    </div>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Router>
          <Layout>
            <Suspense fallback={<Skeleton.Page />}>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />

                <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
                <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
                <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
                <Route path="/create-house" element={<PrivateRoute><CreateBoardingHouse /></PrivateRoute>} />
                <Route path="/calculate" element={<PrivateRoute><BillingCalculator /></PrivateRoute>} />
                <Route path="/invoices" element={<PrivateRoute><InvoiceManager /></PrivateRoute>} />
                <Route path="/manage" element={<PrivateRoute><ManageBoardingHouse /></PrivateRoute>} />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </Layout>
          <ToastContainer
            position="top-right"
            autoClose={3000}
            hideProgressBar={false}
            toastClassName="!rounded-2xl shadow-lg border border-slate-200 bg-white text-slate-900"
          />
        </Router>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
