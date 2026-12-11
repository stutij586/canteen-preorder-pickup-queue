import { Flame } from "lucide-react";

export default function BrandLogo({ size = "md", showSubtitle = false }) {
  const iconBox = size === "lg" ? "h-11 w-11" : "h-9 w-9";
  const iconSize = size === "lg" ? 22 : 18;

  return (
    <div className="inline-flex items-center gap-3">
      <div
        className={`${iconBox} relative flex items-center justify-center rounded-xl bg-gradient-to-br from-[#FF7900] to-[#E53935] text-[#101010] shadow-orange-glow`}
      >
        <Flame size={iconSize} strokeWidth={2.5} />
      </div>
      <div className="flex flex-col">
        <span className="text-base font-extrabold tracking-tight text-white">
          CODE <span className="text-[#FF7900]">NEXUS</span>
        </span>
        {showSubtitle && (
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#858585]">
            Canteen Queue System
          </span>
        )}
      </div>
    </div>
  );
}
