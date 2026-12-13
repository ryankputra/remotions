import React from "react";
import { AbsoluteFill, Audio, Easing, Img, interpolate, spring, staticFile, useCurrentFrame } from "remotion";
import { C, F, FPS, TOTAL, T } from "./theme";
import { useBrandFonts } from "./fonts";

/* ------------------------------------------------------------------ helpers */

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const rise = (frame: number, start: number, dur = 16): number =>
  interpolate(frame, [start, start + dur], [0, 1], { ...cl, easing: Easing.out(Easing.cubic) });

/* ------------------------------------------------------------------ backdrop */

const CARDS = [
  { x: -70, y: 120, w: 320, rot: -9, depth: 0.6, label: "CEIR", sub: "Database nasional" },
  { x: 800, y: 60, w: 360, rot: 8, depth: 0.5, label: "IMEI", sub: "15 digit" },
  { x: 40, y: 1500, w: 330, rot: 6, depth: 0.8, label: "24/7", sub: "Gateway auto-mutasi" },
  { x: 760, y: 1450, w: 300, rot: -7, depth: 0.7, label: "GARANSI", sub: "Surat digital" },
  { x: 340, y: 860, w: 420, rot: 2, depth: 1.6, label: "QRIS", sub: "GoPay" },
];

const Backdrop: React.FC<{ dim?: number }> = ({ dim = 0 }) => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ background: `linear-gradient(158deg, ${C.ink} 0%, ${C.navy} 44%, #0c1826 100%)` }}>
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(circle at 84% 12%, rgba(56,189,248,0.26) 0%, rgba(56,189,248,0) 46%)," +
            "radial-gradient(circle at 8% 78%, rgba(99,102,241,0.26) 0%, rgba(99,102,241,0) 50%)",
        }}
      />

      {/* dot grid */}
      <AbsoluteFill
        style={{
          backgroundImage: "radial-gradient(rgba(148,163,184,0.20) 1.4px, transparent 1.6px)",
          backgroundSize: "54px 54px",
          opacity: 0.5,
          maskImage: "radial-gradient(ellipse at 50% 40%, black 20%, transparent 78%)",
          WebkitMaskImage: "radial-gradient(ellipse at 50% 40%, black 20%, transparent 78%)",
        }}
      />

      {/* floating brand cards, slowly drifting */}
      {CARDS.map((c, i) => {
        const drift = Math.sin(frame / (58 + i * 13) + i) * 16;
        const sway = Math.cos(frame / (74 + i * 9) + i) * 12;
        return (
          <div
            key={c.label}
            style={{
              position: "absolute",
              left: c.x + sway,
              top: c.y + drift,
              width: c.w,
              padding: "26px 28px",
              borderRadius: 28,
              background: "rgba(15,23,42,0.55)",
              border: "1px solid rgba(56,189,248,0.16)",
              boxShadow: "0 30px 80px rgba(2,6,16,0.55)",
              transform: `rotate(${c.rot}deg) scale(${0.94 + c.depth * 0.06})`,
              filter: c.depth < 1 ? `blur(${(1 - c.depth) * 4}px)` : undefined,
              opacity: (0.16 + c.depth * 0.16) * Math.max(0, 1 - dim * 2.2),
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  background: "rgba(56,189,248,0.18)",
                  border: "1px solid rgba(56,189,248,0.35)",
                }}
              />
              <div
                style={{
                  fontFamily: F.text,
                  fontWeight: 800,
                  fontSize: 24,
                  letterSpacing: 3,
                  color: "rgba(226,232,240,0.85)",
                }}
              >
                {c.label}
              </div>
            </div>
            <div style={{ fontFamily: F.text, fontSize: 17, color: "rgba(148,163,184,0.75)", marginTop: 10 }}>
              {c.sub}
            </div>
          </div>
        );
      })}

      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 34%, rgba(2,5,12,0.88) 100%)",
        }}
      />
      {dim > 0 ? <AbsoluteFill style={{ background: `rgba(3,6,12,${dim})` }} /> : null}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ copy */

type Word = { t: string; hi?: boolean };

const Line: React.FC<{
  frame: number;
  start: number;
  end: number;
  words: Word[];
  size: number;
  stagger?: number;
}> = ({ frame, start, end, words, size, stagger = 5 }) => {
  const out = interpolate(frame, [end - 16, end], [0, 1], { ...cl, easing: Easing.in(Easing.cubic) });

  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: `0 ${size * 0.26}px`,
        alignItems: "baseline",
        transform: `translateY(${-30 * out}px)`,
        opacity: 1 - out * 0.95,
      }}
    >
      {words.map((w, i) => {
        const s = start + i * stagger;
        const p = spring({ frame: frame - s, fps: FPS, durationInFrames: 14, config: { damping: 200, mass: 0.8 } });
        const y = interpolate(p, [0, 1], [46, 0]);
        const o = interpolate(p, [0, 0.55], [0, 1]);
        return (
          <span
            key={`${w.t}-${i}`}
            style={{
              fontFamily: F.display,
              fontSize: size,
              lineHeight: 1.04,
              letterSpacing: -1,
              color: w.hi ? C.cyan : C.white,
              textShadow: w.hi ? "0 0 42px rgba(56,189,248,0.55)" : "0 12px 40px rgba(2,6,16,0.6)",
              transform: `translateY(${y}px)`,
              opacity: o,
              filter: `blur(${(1 - o) * 10}px)`,
              display: "inline-block",
            }}
          >
            {w.t}
          </span>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------------ phone */

const PhotoScroll: React.FC<{ frame: number }> = ({ frame }) => {
  // The captured strip is only the hero, so the reveal stops short of the empty band below it.
  const shift = interpolate(frame, [T.t1 + 30, T.mainOut - 10], [0, 150], {
    ...cl,
    easing: Easing.bezier(0.35, 0, 0.35, 1),
  });
  const zoom = interpolate(frame, [T.t1 + 30, T.mainOut - 10], [1, 1.05], cl);

  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: C.ink }}>
      <Img
        src={staticFile("iklan-ryt/shot-home.png")}
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: "100%",
          transform: `translateY(${-shift}px) scale(${zoom})`,
          transformOrigin: "50% 18%",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 150,
          background: "linear-gradient(to top, rgba(4,7,13,0.92), rgba(4,7,13,0))",
        }}
      />
    </div>
  );
};

const Phone: React.FC<{ frame: number; screenW: number; screenH: number }> = ({ frame, screenW, screenH }) => {
  const enter = spring({ frame: frame - (T.mainIn + 10), fps: FPS, durationInFrames: 26, config: { damping: 200, mass: 0.9 } });
  const exit = interpolate(frame, [T.mainOut - 28, T.mainOut + 6], [0, 1], { ...cl, easing: Easing.in(Easing.cubic) });
  const scale = interpolate(enter, [0, 1], [0.84, 1]) * interpolate(exit, [0, 1], [1, 0.9]);
  const rotY = interpolate(enter, [0, 1], [18, 0]);
  const rotX = interpolate(enter, [0, 1], [-7, 0]);
  const opacity = interpolate(enter, [0, 0.4], [0, 1]) * (1 - exit);
  const floatY = Math.sin(frame / 26) * 9;

  return (
    <div
      style={{
        width: screenW + 40,
        height: screenH + 40,
        borderRadius: 60,
        padding: 20,
        background: "linear-gradient(160deg, #101a2b 0%, #060a12 60%, #0c1524 100%)",
        border: "2px solid rgba(148,163,184,0.22)",
        boxShadow:
          "0 70px 150px rgba(2,6,16,0.8), 0 0 0 1px rgba(56,189,248,0.10), 0 0 110px rgba(56,189,248,0.22)",
        transform: `perspective(1600px) translateY(${floatY}px) scale(${scale}) rotateY(${rotY}deg) rotateX(${rotX}deg)`,
        opacity,
      }}
    >
      <div style={{ position: "relative", width: screenW, height: screenH, borderRadius: 42, overflow: "hidden" }}>
        <PhotoScroll frame={frame} />
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 42,
            boxShadow: "inset 0 0 0 1px rgba(148,163,184,0.18)",
            pointerEvents: "none",
          }}
        />
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ chip + pills */

const Chip: React.FC<{ frame: number; at: number; label: string }> = ({ frame, at, label }) => {
  const s = spring({ frame: frame - at, fps: FPS, durationInFrames: 16, config: { damping: 14, mass: 0.6 } });
  const pulse = 0.5 + Math.sin(frame / 12) * 0.5;

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 14,
        padding: "16px 30px 16px 20px",
        borderRadius: 999,
        background: "rgba(8,16,28,0.82)",
        border: `1.5px solid rgba(56,189,248,${0.55 + pulse * 0.3})`,
        boxShadow: `0 18px 50px rgba(2,6,16,0.6), 0 0 34px rgba(56,189,248,${0.16 + pulse * 0.16})`,
        transform: `scale(${interpolate(s, [0, 1], [0.7, 1])}) translateY(${interpolate(s, [0, 1], [-14, 0])}px)`,
        opacity: interpolate(s, [0, 0.5], [0, 1]),
      }}
    >
      <div
        style={{
          width: 34,
          height: 34,
          borderRadius: 999,
          background: "rgba(56,189,248,0.18)",
          border: "1px solid rgba(56,189,248,0.7)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24">
          <path d="M4 12.5 L9.5 18 L20 6.5" fill="none" stroke={C.cyan} strokeWidth="3" strokeLinecap="round" />
        </svg>
      </div>
      <span style={{ fontFamily: F.text, fontWeight: 700, fontSize: 30, letterSpacing: 0.2, color: C.ice }}>{label}</span>
    </div>
  );
};

const PILLS = [
  { t: "Cek IMEI", at: 148 },
  { t: "Lihat status", at: 268 },
  { t: "Ajukan buka blokir", at: 388 },
];

const Pills: React.FC<{ frame: number }> = ({ frame }) => (
  <div style={{ position: "absolute", left: 92, top: 1566, display: "flex", flexDirection: "column", gap: 10 }}>
    {PILLS.map((p, i) => {
      const s = spring({ frame: frame - p.at, fps: FPS, durationInFrames: 18, config: { damping: 18, mass: 0.7 } });
      const active = i < PILLS.length - 1 ? frame >= PILLS[i + 1].at : frame >= p.at + 10;
      const fadeOut = interpolate(frame, [T.mainOut - 12, T.mainOut + 6], [1, 0], cl);

      return (
        <div
          key={p.t}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 16,
            alignSelf: "flex-start",
            padding: "18px 30px",
            borderRadius: 999,
            background: active ? "rgba(56,189,248,0.14)" : "rgba(13,22,36,0.86)",
            border: `1.5px solid ${active ? "rgba(56,189,248,0.75)" : "rgba(148,163,184,0.22)"}`,
            boxShadow: active ? "0 0 40px rgba(56,189,248,0.22)" : "0 16px 40px rgba(2,6,16,0.5)",
            transform: `translateX(${interpolate(s, [0, 1], [-70, 0])}px) scale(${interpolate(s, [0, 1], [0.9, 1])})`,
            opacity: interpolate(s, [0, 0.35], [0, 1]) * fadeOut,
          }}
        >
          <span
            style={{
              fontFamily: F.text,
              fontWeight: 600,
              fontSize: 17,
              letterSpacing: 1.4,
              color: active ? C.cyan : "rgba(148,163,184,0.7)",
            }}
          >
            {String(i + 1).padStart(2, "0")}
          </span>
          <span style={{ fontFamily: F.text, fontWeight: 700, fontSize: 30, color: active ? C.white : "rgba(226,232,240,0.82)" }}>
            {p.t}
          </span>
        </div>
      );
    })}
  </div>
);

/* ------------------------------------------------------------------ scenes */

const Hook: React.FC<{ frame: number }> = ({ frame }) => {
  const inn = spring({ frame: frame - 2, fps: FPS, durationInFrames: 22, config: { damping: 200, mass: 0.8 } });
  const out = interpolate(frame, [T.hookOut - 10, T.hookOut + 4], [0, 1], { ...cl, easing: Easing.in(Easing.cubic) });
  const push = interpolate(frame, [0, T.hookOut], [1, 1.06], cl);
  const line = rise(frame, 10, 18);

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", transform: `scale(${push})`, opacity: 1 - out }}>
      <div style={{ transform: `translateY(${interpolate(out, [0, 1], [0, -60])}px)` }}>
        <div
          style={{
            fontFamily: F.display,
            fontSize: 176,
            lineHeight: 0.98,
            color: C.white,
            letterSpacing: -3,
            transform: `translateY(${interpolate(inn, [0, 1], [40, 0])}px)`,
            textShadow: "0 24px 60px rgba(2,6,16,0.75)",
          }}
        >
          HP
        </div>
        <div
          style={{
            fontFamily: F.display,
            fontSize: 176,
            lineHeight: 0.98,
            letterSpacing: -3,
            marginTop: 6,
            transform: `translateY(${interpolate(inn, [0, 1], [40, 0])}px)`,
          }}
        >
          <span style={{ color: C.white, textShadow: "0 24px 60px rgba(2,6,16,0.75)" }}>keblokir</span>
          <span style={{ color: C.cyan, textShadow: "0 0 60px rgba(56,189,248,0.7)" }}>?</span>
        </div>
        <div
          style={{
            marginTop: 40,
            height: 6,
            width: 320 * line,
            borderRadius: 99,
            background: `linear-gradient(90deg, ${C.cyan}, rgba(56,189,248,0))`,
            boxShadow: "0 0 30px rgba(56,189,248,0.6)",
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

const Main: React.FC<{ frame: number }> = ({ frame }) => {
  const inMain = frame >= T.mainIn && frame <= T.mainOut + 8;
  if (!inMain) return null;

  const kicker = rise(frame, T.mainIn + 2, 14);

  return (
    <AbsoluteFill style={{ opacity: interpolate(frame, [T.mainOut - 8, T.mainOut + 8], [1, 0], cl) }}>
      <div
        style={{
          position: "absolute",
          left: 88,
          top: 150,
          display: "flex",
          alignItems: "center",
          gap: 16,
          opacity: kicker,
        }}
      >
        <div style={{ width: 46, height: 4, borderRadius: 99, background: C.cyan, boxShadow: "0 0 22px rgba(56,189,248,0.8)" }} />
        <div style={{ fontFamily: F.text, fontWeight: 700, fontSize: 24, letterSpacing: 7, color: "rgba(56,189,248,0.9)" }}>
          RY-ITSOLUTIONS
        </div>
      </div>

      <div style={{ position: "absolute", left: 88, top: 208, width: 900 }}>
        {frame < T.t2 ? <Line frame={frame} start={T.t1} end={T.t2} size={104} words={[{ t: "Cek" }, { t: "IMEI", hi: true }, { t: "dulu." }]} /> : null}
        {frame >= T.t2 && frame < T.t3 ? (
          <Line frame={frame} start={T.t2} end={T.t3} size={104} words={[{ t: "Status" }, { t: "jelas.", hi: true }]} />
        ) : null}
        {frame >= T.t3 ? <Line frame={frame} start={T.t3} end={T.mainOut + 10} size={104} words={[{ t: "Bukan" }, { t: "sulap." }]} /> : null}
      </div>

      <div style={{ position: "absolute", right: 88, top: 452 }}>
        <Chip frame={frame} at={T.t1 + 54} label="Cek gratis" />
      </div>

      <div style={{ position: "absolute", left: 320, top: 596 }}>
        <Phone frame={frame} screenW={400} screenH={912} />
      </div>

      <Pills frame={frame} />
    </AbsoluteFill>
  );
};

const Kinetic: React.FC<{ frame: number }> = ({ frame }) => {
  if (frame < T.kineticIn - 6 || frame > T.kineticOut + 10) return null;

  const s = spring({ frame: frame - T.kineticIn, fps: FPS, durationInFrames: 20, config: { damping: 200, mass: 0.85 } });
  const out = interpolate(frame, [T.kineticOut - 9, T.kineticOut], [0, 1], { ...cl, easing: Easing.in(Easing.cubic) });
  const sweep = interpolate(frame, [T.kineticIn + 18, T.kineticIn + 34], [0, 1], { ...cl, easing: Easing.out(Easing.cubic) });
  const shine = interpolate(frame, [T.kineticIn + 8, T.kineticOut - 4], [-40, 140], cl);
  const pop = interpolate(s, [0, 1], [0.86, 1]);

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: 1 - out }}>
      <div style={{ position: "absolute", width: 760, height: 480, background: "rgba(56,189,248,0.13)", filter: "blur(220px)" }} />
      <div style={{ transform: `scale(${pop * interpolate(out, [0, 1], [1, 1.06])})`, textAlign: "center" }}>
        <div
          style={{
            fontFamily: F.display,
            fontSize: 168,
            lineHeight: 1.0,
            letterSpacing: -4,
            color: C.white,
            textShadow: "0 28px 70px rgba(2,6,16,0.8)",
            opacity: interpolate(s, [0, 0.4], [0, 1]),
            transform: `translateX(${interpolate(s, [0, 1], [-40, 0])}px)`,
          }}
        >
          Prosedur
        </div>
        <div style={{ position: "relative", display: "inline-block", marginTop: 2 }}>
          <div
            style={{
              fontFamily: F.display,
              fontSize: 168,
              lineHeight: 1.0,
              letterSpacing: -4,
              color: C.cyan,
              textShadow: "0 0 70px rgba(56,189,248,0.65)",
              opacity: interpolate(s, [0.15, 0.6], [0, 1]),
              transform: `translateX(${interpolate(s, [0, 1], [46, 0])}px)`,
            }}
          >
            resmi.
          </div>

          {/* light sweep across the accent word */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              overflow: "hidden",
              maskImage: "linear-gradient(105deg, transparent 40%, black 50%, transparent 60%)",
              WebkitMaskImage: "linear-gradient(105deg, transparent 40%, black 50%, transparent 60%)",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: -30,
                left: `${shine}%`,
                width: 64,
                height: 260,
                background: "rgba(255,255,255,0.38)",
                filter: "blur(12px)",
                transform: "rotate(16deg)",
              }}
            />
          </div>

          <div
            style={{
              position: "absolute",
              left: 2,
              right: 2,
              bottom: -18,
              height: 14,
              borderRadius: 99,
              background: "linear-gradient(90deg, rgba(56,189,248,0), #38bdf8, rgba(56,189,248,0))",
              transform: `scaleX(${sweep})`,
              transformOrigin: "left",
              boxShadow: "0 0 46px rgba(56,189,248,0.75)",
            }}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Closing: React.FC<{ frame: number }> = ({ frame }) => {
  if (frame < T.closeIn - 4) return null;

  const s = spring({ frame: frame - T.closeIn + 4, fps: FPS, durationInFrames: 22, config: { damping: 200, mass: 0.8 } });
  const glow = 0.6 + Math.sin((frame - T.closeIn) / 9) * 0.4;
  const zoom = interpolate(frame, [T.closeIn, TOTAL], [1, 1.03], cl);

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", transform: `scale(${zoom})` }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div
          style={{
            width: 208,
            height: 208,
            borderRadius: 52,
            overflow: "hidden",
            boxShadow: `0 30px 90px rgba(2,6,16,0.8), 0 0 ${50 + glow * 70}px rgba(56,189,248,${0.28 + glow * 0.3})`,
            border: "2px solid rgba(56,189,248,0.55)",
            transform: `scale(${interpolate(s, [0, 1], [0.82, 1])})`,
            opacity: interpolate(s, [0, 0.5], [0, 1]),
          }}
        >
          <Img src={staticFile("iklan-ryt/logo.png")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>

        <div
          style={{
            fontFamily: F.display,
            fontSize: 92,
            letterSpacing: -1,
            color: C.white,
            marginTop: 52,
            opacity: interpolate(s, [0.1, 0.7], [0, 1]),
            transform: `translateY(${interpolate(s, [0, 1], [24, 0])}px)`,
          }}
        >
          Ry-ITSolutions
        </div>

        <div
          style={{
            fontFamily: F.text,
            fontWeight: 600,
            fontSize: 44,
            letterSpacing: 0.6,
            color: C.cyan,
            marginTop: 14,
            opacity: interpolate(s, [0.25, 0.9], [0, 1]),
          }}
        >
          ry-itsolutionts.web.id
        </div>

        <div style={{ marginTop: 54, opacity: interpolate(s, [0.45, 1], [0, 1]) }}>
          <Chip frame={frame} at={T.closeIn + 8} label="Cek IMEI gratis" />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ film */

export const IklanRyt: React.FC = () => {
  const frame = useCurrentFrame();
  const ready = useBrandFonts();

  return (
    <AbsoluteFill style={{ background: C.ink, overflow: "hidden" }}>
      <Backdrop dim={interpolate(frame, [T.kineticIn - 10, T.kineticIn + 12], [0, 0.6], cl)} />

      <AbsoluteFill style={{ fontFamily: F.text, color: C.ice, opacity: ready ? 1 : 0 }}>
        <Hook frame={frame} />
        <Main frame={frame} />
        <Kinetic frame={frame} />
        <Closing frame={frame} />
      </AbsoluteFill>

      <Audio src={staticFile("iklan-ryt/music.wav")} />
    </AbsoluteFill>
  );
};
