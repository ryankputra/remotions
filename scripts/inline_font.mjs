// Regenerates src/videos/invisible/font.ts from public/fonts/ArchivoBlack-Regular.ttf
import fs from "node:fs";
const b = fs.readFileSync("public/fonts/ArchivoBlack-Regular.ttf").toString("base64");
fs.writeFileSync(
  "src/videos/invisible/font.ts",
  "// Archivo Black (public/fonts/ArchivoBlack-Regular.ttf) inlined as a data URI: a font fetched over http never\n" +
  "// settles on the render runner, so the \"overlay font\" delayRender timed out and killed every block.\n" +
  "// Same bytes, no network request. Regenerate with: node scripts/inline_font.mjs\n" +
  `export const SUBFONT_TTF = "data:font/ttf;base64,${b}";\n`
);
console.log("font.ts", b.length, "base64 chars");
