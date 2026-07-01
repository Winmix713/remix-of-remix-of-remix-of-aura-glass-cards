import { useEffect, useRef } from "react";
import { gsap } from "gsap";

import { initHoloShader, type HoloState } from "./holo-shader";
import { DEFAULT_LAYERS, applyLayer, type LayerConfigMap, type LayerId } from "./layers";
import type { LiquidGlassCardProps, Rarity } from "./types";

export type { LiquidGlassCardProps, Rarity, Chip } from "./types";

const RARITY_HOLO: Record<Rarity, { intensity: number; paletteShift: number }> = {
  legendary: { intensity: 1.0, paletteShift: 0.0 },
  epic: { intensity: 0.9, paletteShift: 0.55 },
  rare: { intensity: 0.85, paletteShift: 0.75 },
  common: { intensity: 0.55, paletteShift: 0.35 },
};

const RARITY_PARTICLES: Record<Rarity, number> = {
  legendary: 8,
  epic: 6,
  rare: 5,
  common: 3,
};

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const lerp = (a: number, b: number, n: number) => a + (b - a) * n;

export function LiquidGlassCard({
  image,
  eyebrow,
  title,
  titleSmall,
  titleAccent,
  description,
  chips = [],
  badge,
  toplineLeft,
  toplineRight,
  ctaLabel,

  onCtaClick,
  rarity = "legendary",
  delay = 0,
  staticView = false,
  titleGradient,
  borderGradient,
  fontDisplay,
  fontSans,
  radius,
  holoIntensity,
  particleDensity = 1,
  layers,
}: LiquidGlassCardProps) {
  const L: LayerConfigMap = layers ?? DEFAULT_LAYERS;
  const layerProps = (id: LayerId) => ({
    "data-layer": id as string,
  });
  const cardRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<HoloState & { tx: number; ty: number; ttx: number; tty: number; ho: number }>({
    px: 0.5,
    py: 0.5,
    hov: 0,
    intensity: holoIntensity ?? RARITY_HOLO[rarity].intensity,
    paletteShift: RARITY_HOLO[rarity].paletteShift,
    tx: 0,
    ty: 0,
    ttx: 0,
    tty: 0,
    ho: 0,
  });

  // Keep shader state in sync when props change
  useEffect(() => {
    stateRef.current.intensity = holoIntensity ?? RARITY_HOLO[rarity].intensity;
    stateRef.current.paletteShift = RARITY_HOLO[rarity].paletteShift;
  }, [holoIntensity, rarity]);


  // Entry animation + tilt loop
  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const interactive = !staticView && !reduced;

    if (reduced) {
      gsap.set(card, { opacity: 1, y: 0, scale: 1 });
    } else {
      gsap.set(card, { opacity: 0, y: 24, scale: 0.96 });
      gsap.to(card, { opacity: 1, y: 0, scale: 1, duration: 1.45, ease: "expo.out", delay });
      gsap.fromTo(
        card.querySelectorAll("[data-anim]"),
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.9, stagger: 0.07, delay: delay + 0.45, ease: "power3.out" },
      );
    }

    if (!interactive) return;

    const s = stateRef.current;
    const onMove = (e: PointerEvent) => {
      const rect = card.getBoundingClientRect();
      const px = clamp((e.clientX - rect.left) / rect.width, 0, 1);
      const py = clamp((e.clientY - rect.top) / rect.height, 0, 1);
      s.ttx = (px - 0.5) * 2;
      s.tty = (py - 0.5) * 2;
      s.px = px;
      s.py = py;
      s.ho = 1;
      card.style.setProperty("--mx", `${(px * 100).toFixed(2)}%`);
      card.style.setProperty("--my", `${(py * 100).toFixed(2)}%`);
    };
    const onLeave = () => {
      s.ttx = 0;
      s.tty = 0;
      s.px = 0.5;
      s.py = 0.5;
      s.ho = 0;
      card.style.setProperty("--mx", "50%");
      card.style.setProperty("--my", "50%");
    };
    const onFocus = () => {
      card.style.setProperty("--mx", "50%");
      card.style.setProperty("--my", "35%");
    };
    card.addEventListener("pointermove", onMove);
    card.addEventListener("pointerleave", onLeave);
    card.addEventListener("blur", onLeave);
    card.addEventListener("focus", onFocus);

    let raf = 0;
    const tick = () => {
      s.tx = lerp(s.tx, s.ttx, 0.12);
      s.ty = lerp(s.ty, s.tty, 0.12);
      s.hov = lerp(s.hov, s.ho, 0.08);
      const rx = s.ty * -10;
      const ry = s.tx * 10;
      card.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
      card.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
      card.style.setProperty("--tx", `${(s.tx * 10).toFixed(2)}px`);
      card.style.setProperty("--ty", `${(s.ty * 10).toFixed(2)}px`);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      card.removeEventListener("pointermove", onMove);
      card.removeEventListener("pointerleave", onLeave);
      card.removeEventListener("blur", onLeave);
      card.removeEventListener("focus", onFocus);
    };
  }, [delay, staticView]);

  // WebGL holo shader — only when card is in viewport
  useEffect(() => {
    const canvas = canvasRef.current;
    const card = cardRef.current;
    if (!canvas || !card) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let cleanup: (() => void) | null = null;
    const opts = RARITY_HOLO[rarity];

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !cleanup) {
            cleanup = initHoloShader(canvas, stateRef.current, opts);
          } else if (!entry.isIntersecting && cleanup) {
            cleanup();
            cleanup = null;
          }
        }
      },
      { threshold: 0.05 },
    );
    io.observe(card);

    return () => {
      io.disconnect();
      cleanup?.();
    };
  }, [rarity]);

  const particleCount = Math.max(0, Math.round(RARITY_PARTICLES[rarity] * particleDensity * L.particles.density));
  const accessibleLabel = `${title}${titleAccent ? " " + titleAccent : ""} — ${rarity} card`;
  const effectiveRadius = radius ?? L.outer.radius;
  const styleOverrides: React.CSSProperties = {};
  if (titleGradient) {
    (styleOverrides as Record<string, string>)["--gold-1"] = titleGradient[0];
    (styleOverrides as Record<string, string>)["--gold-2"] = titleGradient[1];
    (styleOverrides as Record<string, string>)["--gold-3"] = titleGradient[2];
  }
  if (borderGradient) {
    (styleOverrides as Record<string, string>)["--border-1"] = borderGradient[0];
    (styleOverrides as Record<string, string>)["--border-2"] = borderGradient[1];
  }
  if (fontDisplay) (styleOverrides as Record<string, string>)["--font-display"] = fontDisplay;
  if (fontSans) (styleOverrides as Record<string, string>)["--font-sans"] = fontSans;


  return (
    <article
      ref={cardRef}
      tabIndex={0}
      role="article"
      aria-label={accessibleLabel}
      data-rarity={rarity}
      data-layer="outer"
      className="dok-card"
      hidden={!L.outer.visible}
      style={
        {
          "--card-w": "min(100%, 372px)",
          "--card-h": "536px",
          "--radius-outer": `${effectiveRadius}px`,
          "--radius-inner": `${Math.max(6, effectiveRadius - 6)}px`,
          "--rx": "0deg",
          "--ry": "0deg",
          "--tx": "0px",
          "--ty": "0px",
          "--mx": "50%",
          "--my": "50%",
          ...styleOverrides,
          position: "relative",
          width: "var(--card-w)",
          height: "var(--card-h)",
          padding: 6,
          borderRadius: "var(--radius-outer)",
          border: `1px solid ${L.outer.borderColor}22`,
          background:
            "linear-gradient(165deg, rgba(255,255,255,0.08), rgba(70,34,15,0.76)), linear-gradient(180deg, rgba(255,214,144,0.06), rgba(0,0,0,0.18))",
          boxShadow:
            `inset 0 1px 0 rgba(255,255,255,0.12), inset 0 20px 44px rgba(255,240,220,0.04), 0 ${42 * L.outer.shadow}px ${100 * L.outer.shadow}px rgba(0,0,0,${0.58 * L.outer.shadow}), 0 0 90px rgba(var(--rarity-glow), 0.10)`,
          transformStyle: "preserve-3d",
          transform: "rotateX(var(--rx)) rotateY(var(--ry)) translateZ(0)",
          transition: "box-shadow 260ms ease",
          isolation: "isolate",
          outline: "none",
          willChange: "transform",
          fontFamily: fontSans ?? "var(--font-sans)",
          color: "#fff9f0",
          opacity: L.outer.opacity,
        } as React.CSSProperties
      }
    >

      {/* Ambient outer glow */}
      <div
        {...layerProps("ambient")}
        aria-hidden
        style={applyLayer(L.ambient, {
          position: "absolute",
          inset: -18,
          borderRadius: 40,
          background:
            `radial-gradient(340px circle at var(--mx) var(--my), ${L.ambient.color}22, transparent 62%), radial-gradient(240px circle at 50% 100%, var(--rarity-accent-b), transparent 65%), radial-gradient(220px circle at 15% 18%, var(--rarity-accent-c), transparent 55%)`,
          filter: `blur(${L.ambient.blur}px)`,
          pointerEvents: "none",
          zIndex: 0,
        })}
      />

      <div
        {...layerProps("shell")}
        className="dok-shell"
        style={applyLayer(L.shell, {
          position: "relative",
          width: "100%",
          height: "100%",
          borderRadius: "var(--radius-inner)",
          overflow: "hidden",
          border: "1px solid rgba(255, 231, 193, 0.16)",
          background: `linear-gradient(180deg, ${L.shell.tint}8f, ${L.shell.tint}e5)`,
          zIndex: 1,
          backdropFilter: `blur(${L.shell.blur}px)`,
        })}
      >
        {/* Media */}
        <div
          {...layerProps("media")}
          aria-hidden
          className="dok-media"
          style={applyLayer(L.media, {
            position: "absolute",
            inset: 0,
            zIndex: 0,
            backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0.02), rgba(0,0,0,0.44) 64%, rgba(0,0,0,0.84) 100%), url("${image}")`,
            backgroundPosition: "center 20%",
            backgroundSize: "cover",
            backgroundRepeat: "no-repeat",
            transform: `scale(${L.media.zoom}) translate3d(var(--tx), var(--ty), 0)`,
            filter: "saturate(1.08) contrast(1.08) brightness(0.95)",
            transition: "transform 220ms ease-out, filter 260ms ease-out",
          })}
        />
        {/* Vignette */}
        <div
          {...layerProps("vignette")}
          aria-hidden
          style={applyLayer(L.vignette, {
            position: "absolute",
            inset: 0,
            zIndex: 1,
            pointerEvents: "none",
            opacity: L.vignette.strength,
            background:
              "radial-gradient(ellipse at 50% 18%, rgba(255,228,170,0.10), transparent 36%), radial-gradient(ellipse at 50% 34%, transparent 32%, rgba(0,0,0,0.10) 60%, rgba(0,0,0,0.58) 100%), linear-gradient(180deg, rgba(255,255,255,0.05), transparent 24%, transparent 62%, rgba(7,4,2,0.34) 100%)",
          })}
        />
        {/* Holo canvas */}
        <canvas
          {...layerProps("holo")}
          ref={canvasRef}
          aria-hidden
          style={applyLayer(L.holo, {
            position: "absolute",
            inset: 0,
            zIndex: 2,
            width: "100%",
            height: "100%",
            pointerEvents: "none",
            opacity: 0.34 * (holoIntensity ?? RARITY_HOLO[rarity].intensity) * L.holo.intensity,
            mixBlendMode: "screen",
          })}

        />
        {/* Color lights */}
        <div
          {...layerProps("colorLights")}
          aria-hidden
          className="dok-color-lights"
          style={applyLayer(L.colorLights, {
            position: "absolute",
            inset: 0,
            zIndex: 3,
            pointerEvents: "none",
            background:
              "radial-gradient(240px circle at 18% 22%, var(--rarity-accent-c), transparent 58%), radial-gradient(290px circle at 84% 16%, var(--rarity-accent-a), transparent 62%), radial-gradient(240px circle at 52% 86%, var(--rarity-accent-b), transparent 58%)",
            mixBlendMode: "screen",
            transform: "translate3d(calc(var(--tx) * 0.55), calc(var(--ty) * 0.55), 0)",
            transition: "transform 200ms ease-out, opacity 200ms ease",
          })}
        />
        {/* Liquid glass surface */}
        <div
          {...layerProps("liquidGlass")}
          aria-hidden
          style={applyLayer(L.liquidGlass, {
            position: "absolute",
            inset: 14,
            zIndex: 4,
            borderRadius: 26,
            pointerEvents: "none",
            background:
              `linear-gradient(180deg, ${L.liquidGlass.tint}2e, ${L.liquidGlass.tint}0d 18%, ${L.liquidGlass.tint}05 42%, ${L.liquidGlass.tint}14 100%), radial-gradient(90% 60% at 50% 0%, ${L.liquidGlass.tint}33, transparent 72%), linear-gradient(135deg, ${L.liquidGlass.tint}1a, ${L.liquidGlass.tint}05 42%, ${L.liquidGlass.tint}14 100%)`,
            border: `1px solid ${L.liquidGlass.tint}33`,
            boxShadow:
              "inset 0 1px 0 rgba(255,255,255,0.24), inset 0 -10px 18px rgba(255,255,255,0.02), inset 0 0 0 1px rgba(255,255,255,0.05)",
            backdropFilter: `blur(${L.liquidGlass.blur}px) saturate(${L.liquidGlass.saturate}%) contrast(108%)`,
            maskImage: "linear-gradient(to bottom, rgba(0,0,0,0.95), rgba(0,0,0,0.85))",
          })}
        />
        {/* Bottom fade */}
        <div
          {...layerProps("bottomFade")}
          aria-hidden
          style={applyLayer(L.bottomFade, {
            position: "absolute",
            inset: "auto 0 0 0",
            height: `${L.bottomFade.height}%`,
            zIndex: 5,
            pointerEvents: "none",
            background:
              `linear-gradient(to top, ${L.bottomFade.color}94 0%, ${L.bottomFade.color}38 34%, ${L.bottomFade.color}00 100%)`,
            backdropFilter: "blur(15px) saturate(145%)",
            maskImage: "linear-gradient(to top, rgba(0,0,0,1) 0%, rgba(0,0,0,0.96) 36%, rgba(0,0,0,0) 100%)",
          })}
        />
        {/* Particles */}
        <div
          {...layerProps("particles")}
          aria-hidden
          style={applyLayer(L.particles, { position: "absolute", inset: 0, zIndex: 6, overflow: "hidden", pointerEvents: "none" })}
        >
          {Array.from({ length: particleCount }).map((_, i) => {
            const cfg = particleConfig(i, particleCount);
            return (
              <span
                key={i}
                style={{
                  position: "absolute",
                  bottom: -16,
                  left: cfg.left,
                  width: cfg.size,
                  height: cfg.size,
                  borderRadius: 999,
                  background:
                    `radial-gradient(circle, ${L.particles.color}f2, ${L.particles.color}00)`,
                  opacity: 0,
                  animation: `dokFloatUp ${cfg.duration}s linear ${cfg.delay}s infinite`,
                }}
              />
            );
          })}
        </div>
        {/* Specular */}
        <div
          {...layerProps("specular")}
          aria-hidden
          style={applyLayer(L.specular, { position: "absolute", inset: 0, zIndex: 8, pointerEvents: "none" })}
        >
          <div
            style={{
              position: "absolute",
              top: "-24%",
              left: "-22%",
              width: "72%",
              height: "66%",
              background: `radial-gradient(circle, rgba(255,255,255,${0.34 * L.specular.intensity}), transparent 68%)`,
              transform: "rotate(-12deg)",
              opacity: 1,
            }}
          />
        </div>
        {/* Animated gold border */}
        <div
          {...layerProps("border")}
          aria-hidden
          style={applyLayer(L.border, {
            position: "absolute",
            inset: 0,
            zIndex: 9,
            borderRadius: "inherit",
            pointerEvents: "none",
            padding: L.border.width,
            background:
              "linear-gradient(135deg, var(--gold-1) , rgba(255,186,78,0.16) 28%, rgba(255,255,255,0.55) 48%, var(--gold-3) 70%, var(--gold-1))",
            backgroundSize: "280% 280%",
            WebkitMask:
              "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
            WebkitMaskComposite: "xor" as never,
            mask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
            maskComposite: "exclude",
            animation: `dokBorderFlow ${L.border.speed}s linear infinite`,
          })}
        />


        {/* Topline */}
        {(toplineLeft || toplineRight) && (
          <div
            {...layerProps("topline")}
            data-anim
            aria-hidden
            style={applyLayer(L.topline, {
              position: "absolute",
              top: 18,
              left: 20,
              right: 20,
              zIndex: 10,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16,
              color: "rgba(255, 236, 204, 0.62)",
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              pointerEvents: "none",
            })}
          >
            {toplineLeft ? (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <span
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: "50%",
                    background: "linear-gradient(180deg, var(--gold-1), var(--gold-3))",
                    boxShadow: "0 0 10px rgba(var(--rarity-glow), 0.55)",
                  }}
                />
                {toplineLeft}
              </span>
            ) : <span />}
            {toplineRight && <span>{toplineRight}</span>}
          </div>
        )}


        {/* Badge */}
        {badge && (
          <div
            {...layerProps("badge")}
            data-anim
            style={applyLayer(L.badge, {
              position: "absolute",
              top: 44,
              right: 18,
              zIndex: 11,
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "7px 12px",
              borderRadius: 999,
              color: "#190f08",
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              background: "linear-gradient(180deg, var(--gold-1), var(--gold-2) 58%, var(--gold-3))",
              boxShadow: "0 8px 18px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.78)",
            })}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: "50%",
                background: "#ff5537",
                animation: "dokPulse 1.8s ease-out infinite",
              }}
            />
            {badge}
          </div>
        )}

        {/* Content panel */}
        <div
          {...layerProps("content")}
          style={applyLayer(L.content, {
            position: "absolute",
            left: 18,
            right: 18,
            bottom: 18,
            zIndex: 12,
            borderRadius: 24,
          })}
        >
          <div
            aria-hidden
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "inherit",
              background:
                "linear-gradient(180deg, rgba(255,255,255,0.16), rgba(255,255,255,0.05)), linear-gradient(180deg, rgba(38,22,12,0.34), rgba(10,6,3,0.66))",
              border: "1px solid rgba(255, 240, 216, 0.16)",
              boxShadow:
                "inset 0 1px 0 rgba(255,255,255,0.18), inset 0 -14px 28px rgba(0,0,0,0.16), 0 8px 28px rgba(0,0,0,0.12)",
              backdropFilter: "blur(20px) saturate(155%) contrast(108%)",
            }}
          />
          <div
            aria-hidden
            style={{
              position: "absolute",
              left: "10%",
              right: "10%",
              bottom: 0,
              height: "32%",
              borderBottomLeftRadius: 20,
              borderBottomRightRadius: 20,
              background: "var(--rarity-bloom)",
              filter: "blur(16px)",
              opacity: 0.78,
              pointerEvents: "none",
            }}
          />
          <div
            style={{
              position: "relative",
              padding: "22px 20px 74px",
              transform: "translate3d(calc(var(--tx) * .28), calc(var(--ty) * .24), 0)",
              transition: "transform 180ms ease-out",
            }}
          >
            {eyebrow && (
              <span
                data-anim
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  marginBottom: 12,
                  color: "rgba(255, 225, 164, 0.92)",
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: "0.28em",
                  textTransform: "uppercase",
                }}
              >
                <span
                  style={{
                    width: 24,
                    height: 1,
                    background: "linear-gradient(90deg, rgba(255,217,144,0), rgba(255,217,144,0.9))",
                  }}
                />
                {eyebrow}
              </span>
            )}
            <h2
              data-anim
              style={{
                margin: 0,
                lineHeight: 0.9,
                textTransform: "uppercase",
                fontFamily: "var(--font-display)",
                textShadow: "0 6px 18px rgba(0,0,0,0.55)",
              }}
            >
              <span style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
                <span
                  style={{
                    fontSize: "clamp(2.1rem, 5vw, 2.7rem)",
                    fontWeight: 800,
                    letterSpacing: "-0.04em",
                    color: "#fff8ef",
                    fontFamily: "var(--font-display)",
                    fontVariationSettings: "'SOFT' 50, 'opsz' 144",
                  }}
                >
                  {title}
                </span>
                {titleSmall && (
                  <span
                    style={{
                      fontSize: "0.82rem",
                      fontWeight: 700,
                      letterSpacing: "0.22em",
                      color: "rgba(255, 216, 144, 0.88)",
                      fontFamily: "var(--font-sans)",
                    }}
                  >
                    {titleSmall}
                  </span>
                )}
              </span>
              {titleAccent && (
                <span
                  style={{
                    position: "relative",
                    display: "block",
                    marginTop: 4,
                    fontSize: "clamp(2.8rem, 6vw, 3.45rem)",
                    fontWeight: 800,
                    letterSpacing: "-0.05em",
                    fontFamily: "var(--font-display)",
                    fontVariationSettings: "'SOFT' 100, 'opsz' 144",
                    background: "linear-gradient(180deg, var(--gold-1) 0%, var(--gold-2) 52%, var(--gold-3) 100%)",
                    WebkitBackgroundClip: "text",
                    backgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    filter: "drop-shadow(0 5px 16px rgba(0,0,0,0.56))",
                  }}
                >
                  {titleAccent}
                </span>
              )}
            </h2>
            {description && (
              <p
                data-anim
                style={{
                  margin: "14px 0 0",
                  maxWidth: "30ch",
                  color: "rgba(255, 247, 233, 0.85)",
                  fontSize: "0.95rem",
                  lineHeight: 1.5,
                }}
              >
                {description}
              </p>
            )}
            {chips.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  {chips.map((c, i) => (
                    <span
                      key={i}
                      data-anim
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 8,
                        minHeight: 36,
                        padding: "0 12px",
                        borderRadius: 999,
                        color: "#fff8ef",
                        fontSize: "0.82rem",
                        fontWeight: 700,
                        background: "rgba(255,255,255,0.06)",
                        border: "1px solid rgba(255,240,216,0.14)",
                        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.10)",
                        backdropFilter: "blur(12px) saturate(135%)",
                      }}
                    >
                      {c.dot !== false && (
                        <span
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: "50%",
                            background: "radial-gradient(circle, var(--gold-1), var(--gold-3))",
                            boxShadow: "0 0 12px rgba(var(--rarity-glow), 0.55)",
                          }}
                        />
                      )}
                      {c.label}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* CTA */}
        {ctaLabel && (
          <button
            type="button"
            onClick={onCtaClick}
            className="dok-cta"
            style={{
              position: "absolute",
              left: "50%",
              bottom: 32,
              zIndex: 13,
              transform: "translate(-50%, 0) scale(1)",
              minWidth: 148,
              minHeight: 46,
              padding: "0 24px",
              border: 0,
              borderRadius: 999,
              color: "#180f08",
              fontFamily: "var(--font-display)",
              fontSize: "0.8rem",
              fontWeight: 800,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              background: "linear-gradient(180deg, var(--gold-1), var(--gold-2) 58%, var(--gold-3))",
              boxShadow:
                "0 10px 24px rgba(var(--rarity-glow), 0.32), inset 0 1px 0 rgba(255,255,255,0.75)",
              transition: "transform 180ms cubic-bezier(.22,1,.36,1), box-shadow 180ms ease",
              cursor: "pointer",
            }}
            onPointerDown={(e) => {
              (e.currentTarget as HTMLButtonElement).style.transform = "translate(-50%, 0) scale(.96)";
            }}
            onPointerUp={(e) => {
              (e.currentTarget as HTMLButtonElement).style.transform = "translate(-50%, -2px) scale(1.03)";
            }}
            onPointerLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.transform = "translate(-50%, 0) scale(1)";
            }}
          >
            {ctaLabel}
          </button>
        )}

      </div>
    </article>
  );
}

function particleConfig(i: number, total: number) {
  // Deterministic-ish layout: spread horizontally, varied size/speed
  const sizes = [3, 4, 5, 6, 3, 5, 4, 6];
  const durations = [7, 8.8, 6.5, 9.2, 7.6, 10, 8, 9];
  const delays = [0, 1.5, 2.8, 1, 2.2, 4, 3.2, 0.6];
  const leftPct = ((i + 0.5) / total) * 96 + 2;
  return {
    left: `${leftPct.toFixed(1)}%`,
    size: sizes[i % sizes.length],
    duration: durations[i % durations.length],
    delay: delays[i % delays.length],
  };
}
