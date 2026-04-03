import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ToastProvider, Toaster } from "@exem-ui/react";
import { useAuth } from "./hooks/useAuth";
import Layout from "./components/Layout";
import LoginPage from "./pages/LoginPage";
import CalendarPage from "./pages/CalendarPage";
import MyReservationsPage from "./pages/MyReservationsPage";
import AdminLayout from "./pages/admin/AdminLayout";
import AllocationPage from "./pages/admin/AllocationPage";
import LotteryPage from "./pages/admin/LotteryPage";
import EmployeePage from "./pages/admin/EmployeePage";
import SettlementPage from "./pages/admin/SettlementPage";
import UsagePage from "./pages/admin/UsagePage";
import ResortPage from "./pages/admin/ResortPage";

function ProtectedLayout() {
  const { user, loading, logout } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-gray-500">
        로딩 중...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <Layout user={user} onLogout={logout} />;
}

function LoginRoute() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/" replace />;
  return <LoginPage />;
}

export default function App() {
  return (
    <ToastProvider position="top-center" duration={3000}>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginRoute />} />
        <Route element={<ProtectedLayout />}>
          <Route index element={<CalendarPage />} />
          <Route path="my-reservations" element={<MyReservationsPage />} />
          <Route path="admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="allocations" replace />} />
            <Route path="resorts" element={<ResortPage />} />
            <Route path="allocations" element={<AllocationPage />} />
            <Route path="lottery" element={<LotteryPage />} />
            <Route path="employees" element={<EmployeePage />} />
            <Route path="usage" element={<UsagePage />} />
            <Route path="settlements" element={<SettlementPage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
    <Toaster />
    </ToastProvider>
  );
}
