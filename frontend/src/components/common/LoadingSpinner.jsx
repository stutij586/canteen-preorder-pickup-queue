export default function LoadingSpinner({ label = "Loading...", fullScreen = false }) {
  const content = (
    <div className="flex flex-col items-center justify-center gap-3 py-8">
      <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#333333] border-t-[#FF7900]" />
      {label && <p className="text-sm font-medium text-[#B3B3B3]">{label}</p>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#101010]">
        {content}
      </div>
    );
  }

  return content;
}
