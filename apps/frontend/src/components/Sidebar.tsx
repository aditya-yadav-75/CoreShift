import {
  AlertTriangle,
  Calculator,
  GitCompare,
  Home,
  Landmark,
  Layers,
  LogOut,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: Home, end: true },
  { to: '/parallel-run', label: 'Parallel Run', icon: GitCompare },
  { to: '/accounts', label: 'Accounts', icon: Landmark },
  { to: '/qa', label: 'Quality Assurance', icon: ShieldCheck },
  { to: '/architecture', label: 'Architecture', icon: Layers },
  { to: '/estimation', label: 'Estimation', icon: Calculator },
  { to: '/risk-management', label: 'Risk Management', icon: AlertTriangle },
];

export function Sidebar() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <aside
      aria-label="Primary Navigation"
      className="w-[74px] shrink-0 cs-sidebar text-white rounded-[24px] py-6 flex flex-col items-center justify-between select-none"
    >
      {/* Top Brand Monogram */}
      <NavLink
        to="/"
        className="flex flex-col items-center gap-0.5 group focus:outline-none"
        title="CoreShift Overview"
      >
        <span className="text-[24px] font-extrabold tracking-tight leading-none text-white">
          CS<span className="text-[var(--accent)]">.</span>
        </span>
      </NavLink>

      {/* Center Vertical Navigation Icons */}
      <nav className="flex flex-col items-center gap-2.5 my-4">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            aria-label={label}
            className={({ isActive }) =>
              `relative group w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-150 ${
                isActive
                  ? 'bg-white/15 text-white shadow-inner'
                  : 'text-[#8A8A93] hover:text-white hover:bg-white/8'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon className="w-[19px] h-[19px]" strokeWidth={isActive ? 2.2 : 1.8} />
                {isActive && (
                  <span className="absolute -left-1 w-1 h-5 rounded-r-full bg-[var(--accent)]" />
                )}
                <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute left-[58px] z-50 whitespace-nowrap rounded-lg bg-[var(--bg-sidebar)] text-white text-xs font-medium px-2.5 py-1.5 shadow-lg border border-white/10">
                  {label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Bottom Settings (immediately above Logout) & Logout */}
      <div className="flex flex-col items-center gap-2">
        <NavLink
          to="/settings"
          aria-label="Settings"
          className={({ isActive }) =>
            `relative group w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-150 ${
              isActive
                ? 'bg-white/15 text-white shadow-inner'
                : 'text-[#8A8A93] hover:text-white hover:bg-white/8'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Settings className="w-[19px] h-[19px]" strokeWidth={isActive ? 2.2 : 1.8} />
              {isActive && (
                <span className="absolute -left-1 w-1 h-5 rounded-r-full bg-[var(--accent)]" />
              )}
              <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute left-[58px] z-50 whitespace-nowrap rounded-lg bg-[var(--bg-sidebar)] text-white text-xs font-medium px-2.5 py-1.5 shadow-lg border border-white/10">
                Settings
              </span>
            </>
          )}
        </NavLink>

        <button
          type="button"
          onClick={handleLogout}
          aria-label="Sign out"
          className="relative group w-11 h-11 rounded-xl flex items-center justify-center text-[#8A8A93] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <LogOut className="w-[19px] h-[19px]" strokeWidth={1.8} />
          <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute left-[58px] z-50 whitespace-nowrap rounded-lg bg-[var(--bg-sidebar)] text-white text-xs font-medium px-2.5 py-1.5 shadow-lg border border-white/10">
            Logout
          </span>
        </button>
      </div>
    </aside>
  );
}
