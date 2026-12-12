// Timeline for "Kalau 8 Miliar Orang Kentut Barengan?". Voice: the user's own recording, public/voice.mp3
// (38.92 s, one continuous take, played once). Every cut sits in a pause of the narration, taken from whisper's
// word times (voice/kentut_words.json), 30 fps, and the picture stops 0.5 s after the last word.
export const FPS = 30;
export const VOICE_S = 38.92;
export const TAIL_S = 0.5;
export const TOTAL = Math.round((VOICE_S + TAIL_S) * FPS); // 1183 frames = 39.43 s
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const F = (sec: number) => Math.round(sec * FPS);

/** the narrator's beats (s): the first word of each shot, from voice/kentut_words.json */
export const W = {
  semua: 4.1,       // "sepakat untuk kentut pada detik yang sama"
  hari: 6.9,        // "satu orang menghasilkan sekitar setengah liter gas per hari"
  serentak: 10.85,  // "jika 8 miliar orang melepaskannya serentak"
  ton: 13.5,        // "gelombang gas raksasa seberat 4 juta ton"
  tekanan: 16.8,    // "tekanan udara lokal akan melonjak drastis"
  pohon: 19.35,     // "pohon-pohon tumbang, jendela kaca pecah"
  belerang: 21.75,  // "bau belerang menyelimuti atmosfer selama berminggu-minggu"
  parah: 24.85,     // "lebih parahnya lagi, dorongan gas masal ini"
  sonik: 27.4,      // "gelombang kejut sonik ... sampai ke stasiun luar angkasa"
  follow: 31.85,    // "follow biar nggak ketinggalan"
  komen: 35.1,      // "dan komen, kira-kira siapa temanmu ..."
};

export const R = 60;                        // the mini planet's radius (metres); its top touches y = 0
export const GLOBE: V3 = [0, -R, 0];        // the planet's centre: every place is a point on its surface

export type Light = "day" | "golden" | "grey";
export type ShotDef = {
  id: number; a: number; b: number; light: Light;
  sunAz?: number; sunEl?: number; showSun?: boolean;
  /** how far the gas shell has grown (0 = none, 1 = full) */
  gas: number;
  /** how yellow the gas is (0 = the first green puffs, 1 = sulfur) */
  sulfur?: number;
  /** near crowd scale (1 = the usual cast, 0 = none) */
  crowd?: number;
  fogNear?: number; fogFar?: number;
};
export const SHOTS: ShotDef[] = [
  { id: 1, a: F(0), b: F(4.1), light: "day", sunAz: 120, sunEl: 34, gas: 0 },                                      // hook: "apa jadinya kalo 8 miliar manusia"
  { id: 2, a: F(4.1), b: F(6.9), light: "day", sunAz: 116, sunEl: 36, gas: 0.04 },                                // "pada detik yang sama"
  { id: 3, a: F(6.9), b: F(10.85), light: "day", sunAz: 110, sunEl: 38, gas: 0.06 },                              // one person, half a litre a day
  { id: 4, a: F(10.85), b: F(13.5), light: "day", sunAz: 108, sunEl: 42, gas: 0.18 },                             // 8 billion of them, all at once
  { id: 5, a: F(13.5), b: F(16.8), light: "day", sunAz: 100, sunEl: 46, gas: 0.55, fogNear: 120, fogFar: 3600 }, // the giant wave of gas
  { id: 6, a: F(16.8), b: F(19.35), light: "day", sunAz: 132, sunEl: 22, gas: 0.65 },                              // the pressure spikes
  { id: 7, a: F(19.35), b: F(21.75), light: "day", sunAz: 140, sunEl: 28, gas: 0.75, sulfur: 0.6, fogNear: 45, fogFar: 460 }, // trees down, windows crack
  { id: 8, a: F(21.75), b: F(24.85), light: "day", sunAz: 95, sunEl: 40, gas: 0.9, sulfur: 0.95, fogNear: 120, fogFar: 3600 }, // the sulfur smell
  { id: 9, a: F(24.85), b: F(27.4), light: "day", sunAz: 60, sunEl: 30, gas: 1, sulfur: 1, fogNear: 140, fogFar: 3800 }, // worse: the mass of gas
  { id: 10, a: F(27.4), b: F(31.85), light: "golden", sunAz: 150, sunEl: 10, gas: 1, sulfur: 0.85 },                // the sonic shockwave, out to the station
  { id: 11, a: F(31.85), b: F(35.1), light: "day", sunAz: 120, sunEl: 34, gas: 0.6, sulfur: 0.15 },                 // follow
  { id: 12, a: F(35.1), b: TOTAL, light: "day", sunAz: 120, sunEl: 34, gas: 0.55, sulfur: 0 },                      // comment
];
/** crossfades on the shots that stay in the same place (hard cuts on the big jumps) */
export const XFADE: Record<number, number> = { 2: 6, 4: 8, 8: 8, 12: 8 };
export const FLASH_AT = F(W.semua);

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
  2: [{ pos: [2.6, 2.4, 7.4], look: [0, 1.3, -1.6], fov: 44 }, { pos: [2.0, 2.1, 6.2], look: [0, 1.3, -1.8], fov: 42, creep: 0.06 }],
  3: [{ pos: [1.3, 1.95, 4.2], look: [0, 1.45, 0], fov: 42 }, { pos: [0.9, 1.8, 3.2], look: [0, 1.5, 0], fov: 40, creep: 0.06 }],
  4: [{ pos: [2.2, 2.2, 5.2], look: [0, 1.2, -3], fov: 44 }, { pos: [5.5, 11.0, 20.0], look: [0, -1.0, -10], fov: 44 }],
  5: [{ pos: [112, 82, 520], look: [0, -48, 0], fov: 36 }, { pos: [80, 68, 472], look: [0, -48, 0], fov: 36, creep: 0.02 }],
  6: [{ pos: [2.8, 1.9, 6.6], look: [0, 1.2, -1.2], fov: 44 }, { pos: [1.7, 1.55, 5.0], look: [0, 1.1, -1.4], fov: 42, creep: 0.07 }],
  7: [{ pos: [2.2, 2.3, 5.8], look: [0, 1.45, -0.5], fov: 44, roll: -0.012 }, { pos: [1.8, 2.05, 5.0], look: [0, 1.4, -0.6], fov: 42, roll: -0.008, creep: 0.03 }],
  8: [{ pos: [124, 80, 522], look: [0, -48, 0], fov: 36 }, { pos: [92, 64, 474], look: [0, -48, 0], fov: 36, creep: 0.02 }],
  9: [{ pos: [46, 72, 408], look: [0, -44, 0], fov: 38 }, { pos: [12, 126, 336], look: [0, -38, 0], fov: 38, creep: 0.02 }],
  10: [{ pos: [1.0, 22, 60], look: [0, 12, -6], fov: 42 }, { pos: [0.6, 19, 50], look: [0, 11.6, -6], fov: 41, creep: 0.05 }],
  11: [{ pos: [2.0, 2.4, 5.6], look: [0, 1.45, -1.0], fov: 43 }, { pos: [1.5, 2.0, 4.4], look: [0, 1.4, -1.2], fov: 41, creep: 0.07 }],
  12: [{ pos: [1.6, 2.2, 5.2], look: [0, 1.4, -1.2], fov: 45 }, { pos: [1.2, 1.9, 4.3], look: [0, 1.4, -1.3], fov: 43, creep: 0.07 }],
};
export const camAt = (id: number, f: number): Cam => {
  const s = SHOTS[id - 1], [A, B] = CAM[id];
  const u = s.b > s.a ? clamp01((f - s.a) / (s.b - s.a)) : 1;
  const k = glide(u);
  const c: Cam = { pos: mix3(A.pos, B.pos, k), look: mix3(A.look, B.look, k), fov: (A.fov ?? 40) + ((B.fov ?? 40) - (A.fov ?? 40)) * k, roll: (A.roll ?? 0) + ((B.roll ?? 0) - (A.roll ?? 0)) * k };
  if (B.creep) { // the last bit of the hold keeps pushing in
    // a gentle push-in only: without the floor the exponential reaches the subject's chest by the end of a shot
    const p = Math.max(0.84, Math.exp(-B.creep * Math.max(0, f - (s.a + (s.b - s.a) * 0.55))));
    c.pos = [c.look[0] + (c.pos[0] - c.look[0]) * p, c.look[1] + (c.pos[1] - c.look[1]) * p, c.look[2] + (c.pos[2] - c.look[2]) * p];
  }
  return c;
};

// ---------------- depth of field (thin lens): cInf = circle of confusion at infinity, in px at 1080 wide ----------------
export type Dof = { f: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: F(0), cInf: 9, focus: () => [0, 1.2, 0] },
  { f: F(4.1), cInf: 11, focus: () => [0, 1.3, -1.5] },
  { f: F(6.9), cInf: 12, focus: () => [0, 1.4, 0] },
  { f: F(10.85), cInf: 6, focus: () => [0, 1.2, -3] },
  { f: F(13.5), cInf: 3, focus: () => [0, -8, 0] },
  { f: F(16.8), cInf: 11, focus: () => [0, 1.2, -1.2] },
  { f: F(19.35), cInf: 10, focus: () => [0, 1.0, -2.2] },
  { f: F(21.75), cInf: 3, focus: () => [0, -8, 0] },
  { f: F(24.85), cInf: 3, focus: () => [0, -30, 0] },
  { f: F(27.4), cInf: 8, focus: () => [0, 11, -4] },
  { f: F(31.85), cInf: 10, focus: () => [0, 1.3, 0] },
  { f: F(35.1), cInf: 10, focus: () => [0, 1.3, -1.2] },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  return DOF[i];
};

/** the world dims for the serious run (pressure, sulfur, shockwave), 0 = normal */
export const fadeAt = (f: number) => {
  const a = F(W.pohon), b = F(W.follow);
  return f < a ? 0 : f < b ? 0.28 * smooth((f - a) / 20) : 0.28 * (1 - smooth((f - b) / 14));
};
