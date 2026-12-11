// The cast as lit flat sprites (camera-facing cards): the hero, the neighbour's wife and the effect cards.
// Hero: a 3D-ish cartoon man in a clean white t-shirt and casual blue jeans (flat card, painted by toon.ts).
import * as THREE from "three";
import { Pen, bodyFront, bodySide, SKINS, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts } from "./toon";
import { fxSweat } from "./fx2";
import { fxQuestion } from "./fx6";
import { fxBottle, fxJet, fxImpact, fxHit, fxHole } from "./fx9";
import { FPS, SHOTS, W, smooth, clamp01, YOU, HALL, WC, STREET, HOUSE_N, TOILET } from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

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
/** world roots that hold actors (to find the scene's sun when world.ts does not pass it) */
const ROOTS = new Set<THREE.Object3D>();

/** lit flat character: cardShade() material, receives shadows (dims to the bright floor only), casts its silhouette
 *  when world.ts says so (golden). Drawn after the contact blobs (renderOrder 1). */
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card: hard cut-out (ink drawings), soft see-through (water, mist) or a multiply ground blob */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean;
  /** upright billboard (turns about y only) */ up?: boolean; /** fixed orientation: faces this world yaw (0 = +z) */ yaw?: number };
/** sun = world direction TOWARD the sun (optional: when absent the scene's shadow-casting light is used) */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
/** head-shape seed: 7 shapes, so repeated characters share canvases */
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design]; sized for the 1440 x 2560 final */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" | "grey" = "day";
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps (small texture cache) */
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

/** front / side view and mirroring for someone at (x, z) walking along (dx, dz); fs = foreshortening of the walk */
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- life: blinks and reaction timing ----------------
/** reference expression and action changes land 0-3 f before the word onset */
const LEAD = 2 / FPS;
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13)); // next blink 0.5-2.3 s later
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
/** one character drawing in the 600 x 1000 design space, sized by distance, lit from the scene's sun */
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place & { tierKey: string } => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror, tierKey: `${w}`,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

/** ground shadow under a standing card: a tight contact pool plus, by day, a soft tail stretched away from the sun */
const CONTACT: Record<"day" | "golden" | "grey", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], grey: [0.42, 0.43, 0.5] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c,
      w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc,
    w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

export type Stage = { places: Place[]; fx: FxPlace[] };

// ---------------- our cast ----------------
/** the hero: a clean white t-shirt and casual blue jeans */
export const HERO: Outfit = { jacket: "#f7f5ef", pants: "#3d63b0", boots: "#f4f1ea", hat: "hair", hair: "#3a2a20", skin: SKINS[1] };
/** the neighbour's wife: warm coral dress */
const WIFE: Outfit = { jacket: "#d97a5a", pants: "#8a4a3a", boots: "#5a3b2a", hat: "hair", hair: "#2a201a", dress: "#d97a5a", skin: SKINS[2] };

type Ctx = { cam: CamInfo; t: number; out: Stage };
const stand = (c: Ctx, i: number, o: Outfit, okey: string, x: number, z: number, fo: FrontOpts, scale = 1, y = 0, mirror = false) => {
  c.out.places.push(person(c.cam, { i, o, okey }, x, y, z, { side: false, mirror: false }, { mode: "stand", blink: lidAt(c.t, i), ...fo }, {}, scale));
  if (mirror) c.out.places[c.out.places.length - 1].mirror = true;
  blob(c.out, x, y, z, scale);
};
const L = LEAD;
const card = (c: Ctx, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, extra: Partial<FxPlace> = {}) =>
  c.out.fx.push({ key, cw, ch, draw, x, y, z, w, h, ...extra });
/** a pop-in scale for cards: 0 -> overshoot 1.12 -> 1 over ~0.3 s */
const pop = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : u < 0.6 ? 1.12 * smooth(u / 0.6) : 1.12 - 0.12 * smooth((u - 0.6) / 0.4));

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  const c: Ctx = { cam, t, out };
  const [kx, , kz] = YOU, [sx, , sz] = STREET, [hx, , hz] = HOUSE_N;
  const hero = (x: number, z: number, fo: FrontOpts, y = 0, scale = 1) => stand(c, 0, HERO, "hero", x, z, fo, scale, y);
  switch (id) {
    case 1: { // hook: kitchen, holding the 2 L bottle, a big question mark
      hero(kx, kz, { expr: "grin", prop: "bottle", look: 0.2 });
      const k = pop((t - 0.5) / 0.35);
      if (k > 0) card(c, `qmark${Math.round(t * 3) % 8}`, 300, 450, (p) => fxQuestion(p), kx - 1.2, 2.6, kz + 0.2, 0.6 * k, 0.9 * k, { rot: 0.25 * Math.sin(t * 2.2) });
      break;
    }
    case 2: { // day 1: feels fresher, skin moist, focus up, metabolism running
      const u = clamp01((t - W.segar + L) / 0.4);
      hero(kx, kz, { expr: t > W.fokus - L ? "grin" : "smile", wave: u > 0 && u < 1 ? q(Math.sin(t * 8), 20) : undefined });
      const k = pop((t - W.kulit + L) / 0.3);
      if (k > 0) card(c, "sweat", 160, 160, fxSweat, kx + 0.5, 1.62 + 0.05 * Math.sin(t * 4), kz + 0.1, 0.1 * k, 0.1 * k);
      break;
    }
    case 3: { // day 3: the bathroom run along the hallway (left toward the bathroom door, returns, left again)
      const [hx2, , hz2] = HALL;
      const runs = [W.mandi - 1.2, W.mandi + 0.6, W.mandi + 2.2];
      const dir = runs.reduce((d, r0) => d + (t > r0 && t < r0 + 1.0 ? -1 : 0), 0 as number);
      const x = hx2 + 1.2 + (dir < 0 ? -0.9 : 0) + 0.15 * Math.sin(t * 10);
      hero(x, hz2, { mode: Math.abs(dir) > 0 ? "stroll" : "stand", phase: (t * 2) % 1, expr: "nervous", look: dir < 0 ? -1 : 0.5 });
      break;
    }
    case 4: { // day 3: in the bathroom, lighter and full of energy (standing beside the toilet, facing the camera)
      const [tx, , tz] = TOILET;
      hero(tx - 0.7, tz + 1.4, { expr: "laugh", wave: q(Math.sin(t * 9), 20) });
      break;
    }
    case 5: { // day 5: the belly swells into a refill gallon of water (a water line through the shirt)
      const grow = smooth((t - W.perut + L) / 1.5);
      const wob = 0.05 * grow * Math.sin((t - W.perut) * 6);
      hero(kx, kz, { expr: grow > 0.55 ? "shock" : "grin", belly: q(grow + wob, 20) });
      break;
    }
    case 6: { // day 5: jump, the water belly sloshing inside
      const jump = Math.abs(Math.sin(clamp01((t - W.lompat) / 1.4) * Math.PI * 3));
      hero(kx, kz, { expr: "laugh", mode: "stand", tilt: 4 * Math.sin(t * 9), headTilt: 5 * Math.sin(t * 8), belly: q(0.86 + 0.12 * Math.sin(t * 7), 20) },
        t > W.lompat ? 0.18 * jump : 0);
      const k = pop((t - W.kocok + L) / 0.25);
      if (k > 0) card(c, `slosh${Math.round(t * 4) % 6}`, 300, 300, (p) => fxImpact(p, 0.7), kx, 1.2, kz + 0.2, 0.7 * k, 0.7 * k);
      break;
    }
    case 7: { // day 7: street, god-level fluid overload (the world turns golden)
      hero(sx, sz, { expr: "shock", lookUp: 0.4, belly: 0.9 });
      const k = pop((t - W.dewa + L) / 0.3);
      if (k > 0) card(c, `dewa${Math.round(t * 3) % 6}`, 300, 300, (p) => fxImpact(p, k), sx + 0.9, 2.1, sz, 0.6 * k, 0.6 * k);
      stand(c, 1, WIFE, "wife", hx - 1.5, hz + 3.0, { expr: "neutral", look: 1 });
      break;
    }
    case 8: { // the sneeze: a high-pressure hose blast from the mouth, out of frame
      const blast = t > W.semprot - L;
      hero(sx, sz, { expr: t > W.bersin - L ? "pained" : "nervous", headTilt: -6 * clamp01((t - W.semprot) / 0.5), belly: 0.9 });
      if (blast) card(c, `jet${Math.round(t * 8) % 8}`, 900, 300, (p) => fxJet(p, t * 1.3), sx + 1.3, 1.5, sz + 0.12, 2.6, 0.5, { rot: 0.05 });
      break;
    }
    case 9: { // the blast hits: the stream pours into the neighbour's wall until it breaks open
      const hit = t > W.fire - L, broke = t > W.bobol - L;
      const hx2 = hx + 0.4, hz2 = hz + 2.85, hy2 = 1.82;
      hero(sx, sz, { expr: "shock", tilt: -6, belly: 0.9 });
      stand(c, 1, WIFE, "wife", hx - 0.8, hz + 3.0, { expr: hit ? "shock" : "neutral", look: 1 });
      // the hose still blasting from the street into the wall (fixed yaw: it lies along the street)
      card(c, `jet9${Math.round(t * 8) % 8}`, 900, 300, (p) => fxJet(p, 1.3 * t), (sx + hx2) / 2, hy2, (sz + hz2) / 2, 8.9, 0.55,
        { yaw: Math.atan2(sz - hz2, hx2 - sx) });
      if (broke) {
        const g2 = smooth((t - W.bobol) / 0.45), hs = 1.1 + 1.0 * g2;
        card(c, "hole", 400, 400, fxHole, hx2, 1.62, hz2 + 0.06, hs, hs, { yaw: 0 });
      } else if (hit) card(c, `hit${Math.round(t * 6) % 6}`, 400, 400, (p) => fxHit(p, 0.55), hx2, hy2, hz2 + 0.2, 0.85, 0.85);
      break;
    }
  }
  return out;
};
export { FPS };
