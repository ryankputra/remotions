// Effect cards for the water what-if: a 3D-ish spinning question mark, a bottle, a giant refill bottle, a water
// jet, fire, sweat drops and a splash. All drawn with the Pen API in the given canvas size.
import { Pen, INK } from "./toon";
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

/** a high-pressure water jet spraying right from (0,0) of the card, 800 x 260 design */
export const fxJet = (p: Pen, k = 1) => {
  const g = p.g;
  // main jet: tapering cone of water
  const grad = g.createLinearGradient(0, 0, 800, 0);
  grad.addColorStop(0, "rgba(210,240,255,0.95)"); grad.addColorStop(1, "rgba(120,190,235,0.2)");
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(10, 130 - 26 * k);
  g.quadraticCurveTo(300, 130 - 60 * k, 790, 130 - 10 * k);
  g.lineTo(790, 130 + 10 * k);
  g.quadraticCurveTo(300, 130 + 60 * k, 10, 130 + 26 * k);
  g.closePath(); g.fill();
  // white core
  g.strokeStyle = "rgba(255,255,255,0.9)"; g.lineWidth = 10 * k; g.lineCap = "round";
  g.beginPath(); g.moveTo(20, 130); g.quadraticCurveTo(320, 120, 780, 128); g.stroke();
  // droplets
  g.fillStyle = "rgba(160,215,245,0.9)";
  for (let i = 0; i < 14; i++) {
    const u = (i * 0.071 + k * 0.13) % 1, x = 60 + u * 700, y = 130 + Math.sin(i * 2.4 + k * 9) * (18 + u * 70) * k;
    g.beginPath(); g.arc(x, y, (1 - u) * 9 * k + 3, 0, Math.PI * 2); g.fill();
  }
  // spray fan at the mouth
  g.fillStyle = "rgba(235,250,255,0.85)";
  g.beginPath(); g.ellipse(24, 130, 30 * k, 40 * k, 0, 0, Math.PI * 2); g.fill();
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

/** impact burst (the sneeze / the hole), 300 x 300 design */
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