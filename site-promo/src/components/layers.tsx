import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { theme } from "../theme";

/** Layer 1: paper background with two slow drifting blobs and a fine grid. */
export const Paper: React.FC<{ dark?: boolean }> = ({ dark }) => {
  const f = useCurrentFrame();
  const d1 = Math.sin(f / 55) * 60, d2 = Math.cos(f / 70) * 50;
  const base = dark ? theme.colors.dark : theme.colors.bg;
  return (
    <AbsoluteFill style={{ background: base }}>
      <div style={{ position: "absolute", width: 1300, height: 1300, borderRadius: "50%", top: -560, right: -360 + d1, filter: "blur(60px)",
        background: `radial-gradient(circle, ${dark ? "rgba(232,85,62,0.20)" : "rgba(232,85,62,0.10)"}, transparent 62%)` }} />
      <div style={{ position: "absolute", width: 1000, height: 1000, borderRadius: "50%", bottom: -520, left: -260 - d2, filter: "blur(70px)",
        background: `radial-gradient(circle, ${dark ? "rgba(255,255,255,0.07)" : "rgba(17,17,17,0.06)"}, transparent 65%)` }} />
      <AbsoluteFill style={{
        backgroundImage: `linear-gradient(${dark ? "rgba(255,255,255,0.035)" : "rgba(17,17,17,0.035)"} 1px, transparent 1px), linear-gradient(90deg, ${dark ? "rgba(255,255,255,0.035)" : "rgba(17,17,17,0.035)"} 1px, transparent 1px)`,
        backgroundSize: "80px 80px", backgroundPosition: `${-f * 0.4}px ${f * 0.2}px`,
        maskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)", WebkitMaskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
      }} />
    </AbsoluteFill>
  );
};

/** Layer 4: grade. */
export const Grade: React.FC<{ dark?: boolean }> = ({ dark }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <AbsoluteFill style={{ backgroundColor: theme.colors.hero, mixBlendMode: "soft-light", opacity: dark ? 0.16 : 0.08 }} />
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.06), transparent 28%, transparent 72%, rgba(0,0,0,0.10))" }} />
  </AbsoluteFill>
);

/** Layer 5: grain + vignette. */
export const Grain: React.FC<{ dark?: boolean }> = ({ dark }) => {
  const f = useCurrentFrame();
  const noise = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E")`;
  return (
    <>
      <AbsoluteFill style={{ pointerEvents: "none", backgroundImage: noise, backgroundSize: "220px", backgroundPosition: `${(f * 7) % 220}px ${(f * 13) % 220}px`, opacity: dark ? 0.09 : 0.06, mixBlendMode: dark ? "overlay" : "multiply" }} />
      <AbsoluteFill style={{ pointerEvents: "none", background: `radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,${dark ? 0.45 : 0.16}) 100%)` }} />
    </>
  );
};

/** Full scene shell: the five-layer stack around the content. */
export const Scene: React.FC<{ dark?: boolean; children: React.ReactNode }> = ({ dark, children }) => (
  <AbsoluteFill style={{ fontFamily: theme.font, color: dark ? theme.colors.paper : theme.colors.ink, direction: "rtl" }}>
    <Paper dark={dark} />
    <AbsoluteFill>{children}</AbsoluteFill>
    <Grade dark={dark} />
    <Grain dark={dark} />
  </AbsoluteFill>
);
