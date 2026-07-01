import type { CSSProperties } from "react";

export type LayerId =
  | "outer"
  | "ambient"
  | "shell"
  | "media"
  | "vignette"
  | "holo"
  | "colorLights"
  | "liquidGlass"
  | "bottomFade"
  | "particles"
  | "specular"
  | "border"
  | "topline"
  | "badge"
  | "content";

export const LAYER_ORDER: LayerId[] = [
  "outer",
  "ambient",
  "shell",
  "media",
  "vignette",
  "holo",
  "colorLights",
  "liquidGlass",
  "bottomFade",
  "particles",
  "specular",
  "border",
  "topline",
  "badge",
  "content",
];

export const LAYER_LABELS: Record<LayerId, string> = {
  outer: "Outer container",
  ambient: "Ambient glow",
  shell: "Inner shell",
  media: "Media",
  vignette: "Vignette",
  holo: "Holo shader",
  colorLights: "Color lights",
  liquidGlass: "Liquid glass",
  bottomFade: "Bottom fade",
  particles: "Particles",
  specular: "Specular",
  border: "Animated border",
  topline: "Topline",
  badge: "Badge",
  content: "Content panel",
};

export type BlendMode =
  | "normal"
  | "screen"
  | "overlay"
  | "multiply"
  | "soft-light"
  | "lighten"
  | "color-dodge";

export const BLEND_MODES: BlendMode[] = [
  "normal",
  "screen",
  "overlay",
  "multiply",
  "soft-light",
  "lighten",
  "color-dodge",
];

export interface LayerBase {
  visible: boolean;
  opacity: number; // 0..1
  blend: BlendMode;
  x: number; // px offset
  y: number; // px offset
  w: number; // % scale (100 = original size)
  h: number; // % scale
  rotate: number; // deg
}

export interface LayerConfigMap {
  outer: LayerBase & { radius: number; borderColor: string; shadow: number };
  ambient: LayerBase & { color: string; blur: number };
  shell: LayerBase & { tint: string; blur: number };
  media: LayerBase & { zoom: number };
  vignette: LayerBase & { strength: number };
  holo: LayerBase & { intensity: number };
  colorLights: LayerBase;
  liquidGlass: LayerBase & { blur: number; saturate: number; tint: string };
  bottomFade: LayerBase & { color: string; height: number };
  particles: LayerBase & { density: number; color: string };
  specular: LayerBase & { intensity: number };
  border: LayerBase & { speed: number; width: number };
  topline: LayerBase;
  badge: LayerBase;
  content: LayerBase;
}

const base = (over: Partial<LayerBase> = {}): LayerBase => ({
  visible: true,
  opacity: 1,
  blend: "normal",
  x: 0,
  y: 0,
  w: 100,
  h: 100,
  rotate: 0,
  ...over,
});

export const DEFAULT_LAYERS: LayerConfigMap = {
  outer: { ...base(), radius: 34, borderColor: "#ffe5b9", shadow: 1 },
  ambient: { ...base({ blend: "normal" }), color: "#ffb040", blur: 18 },
  shell: { ...base(), tint: "#120a05", blur: 2 },
  media: { ...base(), zoom: 1.05 },
  vignette: { ...base(), strength: 1 },
  holo: { ...base({ blend: "screen", opacity: 1 }), intensity: 1 },
  colorLights: { ...base({ blend: "screen", opacity: 0.94 }) },
  liquidGlass: { ...base(), blur: 18, saturate: 145, tint: "#ffffff" },
  bottomFade: { ...base(), color: "#080503", height: 31 },
  particles: { ...base(), density: 1, color: "#ffe1a0" },
  specular: { ...base({ opacity: 0.22 }), intensity: 1 },
  border: { ...base({ opacity: 0.7 }), speed: 8, width: 1 },
  topline: { ...base() },
  badge: { ...base() },
  content: { ...base() },
};

/**
 * Compose per-layer transforms/opacity/blend/visibility on top of a base style.
 * Uses additive transform so existing `translate3d(--tx,--ty,0)` etc. remain intact.
 */
export function applyLayer(l: LayerBase, styleBase: CSSProperties): CSSProperties {
  if (!l.visible) {
    return { ...styleBase, display: "none" };
  }
  const scale = `scale(${(l.w / 100).toFixed(3)}, ${(l.h / 100).toFixed(3)})`;
  const translate = l.x || l.y ? `translate(${l.x}px, ${l.y}px)` : "";
  const rotate = l.rotate ? `rotate(${l.rotate}deg)` : "";
  const extra = [translate, scale, rotate].filter(Boolean).join(" ");
  const prevTransform = (styleBase.transform as string | undefined) ?? "";
  const transform = extra ? `${prevTransform} ${extra}`.trim() : prevTransform || undefined;

  const baseOpacity = typeof styleBase.opacity === "number" ? styleBase.opacity : 1;
  const opacity = baseOpacity * l.opacity;

  const blend: CSSProperties["mixBlendMode"] =
    l.blend === "normal" ? styleBase.mixBlendMode : (l.blend as CSSProperties["mixBlendMode"]);

  return {
    ...styleBase,
    transform,
    opacity,
    mixBlendMode: blend,
  };
}
