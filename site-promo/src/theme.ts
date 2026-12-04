import { Easing } from "remotion";

/** Brand of ahmedalharbi.com: warm paper, black ink, one orange hero. */
export const theme = {
  colors: {
    bg: "#F7F5F2",
    bgAlt: "#EDEAE4",
    ink: "#111111",
    inkSoft: "#3D3D3D",
    muted: "#8A8780",
    line: "rgba(17,17,17,0.12)",
    hero: "#E8553E", // max one element per frame
    dark: "#0F0F0F",
    darkSoft: "#1C1C1C",
    paper: "#F2F2F0",
    glow: "rgba(232,85,62,0.45)",
  },
  font: '"Plex Arabic", system-ui, sans-serif',
  ease: {
    out: Easing.bezier(0.16, 1, 0.3, 1),
    inOut: Easing.bezier(0.83, 0, 0.17, 1),
    in: Easing.bezier(0.7, 0, 0.84, 0),
  },
  spring: {
    snappy: { damping: 14, stiffness: 160, mass: 0.6 },
    smooth: { damping: 20, stiffness: 90, mass: 1 },
    bouncy: { damping: 11, stiffness: 170, mass: 0.7 },
    soft: { damping: 200 },
  },
} as const;

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
