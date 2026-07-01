import type { LayerConfigMap } from "./layers";

export type Rarity = "common" | "rare" | "epic" | "legendary";

export interface Chip {
  label: string;
  dot?: boolean;
}

export interface LiquidGlassCardProps {
  /** Background image URL (rendered behind the glass) */
  image: string;
  /** Pre-title eyebrow (studio, category) */
  eyebrow?: string;
  /** Main title — first row, plain weight */
  title: string;
  /** Tiny connector word, e.g. "of" */
  titleSmall?: string;
  /** Second row — rendered with gradient gold treatment */
  titleAccent?: string;
  /** Body copy */
  description?: string;
  /** Bottom chips */
  chips?: Chip[];
  /** Top-right badge label, e.g. "Hot" */
  badge?: string;
  /** Top-line left text, e.g. "Verified realm" */
  toplineLeft?: string;
  /** Top-line right text, e.g. "Legendary / 09" */
  toplineRight?: string;
  /** CTA button label */
  ctaLabel?: string;
  /** CTA click handler */
  onCtaClick?: () => void;
  /** Rarity preset — drives gold tokens, holo intensity, particle count */
  rarity?: Rarity;
  /** Animation entry delay (s) */
  delay?: number;
  /** Disable 3D tilt + parallax */
  staticView?: boolean;
  /** Override the title gradient (3 stops) */
  titleGradient?: [string, string, string];
  /** Override the outer border gradient (2 stops) */
  borderGradient?: [string, string];
  /** Override display font stack */
  fontDisplay?: string;
  /** Override body font stack */
  fontSans?: string;
  /** Override outer border radius in px */
  radius?: number;
  /** Override holo shader intensity (0..1.5) */
  holoIntensity?: number;
  /** Multiplier for particle count (0..2) */
  particleDensity?: number;
  /** Per-layer overrides */
  layers?: LayerConfigMap;
}


