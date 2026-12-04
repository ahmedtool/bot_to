import React from "react";
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Scene } from "../components/layers";
import { Words, breathe, useExit } from "../components/motion";
import { clamp, theme } from "../theme";

export const Intro: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const pop = spring({ frame: f - 2, fps, config: theme.spring.bouncy });
  const turn = spring({ frame: f - 2, fps, config: theme.spring.smooth });
  const lift = spring({ frame: f - 30, fps, config: theme.spring.smooth });
  const ring = interpolate(f, [8, 40], [0, 1], { ...clamp, easing: theme.ease.out });
  const blurIn = interpolate(f, [2, 10], [10, 0], clamp);
  const exit = useExit(dur, 12, -60);
  const size = 210;
  return (
    <Scene>
      <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", ...exit }}>
        <div style={{ display: "grid", justifyItems: "center", transform: `translateY(${interpolate(lift, [0, 1], [110, 0])}px)` }}>
          <div style={{ position: "relative", width: size, height: size }}>
            {/* expanding ring */}
            <div style={{ position: "absolute", inset: -ring * 90, borderRadius: 40 + ring * 60, border: `2px solid ${theme.colors.hero}`, opacity: (1 - ring) * 0.8 }} />
            <Img src={staticFile("img/logo-mark.png")} style={{
              width: size, height: size, borderRadius: 34, display: "block",
              transform: `scale(${interpolate(pop, [0, 1], [1.7, 1]) * breathe(f, 0.01)}) rotate(${interpolate(turn, [0, 1], [-14, 0])}deg)`,
              opacity: interpolate(pop, [0, 0.3], [0, 1], clamp), filter: `blur(${blurIn}px) drop-shadow(0 30px 40px rgba(0,0,0,0.25))`,
            }} />
          </div>
          <div style={{ height: 56 }} />
          <Words text="أحمد الحربي" delay={34} per={6} gap={30} style={{ fontSize: 150, fontWeight: 700, lineHeight: 1.25 }} />
          <div style={{ height: 18 }} />
          <Words text="العمليات والتحول الرقمي" delay={50} per={3} gap={16} style={{ fontSize: 46, fontWeight: 600, color: theme.colors.inkSoft }} />
          <div style={{ height: 10 }} />
          <div style={{ direction: "ltr", fontSize: 26, fontWeight: 600, letterSpacing: "0.18em", textTransform: "uppercase", color: theme.colors.muted,
            opacity: interpolate(f, [62, 78], [0, 1], clamp), transform: `translateY(${interpolate(f, [62, 80], [16, 0], { ...clamp, easing: theme.ease.out })}px)` }}>
            Digital Operations &amp; Transformation
          </div>
        </div>
      </div>
    </Scene>
  );
};
