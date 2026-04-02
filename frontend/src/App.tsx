import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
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

function ProtectedLayout() {
  const { user, loading, logout } = useAuth();
  if (loading) return <div style={{ padding: 40, textAlign: "center" }}>로딩 중...</div>;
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
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginRoute />} />
        <Route element={<ProtectedLayout />}>
          <Route index element={<CalendarPage />} />
          <Route path="my-reservations" element={<MyReservationsPage />} />
          <Route path="admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="allocations" replace />} />
            <Route path="allocations" element={<AllocationPage />} />
            <Route path="lottery" element={<LotteryPage />} />
            <Route path="employees" element={<EmployeePage />} />
            <Route path="settlements" element={<SettlementPage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
