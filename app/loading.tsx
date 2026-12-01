export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-screen w-full flex flex-col items-center justify-center bg-[#06180d] text-amber-50/80 transition-opacity duration-200"
      style={{
        backgroundImage: "url('/assets/nsc/page06/background/achievements_damask_pattern.png')",
        backgroundRepeat: "repeat",
        backgroundSize: "90px 90px",
      }}
    >
      <div className="relative flex flex-col items-center gap-3 p-6 rounded-2xl bg-[#F9F4EB]/10 backdrop-blur-xs border border-amber-200/15 shadow-lg">
        <div className="w-8 h-8 rounded-full border-2 border-amber-300/30 border-t-amber-300 animate-spin" />
        <span className="font-serif text-sm tracking-wide text-amber-100/90">
          Natural Sciences Club
        </span>
      </div>
    </div>
  );
}
