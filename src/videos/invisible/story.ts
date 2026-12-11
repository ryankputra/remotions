// The water what-if short's timeline. Voice: voice/voice.mp3 (44.5 s, Pak Imam). Word times in seconds from
// voice/words.json (whisper base, hand-checked against the audio). 30 fps. No holds: the voice has its own pauses.
export const FPS = 30;
export const TOTAL = Math.round(44.6 * FPS); // 1338
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const F = (sec: number) => Math.round(sec * FPS);
const s = (f: number) => f / FPS;

// ---------------- places (metres, y up, ground 0; sets far apart) ----------------
export const KITCHEN: V3 = [1400, 0, 0];       // hook + day 1 + day 5 (kitchen with the counter)
export const YOU: V3 = [1400.6, 0, -0.9];      // the hero's standing spot in the kitchen
export const HALL: V3 = [0, 0, 0];             // day 3: hallway to the bathroom
export const WC: V3 = [6.5, 0, 0];             // day 3: bathroom corner
export const STREET: V3 = [700, 0, 0];         // day 7: street in front of the neighbour's house
export const HOUSE_N: V3 = [706, 0, -9];       // the neighbour's house (gets a water blast)
/** the toilet spot in the bathroom (facing +z), the hero stands here when the voice says "kamar mandi" */
export const TOILET: V3 = [6.5, 0, -0.6];

export type Light = "day" | "golden" | "grey";
export type Set = "kitchen" | "hall" | "street";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: Set; sunAz?: number; sunEl?: number; showSun?: boolean };
export const SHOTS: ShotDef[] = [
  { id: 1, a: F(0), b: F(6.4), light: "day", set: "kitchen", sunAz: 120, sunEl: 35 },        // hook: WHAT IF?
  { id: 2, a: F(6.4), b: F(13.9), light: "day", set: "kitchen", sunAz: 110, sunEl: 40 },     // day 1: segar
  { id: 3, a: F(13.9), b: F(19.4), light: "day", set: "hall", sunAz: 100, sunEl: 45 },       // day 3: racun keluar
  { id: 4, a: F(19.4), b: F(22.4), light: "day", set: "hall", sunAz: 100, sunEl: 45 },       // day 3: badan ringan
  { id: 5, a: F(22.4), b: F(29.7), light: "day", set: "kitchen", sunAz: 120, sunEl: 30 },    // day 5: perut kaya galon
  { id: 6, a: F(29.7), b: F(33.4), light: "day", set: "kitchen", sunAz: 130, sunEl: 25 },    // day 5: lompat, air kocok
  { id: 7, a: F(33.4), b: F(38.5), light: "golden", set: "street", sunAz: 155, sunEl: 10 },  // day 7: tingkat dewa
  { id: 8, a: F(38.5), b: F(42.5), light: "golden", set: "street", sunAz: 155, sunEl: 10 },  // day 7: bersin -> semprot
  { id: 9, a: F(42.5), b: TOTAL, light: "golden", set: "street", sunAz: 155, sunEl: 10 },    // twist: timbuk tetangga
];
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 5: 10, 7: 10, 8: 8, 9: 8 };
export const FLASH_AT = F(6.4);
/** word onsets in seconds, straight from voice/words.json (whisper base) */
export const W = {
  disiplin: 2.14, minum: 2.6, liter: 2.88, minggu: 5.28, penuh: 5.64,
  day1: 6.6, segar: 9.02, kulit: 9.76, fokus: 10.92, meta: 11.92,
  day3: 14.16, racun: 15.12, mandi: 18.92, bertenaga: 21.66,
  day5: 23.18, kapasitas: 23.86, evolusi: 25.66, perut: 27.4, galon: 28.7,
  lompat: 30.48, suara: 31.48, kocok: 31.92,
  day7: 33.88, dewa: 35.82, bersin: 36.9, semprot: 39.4, fire: 41.66,
  bobol: 42.84, timbuk: 43.16, tetangga: 43.64,
};

export const shotAt = (f: number) => SHOTS.find((x) => f >= x.a && f < x.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const x of SHOTS) {
    const n = XFADE[x.id];
    if (n && f >= x.a - n / 2 && f < x.a + n / 2) return [{ id: x.id - 1, alpha: 1 }, { id: x.id, alpha: (f - (x.a - n / 2) + 1) / (n + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- story state ----------------
/** the world dimming during the twist (0 normal .. 1 dark): the sneeze blast moment */
export const fadeAt = (f: number) => (f >= F(W.bersin) && f < F(W.bersin) + 4 ? 0.2 : 0);

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let v = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) v += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.max(0.55, Math.exp(-v));
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });

const [kx, , kz] = YOU, [hx, , hz] = HALL, [wx, , wz] = WC, [sx2, , sz2] = STREET;
const C: Record<number, Key[]> = {
  1: [{ f: F(0), s: (f) => dolly([kx + 0.2, 1.5, kz + 3.4], [kx, 1.2, kz], pushK(f, F(0), 0.0022, 0.005, 14), { fov: 44, roll: -0.015 }) }],
  2: [{ f: F(6.4), s: (f) => dolly([kx + 1.4, 1.5, kz + 2.6], [kx, 1.25, kz], pushK(f, F(6.4), 0.0018), { fov: 42 }) },
      { f: F(W.kulit), cut: true, s: (f) => dolly([kx + 0.7, 1.7, kz + 1.6], [kx + 0.05, 1.45, kz], pushK(f, F(W.kulit), 0.002), { fov: 40 }) }],
  3: [{ f: F(13.9), s: (f) => dolly([hx + 1.2, 1.5, hz + 3.8], [hx + 2.4, 1.2, hz], pushK(f, F(13.9), 0.002), { fov: 44 }) }],
  4: [{ f: F(19.4), s: (f) => dolly([wx + 1.6, 1.5, wz + 4.4], [wx - 0.3, 1.1, wz], pushK(f, F(19.4), 0.0022, 0.004, 12), { fov: 46, roll: 0.02 }) }],
  5: [{ f: F(22.4), s: (f) => dolly([kx - 0.4, 1.4, kz + 3.2], [kx, 1.15, kz], pushK(f, F(22.4), 0.002), { fov: 44 }) },
      { f: F(W.galon), dur: 30, s: (f) => dolly([kx + 0.25, 1.3, kz + 2.75], [kx, 1.2, kz], pushK(f, F(W.galon), 0.0014), { fov: 40 }) }],
  6: [{ f: F(29.7), s: (f) => dolly([kx + 1.8, 1.7, kz + 3.6], [kx, 1.3, kz], pushK(f, F(29.7), 0.0022), { fov: 46 }) }],
  7: [{ f: F(33.4), s: (f) => dolly([sx2 + 1.6, 1.6, sz2 + 4.6], [sx2, 1.3, sz2], pushK(f, F(33.4), 0.0018), { fov: 46 }) }],
  8: [{ f: F(38.5), s: (f) => dolly([sx2 + 1.3, 1.72, sz2 + 4.0], [sx2 + 0.3, 1.42, sz2], pushK(f, F(38.5), 0.002, 0.01, 10), { fov: 46 }) }],
  9: [{ f: F(42.5), s: (f) => dolly([sx2 + 2.6, 1.8, sz2 + 5.6], [sx2 + 5.6, 1.7, sz2 - 4.4], pushK(f, F(42.5), 0.0018), { fov: 46, roll: 0.02 }) }],
};
export const camAt = (id: number, f: number): Cam => run(C[id], f);
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: F(0), cInf: 9, focus: () => [kx, 1.2, kz] }, { f: F(6.4), cInf: 8 }, { f: F(W.kulit), cInf: 12 }, { f: F(13.9), cInf: 9 },
  { f: F(19.4), cInf: 11 }, { f: F(22.4), cInf: 8 }, { f: F(W.galon), cInf: 12 }, { f: F(29.7), cInf: 8 }, { f: F(33.4), cInf: 9 },
  { f: F(38.5), cInf: 13 }, { f: F(42.5), cInf: 9 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
export const D0 = 0;
