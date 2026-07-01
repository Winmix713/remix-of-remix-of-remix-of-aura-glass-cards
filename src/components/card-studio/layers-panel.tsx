import { useState } from "react";
import { Eye, EyeOff, RotateCcw, Focus } from "lucide-react";

import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";

import {
  BLEND_MODES,
  DEFAULT_LAYERS,
  LAYER_LABELS,
  LAYER_ORDER,
  type BlendMode,
  type LayerBase,
  type LayerConfigMap,
  type LayerId,
} from "@/components/liquid-glass-card/layers";

interface Props {
  layers: LayerConfigMap;
  onChange: (next: LayerConfigMap) => void;
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-2 rounded-md border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-white/85 hover:border-white/30 transition"
        >
          <span
            className="h-4 w-4 rounded-sm border border-white/25"
            style={{ background: value }}
          />
          <span className="font-mono uppercase">{value}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-52 border-white/15 bg-neutral-950/95 text-white p-3 backdrop-blur-xl"
      >
        <Label className="text-[10px] uppercase tracking-widest text-white/60">
          {label}
        </Label>
        <div className="mt-2 flex items-center gap-2">
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="h-9 w-9 cursor-pointer rounded border border-white/15 bg-transparent"
          />
          <Input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="h-9 bg-white/5 border-white/15 text-xs font-mono uppercase text-white"
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}

function Row({
  label,
  value,
  min,
  max,
  step = 1,
  suffix = "",
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between mb-1">
        <Label className="text-xs text-white/70">{label}</Label>
        <span className="text-xs text-white/50 font-mono text-right min-w-max ml-1">
          {step < 1 ? value.toFixed(2) : Math.round(value)}
          {suffix}
        </span>
      </div>
      <Slider
        min={min}
        max={max}
        step={step}
        value={[value]}
        onValueChange={([v]) => onChange(v)}
        className="slider-focused"
      />
    </div>
  );
}

export function LayersPanel({ layers, onChange }: Props) {
  const [selected, setSelected] = useState<LayerId>("ambient");
  const [solo, setSolo] = useState<LayerId | null>(null);

  const patchLayer = <K extends LayerId>(id: K, patch: Partial<LayerConfigMap[K]>) => {
    onChange({ ...layers, [id]: { ...layers[id], ...patch } });
  };

  const toggleVisible = (id: LayerId) => {
    patchLayer(id, { visible: !layers[id].visible } as Partial<LayerConfigMap[typeof id]>);
  };

  const resetLayer = (id: LayerId) => {
    onChange({ ...layers, [id]: DEFAULT_LAYERS[id] });
  };

  const toggleSolo = (id: LayerId) => {
    if (solo === id) {
      const restored = { ...layers } as LayerConfigMap;
      LAYER_ORDER.forEach((k) => {
        (restored as unknown as Record<string, LayerBase>)[k] = {
          ...(layers[k] as LayerBase),
          visible: DEFAULT_LAYERS[k].visible,
        };
      });
      onChange(restored);
      setSolo(null);
    } else {
      const next = { ...layers } as LayerConfigMap;
      LAYER_ORDER.forEach((k) => {
        (next as unknown as Record<string, LayerBase>)[k] = {
          ...(layers[k] as LayerBase),
          visible: k === id,
        };
      });
      onChange(next);
      setSolo(id);
    }
  };

  const current = layers[selected];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-[130px_1fr] gap-2 sm:gap-3">
      {/* Layer tree */}
      <div className="rounded-lg border border-white/10 bg-white/5 p-1 max-h-[200px] sm:max-h-[420px] overflow-y-auto order-2 sm:order-1">
        {LAYER_ORDER.map((id, i) => {
          const l = layers[id];
          const active = id === selected;
          return (
            <div
              key={id}
              className={`group flex items-center gap-1 rounded px-1.5 py-1 cursor-pointer text-[11px] transition layer-item ${
                active ? "bg-amber-200/15 text-white" : "text-white/70 hover:bg-white/5"
              }`}
              onClick={() => setSelected(id)}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleVisible(id);
                }}
                className="p-0.5 text-white/70 hover:text-white transition-colors"
                aria-label={l.visible ? "Hide" : "Show"}
              >
                {l.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
              </button>
              <span className="w-3 text-[9px] text-white/40 font-mono">{i + 1}</span>
              <span className="truncate flex-1">{LAYER_LABELS[id]}</span>
            </div>
          );
        })}
      </div>

      {/* Inspector */}
      <div className="space-y-2 sm:space-y-3 order-1 sm:order-2">
        <div className="flex items-center justify-between">
          <div className="text-[11px] uppercase tracking-widest text-amber-200/90 font-bold truncate">
            {LAYER_LABELS[selected]}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <Button
              size="sm"
              variant="ghost"
              className={`h-6 sm:h-7 px-1.5 sm:px-2 text-[9px] sm:text-[10px] ${
                solo === selected ? "bg-amber-200/20 text-white" : "text-white/70"
              }`}
              onClick={() => toggleSolo(selected)}
              title="Solo (isolate this layer)"
            >
              <Focus className="h-2.5 w-2.5 sm:h-3 sm:w-3 mr-0.5 sm:mr-1" />
              <span className="hidden sm:inline">Solo</span>
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-6 sm:h-7 px-1.5 sm:px-2 text-[9px] sm:text-[10px] text-white/70"
              onClick={() => resetLayer(selected)}
              title="Reset layer"
            >
              <RotateCcw className="h-2.5 w-2.5 sm:h-3 sm:w-3 sm:mr-1" />
              <span className="hidden sm:inline">Reset</span>
            </Button>
          </div>
        </div>

        {/* Common controls */}
        <Row
          label="Opacity"
          value={current.opacity}
          min={0}
          max={1}
          step={0.01}
          onChange={(v) => patchLayer(selected, { opacity: v } as Partial<LayerConfigMap[typeof selected]>)}
        />
        <div className="space-y-1">
          <Label className="text-xs text-white/70">Blend</Label>
          <Select
            value={current.blend}
            onValueChange={(v) =>
              patchLayer(selected, { blend: v as BlendMode } as Partial<LayerConfigMap[typeof selected]>)
            }
          >
            <SelectTrigger className="bg-white/5 border-white/15 text-white h-7 sm:h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-neutral-950 border-white/15 text-white">
              {BLEND_MODES.map((b) => (
                <SelectItem key={b} value={b} className="text-xs">
                  {b}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Row
            label="X"
            value={current.x}
            min={-200}
            max={200}
            suffix="px"
            onChange={(v) => patchLayer(selected, { x: v } as Partial<LayerBase>)}
          />
          <Row
            label="Y"
            value={current.y}
            min={-200}
            max={200}
            suffix="px"
            onChange={(v) => patchLayer(selected, { y: v } as Partial<LayerBase>)}
          />
          <Row
            label="W"
            value={current.w}
            min={0}
            max={200}
            suffix="%"
            onChange={(v) => patchLayer(selected, { w: v } as Partial<LayerBase>)}
          />
          <Row
            label="H"
            value={current.h}
            min={0}
            max={200}
            suffix="%"
            onChange={(v) => patchLayer(selected, { h: v } as Partial<LayerBase>)}
          />
        </div>
        <Row
          label="Rotate"
          value={current.rotate}
          min={-180}
          max={180}
          suffix="°"
          onChange={(v) => patchLayer(selected, { rotate: v } as Partial<LayerBase>)}
        />

        <div className="h-px bg-white/10" />

        {/* Layer-specific */}
        <SpecificControls
          selected={selected}
          layers={layers}
          patch={(p) => patchLayer(selected, p as never)}
        />
      </div>
    </div>
  );
}

function SpecificControls({
  selected,
  layers,
  patch,
}: {
  selected: LayerId;
  layers: LayerConfigMap;
  patch: (p: Record<string, unknown>) => void;
}) {
  switch (selected) {
    case "outer": {
      const l = layers.outer;
      return (
        <div className="space-y-3">
          <Row
            label="Radius"
            value={l.radius}
            min={0}
            max={64}
            suffix="px"
            onChange={(v) => patch({ radius: v })}
          />
          <Row
            label="Shadow"
            value={l.shadow}
            min={0}
            max={2}
            step={0.05}
            onChange={(v) => patch({ shadow: v })}
          />
          <ColorField
            label="Border color"
            value={l.borderColor}
            onChange={(v) => patch({ borderColor: v })}
          />
        </div>
      );
    }
    case "ambient": {
      const l = layers.ambient;
      return (
        <div className="space-y-3">
          <ColorField label="Color" value={l.color} onChange={(v) => patch({ color: v })} />
          <Row label="Blur" value={l.blur} min={0} max={80} suffix="px" onChange={(v) => patch({ blur: v })} />
        </div>
      );
    }
    case "shell": {
      const l = layers.shell;
      return (
        <div className="space-y-3">
          <ColorField label="Tint" value={l.tint} onChange={(v) => patch({ tint: v })} />
          <Row label="Blur" value={l.blur} min={0} max={40} suffix="px" onChange={(v) => patch({ blur: v })} />
        </div>
      );
    }
    case "media":
      return (
        <Row
          label="Zoom"
          value={layers.media.zoom}
          min={1}
          max={2}
          step={0.01}
          onChange={(v) => patch({ zoom: v })}
        />
      );
    case "vignette":
      return (
        <Row
          label="Strength"
          value={layers.vignette.strength}
          min={0}
          max={2}
          step={0.05}
          onChange={(v) => patch({ strength: v })}
        />
      );
    case "holo":
      return (
        <Row
          label="Intensity"
          value={layers.holo.intensity}
          min={0}
          max={2}
          step={0.05}
          onChange={(v) => patch({ intensity: v })}
        />
      );
    case "liquidGlass": {
      const l = layers.liquidGlass;
      return (
        <div className="space-y-3">
          <Row label="Blur" value={l.blur} min={0} max={40} suffix="px" onChange={(v) => patch({ blur: v })} />
          <Row
            label="Saturate"
            value={l.saturate}
            min={0}
            max={300}
            suffix="%"
            onChange={(v) => patch({ saturate: v })}
          />
          <ColorField label="Tint" value={l.tint} onChange={(v) => patch({ tint: v })} />
        </div>
      );
    }
    case "bottomFade": {
      const l = layers.bottomFade;
      return (
        <div className="space-y-3">
          <ColorField label="Color" value={l.color} onChange={(v) => patch({ color: v })} />
          <Row
            label="Height"
            value={l.height}
            min={0}
            max={100}
            suffix="%"
            onChange={(v) => patch({ height: v })}
          />
        </div>
      );
    }
    case "particles": {
      const l = layers.particles;
      return (
        <div className="space-y-3">
          <Row
            label="Density"
            value={l.density}
            min={0}
            max={3}
            step={0.05}
            onChange={(v) => patch({ density: v })}
          />
          <ColorField label="Color" value={l.color} onChange={(v) => patch({ color: v })} />
        </div>
      );
    }
    case "specular":
      return (
        <Row
          label="Intensity"
          value={layers.specular.intensity}
          min={0}
          max={2}
          step={0.05}
          onChange={(v) => patch({ intensity: v })}
        />
      );
    case "border": {
      const l = layers.border;
      return (
        <div className="space-y-3">
          <Row label="Width" value={l.width} min={0} max={6} suffix="px" onChange={(v) => patch({ width: v })} />
          <Row
            label="Speed"
            value={l.speed}
            min={1}
            max={30}
            suffix="s"
            onChange={(v) => patch({ speed: v })}
          />
        </div>
      );
    }
    case "colorLights":
    case "topline":
    case "badge":
    case "content":
      return (
        <p className="text-[10px] text-white/50 leading-relaxed">
          Ez a réteg a közös vezérlőkkel állítható (pozíció, méret, opacity, blend).
          A szöveges tartalom a <span className="text-amber-200/80">Content</span> fülön szerkeszthető.
        </p>
      );
    default:
      return null;
  }
}
