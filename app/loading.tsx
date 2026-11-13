export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-screen w-full flex flex-col items-center justify-center bg-nsc-abyss text-nsc-calcifiedWhite"
    >
      <div className="relative w-12 h-12 mb-6">
        <div className="absolute inset-0 rounded-full border border-nsc-emerald/30 animate-ping" />
        <div className="absolute inset-2 rounded-full border border-nsc-bioluminescent/60 animate-spin" />
      </div>
      <p className="font-mono text-xs tracking-widest uppercase text-nsc-ashMuted">
        Initializing Spatial Environment
      </p>
    </div>
  );
}

