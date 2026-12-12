// The world: a mini planet (r = 60 m) under a painted sky, its whole surface covered with a crowd, and the gas
// cloud that grows around it. No GLB kits: everything here is painted in code, so a cold runner starts fast.
import * as THREE from "three";

import { Kit, V } from "./build";
import { ctex, cloudHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone, twoTone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, crowdTex, onGlobe } from "./cast";import { FPS, SHOTS, R, camAt } from "./story";

/** no Kenney assets in this film; the kit is empty so the bundle has nothing to fetch */
let kitP: Promise<Kit> | null = null;
export const loadKit = () => (kitP ??= Promise.resolve({} as Kit));

/** the gas, green at first and sulfur yellow once the smell arrives (shot.sulfur) */
const GAS_IN = [new THREE.Color("#9fd98a"), new THREE.Color("#b7c02c")];
const GAS_OUT = [new THREE.Color("#c8f0a8"), new THREE.Color("#f2ea7a")];
const GAS_BUB = [new THREE.Color("#bdeea0"), new THREE.Color("#d6d756")];
const FOG_SULFUR = new THREE.Color("#d9cf6a");

const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});

/** the space station the shockwave reaches: a painted card, billboarded, floating above the polar field */
const stationTex = () => ctex("station", 512, 340, (g, rnd) => {
  const INK = "#1d1622";
  g.lineJoin = "round";
  const box = (x: number, y: number, w: number, h: number, fill: string, ol = 9) => {
    g.beginPath(); g.rect(x, y, w, h); g.fillStyle = fill; g.fill(); g.lineWidth = ol; g.strokeStyle = INK; g.stroke();
  };
  // solar panels first, so the body inks over them
  for (const s of [-1, 1]) {
    const x = 256 + s * 156;
    g.save(); g.translate(x, 168); g.rotate(s * 0.05);
    g.beginPath(); g.rect(-118, -58, 236, 116); g.fillStyle = "#3f78c4"; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
    g.strokeStyle = "rgba(29,22,34,0.45)"; g.lineWidth = 4;
    for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 47, -58); g.lineTo(i * 47, 58); g.stroke(); }
    for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(-118, i * 38); g.lineTo(118, i * 38); g.stroke(); }
    g.restore();
  }
  // a warm gold ring and the white body with a dark window band
  g.beginPath(); g.ellipse(256, 168, 132, 46, 0, 0, Math.PI * 2); g.fillStyle = "rgba(242,182,50,0.9)"; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
  box(148, 96, 216, 144, "#f7f5ef", 10);
  box(176, 122, 160, 56, "#2e3a52", 8);
  for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(196 + i * 60, 150, 12, 0, Math.PI * 2); g.fillStyle = i === 1 ? "#f2c94c" : "#8fc6e8"; g.fill(); }
  // antenna and a blinking light
  g.lineWidth = 8; g.strokeStyle = INK; g.beginPath(); g.moveTo(256, 96); g.lineTo(256, 56); g.stroke();
  g.beginPath(); g.arc(256, 44, 20, 0, Math.PI * 2); g.fillStyle = rnd() > 0.5 ? "#e2453c" : "#f7f5ef"; g.fill(); g.lineWidth = 8; g.stroke();
  box(148, 240, 216, 24, "#b9b2c6", 8);
});

// ---------------- the planet's paint: coarse continents, ink coastlines, beaches and ice ----------------
const LAND = "#7cc46a", LAND2 = "#6ab45e", SAND = "#efe2b0", DESERT = "#e8c98a", ICE = "#f4f6f8";
const CONT: [number, number][][] = [
  [[-17, 15], [10, 37], [32, 31], [43, 12], [51, 12], [40, -1], [35, -20], [25, -34], [18, -34], [12, -18], [9, 4], [-8, 5]],                       // Africa
  [[-10, 36], [0, 44], [10, 44], [20, 40], [30, 45], [40, 48], [30, 60], [15, 68], [5, 60], [-5, 50], [-10, 43]],                                       // Europe
  [[30, 45], [60, 45], [100, 50], [140, 45], [160, 60], [140, 72], [100, 78], [60, 72], [35, 66], [28, 50]],                                            // Asia
  [[-168, 65], [-140, 70], [-110, 72], [-80, 72], [-60, 52], [-70, 42], [-80, 25], [-100, 18], [-118, 32], [-130, 50], [-150, 60]],                      // N America
  [[-80, 10], [-60, 10], [-40, -5], [-35, -25], [-55, -40], [-70, -45], [-72, -20], [-80, -5]],                                                          // S America
  [[114, -22], [130, -12], [145, -18], [153, -28], [145, -38], [128, -34], [115, -30]],                                                                   // Australia
  [[-45, 60], [-20, 70], [-20, 82], [-60, 80], [-58, 68]],                                                                                                // Greenland
];
const planetTex = () => ctex("planet", 2048, 1024, (g, rnd) => {
  const X = (lon: number) => ((lon + 180) / 360) * 2048, Y = (lat: number) => ((90 - lat) / 180) * 1024;
  // ocean: cool, banded, saturated
  const og = g.createLinearGradient(0, 0, 0, 1024);
  og.addColorStop(0, "#2f7fc4"); og.addColorStop(0.35, "#2f8ed0"); og.addColorStop(0.5, "#3aa0d6"); og.addColorStop(0.65, "#2f8ed0"); og.addColorStop(1, "#2f7fc4");
  g.fillStyle = og; g.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 90; i++) { // soft current streaks
    g.fillStyle = `rgba(255,255,255,${0.03 + 0.03 * rnd()})`;
    const y = rnd() * 1024, w = 120 + rnd() * 420, h = 6 + rnd() * 16;
    g.beginPath(); g.ellipse(rnd() * 2048, y, w, h, 0, 0, Math.PI * 2); g.fill();
  }
  // the top of the sphere is where the hero and the crowd stand: paint it as a green field, not an ice disc
  g.fillStyle = LAND; g.fillRect(0, 0, 2048, Y(78));
  for (let i = 0; i < 200; i++) { // soft grass drifts, so the near ground is not a blank sheet
    const y = rnd() * Y(77), x = rnd() * 2048;
    g.globalAlpha = 0.10 + 0.16 * rnd();
    g.fillStyle = rnd() > 0.45 ? LAND2 : "#8dd478";
    g.beginPath(); g.ellipse(x, y, 30 + rnd() * 170, 8 + rnd() * 26, 0, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  g.fillStyle = "#1b5a3c"; g.fillRect(0, Y(78) - 3, 2048, 7);   // the coast of the polar field
  // ice: only Antarctica
  g.fillStyle = ICE; g.fillRect(0, Y(-72), 2048, 1024 - Y(-72));
  const chaikin = (p: [number, number][], n = 2): [number, number][] => {
    let q = p;
    for (let k = 0; k < n; k++) {
      const r: [number, number][] = [];
      for (let i = 0; i < q.length; i++) {
        const a = q[i], b = q[(i + 1) % q.length];
        r.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]], [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
      }
      q = r;
    }
    return q;
  };
  const land = (pts: [number, number][], fill: string) => {
    const P = chaikin(pts.map(([lo, la]): [number, number] => [X(lo), Y(la)]));
    g.beginPath();
    P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.lineJoin = "round";
    g.globalAlpha = 0.3; g.lineWidth = 14; g.strokeStyle = SAND; g.stroke();   // a beach just outside the coast
    g.globalAlpha = 1;
    g.fillStyle = fill; g.fill();
    g.lineWidth = 6; g.strokeStyle = "#1b5a3c"; g.stroke();                    // ink coastline
  };
  for (const c of CONT) land(c, LAND);
  for (let i = 0; i < 26; i++) { // deserts and forests: soft patches inside the landmasses
    const c = CONT[Math.floor(rnd() * CONT.length)];
    const p = c[Math.floor(rnd() * c.length)];
    g.fillStyle = rnd() > 0.5 ? DESERT : LAND2;
    g.globalAlpha = 0.35;
    g.beginPath(); g.ellipse(X(p[0]), Y(p[1]), 40 + rnd() * 90, 26 + rnd() * 56, rnd() * 3, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 1;
  }
  // Antarctica as a proper cap
  land([[-180, -70], [-120, -66], [-60, -68], [0, -70], [60, -66], [120, -68], [180, -70], [180, -90], [-180, -90]], "#eef4f8");
});


export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 900);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), grey: [0, 1, 2, 3].map((k) => cloudHD(k + 10, LOOK.grey.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
  private clouds: THREE.Mesh[] = [];
  private gasIn: THREE.Mesh; private gasOut: THREE.Mesh;
  private bub: THREE.InstancedMesh;
  private rings: THREE.Mesh[] = [];
  private station: THREE.Mesh;
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();
  private sphere = new THREE.SphereGeometry(1, 48, 32);

  constructor(_kit: Kit) {
    const R3 = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R3.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R3.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    R3.add(this.hemi, this.sun, this.sun.target);

    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.4, d = 520 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 40, Math.sin(a) * d); m.layers.set(NOINK); m.scale.set(170, 85, 1);
      this.clouds.push(m); R3.add(m);
    }

    // ---- the planet ----
    const planet = new THREE.Mesh(new THREE.SphereGeometry(R, 192, 96), twoTone(new THREE.MeshLambertMaterial({ map: planetTex() })));
    planet.position.set(0, -R, 0); planet.receiveShadow = true;
    R3.add(planet);
    // a dark backing sphere: nothing behind the horizon shows through


    // ---- the crowd: five instanced sheets of tiny people standing on the surface ----
    const geo = new THREE.PlaneGeometry(0.6, 1);
    const up = V(0, 1, 0), nrm = V(0, 0, 0), rt = V(0, 0, 0), up2 = V(0, 0, 0), m = new THREE.Matrix4();
    const per = 1400;
    for (let ti = 0; ti < 5; ti++) {
      const mat = new THREE.MeshBasicMaterial({ map: crowdTex(ti), alphaTest: 0.5, side: THREE.DoubleSide });
      const im = new THREE.InstancedMesh(geo, mat, per);
      for (let i = 0; i < per; i++) {
        const n = i + ti * per;
        const z = 0.05 + 0.95 * ((n * 0.6180339887) % 1);          // even band of latitude, no clumps
        const a = n * 2.399963 * 3;                                  // golden-angle spread around the axis
        const el = Math.asin(Math.min(1, z)) + 0.015 * (((n * 0.4142135) % 1) - 0.5);
        nrm.set(Math.cos(el) * Math.cos(a), Math.sin(el), Math.cos(el) * Math.sin(a)).normalize();
        rt.crossVectors(up, nrm); if (rt.lengthSq() < 1e-4) rt.set(1, 0, 0); rt.normalize();
        up2.crossVectors(nrm, rt).normalize();
        const h = 1.55 + 0.4 * ((n * 0.7548776662) % 1);
        // leave the polar field clear for the near cast (their cards stand upright; instanced ones would lie flat there)
        const k = z > 0.965 ? 0 : 1;
        m.makeBasis(rt.clone().multiplyScalar(0.62 * h * k), up2.clone().multiplyScalar(h * k), nrm);
        m.setPosition(nrm.x * R, nrm.y * R - R, nrm.z * R);
        im.setMatrixAt(i, m);
      }
      im.instanceMatrix.needsUpdate = true;
      im.layers.set(NOINK); im.frustumCulled = false;
      R3.add(im);
    }

    // ---- the gas: a shell that grows around the planet, plus bubbles off the crowd ----
    this.gasIn = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color("#9fd98a"), transparent: true, opacity: 0.16, depthWrite: false, side: THREE.BackSide }));
    this.gasOut = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color("#c8f0a8"), transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide }));
    for (const g of [this.gasIn, this.gasOut]) { g.position.set(0, -R, 0); g.layers.set(NOINK); g.frustumCulled = false; R3.add(g); }
    const bmat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#bdeea0"), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    this.bub = new THREE.InstancedMesh(this.sphere, bmat, 90);
    this.bub.layers.set(NOINK); this.bub.frustumCulled = false; R3.add(this.bub);

    // ---- the sonic shockwave: three flat rings running out across the field ----
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(new THREE.RingGeometry(1, 1.2, 96),
        new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff6d8"), transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      m.rotation.x = -Math.PI / 2; m.position.y = 0.06; m.layers.set(NOINK); m.frustumCulled = false;
      this.rings.push(m); R3.add(m);
    }
    // ---- the station the wave reaches: a painted card floating above the field ----
    this.station = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: stationTex(), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }));
    this.station.position.set(0, 15, -20); this.station.scale.set(13.5, 8.9, 1);
    this.station.layers.set(NOINK); this.station.frustumCulled = false; R3.add(this.station);
  }

  private shotSun(id: number, sunAz: number, sunEl: number) {
    let v = this.sunCache.get(id);
    if (v) return v;
    const c = camAt(id, SHOTS[id - 1].a + 10);
    let fx = 0, fz = 0;
    for (let f = SHOTS[id - 1].a; f < SHOTS[id - 1].b; f += 4) {
      const cc = camAt(id, f), x = cc.look[0] - cc.pos[0], z = cc.look[2] - cc.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(sunAz), el = THREE.MathUtils.degToRad(sunEl);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const s = SHOTS[id - 1], L = LIGHTS[s.light], K = LOOK[s.light];
    const c = camAt(id, f);
    // gas and sulfur, blended across shots (used by the fog, the shell and the bubbles)
    const u = Math.min(1, Math.max(0, (f - s.a) / Math.max(1, s.b - s.a)));
    let g0 = s.gas, g1 = s.gas;
    if (id > 1) g0 = SHOTS[id - 2].gas;
    if (id < SHOTS.length) g1 = SHOTS[id].gas;
    const grow = g0 + (g1 - g0) * u;
    const s0 = id > 1 ? (SHOTS[id - 2].sulfur ?? 0) : (s.sulfur ?? 0);
    const s1 = id < SHOTS.length ? (SHOTS[id].sulfur ?? 0) : (s.sulfur ?? 0);
    const sul = s0 + (s1 - s0) * u;
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.1; cam.far = 1600; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    const sunDir = this.shotSun(id, s.sunAz ?? L.az, s.sunEl ?? L.el);
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    // light rig
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.2 + 12, 14, 150);
    this.sun.position.copy(focus).addScaledVector(sunDir, 300); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 600; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // sky, fog, sun disc, clouds
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.color.lerp(FOG_SULFUR, 0.4 * sul); this.fog.near = s.fogNear ?? L.fogNear; this.fog.far = s.fogFar ?? L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden" || !!s.showSun;
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 950);
      this.sunDisc.scale.setScalar(2 * 950 * Math.tan(THREE.MathUtils.degToRad(2.2)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 950 * Math.tan(THREE.MathUtils.degToRad(22)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i];
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
    }
    (this.gasIn.material as THREE.MeshBasicMaterial).color.lerpColors(GAS_IN[0], GAS_IN[1], sul);
    (this.gasOut.material as THREE.MeshBasicMaterial).color.lerpColors(GAS_OUT[0], GAS_OUT[1], sul);
    (this.bub.material as THREE.MeshBasicMaterial).color.lerpColors(GAS_BUB[0], GAS_BUB[1], sul);
    const gs = R * (1.0 + 0.9 * grow);
    this.gasIn.scale.setScalar(gs * 0.92); this.gasOut.scale.setScalar(gs);
    (this.gasIn.material as THREE.MeshBasicMaterial).opacity = 0.12 + 0.45 * grow;
    (this.gasOut.material as THREE.MeshBasicMaterial).opacity = 0.03 + 0.14 * grow;
    (this.gasIn.material as THREE.MeshBasicMaterial).color.lerpColors(GAS_IN[0], GAS_IN[1], sul);
    (this.gasOut.material as THREE.MeshBasicMaterial).color.lerpColors(GAS_OUT[0], GAS_OUT[1], sul);
    (this.bub.material as THREE.MeshBasicMaterial).color.lerpColors(GAS_BUB[0], GAS_BUB[1], sul);
    // bubbles rising off the crowd, looping
    const t = f / FPS;
    for (let i = 0; i < 90; i++) {
      const per = 3.2 + 1.6 * ((i * 0.618) % 1);
      const ph = ((t / per) + (i * 0.37) % 1) % 1;
      const [bx, by, bz] = onGlobe(9 + 20 * ((i * 0.7548776662) % 1), i * 2.399963);
      const rise = ph * 7;
      const rad = 0.14 + 0.34 * ((i * 0.31) % 1) * (0.35 + 0.65 * grow);
      const fade = Math.sin(ph * Math.PI) * (0.35 + 0.65 * grow);
      this.m4.makeScale(rad * fade + 1e-4, rad * fade + 1e-4, rad * fade + 1e-4);
      this.m4.setPosition(bx + 1.4 * Math.sin(t * 0.9 + i) * ph, by + rise, bz + 1.4 * Math.cos(t * 0.8 + i) * ph);
      this.bub.setMatrixAt(i, this.m4);
    }
    this.bub.instanceMatrix.needsUpdate = true;
    (this.bub.material as THREE.MeshBasicMaterial).opacity = 0.10 + 0.18 * grow;
    // shockwave: three rings run out across the field, then fade (the "gelombang kejut sonik")
    const wt = id === 10 ? (f - s.a) / FPS : -1;
    this.rings.forEach((m, i) => {
      const k = wt < 0 ? 1.2 : Math.min(1.2, (wt - i * 0.45) / 3.4);
      m.visible = k > 0 && k < 1;
      if (!m.visible) return;
      m.scale.setScalar(2.5 + 46 * Math.max(0, k));
      (m.material as THREE.MeshBasicMaterial).opacity = 0.85 * Math.pow(1 - Math.max(0, k), 1.1);
    });
    // the station: only where the narration goes there, billboarded and bobbing a little
    this.station.visible = id === 10;
    this.station.quaternion.copy(cam.quaternion);
    this.station.position.y = 15 + 0.4 * Math.sin(t * 1.1);
    // cast + effect cards
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right });
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      {
        const a = this.actor(ai++);
        const [w, h, k] = p.size ?? [300, 500, 0.5];
        a.r = this.pool.req(p.key, w, h, k, p.draw);
        a.mesh.visible = true;
        a.mesh.position.set(p.x, p.y, p.z);
        a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
        a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
        a.mesh.receiveShadow = true;
        used.push(a);
      }
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(p.mul ? "mul" : p.soft ? "soft" : "hard");
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else e2.mesh.quaternion.copy(cam.quaternion);
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e2 of fused) e2.bind();
    return focus;
  }
}

