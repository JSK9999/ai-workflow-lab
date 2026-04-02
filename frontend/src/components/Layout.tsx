import { NavLink, Outlet, useNavigate } from "react-router-dom";
import type { Employee } from "../api/types";

const linkStyle = (isActive: boolean) => ({
  color: isActive ? "#1677ff" : "#fff",
  background: isActive ? "#fff" : "transparent",
  padding: "6px 16px",
  borderRadius: 4,
  textDecoration: "none",
  fontSize: 14,
  fontWeight: 500 as const,
});

export default function Layout({ user, onLogout }: { user: Employee; onLogout: () => void }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    onLogout();
    navigate("/login");
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f0f2f5" }}>
      <nav style={{ background: "#1677ff", padding: "0 24px", display: "flex", alignItems: "center", height: 48, gap: 12 }}>
        <span style={{ color: "#fff", fontWeight: 700, fontSize: 16, marginRight: 24 }}>리조트 예약</span>
        <NavLink to="/" end style={({ isActive }) => linkStyle(isActive)}>배정 현황</NavLink>
        <NavLink to="/my-reservations" style={({ isActive }) => linkStyle(isActive)}>내 예약</NavLink>
        {user.isAdmin && <NavLink to="/admin" style={({ isActive }) => linkStyle(isActive)}>관리자</NavLink>}
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ color: "rgba(255,255,255,0.85)", fontSize: 14 }}>{user.name}</span>
          <button onClick={handleLogout}
            style={{ background: "rgba(255,255,255,0.15)", color: "#fff", border: "none", borderRadius: 4, padding: "4px 12px", cursor: "pointer", fontSize: 13 }}>
            로그아웃
          </button>
        </div>
      </nav>
      <main style={{ padding: 24, maxWidth: 1200, margin: "0 auto" }}>
        <Outlet />
      </main>
    </div>
  );
}
