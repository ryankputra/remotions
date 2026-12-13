// Original score for the Ry-ITSolutions ad (no third-party audio, no licence questions).
// 20.0 s, 44.1 kHz mono 16-bit. Re-run after changing it:  node scripts/iklan-ryt-audio.mjs
import fs from "node:fs";
import path from "node:path";

const SR = 44100;
const DUR = 20;
const N = SR * DUR;
const out = new Float32Array(N);

const T = {
  mainIn: 44 / 30, // 1.467 s
  kinetic: 470 / 30, // 15.667 s
  logo: 572 / 30, // 19.067 s
};

const CUT = { a: T.mainIn, b: T.kinetic, c: T.logo };

/* ---------------------------------------------------------------- primitives */

const at = (t) => Math.round(t * SR);

const put = (t0, dur, fn) => {
  const s = at(t0);
  const n = at(dur);
  for (let i = 0; i < n; i++) {
    const k = s + i;
    if (k >= 0 && k < N) out[k] += fn(i / SR, i / n);
  }
};

const noise = () => Math.random() * 2 - 1;

// one-pole low pass, state kept per voice
const lp = (cut) => {
  let y = 0;
  const a = Math.min(1, (2 * Math.PI * cut) / SR);
  return (x) => (y += a * (x - y));
};

/* ---------------------------------------------------------------- instruments */

const kick = (t, gain = 0.5) =>
  put(t, 0.34, (u) => {
    const f = 92 * Math.exp(-u * 34) + 42;
    const e = Math.exp(-u * 9);
    return Math.sin(2 * Math.PI * f * u) * e * gain;
  });

const subBoom = (t, gain = 0.55) =>
  put(t, 1.1, (u) => {
    const f = 60 * Math.exp(-u * 3) + 34;
    return Math.sin(2 * Math.PI * f * u) * Math.exp(-u * 3.2) * gain;
  });

const hat = (t, gain = 0.08) => {
  const hp = lp(7000);
  let prev = 0;
  put(t, 0.07, (u) => {
    const w = noise();
    const e = hp(w) - prev;
    prev = hp(w);
    return e * Math.exp(-u * 70) * gain;
  });
};

const snare = (t, gain = 0.16) => {
  const hp = lp(2400);
  put(t, 0.22, (u) => {
    const body = Math.sin(2 * Math.PI * 190 * u) * Math.exp(-u * 26);
    return (hp(noise()) * Math.exp(-u * 16) + body * 0.6) * gain;
  });
};

const bass = (t, f, dur, gain = 0.24) =>
  put(t, dur, (u, p) => {
    const e = Math.min(1, u / 0.012) * Math.exp(-u * 2.6) * (1 - Math.pow(p, 6));
    return (Math.sin(2 * Math.PI * f * u) + 0.28 * Math.sin(4 * Math.PI * f * u)) * e * gain;
  });

const pad = (t, f, dur, gain = 0.1) => {
  const det = [-0.004, 0, 0.005];
  put(t, dur, (u, p) => {
    const env = Math.min(1, u / 0.45) * (0.75 + 0.25 * Math.exp(-u * 0.6)) * (1 - Math.pow(p, 4));
    let v = 0;
    for (const d of det) {
      v += Math.sin(2 * Math.PI * f * (1 + d) * u);
      v += 0.34 * Math.sin(2 * Math.PI * f * 2 * (1 + d) * u + 0.7);
    }
    return (v / det.length / 1.34) * env * gain;
  });
};

const riser = (t, dur, gain = 0.16) => {
  const hp = lp(900);
  put(t, dur, (u, p) => {
    const e = Math.pow(p, 2.2);
    const tone = Math.sin(2 * Math.PI * (180 + 1300 * p * p) * u);
    return (hp(noise()) * 0.9 + tone * 0.4) * e * gain;
  });
};

const impact = (t, gain = 0.5) => {
  put(t, 0.6, (u) => Math.sin(2 * Math.PI * (150 * Math.exp(-u * 8) + 48) * u) * Math.exp(-u * 6) * gain);
  snare(t, gain * 0.5);
};

/* ---------------------------------------------------------------- arrangement */

// chords (A minor colour): Am, F, C, G
const CHORDS = [
  { root: 55.0, tones: [220.0, 261.63, 329.63] }, // Am
  { root: 43.65, tones: [174.61, 220.0, 261.63] }, // F
  { root: 65.41, tones: [261.63, 329.63, 392.0] }, // C
  { root: 49.0, tones: [196.0, 246.94, 293.66] }, // G
];

// 0 -> first hit: a quiet riser and a breath
riser(0.05, CUT.a - 0.05, 0.12);
subBoom(CUT.a, 0.45);
impact(CUT.a, 0.4);

// groove: 120 bpm (0.5 s per beat), chord every 2 s
const beat = 0.5;
let bar = 0;
for (let t = CUT.a; t < CUT.b - 0.02; t += 2) {
  const ch = CHORDS[bar % CHORDS.length];
  pad(t, ch.tones[0], 2.1, 0.085);
  pad(t, ch.tones[1], 2.1, 0.05);
  pad(t, ch.tones[2], 2.1, 0.045);
  bass(t, ch.root, 1.9, 0.22);
  bar++;
}

for (let t = CUT.a; t < CUT.b - 0.02; t += beat) {
  kick(t, 0.42);
  hat(t + beat / 2, 0.075);
  hat(t + beat / 4, 0.03);
  if (t > CUT.a + 6 && Math.round((t - CUT.a) / beat) % 4 === 2) snare(t, 0.13);
}

// build into the kinetic card
riser(CUT.b - 1.6, 1.6, 0.2);
for (let i = 0; i < 8; i++) snare(CUT.b - 0.8 + i * 0.095, 0.07 + i * 0.014);

// kinetic: drums out, wide chord and a low pulse
impact(CUT.b, 0.34);
subBoom(CUT.b, 0.3);
pad(CUT.b, 220.0, 2.3, 0.2);
pad(CUT.b, 164.81, 2.3, 0.12);
pad(CUT.b, 329.63, 2.3, 0.09);
// a slow heartbeat keeps the act alive instead of dropping to silence
for (const t of [CUT.b, CUT.b + 1, CUT.b + 2]) {
  kick(t, 0.24);
  hat(t + 0.5, 0.05);
  bass(t, 55.0, 0.9, 0.18);
}

// logo hit
riser(CUT.c - 0.5, 0.5, 0.22);
impact(CUT.c, 0.5);
subBoom(CUT.c, 0.55);
pad(CUT.c, 261.63, 1.2, 0.14);
pad(CUT.c, 392.0, 1.2, 0.08);
pad(CUT.c, 523.25, 1.2, 0.05);

/* ---------------------------------------------------------------- master */

let peak = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR;
  let v = Math.tanh(out[i] * 1.15) * 0.9;
  const fadeIn = Math.min(1, t / 0.02);
  const fadeOut = Math.min(1, (DUR - t) / 0.35);
  v *= fadeIn * fadeOut;
  out[i] = v;
  peak = Math.max(peak, Math.abs(v));
}
const norm = peak > 0 ? 0.89 / peak : 1;

const pcm = Buffer.alloc(N * 2);
for (let i = 0; i < N; i++) {
  const s = Math.max(-1, Math.min(1, out[i] * norm));
  pcm.writeInt16LE(Math.round(s * 32767), i * 2);
}

const header = Buffer.alloc(44);
header.write("RIFF", 0);
header.writeUInt32LE(36 + pcm.length, 4);
header.write("WAVE", 8);
header.write("fmt ", 12);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20);
header.writeUInt16LE(1, 22);
header.writeUInt32LE(SR, 24);
header.writeUInt32LE(SR * 2, 28);
header.writeUInt16LE(2, 32);
header.writeUInt16LE(16, 34);
header.write("data", 36);
header.writeUInt32LE(pcm.length, 40);

const dest = path.join(process.cwd(), "public", "iklan-ryt", "music.wav");
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, Buffer.concat([header, pcm]));
console.log(`wrote ${dest} (${(pcm.length / 1024 / 1024).toFixed(2)} MB, peak ${(peak * norm).toFixed(2)})`);
