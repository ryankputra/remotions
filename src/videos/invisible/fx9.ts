// Effect cards for the water what-if: a 3D-ish spinning question mark, a bottle, a giant refill bottle, a water
// jet, fire, sweat drops and a splash. All drawn with the Pen API in the given canvas size.
import { Pen, P2, INK } from "./toon";
import { fxQuestion } from "./fx6";
import { fxSweat } from "./fx2";
import { fxSplash } from "./toon";

export { fxQuestion, fxSweat, fxSplash };

/** a transparent 2 L water bottle, 300 x 520 design */
export const fxBottle = (p: Pen) => {
  const g = p.g;
  // glass body
  g.fillStyle = "rgba(190,225,245,0.55)";
  g.beginPath(); g.roundRect(60, 130, 180, 340, 34); g.fill();
  // water fill (lower 2/3)
  g.fillStyle = "rgba(90,180,235,0.75)";
  g.beginPath(); g.roundRect(70, 240, 160, 220, 24); g.fill();
  g.fillStyle = "rgba(255,255,255,0.35)";
  g.beginPath(); g.ellipse(150, 250, 62, 12, 0, 0, Math.PI * 2); g.fill();
  // neck + cap
  g.fillStyle = "rgba(190,225,245,0.7)"; g.fillRect(118, 78, 64, 60);
  g.fillStyle = "#2f8a8a"; g.beginPath(); g.roundRect(106, 34, 88, 54, 10); g.fill();
  g.strokeStyle = INK; g.lineWidth = 9; g.lineJoin = "round";
  g.beginPath(); g.roundRect(60, 130, 180, 340, 34); g.stroke();
  g.beginPath(); g.roundRect(106, 34, 88, 54, 10); g.stroke();
  // label band
  g.fillStyle = "#f4f1ea"; g.fillRect(64, 296, 172, 62);
  g.strokeRect(64, 296, 172, 62);
  // highlight
  g.strokeStyle = "rgba(255,255,255,0.8)"; g.lineWidth = 10;
  g.beginPath(); g.moveTo(88, 160); g.lineTo(88, 260); g.stroke();
  g.strokeStyle = INK; g.lineWidth = 9;
  g.beginPath(); g.moveTo(118, 78); g.lineTo(118, 130); g.moveTo(182, 78); g.lineTo(182, 130); g.stroke();
};

/** a giant refill gallon (galon isi ulang), 360 x 520 design, blue plastic with water */
export const fxGalon = (p: Pen) => {
  const g = p.g;
  g.fillStyle = "rgba(120,190,235,0.8)";
  g.beginPath(); g.roundRect(40, 90, 280, 400, 48); g.fill();
  // water level + bubbles
  g.fillStyle = "rgba(60,150,220,0.85)";
  g.beginPath(); g.roundRect(52, 200, 256, 278, 40); g.fill();
  g.fillStyle = "rgba(255,255,255,0.6)";
  for (const [x, y, r] of [[120, 260, 14], [200, 320, 10], [160, 400, 16], [240, 250, 8]] as const) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  // neck + cap
  g.fillStyle = "rgba(120,190,235,0.9)"; g.fillRect(140, 40, 80, 60);
  g.fillStyle = "#f2c84b"; g.beginPath(); g.roundRect(128, 10, 104, 44, 10); g.fill();
  g.strokeStyle = INK; g.lineWidth = 10; g.lineJoin = "round";
  g.beginPath(); g.roundRect(40, 90, 280, 400, 48); g.stroke();
  g.beginPath(); g.roundRect(128, 10, 104, 44, 10); g.stroke();
  g.beginPath(); g.moveTo(140, 40); g.lineTo(140, 90); g.moveTo(220, 40); g.lineTo(220, 90); g.stroke();
  // highlight
  g.strokeStyle = "rgba(255,255,255,0.75)"; g.lineWidth = 14;
  g.beginPath(); g.moveTo(78, 130); g.lineTo(78, 300); g.stroke();
};

/** a high-pressure water jet spraying right from (0,0) of the card, 900 x 300 design:
 *  a tight nozzle, then a wavy ink-edged plume of water that fans out with a white pressure core */
export const fxJet = (p: Pen, k = 1) => {
  const g = p.g, ph = (k % 1) * Math.PI * 2;
  const half = (x: number) => (12 + 116 * Math.pow(x / 900, 0.55)) * (0.86 + 0.14 * Math.sin(x * 0.03 - ph));
  const edge = (x: number, s: number) => 150 + s * half(x) + 5 * Math.sin(x * 0.06 - ph * 1.7 + (s > 0 ? 0.7 : 0));
  const top: P2[] = [], bot: P2[] = [];
  for (let i = 0; i <= 16; i++) { const x = 4 + (i / 16) * 896; top.push([x, edge(x, -1)]); bot.push([x, edge(x, 1)]); }
  const ring = [...top, ...[...bot].reverse()];
  g.beginPath(); ring.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
  g.fillStyle = "rgba(198,232,250,0.92)"; g.fill();
  g.strokeStyle = INK; g.lineWidth = 8; g.lineJoin = "round"; g.stroke();
  // white pressure core and streaks, wobbling along the stream
  for (const [o, w, a] of [[-24, 8, "rgba(255,255,255,0.8)"], [0, 13, "rgba(255,255,255,0.95)"], [26, 7, "rgba(255,255,255,0.65)"]] as const) {
    const pts: P2[] = [];
    for (let i = 0; i <= 12; i++) { const x = 18 + (i / 12) * 870; pts.push([x, 150 + o * (x / 900) + 4 * Math.sin(x * 0.05 - ph * 1.5)]); }
    p.band(pts, a, w, 0, "round");
  }
  // droplets flung off the edges
  g.fillStyle = "rgba(214,241,255,0.95)";
  for (let i = 0; i < 30; i++) {
    const u = (i * 0.137 + k * 0.19) % 1, x = 40 + u * 850, s = i % 2 ? 1 : -1;
    const y = 150 + s * (half(x) + 8 + 34 * ((i * 0.311) % 1));
    g.beginPath(); g.arc(x, y, 3 + 7 * ((i * 0.577) % 1) * (0.4 + u), 0, Math.PI * 2); g.fill();
  }
  // the nozzle: a bright burst right at the mouth
  p.ell(16, 150, 15, 22, "rgba(250,254,255,0.95)", 6);
};

/** a cartoon flame, 200 x 260 design */
export const fxFire = (p: Pen, k = 0) => {
  const g = p.g;
  const flick = (i: number) => Math.sin(k * 9 + i * 2.1) * 8;
  g.fillStyle = "#e2453c";
  g.beginPath();
  g.moveTo(100, 10 + flick(0));
  g.quadraticCurveTo(170, 90, 150, 170);
  g.quadraticCurveTo(130, 240, 100, 250);
  g.quadraticCurveTo(70, 240, 50, 170);
  g.quadraticCurveTo(30, 90, 100, 10 + flick(0));
  g.fill();
  g.fillStyle = "#f2a03c";
  g.beginPath();
  g.moveTo(100, 70 + flick(1));
  g.quadraticCurveTo(140, 120, 128, 180);
  g.quadraticCurveTo(115, 230, 100, 236);
  g.quadraticCurveTo(85, 230, 72, 180);
  g.quadraticCurveTo(60, 120, 100, 70 + flick(1));
  g.fill();
  g.fillStyle = "#ffe066";
  g.beginPath();
  g.moveTo(100, 130 + flick(2));
  g.quadraticCurveTo(118, 165, 112, 200);
  g.quadraticCurveTo(106, 226, 100, 228);
  g.quadraticCurveTo(94, 226, 88, 200);
  g.quadraticCurveTo(82, 165, 100, 130 + flick(2));
  g.fill();
};

/** the water bursting against the neighbour's wall: a splat with droplets, 400 x 400 design */
export const fxHit = (p: Pen, k = 1) => {  const g = p.g, c = 200;
  const pts: P2[] = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2, r = (c - 20) * (i % 2 ? 1 : 0.6) * Math.min(1, k * 1.4);
    pts.push([c + r * Math.cos(a) * 1.15, c + r * Math.sin(a)]);
  }
  p.poly(pts, "rgba(196,232,250,0.92)", 9);
  p.ell(c, c, 62 * k, 54 * k, "rgba(250,254,255,0.95)", 7);
  g.fillStyle = "rgba(214,241,255,0.95)";
  for (let i = 0; i < 12; i++) {
    const a = ((12 + i * 29) * Math.PI) / 180, d = (110 + 90 * ((i * 0.37) % 1)) * k;
    g.beginPath(); g.arc(c + d * Math.cos(a), c + d * Math.sin(a) * 0.9, 7 + 9 * ((i * 0.61) % 1), 0, Math.PI * 2); g.fill();
  }
};

/** the wall knocked open: a jagged plaster rim around a dark hole, 400 x 400 design (placed flat on the wall) */
export const fxHole = (p: Pen) => {
  const c = 200;
  const jag = (r: number, seed: number) => {
    const out: P2[] = [];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2, q = 0.72 + 0.28 * Math.abs(Math.sin(i * seed));
      out.push([c + r * q * Math.cos(a) * 1.05, c + r * q * Math.sin(a)]);
    }
    return out;
  };
  p.poly(jag(160, 2.3), "#efdcb8", 9);   // broken plaster rim
  p.poly(jag(122, 1.7), "#2a2228", 9);    // the dark inside of the house
  p.poly(jag(74, 3.1), "rgba(40,34,40,0.9)", 5); // deeper
  const g = p.g;
  g.strokeStyle = INK; g.lineWidth = 5; g.lineCap = "round";
  for (const [a, l] of [[0.4, 118], [1.9, 96], [3.4, 110], [4.9, 84]] as const) {
    g.beginPath(); g.moveTo(c + 130 * Math.cos(a), c + 130 * Math.sin(a)); g.lineTo(c + (130 + l) * Math.cos(a), c + (130 + l) * Math.sin(a)); g.stroke();
  }
};
/** impact burst (the sneeze), 300 x 300 design */
export const fxImpact = (p: Pen, k = 1) => {
  const g = p.g;
  g.strokeStyle = "#fff3b0"; g.lineWidth = 12 * k; g.lineCap = "round";
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.3, r0 = 40 * k, r1 = (110 + (i % 3) * 26) * k;
    g.beginPath(); g.moveTo(150 + r0 * Math.cos(a), 150 + r0 * Math.sin(a)); g.lineTo(150 + r1 * Math.cos(a), 150 + r1 * Math.sin(a)); g.stroke();
  }
  g.fillStyle = "rgba(255,255,255,0.85)";
  g.beginPath(); g.arc(150, 150, 34 * k, 0, Math.PI * 2); g.fill();
};