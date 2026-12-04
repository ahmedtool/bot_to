import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp, theme } from "../theme";

/** fade + rise + scale */
export const Rise: React.FC<{ delay?: number; y?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ delay = 0, y = 40, children, style }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const p = spring({ frame: f - delay, fps, config: theme.spring.smooth });
  return <div style={{ opacity: p, transform: `translateY(${interpolate(p, [0, 1], [y, 0])}px) scale(${interpolate(p, [0, 1], [0.95, 1])})`, ...style }}>{children}</div>;
};

/** Arabic word reveal: each word rises out of a mask, right to left. */
export const Words: React.FC<{ text: string; delay?: number; per?: number; gap?: number; style?: React.CSSProperties; mark?: string }> = ({ text, delay = 0, per = 4, gap = 22, style, mark }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: `0 ${gap}px`, direction: "rtl", ...style }}>
      {text.split(" ").map((w, i) => {
        const p = spring({ frame: f - delay - i * per, fps, config: theme.spring.snappy });
        const isMark = mark && w.includes(mark);
        return (
          <span key={i} style={{ display: "inline-block", overflow: "hidden", padding: "0.12em 0 0.28em", margin: "-0.12em 0 -0.28em" }}>
            <span style={{ display: "inline-block", transform: `translateY(${interpolate(p, [0, 1], [110, 0])}%) rotate(${interpolate(p, [0, 1], [4, 0])}deg)`, opacity: interpolate(p, [0, 0.4], [0, 1], clamp), color: isMark ? theme.colors.hero : undefined }}>{w}</span>
          </span>
        );
      })}
    </div>
  );
};

/** Exit helper: returns style that pushes up & fades in the last `len` frames of a scene. */
export const useExit = (dur: number, len = 12, dy = -50): React.CSSProperties => {
  const f = useCurrentFrame();
  const t = interpolate(f, [dur - len, dur - 2], [0, 1], { ...clamp, easing: theme.ease.in });
  return { opacity: 1 - t, transform: `translateY(${t * dy}px)`, filter: `blur(${t * 6}px)` };
};

export const breathe = (f: number, amt = 0.012, speed = 22) => 1 + Math.sin(f / speed) * amt;
