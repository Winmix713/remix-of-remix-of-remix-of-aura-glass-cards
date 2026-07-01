import JSZip from "jszip";
import type { CardConfig } from "@/components/liquid-glass-card/config";
import cardSource from "@/components/liquid-glass-card/index.tsx?raw";
import shaderSource from "@/components/liquid-glass-card/holo-shader.ts?raw";
import typesSource from "@/components/liquid-glass-card/types.ts?raw";
import defaultImage from "@/assets/card-legendary.jpg";

function generateCss(config: CardConfig): string {
  const [g1, g2, g3] = config.style.titleGradient;
  const [b1, b2] = config.style.borderGradient;
  return `/* Liquid Glass Card — exported design tokens */
:root {
  --font-display: "${config.style.fontDisplay}", ui-serif, Georgia, serif;
  --font-sans: "${config.style.fontSans}", ui-sans-serif, system-ui, sans-serif;
}

[data-rarity="${config.rarity}"] {
  --gold-1: ${g1};
  --gold-2: ${g2};
  --gold-3: ${g3};
  --border-1: ${b1};
  --border-2: ${b2};
  --rarity-particles: ${Math.round(8 * config.style.particleDensity)};
  --rarity-holo-intensity: ${config.style.holoIntensity};
}

@keyframes dokFloatUp {
  0% { transform: translateY(0) scale(.6); opacity: 0; }
  12% { opacity: .95; }
  82% { opacity: .7; }
  100% { transform: translateY(-520px) scale(1.08); opacity: 0; }
}
@keyframes dokBorderFlow {
  0% { background-position: 0% 50%; }
  100% { background-position: 300% 50%; }
}
@keyframes dokPulse {
  0% { box-shadow: 0 0 0 0 rgba(255, 85, 55, 0.6); }
  70% { box-shadow: 0 0 0 8px rgba(255, 85, 55, 0); }
  100% { box-shadow: 0 0 0 0 rgba(255, 85, 55, 0); }
}
`;
}

function generateReadme(config: CardConfig): string {
  return `# Liquid Glass Card

Exported from the Card Studio.

## Install

\`\`\`bash
bun add gsap
bun add @fontsource-variable/fraunces @fontsource/inter
\`\`\`

## Files

- \`LiquidGlassCard.tsx\` — the React component
- \`holo-shader.ts\` — WebGL holographic surface
- \`types.ts\` — TypeScript types
- \`card.css\` — design tokens (import in your global CSS)
- \`card-config.json\` — the saved configuration
- \`assets/background.jpg\` — background image

## Usage

\`\`\`tsx
import { LiquidGlassCard } from "./LiquidGlassCard";
import background from "./assets/background.jpg";
import "./card.css";

<LiquidGlassCard
  image={background}
  rarity="${config.rarity}"
  title="${config.content.title}"
  titleSmall="${config.content.titleSmall}"
  titleAccent="${config.content.titleAccent}"
  titleGradient={${JSON.stringify(config.style.titleGradient)}}
  borderGradient={${JSON.stringify(config.style.borderGradient)}}
  radius={${config.style.radius}}
  holoIntensity={${config.style.holoIntensity}}
  particleDensity={${config.style.particleDensity}}
/>
\`\`\`
`;
}

async function fetchImageBlob(src: string): Promise<Blob | null> {
  try {
    const res = await fetch(src);
    if (!res.ok) return null;
    return await res.blob();
  } catch {
    return null;
  }
}

export async function exportCardZip(config: CardConfig): Promise<void> {
  const zip = new JSZip();
  const folder = zip.folder("liquid-glass-card")!;

  folder.file("README.md", generateReadme(config));
  folder.file("card-config.json", JSON.stringify(config, null, 2));
  folder.file("LiquidGlassCard.tsx", cardSource);
  folder.file("holo-shader.ts", shaderSource);
  folder.file("types.ts", typesSource);
  folder.file("card.css", generateCss(config));

  const assets = folder.folder("assets")!;
  const imageSrc = config.image.kind === "default" ? defaultImage : config.image.src;
  if (imageSrc.startsWith("data:")) {
    const [meta, data] = imageSrc.split(",");
    const mime = /data:(.*?);base64/.exec(meta)?.[1] ?? "image/jpeg";
    const ext = mime.split("/")[1]?.split("+")[0] ?? "jpg";
    assets.file(`background.${ext}`, data, { base64: true });
  } else {
    const blob = await fetchImageBlob(imageSrc);
    if (blob) {
      const ext = (blob.type.split("/")[1] ?? "jpg").split("+")[0];
      assets.file(`background.${ext}`, blob);
    }
  }

  const blob = await zip.generateAsync({ type: "blob" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `liquid-glass-card-${config.rarity}.zip`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
