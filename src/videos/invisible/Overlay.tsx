// Flat 2D overlays (data in 2D, never on 3D cards): the title, the beat chips and one simple chart per fact.
// Drawn in a 1080 x 1920 SVG space, so it scales with the output. Every card sits in its own shot's frame
// span (story.ts SHOTS), so a cut never clips a card in half.
import React from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { SHOTS, fadeAt, clamp01, smooth } from "./story";

const FONT = "SubFont, 'Arial Black', sans-serif";
const INK = "#1d1622";
const CREAM = "#fff6d8";
const RED = "#e2453c";

// one font for every word on screen (Archivo Black); loaded once, before the first frame
let fontAsked = false;
if (typeof document !== "undefined" && !fontAsked) {
  fontAsked = true;
  const h = delayRender("overlay font");
  new FontFace("SubFont", `url(${staticFile("fonts/ArchivoBlack-Regular.ttf")})`).load()
    .then((ff) => { (document.fonts as unknown as { add: (f: FontFace) => void }).add(ff); continueRender(h); })
    .catch(() => continueRender(h));
}

const ease = (x: number) => smooth(x);
/** 0 -> 1 pop with a small overshoot over ~9 frames */
const popK = (f: number, f0: number) => { const u = (f - f0) / 9; return u <= 0 ? 0 : u >= 1 ? 1 : u < 0.6 ? 1.1 * ease(u / 0.6) : 1.1 - 0.1 * ease((u - 0.6) / 0.4); };
const fadeOut = (f: number, f1: number, n = 8) => clamp01((f1 - f) / n);
/** the frame span of shot `id` (1-based), a few frames in from both edges */
const span = (id: number, pad = 5) => { const s = SHOTS[id - 1]; return [s.a + pad, s.b - pad] as const; };

/** big cream word with a dark ink outline, the film's on-screen voice */
const Word: React.FC<{ x: number; y: number; size: number; text: string; col?: string }> = ({ x, y, size, text, col = CREAM }) => (
  <text x={x} y={y} textAnchor="middle" fontFamily={FONT} fontSize={size} fill={col} stroke={INK} strokeWidth={size * 0.15} paintOrder="stroke" strokeLinejoin="round">{text}</text>
);

/** a cream pill with one short line, top of frame */
const Chip: React.FC<{ f: number; a: number; b: number; text: string; y?: number }> = ({ f, a, b, text, y = 300 }) => {
  if (f < a || f >= b) return null;
  const k = popK(f, a) * fadeOut(f, b);
  const w = 90 + text.length * 40;
  return (
    <g transform={`translate(540 ${y}) scale(${k})`} opacity={Math.min(1, k * 1.5)}>
      <rect x={-w / 2} y={-58} width={w} height={116} rx={58} fill={CREAM} stroke={INK} strokeWidth={10} />
      <text x={0} y={24} textAnchor="middle" fontFamily={FONT} fontSize={62} fill={INK}>{text}</text>
    </g>
  );
};

/** the hook's title: three lines, punched in one after the other, gone on the white flash */
const Title: React.FC<{ f: number }> = ({ f }) => {
  const lines: [string, number, number][] = [["KALAU", 0.02, 96], ["8 MILIAR ORANG", 0.16, 92], ["KENTUT BARENGAN?", 0.32, 80]];
  const end = SHOTS[0].b - 6;
  if (f >= end) return null;
  return (
    <g>
      {lines.map(([txt, at, size], i) => {
        const k = popK(f, Math.round(at * 30)) * fadeOut(f, end, 5);
        if (k <= 0) return null;
        return <g key={i} transform={`translate(0 ${286 + i * 112}) scale(${k})`} opacity={Math.min(1, k * 1.4)}><Word x={540} y={0} size={size} text={txt} /></g>;
      })}
    </g>
  );
};

/** the multiplication: 1 L x 8 miliar -> 8 miliar L */
const Multiply: React.FC<{ f: number }> = ({ f }) => {
  const [a, b] = span(3);
  if (f < a || f >= b) return null;
  const k = popK(f, a) * fadeOut(f, b);
  const k2 = popK(f, a + 16);
  return (
    <g transform={`translate(540 300) scale(${k})`} opacity={Math.min(1, k * 1.5)}>
      <rect x={-410} y={-100} width={820} height={108} rx={30} fill={CREAM} stroke={INK} strokeWidth={10} />
      <text x={0} y={-22} textAnchor="middle" fontFamily={FONT} fontSize={68} fill={INK}>1 L × 8 MILIAR</text>
      <g transform={`translate(0 46) scale(${k2})`} opacity={Math.min(1, k2 * 1.5)}>
        <rect x={-330} y={0} width={660} height={96} rx={26} fill={RED} stroke={INK} strokeWidth={10} />
        <text x={0} y={70} textAnchor="middle" fontFamily={FONT} fontSize={58} fill={CREAM}>= 8 MILIAR LITER</text>
      </g>
    </g>
  );
};

/** 3,200 pools: twelve little pools that fill up one after another */
const Pools: React.FC<{ f: number }> = ({ f }) => {
  const [a, b] = span(6);
  if (f < a || f >= b) return null;
  const k = popK(f, a) * fadeOut(f, b);
  const n = Math.min(12, 1 + Math.floor((f - a) / 5));
  return (
    <g transform={`translate(540 1540) scale(${k})`} opacity={k}>
      {[...Array(12)].map((_, i) => (
        <g key={i} transform={`translate(${(i % 6) * 118 - 295} ${Math.floor(i / 6) * 92})`}>
          <rect x={-46} y={-34} width={92} height={68} rx={14} fill={i < n ? "#5ab4eb" : "#e8e2d2"} stroke={INK} strokeWidth={8} />
          <path d="M -46 -10 q 23 16 46 0 q 23 -16 46 0" fill="none" stroke={i < n ? "#ffffff" : "none"} strokeWidth={6} opacity={0.8} />
        </g>
      ))}
      <text x={0} y={218} textAnchor="middle" fontFamily={FONT} fontSize={54} fill={CREAM} stroke={INK} strokeWidth={9} paintOrder="stroke" strokeLinejoin="round">3.200 KOLAM RENANG</text>
    </g>
  );
};

/** what the gas is made of: one stacked bar, a pill under each part, methane lit */
const GAS: [string, number, string][] = [["N₂ 59%", 59, "#8fb6e0"], ["H₂ 21%", 21, "#f2c94c"], ["CO₂ 9%", 9, "#e07a3a"], ["CH₄ 7%", 7, "#7cc46a"]];
const Composition: React.FC<{ f: number }> = ({ f }) => {
  const [a, b] = span(7);
  if (f < a || f >= b) return null;
  const k = popK(f, a) * fadeOut(f, b);
  const grow = ease((f - a) / 14);
  let x = -390;
  return (
    <g transform={`translate(540 1480) scale(${k})`} opacity={k}>
      <rect x={-430} y={-200} width={860} height={380} rx={36} fill={CREAM} stroke={INK} strokeWidth={10} />
      <text x={0} y={-136} textAnchor="middle" fontFamily={FONT} fontSize={54} fill={INK}>ISI KENTUT</text>
      {GAS.map(([, pct, col], i) => {
        const w = (780 * pct) / 100 * grow;
        const x0 = x; x += w;
        return <rect key={i} x={x0} y={-70} width={w} height={124} fill={col} stroke={INK} strokeWidth={6} />;
      })}
      {GAS.map(([name, pct], i) => {
        const cx = -390 + (780 * GAS.slice(0, i).reduce((s, [, p]) => s + p, 0) + (780 * pct) / 2) / 100;
        const w = 54 + name.length * 22;
        return (
          <g key={name} transform={`translate(${cx} 96)`}>
            <rect x={-w / 2} y={-26} width={w} height={52} rx={26} fill={i === 3 ? "#7cc46a" : "#ffffff"} stroke={INK} strokeWidth={6} />
            <text x={0} y={14} textAnchor="middle" fontFamily={FONT} fontSize={30} fill={INK}>{name}</text>
          </g>
        );
      })}
    </g>
  );
};

/** only a third of people carry the methane makers: three figures, one lit */
const Third: React.FC<{ f: number }> = ({ f }) => {
  const [a, b] = span(8);
  if (f < a || f >= b) return null;
  const k = popK(f, a) * fadeOut(f, b);
  return (
    <g transform={`translate(540 300) scale(${k})`} opacity={k}>
      <text x={0} y={0} textAnchor="middle" fontFamily={FONT} fontSize={56} fill={CREAM} stroke={INK} strokeWidth={10} paintOrder="stroke" strokeLinejoin="round">CUMA SEPERTIGA ORANG</text>
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${(i - 1) * 200} 140) scale(0.8)`}>
          <circle cx={0} cy={-40} r={44} fill="#ffffff" stroke={INK} strokeWidth={11} />
          <path d="M -60 80 q 60 -110 120 0" fill={i === 0 ? "#7cc46a" : "#e8e2d2"} stroke={INK} strokeWidth={11} />
          {i === 0 && <text x={0} y={58} textAnchor="middle" fontFamily={FONT} fontSize={40} fill={INK}>CH₄</text>}
        </g>
      ))}
    </g>
  );
};

/** the sound: a low waveform and its band */
const Wave: React.FC<{ f: number }> = ({ f }) => {
  const [a, b] = span(9);
  if (f < a || f >= b) return null;
  const k = popK(f, a) * fadeOut(f, b);
  const pts: string[] = [];
  for (let i = 0; i <= 48; i++) {
    const u = i / 48, x = -420 + u * 840;
    const env = Math.sin(Math.PI * u) ** 0.7;
    const y = env * 96 * Math.sin(u * Math.PI * 7 + f / 3) * (2.6 - 1.6 * u);
    pts.push(`${i ? "L" : "M"} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return (
    <g transform={`translate(540 1500) scale(${k})`} opacity={k}>
      <text x={0} y={230} textAnchor="middle" fontFamily={FONT} fontSize={96} fill={CREAM} stroke={INK} strokeWidth={16} paintOrder="stroke" strokeLinejoin="round">30–130 Hz</text>
      <path d={pts.join(" ")} fill="none" stroke={INK} strokeWidth={12} strokeLinecap="round" opacity={0.35} transform="translate(0 8)" />
      <path d={pts.join(" ")} fill="none" stroke={CREAM} strokeWidth={8} strokeLinecap="round" />
    </g>
  );
};

/** the turn: methane per year, livestock against every human fart */
const Methane: React.FC<{ f: number }> = ({ f }) => {
  const [a, b] = span(10);
  if (f < a || f >= b) return null;
  const k = popK(f, a) * fadeOut(f, b);
  const g = ease((f - a - 6) / 16);
  return (
    <g transform={`translate(540 1420) scale(${k})`} opacity={k}>
      <rect x={-430} y={-300} width={860} height={560} rx={36} fill={CREAM} stroke={INK} strokeWidth={10} />
      <text x={0} y={-236} textAnchor="middle" fontFamily={FONT} fontSize={46} fill={INK}>METANA DUNIA / TAHUN</text>
      <g transform="translate(0 170)">
        <rect x={-300} y={-280 * g} width={170} height={280 * g} fill="#7cc46a" stroke={INK} strokeWidth={8} />
        <text x={-215} y={36} textAnchor="middle" fontFamily={FONT} fontSize={32} fill={INK}>TERNAK</text>
        <text x={-215} y={-280 * g - 26} textAnchor="middle" fontFamily={FONT} fontSize={34} fill={INK}>±100 jt ton</text>
        <rect x={40} y={-12} width={170} height={12 * g} fill={RED} stroke={INK} strokeWidth={6} />
        <text x={125} y={36} textAnchor="middle" fontFamily={FONT} fontSize={32} fill={INK}>KENTUT KITA</text>
        <text x={125} y={-40} textAnchor="middle" fontFamily={FONT} fontSize={34} fill={RED} stroke={CREAM} strokeWidth={6} paintOrder="stroke" strokeLinejoin="round">hampir nol</text>
      </g>
    </g>
  );
};

const Ending: React.FC<{ f: number }> = ({ f }) => {
  const [a] = span(11, 8);
  if (f < a) return null;
  const k = popK(f, a);
  return (
    <g transform={`translate(540 1480) scale(${k})`} opacity={Math.min(1, k * 1.4)}>
      <rect x={-390} y={-86} width={780} height={172} rx={86} fill={CREAM} stroke={INK} strokeWidth={11} />
      <text x={0} y={36} textAnchor="middle" fontFamily={FONT} fontSize={72} fill={INK}>BUMI: BAIK-BAIK SAJA</text>
    </g>
  );
};

export const Overlay: React.FC = () => {
  const f = useCurrentFrame();
  const dark = fadeAt(f);
  return (
    <AbsoluteFill>
      {dark > 0 && <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 50%, rgba(10,8,16,${0.22 * dark}) 18%, rgba(10,8,16,${0.85 * dark}) 80%)` }} />}
      <svg viewBox="0 0 1080 1920" style={{ position: "absolute", width: "100%", height: "100%" }}>
        <Title f={f} />
        <Chip f={f} {...{ a: span(2)[0], b: span(2)[1] }} text="1 ORANG ≈ 1 LITER" />
        <Multiply f={f} />
        <Chip f={f} {...{ a: span(4)[0], b: span(4)[1] }} text="8 MILIAR LITER" />
        <Chip f={f} {...{ a: span(5)[0], b: span(5)[1] }} text="= 8 JUTA m³" />
        <Pools f={f} />
        <Composition f={f} />
        <Third f={f} />
        <Wave f={f} />
        <Methane f={f} />
        <Ending f={f} />
      </svg>
    </AbsoluteFill>
  );
};
/** CSS filter for the 3D layer while the world dims (the turn) */
export const sceneFilter = (f: number) => {
  const d = fadeAt(f);
  return d > 0 ? `brightness(${1 - 0.35 * d}) saturate(${1 - 0.4 * d})` : undefined;
};
