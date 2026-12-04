import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Scene } from "../components/layers";
import { Rise, Words, useExit } from "../components/motion";
import { clamp, theme } from "../theme";

const LINES = [
  { text: "أفهم العملية،", at: 8 },
  { text: "أكتشف المشكلة،", at: 34 },
  { text: "وأحوّلها لحل رقمي.", at: 60 },
];

export const Manifesto: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const exit = useExit(dur, 12, -60);
  const mark = spring({ frame: f - 82, fps, config: theme.spring.smooth });
  const drift = interpolate(f, [0, dur], [0, -30], { ...clamp, easing: theme.ease.inOut });
  return (
    <Scene>
      <div style={{ position: "absolute", top: 0, bottom: 0, right: 200, left: 200, display: "flex", flexDirection: "column", justifyContent: "center", ...exit }}>
        <Rise delay={0} y={20}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30, fontWeight: 600, color: theme.colors.muted }}>
            <span style={{ width: 54, height: 3, background: theme.colors.ink, display: "inline-block" }} /> طريقتي في الشغل
          </div>
        </Rise>
        <div style={{ height: 40 }} />
        <div style={{ transform: `translateX(${drift}px)` }}>
          {LINES.map((l, i) => {
            const next = LINES[i + 1];
            const dim = next ? interpolate(f, [next.at, next.at + 14], [1, 0.28], { ...clamp, easing: theme.ease.out }) : 1;
            const last = i === LINES.length - 1;
            return (
              <div key={l.text} style={{ position: "relative", opacity: dim, marginBottom: 6 }}>
                {last && (
                  <div style={{ position: "absolute", right: 0, top: "14%", height: "72%", width: 1140 * mark, background: theme.colors.ink, borderRadius: 10, zIndex: 0 }} />
                )}
                <Words text={l.text} delay={l.at} per={5} gap={34}
                  style={{ fontSize: 132, fontWeight: 700, lineHeight: 1.32, position: "relative", zIndex: 1, color: last ? undefined : theme.colors.ink, padding: last ? "0 28px" : 0 }}
                  mark={last ? "رقمي" : undefined} />
                {last && (
                  <div style={{ position: "absolute", inset: 0, zIndex: 2, pointerEvents: "none", clipPath: `inset(0 0 0 ${100 - mark * 100}%)` }}>
                    <Words text={l.text} delay={l.at} per={5} gap={34} style={{ fontSize: 132, fontWeight: 700, lineHeight: 1.32, color: theme.colors.bg, padding: "0 28px" }} mark="رقمي" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </Scene>
  );
};
