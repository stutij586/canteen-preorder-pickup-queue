import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LayoutDashboard, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import BrandLogo from "../common/BrandLogo";

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardPath = user?.role === "staff" ? "/kitchen" : "/student";

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#333333] bg-[#101010]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" className="focus:outline-none">
          <BrandLogo showSubtitle />
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-8 md:flex">
          <a
            href="/#features"
            className="text-sm font-medium text-[#B3B3B3] transition-colors hover:text-[#FF7900]"
          >
            Features
          </a>
          <a
            href="/#how-it-works"
            className="text-sm font-medium text-[#B3B3B3] transition-colors hover:text-[#FF7900]"
          >
            How It Works
          </a>
          <a
            href="/#menu-preview"
            className="text-sm font-medium text-[#B3B3B3] transition-colors hover:text-[#FF7900]"
          >
            Menu Preview
          </a>
          <a
            href="/#benefits"
            className="text-sm font-medium text-[#B3B3B3] transition-colors hover:text-[#FF7900]"
          >
            Benefits
          </a>
        </nav>

        {/* Desktop Auth Actions */}
        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated && user ? (
            <>
              <Link to={dashboardPath} className="btn-primary py-2.5 text-xs sm:text-sm">
                <LayoutDashboard size={16} />
                {user.role === "staff" ? "Kitchen Dashboard" : "Student Portal"}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="btn-secondary py-2.5 text-xs sm:text-sm"
              >
                <LogOut size={16} />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-secondary py-2.5">
                Sign In
              </Link>
              <Link to="/register" className="btn-primary py-2.5">
                Order Now
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          aria-label="Toggle Menu"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-xl border border-[#333333] bg-[#181818] p-2 text-white md:hidden"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#333333] bg-[#181818] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <a
              href="/#features"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-[#B3B3B3] hover:bg-[#222222] hover:text-white"
            >
              Features
            </a>
            <a
              href="/#how-it-works"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-[#B3B3B3] hover:bg-[#222222] hover:text-white"
            >
              How It Works
            </a>
            <a
              href="/#menu-preview"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-[#B3B3B3] hover:bg-[#222222] hover:text-white"
            >
              Menu Preview
            </a>
            <a
              href="/#benefits"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-[#B3B3B3] hover:bg-[#222222] hover:text-white"
            >
              Benefits
            </a>
            <div className="mt-2 flex flex-col gap-2 border-t border-[#333333] pt-3">
              {isAuthenticated && user ? (
                <>
                  <Link
                    to={dashboardPath}
                    onClick={() => setMobileOpen(false)}
                    className="btn-primary w-full"
                  >
                    <LayoutDashboard size={16} />
                    {user.role === "staff" ? "Kitchen Dashboard" : "Student Portal"}
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="btn-secondary w-full"
                  >
                    <LogOut size={16} />
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="btn-secondary w-full"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="btn-primary w-full"
                  >
                    Order Now
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
