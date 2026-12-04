import React from "react";
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Scene } from "../components/layers";
import { Rise, Words, breathe } from "../components/motion";
import { clamp, theme } from "../theme";

export const Outro: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const pill = spring({ frame: f - 46, fps, config: theme.spring.bouncy });
  // cursor glides in, clicks the pill
  const cur = interpolate(f, [62, 84], [0, 1], { ...clamp, easing: theme.ease.out });
  const click = interpolate(f, [86, 90, 96], [1, 0.9, 1], clamp);
  const ripple = interpolate(f, [88, 112], [0, 1], { ...clamp, easing: theme.ease.out });
  const fadeOut = interpolate(f, [dur - 14, dur - 1], [0, 1], { ...clamp, easing: theme.ease.in });
  return (
    <Scene>
      <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}>
        <div style={{ display: "grid", justifyItems: "center", textAlign: "center" }}>
          <Rise delay={0} y={20}>
            <div style={{ fontSize: 30, fontWeight: 600, color: theme.colors.muted }}>تواصل معي</div>
          </Rise>
          <div style={{ height: 12 }} />
          <Words text="عندك فكرة أو فرصة؟" delay={4} per={4} gap={30} style={{ fontSize: 140, fontWeight: 700, lineHeight: 1.25, justifyContent: "center" }} />
          <Words text="خلنا نتكلم." delay={22} per={5} gap={30} style={{ fontSize: 140, fontWeight: 700, lineHeight: 1.25, justifyContent: "center" }} mark="نتكلم" />
          <div style={{ height: 56 }} />
          <div style={{ position: "relative" }}>
            <div style={{ position: "absolute", inset: -ripple * 40, borderRadius: 999, border: `2px solid ${theme.colors.ink}`, opacity: (1 - ripple) * (ripple > 0 ? 0.6 : 0) }} />
            <div style={{ direction: "ltr", display: "flex", alignItems: "center", gap: 18, padding: "22px 44px", borderRadius: 999, background: theme.colors.ink, color: theme.colors.bg,
              fontSize: 46, fontWeight: 600, opacity: pill, transform: `scale(${interpolate(pill, [0, 1], [0.7, 1]) * click * breathe(f, 0.008)})`,
              boxShadow: "0 30px 60px -30px rgba(0,0,0,0.6)" }}>
              <Img src={staticFile("img/logo-mark.png")} style={{ width: 52, height: 52, borderRadius: 12, filter: "invert(1)" }} />
              www.ahmedalharbi.com
            </div>
            {/* cursor */}
            <svg width="44" height="44" viewBox="0 0 24 24" style={{ position: "absolute", left: interpolate(cur, [0, 1], [900, 560]), top: interpolate(cur, [0, 1], [260, 70]), opacity: cur, transform: `scale(${click})`, filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.35))" }}>
              <path d="M4 2 20 12l-7 1.5L9.5 21Z" fill="#fff" stroke="#111" strokeWidth="1.6" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>
      <div style={{ position: "absolute", inset: 0, background: theme.colors.bg, opacity: fadeOut }} />
    </Scene>
  );
};
