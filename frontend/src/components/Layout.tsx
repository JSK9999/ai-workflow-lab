import { NavLink, Outlet, useNavigate } from "react-router-dom";
import type { Employee } from "../api/types";

export default function Layout({ user, onLogout }: { user: Employee; onLogout: () => void }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    onLogout();
    navigate("/login");
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? "text-blue-600 border-b-2 border-blue-600"
        : "text-gray-600 hover:text-blue-600"
    }`;

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200 px-6">
        <div className="mx-auto flex h-14 max-w-7xl items-center">
          <span className="mr-8 text-xl font-bold text-blue-600">리조트 예약</span>

          <div className="flex items-center gap-1">
            <NavLink to="/" end className={navLinkClass}>
              배정 현황
            </NavLink>
            <NavLink to="/my-reservations" className={navLinkClass}>
              내 예약
            </NavLink>
            {user.isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                관리자
              </NavLink>
            )}
          </div>

          <div className="ml-auto flex items-center gap-3">
            <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-700">
              {user.name}
            </span>
            <button
              onClick={handleLogout}
              className="rounded-lg px-3 py-1.5 text-sm text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
            >
              로그아웃
            </button>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-7xl p-6">
        <Outlet />
      </main>
    </div>
  );
}
