// Effect cards (Canvas2D through the same Pen as the cast: plum ink, flat colour). No text anywhere (no labels rule).
import { Pen, INK } from "./toon";

type P2 = [number, number];
const ellP = (cx: number, cy: number, rx: number, ry: number, n = 40, wob = 0, seed = 0): P2[] =>
  Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, k = 1 + wob * Math.sin(a * 5 + seed) + wob * 0.6 * Math.sin(a * 3 + seed * 2); return [cx + rx * k * Math.cos(a), cy + ry * k * Math.sin(a)]; });

/** frying pan seen from above (flat card on the pavement) on a 400 x 400 canvas; cook 0 raw .. 1 fried */
export const fxPanTop = (p: Pen, cook: number, t: number) => {
  p.band([[300, 210], [392, 250]], "#2a2830", 26, 6, "round");
  p.ell(190, 200, 150, 150, "#3a3842", 10);
  p.ell(190, 200, 126, 126, "#4b4955", 0);
  // egg white: clear-ish blue grey when raw, white when cooked, crispy brown lace at the edge
  const wpts = ellP(180, 205, 82, 72, 48, 0.08, 1.3);
  if (cook > 0.4) p.poly(ellP(180, 205, 88, 78, 48, 0.1, 1.3), `rgba(196,140,70,${((cook - 0.4) / 0.6).toFixed(3)})`, 0);
  const wc = cook < 0.5 ? `rgba(225,232,236,${(0.55 + 0.9 * cook).toFixed(3)})` : "#fbfaf6";
  p.poly(wpts, wc, 6);
  p.ell(170, 196, 34, 32, "#ffb62a", 6);
  p.arc(160, 186, 14, 12, 200, 290, 5, "#ffe08a");
  // sizzle bubbles + spit
  if (cook > 0.05) for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + t * 7, r = 70 + 20 * Math.sin(i * 2.1 + t * 5);
    const x = 180 + r * Math.cos(a), y = 205 + r * 0.85 * Math.sin(a);
    p.ell(x, y, 5, 5, "rgba(255,255,255,0.85)", 2);
  }
};

/** coir doormat (plain border, no lettering) on a 400 x 260 canvas; burn 0..1 grows a scorched patch with glowing rim */
export const fxMat = (p: Pen, burn: number) => {
  p.poly([[10, 20], [390, 14], [394, 244], [6, 248]], "#b48a52", 8);
  p.poly([[34, 40], [366, 36], [370, 222], [30, 226]], null, 6);
  p.g.strokeStyle = "rgba(90,60,30,0.35)"; p.g.lineWidth = 3;
  for (let y = 50; y < 220; y += 12) { p.g.beginPath(); p.g.moveTo(40, y); p.g.lineTo(360, y + 2); p.g.stroke(); }
  if (burn > 0.02) {
    const r = 30 + 120 * burn;
    p.poly(ellP(200, 130, r * 1.15, r * 0.7, 40, 0.12, 2), "#e2742e", 0);
    p.poly(ellP(200, 130, r, r * 0.6, 40, 0.14, 2), "#3a2420", 0);
    p.poly(ellP(200, 130, r * 0.55, r * 0.34, 30, 0.2, 5), "#1d1416", 0);
  }
};

/** soft grey smoke puff on a 256 x 256 canvas (soft card) */
export const fxSmoke = (p: Pen, dark = false) => {
  const cols = dark ? ["#6f6a72", "#85808a", "#5e5a63"] : ["#a9a6ae", "#bdbac2", "#9a979f"];
  for (const [x, y, r, c] of [[100, 150, 62, 0], [150, 118, 72, 1], [168, 168, 56, 2], [118, 98, 50, 1]] as const) p.ell(x, y, r, r * 0.85, cols[c], 0);
};

/** heat shimmer: three wavy strokes on a 300 x 400 canvas (soft card), t animates the wave */
export const fxHeat = (p: Pen, t: number) => {
  const g = p.g;
  for (let k = 0; k < 3; k++) {
    const pts: P2[] = [];
    for (let i = 0; i <= 20; i++) { const y = 380 - i * 18; pts.push([70 + k * 80 + 14 * Math.sin(i * 0.9 + t * 9 + k * 2), y]); }
    g.globalAlpha = 0.55; p.stroke(pts, 9, "#fff6dc"); g.globalAlpha = 1;
  }
};

/** thermometer on a 200 x 700 canvas: level 0..1 fills the red column; burst > 0 pops the top */
export const fxThermo = (p: Pen, level: number, burst: number) => {
  const top = burst > 0 ? 70 + 30 * burst : 60;
  p.poly([[70, top], [130, top], [130, 560], [70, 560]], "#f4f6f8", 9);
  p.ell(100, 600, 62, 62, "#e0322e", 10);
  for (let y = 120; y < 540; y += 42) p.stroke([[130, y], [108, y]], 7);
  const h = 540 - (540 - top - 10) * Math.min(1, level);
  p.poly([[86, h], [114, h], [114, 590], [86, 590]], "#e0322e", 0);
  p.ell(100, 600, 46, 46, "#ff5a4a", 0);
  if (burst > 0) for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, r = 40 + 120 * burst;
    p.ell(100 + r * Math.cos(a), top - 10 + r * Math.sin(a) * 0.8, 14 * (1 - burst) + 4, 14 * (1 - burst) + 4, "#ff5a4a", 5);
  }
};

/** leaf lying on the grass, top-down, on a 400 x 300 canvas; burn 0..1 grows a black hole with an ember rim */
export const fxLeaf = (p: Pen, burn: number) => {
  const pts: P2[] = [];
  for (let i = 0; i <= 30; i++) { const u = i / 30, a = u * Math.PI; pts.push([60 + 280 * u, 150 - 95 * Math.sin(a) * (1 - 0.25 * u)]); }
  for (let i = 30; i >= 0; i--) { const u = i / 30, a = u * Math.PI; pts.push([60 + 280 * u, 150 + 95 * Math.sin(a) * (1 - 0.25 * u)]); }
  p.poly(pts, "#e3a33a", 8);
  p.stroke([[30, 150], [330, 150]], 7, "#9b5f22");
  for (const x of [110, 170, 230, 280]) { p.stroke([[x, 150], [x + 40, 95]], 4, "#b8782e"); p.stroke([[x, 150], [x + 40, 205]], 4, "#b8782e"); }
  if (burn > 0.02) {
    const r = 6 + 34 * burn;
    p.ell(205, 150, r + 10, r + 8, "#ff8a2a", 0);
    p.ell(205, 150, r, r * 0.85, "#1d1416", 0);
  }
};

/** the tiny angry dot: a white-hot glow with furious eyebrows, on a 400 x 400 canvas (unlit card, blooms) */
export const fxAngryDot = (p: Pen, t: number, face = true) => {
  const g = p.g, pulse = 1 + 0.06 * Math.sin(t * 22);
  const gr = g.createRadialGradient(200, 200, 0, 200, 200, 190 * pulse);
  gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.35, "#fff2b0"); gr.addColorStop(0.6, "rgba(255,170,60,0.85)"); gr.addColorStop(1, "rgba(255,120,30,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 400, 400);
  if (!face) return;
  // eyes + brows + gritted teeth
  for (const s of [-1, 1]) {
    p.stroke([[200 + s * 18, 158], [200 + s * 66, 136]], 13, INK);
    p.ell(200 + s * 40, 186, 11, 13, INK, 0);
  }
  p.poly([[160, 232], [240, 232], [234, 256], [166, 256]], "#ffffff", 7);
  p.stroke([[187, 232], [187, 256]], 4); p.stroke([[213, 232], [213, 256]], 4);
};

/** a big shiny spoon (bowl toward the top) on a 400 x 900 canvas, with a bright focus glint */
export const fxSpoon = (p: Pen) => {
  p.poly([[184, 330], [216, 330], [236, 860], [164, 860]], "#c9ced6", 9);
  p.poly(ellP(200, 180, 150, 175, 48), "#dfe3e8", 10);
  p.poly(ellP(200, 196, 112, 132, 48), "#aeb5bf", 0);
  p.arc(170, 140, 70, 80, 200, 260, 14, "#ffffff");
  p.ell(214, 214, 22, 22, "#fff7c8", 0);
};

/** giant magnifying glass ring + handle on an 800 x 1400 canvas (frames the tower face) */
export const fxMagnifier = (p: Pen) => {
  p.band([[400, 860], [400, 1380]], "#8a5a34", 90, 10, "round");
  p.band([[400, 860], [400, 900]], "#c9a24e", 96, 10, "butt");
  p.g.lineWidth = 70; p.g.strokeStyle = INK; p.g.beginPath(); p.g.ellipse(400, 440, 360, 400, 0, 0, Math.PI * 2); p.g.stroke();
  p.g.lineWidth = 52; p.g.strokeStyle = "#c9a24e"; p.g.beginPath(); p.g.ellipse(400, 440, 360, 400, 0, 0, Math.PI * 2); p.g.stroke();
  p.g.lineWidth = 16; p.g.strokeStyle = "rgba(255,255,255,0.75)"; p.g.beginPath(); p.g.ellipse(400, 440, 300, 340, 0, Math.PI * 1.1, Math.PI * 1.45); p.g.stroke();
};

/** sweat drop on a 120 x 160 canvas */
export const fxSweat = (p: Pen) => p.poly([[60, 10], [96, 100], [92, 130], [60, 150], [28, 130], [24, 100]], "#9fd4ff", 7);

/** banknote (no text) for falling cash, 300 x 160 */
export const fxNote = (p: Pen) => {
  p.poly([[10, 20], [290, 12], [292, 140], [8, 148]], "#9fd39a", 7);
  p.ell(150, 80, 34, 40, "#cfe8c8", 5);
};
