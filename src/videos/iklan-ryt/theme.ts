// Brand look for the Ry-ITSolutions ad. Dark navy ground, cyan accent, heavy display type.
// One place for colours and sizes so a still and the film can never drift apart.
export const FPS = 30;
export const W = 1080;
export const H = 1920;

// 600 frames = 20.0 s
export const TOTAL = 600;

export const C = {
  ink: "#04070d",
  navy: "#0b1220",
  navy2: "#0f172a",
  navy3: "#1e293b",
  cyan: "#38bdf8",
  cyanDim: "#0ea5e9",
  ice: "#e2e8f0",
  muted: "#94a3b8",
  white: "#ffffff",
  amber: "#fbbf24",
};

export const F = {
  display: '"ArchivoBlack", "Inter", system-ui, sans-serif',
  text: '"Inter", system-ui, sans-serif',
};

// cuts of the film, in frames
export const T = {
  hookIn: 0,
  hookOut: 44,
  mainIn: 44,
  t1: 56,
  t2: 196,
  t3: 326,
  mainOut: 470,
  kineticIn: 476,
  kineticOut: 566,
  closeIn: 566,
  end: TOTAL,
};

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
