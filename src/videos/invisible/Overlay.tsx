// Flat 2D overlays (data in 2D, never on 3D cards): the title, the beat chips and one simple chart per fact.
// Drawn in a 1080 x 1920 SVG space, so it scales with the output.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { W, FPS, fadeAt, clamp01, smooth } from "./story";

const FONT = "SubFont, 'Arial Black', sans-serif";
const INK = "#1d1622";
const CREAM = "#fff6d8";
const ease = (x: number) => smooth(x);
/** 0 -> 1 pop with a small overshoot over ~9 frames */
const popK = (f: number, f0: number) => { const u = (f - f0) / 9; return u <= 0 ? 0 : u >= 1 ? 1 : u < 0.6 ? 1.1 * ease(u / 0.6) : 1.1 - 0.1 * ease((u - 0.6) / 0.4); };
const fadeOut = (f: number, f1: number, n = 8) => clamp01((f1 - f) / n);
const F = (s: number) => Math.round(s * FPS);

/** big cream word with a dark ink outline, the film's on-screen voice */
const Word: React.FC<{ x: number; y: number; size: number; text: string; col?: string }> = ({ x, y, size, text, col = CREAM }) => (
  <text x={x} y={y} textAnchor="middle" fontFamily={FONT} fontSize={size} fill={col} stroke={INK} strokeWidth={size * 0.17} paintOrder="stroke" strokeLinejoin="round">{text}</text>
);

const Chip: React.FC<{ f: number; a: number; b: number; text: string; col?: string; y?: number }> = ({ f, a, b, text, col = CREAM, y = 300 }) => {
  if (f < a || f >= b) return null;
  const k = popK(f, a) * fadeOut(f, b);
  const w = Math.max(360, 60 + text.length * 40);
  return (
    <g transform={`translate(540 ${y}) scale(${k})`} opacity={Math.min(1, k * 1.5)}>
      <rect x={-w / 2} y={-62} width={w} height={124} rx={62} fill={col} stroke={INK} strokeWidth={10} />
      <text x={0} y={28} textAnchor="middle" fontFamily={FONT} fontSize={74} fill={INK}>{text}</text>
    </g>
  );
};

/** the hook's title: three lines, punched in one after the other */
const Title: React.FC<{ f: number }> = ({ f }) => {
  const lines: [string, number, number][] = [["KALAU", 0.0, 92], ["8 MILIAR ORANG", 0.18, 104], ["KENTUT BARENGAN?", 0.36, 96]];
  if (f >= F(W.flash + 0.05)) return null;
  return (
    <g>
      {lines.map(([txt, at, size], i) => {
        const k = popK(f, F(at)) * (1 - fadeOut(f, F(W.flash + 0.05), 5));
        if (k <= 0) return null;
        return <g key={i} transform={`translate(0 ${330 + i * 118}) scale(${k})`} opacity={Math.min(1, k * 1.4)}><Word x={540} y={0} size={size} text={txt} /></g>;
      })}
    </g>
  );
};

/** the multiplication: 1 L x 8 miliar -> 8 miliar L */
const Multiply: React.FC<{ f: number }> = ({ f }) => {
  const a = F(W.miliar), b = F(W.hitung);
  if (f < a || f >= b) return null;
  const k = popK(f, a) * fadeOut(f, b);
  return (
    <g transform={`translate(540 380) scale(${k})`} opacity={k}>
      <rect x={-400} y={-96} width={800} height={192} rx={48} fill={CREAM} stroke={INK} strokeWidth={10} />
      <text x={0} y={34} textAnchor="middle" fontFamily={FONT} fontSize={86} fill={INK}>1 L × 8 MILIAR</text>
      <text x={0} y={150} textAnchor="middle" fontFamily={FONT} fontSize={62} fill="#e2453c" stroke={INK} strokeWidth={10} paintOrder="stroke" strokeLinejoin="round">= 8 MILIAR LITER</text>
    </g>
  );
};

/** 3,200 pools: a row of little pool icons that fill up one after another */
const Pools: React.FC<{ f: number }> = ({ f }) => {
  const a = F(W.kolam), b = F(W.campur);
  if (f < a || f >= b) return null;
  const k = popK(f, a) * fadeOut(f, b);
  const n = Math.min(12, 1 + Math.floor((f - a) / 5));
  return (
    <g transform={`translate(540 1620) scale(${k})`} opacity={k}>
      {[...Array(12)].map((_, i) => (
        <g key={i} transform={`translate(${(i % 6) * 118 - 295} ${Math.floor(i / 6) * 92})`}>
          <rect x={-46} y={-34} width={92} height={68} rx={14} fill={i < n ? "#5ab4eb" : "#e8e2d2"} stroke={INK} strokeWidth={8} />
          <path d={`M -46 -10 q 23 16 46 0 q 23 -16 46 0`} fill="none" stroke={i < n ? "#ffffff" : "none"} strokeWidth={6} opacity={0.8} />
        </g>
      ))}
      <text x={0} y={220} textAnchor="middle" fontFamily={FONT} fontSize={54} fill={CREAM} stroke={INK} strokeWidth={9} paintOrder="stroke" strokeLinejoin="round">3.200 KOLAM RENANG</text>
    </g>
  );
};

/** what the gas is made of: one stacked bar, five segments, only the four big ones labelled */
const GAS: [string, number, string][] = [["N₂", 59, "#8fb6e0"], ["H₂", 21, "#f2c94c"], ["CO₂", 9, "#e07a3a"], ["CH₄", 7, "#7cc46a"], ["", 4, "#b8b0c0"]];
const Composition: React.FC<{ f: number }> = ({ f }) => {
  const a = F(W.campur), b = F(W.sepertiga);
  if (f < a || f >= b) return null;
  const k = popK(f, a) * fadeOut(f, b);
  const grow = ease((f - a) / 14);
  let x = -420;
  return (
    <g transform={`translate(540 1500) scale(${k})`} opacity={k}>
      <text x={0} y={-96} textAnchor="middle" fontFamily={FONT} fontSize={58} fill={CREAM} stroke={INK} strokeWidth={10} paintOrder="stroke" strokeLinejoin="round">ISI KENTUT</text>
      {GAS.map(([name, pct, col], i) => {
        const w = (840 * pct) / 100 * grow;
        const x0 = x; x += w;
        return (
          <g key={i}>
            <rect x={x0} y={-52} width={w} height={104} fill={col} stroke={INK} strokeWidth={7} />
            {name && w > 46 && <text x={x0 + w / 2} y={16} textAnchor="middle" fontFamily={FONT} fontSize={38} fill={INK}>{name}</text>}
            {name && w > 46 && <text x={x0 + w / 2} y={-64} textAnchor="middle" fontFamily={FONT} fontSize={34} fill={CREAM} stroke={INK} strokeWidth={7} paintOrder="stroke">{pct}%</text>}
          </g>
        );
      })}
    </g>
  );
};

/** only a third of people carry the methane makers: three figures, one lit */
const Third: React.FC<{ f: number }> = ({ f }) => {
  const a = F(W.sepertiga), b = F(W.hz);
  if (f < a || f >= b) return null;
  const k = popK(f, a) * fadeOut(f, b);
  return (
    <g transform={`translate(540 1560) scale(${k})`} opacity={k}>
      <text x={0} y={-190} textAnchor="middle" fontFamily={FONT} fontSize={60} fill={CREAM} stroke={INK} strokeWidth={10} paintOrder="stroke" strokeLinejoin="round">CUMA SEPERTIGA ORANG</text>
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${(i - 1) * 240} 0)`}>
          <circle cx={0} cy={-40} r={44} fill="#ffffff" stroke={INK} strokeWidth={9} />
          <path d="M -60 80 q 60 -110 120 0" fill={i === 0 ? "#7cc46a" : "#e8e2d2"} stroke={INK} strokeWidth={9} />
          {i === 0 && <text x={0} y={58} textAnchor="middle" fontFamily={FONT} fontSize={34} fill={INK}>CH₄</text>}
        </g>
      ))}
    </g>
  );
};

/** the sound: a low waveform and its band */
const Wave: React.FC<{ f: number }> = ({ f }) => {
  const a = F(W.hz), b = F(W.turn);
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
  const a = F(W.turn), b = F(W.aman);
  if (f < a || f >= b) return null;
  const k = popK(f, a + 4) * fadeOut(f, b);
  const g = ease((f - a - 4) / 16);
  const bar = (x: number, h: number, col: string, label: string, num: string) => (
    <g>
      <rect x={x} y={-h} width={170} height={h * g} fill={col} stroke={INK} strokeWidth={8} />
      <text x={x + 85} y={40} textAnchor="middle" fontFamily={FONT} fontSize={34} fill={INK}>{label}</text>
      <text x={x + 85} y={-h - 26} textAnchor="middle" fontFamily={FONT} fontSize={40} fill={CREAM} stroke={INK} strokeWidth={8} paintOrder="stroke" strokeLinejoin="round">{num}</text>
    </g>
  );
  return (
    <g transform={`translate(540 1660) scale(${k})`} opacity={k}>
      <text x={0} y={-380} textAnchor="middle" fontFamily={FONT} fontSize={52} fill={CREAM} stroke={INK} strokeWidth={9} paintOrder="stroke" strokeLinejoin="round">METANA DUNIA / TAHUN</text>
      {bar(-230, 300, "#7cc46a", "TERNAK", "±100 jt ton")}
      {bar(60, 6, "#e2453c", "KENTUT KITA", "kecil")}
    </g>
  );
};

const Ending: React.FC<{ f: number }> = ({ f }) => {
  const a = F(W.aman);
  if (f < a) return null;
  const k = popK(f, a + 2);
  return (
    <g transform={`translate(540 1560) scale(${k})`} opacity={Math.min(1, k * 1.4)}>
      <rect x={-390} y={-86} width={780} height={172} rx={86} fill={CREAM} stroke={INK} strokeWidth={11} />
      <text x={0} y={40} textAnchor="middle" fontFamily={FONT} fontSize={82} fill={INK}>BUMI: BAIK-BAIK SAJA</text>
    </g>
  );
};

export const Overlay: React.FC = () => {
  const f = useCurrentFrame();
  const dark = fadeAt(f);
  return (
    <AbsoluteFill>
      {dark > 0 && <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 40%, rgba(10,8,16,${0.3 * dark}) 20%, rgba(10,8,16,${0.9 * dark}) 78%)` }} />}
      <svg viewBox="0 0 1080 1920" style={{ position: "absolute", width: "100%", height: "100%" }}>
        <Title f={f} />
        <Chip f={f} a={F(W.satu)} b={F(W.flash) - 4} text="1 ORANG ≈ 1 LITER" />
        <Multiply f={f} />
        <Chip f={f} a={F(W.hitung)} b={F(W.juta) - 3} text="8 MILIAR LITER" />
        <Chip f={f} a={F(W.juta)} b={F(W.kolam) - 3} text="= 8 JUTA m³" />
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
  return d > 0 ? `brightness(${1 - 0.4 * d}) saturate(${1 - 0.45 * d})` : undefined;
};
