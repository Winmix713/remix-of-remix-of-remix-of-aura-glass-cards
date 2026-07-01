import { createFileRoute } from "@tanstack/react-router";

import { LiquidGlassCard } from "@/components/liquid-glass-card";
import { useCardConfig } from "@/components/liquid-glass-card/use-card-config";
import { CardStudio } from "@/components/card-studio";
import defaultImage from "@/assets/card-legendary.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dawn of Kings — Ultra Liquid Glass Card Studio" },
      {
        name: "description",
        content:
          "Élő szerkesztő prémium holografikus üvegkártyához — tartalom, téma, tipográfia és stílus valós időben. Mentés és export.",
      },
      { property: "og:title", content: "Dawn of Kings — Ultra Liquid Glass Card Studio" },
      {
        property: "og:description",
        content: "Élő szerkesztő prémium holografikus üvegkártyához.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { config, setConfig, save, reset, hydrated } = useCardConfig();
  const imageSrc = config.image.kind === "default" || !config.image.src || config.image.src === "default"
    ? defaultImage
    : config.image.src;

  return (
    <main className="min-h-dvh px-4 py-10 md:px-10 md:py-16">
      <header className="mx-auto max-w-6xl text-center">
        <p
          className="text-[11px] font-bold uppercase tracking-[0.32em]"
          style={{ color: "rgba(255, 220, 160, 0.7)" }}
        >
          Ultra Liquid Glass · Card Studio
        </p>
        <h1
          className="mt-3 text-balance text-3xl font-extrabold md:text-5xl"
          style={{
            fontFamily: "var(--font-display)",
            background: "linear-gradient(180deg, #fff8ef 0%, #ffe2a8 55%, #c98a2a 100%)",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            WebkitTextFillColor: "transparent",
            letterSpacing: "-0.03em",
            lineHeight: 1,
          }}
        >
          Tervezz saját kártyát
        </h1>
        <p
          className="mx-auto mt-3 max-w-xl text-sm md:text-base"
          style={{ color: "rgba(255, 247, 233, 0.72)" }}
        >
          Szerkeszd élőben. Mentsd el a főoldalra. Töltsd le a teljes komponens-csomagot ZIP-ben.
        </p>
      </header>

      <section
        className="mx-auto mt-12 grid max-w-6xl items-start gap-10 justify-items-center lg:grid-cols-[minmax(360px,520px)_minmax(360px,440px)] lg:gap-14"
      >
        <div className="flex justify-center w-full">
          {hydrated && (
            <LiquidGlassCard
              key={`${config.rarity}-${config.style.fontDisplay}`}
              image={imageSrc}
              title={config.content.title}
              titleSmall={config.content.titleSmall || undefined}
              titleAccent={config.content.titleAccent || undefined}
              rarity={config.rarity}
              titleGradient={config.style.titleGradient}
              borderGradient={config.style.borderGradient}
              fontDisplay={config.style.fontDisplay}
              fontSans={config.style.fontSans}
              radius={config.style.radius}
              holoIntensity={config.style.holoIntensity}
              particleDensity={config.style.particleDensity}
              layers={config.layers}
            />
          )}
        </div>

        <CardStudio config={config} setConfig={setConfig} save={save} reset={reset} />
      </section>
    </main>
  );
}
