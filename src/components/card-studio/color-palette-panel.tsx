import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { generateAllPalettes, type ColorPalette } from "@/utils/colorHarmony";

interface ColorPalettePanelProps {
  baseColor: string;
  onApplyPalette: (colors: string[]) => void;
  gradientIndex?: number;
}

export function ColorPalettePanel({
  baseColor,
  onApplyPalette,
  gradientIndex = 0,
}: ColorPalettePanelProps) {
  const [palettes] = useState(() => generateAllPalettes(baseColor));
  const [selectedPalette, setSelectedPalette] = useState(0);

  const palette = palettes[selectedPalette];

  const handleApply = () => {
    onApplyPalette(palette.colors);
  };

  return (
    <div className="space-y-3 p-3 bg-white/5 border border-white/10 rounded-lg">
      <div>
        <Label className="text-xs text-white/70">Szín harmónia</Label>
        <p className="text-[10px] text-white/50 mt-1">{palette.description}</p>
      </div>

      {/* Palette selection tabs */}
      <div className="flex gap-1 overflow-x-auto">
        {palettes.map((p, i) => (
          <button
            key={i}
            onClick={() => setSelectedPalette(i)}
            className={`px-2 py-1 text-xs rounded whitespace-nowrap transition-all ${
              selectedPalette === i
                ? "bg-amber-200/20 text-white border border-amber-200/40"
                : "bg-white/5 text-white/70 border border-white/10 hover:bg-white/10"
            }`}
          >
            {p.name}
          </button>
        ))}
      </div>

      {/* Color preview */}
      <div className="flex gap-1.5">
        {palette.colors.map((color, i) => (
          <div key={i} className="flex-1 space-y-1">
            <div
              className="h-10 rounded-md border border-white/15"
              style={{ background: color }}
            />
            <div className="text-[9px] text-white/50 font-mono text-center truncate">{color}</div>
          </div>
        ))}
      </div>

      {/* Apply button */}
      <Button
        onClick={handleApply}
        className="w-full bg-amber-200/20 text-amber-200 hover:bg-amber-200/30 text-xs h-8"
      >
        Alkalmaz
      </Button>
    </div>
  );
}
