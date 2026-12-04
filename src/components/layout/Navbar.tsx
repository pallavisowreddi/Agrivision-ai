import { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { Leaf, Menu, X, Wifi, User, LogOut, LogIn, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface NavbarProps {
  demoMode?: boolean;
}

interface NavItem {
  label: string;
  to: string;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Home',            to: '/' },
  { label: 'Dashboard',       to: '/dashboard' },
  { label: 'Field Analysis',  to: '/field-analysis' },
  { label: 'Disease',         to: '/disease-detection' },
  { label: 'Yield',           to: '/yield-prediction' },
  { label: 'Health Map',      to: '/health-map' },
  { label: 'AI Assistant',    to: '/ai-assistant' },
  { label: 'Reports',         to: '/reports' },
];

function getLinkClass(isActive: boolean): string {
  const base =
    'relative text-sm font-medium transition-colors duration-200 whitespace-nowrap px-1 pb-0.5';
  if (isActive) {
    return `${base} text-[#43e5a5] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-[#43e5a5] after:rounded-full`;
  }
  return `${base} text-gray-300 hover:text-[#43e5a5]`;
}

export default function Navbar({ demoMode = false }: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [userDropdown, setUserDropdown] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const topOffset = demoMode ? 'top-[26px]' : 'top-0';

  const handleLogout = async () => {
    await logout();
    setUserDropdown(false);
    navigate('/');
  };

  const getInitials = (name?: string | null, uname?: string) => {
    if (name) {
      const parts = name.trim().split(' ');
      if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      return name.slice(0, 2).toUpperCase();
    }
    return (uname || 'US').slice(0, 2).toUpperCase();
  };

  return (
    <nav
      className={`fixed left-0 right-0 z-50 ${topOffset} h-16 flex items-center
        bg-[rgba(12,48,38,0.85)] backdrop-blur-md
        border-b border-[rgba(67,229,165,0.18)] shadow-lg`}
    >
      <div className="w-full max-w-[1440px] mx-auto px-4 md:px-6 flex items-center justify-between h-full">

        {/* ── Logo ── */}
        <NavLink
          to="/"
          className="flex items-center gap-2 flex-shrink-0 group"
          aria-label="AgriVision AI Home"
        >
          <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-[rgba(67,229,165,0.15)] border border-[rgba(67,229,165,0.35)] group-hover:bg-[rgba(67,229,165,0.25)] transition-colors">
            <Leaf size={18} className="text-[#43e5a5]" strokeWidth={2.2} />
          </span>
          <span className="font-bold text-lg tracking-tight text-white leading-none">
            Agri<span className="text-[#43e5a5]">Vision</span>{' '}
            <span className="text-[#43e5a5] font-extrabold">AI</span>
          </span>
        </NavLink>

        {/* ── Desktop Nav Links ── */}
        <div className="hidden xl:flex items-center gap-5 overflow-x-auto">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => getLinkClass(isActive)}
            >
              {item.label}
            </NavLink>
          ))}
        </div>

        {/* ── Right Side: AI Status & User Auth ── */}
        <div className="flex items-center gap-3">
          {/* AI Status Badge */}
          <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[rgba(67,229,165,0.1)] border border-[rgba(67,229,165,0.25)] select-none">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#43e5a5] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#43e5a5]" />
            </span>
            <Wifi size={12} className="text-[#43e5a5]" strokeWidth={2.5} />
            <span className="text-[11px] font-bold tracking-widest text-[#43e5a5] uppercase">
              AI ONLINE
            </span>
          </div>

          {/* User Auth Section */}
          {isAuthenticated && user ? (
            <div className="relative">
              <button
                onClick={() => setUserDropdown(!userDropdown)}
                className="flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-[rgba(67,229,165,0.12)] border border-[rgba(67,229,165,0.3)] hover:border-[#43e5a5] transition-all text-left"
              >
                <div className="w-7 h-7 rounded-full bg-[#10b981] text-[#03140e] font-bold text-xs flex items-center justify-center shadow-sm">
                  {getInitials(user.full_name, user.username)}
                </div>
                <div className="hidden md:block">
                  <p className="text-xs font-bold text-white leading-none truncate max-w-[100px]">
                    {user.full_name || user.username}
                  </p>
                  <p className="text-[10px] text-[#43e5a5] leading-none mt-0.5 truncate max-w-[100px]">
                    {user.role || 'Farm Manager'}
                  </p>
                </div>
              </button>

              {/* User Dropdown */}
              {userDropdown && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-[rgba(6,28,22,0.97)] backdrop-blur-xl border border-[rgba(67,229,165,0.3)] shadow-2xl p-2 z-50 animate-fadeIn">
                  <div className="px-3 py-2 border-b border-[rgba(67,229,165,0.15)] mb-1">
                    <p className="text-sm font-bold text-white truncate">{user.full_name || user.username}</p>
                    <p className="text-xs text-white/50 truncate">{user.email || `@${user.username}`}</p>
                    <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold bg-[#43e5a5]/15 text-[#43e5a5]">
                      {user.role || 'Farm Manager'}
                    </span>
                  </div>
                  <Link
                    to="/dashboard"
                    onClick={() => setUserDropdown(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-white hover:bg-[rgba(67,229,165,0.15)] transition-colors"
                  >
                    <User size={14} className="text-[#43e5a5]" />
                    <span>Farm Dashboard</span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-red-300 hover:bg-red-500/15 transition-colors text-left"
                  >
                    <LogOut size={14} className="text-red-400" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/login"
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-white/80 hover:text-[#43e5a5] hover:bg-[rgba(67,229,165,0.08)] transition-all flex items-center gap-1.5"
              >
                <LogIn size={13} className="text-[#43e5a5]" />
                <span>Sign In</span>
              </Link>
              <Link
                to="/signup"
                className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#43e5a5] text-[#03140e] hover:bg-[#7fffd4] transition-all flex items-center gap-1.5 shadow-sm"
              >
                <UserPlus size={13} />
                <span>Sign Up</span>
              </Link>
            </div>
          )}

          {/* Hamburger (mobile / tablet) */}
          <button
            className="xl:hidden flex items-center justify-center w-9 h-9 rounded-lg
              bg-[rgba(67,229,165,0.08)] border border-[rgba(67,229,165,0.2)]
              text-[#43e5a5] hover:bg-[rgba(67,229,165,0.18)] transition-colors"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* ── Mobile Dropdown Menu ── */}
      {menuOpen && (
        <div
          className="xl:hidden absolute top-full left-0 right-0
            bg-[rgba(3,20,14,0.98)] backdrop-blur-xl
            border-b border-[rgba(67,229,165,0.18)]
            shadow-2xl z-40 animate-fadeIn"
        >
          {/* User Info inside mobile menu */}
          <div className="px-5 pt-4 pb-3 flex items-center justify-between">
            {isAuthenticated && user ? (
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[#10b981] text-[#03140e] font-bold text-xs flex items-center justify-center">
                  {getInitials(user.full_name, user.username)}
                </div>
                <div>
                  <p className="text-xs font-bold text-white">{user.full_name || user.username}</p>
                  <p className="text-[10px] text-[#43e5a5]">{user.role || 'Farm Manager'}</p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 w-full">
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="flex-1 text-center py-2 rounded-xl text-xs font-semibold bg-[rgba(67,229,165,0.1)] border border-[rgba(67,229,165,0.25)] text-white"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setMenuOpen(false)}
                  className="flex-1 text-center py-2 rounded-xl text-xs font-bold bg-[#43e5a5] text-[#03140e]"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>

          <div className="h-px bg-[rgba(67,229,165,0.12)] mx-4" />
          
          <nav className="flex flex-col py-2">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `px-5 py-3 text-sm font-medium transition-colors duration-150 border-l-2 ${
                    isActive
                      ? 'text-[#43e5a5] border-[#43e5a5] bg-[rgba(67,229,165,0.08)]'
                      : 'text-gray-300 border-transparent hover:text-[#43e5a5] hover:bg-[rgba(67,229,165,0.05)]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}

            {isAuthenticated && (
              <button
                onClick={() => {
                  setMenuOpen(false);
                  handleLogout();
                }}
                className="px-5 py-3 text-left text-sm font-medium text-red-400 hover:bg-red-500/10 flex items-center gap-2"
              >
                <LogOut size={16} />
                <span>Sign Out</span>
              </button>
            )}
          </nav>
        </div>
      )}
    </nav>
  );
}
