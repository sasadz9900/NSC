import Link from "next/link";
import { Compass, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-nsc-abyss text-nsc-calcifiedWhite p-6">
      <div className="max-w-md w-full p-8 border border-nsc-slateMoss bg-nsc-obsidian/80 text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full border border-nsc-emerald/30 bg-nsc-slateMoss/40 text-nsc-bioluminescent mb-6">
          <Compass className="w-6 h-6" />
        </div>

        <p className="font-mono text-xs tracking-widest uppercase text-nsc-bioluminescent mb-2">
          Coordinates Not Found • 404
        </p>

        <h1 className="font-serif text-3xl font-normal mb-3 text-nsc-calcifiedWhite">
          Uncharted Terrain
        </h1>

        <p className="text-sm text-nsc-ashMuted mb-6 leading-relaxed font-sans">
          The requested coordinate lies beyond the documented bounds of the NSC spatial experience.
        </p>

        <Link href="/">
          <Button variant="outline" className="inline-flex items-center gap-2">
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Base Coordinate</span>
          </Button>
        </Link>
      </div>
    </div>
  );
}

