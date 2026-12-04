import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Scene } from "../components/layers";
import { Rise, Words, useExit } from "../components/motion";
import { clamp, theme } from "../theme";

const STEPS = [
  { n: "١", title: "مشكلة تشغيلية", text: "موافقات متأخرة وملفات متفرقة", icon: "alert" },
  { n: "٢", title: "تحليل العملية", text: "أرسم الإجراء وأحدد الهدر", icon: "flow" },
  { n: "٣", title: "أتمتة وذكاء اصطناعي", text: "أبني الحل بالبيانات والأدوات", icon: "spark" },
  { n: "٤", title: "منتج رقمي", text: "يشتغل ويخدم ناس حقيقيين", icon: "box" },
];

const Icon: React.FC<{ kind: string; p: number; color: string }> = ({ kind, p, color }) => {
  const len = 120;
  const common = { fill: "none", stroke: color, strokeWidth: 3.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, strokeDasharray: len, strokeDashoffset: len * (1 - p) };
  return (
    <svg width={56} height={56} viewBox="0 0 48 48">
      {kind === "alert" && <><path d="M24 6 44 40H4Z" {...common} /><path d="M24 19v10M24 34v.5" {...common} /></>}
      {kind === "flow" && <><circle cx="10" cy="12" r="5" {...common} /><circle cx="38" cy="36" r="5" {...common} /><path d="M15 12h12a6 6 0 0 1 6 6v13" {...common} /></>}
      {kind === "spark" && <><path d="M24 4v12M24 32v12M4 24h12M32 24h12" {...common} /><path d="M24 16 28 24 24 32 20 24Z" {...common} /></>}
      {kind === "box" && <><path d="M24 4 42 14v20L24 44 6 34V14Z" {...common} /><path d="M6 14l18 10 18-10M24 24v20" {...common} /></>}
    </svg>
  );
};

export const Process: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const exit = useExit(dur, 12, -60);
  const line = interpolate(f, [26, 96], [0, 1], { ...clamp, easing: theme.ease.inOut });
  const active = Math.min(3, Math.max(0, Math.floor((f - 30) / 22)));
  return (
    <Scene>
      <div style={{ position: "absolute", inset: "0 140px", display: "flex", flexDirection: "column", justifyContent: "center", ...exit }}>
        <Rise delay={0} y={20}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30, fontWeight: 600, color: theme.colors.muted }}>
            <span style={{ width: 54, height: 3, background: theme.colors.ink, display: "inline-block" }} /> من المشكلة إلى المنتج
          </div>
        </Rise>
        <div style={{ height: 22 }} />
        <Words text="كل مشروع مشكلة تشغيلية تحولت لحل رقمي." delay={4} per={3} gap={20} style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.3 }} />
        <div style={{ height: 70 }} />
        <div style={{ position: "relative" }}>
          {/* connector, drawn right to left */}
          <div style={{ position: "absolute", top: 58, right: 60, left: 60, height: 3, background: theme.colors.line }} />
          <div style={{ position: "absolute", top: 58, right: 60, height: 3, width: `calc((100% - 120px) * ${line})`, background: theme.colors.ink }} />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 28, position: "relative" }}>
            {STEPS.map((s, i) => {
              const p = spring({ frame: f - 30 - i * 8, fps, config: theme.spring.smooth });
              const ip = interpolate(f, [40 + i * 8, 70 + i * 8], [0, 1], { ...clamp, easing: theme.ease.out });
              const on = active === i && f > 30;
              const float = Math.sin((f + i * 20) / 26) * 4;
              return (
                <div key={s.n} style={{ opacity: p, transform: `translateY(${interpolate(p, [0, 1], [70, 0]) + float}px) scale(${interpolate(p, [0, 1], [0.92, 1])})` }}>
                  <div style={{ width: 118, height: 118, borderRadius: 30, display: "grid", placeItems: "center", margin: "0 0 28px",
                    background: on ? theme.colors.ink : theme.colors.bg, border: `2px solid ${theme.colors.ink}`,
                    boxShadow: on ? "0 24px 50px -20px rgba(0,0,0,0.5)" : "none", transform: `scale(${on ? 1.06 : 1})` }}>
                    <Icon kind={s.icon} p={ip} color={on ? theme.colors.bg : theme.colors.ink} />
                  </div>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
                    <span style={{ fontSize: 26, fontWeight: 700, color: on ? theme.colors.hero : theme.colors.muted }}>{s.n}</span>
                    <span style={{ fontSize: 40, fontWeight: 700, lineHeight: 1.3 }}>{s.title}</span>
                  </div>
                  <div style={{ fontSize: 28, color: theme.colors.inkSoft, marginTop: 8, lineHeight: 1.5 }}>{s.text}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Scene>
  );
};
