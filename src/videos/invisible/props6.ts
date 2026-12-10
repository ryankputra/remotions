// The 3D sets for the water what-if: a kitchen, a hallway + bathroom, and a street with the neighbour's house.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, house, prop } from "./build";
import { ctex, planksHD } from "./paint";
import { asphaltHD, pavingHD } from "./paint2";
import { grassHD } from "./paint";
import { KITCHEN, HALL, WC, STREET, HOUSE_N } from "./story";

export const ground = (x0: number, x1: number, z0: number, z1: number, y: number, tu: number, tv = tu) => {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ((x1 - x0) / tu), uv.getY(i) * ((z1 - z0) / tv));
  return g;
};
/** wall panel from (x0,z0) to (x1,z1), y0..y1, front = left side when walking from 0 to 1 */
const wall = (x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, tu: number, tv: number) => {
  const len = Math.hypot(x1 - x0, z1 - z0), g = new THREE.PlaneGeometry(len, y1 - y0);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (len / tu), uv.getY(i) * ((y1 - y0) / tv));
  g.rotateY(-Math.atan2(z1 - z0, x1 - x0)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return g;
};
const PAVE_Y = 0.004;

// ---------------- painted textures ----------------
const tileHD = () => ctex("tileHD", 512, 512, (g) => {
  g.fillStyle = "#f1ece0"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#d9cfbd"; for (let y = 0; y < 512; y += 128) for (let x = (y / 128) % 2 ? 0 : 128; x < 512; x += 256) g.fillRect(x, y, 128, 128);
});
const kitWallHD = () => ctex("kitWallHD", 512, 512, (g) => {
  g.fillStyle = "#f3e2b8"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#e6d2a2"; g.lineWidth = 4; for (let y = 0; y < 512; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
});
const kitWinHD = () => ctex("kitWinHD", 512, 512, (g) => {
  const sky = g.createLinearGradient(0, 0, 0, 512); sky.addColorStop(0, "#5e93d9"); sky.addColorStop(1, "#cfe1f5");
  g.fillStyle = "#f4efe2"; g.fillRect(0, 0, 512, 512); g.fillStyle = sky; g.fillRect(30, 30, 452, 452);
  g.fillStyle = "#6aa04a"; g.beginPath(); g.arc(120, 470, 120, Math.PI, 0); g.arc(380, 480, 140, Math.PI, 0); g.fill();
  g.strokeStyle = "#f4efe2"; g.lineWidth = 20; g.beginPath(); g.moveTo(256, 30); g.lineTo(256, 482); g.stroke();
  g.strokeStyle = "#241726"; g.lineWidth = 8; g.strokeRect(30, 30, 452, 452);
});
const hallWallHD = () => ctex("hallWallHD", 512, 512, (g) => {
  g.fillStyle = "#e8ddc8"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#ddd0b6"; for (let y = 0; y < 512; y += 64) g.fillRect(0, y, 512, 26);
});
const bathTileHD = () => ctex("bathTileHD", 512, 512, (g) => {
  g.fillStyle = "#dceef2"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#b8d8e0"; g.lineWidth = 6;
  for (let y = 0; y <= 512; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  for (let x = 0; x <= 512; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
  g.fillStyle = "#cfe6ec"; for (let y = 0; y < 512; y += 128) for (let x = (y / 128) % 2 ? 64 : 0; x < 512; x += 128) g.fillRect(x, y, 64, 64);
});
const bathFloorHD = () => ctex("bathFloorHD", 512, 512, (g) => {
  g.fillStyle = "#cfd8dc"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#bfc9ce"; for (let y = 0; y < 512; y += 128) for (let x = (y / 128) % 2 ? 0 : 64; x < 512; x += 128) g.fillRect(x, y, 64, 64);
});
const wallpaperHD = () => ctex("wallpaperHD", 1024, 1024, (g, r) => {
  g.fillStyle = "#cfe0d2"; g.fillRect(0, 0, 1024, 1024);
  for (let x = 0; x < 1024; x += 128) { g.fillStyle = "#c2d6c8"; g.fillRect(x, 0, 56, 1024); }
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(170,120,80,0.10)"; g.beginPath(); g.arc(r() * 1024, r() * 1024, 4 + r() * 6, 0, Math.PI * 2); g.fill(); }
});
const skirtHD = () => ctex("skirtHD", 256, 64, (g) => { g.fillStyle = "#f4efe2"; g.fillRect(0, 0, 256, 64); g.fillStyle = "#3a2a22"; g.fillRect(0, 0, 256, 5); });
const bedWinHD = () => ctex("bedWinHD", 1024, 1024, (g) => {
  const sky = g.createLinearGradient(0, 0, 0, 1024); sky.addColorStop(0, "#5e93d9"); sky.addColorStop(1, "#cfe1f5");
  g.fillStyle = "#f4efe2"; g.fillRect(0, 0, 1024, 1024);
  g.fillStyle = sky; g.fillRect(60, 60, 904, 904);
  g.fillStyle = "#c47a5c"; g.beginPath(); g.moveTo(60, 760); g.lineTo(260, 640); g.lineTo(460, 760); g.lineTo(600, 680); g.lineTo(780, 720); g.lineTo(964, 620); g.lineTo(964, 964); g.lineTo(60, 964); g.fill();
  g.fillStyle = "#9b5a48"; g.fillRect(320, 600, 50, 90); g.fillRect(820, 560, 46, 100);
  g.fillStyle = "#fbf8f1"; for (const [x, y, s] of [[260, 220, 1], [700, 320, 0.8]]) { g.beginPath(); g.ellipse(x, y, 110 * s, 46 * s, 0, 0, Math.PI * 2); g.ellipse(x + 70 * s, y - 30 * s, 70 * s, 50 * s, 0, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = "#f4efe2"; g.lineWidth = 34; g.beginPath(); g.moveTo(512, 60); g.lineTo(512, 964); g.moveTo(60, 512); g.lineTo(964, 512); g.stroke();
  g.strokeStyle = "#241726"; g.lineWidth = 10; g.strokeRect(60, 60, 904, 904);
  g.beginPath(); g.moveTo(512, 60); g.lineTo(512, 964); g.moveTo(60, 512); g.lineTo(964, 512); g.lineWidth = 6; g.stroke();
});
const posterHD = () => ctex("posterHD", 512, 768, (g) => {
  g.fillStyle = "#2f5f8a"; g.fillRect(0, 0, 512, 768);
  g.fillStyle = "#f2c84b"; g.beginPath();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? 80 : 190; g.lineTo(256 + rr * Math.cos(a), 330 + rr * Math.sin(a)); }
  g.fill(); g.fillStyle = "#e2453c"; g.fillRect(60, 600, 392, 70);
  g.strokeStyle = "#241726"; g.lineWidth = 14; g.strokeRect(7, 7, 498, 754);
});

// ---------------- street + the neighbour's house ----------------
export const buildStreet = (b: Batch, kit: Kit, rnd: () => number) => {
  const asphalt = lam("asphalt", () => ({ map: asphaltHD() })), paving = lam("paving", () => ({ map: pavingHD() }));
  const kerb = lam("kerb", () => ({ color: "#bdb5a8" })), white = lam("lineW", () => ({ color: "#f1efe8" }));
  const [sx, , sz] = STREET, [hx, , hz] = HOUSE_N;
  b.add(ground(sx - 120, sx + 120, sz - 30, sz + 30, 0, 8), asphalt);
  b.add(ground(sx - 120, sx + 120, sz - 120, sz - 5, PAVE_Y, 3.6), paving);
  b.add(ground(sx - 120, sx + 120, sz + 5, sz + 120, PAVE_Y, 3.6), paving);
  for (const s of [-1, 1]) b.add(boxGeo(V(sx - 120, 0, sz + (s > 0 ? 4.88 : -5.12)), V(sx + 120, 0.13, sz + (s > 0 ? 5.12 : -4.88)), 2), kerb);
  for (let x = sx - 100; x < sx + 100; x += 6) b.add(ground(x, x + 3, sz - 0.07, sz + 0.07, 0.006, 1), white);
  // the neighbour's house across the street (front faces +z, the street side)
  house(b, hx, hz, 0, 7.2, 5.6, 3.1, 3);
  // its front wall gets a hole: a dark cavity box just in front of the facade (cast.ts covers it before the blast)
  const hole = lam("neighbourHole", () => ({ color: "#2a2028" }));
  b.add(boxGeo(V(hx + 1.05, 0.9, hz + 2.79), V(hx + 2.35, 2.1, hz + 2.82)), hole);
  // low fence + hedge along the street side
  const fenceM = lam("fenceM", () => ({ color: "#d9cdb6" }));
  for (let x = sx - 9; x < sx + 9; x += 1.2) b.add(boxGeo(V(x - 0.06, 0, sz - 3.6), V(x + 0.06, 1.0, sz - 3.48)), fenceM);
  b.add(boxGeo(V(sx - 9, 0.9, sz - 3.64), V(sx + 9, 1.0, sz - 3.44)), fenceM);
  // trees behind, a lamp post, a parked car
  prop(b, kit, "tree_oak", sx - 8, 0, sz - 8, 7, 0.4);
  prop(b, kit, "tree_default", sx + 9, 0, sz - 9, 8, 1.1);
  prop(b, kit, "tree_fat", sx - 14, 0, sz + 2, 6, 2.0);
  prop(b, kit, "light-square", sx + 6, 0, sz + 4.2, 4.5, Math.PI / 2);
  prop(b, kit, "sedan", sx - 6, 0, sz + 2.6, 1.3, Math.PI / 2);
  void rnd;
};

// ---------------- kitchen ----------------
export const buildKitchen = (b: Batch, walls: Batch, kit: Kit) => {
  const [ox] = KITCHEN, X0 = ox - 5, X1 = ox + 5, Z0 = -3, Z1 = 3.2, H = 3.0;
  b.add(ground(X0, X1, Z0, Z1, 0, 1.6), lam("kitTile", () => ({ map: tileHD() })));
  b.add(ground(ox - 160, ox + 160, -160, 160, -0.03, 6), lam("yardGrass", () => ({ map: grassHD() })));
  const wp = lam("kitWall", () => ({ map: kitWallHD() }));
  walls.add(wall(X0, Z0, X1, Z0, 0, H, 2.4, 2.4), wp);
  walls.add(wall(X0, Z1, X0, Z0, 0, H, 2.4, 2.4), wp);
  walls.add(wall(X1, Z0, X1, Z1, 0, H, 2.4, 2.4), wp);
  const out = lam("kitOut", () => ({ color: "#d8c79c" }));
  walls.add(boxGeo(V(X0 - 0.2, 0, Z0 - 0.2), V(X1 + 0.2, H, Z0 - 0.005)), out);
  walls.add(boxGeo(V(X0 - 0.2, 0, Z0), V(X0 - 0.005, H, Z1)), out);
  walls.add(boxGeo(V(X1 + 0.005, 0, Z0), V(X1 + 0.2, H, Z1)), out);
  walls.add(wall(ox - 2.6, Z0 + 0.02, ox - 0.6, Z0 + 0.02, 1.2, 2.5, 2.0, 1.3), lam("kitWin", () => ({ map: kitWinHD() })));
  // counter run along the back wall + upper cupboards
  const cab = lam("kitCab", () => ({ color: "#4f8a7a" })), top = lam("kitTop", () => ({ color: "#f4f1ea" }));
  b.add(boxGeo(V(ox - 4.8, 0, Z0), V(ox + 2.6, 0.86, Z0 + 0.62)), cab);
  b.add(boxGeo(V(ox - 4.85, 0.86, Z0), V(ox + 2.65, 0.92, Z0 + 0.66)), top);
  for (let x = ox - 4.6; x < ox + 2.5; x += 0.6) b.add(boxGeo(V(x + 0.02, 0.1, Z0 + 0.62), V(x + 0.56, 0.8, Z0 + 0.64)), lam("kitDoor", () => ({ color: "#5c9a89" })));
  b.add(boxGeo(V(ox + 0.2, 1.9, Z0), V(ox + 2.6, 2.6, Z0 + 0.36)), cab);
  b.add(boxGeo(V(ox - 0.3, 0.92, Z0 + 0.1), V(ox + 0.1, 1.2, Z0 + 0.45)), lam("kettle", () => ({ color: "#e2453c" })));
  // the fridge (a real Kenney model)
  const fx = ox + 3.6, fz = Z0 + 0.3;
  prop(b, kit, "kitchenFridge", fx, 0, fz, 1.9, -Math.PI / 2);
  // sink + tap in the counter
  b.add(new THREE.CylinderGeometry(0.28, 0.24, 0.1, 16).translate(ox - 3.4, 0.9, Z0 + 0.3), lam("sink", () => ({ color: "#c9ccd2" })));
  b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 8).translate(ox - 3.4, 1.06, Z0 + 0.14), lam("tap", () => ({ color: "#9aa0ae" })));
  // table + chairs
  const wood = lam("kitWood", () => ({ color: "#a8784a" }));
  b.add(boxGeo(V(ox - 1.4, 0.72, 0.2), V(ox + 0.2, 0.78, 1.2)), wood);
  for (const [lx2, lz2] of [[-1.3, 0.3], [0.1, 0.3], [-1.3, 1.1], [0.1, 1.1]]) b.add(boxGeo(V(ox + lx2 - 0.04, 0, lz2 - 0.04), V(ox + lx2 + 0.04, 0.72, lz2 + 0.04)), wood);
  b.add(new THREE.CylinderGeometry(0.12, 0.1, 0.16, 16).translate(ox - 0.6, 0.86, 0.7), lam("fruitBowl", () => ({ color: "#f2c84b" })));
  // a window plant + wall clock
  b.add(new THREE.CylinderGeometry(0.12, 0.16, 0.2, 10).translate(ox - 1.6, 0.98, Z0 + 0.3), lam("pot", () => ({ color: "#c47a5c" })));
  b.add(new THREE.SphereGeometry(0.2, 10, 8).translate(ox - 1.6, 1.2, Z0 + 0.3), lam("plantG", () => ({ color: "#4f8a4a" })));
};

// ---------------- hallway + bathroom ----------------
export const buildHall = (b: Batch, walls: Batch, kit: Kit) => {
  const [hx, , hz] = HALL, [wx, , wz] = WC;
  // hallway: a corridor from x = hx - 4 to hx + 3, z -1.6 .. 1.6
  const X0 = hx - 4, X1 = hx + 3, Z0 = -1.6, Z1 = 1.6, H = 2.8;
  b.add(ground(X0, X1, Z0, Z1, 0, 2.4), lam("floorPlanks", () => ({ map: planksHD() })));
  b.add(ground(hx - 160, hx + 160, -160, 160, -0.03, 6), lam("yardGrass", () => ({ map: grassHD() })));
  const wp = lam("hallWall", () => ({ map: hallWallHD() })), sk = lam("skirt", () => ({ map: skirtHD() }));
  walls.add(wall(X0, Z0, X1, Z0, 0, H, 2.4, 2.4), wp);                 // back wall faces +z
  walls.add(wall(X0, Z1, X0, Z0, 0, H, 2.4, 2.4), wp);                 // end wall
  walls.add(wall(X1, Z0, X1, Z1, 0, H, 2.4, 2.4), wp);                 // west wall
  walls.add(wall(X0, Z0 + 0.01, X1, Z0 + 0.01, 0, 0.14, 2, 0.14), sk);
  walls.add(boxGeo(V(X0 - 0.2, 0, Z0 - 0.2), V(X1 + 0.2, H, Z0 - 0.005)), lam("hallOut", () => ({ color: "#cbbfa6" })));
  walls.add(boxGeo(V(X1 + 0.005, 0, Z0), V(X1 + 0.2, H, Z1)), lam("hallOut", () => ({ color: "#cbbfa6" })));
  // the bathroom door at the end of the hallway (open: a doorway)
  const doorM = lam("bathDoor", () => ({ color: "#8a5a34" }));
  b.add(boxGeo(V(X0 - 0.02, 0, 0.55), V(X0 + 0.02, 2.05, 1.55)), doorM);
  // picture frames + a coat rack in the hallway
  for (let i = 0; i < 3; i++) b.add(boxGeo(V(X0 + 1.2 + i * 1.1, 1.5, Z0 + 0.02), V(X0 + 1.9 + i * 1.1, 2.1, Z0 + 0.06)), lam("frame" + i % 3, () => ({ color: ["#f2c84b", "#7cc4e8", "#e2453c"][i % 3] })));
  b.add(boxGeo(V(X0 + 0.15, 0, Z0 + 0.08), V(X0 + 0.2, 1.6, Z0 + 0.12)), lam("coatPeg", () => ({ color: "#8a5a34" })));

  // bathroom at WC: x from wx - 2.6 to wx + 2.6, z -2 .. 2.6
  const BX0 = wx - 2.6, BX1 = wx + 2.6, BZ0 = -2.2, BZ1 = 2.4, BH = 2.6;
  b.add(ground(BX0, BX1, BZ0, BZ1, 0, 1.2), lam("bathFloor", () => ({ map: bathFloorHD() })));
  const bt = lam("bathTile", () => ({ map: bathTileHD() }));
  walls.add(wall(BX0, BZ0, BX1, BZ0, 0, BH, 1.5, 1.5), bt);
  walls.add(wall(BX0, BZ1, BX0, BZ0, 0, BH, 1.5, 1.5), bt);
  walls.add(wall(BX1, BZ0, BX1, BZ1, 0, BH, 1.5, 1.5), bt);
  walls.add(boxGeo(V(BX0 - 0.2, 0, BZ0 - 0.2), V(BX1 + 0.2, BH, BZ0 - 0.005)), lam("bathOut", () => ({ color: "#a8c4cc" })));
  walls.add(boxGeo(V(BX1 + 0.005, 0, BZ0), V(BX1 + 0.2, BH, BZ1)), lam("bathOut", () => ({ color: "#a8c4cc" })));
  // the toilet (the hero runs here) + sink + mirror + shower
  prop(b, kit, "toilet", wx - 0.9, 0, BZ0 + 0.45, 0.6, 0);
  prop(b, kit, "bathroomSink", wx + 1.3, 0, BZ0 + 0.35, 0.9, 0);
  b.add(boxGeo(V(BX1 - 0.06, 1.1, BZ0 + 0.3), V(BX1 - 0.02, 2.1, BZ0 + 1.2)), lam("bathMirror", () => ({ color: "#bfe4ef" })));
  prop(b, kit, "shower", wx + 1.2, 0, BZ1 - 0.7, 2.0, Math.PI);
};

// ---------------- the hook stage (empty for this video) ----------------
export const buildStage = (b: Batch, kit: Kit, rnd: () => number) => { void b; void kit; void rnd; };
