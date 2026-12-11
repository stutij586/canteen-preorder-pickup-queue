import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Bell,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  Layers,
  Lock,
  ShieldCheck,
  ShoppingBag,
  Timer,
  Users,
  Zap,
} from "lucide-react";
import Navbar from "../components/layout/Navbar";
import BrandLogo from "../components/common/BrandLogo";
import FoodImage from "../components/student/FoodImage";
import { checkBackendHealth } from "../services/healthService";
import { useAuth } from "../context/AuthContext";

const FEATURES = [
  {
    icon: Clock,
    title: "Smart Pickup Slot Locking",
    description:
      "Reserve 15-minute pickup windows backed by transactional capacity enforcement so counters never overcrowd.",
  },
  {
    icon: Zap,
    title: "Live Order Sync",
    description:
      "Socket updates and REST polling keep QUEUED, PREPARING, and READY order statuses in sync.",
  },
  {
    icon: ChefHat,
    title: "Streamlined Kitchen Queue",
    description:
      "Dedicated staff dashboard organizes incoming orders by slot and preparation stage for faster turnaround.",
  },
  {
    icon: Bell,
    title: "Instant Ready Alerts",
    description:
      "Receive targeted in-app notifications the moment your tray is hot, packed, and waiting at the pickup counter.",
  },
  {
    icon: Lock,
    title: "Role-Secured Access",
    description:
      "JWT-authenticated student and kitchen portals enforce strict separation between ordering and kitchen controls.",
  },
  {
    icon: Layers,
    title: "Cloud-Ready Modularity",
    description:
      "Engineered cleanly for local SQLite execution today and seamless migration to AWS serverless services.",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Browse & Build Cart",
    description: "Explore live canteen categories, check item availability, and customize your order.",
  },
  {
    step: "02",
    title: "Pick Your Time Slot",
    description: "Choose a 15-minute pickup window with verified remaining counter capacity.",
  },
  {
    step: "03",
    title: "Track Live Preparation",
    description: "Follow your order in real time as kitchen staff move it through Queued, Preparing, and Ready.",
  },
  {
    step: "04",
    title: "Collect On Time",
    description: "Walk up when notified, flash your Order ID, and skip the physical queue completely.",
  },
];

const FEATURED_DISHES = [
  {
    name: "Nexus Double Smash Burger",
    category: "Fast Food",
    price: "₹120",
    image: "/images/food/double-smash-burger.jpg",
    description: "Double crispy herb patty, cheddar melt, caramelized onions, and smoky chipotle glaze.",
  },
  {
    name: "Crispy Masala Dosa",
    category: "Main Course",
    price: "₹75",
    image: "/images/food/masala-dosa.svg",
    description: "Golden fermented crepe filled with spiced potato masala, coconut chutney, and hot sambar.",
  },
  {
    name: "Paneer Tikka Grilled Sandwich",
    category: "Sandwiches",
    price: "₹90",
    image: "/images/food/paneer-tikka-sandwich.jpg",
    description: "Char-grilled tandoori paneer cubes, crisp peppers, and mint mayo on toasted sourdough.",
  },
];

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const [health, setHealth] = useState({ checking: true, ok: false, db: "checking" });

  useEffect(() => {
    let mounted = true;
    checkBackendHealth()
      .then((res) => {
        if (mounted) {
          setHealth({
            checking: false,
            ok: res.status === "ok",
            db: res.database || "connected",
          });
        }
      })
      .catch(() => {
        if (mounted) {
          setHealth({ checking: false, ok: false, db: "offline" });
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  const primaryCtaLink = isAuthenticated
    ? user?.role === "staff"
      ? "/kitchen"
      : "/student"
    : "/register";

  return (
    <div className="min-h-screen bg-[#101010] text-white">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#333333]/80">
        <div className="pointer-events-none absolute -top-40 right-0 h-[480px] w-[480px] rounded-full bg-[#FF7900]/10 blur-[130px]" />
        <div className="pointer-events-none absolute -bottom-32 left-0 h-[360px] w-[360px] rounded-full bg-[#E53935]/10 blur-[120px]" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
          <div className="lg:col-span-6">
            <div className="mb-6 inline-flex flex-wrap items-center gap-2.5 rounded-full border border-[#333333] bg-[#181818] px-3.5 py-1.5 text-xs font-medium text-[#B3B3B3]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#FF7900]">
                <Flame size={14} /> CODE NEXUS
              </span>
              <span className="text-[#333333]">•</span>
              <span>AWS Archathon 2026</span>
              <span className="text-[#333333]">•</span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={`h-2 w-2 rounded-full ${
                    health.checking
                      ? "bg-[#FF9A3C] animate-pulse"
                      : health.ok
                      ? "bg-[#22C55E]"
                      : "bg-[#E53935]"
                  }`}
                />
                {health.checking
                  ? "Connecting API..."
                  : health.ok
                  ? "API & SQLite Live"
                  : "API Offline"}
              </span>
            </div>

            <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Skip the Queue.{" "}
              <span className="bg-gradient-to-r from-[#FF7900] via-[#FF9A3C] to-[#E53935] bg-clip-text text-transparent">
                Savor the Moment.
              </span>
            </h1>

            <p className="mt-4 text-sm font-semibold uppercase tracking-widest text-[#FF9A3C]">
              Order Smart, Skip the Queue, Collect on Time.
            </p>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#B3B3B3] sm:text-lg">
              A smart campus canteen pre-ordering and pickup queue platform connecting students
              and kitchen staff with capacity-locked time slots and real-time preparation updates.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link to={primaryCtaLink} className="btn-primary px-7 py-3.5 text-base">
                Order Now
                <ArrowRight size={18} />
              </Link>
              <a href="#menu-preview" className="btn-secondary px-7 py-3.5 text-base">
                Explore Menu
              </a>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-4 border-t border-[#333333] pt-7">
              <div>
                <p className="text-2xl font-extrabold text-white">15 min</p>
                <p className="mt-0.5 text-xs text-[#858585]">Precision Pickup Windows</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-[#FF7900]">3 Stages</p>
                <p className="mt-0.5 text-xs text-[#858585]">Live Queue Visibility</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-[#22C55E]">Zero</p>
                <p className="mt-0.5 text-xs text-[#858585]">Counter Overcrowding</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-3xl border border-[#333333] bg-[#181818] p-3 shadow-card-dark">
              <div className="relative overflow-hidden rounded-2xl bg-[#222222]">
                <img
                  src="/images/food/veg-thali-special.jpg"
                  alt="Fresh canteen dishes served on dark slate"
                  className="h-[340px] w-full object-cover sm:h-[420px]"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = "/images/food/food-fallback.svg";
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#101010] via-[#101010]/20 to-transparent" />

                <div className="absolute bottom-4 left-4 right-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#333333] bg-[#181818]/90 p-3.5 backdrop-blur-md">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[#B3B3B3]">Next Pickup Slot</span>
                      <span className="rounded-md bg-[#22C55E]/15 px-2 py-0.5 text-[11px] font-semibold text-[#22C55E]">
                        Available
                      </span>
                    </div>
                    <p className="mt-1 text-base font-bold text-white">12:30 PM – 12:45 PM</p>
                    <p className="text-xs text-[#858585]">Capacity-locked counter queue</p>
                  </div>

                  <div className="rounded-xl border border-[#FF7900]/40 bg-[#222222]/95 p-3.5 backdrop-blur-md">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[#B3B3B3]">Live Order Flow</span>
                      <Activity size={15} className="text-[#FF7900]" />
                    </div>
                    <p className="mt-1 text-sm font-bold text-[#FF9A3C]">
                      QUEUED → PREPARING → READY
                    </p>
                    <p className="text-xs text-[#858585]">Real-time Socket.IO alerts</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="border-b border-[#333333]/80 bg-[#181818] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-widest text-[#FF7900]">
              Built For Speed & Order
            </span>
            <h2 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
              Engineered to Eliminate Canteen Rush Hours
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#B3B3B3] sm:text-base">
              Every module is designed to coordinate student demand and kitchen throughput without
              chaos at the counter.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              const isElevated = index % 2 === 1;
              return (
                <div
                  key={feature.title}
                  className={`rounded-2xl border border-[#333333] p-6 transition-all duration-200 hover:-translate-y-1 hover:border-[#FF7900]/60 hover:shadow-orange-glow ${
                    isElevated ? "bg-[#292929]" : "bg-[#222222]"
                  }`}
                >
                  <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#FF7900]/15 text-[#FF7900]">
                    <Icon size={22} />
                  </div>
                  <h3 className="text-lg font-bold text-white">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#B3B3B3]">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="border-b border-[#333333]/80 bg-[#101010] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-[#FF7900]">
              Simple 4-Step Workflow
            </span>
            <h2 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
              How Canteen Pre-Ordering Works
            </h2>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.step}
                className="relative rounded-2xl border border-[#333333] bg-[#181818] p-6 transition-colors hover:border-[#FF7900]/50"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF7900] text-sm font-extrabold text-[#101010]">
                  {item.step}
                </span>
                <h3 className="mt-5 text-lg font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#B3B3B3]">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Menu Preview Section */}
      <section id="menu-preview" className="border-b border-[#333333]/80 bg-[#181818] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#FF7900]">
                Fresh From The Kitchen
              </span>
              <h2 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
                Popular Campus Favorites
              </h2>
            </div>
            <Link to={primaryCtaLink} className="btn-primary self-start sm:self-auto">
              <ShoppingBag size={17} />
              Sign Up to Pre-Order
            </Link>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {FEATURED_DISHES.map((dish) => (
              <div
                key={dish.name}
                className="group overflow-hidden rounded-2xl border border-[#333333] bg-[#222222] transition-all duration-200 hover:-translate-y-1 hover:border-[#FF7900]/60 hover:shadow-orange-glow"
              >
                <div className="relative h-52 overflow-hidden bg-[#292929]">
                  <FoodImage
                    item={{ name: dish.name, image_url: dish.image }}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 rounded-lg bg-[#101010]/85 px-2.5 py-1 text-xs font-semibold text-[#FF9A3C] backdrop-blur-sm">
                    {dish.category}
                  </span>
                </div>
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-lg font-bold text-white">{dish.name}</h3>
                    <span className="shrink-0 text-lg font-extrabold text-[#FF7900]">
                      {dish.price}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[#B3B3B3]">{dish.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Student & Kitchen Staff Benefits */}
      <section id="benefits" className="bg-[#101010] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-[#FF7900]">
              Two Dedicated Experiences
            </span>
            <h2 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
              Built for Students & Kitchen Staff Alike
            </h2>
          </div>

          <div className="mt-12 grid gap-8 lg:grid-cols-2">
            {/* Student Card */}
            <div className="rounded-3xl border border-[#333333] bg-[#181818] p-8">
              <div className="mb-5 inline-flex items-center gap-2 rounded-xl bg-[#FF7900]/15 px-3.5 py-2 text-sm font-bold text-[#FF7900]">
                <Users size={18} />
                For Students
              </div>
              <h3 className="text-2xl font-bold text-white">Spend Breaks Eating, Not Waiting</h3>
              <ul className="mt-6 space-y-3.5 text-sm text-[#B3B3B3]">
                {[
                  "Pre-order meals between lectures from anywhere on campus.",
                  "Pick guaranteed 15-minute slots with transparent remaining capacity.",
                  "Watch live QUEUED → PREPARING → READY progress on your screen.",
                  "Get instant in-app pickup alerts and track your order history.",
                ].map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#22C55E]" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-8">
                <Link to="/register" className="btn-primary">
                  Create Student Account
                  <ArrowRight size={16} />
                </Link>
              </div>
            </div>

            {/* Kitchen Staff Card */}
            <div className="rounded-3xl border border-[#333333] bg-[#222222] p-8">
              <div className="mb-5 inline-flex items-center gap-2 rounded-xl bg-[#E53935]/15 px-3.5 py-2 text-sm font-bold text-[#E53935]">
                <ChefHat size={18} />
                For Kitchen Staff
              </div>
              <h3 className="text-2xl font-bold text-white">Predictable Batches, Calm Counters</h3>
              <ul className="mt-6 space-y-3.5 text-sm text-[#B3B3B3]">
                {[
                  "Receive incoming orders in real time grouped by pickup window.",
                  "Prevent sudden rush spikes with hard slot capacity limits.",
                  "Advance orders cleanly from Queued to Preparing to Ready in one click.",
                  "Monitor active kitchen load and completed orders effortlessly.",
                ].map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <Timer size={18} className="mt-0.5 shrink-0 text-[#FF7900]" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-8">
                <Link to="/login" className="btn-secondary">
                  <ShieldCheck size={16} />
                  Kitchen Staff Sign In
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#333333] bg-[#181818] py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <BrandLogo showSubtitle />
            <p className="mt-2 text-xs text-[#858585]">
              Order Smart, Skip the Queue, Collect on Time. — Team CODE NEXUS (AWS Archathon 2026)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-sm text-[#B3B3B3]">
            <Link to="/login" className="hover:text-[#FF7900]">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-[#FF7900]">
              Student Registration
            </Link>
            <a href="#features" className="hover:text-[#FF7900]">
              Features
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
