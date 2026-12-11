import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, Lock, Mail, ShieldAlert, User } from "lucide-react";
import Navbar from "../components/layout/Navbar";
import ErrorMessage from "../components/common/ErrorMessage";
import { useAuth } from "../context/AuthContext";

export default function RegisterPage() {
  const { register, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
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

    if (name.trim().length < 2) {
      setError("Full name must be at least 2 characters.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      navigate("/student", { replace: true });
    } catch (err) {
      const message =
        err.response?.data?.error || "Registration failed. Please verify your details.";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#101010] text-white">
      <Navbar />

      <div className="mx-auto flex min-h-[calc(100vh-73px)] max-w-6xl items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-lg rounded-3xl border border-[#333333] bg-[#181818] p-8 shadow-card-dark sm:p-10">
          <div className="mb-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#FF7900]/30 bg-[#FF7900]/10 px-3 py-1 text-xs font-semibold text-[#FF9A3C]">
              Student Registration
            </span>
            <h1 className="mt-4 text-3xl font-extrabold text-white">Create Your Account</h1>
            <p className="mt-1.5 text-sm text-[#B3B3B3]">
              Pre-order campus meals, reserve pickup slots, and skip the canteen line.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <ErrorMessage message={error} />

            <div>
              <label htmlFor="reg-name" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B3B3B3]">
                Full Name
              </label>
              <div className="relative">
                <User
                  size={17}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#858585]"
                />
                <input
                  id="reg-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="input-dark pl-10"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B3B3B3]">
                Campus Email
              </label>
              <div className="relative">
                <Mail
                  size={17}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#858585]"
                />
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@canteen.edu"
                  className="input-dark pl-10"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-password" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B3B3B3]">
                Password
              </label>
              <div className="relative">
                <Lock
                  size={17}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#858585]"
                />
                <input
                  id="reg-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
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

            <div>
              <label htmlFor="reg-confirm" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B3B3B3]">
                Confirm Password
              </label>
              <div className="relative">
                <Lock
                  size={17}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#858585]"
                />
                <input
                  id="reg-confirm"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="input-dark pl-10"
                  required
                />
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-[#333333] bg-[#222222] p-3 text-xs text-[#B3B3B3]">
              <ShieldAlert size={16} className="mt-0.5 shrink-0 text-[#FF7900]" />
              <span>
                Public sign-up creates a <strong className="text-white">Student</strong> account.
                Kitchen staff accounts are provisioned securely by administrators.
              </span>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5">
              {submitting ? "Creating Account..." : "Create Student Account"}
              {!submitting && <ArrowRight size={17} />}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#B3B3B3]">
            Already registered?{" "}
            <Link to="/login" className="font-semibold text-[#FF7900] hover:text-[#FF9A3C]">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
