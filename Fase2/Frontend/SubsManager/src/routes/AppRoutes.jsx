import { Routes, Route, Router } from "react-router-dom";

// Basicas
import Login from "../pages/Auth/Login";
import Register from "../pages/Auth/Register";
import PasswordRecovery from "../pages/Auth/PasswordRecovery";
import ResetPassword from "../pages/Auth/ResetPassword";

import UserProfile from "../pages/user/UserProfile";
import UserManagement from "../pages/admin/UserManagement";
import AdminDashboard from "../pages/admin/Dashboard";
import UserDashboard from "../pages/user/Dashboard";
import ProtectedRoute from "../components/ProtectedRoute";
import AdminReports from "../pages/admin/AdminReports";
import UserJobOffers from "../pages/user/UserJobOffers";
import UserJobApplications from "../pages/user/UserJobApplications";
import CompanyApproval from "../pages/admin/AcceptCompanys";
import ApprovedCompanies from "../pages/admin/SeeCompanies";


//companías
import CompanyDashboard from "../pages/companys/Dashboard";
import CompanyApplicationsManagement from "../pages/companys/AplicationsManagment";
import CompanyAttendApplication from "../pages/companys/AttendApplication";
import CompanyPostJob from "../pages/companys/PostJob";
import CompanyJobHistory from "../pages/companys/JobHistory";
import CompanyProfile from "../pages/companys/UpdatePerfil";
import ManageJobs from "../pages/companys/ModifyJobs";
import UserCompanies from "../pages/user/UserCompanies";
import EdithProfileCompany from "../pages/admin/EdithProfileCompany";
import ViewProfileCompany from "../pages/admin/ViewProfileCompany";
import DownloaderReport from "../pages/admin/DownloaderReport";
import ReportUserCompany from "../pages/admin/ReportUserCompany";
import ReportCompanyUser from "../pages/admin/ReportCompanyUser";

export default function AppRoutes() {
    return (
        <Routes>
            <Route path="/" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/password-recovery" element={<PasswordRecovery />} />
            <Route path="/reset-password" element={<ResetPassword />} />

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

            {/* <Route
                path="/admin/editprofilecompany"
                element={
                    <ProtectedRoute role="admin">
                        <EdithProfileCompany />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/admin/viewprofilecompany"
                element={
                    <ProtectedRoute role="admin">
                        <ViewProfileCompany />
                    </ProtectedRoute>
                }
            /> */}

            <Route
                path="/admin/downloaderport"
                element={
                    <ProtectedRoute role="admin">
                        <DownloaderReport />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/admin/reportusercompany"
                element={
                    <ProtectedRoute role="admin">
                        <ReportUserCompany />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/admin/reportcompanyuser"
                element={
                    <ProtectedRoute role="admin">
                        <ReportCompanyUser />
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
                path="/user/job-offers"
                element={
                    <ProtectedRoute role="user">
                        <UserJobOffers />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/user/job-applications"
                element={
                    <ProtectedRoute role="user">
                        <UserJobApplications />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/user/profile"
                element={
                    <ProtectedRoute role="user">
                        <UserProfile />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/user/companies"
                element={
                    <ProtectedRoute role="user">
                        <UserCompanies />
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

            {/* Add more company routes as needed */}
            <Route
                path="/company/applicationsmanagment"
                element={
                    <ProtectedRoute role="company">
                        <CompanyApplicationsManagement />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/company/attendapplication"
                element={
                    <ProtectedRoute role="company">
                        <CompanyAttendApplication />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/company/joboffers"
                element={
                    <ProtectedRoute role="company">
                        <CompanyPostJob />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/company/jobhistory"
                element={
                    <ProtectedRoute role="company">
                        <CompanyJobHistory />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/company/profile"
                element={
                    <ProtectedRoute role="company">
                        <CompanyProfile />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/company/managejobs"
                element={
                    <ProtectedRoute role="company">
                        <ManageJobs />
                    </ProtectedRoute>
                }
            />


        </Routes>
    );
}
