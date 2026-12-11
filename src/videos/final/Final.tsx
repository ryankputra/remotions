// Finishing pass for an episode: the rendered 3D episode (picture + mixed sound) + word-timed subtitles on top, then the
// outro clip. Subtitle style from the skill's style bible: 1-3 words at a time, white bold sans with a black
// outline, lower-middle, hard swap per chunk (a 3-frame pop-in). Timings come from the episode's words.json.
import React from "react";
import { AbsoluteFill, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig, continueRender, delayRender } from "remotion";

export type Word = { text: string; start: number; end: number };
export type Chunk = { text: string; a: number; b: number }; // frames

const FPS = 30;
const fontHandle = { done: false };
export const loadFont = () => {
  if (fontHandle.done || typeof document === "undefined") return;
  fontHandle.done = true;
  const h = delayRender("subtitle font");
  const f = new FontFace("SubFont", `url(${staticFile("fonts/ArchivoBlack-Regular.ttf")})`);
  f.load().then((ff) => { (document.fonts as unknown as { add: (f: FontFace) => void }).add(ff); continueRender(h); }).catch(() => continueRender(h));
};

/** words -> chunks of up to 3 words / 16 characters, breaking after punctuation; each shows until the next starts */
export const chunk = (words: Word[], endFrame: number): Chunk[] => {
  const groups: Word[][] = [];
  let cur: Word[] = [];
  for (const w of words) {
    const len = cur.reduce((n, x) => n + x.text.length + 1, 0) + w.text.length;
    if (cur.length && (cur.length >= 3 || len > 16)) { groups.push(cur); cur = []; }
    cur.push(w);
    if (/[.,?!;:]$/.test(w.text)) { groups.push(cur); cur = []; }
  }
  if (cur.length) groups.push(cur);
  const clean = (s: string) => s.replace(/[.,;:]+$/, "");
  return groups.map((g, i) => {
    const a = Math.round(g[0].start * FPS) - 1;
    const next = groups[i + 1] ? Math.round(groups[i + 1][0].start * FPS) - 1 : endFrame;
    const b = Math.min(next, Math.round(g[g.length - 1].end * FPS) + 12);
    return { text: g.map((w) => clean(w.text)).join(" "), a: Math.max(0, a), b };
  });
};

export const Subtitles: React.FC<{ chunks: Chunk[]; width: number }> = ({ chunks, width }) => {
  loadFont();
  const f = useCurrentFrame();
  const { height } = useVideoConfig();
  const c = chunks.find((x) => f >= x.a && f < x.b);
  if (!c) return null;
  const land = width > height; // 16:9 long-form: smaller words, lower third
  const k = land ? (height / 1080) * 0.66 : width / 1080, pop = [1.12, 1.05, 1.0][Math.min(2, f - c.a)] ?? 1;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center" }}>
      <div style={{
        position: "absolute", top: land ? "86%" : "76%", width: land ? "70%" : "88%", textAlign: "center", transform: `translateY(-50%) scale(${pop})`,
        fontFamily: "SubFont, 'Arial Black', sans-serif", fontSize: 98 * k, lineHeight: 1.05, color: "#ffffff",
        WebkitTextStroke: `${16 * k}px #111015`, paintOrder: "stroke fill", letterSpacing: 1 * k,
        textShadow: `0 ${6 * k}px ${0}px rgba(0,0,0,0.35)`,
      }}>{c.text}</div>
    </AbsoluteFill>
  );
};

export const isLand = (w: number) => w === 2560 || w === 1920;
export type FinalProps = { main: string; mainFrames: number; outro: string; outroFrames: number; words: Word[]; width: number };
export const Final: React.FC<FinalProps> = ({ main, mainFrames, outro, outroFrames, words, width }) => {
  const chunks = React.useMemo(() => chunk(words, mainFrames), [words, mainFrames]);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Sequence durationInFrames={mainFrames}>
        <OffthreadVideo src={staticFile(main)} />
        <Subtitles chunks={chunks} width={width} />
      </Sequence>
      <Sequence from={mainFrames} durationInFrames={outroFrames}>
        <OffthreadVideo src={staticFile(outro)} style={{ width: "100%", height: "100%", objectFit: "cover", filter: isLand(width) ? "blur(40px) brightness(0.55)" : undefined }} />
        {isLand(width) && <OffthreadVideo src={staticFile(outro)} muted style={{ position: "absolute", width: "100%", height: "100%", objectFit: "contain" }} />}
      </Sequence>
    </AbsoluteFill>
  );
};
