// Timeline for "Kalau 8 Miliar Orang Kentut Barengan?". Voice: the user's own recording, public/voice.mp3
// (38.92 s, one continuous take, played once). No word list: the beats sit on the narrator's pauses
// (ffmpeg silencedetect), 30 fps, and the picture stops 0.5 s after the last word.
export const FPS = 30;
export const VOICE_S = 38.92;
export const TAIL_S = 0.5;
export const TOTAL = Math.round((VOICE_S + TAIL_S) * FPS); // 1183 frames = 39.43 s
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const F = (sec: number) => Math.round(sec * FPS);

/** the narrator's phrase starts (s), from silencedetect -27dB:d=0.12 on the mp3 */
export const W = {
  satu: 1.48,        // "satu orang..."
  flash: 4.15,       // end of the hook
  miliar: 7.14,      // "...8 miliar orang"
  hitung: 11.08,     // the multiplication
  juta: 13.65,       // "8 juta meter kubik"
  kolam: 16.39,      // "3.200 kolam renang"
  campur: 19.56,     // composition of the gas
  sepertiga: 21.70,  // only a third carry methane makers
  hz: 26.33,         // the sound, 30-130 Hz
  turn: 32.22,       // the serious turn
  aman: 36.04,       // the twist back to the viewer
};

export const R = 60;                        // the mini planet's radius (metres); its top touches y = 0
export const GLOBE: V3 = [0, -R, 0];        // the planet's centre: every place is a point on its surface

export type Light = "day" | "golden" | "grey";
export type ShotDef = {
  id: number; a: number; b: number; light: Light;
  sunAz?: number; sunEl?: number; showSun?: boolean;
  /** how far the green gas shell has grown (0 = none, 1 = full) */
  gas: number;
  /** near crowd scale (1 = the usual cast, 0 = none) */
  crowd?: number;
  fogNear?: number; fogFar?: number;
};
export const SHOTS: ShotDef[] = [
  { id: 1, a: F(0), b: F(4.15), light: "day", sunAz: 120, sunEl: 34, gas: 0 },                                  // hook: the whole crowd holds it in
  { id: 2, a: F(4.15), b: F(7.14), light: "day", sunAz: 115, sunEl: 36, gas: 0 },                               // one person
  { id: 3, a: F(7.14), b: F(11.08), light: "day", sunAz: 110, sunEl: 42, gas: 0 },                              // 8 billion of them
  { id: 4, a: F(11.08), b: F(13.65), light: "day", sunAz: 100, sunEl: 46, gas: 0.15, fogNear: 120, fogFar: 1200 }, // the planet from outside
  { id: 5, a: F(13.65), b: F(16.39), light: "day", sunAz: 95, sunEl: 40, gas: 0.4, fogNear: 120, fogFar: 1200 },   // the volume
  { id: 6, a: F(16.39), b: F(19.58), light: "day", sunAz: 90, sunEl: 38, gas: 0.55, fogNear: 120, fogFar: 1200 },  // 3,200 pools
  { id: 7, a: F(19.58), b: F(21.70), light: "day", sunAz: 125, sunEl: 40, gas: 0.55 },                             // what the gas is made of
  { id: 8, a: F(21.70), b: F(26.33), light: "day", sunAz: 130, sunEl: 44, gas: 0.6 },                              // only a third of them
  { id: 9, a: F(26.33), b: F(32.22), light: "golden", sunAz: 150, sunEl: 12, gas: 0.7 },                           // the sound
  { id: 10, a: F(32.22), b: F(36.04), light: "golden", sunAz: 210, sunEl: 8, gas: 0.9, fogNear: 200, fogFar: 1600 },  // the turn: it goes up
  { id: 11, a: F(36.04), b: TOTAL, light: "day", sunAz: 120, sunEl: 34, gas: 0.98 },                               // the twist back to the viewer
];
/** crossfades on the shots that stay in the same place (hard cuts on the big jumps) */
export const XFADE: Record<number, number> = { 2: 6, 8: 8, 11: 10 };
export const FLASH_AT = F(4.15);

export const shotAt = (f: number) => SHOTS.find((x) => f >= x.a && f < x.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const x of SHOTS) {
    const n = XFADE[x.id];
    if (n && f >= x.a - n / 2 && f < x.a + n / 2) return [{ id: x.id - 1, alpha: 1 }, { id: x.id, alpha: (f - (x.a - n / 2) + 1) / (n + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- camera: every hold creeps in, every move glides ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type CamKey = { pos: V3; look: V3; fov?: number; roll?: number; creep?: number };
const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** camera A -> B across the shot, plus a slow creep toward the subject (a hold never sits still) */
const CAM: Record<number, [CamKey, CamKey]> = {
  1: [{ pos: [2.4, 2.6, 7.8], look: [0, 1.3, -1.2], fov: 44, roll: -0.012 }, { pos: [1.9, 2.2, 6.0], look: [0, 1.25, -1.4], fov: 42, roll: -0.008, creep: 0.1 }],
  2: [{ pos: [1.3, 1.95, 4.2], look: [0, 1.45, 0], fov: 42 }, { pos: [0.9, 1.8, 3.2], look: [0, 1.5, 0], fov: 40, creep: 0.06 }],
  3: [{ pos: [2.2, 2.2, 5.2], look: [0, 1.2, -3], fov: 44 }, { pos: [5.5, 11.0, 20.0], look: [0, -1.0, -10], fov: 44 }],
  4: [{ pos: [10, 46, 300], look: [0, -50, 0], fov: 40 }, { pos: [4, 40, 282], look: [0, -50, 0], fov: 40, creep: 0.05 }],
  5: [{ pos: [86, 58, 300], look: [0, -50, 0], fov: 38 }, { pos: [56, 52, 318], look: [0, -50, 0], fov: 38, creep: 0.05 }],
  6: [{ pos: [14, 40, 336], look: [0, -52, 0], fov: 40 }, { pos: [6, 36, 318], look: [0, -52, 0], fov: 40, creep: 0.05 }],
  7: [{ pos: [3.0, 3.4, 9.5], look: [0, 0.9, -5], fov: 42 }, { pos: [2.0, 3.0, 8.2], look: [0, 0.8, -5.5], fov: 42, creep: 0.05 }],
  8: [{ pos: [1.5, 2.1, 5.0], look: [0, 1.35, -1.5], fov: 42 }, { pos: [1.0, 1.9, 3.9], look: [0, 1.4, -1.8], fov: 41, creep: 0.07 }],
  9: [{ pos: [-8.5, 2.4, 12.5], look: [2.0, 1.2, 0], fov: 44, roll: 0.012 }, { pos: [-6.0, 2.2, 10.0], look: [2.4, 1.2, 0], fov: 42, creep: 0.05 }],
  10: [{ pos: [40, 70, 350], look: [0, -26, 0], fov: 42 }, { pos: [12, 120, 320], look: [0, -34, 0], fov: 41, creep: 0.05 }],
  11: [{ pos: [2.0, 2.4, 5.6], look: [0, 1.45, -1.0], fov: 43 }, { pos: [1.5, 2.0, 4.4], look: [0, 1.4, -1.2], fov: 41, creep: 0.07 }],
};
export const camAt = (id: number, f: number): Cam => {
  const s = SHOTS[id - 1], [A, B] = CAM[id];
  const u = s.b > s.a ? clamp01((f - s.a) / (s.b - s.a)) : 1;
  const k = glide(u);
  const c: Cam = { pos: mix3(A.pos, B.pos, k), look: mix3(A.look, B.look, k), fov: (A.fov ?? 40) + ((B.fov ?? 40) - (A.fov ?? 40)) * k, roll: (A.roll ?? 0) + ((B.roll ?? 0) - (A.roll ?? 0)) * k };
  if (B.creep) { // the last bit of the hold keeps pushing in
    const p = Math.exp(-B.creep * Math.max(0, f - (s.a + (s.b - s.a) * 0.55)));
    c.pos = [c.look[0] + (c.pos[0] - c.look[0]) * p, c.look[1] + (c.pos[1] - c.look[1]) * p, c.look[2] + (c.pos[2] - c.look[2]) * p];
  }
  return c;
};

// ---------------- depth of field (thin lens): cInf = circle of confusion at infinity, in px at 1080 wide ----------------
export type Dof = { f: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: F(0), cInf: 9, focus: () => [0, 1.2, 0] },
  { f: F(4.15), cInf: 12, focus: () => [0, 1.4, 0] },
  { f: F(7.14), cInf: 6, focus: () => [0, 0.6, -2] },
  { f: F(11.08), cInf: 3, focus: () => [0, -8, 0] },
  { f: F(13.65), cInf: 3, focus: () => [0, -8, 0] },
  { f: F(16.39), cInf: 3, focus: () => [0, 1.2, 0] },
  { f: F(19.58), cInf: 7, focus: () => [0, 1.2, 0] },
  { f: F(21.7), cInf: 11, focus: () => [0, 1.3, 0] },
  { f: F(26.33), cInf: 10, focus: () => [0, 1.2, 0] },
  { f: F(32.22), cInf: 4, focus: () => [0, -34, 0] },
  { f: F(36.04), cInf: 10, focus: () => [0, 1.3, 0] },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  return DOF[i];
};

/** the world dims for the serious turn (the gas going up), 0 = normal */
export const fadeAt = (f: number) => (f >= F(W.turn) && f < F(W.aman) ? smooth((f - F(W.turn)) / 16) * 0.45 : f >= F(W.aman) ? 0.45 * (1 - smooth((f - F(W.aman)) / 10)) : 0);
