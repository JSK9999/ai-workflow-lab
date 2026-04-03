import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Button } from "@exem-ui/react";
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
        ? "text-[var(--color-solid-accent-default)] border-b-2 border-[var(--color-solid-accent-default)]"
        : "text-[var(--color-text-secondary)] hover:text-[var(--color-solid-accent-default)]"
    }`;

  return (
    <div className="min-h-screen bg-[var(--color-background-secondary)]">
      <nav className="bg-white border-b border-[var(--color-border-primary)] px-6">
        <div className="mx-auto flex h-14 max-w-7xl items-center">
          <span className="mr-8 text-xl font-bold text-[var(--color-solid-accent-default)]">리조트 예약</span>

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
            <Button
              color="assistive"
              variant="contained"
              size="small"
              onClick={handleLogout}
            >
              로그아웃
            </Button>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-7xl p-6">
        <Outlet />
      </main>
    </div>
  );
}
