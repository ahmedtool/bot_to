import { continueRender, delayRender, staticFile } from "remotion";

// Load IBM Plex Sans Arabic (the site's font) before frame 0 renders.
const faces: [string, string][] = [];
for (const w of ["400", "600", "700"]) {
  faces.push([w, `ibm-plex-sans-arabic-arabic-${w}-normal.woff2`]);
  faces.push([w, `ibm-plex-sans-arabic-latin-${w}-normal.woff2`]);
}
if (typeof document !== "undefined") {
  const handle = delayRender("fonts");
  Promise.all(
    faces.map(([w, f]) => {
      const latin = f.includes("latin");
      const face = new FontFace("Plex Arabic", `url(${staticFile(`fonts/${f}`)}) format("woff2")`, {
        weight: w,
        unicodeRange: latin ? "U+0000-00FF, U+2000-206F" : "U+0600-06FF, U+0750-077F, U+FB50-FDFF, U+FE70-FEFF, U+200C-200F",
      });
      document.fonts.add(face);
      return face.load();
    }),
  ).then(() => continueRender(handle)).catch((e) => { console.error(e); continueRender(handle); });
}
export {};
