// Painted textures (same hand as paint.ts: flat storybook colour, soft seams painted in as dark tints,
// a little hand jitter; no photographic noise). All Canvas2D, cached by key through ctex().
import { ctex, jit } from "./paint";

/** asphalt: warm dark grey with soft patches and a few tar seams */
export const asphaltHD = () => ctex("asphaltHD", 1024, 1024, (g, r) => {
  g.fillStyle = "#5b5a63"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 70; i++) {
    const x = r() * 1024, y = r() * 1024, rad = 30 + r() * 120;
    g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.035)" : "rgba(20,15,30,0.05)";
    g.beginPath(); g.ellipse(x, y, rad, rad * (0.5 + r() * 0.5), r() * 3, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.07)"; g.fillRect(r() * 1024, r() * 1024, 3, 3); }
  g.strokeStyle = "rgba(25,20,35,0.35)"; g.lineWidth = 4; g.lineCap = "round";
  for (let i = 0; i < 5; i++) { g.beginPath(); let x = r() * 1024, y = r() * 1024; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 120; y += 30 + r() * 60; g.lineTo(x, y); } g.stroke(); }
});

/** London paving slabs (0.9 m squares, 4 x 4 per tile = 3.6 m) */
export const pavingHD = () => ctex("pavingHD", 1024, 1024, (g, r) => {
  g.fillStyle = "#8f8a84"; g.fillRect(0, 0, 1024, 1024); // mortar
  const n = 4, s = 1024 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    g.fillStyle = jit(r, "#b8afa2", 0.05, 4, 0.1);
    g.fillRect(i * s + 4, j * s + 4, s - 8, s - 8);
    g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(i * s + 6, j * s + 6, s - 12, 10);
    g.fillStyle = "rgba(60,50,70,0.10)"; g.fillRect(i * s + 6, j * s + s - 16, s - 12, 10);
    for (let k = 0; k < 6; k++) { g.fillStyle = "rgba(60,50,60,0.06)"; g.beginPath(); g.ellipse(i * s + r() * s, j * s + r() * s, 8 + r() * 20, 6 + r() * 12, 0, 0, 7); g.fill(); }
  }
});

/** curtain wall: 4 bays x 4 floors per tile (bay 3 m, floor 3.75 m). Sky-blue glass with soft diagonal reflection
 *  streaks, light mullions, darker spandrel bands at each floor slab. `tint` shifts the glass (Vegas: bronze). */
export const glassHD = (key: string, glass = ["#7fb3e3", "#5d97d6", "#a9d2f0"], frame = "#e6edf2", band = "#46627f") => ctex("glassHD" + key, 1024, 1024, (g, r) => {
  const bw = 256, fh = 256;
  const gr = g.createLinearGradient(0, 0, 1024, 1024);
  gr.addColorStop(0, glass[2]); gr.addColorStop(0.45, glass[0]); gr.addColorStop(1, glass[1]);
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  // reflection streaks (diagonal, soft)
  for (let i = 0; i < 6; i++) {
    const x = r() * 1400 - 200, w = 40 + r() * 110;
    g.fillStyle = `rgba(255,255,255,${0.1 + r() * 0.14})`;
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w - 500, 1024); g.lineTo(x - 500, 1024); g.closePath(); g.fill();
  }
  // per-pane tone variation
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "20,40,90"},${0.03 + r() * 0.06})`; g.fillRect(i * bw, j * fh, bw, fh); }
  // spandrel band + slab line per floor, mullions per bay
  for (let j = 0; j < 4; j++) { g.fillStyle = band; g.fillRect(0, j * fh + fh - 46, 1024, 34); g.fillStyle = "rgba(20,25,40,0.35)"; g.fillRect(0, j * fh + fh - 12, 1024, 12); }
  g.fillStyle = frame; for (let i = 0; i <= 4; i++) g.fillRect(i * bw - 7, 0, 14, 1024);
  for (let j = 0; j < 4; j++) g.fillRect(0, j * fh + fh - 50, 1024, 6);
});

/** stone office facade: 3 bays x 3 floors per tile (bay 3 m, floor 3.6 m), deep dark windows with a lit frame */
export const officeHD = (key: string, wall: string, win = "#36485f") => ctex("officeHD" + key, 1024, 1024, (g, r) => {
  g.fillStyle = wall; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "60,40,40"},0.04)`; g.fillRect(r() * 1024, r() * 1024, 80 + r() * 160, 30 + r() * 60); }
  const bw = 1024 / 3, fh = 1024 / 3;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const x = i * bw + bw * 0.18, y = j * fh + fh * 0.16, w = bw * 0.64, h = fh * 0.6;
    g.fillStyle = "rgba(40,30,40,0.35)"; g.fillRect(x - 6, y - 6, w + 12, h + 12);
    const wg = g.createLinearGradient(x, y, x + w, y + h); wg.addColorStop(0, "#8fb2d6"); wg.addColorStop(0.35, win); wg.addColorStop(1, win);
    g.fillStyle = wg; g.fillRect(x, y, w, h);
    g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(x, y, w, 8);
    g.fillStyle = "rgba(230,225,215,0.9)"; g.fillRect(x + w / 2 - 4, y, 8, h); g.fillRect(x, y + h * 0.42, w, 7);
    g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(x - 10, y + h + 6, w + 20, 10); // sill
  }
  for (let j = 1; j < 3; j++) { g.fillStyle = "rgba(50,40,50,0.12)"; g.fillRect(0, j * fh - 6, 1024, 6); }
});

/** shop window band for the ground floor of the terraced shops: a glazed front with a lit interior glow */
export const shopfrontHD = (key: string, col: string) => ctex("shopHD" + key, 1024, 512, (g) => {
  g.fillStyle = col; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = "rgba(30,20,30,0.35)"; g.fillRect(0, 0, 1024, 70); // fascia shadow
  g.fillStyle = "#f3e3b8"; g.fillRect(40, 18, 944, 40); // fascia board (no lettering)
  const wg = g.createLinearGradient(0, 110, 0, 470); wg.addColorStop(0, "#a8c8e4"); wg.addColorStop(0.5, "#5e7f9e"); wg.addColorStop(1, "#3c5470");
  g.fillStyle = wg; g.fillRect(60, 110, 560, 330); g.fillRect(760, 110, 200, 330);
  g.fillStyle = "rgba(255,240,200,0.25)"; g.fillRect(80, 260, 520, 160); // warm interior
  g.fillStyle = "rgba(255,255,255,0.25)"; for (const x of [90, 300]) { g.beginPath(); g.moveTo(x, 110); g.lineTo(x + 60, 110); g.lineTo(x - 40, 440); g.lineTo(x - 100, 440); g.closePath(); g.fill(); }
  g.fillStyle = "#3a2f3a"; g.fillRect(650, 110, 90, 400); // door
  g.fillStyle = "#c9a24e"; g.fillRect(722, 300, 10, 30);
  g.strokeStyle = "rgba(30,20,30,0.8)"; g.lineWidth = 10; g.strokeRect(60, 110, 560, 330); g.strokeRect(760, 110, 200, 330); g.strokeRect(650, 110, 90, 400);
});

/** pool water (top-down): turquoise with soft caustic ribbons; animated by scrolling the texture offset */
export const poolHD = () => ctex("poolHD", 1024, 1024, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 1024, 1024); gr.addColorStop(0, "#4fd0e0"); gr.addColorStop(1, "#2aa6cf");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  g.strokeStyle = "rgba(235,255,255,0.45)"; g.lineCap = "round";
  for (let i = 0; i < 70; i++) {
    const x = r() * 1024, y = r() * 1024, w = 40 + r() * 90;
    g.lineWidth = 3 + r() * 5; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + w * 0.3, y - 14, x + w * 0.7, y + 14, x + w, y); g.stroke();
  }
});

/** pool deck: cream travertine tiles (1 m squares, 4 x 4 per tile) */
export const deckHD = () => ctex("deckHD", 1024, 1024, (g, r) => {
  g.fillStyle = "#c9b48e"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = jit(r, "#efe0c0", 0.04, 4, 0.1); g.fillRect(i * 256 + 3, j * 256 + 3, 250, 250); }
});

/** desert sand / dry ground for the Vegas horizon */
export const sandHD = () => ctex("sandHD", 512, 512, (g, r) => {
  g.fillStyle = "#e0b47c"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 300; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,240,210,0.15)" : "rgba(150,90,50,0.12)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 4 + r() * 18, 2 + r() * 6, 0, 0, 7); g.fill(); }
});

/** double-decker bus side: red with two window bands */
export const busHD = () => ctex("busHD", 1024, 512, (g) => {
  g.fillStyle = "#d2302c"; g.fillRect(0, 0, 1024, 512);
  for (const [y, h] of [[70, 120], [300, 110]]) {
    g.fillStyle = "#2c3a52"; g.fillRect(30, y, 964, h);
    g.fillStyle = "rgba(170,210,240,0.5)"; for (let x = 30; x < 990; x += 120) g.fillRect(x + 8, y + 8, 104, 18);
    g.fillStyle = "#d2302c"; for (let x = 150; x < 990; x += 120) g.fillRect(x - 6, y, 12, h);
  }
  g.fillStyle = "#f2e6c8"; g.fillRect(0, 225, 1024, 22);
  g.fillStyle = "rgba(60,10,10,0.3)"; g.fillRect(0, 480, 1024, 32);
});

/** the Gherkin's diagonal diamond glazing */
export const gherkinHD = () => ctex("gherkinHD", 512, 1024, (g) => {
  g.fillStyle = "#4f7f8e"; g.fillRect(0, 0, 512, 1024);
  g.strokeStyle = "rgba(220,235,240,0.6)"; g.lineWidth = 5;
  for (let k = -16; k < 32; k++) { g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64 + 512, 1024); g.stroke(); g.beginPath(); g.moveTo(k * 64, 1024); g.lineTo(k * 64 + 512, 0); g.stroke(); }
  for (let k = 0; k < 6; k++) { g.fillStyle = "rgba(30,45,60,0.35)"; g.save(); g.translate(256, 0); g.rotate(0.46); g.fillRect(-900 + k * 300, -200, 90, 2000); g.restore(); }
});

/** crane lattice: yellow with dark diagonal bracing */
export const latticeHD = () => ctex("latticeHD", 256, 512, (g) => {
  g.fillStyle = "#e8b730"; g.fillRect(0, 0, 256, 512);
  g.fillStyle = "rgba(60,40,10,0.85)";
  g.fillRect(30, 0, 196, 512);
  g.fillStyle = "#e8b730"; g.fillRect(0, 0, 30, 512); g.fillRect(226, 0, 30, 512);
  g.strokeStyle = "#e8b730"; g.lineWidth = 18;
  for (let y = -128; y < 640; y += 128) { g.beginPath(); g.moveTo(30, y); g.lineTo(226, y + 128); g.stroke(); g.beginPath(); g.moveTo(30, y + 128); g.lineTo(226, y + 128); g.stroke(); }
});
