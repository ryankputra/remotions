// The cast: the hero and the crowd, drawn as lit flat cards by toon.ts and stood on the mini planet.
// Everything here is placed by story.ts's shots; world.ts only binds textures and poses the meshes.
import * as THREE from "three";
import { Pen, bodyFront, SKINS, Outfit, FrontOpts, fxShadow, fxContact } from "./toon";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { FPS, W, SHOTS, clamp01, smooth, R } from "./story";
import { NOINK } from "./ink";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);

export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; } }
}
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; mul: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.mul = blobMaterial(blank); // contact shadow: multiplies the ground instead of painting a white quad on it
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(kind: "hard" | "soft" | "mul") { this.mesh.material = kind === "soft" ? this.soft : kind === "mul" ? this.mul : this.mat; }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.soft.map = t; this.mul.map = t; } }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number;
  flat?: boolean; rot?: number; soft?: boolean; mul?: boolean; up?: boolean; yaw?: number };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3 };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design] */
const tier = (d: number): [number, number, number] =>
  d < 3.6 ? [1440, 2400, 2.4] : d < 8 ? [900, 1500, 1.5] : d < 18 ? [480, 800, 0.8] : [192, 320, 0.32];
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; n < 400 && s <= f; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));
const tmp = new THREE.Vector3();

type Who = { i: number; o: Outfit; okey: string };
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, mirror: boolean, fo: FrontOpts, scale = 1): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const key = `P|${who.okey}|${fkey(fo)}`;
  return { key, x, y, z, scale, mirror, draw: (p) => bodyFront(p, who.o, { ...fo, seed: seedOf(who.i) }), size: [w, h, k] };
};
/** a contact shadow on the flat top of the planet (only where the ground is really flat, near the pole) */
const CONTACT = "#4b4658";
const blob = (out: Stage, x: number, y: number, z: number, sc = 1) =>
  out.fx.push({ key: `b|${CONTACT}`, cw: 128, ch: 128, draw: (p) => fxContact(p, CONTACT), x, y: y + 0.02, z, w: 0.55 * sc, h: 0.42 * sc, flat: true, rot: 0, mul: true });

export type Stage = { places: Place[]; fx: FxPlace[] };

// ---------------- our cast ----------------
export const HERO: Outfit = { jacket: "#f7f5ef", pants: "#3d63b0", boots: "#f4f1ea", hat: "hair", hair: "#3a2a20", skin: SKINS[1] };
const OUTFITS: Outfit[] = [
  { jacket: "#e2453c", pants: "#2f3a4a", boots: "#f4f1ea", hat: "hair", hair: "#241a14", skin: SKINS[0] },
  { jacket: "#f2b632", pants: "#3d4440", boots: "#5a3b2a", hat: "cap", cap: "#2f6fb2", skin: SKINS[2] },
  { jacket: "#4fa87e", pants: "#40364f", boots: "#f4f1ea", hat: "cap", cap: "#e2453c", skin: SKINS[3] },
  { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#4a3020", skin: SKINS[1], build: "kid" },
  { jacket: "#e07a3a", pants: "#2e4258", boots: "#f4f1ea", hat: "hair", hair: "#1a1410", skin: SKINS[0], build: "stout" },
  { jacket: "#3f8fd0", pants: "#4a4238", boots: "#5a3b2a", hat: "cap", cap: "#f2f0e6", skin: SKINS[2] },
];
/** the distant crowd's card, drawn once per variant and reused by the instanced crowd in world.ts */
const texCache = new Map<number, THREE.CanvasTexture>();
export const crowdTex = (i: number) => {
  let t = texCache.get(i);
  if (t) return t;
  const cv = document.createElement("canvas"); cv.width = 96; cv.height = 160;
  const g = cv.getContext("2d")!;
  g.setTransform(0.16, 0, 0, 0.16, 0, 0);
  bodyFront(new Pen(g), OUTFITS[i % OUTFITS.length], { mode: "stand", expr: i % 3 === 0 ? "nervous" : "neutral", seed: (i % 7) + 1, light: -0.6 });
  t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  texCache.set(i, t);
  return t;
};

/** a point on the planet's surface at horizontal distance d from the pole (x = cos a, z = sin a) */
export const onGlobe = (d: number, ang: number): [number, number, number] => {
  const a = Math.min(Math.PI * 0.48, d / R);
  return [Math.sin(a) * Math.cos(ang) * R, R * Math.cos(a) - R, Math.sin(a) * Math.sin(ang) * R];
};

/** the near crowd: a few dozen people standing in rings around the hero, all holding it in */
const RINGS: [number, number][] = (() => {
  const out: [number, number][] = [];
  for (let i = 0; i < 30; i++) {
    const ring = i % 3, n = 10;
    const d = 4.5 + ring * 4.2 + 1.1 * hh(i, 3);
    const ang = (i / n) * Math.PI * 2 + 0.35 + 0.5 * hh(i, 7);
    out.push([d, ang]);
  }
  return out;
})();

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  const around = (r: number) => { // camera-facing placement: x,z relative to the hero, sized for the lens
    const k = cam.pos.length() / 6;
    return [r * 0.9 * k, r * 0.9 * k] as const;
  };
  void around;
  const hero = (fo: FrontOpts, y = 0, sc = 1) => {
    const p = person(cam, { i: 0, o: HERO, okey: "hero" }, 0, y, 0, false, fo, sc);
    out.places.push(p);
    blob(out, 0, y, 0, sc);
  };
  const crowd = (n: number, expr: FrontOpts["expr"], lift = 55) => {
    for (let i = 0; i < n; i++) {
      const [d, ang] = RINGS[i];
      const [x, y, z] = onGlobe(d, ang);
      const mir = x < 0;
      out.places.push(person(cam, { i: i + 1, o: OUTFITS[i % OUTFITS.length], okey: `c${i % OUTFITS.length}`, }, x, y, z, mir,
        { mode: "stand", expr, light: -0.6, lift, blink: lidAt(t, i + 1), look: 0.1 * (hh(i, 5) - 0.5) }));
    }
  };
  // gas puffs: soft green clouds lifting off the crowd (the only smoke in the film)
  const puff = (i: number, t0: number, d: number, ang: number, size = 1) => {
    const u = (t - t0) / 1.8;
    if (u <= 0 || u >= 1) return;
    const [x, y, z] = onGlobe(d, ang);
    const k = smooth(u) * (1 - smooth((u - 0.75) / 0.25));
    out.fx.push({ key: `puff${i % 4}`, cw: 256, ch: 256, draw: (p) => fxPuffSmoke(p, i), x, y: y + 1.6 + 2.4 * smooth(u), z, w: 1.9 * size * k, h: 1.9 * size * k, soft: true });
  };
  switch (id) {
    case 1: { // hook: the hero on the planet, the whole crowd holding it in
      hero({ mode: "stand", expr: "nervous", tilt: -3, lift: 58 }, 0);
      crowd(22, "nervous");
      break;
    }
    case 2: { // "pada detik yang sama": everybody lets go at once
      hero({ mode: "stand", expr: t > W.semua + 0.2 ? "shock" : "nervous", lift: 58 }, 0);
      crowd(24, "nervous", 54);
      for (let i = 0; i < 6; i++) puff(i, W.semua + 0.25 + 0.18 * i, 3 + i * 0.7, 0.5 + i * 0.9, 0.7 + 0.2 * hh(i, 2));
      break;
    }
    case 3: { // one person: about half a litre of gas a day
      hero({ mode: "stand", expr: "shock", tilt: 2 + 2 * Math.sin(t * 5), lift: 58, lookUp: 0.2 }, 0);
      crowd(8, "nervous");
      break;
    }
    case 4: { // 8 billion of them, all at once
      crowd(30, "nervous", 54);
      hero({ mode: "stand", expr: "nervous", lift: 58 }, 0);
      break;
    }
    case 5: case 8: case 9: case 10: break; // planet-wide shots: the instanced crowd carries it
    case 6: { // the local pressure spikes
      crowd(18, "nervous", 52);
      hero({ mode: "stand", expr: "shock", tilt: 4, lift: 56, lookUp: 0.3 }, 0);
      for (let i = 0; i < 8; i++) puff(i, W.tekanan + 0.3 + 0.2 * i, 3 + i * 0.9, 1.1 + i * 0.8, 0.8 + 0.25 * hh(i, 3));
      break;
    }
    case 7: { // trees down, windows crack: the crowd ducks in the wind
      crowd(14, "shock", 50);
      hero({ mode: "stand", expr: "shock", tilt: 6 + 2 * Math.sin(t * 7), lift: 52, look: -0.3 }, 0);
      for (let i = 0; i < 12; i++) puff(i, W.pohon + 0.2 + 0.16 * i, 3.5 + i * 0.6, 2.2 + i * 0.55, 0.6 + 0.2 * hh(i, 5));
      break;
    }
    case 11: { // follow: the hero turns to the viewer and waves
      hero({ mode: "stand", expr: "grin", wave: q(Math.sin(t * 8), 20), lift: 58 }, 0);
      crowd(20, "grin", 58);
      break;
    }
    case 12: { // comment: who donated the most gas?
      hero({ mode: "stand", expr: "grin", wave: q(Math.sin(t * 8), 20), lift: 58 }, 0);
      crowd(16, "grin", 58);
      break;
    }
  }
  return out;
};

/** soft green gas cloud (Fx card, no ink: it has to read as smoke, not as a drawing) */
const fxPuffSmoke = (p: Pen, seed: number) => {
  const g = p.g;
  const base = ["#b9e6a8", "#a7dda0", "#c9ecb4"];
  for (let i = 0; i < 5; i++) {
    const a = hh(seed, i + 1) * Math.PI * 2, r = 18 + 34 * hh(seed, i + 11), s = 34 + 30 * hh(seed, i + 21);
    const x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r * 0.8;
    const gr = g.createRadialGradient(x, y, 0, x, y, s);
    const c = base[i % 3];
    gr.addColorStop(0, c); gr.addColorStop(0.6, c); gr.addColorStop(1, "rgba(180,230,160,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.fill();
  }
};
