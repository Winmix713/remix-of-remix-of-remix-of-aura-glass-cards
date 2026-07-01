// Convert hex to HSL
function hexToHsl(hex: string): [number, number, number] {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / d + 2) / 6;
        break;
      case b:
        h = ((r - g) / d + 4) / 6;
        break;
    }
  }

  return [h * 360, s, l];
}

// Convert HSL to hex
function hslToHex(h: number, s: number, l: number): string {
  h = h % 360;
  s = Math.max(0, Math.min(1, s));
  l = Math.max(0, Math.min(1, l));

  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;

  let r = 0,
    g = 0,
    b = 0;

  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  const toHex = (v: number) => Math.round((v + m) * 255)
    .toString(16)
    .padStart(2, "0");

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export interface ColorPalette {
  name: string;
  colors: string[];
  description: string;
}

// Complementary: opposite on color wheel (180°)
export function generateComplementary(baseColor: string): ColorPalette {
  const [h, s, l] = hexToHsl(baseColor);
  const compliment = hslToHex((h + 180) % 360, s, l);

  return {
    name: "Complementary",
    colors: [baseColor, compliment],
    description: "Contrasting colors opposite on the color wheel",
  };
}

// Analogous: adjacent colors on color wheel (±30°)
export function generateAnalogous(baseColor: string): ColorPalette {
  const [h, s, l] = hexToHsl(baseColor);
  const left = hslToHex((h - 30 + 360) % 360, s, l);
  const right = hslToHex((h + 30) % 360, s, l);

  return {
    name: "Analogous",
    colors: [left, baseColor, right],
    description: "Harmonious colors next to each other on the wheel",
  };
}

// Triadic: 120° apart
export function generateTriadic(baseColor: string): ColorPalette {
  const [h, s, l] = hexToHsl(baseColor);
  const second = hslToHex((h + 120) % 360, s, l);
  const third = hslToHex((h + 240) % 360, s, l);

  return {
    name: "Triadic",
    colors: [baseColor, second, third],
    description: "Three colors evenly spaced around the wheel",
  };
}

// Split-complementary: ±75° from opposite
export function generateSplitComplementary(baseColor: string): ColorPalette {
  const [h, s, l] = hexToHsl(baseColor);
  const left = hslToHex((h + 150) % 360, s, l);
  const right = hslToHex((h + 210) % 360, s, l);

  return {
    name: "Split-Complementary",
    colors: [baseColor, left, right],
    description: "Base color with two colors adjacent to its complement",
  };
}

// Tetradic (Square): 90° apart
export function generateTetradic(baseColor: string): ColorPalette {
  const [h, s, l] = hexToHsl(baseColor);
  const second = hslToHex((h + 90) % 360, s, l);
  const third = hslToHex((h + 180) % 360, s, l);
  const fourth = hslToHex((h + 270) % 360, s, l);

  return {
    name: "Tetradic",
    colors: [baseColor, second, third, fourth],
    description: "Four colors forming a rectangle on the wheel",
  };
}

// Monochromatic: same hue, different lightness
export function generateMonochromatic(baseColor: string): ColorPalette {
  const [h, s, l] = hexToHsl(baseColor);
  const light = hslToHex(h, s * 0.5, Math.min(0.9, l + 0.2));
  const dark = hslToHex(h, s, Math.max(0.1, l - 0.2));

  return {
    name: "Monochromatic",
    colors: [light, baseColor, dark],
    description: "Different shades and tints of the same color",
  };
}

// Generate all palettes for a given color
export function generateAllPalettes(baseColor: string): ColorPalette[] {
  return [
    generateComplementary(baseColor),
    generateAnalogous(baseColor),
    generateTriadic(baseColor),
    generateSplitComplementary(baseColor),
    generateTetradic(baseColor),
    generateMonochromatic(baseColor),
  ];
}
