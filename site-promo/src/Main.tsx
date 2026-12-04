import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile } from "remotion";
import { FontLoader } from "./components/fonts";
import { Wipe } from "./components/Wipe";
import { Intro } from "./scenes/Intro";
import { Manifesto } from "./scenes/Manifesto";
import { Process } from "./scenes/Process";
import { Project } from "./scenes/Project";
import { Numbers } from "./scenes/Numbers";
import { Outro } from "./scenes/Outro";
import { theme } from "./theme";

export const SCENES = [
  { C: Intro, dur: 110 },
  { C: Manifesto, dur: 150 },
  { C: Process, dur: 160 },
  { C: Project, dur: 150 },
  { C: Numbers, dur: 150 },
  { C: Outro, dur: 140 },
];
export const TOTAL = SCENES.reduce((a, s) => a + s.dur, 0);
const WIPE = 18;

const Sfx: React.FC<{ at: number; src: string; volume?: number }> = ({ at, src, volume = 0.6 }) => (
  <Sequence from={Math.max(0, at)} durationInFrames={60}><Audio src={staticFile(`sfx/${src}.wav`)} volume={volume} /></Sequence>
);

export const Main: React.FC = () => {
  let t = 0;
  const starts = SCENES.map((s) => { const a = t; t += s.dur; return a; });
  const numbersAt = starts[4], projectAt = starts[3], outroAt = starts[5];
  return (
    <AbsoluteFill style={{ background: theme.colors.bg }}>
      <FontLoader />
      {SCENES.map(({ C, dur }, i) => (
        <Sequence key={i} from={starts[i]} durationInFrames={dur}><C dur={dur} /></Sequence>
      ))}
      {starts.slice(1).map((s, i) => (
        <Sequence key={`w${i}`} from={s - WIPE / 2} durationInFrames={WIPE}>
          <Wipe len={WIPE} color={i === 3 ? theme.colors.dark : theme.colors.ink} />
        </Sequence>
      ))}

      {/* sound */}
      <Audio src={staticFile("sfx/bed.wav")} volume={(f) => interpolate(f, [0, 20, TOTAL - 30, TOTAL], [0, 0.32, 0.32, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      <Sfx at={0} src="hit" volume={0.7} />
      {starts.slice(1).map((s, i) => <Sfx key={`s${i}`} at={s - WIPE / 2 - 2} src="whoosh" volume={0.55} />)}
      {[0, 1, 2, 3].map((i) => <Sfx key={`p${i}`} at={starts[2] + 30 + i * 8} src="tick" volume={0.35} />)}
      {[0, 1, 2, 3, 4].map((i) => <Sfx key={`c${i}`} at={projectAt + 40 + i * 5} src="pop" volume={0.3} />)}
      <Sfx at={numbersAt + 16} src="hit" volume={0.5} />
      {Array.from({ length: 12 }).map((_, i) => <Sfx key={`t${i}`} at={numbersAt + 20 + i * 4} src="tick" volume={0.18} />)}
      {[0, 1, 2, 3, 4].map((i) => <Sfx key={`l${i}`} at={numbersAt + 76 + i * 5} src="pop" volume={0.3} />)}
      <Sfx at={outroAt + 44} src="pop" volume={0.45} />
      <Sfx at={outroAt + 86} src="tick" volume={0.6} />
    </AbsoluteFill>
  );
};
