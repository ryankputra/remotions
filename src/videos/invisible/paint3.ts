// More painted textures in the same storybook hand as paint.ts (flat colour, painted seams, soft jitter). No lettering.
import { ctex, jit } from "./paint";

/** grey-green linoleum tiles, 4 x 4 per tile (0.6 m squares -> 2.4 m tile) */
export const linoHD = () => ctex("linoHD", 1024, 1024, (g, r) => {
  g.fillStyle = "#4f5a52"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    g.fillStyle = jit(r, (i + j) % 2 ? "#9aa59a" : "#b9bfae", 0.04, 4, 0.08); g.fillRect(i * 256 + 3, j * 256 + 3, 250, 250);
    g.fillStyle = "rgba(255,255,255,0.06)"; g.fillRect(i * 256 + 10, j * 256 + 10, 236, 12);
  }
  for (let k = 0; k < 40; k++) { g.fillStyle = "rgba(40,50,40,0.06)"; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 20 + r() * 50, 8 + r() * 20, r() * 3, 0, 7); g.fill(); }
});

/** institutional wall: deep green dado below 1.2 m, pale mint above, a dark rail; one tile = 4 m wide x 5 m tall */
export const labWallHD = (key: string, upper = "#d8e3cf", lower = "#6f8f78") => ctex("labWallHD" + key, 1024, 1280, (g, r) => {
  g.fillStyle = upper; g.fillRect(0, 0, 1024, 1280);
  for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "60,70,60"},0.04)`; g.fillRect(r() * 1024, r() * 950, 120 + r() * 200, 40 + r() * 90); }
  const rail = 1280 - (1.2 / 5) * 1280;
  g.fillStyle = lower; g.fillRect(0, rail, 1024, 1280 - rail);
  g.fillStyle = "#3d4a40"; g.fillRect(0, rail - 14, 1024, 18);
  g.fillStyle = "#2f3a33"; g.fillRect(0, 1250, 1024, 30); // skirting
});

/** steel-framed window (4 x 3 panes) showing a soft sky and the tops of trees; 1024 x 768 = 3.2 m x 2.4 m */
export const windowHD = () => ctex("windowHD", 1024, 768, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 768); gr.addColorStop(0, "#6fa6e0"); gr.addColorStop(0.7, "#b8d6f0"); gr.addColorStop(1, "#d9e8f2");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 768);
  g.fillStyle = "#ffffff"; for (const [x, y, rr] of [[220, 200, 70], [300, 180, 90], [380, 210, 60], [760, 150, 60], [820, 140, 80]]) { g.beginPath(); g.ellipse(x, y, rr, rr * 0.6, 0, 0, 7); g.fill(); }
  g.fillStyle = "#5f9a4a"; for (let x = -40; x < 1100; x += 110) { g.beginPath(); g.ellipse(x, 700, 90, 70, 0, 0, 7); g.fill(); }
  g.fillStyle = "rgba(255,255,255,0.18)"; g.beginPath(); g.moveTo(100, 0); g.lineTo(260, 0); g.lineTo(60, 768); g.lineTo(-100, 768); g.closePath(); g.fill();
  g.fillStyle = "#2f3a33"; for (let i = 0; i <= 4; i++) g.fillRect(i * 256 - 10, 0, 20, 768); for (let j = 0; j <= 3; j++) g.fillRect(0, j * 256 - 10, 1024, 20);
  g.strokeStyle = "#2f3a33"; g.lineWidth = 40; g.strokeRect(0, 0, 1024, 768);
});

/** the radar cabinet's front: grey-green steel, rivets, a panel of round gauges + switches + a green scope */
export const panelHD = () => ctex("panelHD", 1024, 1024, (g, r) => {
  g.fillStyle = "#7d8c84"; g.fillRect(0, 0, 1024, 1024);
  g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(0, 0, 1024, 30);
  g.strokeStyle = "#3d4a44"; g.lineWidth = 10; g.strokeRect(30, 30, 964, 964); g.strokeRect(60, 60, 904, 420);
  for (let i = 0; i < 40; i++) { g.fillStyle = "#56625c"; g.beginPath(); g.arc(30 + (i % 20) * 50.7, i < 20 ? 30 : 994, 7, 0, 7); g.fill(); }
  for (const [x, y, rr] of [[200, 230, 110], [470, 230, 110], [760, 210, 90]]) {
    g.fillStyle = "#2a302d"; g.beginPath(); g.arc(x, y, rr + 14, 0, 7); g.fill();
    g.fillStyle = "#f2ead2"; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill();
    g.strokeStyle = "#2a302d"; g.lineWidth = 5;
    for (let k = 0; k <= 8; k++) { const a = Math.PI * (0.8 + 1.4 * (k / 8)); g.beginPath(); g.moveTo(x + Math.cos(a) * rr * 0.75, y + Math.sin(a) * rr * 0.75); g.lineTo(x + Math.cos(a) * rr * 0.92, y + Math.sin(a) * rr * 0.92); g.stroke(); }
    const a = Math.PI * (1.2 + r() * 0.9); g.strokeStyle = "#c0353a"; g.lineWidth = 9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * rr * 0.8, y + Math.sin(a) * rr * 0.8); g.stroke();
  }
  g.fillStyle = "#1d2a22"; g.fillRect(140, 560, 330, 250); g.strokeStyle = "#2a302d"; g.lineWidth = 18; g.strokeRect(140, 560, 330, 250);
  g.strokeStyle = "#7dff9a"; g.lineWidth = 6; g.beginPath(); for (let x = 150; x < 460; x += 4) g.lineTo(x, 685 + 60 * Math.sin(x * 0.06) * Math.exp(-(((x - 300) / 140) ** 2))); g.stroke();
  for (let i = 0; i < 5; i++) {
    const x = 560 + i * 85;
    g.fillStyle = "#2a302d"; g.fillRect(x - 22, 600, 44, 120); g.fillStyle = "#e8e2d0"; g.fillRect(x - 12, i % 2 ? 610 : 660, 24, 50);
    g.fillStyle = ["#e0322e", "#f2c84b", "#7dff9a", "#e0322e", "#f2c84b"][i]; g.beginPath(); g.arc(x, 780, 16, 0, 7); g.fill();
  }
  g.fillStyle = "#3d4a44"; for (let y = 860; y < 960; y += 22) g.fillRect(560, y, 380, 10); // vent
});

/** showroom floor: big cream / cherry checker (1 m squares, 2 x 2 per tile) */
export const checkerHD = () => ctex("checkerHD", 512, 512, (g, r) => {
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = jit(r, (i + j) % 2 ? "#a9473f" : "#efe3c8", 0.03, 3, 0.06); g.fillRect(i * 256, j * 256, 256, 256); }
  g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(0, 0, 512, 6);
});

/** showroom wall: warm cream with a chair rail and framed, text-free posters (a kitchen, a happy family, an oven) */
export const showWallHD = () => ctex("showWallHD", 2048, 1280, (g, r) => {
  g.fillStyle = "#f0e2c2"; g.fillRect(0, 0, 2048, 1280);
  g.fillStyle = "#c98a5a"; g.fillRect(0, 900, 2048, 380); g.fillStyle = "#8a5a3a"; g.fillRect(0, 886, 2048, 20);
  const posters = [[180, "#f2c84b", "#3f6fb5"], [800, "#e2539a", "#2f8ab8"], [1420, "#5aa0e0", "#c0353a"]] as const;
  for (const [x, a, b] of posters) {
    g.fillStyle = "#2a2830"; g.fillRect(x - 14, 206, 448, 568);
    g.fillStyle = a; g.fillRect(x, 220, 420, 540);
    g.fillStyle = b; g.beginPath(); g.ellipse(x + 210, 420, 130, 130, 0, 0, 7); g.fill();
    g.fillStyle = "#fbf6ea"; g.fillRect(x + 120, 520, 180, 170); g.fillStyle = "#2a2830"; g.fillRect(x + 140, 545, 100, 70);
    g.fillStyle = "rgba(255,255,255,0.25)"; for (let k = 0; k < 6; k++) g.fillRect(x + 40, 650 + k * 14, 340 * (0.4 + 0.6 * r()), 6);
  }
});

/** the 1947 Radarange front: cream enamel cabinet, a small door with a dark window, chrome handle, dials on top */
export const radarangeHD = () => ctex("radarangeHD", 512, 1024, (g) => {
  g.fillStyle = "#efe6cf"; g.fillRect(0, 0, 512, 1024);
  g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(30, 0, 40, 1024);
  g.fillStyle = "#c9b996"; g.fillRect(0, 300, 512, 10); g.fillRect(0, 700, 512, 10);
  g.fillStyle = "#d9cdb0"; g.fillRect(60, 340, 392, 330); g.strokeStyle = "#2a2830"; g.lineWidth = 10; g.strokeRect(60, 340, 392, 330);
  g.fillStyle = "#33465e"; g.fillRect(110, 390, 292, 200); g.fillStyle = "rgba(255,240,180,0.35)"; g.fillRect(130, 520, 252, 60);
  g.fillStyle = "#c9ced6"; g.fillRect(200, 615, 112, 26);
  for (const x of [140, 256, 372]) { g.fillStyle = "#2a2830"; g.beginPath(); g.arc(x, 170, 46, 0, 7); g.fill(); g.fillStyle = "#c9ced6"; g.beginPath(); g.arc(x, 170, 34, 0, 7); g.fill(); }
  g.fillStyle = "#e0322e"; g.beginPath(); g.arc(256, 70, 16, 0, 7); g.fill();
  g.fillStyle = "#b9ac8c"; for (let y = 760; y < 980; y += 30) g.fillRect(80, y, 352, 12);
});
