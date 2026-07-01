import { useState, useCallback, type ChangeEvent } from "react";
import { Download, Save, RotateCcw, Upload, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import defaultImage from "@/assets/card-legendary.jpg";
import {
  applyRarityPreset,
  BODY_FONTS,
  DEFAULT_CONFIG,
  DISPLAY_FONTS,
  RARITY_PRESETS,
  type CardConfig,
  type FontPreset,
} from "@/components/liquid-glass-card/config";
import type { Rarity } from "@/components/liquid-glass-card/types";
import { exportCardZip } from "./export";
import { LayersPanel } from "./layers-panel";
import type { LayerConfigMap } from "@/components/liquid-glass-card/layers";

interface Props {
  config: CardConfig;
  setConfig: (cfg: CardConfig) => void;
  save: (cfg: CardConfig) => boolean;
  reset: () => void;
}

const RARITIES: { key: Rarity; label: string; swatch: string }[] = [
  { key: "common", label: "Common", swatch: "linear-gradient(135deg,#f1f3f5,#6f7986)" },
  { key: "rare", label: "Rare", swatch: "linear-gradient(135deg,#e6faff,#3a8fd9)" },
  { key: "epic", label: "Epic", swatch: "linear-gradient(135deg,#f8e2ff,#8a3fd1)" },
  { key: "legendary", label: "Legendary", swatch: "linear-gradient(135deg,#fff4d2,#df9a36)" },
];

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
          aria-label={`Change ${label}`}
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
        <Label className="text-[10px] uppercase tracking-widest text-white/60">{label}</Label>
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

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 mt-4 mb-2 first:mt-0">
      <div
        className="text-[11px] uppercase tracking-[0.22em] font-bold"
        style={{
          background: "linear-gradient(90deg,#fff8ef,#ffd98f 60%,#c98a2a)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
        }}
      >
        {children}
      </div>
      <div className="flex-1 h-px bg-gradient-to-r from-amber-200/30 to-transparent" />
    </div>
  );
}

export function CardStudio({ config, setConfig, save, reset }: Props) {
  const [exporting, setExporting] = useState(false);

  const update = useCallback(
    (patch: Partial<CardConfig>) => setConfig({ ...config, ...patch }),
    [config, setConfig],
  );

  const updateContent = (patch: Partial<CardConfig["content"]>) =>
    update({ content: { ...config.content, ...patch } });

  const updateStyle = (patch: Partial<CardConfig["style"]>) =>
    update({ style: { ...config.style, ...patch } });

  const onImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      toast.error("Max 4MB méret");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      update({ image: { src: String(reader.result), kind: "upload" } });
      toast.success("Kép betöltve");
    };
    reader.readAsDataURL(file);
  };

  const onSave = () => {
    if (save(config)) toast.success("Konfiguráció mentve", { description: "Frissítés után is ez marad." });
    else toast.error("Mentés sikertelen");
  };

  const onReset = () => {
    reset();
    toast("Visszaállítva alapértelmezettre");
  };

  const onExport = async () => {
    setExporting(true);
    try {
      await exportCardZip(config);
      toast.success("ZIP letöltve");
    } catch (err) {
      console.error(err);
      toast.error("Export sikertelen");
    } finally {
      setExporting(false);
    }
  };

  const onRarityChange = (r: Rarity) => setConfig(applyRarityPreset(config, r));

  return (
    <aside
      role="region"
      aria-label="Card studio"
      className="relative w-full max-w-[440px] overflow-hidden rounded-3xl border border-amber-200/15 text-white"
      style={{
        background:
          "linear-gradient(160deg, rgba(255,255,255,0.06), rgba(24,14,6,0.6)), linear-gradient(180deg, rgba(255,214,144,0.04), rgba(0,0,0,0.35))",
        boxShadow:
          "inset 0 1px 0 rgba(255,255,255,0.12), 0 30px 80px rgba(0,0,0,0.55), 0 0 60px rgba(255,176,64,0.08)",
        backdropFilter: "blur(20px) saturate(140%)",
      }}
    >
      {/* Header */}
      <div className="px-5 pt-5 pb-3 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <div
            className="grid place-items-center h-9 w-9 rounded-xl"
            style={{
              background: "linear-gradient(180deg,#fff4d2,#df9a36)",
              boxShadow: "0 6px 16px rgba(223,154,54,0.35), inset 0 1px 0 rgba(255,255,255,0.6)",
            }}
          >
            <Sparkles className="h-4 w-4 text-amber-950" />
          </div>
          <div>
            <div
              className="text-base font-bold tracking-tight"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Card Studio
            </div>
            <div className="text-[10px] uppercase tracking-[0.22em] text-white/50">
              Live preview
            </div>
          </div>
        </div>
      </div>

      <div className="px-5 pt-4 pb-5">
        <Tabs defaultValue="content" className="w-full">
          <TabsList className="w-full grid grid-cols-5 bg-white/5 border border-white/10">
            <TabsTrigger value="content" className="text-xs">Content</TabsTrigger>
            <TabsTrigger value="image" className="text-xs">Image</TabsTrigger>
            <TabsTrigger value="theme" className="text-xs">Theme</TabsTrigger>
            <TabsTrigger value="style" className="text-xs">Style</TabsTrigger>
            <TabsTrigger value="layers" className="text-xs">Layers</TabsTrigger>
          </TabsList>

          {/* CONTENT */}
          <TabsContent value="content" className="mt-4 space-y-3">
            <SectionTitle>Szöveg</SectionTitle>
            <div className="space-y-1.5">
              <Label className="text-xs text-white/70">Főcím</Label>
              <Input
                value={config.content.title}
                maxLength={24}
                onChange={(e) => updateContent({ title: e.target.value })}
                className="bg-white/5 border-white/15 text-white"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-white/70">Kötőszó</Label>
              <Input
                value={config.content.titleSmall}
                maxLength={8}
                onChange={(e) => updateContent({ titleSmall: e.target.value })}
                className="bg-white/5 border-white/15 text-white"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-white/70">Akcentus szó</Label>
              <Input
                value={config.content.titleAccent}
                maxLength={20}
                onChange={(e) => updateContent({ titleAccent: e.target.value })}
                className="bg-white/5 border-white/15 text-white"
              />
            </div>
          </TabsContent>

          {/* IMAGE */}
          <TabsContent value="image" className="mt-4 space-y-3">
            <SectionTitle>Háttérkép</SectionTitle>
            <label
              className="flex flex-col items-center justify-center gap-2 h-28 rounded-xl border border-dashed border-white/20 bg-white/5 cursor-pointer hover:border-amber-200/40 hover:bg-white/8 transition text-center px-4"
            >
              <Upload className="h-5 w-5 text-amber-200/80" />
              <div className="text-xs text-white/70">Húzd ide, vagy kattints a feltöltéshez</div>
              <div className="text-[10px] text-white/40">JPG / PNG · max 4MB</div>
              <input type="file" accept="image/*" className="hidden" onChange={onImageUpload} />
            </label>
            <div className="space-y-1.5">
              <Label className="text-xs text-white/70">…vagy külső URL</Label>
              <Input
                placeholder="https://..."
                value={config.image.kind === "url" ? config.image.src : ""}
                onChange={(e) => update({ image: { src: e.target.value, kind: "url" } })}
                className="bg-white/5 border-white/15 text-white"
              />
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="w-full text-white/70 hover:text-white hover:bg-white/10"
              onClick={() => update({ image: { src: "default", kind: "default" } })}
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
              Alapértelmezett kép
            </Button>
          </TabsContent>

          {/* THEME */}
          <TabsContent value="theme" className="mt-4 space-y-3">
            <SectionTitle>Ritkasági téma</SectionTitle>
            <div className="grid grid-cols-2 gap-2">
              {RARITIES.map((r) => {
                const active = config.rarity === r.key;
                return (
                  <button
                    key={r.key}
                    type="button"
                    onClick={() => onRarityChange(r.key)}
                    className="relative overflow-hidden rounded-xl border p-3 text-left transition"
                    style={{
                      borderColor: active ? "rgba(255,220,160,0.5)" : "rgba(255,255,255,0.10)",
                      background: active
                        ? "linear-gradient(160deg, rgba(255,235,190,0.14), rgba(0,0,0,0.28))"
                        : "rgba(255,255,255,0.04)",
                      boxShadow: active ? "inset 0 1px 0 rgba(255,255,255,0.2), 0 0 24px rgba(255,176,64,0.15)" : "none",
                    }}
                    aria-pressed={active}
                  >
                    <div
                      className="h-10 w-full rounded-md mb-2"
                      style={{ background: r.swatch, boxShadow: "inset 0 1px 0 rgba(255,255,255,0.3)" }}
                    />
                    <div className="text-xs font-bold uppercase tracking-wider">{r.label}</div>
                  </button>
                );
              })}
            </div>
          </TabsContent>

          {/* STYLE */}
          <TabsContent value="style" className="mt-4 space-y-4">
            <SectionTitle>Cím gradient</SectionTitle>
            <div className="flex gap-2 flex-wrap">
              {config.style.titleGradient.map((c, i) => (
                <ColorField
                  key={i}
                  label={`Stop ${i + 1}`}
                  value={c}
                  onChange={(next) => {
                    const arr = [...config.style.titleGradient] as [string, string, string];
                    arr[i] = next;
                    updateStyle({ titleGradient: arr });
                  }}
                />
              ))}
            </div>

            <SectionTitle>Border gradient</SectionTitle>
            <div className="flex gap-2 flex-wrap">
              {config.style.borderGradient.map((c, i) => (
                <ColorField
                  key={i}
                  label={`Border ${i + 1}`}
                  value={c}
                  onChange={(next) => {
                    const arr = [...config.style.borderGradient] as [string, string];
                    arr[i] = next;
                    updateStyle({ borderGradient: arr });
                  }}
                />
              ))}
            </div>

            <SectionTitle>Tipográfia</SectionTitle>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label className="text-xs text-white/70">Display</Label>
                <Select
                  value={config.style.fontDisplay}
                  onValueChange={(v) => updateStyle({ fontDisplay: v as FontPreset })}
                >
                  <SelectTrigger className="bg-white/5 border-white/15 text-white h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-neutral-950 border-white/15 text-white">
                    {DISPLAY_FONTS.map((f) => (
                      <SelectItem key={f} value={f}>{f}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-white/70">Body</Label>
                <Select
                  value={config.style.fontSans}
                  onValueChange={(v) => updateStyle({ fontSans: v as FontPreset })}
                >
                  <SelectTrigger className="bg-white/5 border-white/15 text-white h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-neutral-950 border-white/15 text-white">
                    {BODY_FONTS.map((f) => (
                      <SelectItem key={f} value={f}>{f}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <SectionTitle>Kialakítás</SectionTitle>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between mb-1.5">
                  <Label className="text-xs text-white/70">Sarok-lekerekítés</Label>
                  <span className="text-xs text-white/50 font-mono">{config.style.radius}px</span>
                </div>
                <Slider
                  min={16}
                  max={48}
                  step={1}
                  value={[config.style.radius]}
                  onValueChange={([v]) => updateStyle({ radius: v })}
                />
              </div>
              <div>
                <div className="flex justify-between mb-1.5">
                  <Label className="text-xs text-white/70">Holo intenzitás</Label>
                  <span className="text-xs text-white/50 font-mono">{config.style.holoIntensity.toFixed(2)}</span>
                </div>
                <Slider
                  min={0}
                  max={1.5}
                  step={0.05}
                  value={[config.style.holoIntensity]}
                  onValueChange={([v]) => updateStyle({ holoIntensity: v })}
                />
              </div>
              <div>
                <div className="flex justify-between mb-1.5">
                  <Label className="text-xs text-white/70">Részecske sűrűség</Label>
                  <span className="text-xs text-white/50 font-mono">{config.style.particleDensity.toFixed(2)}</span>
                </div>
                <Slider
                  min={0}
                  max={2}
                  step={0.1}
                  value={[config.style.particleDensity]}
                  onValueChange={([v]) => updateStyle({ particleDensity: v })}
                />
              </div>
            </div>
          </TabsContent>

          {/* LAYERS */}
          <TabsContent value="layers" className="mt-4">
            <LayersPanel
              layers={config.layers}
              onChange={(next: LayerConfigMap) => update({ layers: next })}
            />
          </TabsContent>
        </Tabs>
      </div>

      {/* Footer actions */}
      <div
        className="sticky bottom-0 px-5 py-4 border-t border-white/10 flex items-center gap-2"
        style={{
          background: "linear-gradient(180deg, rgba(0,0,0,0.2), rgba(0,0,0,0.55))",
          backdropFilter: "blur(14px)",
        }}
      >
        <Button
          onClick={onSave}
          className="flex-1 font-bold uppercase tracking-wider text-amber-950 border-0 hover:brightness-110"
          style={{
            background: "linear-gradient(180deg,#fff4d2,#ffd98f 55%,#df9a36)",
            boxShadow: "0 8px 20px rgba(223,154,54,0.35), inset 0 1px 0 rgba(255,255,255,0.7)",
          }}
        >
          <Save className="h-4 w-4 mr-1.5" />
          Mentés
        </Button>
        <Button
          onClick={onExport}
          disabled={exporting}
          variant="outline"
          className="border-amber-200/30 bg-white/5 text-white hover:bg-white/10 hover:text-white"
        >
          <Download className="h-4 w-4 mr-1.5" />
          {exporting ? "…" : "ZIP"}
        </Button>
        <Button
          onClick={onReset}
          variant="ghost"
          size="icon"
          className="text-white/60 hover:text-white hover:bg-white/10"
          aria-label="Reset"
        >
          <RotateCcw className="h-4 w-4" />
        </Button>
      </div>
    </aside>
  );
}

export { DEFAULT_CONFIG };
