import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, ChefHat, Eye, EyeOff, GraduationCap, Lock, Mail } from "lucide-react";
import Navbar from "../components/layout/Navbar";
import ErrorMessage from "../components/common/ErrorMessage";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(user.role === "staff" ? "/kitchen" : "/student", { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter both your email address and password.");
      return;
    }

    setSubmitting(true);
    try {
      const loggedInUser = await login({ email: email.trim(), password });
      navigate(loggedInUser.role === "staff" ? "/kitchen" : "/student", { replace: true });
    } catch (err) {
      const message =
        err.response?.data?.error || "Unable to sign in. Please check your credentials.";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (role) => {
    setError("");
    setEmail(role === "student" ? "student@canteen.edu" : "kitchen@canteen.edu");
    setPassword("");
  };

  return (
    <div className="min-h-screen bg-[#101010] text-white">
      <Navbar />

      <div className="mx-auto flex min-h-[calc(100vh-73px)] max-w-6xl items-center justify-center px-4 py-12 sm:px-6">
        <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-[#333333] bg-[#181818] shadow-card-dark lg:grid-cols-12">
          {/* Left Panel */}
          <div className="flex flex-col justify-between border-b border-[#333333] bg-[#222222] p-8 lg:col-span-5 lg:border-b-0 lg:border-r">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-[#FF7900]/30 bg-[#FF7900]/10 px-3 py-1 text-xs font-semibold text-[#FF9A3C]">
                Unified Role Access
              </span>
              <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-white">
                Welcome Back to <span className="text-[#FF7900]">CODE NEXUS</span>
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#B3B3B3]">
                Sign in to access your personalized student ordering portal or the kitchen staff
                operations console.
              </p>
            </div>

            <div className="mt-8 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#858585]">
                Local demo accounts
              </p>
              <p className="text-xs leading-relaxed text-[#858585]">
                These buttons fill the email only. Demo passwords are configured locally by the
                application owner.
              </p>
              <button
                type="button"
                onClick={() => fillDemo("student")}
                className="flex w-full items-center justify-between rounded-xl border border-[#333333] bg-[#181818] px-4 py-3 text-left transition-colors hover:border-[#FF7900]"
              >
                <span className="flex items-center gap-3">
                  <GraduationCap size={18} className="text-[#FF7900]" />
                  <span>
                    <span className="block text-xs font-bold text-white">Demo Student</span>
                    <span className="block text-[11px] text-[#858585]">student@canteen.edu</span>
                  </span>
                </span>
                <span className="text-xs font-semibold text-[#FF9A3C]">Fill email</span>
              </button>

              <button
                type="button"
                onClick={() => fillDemo("staff")}
                className="flex w-full items-center justify-between rounded-xl border border-[#333333] bg-[#181818] px-4 py-3 text-left transition-colors hover:border-[#E53935]"
              >
                <span className="flex items-center gap-3">
                  <ChefHat size={18} className="text-[#E53935]" />
                  <span>
                    <span className="block text-xs font-bold text-white">Demo Kitchen Staff</span>
                    <span className="block text-[11px] text-[#858585]">kitchen@canteen.edu</span>
                  </span>
                </span>
                <span className="text-xs font-semibold text-[#FF9A3C]">Fill email</span>
              </button>
            </div>
          </div>

          {/* Right Form */}
          <div className="p-8 sm:p-10 lg:col-span-7">
            <h2 className="text-2xl font-bold text-white">Sign In</h2>
            <p className="mt-1 text-sm text-[#B3B3B3]">
              Enter your credentials to continue to your dashboard.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <ErrorMessage message={error} />

              <div>
                <label htmlFor="login-email" className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#B3B3B3]">
                  Email Address
                </label>
                <div className="relative">
                  <Mail
                    size={17}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#858585]"
                  />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@canteen.edu"
                    className="input-dark pl-10"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#B3B3B3]">
                  Password
                </label>
                <div className="relative">
                  <Lock
                    size={17}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#858585]"
                  />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="input-dark pl-10 pr-11"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#858585] hover:text-white"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5">
                {submitting ? "Signing In..." : "Sign In"}
                {!submitting && <ArrowRight size={17} />}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-[#B3B3B3]">
              New student on campus?{" "}
              <Link to="/register" className="font-semibold text-[#FF7900] hover:text-[#FF9A3C]">
                Create a Student Account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
