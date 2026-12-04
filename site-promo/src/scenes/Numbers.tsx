import React from "react";
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Scene } from "../components/layers";
import { Rise, Words, useExit } from "../components/motion";
import { clamp, theme } from "../theme";

const ar = (n: number) => n.toLocaleString("ar-SA");
const LOGOS = ["img/c1.jpg", "img/bonita.png", "img/basilico.png", "img/nafarat.png", "img/beautiful-burgers.png"];

const Counter: React.FC<{ to: number; delay: number; unit: string; label: string; plusHero?: boolean }> = ({ to, delay, unit, label, plusHero }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const p = spring({ frame: f - delay, fps, config: { damping: 30, stiffness: 50 } });
  const v = Math.round(interpolate(p, [0, 1], [0, to]) / (to >= 1000 ? 100 : 1)) * (to >= 1000 ? 100 : 1);
  const enter = spring({ frame: f - delay + 6, fps, config: theme.spring.smooth });
  return (
    <div style={{ opacity: enter, transform: `translateY(${interpolate(enter, [0, 1], [50, 0])}px)` }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
        <span style={{ fontSize: 190, fontWeight: 700, lineHeight: 1.1, fontVariantNumeric: "tabular-nums" }}>
          <span style={{ color: plusHero ? theme.colors.hero : undefined, textShadow: plusHero ? `0 0 60px ${theme.colors.glow}` : undefined }}>+</span>{ar(v)}
        </span>
        <span style={{ fontSize: 40, fontWeight: 600, color: "rgba(242,242,240,0.6)" }}>{unit}</span>
      </div>
      <div style={{ marginTop: 12, paddingTop: 18, borderTop: "2px solid rgba(242,242,240,0.18)", fontSize: 34, color: "rgba(242,242,240,0.85)" }}>{label}</div>
    </div>
  );
};

export const Numbers: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const exit = useExit(dur, 12, -60);
  return (
    <Scene dark>
      <div style={{ position: "absolute", inset: "0 160px", display: "flex", flexDirection: "column", justifyContent: "center", ...exit }}>
        <Rise delay={0} y={20}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30, fontWeight: 600, color: "rgba(242,242,240,0.55)" }}>
            <span style={{ width: 54, height: 3, background: theme.colors.paper, display: "inline-block" }} /> أرقامي
          </div>
        </Rise>
        <div style={{ height: 16 }} />
        <Words text="الأرقام شاهدة على الإنجاز." delay={4} per={4} gap={20} style={{ fontSize: 72, fontWeight: 700, lineHeight: 1.3 }} />
        <div style={{ height: 60 }} />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 120 }}>
          <Counter to={30000} delay={18} unit="ريال سعودي" label="مبيعات حققتها منتجاتي ومشاريعي" plusHero />
          <Counter to={600} delay={30} unit="عميل" label="مطاعم ومتاجر وأفراد استفادوا من حلولي" />
        </div>
        <div style={{ height: 70 }} />
        <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
          <span style={{ fontSize: 28, color: "rgba(242,242,240,0.55)", opacity: interpolate(f, [70, 84], [0, 1], clamp) }}>وثقوا فيني:</span>
          {LOGOS.map((l, i) => {
            const p = spring({ frame: f - 76 - i * 5, fps, config: theme.spring.bouncy });
            return (
              <div key={l} style={{ width: 96, height: 96, borderRadius: 48, overflow: "hidden", background: "#fff", border: "3px solid rgba(255,255,255,0.15)",
                opacity: p, transform: `scale(${interpolate(p, [0, 1], [0.4, 1])}) translateY(${Math.sin((f + i * 15) / 24) * 3}px)` }}>
                <Img src={staticFile(l)} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
              </div>
            );
          })}
        </div>
      </div>
    </Scene>
  );
};
