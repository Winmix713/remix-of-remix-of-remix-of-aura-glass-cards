import { useState, useCallback, useEffect, type ChangeEvent } from "react";
import { Download, Save, RotateCcw, Upload, Sparkles, Undo2, Redo2 } from "lucide-react";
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
import { useCardHistory } from "@/hooks/useCardHistory";
import { useKeyboardShortcuts, formatShortcut } from "@/hooks/useKeyboardShortcuts";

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
          className="flex items-center gap-2 rounded-md border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-white/85 hover:border-white/30 transition-all duration-200 color-btn"
          aria-label={`Change ${label}`}
        >
          <span
            className="h-4 w-4 rounded-sm border border-white/25 transition-transform duration-200"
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
            className="h-9 w-9 cursor-pointer rounded border border-white/15 bg-transparent hover:border-white/40 transition-colors"
          />
          <Input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="h-9 bg-white/5 border-white/15 text-xs font-mono uppercase text-white input-focused"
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

export function CardStudio({ config: initialConfig, setConfig: setExternalConfig, save, reset: resetExternal }: Props) {
  const [exporting, setExporting] = useState(false);
  const history = useCardHistory(initialConfig);

  // Sync external setConfig with history
  useEffect(() => {
    setExternalConfig(history.config);
  }, [history.config, setExternalConfig]);

  const update = useCallback(
    (patch: Partial<CardConfig>) => {
      const newConfig = { ...history.config, ...patch };
      history.push(newConfig);
    },
    [history],
  );

  const updateContent = (patch: Partial<CardConfig["content"]>) =>
    update({ content: { ...history.config.content, ...patch } });

  const updateStyle = (patch: Partial<CardConfig["style"]>) =>
    update({ style: { ...history.config.style, ...patch } });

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

  const onSave = useCallback(() => {
    if (save(history.config)) toast.success("Konfiguráció mentve", { description: "Frissítés után is ez marad." });
    else toast.error("Mentés sikertelen");
  }, [save, history.config]);

  const onReset = useCallback(() => {
    history.reset(DEFAULT_CONFIG);
    resetExternal();
    toast("Visszaállítva alapértelmezettre");
  }, [history, resetExternal]);

  const onUndo = useCallback(() => {
    history.undo();
    toast.success("Visszavonva", { duration: 1500 });
  }, [history]);

  const onRedo = useCallback(() => {
    history.redo();
    toast.success("Ismételt", { duration: 1500 });
  }, [history]);

  const onExport = useCallback(async () => {
    setExporting(true);
    try {
      await exportCardZip(history.config);
      toast.success("ZIP letöltve");
    } catch (err) {
      console.error(err);
      toast.error("Export sikertelen");
    } finally {
      setExporting(false);
    }
  }, [history.config]);

  const onRarityChange = (r: Rarity) => {
    const newConfig = applyRarityPreset(history.config, r);
    history.push(newConfig);
  };

  // Register keyboard shortcuts
  useKeyboardShortcuts({
    onSave,
    onUndo: history.canUndo ? onUndo : undefined,
    onRedo: history.canRedo ? onRedo : undefined,
  });

  return (
    <aside
      role="region"
      aria-label="Card studio"
      className="relative w-full max-w-[440px] sm:max-w-[520px] lg:max-w-[640px] overflow-hidden rounded-2xl sm:rounded-3xl border border-amber-200/15 text-white min-h-screen sm:min-h-auto flex flex-col"
      style={{
        background:
          "linear-gradient(160deg, rgba(255,255,255,0.06), rgba(24,14,6,0.6)), linear-gradient(180deg, rgba(255,214,144,0.04), rgba(0,0,0,0.35))",
        boxShadow:
          "inset 0 1px 0 rgba(255,255,255,0.12), 0 30px 80px rgba(0,0,0,0.55), 0 0 60px rgba(255,176,64,0.08)",
        backdropFilter: "blur(20px) saturate(140%)",
      }}
    >
      {/* Header */}
      <div className="px-4 sm:px-5 pt-4 sm:pt-5 pb-2 sm:pb-3 flex items-center justify-between border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <div
            className="grid place-items-center h-8 w-8 sm:h-9 sm:w-9 rounded-lg sm:rounded-xl shrink-0"
            style={{
              background: "linear-gradient(180deg,#fff4d2,#df9a36)",
              boxShadow: "0 6px 16px rgba(223,154,54,0.35), inset 0 1px 0 rgba(255,255,255,0.6)",
            }}
          >
            <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-950" />
          </div>
          <div className="min-w-0">
            <div
              className="text-sm sm:text-base font-bold tracking-tight truncate"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Card Studio
            </div>
            <div className="text-[9px] sm:text-[10px] uppercase tracking-[0.22em] text-white/50 truncate">
              Live preview
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 sm:px-5 pt-3 sm:pt-4 pb-4 sm:pb-5">
        <Tabs defaultValue="content" className="w-full flex flex-col">
          <TabsList className="w-full grid grid-cols-3 sm:grid-cols-5 gap-1 bg-white/5 border border-white/10 p-1 h-auto mb-3 sm:mb-4 shrink-0">
            <TabsTrigger value="content" className="text-xs py-2">
              <span className="hidden sm:inline">Content</span>
              <span className="sm:hidden">Text</span>
            </TabsTrigger>
            <TabsTrigger value="image" className="text-xs py-2">
              <span className="hidden sm:inline">Image</span>
              <span className="sm:hidden">Img</span>
            </TabsTrigger>
            <TabsTrigger value="theme" className="text-xs py-2">
              <span className="hidden sm:inline">Theme</span>
              <span className="sm:hidden">Rare</span>
            </TabsTrigger>
            <TabsTrigger value="style" className="hidden sm:inline-flex text-xs py-2">Style</TabsTrigger>
            <TabsTrigger value="layers" className="hidden sm:inline-flex text-xs py-2">Layers</TabsTrigger>
            <TabsTrigger value="style" className="sm:hidden text-xs py-2">Style</TabsTrigger>
            <TabsTrigger value="layers" className="sm:hidden text-xs py-2">Layers</TabsTrigger>
          </TabsList>

          {/* CONTENT */}
          <TabsContent value="content" className="mt-0 sm:mt-4 space-y-2 sm:space-y-3">
            <SectionTitle>Szöveg</SectionTitle>
            <div className="space-y-1">
              <Label className="text-xs text-white/70">Főcím</Label>
              <Input
                value={history.config.content.title}
                maxLength={24}
                onChange={(e) => updateContent({ title: e.target.value })}
                className="bg-white/5 border-white/15 text-white text-sm h-9 input-focused"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-white/70">Kötőszó</Label>
              <Input
                value={history.config.content.titleSmall}
                maxLength={8}
                onChange={(e) => updateContent({ titleSmall: e.target.value })}
                className="bg-white/5 border-white/15 text-white text-sm h-9 input-focused"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-white/70">Akcentus szó</Label>
              <Input
                value={history.config.content.titleAccent}
                maxLength={20}
                onChange={(e) => updateContent({ titleAccent: e.target.value })}
                className="bg-white/5 border-white/15 text-white text-sm h-9 input-focused"
              />
            </div>
          </TabsContent>

          {/* IMAGE */}
          <TabsContent value="image" className="mt-0 sm:mt-4 space-y-2 sm:space-y-3">
            <SectionTitle>Háttérkép</SectionTitle>
            <label
              className="flex flex-col items-center justify-center gap-2 h-24 sm:h-28 rounded-lg sm:rounded-xl border border-dashed border-white/20 bg-white/5 cursor-pointer hover:border-amber-200/40 hover:bg-white/8 transition-all text-center px-3 sm:px-4"
            >
              <Upload className="h-4 w-4 sm:h-5 sm:w-5 text-amber-200/80" />
              <div className="text-xs text-white/70">Húzd ide, vagy kattints</div>
              <div className="text-[10px] text-white/40">JPG / PNG · max 4MB</div>
              <input type="file" accept="image/*" className="hidden" onChange={onImageUpload} />
            </label>
            <div className="space-y-1">
              <Label className="text-xs text-white/70">…vagy külső URL</Label>
              <Input
                placeholder="https://..."
                value={history.config.image.kind === "url" ? history.config.image.src : ""}
                onChange={(e) => update({ image: { src: e.target.value, kind: "url" } })}
                className="bg-white/5 border-white/15 text-white text-sm h-9 input-focused"
              />
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="w-full text-white/70 hover:text-white hover:bg-white/10 h-8"
              onClick={() => update({ image: { src: "default", kind: "default" } })}
            >
              <RotateCcw className="h-3 w-3 mr-1.5" />
              Alapértelmezett
            </Button>
          </TabsContent>

          {/* THEME */}
          <TabsContent value="theme" className="mt-0 sm:mt-4 space-y-2 sm:space-y-3">
            <SectionTitle>Ritkasági téma</SectionTitle>
            <div className="grid grid-cols-2 gap-2">
              {RARITIES.map((r) => {
                const active = history.config.rarity === r.key;
                return (
                  <button
                    key={r.key}
                    type="button"
                    onClick={() => onRarityChange(r.key)}
                    className="relative overflow-hidden rounded-lg sm:rounded-xl border p-2 sm:p-3 text-left transition-all rarity-btn"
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
                      className="h-8 sm:h-10 w-full rounded-md mb-1.5 sm:mb-2"
                      style={{ background: r.swatch, boxShadow: "inset 0 1px 0 rgba(255,255,255,0.3)" }}
                    />
                    <div className="text-xs font-bold uppercase tracking-wider truncate">{r.label}</div>
                  </button>
                );
              })}
            </div>
          </TabsContent>

          {/* STYLE */}
          <TabsContent value="style" className="mt-0 sm:mt-4 space-y-3 sm:space-y-4">
            <SectionTitle>Cím gradient</SectionTitle>
            <div className="flex gap-2 flex-wrap">
              {history.config.style.titleGradient.map((c, i) => (
                <ColorField
                  key={i}
                  label={`Stop ${i + 1}`}
                  value={c}
                  onChange={(next) => {
                    const arr = [...history.config.style.titleGradient] as [string, string, string];
                    arr[i] = next;
                    updateStyle({ titleGradient: arr });
                  }}
                />
              ))}
            </div>

            <SectionTitle>Border gradient</SectionTitle>
            <div className="flex gap-2 flex-wrap">
              {history.config.style.borderGradient.map((c, i) => (
                <ColorField
                  key={i}
                  label={`Border ${i + 1}`}
                  value={c}
                  onChange={(next) => {
                    const arr = [...history.config.style.borderGradient] as [string, string];
                    arr[i] = next;
                    updateStyle({ borderGradient: arr });
                  }}
                />
              ))}
            </div>

            <SectionTitle>Tipográfia</SectionTitle>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs text-white/70">Display</Label>
                <Select
                  value={history.config.style.fontDisplay}
                  onValueChange={(v) => updateStyle({ fontDisplay: v as FontPreset })}
                >
                  <SelectTrigger className="bg-white/5 border-white/15 text-white h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-neutral-950 border-white/15 text-white">
                    {DISPLAY_FONTS.map((f) => (
                      <SelectItem key={f} value={f} className="text-xs">{f}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-white/70">Body</Label>
                <Select
                  value={history.config.style.fontSans}
                  onValueChange={(v) => updateStyle({ fontSans: v as FontPreset })}
                >
                  <SelectTrigger className="bg-white/5 border-white/15 text-white h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-neutral-950 border-white/15 text-white">
                    {BODY_FONTS.map((f) => (
                      <SelectItem key={f} value={f} className="text-xs">{f}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <SectionTitle>Kialakítás</SectionTitle>
            <div className="space-y-2.5 sm:space-y-3">
              <div>
                <div className="flex justify-between mb-1.5">
                  <Label className="text-xs text-white/70">Sarok-lekerekítés</Label>
                  <span className="text-xs text-white/50 font-mono">{history.config.style.radius}px</span>
                </div>
                <Slider
                  min={16}
                  max={48}
                  step={1}
                  value={[history.config.style.radius]}
                  onValueChange={([v]) => updateStyle({ radius: v })}
                />
              </div>
              <div>
                <div className="flex justify-between mb-1.5">
                  <Label className="text-xs text-white/70">Holo intenzitás</Label>
                  <span className="text-xs text-white/50 font-mono">{history.config.style.holoIntensity.toFixed(2)}</span>
                </div>
                <Slider
                  min={0}
                  max={1.5}
                  step={0.05}
                  value={[history.config.style.holoIntensity]}
                  onValueChange={([v]) => updateStyle({ holoIntensity: v })}
                />
              </div>
              <div>
                <div className="flex justify-between mb-1.5">
                  <Label className="text-xs text-white/70">Részecske sűrűség</Label>
                  <span className="text-xs text-white/50 font-mono">{history.config.style.particleDensity.toFixed(2)}</span>
                </div>
                <Slider
                  min={0}
                  max={2}
                  step={0.1}
                  value={[history.config.style.particleDensity]}
                  onValueChange={([v]) => updateStyle({ particleDensity: v })}
                />
              </div>
            </div>
          </TabsContent>

          {/* LAYERS */}
          <TabsContent value="layers" className="mt-0 sm:mt-4">
            <LayersPanel
              layers={history.config.layers}
              onChange={(next: LayerConfigMap) => update({ layers: next })}
            />
          </TabsContent>
        </Tabs>
      </div>

      {/* Footer actions */}
      <div
        className="sticky bottom-0 px-3 sm:px-5 py-3 sm:py-4 border-t border-white/10 flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap"
        style={{
          background: "linear-gradient(180deg, rgba(0,0,0,0.2), rgba(0,0,0,0.55))",
          backdropFilter: "blur(14px)",
        }}
      >
        <Button
          onClick={onSave}
          className="flex-1 sm:flex-none sm:flex-1 font-bold uppercase tracking-wider text-amber-950 border-0 hover:brightness-110 h-8 sm:h-9 text-xs sm:text-sm"
          style={{
            background: "linear-gradient(180deg,#fff4d2,#ffd98f 55%,#df9a36)",
            boxShadow: "0 8px 20px rgba(223,154,54,0.35), inset 0 1px 0 rgba(255,255,255,0.7)",
          }}
          title={formatShortcut("save")}
        >
          <Save className="h-3 w-3 sm:h-4 sm:w-4 mr-1.5" />
          <span className="hidden sm:inline">Mentés</span>
          <span className="sm:hidden">Save</span>
        </Button>
        <Button
          onClick={onUndo}
          disabled={!history.canUndo}
          variant="ghost"
          size="sm"
          className="text-white/60 hover:text-white hover:bg-white/10 disabled:opacity-40 h-8 w-8 p-0"
          aria-label="Undo"
          title={`Undo ${formatShortcut("undo")}`}
        >
          <Undo2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        </Button>
        <Button
          onClick={onRedo}
          disabled={!history.canRedo}
          variant="ghost"
          size="sm"
          className="text-white/60 hover:text-white hover:bg-white/10 disabled:opacity-40 h-8 w-8 p-0"
          aria-label="Redo"
          title={`Redo ${formatShortcut("redo")}`}
        >
          <Redo2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        </Button>
        <Button
          onClick={onExport}
          disabled={exporting}
          variant="outline"
          className="border-amber-200/30 bg-white/5 text-white hover:bg-white/10 hover:text-white h-8 sm:h-9 text-xs sm:text-sm px-2 sm:px-3"
        >
          <Download className="h-3 w-3 sm:h-4 sm:w-4 sm:mr-1.5" />
          <span className="hidden sm:inline ml-1.5">{exporting ? "…" : "ZIP"}</span>
          <span className="sm:hidden">{exporting ? "…" : "Z"}</span>
        </Button>
        <Button
          onClick={onReset}
          variant="ghost"
          size="sm"
          className="text-white/60 hover:text-white hover:bg-white/10 h-8 w-8 p-0"
          aria-label="Reset to default"
          title="Reset"
        >
          <RotateCcw className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        </Button>
      </div>
    </aside>
  );
}

export { DEFAULT_CONFIG };
