// More effect cards drawn with the Pen API (no words).
import { Pen, INK, bodyFront, Outfit, Expr } from "./toon";
type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const rr = (x0: number, y0: number, x1: number, y1: number, r: number, n = 6): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) pts.push([cx + r * Math.cos(rad(a + (90 * i) / n)), cy + r * Math.sin(rad(a + (90 * i) / n))]);
  return pts;
};
const hrnd = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const heartPts = (cx: number, cy: number, r: number): P2[] => {
  const out: P2[] = [];
  for (let i = 0; i < 48; i++) {
    const t = (i / 48) * Math.PI * 2, x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    out.push([cx + (x * r) / 16, cy - (y * r) / 16]);
  }
  return out;
};
export const heart = (p: Pen, cx: number, cy: number, r: number, col = "#e2453c", ol = 6) => p.poly(heartPts(cx, cy, r), col, ol);
/** a tiny round face icon (contact list / bubble slots / obituary portraits) */
const faceIcon = (p: Pen, cx: number, cy: number, r: number, col: string, skin = "#f5c9a0") => {
  p.ell(cx, cy + r * 0.95, r * 0.95, r * 0.55, col, r * 0.16, 180, 360);
  p.ell(cx, cy - r * 0.15, r * 0.55, r * 0.6, skin, r * 0.16);
  p.dot(cx - r * 0.2, cy - r * 0.2, r * 0.08); p.dot(cx + r * 0.2, cy - r * 0.2, r * 0.08);
};

/** the phone in your hand: notifications pile up (n 0..1), 400 x 700 */
export const fxPhone = (p: Pen, n: number) => {
  p.poly(rr(30, 20, 370, 680, 46), "#2a2830", 10);
  p.poly(rr(52, 70, 348, 630, 18), "#cfe7fb", 0);
  p.poly(rr(160, 36, 240, 50, 7), "#14131a", 0);
  const k = Math.floor(n * 9);
  for (let i = 0; i < Math.min(k, 7); i++) {
    const y = 90 + i * 76;
    p.poly(rr(66, y, 334, y + 64, 14), "#ffffff", 4);
    faceIcon(p, 98, y + 30, 20, ["#e07a3a", "#7b5ac9", "#2f8a8a", "#c25a7a"][i % 4]);
    p.stroke([[132, y + 24], [300 - (i % 3) * 30, y + 24]], 9, "#9aa3b5");
    p.stroke([[132, y + 44], [250 - (i % 2) * 40, y + 44]], 7, "#c3c9d6");
    if (i % 2) heart(p, 312, y + 32, 12, "#e2453c", 3);
  }
  if (k > 0) { p.ell(338, 50, 34 + 6 * n, 34 + 6 * n, "#e2453c", 7); p.stroke([[324, 50], [352, 50]], 8, "#ffffff"); p.stroke([[338, 36], [338, 64]], 8, "#ffffff"); }
};

/** camera-flash starburst (soft card), 200 x 200, t 0..1 */
export const fxFlash = (p: Pen, t: number) => {
  const g = p.g, a = Math.max(0, 1 - t);
  g.globalAlpha = a;
  const gr = g.createRadialGradient(100, 100, 0, 100, 100, 100);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,250,220,0.9)"); gr.addColorStop(1, "rgba(255,240,200,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 200, 200);
  for (let i = 0; i < 4; i++) { const an = (i * Math.PI) / 4; p.stroke([[100 - 92 * Math.cos(an), 100 - 92 * Math.sin(an)], [100 + 92 * Math.cos(an), 100 + 92 * Math.sin(an)]], i % 2 ? 4 : 8, "#ffffff"); }
  g.globalAlpha = 1;
};

/** your face on a giant screen (or a phone video), 900 x 650; the screen frame is the 3D mesh's job */
export const fxScreenFace = (p: Pen, who: Outfit, expr: Expr, bg = "#f2c84b", seed = 3) => {
  const g = p.g;
  const gr = g.createLinearGradient(0, 0, 0, 650); gr.addColorStop(0, bg); gr.addColorStop(1, "#e07a3a");
  g.fillStyle = gr; g.fillRect(0, 0, 900, 650);
  for (let i = 0; i < 9; i++) { g.globalAlpha = 0.25; g.fillStyle = "#ffffff"; g.beginPath(); g.arc(80 + i * 100, 80 + (i % 3) * 200, 30 + (i % 4) * 14, 0, Math.PI * 2); g.fill(); }
  g.globalAlpha = 1;
  g.save(); g.translate(450, 330); g.scale(2.3, 2.3); g.translate(-300, -330);
  bodyFront(p, who, { mode: "stand", expr, seed, light: rad(-120) });
  g.restore();
  for (const [x, y, r] of [[120, 520, 34], [780, 140, 28], [800, 520, 40]] as const) heart(p, x, y, r, "#e2453c", 6);
  p.poly([[30, 600], [70, 580], [70, 620]], "#ffffff", 4);
  p.band([[90, 600], [870, 600]], "#ffffff", 8, 2);
  p.band([[90, 600], [600, 600]], "#e2453c", 8, 0);
};

/** close-up of a shin with your face tattooed on it (blue-black line art on skin), 500 x 800 */
export const fxTattoo = (p: Pen, _who: Outfit) => {
  const skin = "#f0c49a", ink = "#24345e";
  const leg: P2[] = [[150, 60], [350, 60], [372, 250], [356, 470], [322, 640], [178, 640], [150, 470], [134, 250]];
  p.poly(leg, skin, 10);
  p.clip(leg, () => { p.g.globalAlpha = 0.18; p.poly([[300, 40], [400, 40], [400, 700], [330, 700]], "#a0623a", 0); p.g.globalAlpha = 1; });
  p.poly([[110, -10], [390, -10], [398, 110], [102, 110]], "#3b5b9a", 10);
  p.poly([[176, 610], [324, 610], [330, 690], [170, 690]], "#f4f1ea", 9);
  p.poly([[150, 680], [350, 680], [440, 740], [430, 800], [140, 800]], "#e2453c", 10);
  // the tattoo
  const head: P2[] = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; head.push([250 + 74 * Math.cos(a), 300 + 82 * Math.sin(a)]); }
  p.stroke(head, 7, ink);
  const hair: P2[] = []; for (let i = 0; i <= 16; i++) { const a = Math.PI + (i / 16) * Math.PI; hair.push([250 + 78 * Math.cos(a), 290 + 80 * Math.sin(a) * 0.9]); }
  hair.push([310, 262], [270, 272], [240, 258], [205, 270], [176, 280]);
  p.stroke(hair, 7, ink);
  for (let k = 0; k < 5; k++) p.stroke([[200 + k * 24, 236 + (k % 2) * 6], [214 + k * 24, 262]], 4, ink);
  p.dot(222, 304, 9, ink); p.dot(278, 304, 9, ink);
  p.arc(250, 330, 30, 20, 20, 160, 7, ink);
  p.stroke([[160, 470], [190, 410], [250, 398], [310, 410], [340, 470]], 7, ink);
  p.stroke([[250, 400], [250, 470]], 5, ink);
  heart(p, 250, 520, 30, "#c0353a", 5);
  p.stroke([[196, 520], [170, 512], [178, 530], [160, 540]], 5, ink); p.stroke([[304, 520], [330, 512], [322, 530], [340, 540]], 5, ink);
};

/** the brain's 150 slots as a thought bubble: k 0..1 fills the grid, 700 x 620 */
export const fxBubble = (p: Pen, k: number) => {
  const pts: P2[] = [];
  for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2, w = 1 + 0.06 * Math.sin(a * 9); pts.push([350 + 330 * w * Math.cos(a), 270 + 240 * w * Math.sin(a)]); }
  p.poly(pts, "#ffffff", 10);
  p.ell(110, 560, 34, 26, "#ffffff", 8); p.ell(60, 600, 18, 14, "#ffffff", 6);
  const n = Math.round(k * 150), cols = ["#e07a3a", "#7b5ac9", "#2f8a8a", "#c25a7a", "#5d7a3a", "#3f6fb5"];
  for (let i = 0; i < 150; i++) {
    const r = Math.floor(i / 15), c = i % 15, x = 105 + c * 35, y = 85 + r * 37;
    if (i < n) faceIcon(p, x, y, 14, cols[(i * 7) % 6], ["#f5c9a0", "#ffe2c2", "#c99067", "#ecd0b6"][i % 4]);
    else p.ell(x, y + 4, 11, 11, null, 3);
  }
};

/** a phone whose contact list is full: rows of faces + a full red storage bar + a warning sign, 400 x 700 */
export const fxPhoneFull = (p: Pen, pulse: number) => {
  p.poly(rr(30, 20, 370, 680, 46), "#2a2830", 10);
  p.poly(rr(52, 70, 348, 630, 18), "#f4f6fb", 0);
  p.poly(rr(70, 92, 330, 126, 12), "#ffffff", 4);
  p.poly(rr(70, 92, 330, 126, 12), "#e2453c", 4);
  for (let i = 0; i < 9; i++) {
    const y = 150 + i * 52;
    faceIcon(p, 98, y + 18, 17, ["#e07a3a", "#7b5ac9", "#2f8a8a", "#c25a7a", "#5d7a3a"][i % 5], ["#f5c9a0", "#ffe2c2", "#c99067"][i % 3]);
    p.stroke([[128, y + 18], [290 - (i * 37) % 90, y + 18]], 9, "#9aa3b5");
  }
  const s = 1 + 0.12 * pulse;
  p.poly([[200, 440 - 120 * s], [200 + 110 * s, 440 + 60 * s], [200 - 110 * s, 440 + 60 * s]], "#f2c84b", 9);
  p.stroke([[200, 440 - 60 * s], [200, 440 + 8 * s]], 18 * s); p.dot(200, 440 + 36 * s, 11 * s);
};

/** a question mark drawn as a stroke (no font), 200 x 300 */
export const fxQuestion = (p: Pen, col = "#ffffff") => {
  const pts: P2[] = [];
  for (let i = 0; i <= 20; i++) { const a = rad(200 + (i / 20) * 250); pts.push([100 + 62 * Math.cos(a), 95 + 62 * Math.sin(a)]); }
  pts.push([100, 190]);
  p.stroke(pts, 54, INK); p.stroke(pts, 32, col);
  p.dot(100, 255, 30); p.dot(100, 255, 19, col);
};
export const fxHeart = (p: Pen, col = "#e2453c") => heart(p, 100, 105, 80, col, 9);

/** the four phases of fame as badges: 0 love/hate (split heart), 1 hooked (hook), 2 acceptance (white flag), 3 the public self (mask); 300 x 300 */
export const fxBadge = (p: Pen, i: number) => {
  p.ell(150, 150, 130, 130, ["#f6d6cc", "#cfe7fb", "#e8f0d0", "#e6d8f6"][i], 10);
  if (i === 0) {
    p.clip([[0, 0], [150, 0], [150, 300], [0, 300]], () => heart(p, 150, 158, 80, "#e2453c", 8));
    p.clip([[150, 0], [300, 0], [300, 300], [150, 300]], () => heart(p, 156, 158, 80, "#5a5f6e", 8));
    p.stroke([[150, 80], [138, 120], [162, 150], [140, 190], [150, 230]], 8);
  } else if (i === 1) {
    p.stroke([[150, 50], [150, 180]], 26, INK); p.stroke([[150, 50], [150, 180]], 14, "#9aa0ae");
    const hk: P2[] = []; for (let k = 0; k <= 16; k++) { const a = rad(0 + (k / 16) * 200); hk.push([118 + 32 * Math.cos(a), 180 + 32 * Math.sin(a)]); }
    p.stroke(hk, 26, INK); p.stroke(hk, 14, "#9aa0ae");
    p.poly([[82, 172], [92, 140], [104, 176]], "#9aa0ae", 6);
    p.ell(150, 46, 16, 16, null, 8);
  } else if (i === 2) {
    p.band([[110, 250], [110, 60]], "#8a5a34", 12, 4, "round");
    p.poly([[116, 66], [230, 74], [214, 118], [232, 160], [116, 152]], "#ffffff", 8);
  } else {
    p.poly([[70, 110], [230, 110], [222, 170], [190, 215], [150, 228], [110, 215], [78, 170]], "#ffffff", 9);
    p.ell(118, 145, 20, 12, "#1c1a22", 0); p.ell(182, 145, 20, 12, "#1c1a22", 0);
    p.arc(150, 172, 36, 22, 20, 160, 9);
  }
};

/** a banknote (falls in the cash rain), 300 x 160 */
export const fxBill = (p: Pen, seed: number) => {
  p.poly([[12, 12 + seed * 2], [288, 8], [290, 150], [10, 152 - seed * 2]], ["#9fd39a", "#86bf82"][seed % 2], 7);
  p.ell(150, 80, 34, 40, "#cfe8c8", 5);
  p.stroke([[40, 40], [90, 40]], 6, "#5f9a5a"); p.stroke([[210, 120], [260, 120]], 6, "#5f9a5a");
};

/** confetti flake, 60 x 100 */
export const fxConfetti = (p: Pen, i: number) => p.poly([[8, 8], [52, 14], [50, 92], [10, 86]], ["#e2453c", "#f2c84b", "#2f8a8a", "#7b5ac9", "#ffffff"][i % 5], 5);

/** the obituary page (no legible words): masthead squiggle, rules, columns of lines and portraits; 900 x 1200 */
export const fxObits = (p: Pen) => {
  const g = p.g;
  p.poly([[20, 20], [880, 14], [884, 1186], [16, 1190]], "#f1ebde", 10);
  for (let i = 0; i < 9; i++) { // masthead: a black-letter-ish squiggle band
    const x = 120 + i * 74;
    p.stroke([[x, 70], [x + 18, 58], [x + 30, 92], [x + 50, 62], [x + 58, 110]], 12, "#1c1a22");
  }
  p.band([[50, 140], [850, 140]], "#1c1a22", 4, 0); p.band([[50, 156], [850, 156]], "#1c1a22", 2, 0);
  for (let c = 0; c < 3; c++) for (let r = 0; r < 4; r++) {
    const x = 70 + c * 270, y = 190 + r * 245;
    p.poly([[x, y], [x + 110, y], [x + 110, y + 130], [x, y + 130]], "#d9d0bf", 4);
    g.save(); g.globalAlpha = 0.85; faceIcon(p, x + 55, y + 62, 38, "#5a5450", "#c9bfae"); g.restore();
    for (let k = 0; k < 6; k++) p.stroke([[x + 124, y + 14 + k * 20], [x + 236 - ((k * 37 + r * 11) % 50), y + 14 + k * 20]], 6, "#8f8678");
    for (let k = 0; k < 3; k++) p.stroke([[x, y + 160 + k * 22], [x + 236 - ((k * 23 + c * 17) % 60), y + 160 + k * 22]], 6, "#8f8678");
  }
  for (const x of [320, 590]) p.stroke([[x, 180], [x, 1160]], 2, "#b5ab98");
};

/** a candle with its life length h (0..1 of 520), an icon on the wax, flame on/off (smoke), 260 x 800; t animates */
export const fxCandle = (p: Pen, h: number, icon: "case" | "book" | "flag" | "mic", lit: boolean, t: number, wax = "#f4efe2") => {
  const top = 760 - 520 * h;
  p.ell(130, 772, 110, 20, "#c9bfae", 7);
  p.poly([[70, top], [190, top], [190, 770], [70, 770]], wax, 8);
  p.ell(130, top, 60, 12, "#fffaf0", 6);
  p.ell(108, top + 22, 9, 20, wax, 4);
  p.stroke([[130, top - 4], [130, top - 26]], 5);
  const iy = Math.min(top + 120, 700);
  if (icon === "case") { p.poly([[100, iy - 22], [160, iy - 22], [160, iy + 22], [100, iy + 22]], "#8a5a34", 5); p.poly([[118, iy - 32], [142, iy - 32], [142, iy - 22], [118, iy - 22]], null, 5); }
  else if (icon === "book") { p.poly([[100, iy - 26], [160, iy - 26], [160, iy + 26], [100, iy + 26]], "#3f6fb5", 5); p.stroke([[110, iy - 26], [110, iy + 26]], 4); }
  else if (icon === "flag") { p.band([[108, iy + 30], [108, iy - 30]], "#5a3b2a", 5, 2); p.poly([[110, iy - 30], [160, iy - 22], [110, iy - 6]], "#2f6a43", 4); }
  else { p.band([[122, iy + 30], [126, iy - 8]], "#2a2830", 7, 2, "round"); p.ell(128, iy - 18, 14, 16, "#9aa0ae", 4); p.ell(160, iy + 14, 16, 16, "#f4f1ea", 4); p.stroke([[146, iy + 14], [174, iy + 14]], 3); }
  if (lit) {
    const w = 1 + 0.12 * Math.sin(t * 23) + 0.08 * Math.sin(t * 37);
    const g = p.g, gr = g.createRadialGradient(130, top - 60, 0, 130, top - 60, 110);
    gr.addColorStop(0, "rgba(255,214,120,0.55)"); gr.addColorStop(1, "rgba(255,214,120,0)");
    g.fillStyle = gr; g.fillRect(20, top - 170, 220, 220);
    p.poly([[130, top - 92 * w], [154, top - 40], [146, top - 18], [114, top - 18], [106, top - 40]], "#ffb43a", 5);
    p.poly([[130, top - 62 * w], [142, top - 34], [118, top - 34]], "#fff3b0", 0);
  } else {
    const pts: P2[] = []; for (let i = 0; i <= 14; i++) pts.push([130 + 16 * Math.sin(i * 0.7 + t * 4), top - 30 - i * 14]);
    p.g.globalAlpha = 0.6; p.stroke(pts, 10, "#9aa0ae"); p.g.globalAlpha = 1;
  }
};

/** a spotlight cone (soft card, additive look), 400 x 1000 */
export const fxSpot = (p: Pen) => {
  const g = p.g, gr = g.createLinearGradient(0, 0, 0, 1000);
  gr.addColorStop(0, "rgba(255,246,214,0.75)"); gr.addColorStop(1, "rgba(255,246,214,0.05)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(170, 0); g.lineTo(230, 0); g.lineTo(400, 1000); g.lineTo(0, 1000); g.closePath(); g.fill();
};

/** coffee splash + the flying cup, 300 x 300, t 0..1 */
export const fxSpill = (p: Pen, t: number) => {
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = rad(-160 + (i / (n - 1)) * 140), d = 40 + 110 * t;
    p.ell(150 + d * Math.cos(a), 170 + d * Math.sin(a) + 60 * t * t, 14 - 6 * t, 18 - 8 * t, "#7a4a2a", 4);
  }
  p.g.save(); p.g.translate(150, 150 - 60 * t); p.g.rotate(t * 5); p.g.translate(-150, -150);
  p.poly([[124, 110], [176, 110], [170, 190], [130, 190]], "#f4f1ea", 6);
  p.poly([[120, 98], [180, 98], [180, 112], [120, 112]], "#5a3b2a", 5);
  p.band([[128, 150], [172, 150]], "#2f6a43", 16, 2);
  p.g.restore();
};
/** "hooked" glow: the phone's light on your face, soft card 400 x 400 */
export const fxGlow = (p: Pen, col = "120,190,255") => {
  const g = p.g, gr = g.createRadialGradient(200, 200, 0, 200, 200, 200);
  gr.addColorStop(0, `rgba(${col},0.55)`); gr.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 400, 400);
};
/** a running-gag motion streak behind a falling / sliding figure, 400 x 200 */
export const fxStreak = (p: Pen) => { for (let i = 0; i < 3; i++) p.stroke([[20 + i * 30, 50 + i * 50], [380 - i * 60, 50 + i * 50]], 10, "#ffffff"); };
export { hrnd };
