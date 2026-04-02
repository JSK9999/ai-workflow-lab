import { NavLink, Outlet, Navigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

const links = [
  { to: "/admin/allocations", label: "객실 배정" },
  { to: "/admin/lottery", label: "추첨 관리" },
  { to: "/admin/employees", label: "임직원 관리" },
  { to: "/admin/settlements", label: "정산 관리" },
];

const navStyle = (isActive: boolean): React.CSSProperties => ({
  display: "block", padding: "12px 20px", color: isActive ? "#1677ff" : "#333",
  background: isActive ? "#e6f4ff" : "transparent", textDecoration: "none",
  borderLeft: isActive ? "3px solid #1677ff" : "3px solid transparent",
  fontWeight: isActive ? 600 : 400, fontSize: 15,
});

export default function AdminLayout() {
  const { user, loading } = useAuth();

  if (loading) return <div style={{ padding: 40 }}>로딩 중...</div>;
  if (!user?.isAdmin) return <Navigate to="/login" replace />;

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <aside style={{ width: 220, background: "#fff", borderRight: "1px solid #e8e8e8", paddingTop: 20 }}>
        <h2 style={{ padding: "0 20px 16px", margin: 0, fontSize: 18, borderBottom: "1px solid #e8e8e8" }}>
          관리자
        </h2>
        <nav style={{ marginTop: 8 }}>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} style={({ isActive }) => navStyle(isActive)}>
              {l.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main style={{ flex: 1, background: "#f5f5f5", padding: 28 }}>
        <Outlet />
      </main>
    </div>
  );
}
