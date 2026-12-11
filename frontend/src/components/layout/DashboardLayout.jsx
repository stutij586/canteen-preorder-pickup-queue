import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { LogOut, Menu, ShieldCheck, User as UserIcon, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import BrandLogo from "../common/BrandLogo";

export default function DashboardLayout({ title, subtitle, navItems = [], children }) {
  // title/subtitle are optional – child pages render their own headings when omitted
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#181818] p-5">
      <div>
        <div className="mb-8 flex items-center justify-between">
          <Link to="/" onClick={() => setSidebarOpen(false)}>
            <BrandLogo showSubtitle />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-[#B3B3B3] hover:bg-[#222222] hover:text-white lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-[#858585]">
          {user?.role === "staff" ? "Kitchen Operations" : "Student Workspace"}
        </p>

        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? "bg-[#FF7900] text-[#101010] shadow-orange-glow font-semibold"
                      : "text-[#B3B3B3] hover:bg-[#222222] hover:text-white"
                  }`
                }
              >
                <span className="flex items-center gap-3">
                  {Icon && <Icon size={18} />}
                  <span>{item.label}</span>
                </span>
                {item.badge && (
                  <span className="rounded-md bg-[#101010]/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-[#333333] pt-4">
        <div className="rounded-xl border border-[#333333] bg-[#222222] p-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FF7900]/15 text-[#FF7900]">
              {user?.role === "staff" ? <ShieldCheck size={18} /> : <UserIcon size={18} />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
              <p className="truncate text-xs text-[#858585]">{user?.email}</p>
            </div>
          </div>
          <div className="mt-2.5 flex items-center justify-between">
            <span className="inline-flex items-center rounded-md border border-[#FF7900]/30 bg-[#FF7900]/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#FF9A3C]">
              {user?.role === "staff" ? "Kitchen Staff" : "Student"}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E53935]/40 bg-[#E53935]/10 px-4 py-2.5 text-sm font-semibold text-[#E53935] transition-colors hover:bg-[#E53935] hover:text-white"
        >
          <LogOut size={16} />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#101010] text-white">
      {/* Desktop Sidebar */}
      <aside className="hidden w-72 shrink-0 border-r border-[#333333] lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-10 w-72 border-r border-[#333333]">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#333333] bg-[#101010]/90 px-4 py-4 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-[#333333] bg-[#181818] p-2 text-white lg:hidden"
            >
              <Menu size={20} />
            </button>
            {(title || subtitle) && (
              <div>
                {title && <h1 className="text-lg font-bold text-white sm:text-xl">{title}</h1>}
                {subtitle && <p className="text-xs text-[#B3B3B3] sm:text-sm">{subtitle}</p>}
              </div>
            )}
          </div>

          <Link
            to="/"
            className="rounded-lg border border-[#333333] bg-[#181818] px-3 py-1.5 text-xs font-medium text-[#B3B3B3] transition-colors hover:border-[#FF7900] hover:text-white"
          >
            Back to Home
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
