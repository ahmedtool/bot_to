import React from "react";
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Scene } from "../components/layers";
import { Rise, Words, useExit } from "../components/motion";
import { clamp, theme } from "../theme";

const CHIPS = ["منيو رقمي", "إدارة الفروع", "العروض", "التحليلات", "ذكاء اصطناعي"];

export const Project: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame(); const { fps, durationInFrames } = useVideoConfig();
  const exit = useExit(dur, 12, -60);
  const card = spring({ frame: f - 6, fps, config: theme.spring.smooth });
  const tiltY = interpolate(card, [0, 1], [-28, -10]) + Math.sin(f / 40) * 2;
  const tiltX = 6 + Math.cos(f / 50) * 1.5;
  const kb = interpolate(f, [0, durationInFrames], [1, 1.08], { ...clamp, easing: theme.ease.inOut });
  const typed = "mershhah.com".slice(0, Math.max(0, Math.floor((f - 24) / 2)));
  return (
    <Scene>
      <div style={{ position: "absolute", inset: "0 130px", display: "grid", gridTemplateColumns: "1fr 1fr", alignItems: "center", gap: 90, ...exit }}>
        {/* text (right column in RTL) */}
        <div>
          <Rise delay={0} y={20}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30, fontWeight: 600, color: theme.colors.muted }}>
              <span style={{ width: 54, height: 3, background: theme.colors.ink, display: "inline-block" }} /> المشروع الأساسي
            </div>
          </Rise>
          <div style={{ height: 14 }} />
          <Words text="مرشح" delay={6} style={{ fontSize: 190, fontWeight: 700, lineHeight: 1.2 }} />
          <Words text="منيو رقمي وإدارة مطعمك في مكان واحد." delay={18} per={3} gap={16} style={{ fontSize: 42, fontWeight: 600, lineHeight: 1.4, color: theme.colors.inkSoft }} />
          <div style={{ height: 34 }} />
          <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
            {CHIPS.map((c, i) => {
              const p = spring({ frame: f - 40 - i * 5, fps, config: theme.spring.snappy });
              return (
                <span key={c} style={{ padding: "8px 20px", borderRadius: 999, border: `2px solid ${theme.colors.ink}`, fontSize: 26, fontWeight: 600,
                  background: i === 4 ? theme.colors.ink : "transparent", color: i === 4 ? theme.colors.bg : theme.colors.ink,
                  opacity: p, transform: `translateY(${interpolate(p, [0, 1], [24, 0])}px) scale(${interpolate(p, [0, 1], [0.85, 1])})` }}>{c}</span>
              );
            })}
          </div>
        </div>

        {/* browser card (left column), enters travelling right -> left */}
        <div style={{ perspective: 1600 }}>
          <div style={{
            opacity: card, transform: `translateX(${interpolate(card, [0, 1], [260, 0])}px) rotateY(${tiltY}deg) rotateX(${tiltX}deg)`,
            borderRadius: 28, overflow: "hidden", background: theme.colors.hero,
            boxShadow: `${-tiltY * 1.4}px 60px 90px -40px rgba(0,0,0,0.45)`, padding: 34,
          }}>
            <div style={{ borderRadius: 18, overflow: "hidden", background: "#fff", boxShadow: "0 20px 40px -20px rgba(0,0,0,0.4)" }}>
              <div style={{ direction: "ltr", display: "flex", alignItems: "center", gap: 10, padding: "14px 18px", background: "#F1F0EE", borderBottom: "1px solid #e2e0dc" }}>
                {["#ff5f57", "#febc2e", "#28c840"].map((c) => <span key={c} style={{ width: 14, height: 14, borderRadius: 7, background: c }} />)}
                <div style={{ marginLeft: 18, flex: 1, height: 34, borderRadius: 10, background: "#fff", display: "flex", alignItems: "center", padding: "0 14px", fontSize: 20, color: "#555", fontFamily: "monospace" }}>
                  <svg width="16" height="18" viewBox="0 0 16 18" style={{ marginRight: 8 }}><rect x="2" y="8" width="12" height="9" rx="2" fill="#777" /><path d="M5 8V5a3 3 0 0 1 6 0v3" fill="none" stroke="#777" strokeWidth="2" /></svg>{typed}<span style={{ opacity: Math.floor(f / 8) % 2 ? 1 : 0 }}>|</span>
                </div>
              </div>
              <div style={{ height: 470, position: "relative", overflow: "hidden", display: "grid", placeItems: "center", background: "#fbfbfb" }}>
                <Img src={staticFile("img/mershhah.jpg")} style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", transform: `scale(${kb * 1.35}) translateX(${interpolate(f, [0, durationInFrames], [0, -20])}px)` }} />
                <div style={{ position: "absolute", bottom: 36, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 12, direction: "rtl" }}>
                  {["منيو", "الفروع", "التحليلات"].map((t, i) => {
                    const p = spring({ frame: f - 50 - i * 5, fps, config: theme.spring.snappy });
                    return <span key={t} style={{ padding: "8px 18px", borderRadius: 999, background: "#f0efed", fontSize: 22, fontWeight: 600, opacity: p, transform: `translateY(${interpolate(p, [0, 1], [16, 0])}px)` }}>{t}</span>;
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Scene>
  );
};
