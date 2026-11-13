"use client";

import { useEffect } from "react";
import { AlertCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application runtime error:", error);
  }, [error]);

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-nsc-abyss text-nsc-calcifiedWhite p-6">
      <div className="max-w-md w-full p-8 border border-nsc-slateMoss bg-nsc-obsidian/80 text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full border border-red-500/30 bg-red-950/20 text-red-400 mb-6">
          <AlertCircle className="w-6 h-6" />
        </div>

        <h2 className="font-serif text-2xl font-normal mb-3 text-nsc-calcifiedWhite">
          System Interruption
        </h2>

        <p className="text-sm text-nsc-ashMuted mb-6 leading-relaxed font-sans">
          An unexpected interruption occurred within the spatial environment.
        </p>

        <Button
          onClick={() => reset()}
          variant="primary"
          className="inline-flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reinitialize Session</span>
        </Button>
      </div>
    </div>
  );
}

