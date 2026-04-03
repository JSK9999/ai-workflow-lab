import { NavLink, Outlet, Navigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

const links = [
  { to: "/admin/resorts", label: "리조트 관리" },
  { to: "/admin/allocations", label: "객실 배정" },
  { to: "/admin/lottery", label: "추첨 관리" },
  { to: "/admin/employees", label: "임직원 관리" },
  { to: "/admin/usage", label: "이용 확인" },
  { to: "/admin/settlements", label: "정산 관리" },
];

export default function AdminLayout() {
  const { user, loading } = useAuth();

  if (loading) return <div className="p-10">로딩 중...</div>;
  if (!user?.isAdmin) return <Navigate to="/login" replace />;

  return (
    <div className="flex min-h-screen">
      <aside className="w-64 bg-white border-r border-[#e5e5e5] p-6">
        <h2 className="text-lg font-bold text-[#222222] mb-6">관리자</h2>
        <nav className="flex flex-col gap-1">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `block py-2.5 px-4 rounded-lg text-sm transition ${
                  isActive
                    ? "bg-[#e6f7ff] text-[#00a6f4] font-medium"
                    : "text-[#363636] hover:bg-[#fbfbfb]"
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="flex-1 bg-[#fbfbfb] p-8">
        <Outlet />
      </main>
    </div>
  );
}
