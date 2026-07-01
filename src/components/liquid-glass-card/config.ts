import type { Rarity } from "./types";

export const STORAGE_KEY = "dawn-of-kings.card-config.v1";

export type FontPreset = "Fraunces" | "Cinzel" | "Playfair" | "Inter" | "Manrope" | "Space Grotesk";

export const FONT_STACKS: Record<FontPreset, string> = {
  Fraunces: '"Fraunces Variable", "Fraunces", ui-serif, Georgia, serif',
  Cinzel: '"Cinzel", ui-serif, Georgia, serif',
  Playfair: '"Playfair Display Variable", "Playfair Display", ui-serif, Georgia, serif',
  Inter: '"Inter", ui-sans-serif, system-ui, sans-serif',
  Manrope: '"Manrope Variable", "Manrope", ui-sans-serif, system-ui, sans-serif',
  "Space Grotesk": '"Space Grotesk Variable", "Space Grotesk", ui-sans-serif, system-ui, sans-serif',
};

export const DISPLAY_FONTS: FontPreset[] = ["Fraunces", "Cinzel", "Playfair"];
export const BODY_FONTS: FontPreset[] = ["Inter", "Manrope", "Space Grotesk"];

export type CardConfig = {
  content: {
    title: string;
    titleSmall: string;
    titleAccent: string;
  };
  image: {
    src: string;
    kind: "default" | "url" | "upload";
  };
  rarity: Rarity;
  style: {
    titleGradient: [string, string, string];
    borderGradient: [string, string];
    fontDisplay: FontPreset;
    fontSans: FontPreset;
    radius: number;
    holoIntensity: number;
    particleDensity: number;
  };
};

export const RARITY_PRESETS: Record<Rarity, { title: [string, string, string]; border: [string, string] }> = {
  legendary: {
    title: ["#fff4d2", "#ffd98f", "#df9a36"],
    border: ["#ffd98f", "#df9a36"],
  },
  epic: {
    title: ["#f8e2ff", "#d9a8ff", "#8a3fd1"],
    border: ["#d9a8ff", "#8a3fd1"],
  },
  rare: {
    title: ["#e6faff", "#9bdcff", "#3a8fd9"],
    border: ["#9bdcff", "#3a8fd9"],
  },
  common: {
    title: ["#f1f3f5", "#c2cad2", "#6f7986"],
    border: ["#c2cad2", "#6f7986"],
  },
};

export const DEFAULT_CONFIG: CardConfig = {
  content: {
    title: "Dawn",
    titleSmall: "of",
    titleAccent: "Kings",
  },
  image: {
    src: "default",
    kind: "default",
  },
  rarity: "legendary",
  style: {
    titleGradient: RARITY_PRESETS.legendary.title,
    borderGradient: RARITY_PRESETS.legendary.border,
    fontDisplay: "Fraunces",
    fontSans: "Inter",
    radius: 34,
    holoIntensity: 1,
    particleDensity: 1,
  },
};

export function applyRarityPreset(config: CardConfig, rarity: Rarity): CardConfig {
  const preset = RARITY_PRESETS[rarity];
  return {
    ...config,
    rarity,
    style: {
      ...config.style,
      titleGradient: preset.title,
      borderGradient: preset.border,
      holoIntensity: rarity === "legendary" ? 1 : rarity === "epic" ? 0.9 : rarity === "rare" ? 0.85 : 0.55,
      particleDensity: rarity === "legendary" ? 1 : rarity === "epic" ? 0.75 : rarity === "rare" ? 0.6 : 0.4,
    },
  };
}
