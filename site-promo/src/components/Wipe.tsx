import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { theme } from "../theme";

/** Skewed brand panel that sweeps right -> left, fully covering the cut at its midpoint. */
export const Wipe: React.FC<{ len: number; color: string }> = ({ len, color }) => {
  const f = useCurrentFrame();
  const x = interpolate(f, [0, len], [130, -130], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: theme.ease.inOut });
  const blur = Math.min(10, Math.abs(Math.sin((f / len) * Math.PI)) * 10);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      <div style={{ position: "absolute", top: "-20%", height: "140%", width: "150%", left: "-25%", background: color,
        transform: `translateX(${x}%) skewX(-14deg)`, filter: `blur(${blur * 0.3}px)` }} />
      <div style={{ position: "absolute", top: "-20%", height: "140%", width: "12%", left: "44%", background: theme.colors.hero,
        transform: `translateX(${x * 6.5}%) skewX(-14deg)`, opacity: 0.9 }} />
    </AbsoluteFill>
  );
};
