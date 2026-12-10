// Effect cards drawn with the Pen API (no words).
import { Pen, INK, bodyFront, Outfit, FrontOpts } from "./toon";
import { fxScreenFace } from "./fx6";
type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const rr = (x0: number, y0: number, x1: number, y1: number, r: number, n = 6): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) pts.push([cx + r * Math.cos(rad(a + (90 * i) / n)), cy + r * Math.sin(rad(a + (90 * i) / n))]);
  return pts;
};

export const PJ: Outfit = { jacket: "#8ec0ea", pants: "#8ec0ea", boots: "#8ec0ea", hat: "hair", hair: "#5a3b2a", stripes: "#f4f7fb" };

/** the mirror glass, 500 x 1400: the room behind you reflected, and your pyjamas with nothing above the collar */
export const fxMirror = (p: Pen, pj: boolean, fog = 0) => {
  const g = p.g;
  const gr = g.createLinearGradient(0, 0, 500, 1400); gr.addColorStop(0, "#d9ece4"); gr.addColorStop(1, "#b4cfc6");
  g.fillStyle = gr; g.fillRect(0, 0, 500, 1400);
  // reflected room: the opposite wall (door) and floor
  g.fillStyle = "#c3d8cb"; g.fillRect(0, 0, 500, 900);
  g.fillStyle = "#8a5a34"; g.fillRect(300, 330, 160, 560);
  g.fillStyle = "#e8c45a"; g.beginPath(); g.arc(320, 640, 9, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#b98a5a"; g.fillRect(0, 900, 500, 500);
  g.fillStyle = "#7b5ac9"; g.beginPath(); g.moveTo(0, 1080); g.lineTo(500, 1020); g.lineTo(500, 1400); g.lineTo(0, 1400); g.fill();
  if (pj) {
    g.save(); g.translate(250, 1400); g.scale(1.25, 1.25); g.translate(-300, -1000);
    bodyFront(p, PJ, { mode: "stand", noSkin: true, light: rad(-60), seed: 2 });
    g.restore();
  }
  // glass sheen
  g.globalAlpha = 0.35 + 0.3 * fog; g.fillStyle = "#ffffff";
  g.beginPath(); g.moveTo(40, 0); g.lineTo(150, 0); g.lineTo(0, 260); g.lineTo(0, 70); g.fill();
  g.beginPath(); g.moveTo(500, 900); g.lineTo(500, 980); g.lineTo(380, 1180); g.lineTo(380, 1100); g.fill();
  g.globalAlpha = 1;
};

/** your phone, 400 x 700: your messages pile up on the right, all read, none answered (k = how many, 0..5) */
export const fxChat = (p: Pen, k: number) => {
  p.poly(rr(30, 20, 370, 680, 46), "#2a2830", 10);
  p.poly(rr(52, 70, 348, 630, 18), "#f4f1ea", 0);
  p.poly(rr(160, 36, 240, 50, 7), "#14131a", 0);
  // header: a contact (mum) avatar
  p.poly(rr(52, 70, 348, 140, 18), "#dfe6ef", 0);
  p.ell(100, 105, 24, 24, "#f5c9a0", 4); p.dot(92, 101, 3); p.dot(108, 101, 3);
  p.stroke([[140, 98], [260, 98]], 10, "#8a93a6"); p.stroke([[140, 118], [220, 118]], 7, "#b9c0cf");
  for (let i = 0; i < Math.min(5, k); i++) {
    const y = 170 + i * 88, w = [190, 140, 220, 110, 170][i];
    p.poly(rr(330 - w, y, 330, y + 62, 22), "#3f8fe0", 4);
    p.stroke([[330 - w + 24, y + 24], [330 - 26, y + 24]], 8, "#d6e9fb");
    if (w > 150) p.stroke([[330 - w + 24, y + 42], [330 - 60, y + 42]], 7, "#d6e9fb");
    // read ticks
    p.stroke([[300 - 36, y + 74], [300 - 28, y + 82], [300 - 14, y + 66]], 5, "#3f8fe0");
    p.stroke([[300 - 22, y + 74], [300 - 14, y + 82], [300, y + 66]], 5, "#3f8fe0");
  }
};

/** the poster on the fridge, 600 x 800: your photo, a red band, lines of text (drawn as strokes, no letters) */
export const fxMissing = (p: Pen, you: Outfit) => {
  const g = p.g;
  p.poly([[20, 30], [580, 14], [588, 786], [12, 790]], "#fbfaf4", 8);
  p.poly([[40, 44], [560, 32], [562, 140], [42, 150]], "#e2453c", 0);
  p.stroke([[110, 92], [490, 86]], 26, "#ffffff");
  g.save(); g.beginPath(); g.rect(100, 180, 400, 360); g.clip();
  g.translate(100, 180); g.scale(400 / 900, 360 / 650);
  fxScreenFace(p, you, "smile", "#9fd4ff", 3);
  g.restore();
  p.poly([[100, 180], [500, 180], [500, 540], [100, 540]], null, 8);
  for (let i = 0; i < 4; i++) p.stroke([[90, 600 + i * 44], [510 - (i % 2) * 90, 598 + i * 44]], 14, i ? "#9aa0ae" : "#3a3842");
  p.dot(300, 22, 16, "#e2453c");
};

/** a plain wooden door seen face-on, 400 x 800 */
export const fxDoor = (p: Pen) => {
  p.poly(rr(20, 20, 380, 780, 10), "#a8784a", 10);
  p.poly(rr(60, 70, 340, 360, 8), "#94683e", 6);
  p.poly(rr(60, 420, 340, 730, 8), "#94683e", 6);
  p.ell(320, 400, 16, 16, "#e8c45a", 5);
};

/** speed lines (soft card), 400 x 200 */
export const fxSpeed = (p: Pen) => {
  const g = p.g; g.globalAlpha = 0.85;
  for (let i = 0; i < 6; i++) { const y = 20 + i * 32; p.stroke([[30 + (i % 3) * 40, y], [380 - (i % 2) * 70, y]], 6, "#ffffff"); }
  g.globalAlpha = 1;
};

/** the invisible you, drawn as see-through glass: a faint body with a pale cyan rim. Canvas cw x ch (600:1000 design
 *  aspect). a = visibility (0..1). Soft card (no alpha test). */
export const fxGhost = (p: Pen, o: Outfit, fo: FrontOpts, a = 1) => {
  const g = p.g, W = g.canvas.width, H = g.canvas.height;
  const mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };
  const body = mk(), bg = body.getContext("2d")!;
  bg.scale(W / 600, H / 1000);
  bodyFront(new Pen(bg), o, fo);
  const sil = mk(), sg = sil.getContext("2d")!;
  sg.drawImage(body, 0, 0); sg.globalCompositeOperation = "source-in"; sg.fillStyle = "#c8f4ff"; sg.fillRect(0, 0, W, H);
  const rim = mk(), rg = rim.getContext("2d")!, t = Math.max(2, W / 150);
  for (let i = 0; i < 12; i++) { const an = (i / 12) * Math.PI * 2; rg.drawImage(sil, t * Math.cos(an), t * Math.sin(an)); }
  rg.globalCompositeOperation = "destination-out"; rg.drawImage(sil, 0, 0);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 0.16 * a; g.drawImage(sil, 0, 0);
  g.globalAlpha = 0.34 * a; g.drawImage(body, 0, 0);
  g.globalAlpha = 0.95 * a; g.drawImage(rim, 0, 0);
  g.restore();
  void INK;
};
