import React from "react";
import { continueRender, delayRender, staticFile } from "remotion";

// IBM Plex Sans Arabic (the site's font), loaded before the first frame renders.
const FILES: [string, string][] = [];
for (const w of ["400", "600", "700"]) {
  FILES.push([w, `ibm-plex-sans-arabic-arabic-${w}-normal.woff2`]);
  FILES.push([w, `ibm-plex-sans-arabic-latin-${w}-normal.woff2`]);
}
let loading: Promise<unknown> | null = null;
const loadFonts = () =>
  (loading ??= Promise.all(
    FILES.map(([w, f]) => {
      const latin = f.includes("latin");
      const face = new FontFace("Plex Arabic", `url(${staticFile(`fonts/${f}`)}) format("woff2")`, {
        weight: w,
        unicodeRange: latin ? "U+0000-00FF, U+2000-206F" : "U+0600-06FF, U+0750-077F, U+FB50-FDFF, U+FE70-FEFF, U+200C-200F",
      });
      (document.fonts as unknown as { add: (f: FontFace) => void }).add(face);
      return face.load();
    }),
  ));

export const FontLoader: React.FC = () => {
  const [handle] = React.useState(() => delayRender("fonts", { timeoutInMilliseconds: 60000 }));
  React.useEffect(() => {
    loadFonts().then(() => continueRender(handle)).catch((e) => { console.error(e); continueRender(handle); });
  }, [handle]);
  return null;
};
