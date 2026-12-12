// Flat 2D overlays (data in 2D, never on 3D cards): the title, one line per beat and one simple diagram per fact.
// Drawn in a 1080 x 1920 SVG space, so it scales with the output. Every card sits in its own shot's frame
// span (story.ts SHOTS), so a cut never clips a card in half.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { SUBFONT_TTF } from "./font";
import { SHOTS, fadeAt, clamp01, smooth } from "./story";

const FONT = "SubFont, 'Arial Black', sans-serif";
const INK = "#1d1622";
const CREAM = "#fff6d8";
const RED = "#e2453c";

// one font for every word on screen (Archivo Black), inlined as a data URI. FontFace.load() never settles in
// render mode on this machine (and on the runner: delayRender timed out and every block died at ~frame 20), so the
// family is declared in a plain CSS rule instead: no promise, nothing to wait for.
const fontAsked = false as boolean;
if (typeof document !== "undefined" && !fontAsked) {
  const st = document.createElement("style");
  st.textContent = `@font-face{font-family:SubFont;src:url(${SUBFONT_TTF}) format("truetype");font-display:block}`;
  document.head.appendChild(st);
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
const Chip: React.FC<{ f: number; a: number; b: number; text: string; y?: number; size?: number }> = ({ f, a, b, text, y = 300, size = 62 }) => {
  if (f < a || f >= b) return null;
  const k = popK(f, a) * fadeOut(f, b);
  const w = 90 + text.length * size * 0.82;
  return (
    <g transform={`translate(540 ${y}) scale(${k})`} opacity={Math.min(1, k * 1.5)}>
      <rect x={-w / 2} y={-58} width={w} height={116} rx={58} fill={CREAM} stroke={INK} strokeWidth={10} />
      <text x={0} y={24} textAnchor="middle" fontFamily={FONT} fontSize={size} fill={INK}>{text}</text>
    </g>
  );
};

/** a cream panel with a dark ink outline, bottom of frame */
const Panel: React.FC<{ f: number; a: number; b: number; y: number; h: number; children: React.ReactNode }> = ({ f, a, b, y, h, children }) => {
  if (f < a || f >= b) return null;
  const k = popK(f, a) * fadeOut(f, b);
  return (
    <g transform={`translate(540 ${y}) scale(${k})`} opacity={k}>
      <rect x={-430} y={-h / 2} width={860} height={h} rx={36} fill={CREAM} stroke={INK} strokeWidth={10} />
      {children}
    </g>
  );
};

/** the hook: "apa jadinya kalo 8 miliar manusia kentut barengan" */
const Title: React.FC<{ f: number }> = ({ f }) => {
  const lines: [string, number, number][] = [["APA", 0.02, 96], ["JADINYA?", 0.12, 96], ["8 MILIAR ORANG", 0.42, 88], ["KENTUT BARENGAN?", 0.62, 78]];
  const end = SHOTS[0].b - 6;
  if (f >= end) return null;
  return (
    <g>
      {lines.map(([txt, at, size], i) => {
        const k = popK(f, Math.round(at * 30)) * fadeOut(f, end, 5);
        if (k <= 0) return null;
        return <g key={i} transform={`translate(0 ${252 + i * 100}) scale(${k})`} opacity={Math.min(1, k * 1.4)}><Word x={540} y={0} size={size} text={txt} /></g>;
      })}
    </g>
  );
};

/** half a litre a day, times everybody: one card, two lines */
const Multiply: React.FC<{ f: number }> = ({ f }) => {
  const [a, b] = span(4);
  if (f < a || f >= b) return null;
  const k = popK(f, a) * fadeOut(f, b);
  const k2 = popK(f, a + 22);
  return (
    <g transform={`translate(540 300) scale(${k})`} opacity={Math.min(1, k * 1.5)}>
      <rect x={-410} y={-100} width={820} height={108} rx={30} fill={CREAM} stroke={INK} strokeWidth={10} />
      <text x={0} y={-22} textAnchor="middle" fontFamily={FONT} fontSize={64} fill={INK}>8 MILIAR × ½ LITER</text>
      <g transform={`translate(0 46) scale(${k2})`} opacity={Math.min(1, k2 * 1.5)}>
        <rect x={-330} y={0} width={660} height={96} rx={26} fill={RED} stroke={INK} strokeWidth={10} />
        <text x={0} y={70} textAnchor="middle" fontFamily={FONT} fontSize={54} fill={CREAM}>= 4 MILIAR LITER</text>
      </g>
    </g>
  );
};

/** the pressure of the blast: a dial whose needle slams into the red */
const Pressure: React.FC<{ f: number }> = ({ f }) => {
  const [a, b] = span(6);
  if (f < a || f >= b) return null;
  const k = popK(f, a) * fadeOut(f, b);
  const u = ease(clamp01((f - a - 6) / 24));
  const cx = 0, cy = 60, r = 210;
  const ang = 180 + 180 * u;                      // left (rest) -> right (pinned in the red)
  const at = (deg: number, rr: number) => [cx + rr * Math.cos((deg * Math.PI) / 180), cy + rr * Math.sin((deg * Math.PI) / 180)];
  const arc = (a0: number, a1: number, rr: number) => {
    const [x0, y0] = at(a0, rr), [x1, y1] = at(a1, rr);
    return `M ${x0} ${y0} A ${rr} ${rr} 0 0 1 ${x1} ${y1}`;
  };
  return (
    <g transform={`translate(540 1580) scale(${k})`} opacity={k}>
      <rect x={-430} y={-260} width={860} height={430} rx={36} fill={CREAM} stroke={INK} strokeWidth={10} />
      <text x={0} y={-176} textAnchor="middle" fontFamily={FONT} fontSize={50} fill={INK}>TEKANAN UDARA</text>
      <path d={arc(180, 360, r)} fill="none" stroke={INK} strokeWidth={16} strokeLinecap="round" opacity={0.25} />
      <path d={arc(330, 360, r)} fill="none" stroke={RED} strokeWidth={26} strokeLinecap="round" />
      {Array.from({ length: 11 }, (_, i) => {
        const [x0, y0] = at(180 + i * 18, r - 40), [x1, y1] = at(180 + i * 18, r - 12);
        return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} stroke={INK} strokeWidth={8} strokeLinecap="round" />;
      })}
      <g transform={`rotate(${ang} ${cx} ${cy})`}>
        <line x1={cx} y1={cy} x2={cx + r - 30} y2={cy} stroke={INK} strokeWidth={16} strokeLinecap="round" />
        <line x1={cx} y1={cy} x2={cx + r - 30} y2={cy} stroke={RED} strokeWidth={8} strokeLinecap="round" />
      </g>
      <circle cx={cx} cy={cy} r={26} fill={INK} />
      <text x={0} y={150} textAnchor="middle" fontFamily={FONT} fontSize={52} fill={RED} stroke={CREAM} strokeWidth={8} paintOrder="stroke" strokeLinejoin="round">MELONJAK!</text>
    </g>
  );
};

/** trees down, windows crack: two little pictograms, one per thing the narrator names */
const Damage: React.FC<{ f: number }> = ({ f }) => {
  const [a, b] = span(7);
  if (f < a || f >= b) return null;
  const k = popK(f, a) * fadeOut(f, b);
  const lean = 8 + 26 * ease(clamp01((f - a - 6) / 22));   // the tree goes over as he says it
  const crack = clamp01((f - a - 26) / 10);                // the glass breaks on "kaca pecah"
  return (
    <g transform={`translate(540 1520) scale(${k})`} opacity={k}>
      <rect x={-430} y={-235} width={860} height={450} rx={36} fill={CREAM} stroke={INK} strokeWidth={10} />
      <g transform="translate(-215 -6) scale(0.86)">
        <g transform={`rotate(${lean})`}>
          <rect x={-17} y={-60} width={34} height={170} rx={8} fill="#a9773f" stroke={INK} strokeWidth={9} />
          <circle cx={0} cy={-120} r={74} fill="#7cc46a" stroke={INK} strokeWidth={9} />
          <circle cx={-58} cy={-70} r={50} fill="#6ab45e" stroke={INK} strokeWidth={9} />
          <circle cx={58} cy={-74} r={52} fill="#8dd478" stroke={INK} strokeWidth={9} />
        </g>
        <text x={0} y={186} textAnchor="middle" fontFamily={FONT} fontSize={40} fill={INK}>POHON TUMBANG</text>
      </g>
      <g transform="translate(215 -6) scale(0.86)">
        <rect x={-92} y={-130} width={184} height={220} rx={12} fill="#cfe3f2" stroke={INK} strokeWidth={10} />
        <path d="M 0 -130 V 90 M -92 -20 H 92" stroke={INK} strokeWidth={8} fill="none" />
        {crack > 0 && (
          <g opacity={crack}>
            <path d="M -70 -110 L -18 -56 L -52 -6 L 4 44 L -22 96" fill="none" stroke={INK} strokeWidth={11} strokeLinejoin="round" />
            <path d="M 30 -120 L 62 -58 L 26 -18 L 70 34" fill="none" stroke={INK} strokeWidth={11} strokeLinejoin="round" />
            <path d="M -18 -56 L 30 12 M 62 -58 L 26 -18" fill="none" stroke={INK} strokeWidth={8} opacity={0.8} />
          </g>
        )}
        <text x={0} y={186} textAnchor="middle" fontFamily={FONT} fontSize={40} fill={INK}>KACA PECAH</text>
      </g>
    </g>
  );
};

/** the smell: three stink waves and how long it stays */
const Stink: React.FC<{ f: number }> = ({ f }) => {
  const [a, b] = span(8);
  if (f < a || f >= b) return null;
  const k = popK(f, a) * fadeOut(f, b);
  return (
    <g transform={`translate(540 340) scale(${k})`} opacity={k}>
      <rect x={-370} y={-76} width={740} height={152} rx={34} fill={CREAM} stroke={INK} strokeWidth={10} />
      <text x={0} y={24} textAnchor="middle" fontFamily={FONT} fontSize={58} fill={INK}>BAU BELERANG</text>
      {[0, 1, 2].map((i) => {
        const d = Math.sin(f / 6 + i) * 10;
        return <path key={i} d={`M ${-330 + i * 44} ${60 + d} q 22 -30 44 0`} fill="none" stroke="#c9a227" strokeWidth={10} strokeLinecap="round" opacity={0.9} />;
      })}
      <text x={0} y={190} textAnchor="middle" fontFamily={FONT} fontSize={60} fill={CREAM} stroke={INK} strokeWidth={12} paintOrder="stroke" strokeLinejoin="round">BERMINGGU-MINGGU</text>
    </g>
  );
};

/** the worst of it: the gas is mass now */
const Worse: React.FC<{ f: number }> = ({ f }) => {
  const [a, b] = span(9);
  if (f < a || f >= b) return null;
  const k = popK(f, a) * fadeOut(f, b);
  return (
    <g transform={`translate(540 318) scale(${k})`} opacity={Math.min(1, k * 1.4)}>
      <Word x={0} y={0} size={66} text="LEBIH PARAH LAGI" />
    </g>
  );
};

/** the sonic shockwave reaching the station */
const Sonic: React.FC<{ f: number }> = ({ f }) => {
  const [a, b] = span(10);
  if (f < a || f >= b) return null;
  const k = popK(f, a) * fadeOut(f, b);
  const k2 = popK(f, a + 40) * fadeOut(f, b);
  return (
    <g>
      <Chip f={f} a={a} b={b} text="GELOMBANG KEJUT SONIK" y={300} size={54} />
      {k2 > 0 && (
        <g transform={`translate(540 1560) scale(${k2})`} opacity={Math.min(1, k2 * 1.4)}>
          <rect x={-420} y={-70} width={840} height={140} rx={70} fill={CREAM} stroke={INK} strokeWidth={10} />
          <text x={0} y={20} textAnchor="middle" fontFamily={FONT} fontSize={44} fill={INK}>SAMPAI STASIUN LUAR ANGKASA</text>
        </g>
      )}
      <path d={`M 540 ${260} L 540 180`} stroke={CREAM} strokeWidth={12} strokeLinecap="round" opacity={Math.min(1, k * 1.5)} />
    </g>
  );
};

/** follow */
const Follow: React.FC<{ f: number }> = ({ f }) => {
  const [a, b] = span(11, 8);
  if (f < a || f >= b) return null;
  const k = popK(f, a) * fadeOut(f, b);
  return (
    <g transform={`translate(540 1440) scale(${k})`} opacity={Math.min(1, k * 1.4)}>
      <rect x={-330} y={-96} width={660} height={192} rx={96} fill={RED} stroke={INK} strokeWidth={12} />
      <text x={0} y={40} textAnchor="middle" fontFamily={FONT} fontSize={92} fill={CREAM} stroke={INK} strokeWidth={14} paintOrder="stroke" strokeLinejoin="round">FOLLOW</text>
      {[0, 1, 2].map((i) => <circle key={i} cx={-232 + i * 232} cy={120} r={7} fill={CREAM} opacity={0.85} />)}
    </g>
  );
};

/** comment: who in your friend group gave the most */
const Comments: React.FC<{ f: number }> = ({ f }) => {
  const [a] = span(12, 8);
  if (f < a) return null;
  const k = popK(f, a);
  return (
    <g transform={`translate(540 1460) scale(${k})`} opacity={Math.min(1, k * 1.4)}>
      <rect x={-430} y={-190} width={860} height={380} rx={36} fill={CREAM} stroke={INK} strokeWidth={10} />
      <g>
        <path d="M -330 -120 h 150 a 22 22 0 0 1 22 22 v 56 a 22 22 0 0 1 -22 22 h -110 l -34 30 v -30 h -6 a 22 22 0 0 1 -22 -22 v -56 a 22 22 0 0 1 22 -22 z" fill="#8fc6e8" stroke={INK} strokeWidth={9} />
        <path d="M 190 -120 h 130 a 22 22 0 0 1 22 22 v 44 a 22 22 0 0 1 -22 22 h -18 v 30 l -32 -30 h -80 a 22 22 0 0 1 -22 -22 v -44 a 22 22 0 0 1 22 -22 z" fill="#f2c94c" stroke={INK} strokeWidth={9} />
        {[0, 1].map((i) => <circle key={i} cx={-232 + i * 62} cy={-75} r={9} fill={INK} />)}
      </g>
      <text x={0} y={40} textAnchor="middle" fontFamily={FONT} fontSize={64} fill={INK}>KOMEN DONG:</text>
      <text x={0} y={124} textAnchor="middle" fontFamily={FONT} fontSize={46} fill={RED}>SIAPA YANG PALING BESAR?</text>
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
        <Chip f={f} {...{ a: span(2)[0], b: span(2)[1] }} text="DETIK YANG SAMA" />
        <Chip f={f} {...{ a: span(3)[0], b: span(3)[1] }} text="½ LITER SEHARI" />
        <Multiply f={f} />
        <Chip f={f} {...{ a: span(5)[0], b: span(5)[1] }} text="4 JUTA TON" y={320} size={76} />
        <Pressure f={f} />
        <Damage f={f} />
        <Stink f={f} />
        <Worse f={f} />
        <Sonic f={f} />
        <Follow f={f} />
        <Comments f={f} />
      </svg>
    </AbsoluteFill>
  );
};
/** CSS filter for the 3D layer while the world dims (the turn) */
export const sceneFilter = (f: number) => {
  const d = fadeAt(f);
  return d > 0 ? `brightness(${1 - 0.35 * d}) saturate(${1 - 0.4 * d})` : undefined;
};
