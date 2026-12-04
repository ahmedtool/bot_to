// Original sound kit synthesised from scratch (no third-party audio): music bed + whoosh/hit/tick/pop.
import { writeFileSync } from "node:fs";
const SR = 44100;
const wav = (path, ch) => {
  const n = ch[0].length, C = ch.length, buf = Buffer.alloc(44 + n * C * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * C * 2, 4); buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(C, 22); buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * C * 2, 28); buf.writeUInt16LE(C * 2, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(n * C * 2, 40);
  for (let i = 0; i < n; i++) for (let c = 0; c < C; c++) buf.writeInt16LE(Math.max(-1, Math.min(1, ch[c][i])) * 32767 | 0, 44 + (i * C + c) * 2);
  writeFileSync(path, buf);
};
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const midi = (m) => 440 * 2 ** ((m - 69) / 12);

// Music bed: 28s, 100 BPM, warm pad chords + soft kick + filtered hats.
{
  const dur = 28.5, n = Math.floor(SR * dur), L = new Float32Array(n), R = new Float32Array(n);
  const bpm = 100, beat = 60 / bpm, bar = beat * 4;
  const chords = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 60], [55, 59, 62, 67]]; // Am7 Fmaj7 C G
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, b = Math.floor(t / bar) % 4, tb = t % bar;
    const env = Math.min(1, tb / 0.6) * (0.75 + 0.25 * Math.cos((tb / bar) * Math.PI * 2));
    let pad = 0;
    for (const m of chords[b]) { const fr = midi(m); pad += Math.sin(2 * Math.PI * fr * t) * 0.5 + Math.sin(2 * Math.PI * fr * 1.003 * t + 1) * 0.3 + Math.sin(2 * Math.PI * fr * 2 * t) * 0.08; }
    pad *= 0.05 * env;
    const bass = Math.sin(2 * Math.PI * midi(chords[b][0] - 12) * t) * 0.12 * Math.min(1, tb / 0.05);
    const tq = t % beat; const kick = t > 1.2 ? Math.sin(2 * Math.PI * (48 + 90 * Math.exp(-tq * 30)) * tq) * Math.exp(-tq * 9) * 0.38 : 0;
    const th = (t + beat / 2) % beat; lp += 0.6 * (rnd() - lp);
    const hat = t > 3.4 ? (rnd() - lp) * Math.exp(-th * 60) * 0.05 : 0;
    const fade = Math.min(1, t / 1.0) * Math.min(1, (dur - t) / 2.0);
    const s = (pad + bass + kick) * fade;
    L[i] = s + hat * 0.9; R[i] = s + hat * 1.1;
  }
  wav("public/sfx/bed.wav", [L, R]);
}
// Whoosh: band-passed noise swelling then dropping, 0.55s.
{
  const n = Math.floor(SR * 0.55), o = new Float32Array(n); let a = 0, b = 0;
  for (let i = 0; i < n; i++) { const t = i / n; const env = Math.sin(Math.PI * Math.pow(t, 0.7)) ** 2; const k = 0.04 + 0.25 * env; a += k * (rnd() - a); b += k * (a - b); o[i] = (a - b) * env * 2.2; }
  wav("public/sfx/whoosh.wav", [o]);
}
// Hit: sub kick + noise snap, 0.9s.
{
  const n = Math.floor(SR * 0.9), o = new Float32Array(n);
  for (let i = 0; i < n; i++) { const t = i / SR; o[i] = Math.sin(2 * Math.PI * (42 + 120 * Math.exp(-t * 25)) * t) * Math.exp(-t * 4.5) * 0.9 + rnd() * Math.exp(-t * 40) * 0.35; }
  wav("public/sfx/hit.wav", [o]);
}
// Tick: short click.
{
  const n = Math.floor(SR * 0.05), o = new Float32Array(n);
  for (let i = 0; i < n; i++) { const t = i / SR; o[i] = Math.sin(2 * Math.PI * 2400 * t) * Math.exp(-t * 180) * 0.5; }
  wav("public/sfx/tick.wav", [o]);
}
// Pop: pitch-drop bubble.
{
  const n = Math.floor(SR * 0.18), o = new Float32Array(n); let ph = 0;
  for (let i = 0; i < n; i++) { const t = i / SR; ph += 2 * Math.PI * (900 * Math.exp(-t * 18) + 300) / SR; o[i] = Math.sin(ph) * Math.exp(-t * 22) * 0.6; }
  wav("public/sfx/pop.wav", [o]);
}
console.log("audio ok");
