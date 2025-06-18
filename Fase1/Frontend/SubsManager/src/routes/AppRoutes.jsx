import { Routes, Route } from "react-router-dom";
import Login from "../pages/Auth/Login";
import Register from "../pages/Auth/Register";
import UserManagement from "../pages/admin/UserManagement";
import AdminDashboard from "../pages/admin/Dashboard";
import UserDashboard from "../pages/user/Dashboard";
import ProtectedRoute from "../components/ProtectedRoute";
import AdminReports from "../pages/admin/AdminReports";
import UserServiceExplorer from "../pages/user/UserServiceExplorer";
import UserSubscriptionManager from "../pages/user/UserSubscriptionManager";
import UserPaymentMethods from "../pages/user/UserPaymentMethods";
import UserExpenseTracking from "../pages/user/UserExpenseTracking";
import Perfil from "../pages/user/Perfil";
import CompanyApproval from "../pages/admin/AcceptCompanys";
import ApprovedCompanies from "../pages/admin/SeeCompanies";


//companías
import CompanyDashboard from "../pages/companys/Dashboard";

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* ----------------------------------------------- Admin Routes */}

      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute role="admin">
            <AdminDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/companies/pending"
        element={
          <ProtectedRoute role="admin">
            <CompanyApproval />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/companies/approved"
        element={
          <ProtectedRoute role="admin">
            <ApprovedCompanies />
          </ProtectedRoute>
        }
      />

        <Route
        path="/admin/user-management"
        element={
          <ProtectedRoute role="admin">
            <UserManagement />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/reports"
        element={
          <ProtectedRoute role="admin">
            <AdminReports />
          </ProtectedRoute>
        }
      />

        {/* ----------------------------------------------- User Routes */}

      <Route
        path="/user/dashboard"
        element={
          <ProtectedRoute role="user">
            <UserDashboard />
          </ProtectedRoute>
        }
      />

        <Route
        path="/user/service-explorer"
        element={
          <ProtectedRoute role="user">
            <UserServiceExplorer />
          </ProtectedRoute>
        }
      />

      <Route
        path="/user/subscription"
        element={
          <ProtectedRoute role="user">
            <UserSubscriptionManager />
          </ProtectedRoute>
        }
      />

      <Route
        path="/user/payment-methods"
        element={
          <ProtectedRoute role="user">
            <UserPaymentMethods />
          </ProtectedRoute>
        }
      />

      <Route
        path="/user/expense-tracking"
        element={
          <ProtectedRoute role="user">
            <UserExpenseTracking />
          </ProtectedRoute>
        }
      />

      <Route
        path="/user/profile"
        element={
          <ProtectedRoute role="user">
            <Perfil />
          </ProtectedRoute>
        }
      />

      {/* ----------------------------------------------- Company Routes */}
      <Route
        path="/company/dashboard"
        element={
          <ProtectedRoute role="company">
            <CompanyDashboard />
          </ProtectedRoute>
        }
      />
      
    </Routes>
  );
}
