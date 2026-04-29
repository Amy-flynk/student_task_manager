import { NavLink, useNavigate } from "react-router-dom";
import { logout } from "../services/authService";

const navLinkClass = ({ isActive }) =>
  [
    "rounded-md px-3 py-1.5 text-sm font-medium transition",
    isActive
      ? "bg-slate-100 text-slate-900"
      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
  ].join(" ");

export default function Navbar() {
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <header className="border-b border-slate-200 bg-white shadow-sm">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <span className="text-lg font-semibold tracking-tight text-slate-900">
          Student Task Manager
        </span>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <nav className="flex flex-wrap gap-1" aria-label="Main">
            <NavLink to="/dashboard" className={navLinkClass}>
              Dashboard
            </NavLink>
            <NavLink to="/courses" className={navLinkClass}>
              Courses
            </NavLink>
            <NavLink to="/assignments" className={navLinkClass}>
              Assignments
            </NavLink>
          </nav>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2"
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
