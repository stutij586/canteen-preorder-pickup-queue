import { AlertTriangle } from "lucide-react";

export default function ErrorMessage({ message, onRetry }) {
  if (!message) return null;

  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-[#E53935]/40 bg-[#E53935]/10 px-4 py-3 text-sm text-white">
      <div className="flex items-start gap-2.5">
        <AlertTriangle size={18} className="mt-0.5 shrink-0 text-[#E53935]" />
        <p className="text-[#F5F5F5]">{message}</p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="shrink-0 rounded-lg border border-[#E53935]/50 px-2.5 py-1 text-xs font-semibold text-[#E53935] transition-colors hover:bg-[#E53935] hover:text-white"
        >
          Retry
        </button>
      )}
    </div>
  );
}
