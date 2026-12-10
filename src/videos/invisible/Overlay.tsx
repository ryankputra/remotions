// Flat 2D overlays (data in 2D, never on 3D cards): day chips, the hook's "7 HARI" calendar, simple data cards,
// plus the "world dims" darkening. Drawn in a 1080 x 1920 SVG space (scales with output).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { W, FPS, fadeAt, clamp01, smooth } from "./story";

const FONT = "SubFont, 'Arial Black', sans-serif";
const INK = "#1d1622";
const ease = (x: number) => smooth(x);
/** 0 -> 1 pop with a small overshoot over ~9 frames */
const popK = (f: number, f0: number) => { const u = (f - f0) / 9; return u <= 0 ? 0 : u >= 1 ? 1 : u < 0.6 ? 1.1 * ease(u / 0.6) : 1.1 - 0.1 * ease((u - 0.6) / 0.4); };
const fadeOut = (f: number, f1: number, n = 8) => clamp01((f1 - f) / n);
const F = (s: number) => Math.round(s * FPS);

const Chip: React.FC<{ f: number; a: number; b: number; text: string; col?: string }> = ({ f, a, b, text, col = "#fff6d8" }) => {
  if (f < a || f >= b) return null;
  const k = popK(f, a) * fadeOut(f, b);
  return (
    <g transform={`translate(540 300) scale(${k})`} opacity={Math.min(1, k * 1.5)}>
      <rect x={-190} y={-62} width={380} height={124} rx={62} fill={col} stroke={INK} strokeWidth={10} />
      <text x={0} y={26} textAnchor="middle" fontFamily={FONT} fontSize={74} fill={INK}>{text}</text>
    </g>
  );
};

/** the hook's "WHAT IF?" label at the top of the frame */
const WhatIf: React.FC<{ f: number }> = ({ f }) => {
  const a = F(0.25), b = F(6.4);
  if (f < a || f >= b) return null;
  const k = popK(f, a);
  return (
    <g transform={`translate(540 330) scale(${k})`} opacity={Math.min(1, k * 1.5)}>
      <text x={0} y={0} textAnchor="middle" fontFamily={FONT} fontSize={118} fill="#fff6d8" stroke={INK} strokeWidth={22} paintOrder="stroke" strokeLinejoin="round">WHAT IF?</text>
    </g>
  );
};

/** the hook's giant "?" that pops after "disiplin minum 2 liter" */
const BigQ: React.FC<{ f: number }> = ({ f }) => {
  const a = F(W.disiplin), b = F(6.4);
  if (f < a || f >= b) return null;
  const k = popK(f, a);
  const spin = 0.35 * Math.sin((f - a) / 10);
  return (
    <g transform={`translate(540 1250) rotate(${spin * 57}) scale(${k})`} opacity={Math.min(1, k * 1.5)}>
      <text x={0} y={0} textAnchor="middle" fontFamily={FONT} fontSize={520} fill="#ffffff" stroke={INK} strokeWidth={26} paintOrder="stroke" strokeLinejoin="round">?</text>
    </g>
  );
};

/** the hook's "7 HARI" calendar that pops on "seminggu penuh" */
const Calendar: React.FC<{ f: number }> = ({ f }) => {
  const a = F(W.minggu), b = F(6.4);
  if (f < a || f >= b) return null;
  const k = popK(f, a);
  return (
    <g transform={`translate(540 650) scale(${k})`} opacity={Math.min(1, k * 1.5)}>
      <rect x={-150} y={-110} width={300} height={230} rx={26} fill="#fbf7ee" stroke={INK} strokeWidth={12} />
      <rect x={-150} y={-110} width={300} height={80} rx={26} fill="#e2453c" stroke={INK} strokeWidth={12} />
      <rect x={-150} y={-60} width={300} height={30} fill="#e2453c" stroke="none" />
      <text x={0} y={-22} textAnchor="middle" fontFamily={FONT} fontSize={58} fill="#ffffff" stroke={INK} strokeWidth={10} paintOrder="stroke" strokeLinejoin="round">7 HARI</text>
      {[...Array(7)].map((_, i) => {
        const on = f >= a + 6 + i * 4;
        return <g key={i}><rect x={-122 + (i % 4) * 62} y={0 + Math.floor(i / 4) * 64} width={52} height={52} rx={10} fill={on ? "#7cc4e8" : "#efe8d8"} stroke={INK} strokeWidth={6} />
          {on && <path d={`M ${-112 + (i % 4) * 62} ${26 + Math.floor(i / 4) * 64} l 11 12 l 20 -26`} fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />}</g>;
      })}
    </g>
  );
};

/** small flat data card: title + one number/line that lands on a word */
const DataCard: React.FC<{ f: number; a: number; b: number; x: number; y: number; title: string; body: string; col: string }> = ({ f, a, b, x, y, title, body, col }) => {
  if (f < a || f >= b) return null;
  const k = popK(f, a) * fadeOut(f, b, 10);
  return (
    <g transform={`translate(${x} ${y}) scale(${0.92 + 0.08 * k})`} opacity={k}>
      <rect x={-200} y={-88} width={400} height={176} rx={34} fill="#fbf7ee" stroke={INK} strokeWidth={10} />
      <rect x={-200} y={-88} width={400} height={22} rx={11} fill={col} />
      <text x={0} y={-14} textAnchor="middle" fontFamily={FONT} fontSize={38} fill={INK}>{title}</text>
      <text x={0} y={52} textAnchor="middle" fontFamily={FONT} fontSize={44} fill={col} stroke={INK} strokeWidth={8} paintOrder="stroke" strokeLinejoin="round">{body}</text>
    </g>
  );
};

/** a water level gauge that climbs from Day 1 to Day 7 (right edge) */
const Gauge: React.FC<{ f: number }> = ({ f }) => {
  const a = F(W.day1) - 4, b = F(44.2);
  if (f < a || f >= b) return null;
  const k = ease((f - a) / 8) * clamp01((b - f) / 8);
  const level = clamp01((f - a) / (b - a));
  const x = 950, y0 = 1000, h = 640;
  const ticks = [W.day1, W.day3, W.day5, W.day7].map((w) => (w - a / FPS) / ((b - a) / FPS));
  return (
    <g opacity={k}>
      <rect x={x - 44} y={y0} width={88} height={h} rx={40} fill="#eaf4fa" stroke={INK} strokeWidth={9} />
      <rect x={x - 34} y={y0 + h - 10 - (h - 20) * level} width={68} height={(h - 20) * level} rx={30} fill="#5ab4eb" />
      {ticks.map((u, i) => u >= 0 && u <= 1 ? (
        <g key={i}>
          <line x1={x - 58} y1={y0 + h - 10 - (h - 20) * u} x2={x + 58} y2={y0 + h - 10 - (h - 20) * u} stroke={INK} strokeWidth={5} opacity={0.6} />
          <text x={x + 74} y={y0 + h - 4 - (h - 20) * u} fontFamily={FONT} fontSize={30} fill={INK} opacity={0.85}>{["1", "3", "5", "7"][i]}</text>
        </g>
      ) : null)}
      <text x={x} y={y0 - 18} textAnchor="middle" fontFamily={FONT} fontSize={30} fill={INK}>HARI</text>
    </g>
  );
};

/** the belly measurement card during day 5 (the gallon comparison) */
const Belly: React.FC<{ f: number }> = ({ f }) => {
  const a = F(W.galon), b = F(W.lompat) + 4;
  if (f < a || f >= b) return null;
  const k = ease((f - a) / 8) * fadeOut(f, b);
  const gr = ease((f - a) / 20);
  return (
    <g opacity={k} transform="translate(330 1620)">
      <rect x={-230} y={-120} width={460} height={240} rx={38} fill="#fbf7ee" stroke={INK} strokeWidth={10} />
      <text x={0} y={-66} textAnchor="middle" fontFamily={FONT} fontSize={36} fill={INK}>perut kamu</text>
      <g transform="translate(-90 50)">
        <ellipse cx={0} cy={0} rx={62 + 14 * gr} ry={52 + 18 * gr} fill="#f2b8a0" stroke={INK} strokeWidth={8} />
      </g>
      <text x={60} y={-4} textAnchor="middle" fontFamily={FONT} fontSize={52} fill="#2f8a8a" stroke={INK} strokeWidth={8} paintOrder="stroke" strokeLinejoin="round">≈ galon</text>
      <text x={60} y={52} textAnchor="middle" fontFamily={FONT} fontSize={32} fill={INK}>isi ulang</text>
    </g>
  );
};

export const Overlay: React.FC = () => {
  const f = useCurrentFrame();
  const dark = fadeAt(f);
  return (
    <AbsoluteFill>
      {dark > 0 && <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 45%, rgba(10,8,16,${0.35 * dark}) 20%, rgba(10,8,16,${0.92 * dark}) 75%)` }} />}
      <svg viewBox="0 0 1080 1920" style={{ position: "absolute", width: "100%", height: "100%" }}>
        <WhatIf f={f} />
        <BigQ f={f} />
        <Calendar f={f} />
        <Chip f={f} a={F(W.day1) - 3} b={F(W.kulit) - 6} text="HARI 1" />
        <Chip f={f} a={F(W.day3) - 3} b={F(W.racun) + 40} text="HARI 3" />
        <Chip f={f} a={F(W.day5) - 3} b={F(W.kapasitas) + 40} text="HARI 5" />
        <Chip f={f} a={F(W.day7) - 3} b={F(W.dewa) + 40} text="HARI 7" col="#ffe9c4" />
        <Gauge f={f} />
        <Belly f={f} />
        <DataCard f={f} a={F(W.fokus)} b={F(W.day3) - 6} x={290} y={1600} title="fokus" body="↑" col="#7cc4e8" />
        <DataCard f={f} a={F(W.mandi)} b={F(W.bertenaga) + 30} x={790} y={1600} title="ke kamar mandi" body="× sering" col="#e07a3a" />
        <DataCard f={f} a={F(W.kocok)} b={F(W.day7) - 6} x={330} y={1600} title="suara di badan" body="kocok-kocok" col="#2f8a8a" />
        <DataCard f={f} a={F(W.dewa)} b={F(W.bersin) - 4} x={540} y={1640} title="cairan" body="tingkat dewa" col="#f2b632" />
        <DataCard f={f} a={F(W.fire)} b={F(W.bobol) + 20} x={540} y={1640} title="tekanan" body="selang pemadam!" col="#e2453c" />
      </svg>
    </AbsoluteFill>
  );
};
/** CSS filter for the 3D layer while the world fades */
export const sceneFilter = (f: number) => {
  const d = fadeAt(f);
  return d > 0 ? `brightness(${1 - 0.55 * d}) saturate(${1 - 0.7 * d}) blur(${(d * 7).toFixed(2)}px)` : undefined;
};
