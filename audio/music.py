# Original comic score for "What If Minum 2 Liter Air Tiap Hari?" (Bb major, 120 bpm, quarter = 0.5 s).
# Sections follow the picture: hook question | day 1 bright march | day 3 comic waddle -> proud | day 5 belly
# wobble -> jump boing | day 7 golden climb | sneeze blast + house crash | end button.
# Synthesized with instruments.py; no samples.
import numpy as np
from dsp import SR, ns, rng, pan, place, fades, dbg, make_ir, convolve_st, integrated, lp, hp
import instruments as I
import timeline as T

N = ns(T.DUR)
Q = 0.5  # quarter note

CH = {
    "Bb": dict(oom=(34, 41), pah=[53, 58, 62], hi=[58, 62, 65]),
    "F": dict(oom=(41, 36), pah=[53, 57, 60], hi=[57, 60, 65]),
    "F7": dict(oom=(41, 36), pah=[51, 57, 60], hi=[57, 60, 63]),
    "Cm": dict(oom=(36, 43), pah=[55, 60, 63], hi=[60, 63, 67]),
    "Eb": dict(oom=(39, 46), pah=[55, 58, 63], hi=[58, 63, 67]),
    "Gm": dict(oom=(43, 38), pah=[55, 58, 62], hi=[58, 62, 67]),
    "G7": dict(oom=(43, 38), pah=[53, 59, 62], hi=[59, 62, 65]),
    "Dm": dict(oom=(38, 45), pah=[53, 57, 62], hi=[57, 62, 65]),
}
F = I.m2f

# main comic theme (bar, beat, length in quarters, midi) - glock/music-box register
THEME = [
    (1, 0, 1, 70), (1, 1, .5, 74), (1, 1.5, .5, 77), (1, 2, 1, 82), (1, 3, .5, 77), (1, 3.5, .5, 74),
    (2, 0, 1, 75), (2, 1, .5, 79), (2, 1.5, .5, 82), (2, 2, 1, 86), (2, 3, 1, 82),
    (3, 0, .5, 84), (3, .5, .5, 82), (3, 1, .5, 79), (3, 1.5, .5, 77), (3, 2, 1, 75), (3, 3, .5, 72), (3, 3.5, .5, 74),
    (4, 0, 2, 70), (4, 2, .5, 67), (4, 2.5, .5, 70), (4, 3, 1, 74),
]
CHB = {1: ["Bb"] * 4, 2: ["Eb", "Eb", "F", "F"], 3: ["Dm", "Dm", "G7", "G7"], 4: ["Cm", "F7", "Bb", "Bb"]}

# where each section sits (cue sheet + level automation)
SECTIONS = [
    ("hook", 0.0, T.FLASH), ("day1", T.FLASH, T.fr(417)), ("day3", T.fr(417), T.fr(672)),
    ("day5", T.fr(672), T.fr(891)), ("jump", T.fr(891), T.fr(1002)), ("day7", T.fr(1002), T.fr(1155)),
    ("sneeze", T.fr(1155), T.fr(1275)), ("twist", T.fr(1275), T.DUR),
]


class Band:
    def __init__(self):
        self.tr = {}
        self.send = {}
        self.cues = []

    def track(self, name, send):
        if name not in self.tr:
            self.tr[name] = np.zeros((2, N))
            self.send[name] = send
        return self.tr[name]

    def add(self, name, x, t, p=0.0, g=1.0, send=0.15):
        buf = self.track(name, send)
        place(buf, pan(x, p) if np.ndim(x) == 1 else x, t, g)


R = rng(2402)


def _r():
    return rng(int(R.integers(1 << 30)))


def oompah(b, t_bar, chords, vel=0.6, every=True, pah_vel=0.4, beats=4):
    for beat in range(beats):
        c = CH[chords[beat % len(chords)]]
        t = t_bar + beat * Q
        if every or beat in (0, 2):
            m = c["oom"][beat % 2] if every else c["oom"][0]
            b.add("tuba", I.brass(F(m), 0.28, vel * (1.0 if beat in (0, 2) else 0.85), _r(), "tuba"), t, -0.1)
        if every:
            for k, m in enumerate(c["pah"]):
                b.add("pah", I.brass(F(m), 0.14, pah_vel, _r(), "horn", scoop=-12), t + Q / 2 + 0.004 * k, 0.32 - 0.12 * k)
        elif beat in (1, 3):
            for k, m in enumerate(c["pah"]):
                b.add("pah", I.brass(F(m), 0.16, pah_vel, _r(), "horn", scoop=-12), t + 0.004 * k, 0.32 - 0.12 * k)


def snare_bar(b, t_bar, vel, pat="light", steps=range(16)):
    SN = {"light": [1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0, 2, 0, 1, 1],
          "march": [3, 0, 1, 1, 2, 0, 1, 0, 3, 0, 1, 1, 2, 0, 1, 0]}
    for s in steps:
        v = SN[pat][s]
        if not v:
            continue
        t = t_bar + s * Q / 4
        vv = vel * {1: 0.5, 2: 0.9, 3: 0.95}[v] * R.uniform(0.93, 1.05)
        b.add("snare", I.snare(vv, _r()), t + R.normal(0, 0.002), 0.05)


def roll(b, t0, t1, v0, v1, accent=None, at=None):
    for t, v in I.snare_roll(t0, t1, v0, v1, _r()):
        b.add("snare", I.snare(v, _r(), dur=0.14, buzz=True), t, 0.05)
    if accent:
        at = t1 if at is None else at
        b.add("snare", I.snare(accent * 0.4, _r()), at - 0.026, 0.05)
        b.add("snare", I.snare(accent, _r()), at, 0.05)


def theme(t_bar1, bars=range(1, 5), transpose=0, late=0.0):
    ev = []
    for (b, beat, d, m) in THEME:
        if b not in bars:
            continue
        ev.append((t_bar1 + (b - 1) * 4 * Q + beat * Q + late, d * Q, m + transpose))
    return sorted(ev)


def melody(b, name, notes, vel, transpose=0, fn="glock", p=0.0, gate=0.9):
    for (t, d, m) in notes:
        m = m + transpose
        if fn == "glock":
            x = I.glock(F(m), vel * R.uniform(0.92, 1.05), _r())
        elif fn == "musicbox":
            x = I.musicbox(F(m), vel * R.uniform(0.92, 1.05), _r())
        elif fn == "vibes":
            x = I.vibes(F(m), vel * R.uniform(0.92, 1.05), _r(), dur=max(1.2, d + 0.8), damp=d + 0.35)
        elif fn == "pluck":
            x = I.pluck(F(m), vel * R.uniform(0.92, 1.05), _r(), dur=max(0.4, d + 0.3))
        b.add(name, x, t, p)


def gliss(b, name, f0, f1, t, dur, vel, p=0.0, fn="vibes"):
    """pitch slide for comic swoops (belly, boing)"""
    n = ns(dur)
    t_ = np.arange(n) / SR
    f = f0 * (f1 / f0) ** (t_ / dur) * (1 + 0.02 * np.sin(2 * np.pi * 6 * t_))
    ph = np.cumsum(2 * np.pi * f / SR)
    env = np.minimum(1, t_ / 0.02) * np.minimum(1, (dur - t_) / 0.08)
    x = np.sin(ph) * env * vel
    if fn == "vibes":
        x += 0.3 * np.sin(2 * ph) * env * vel
    b.add(name, x, t, p)


def build():
    b = Band()
    for name, send in [("tuba", 0.10), ("pah", 0.18), ("snare", 0.13), ("cymbal", 0.16), ("stab", 0.16),
                       ("timpani", 0.18), ("pad", 0.25), ("vibes", 0.26), ("musicbox", 0.26), ("glock", 0.22),
                       ("pluck", 0.18), ("triangle", 0.25), ("boing", 0.15), ("swell", 0.2)]:
        b.track(name, send)

    # ============ HOOK 0 - 6.4: curious question, pizzicato + music-box motif rising, roll into the flash
    b.add("pad", I.pad([F(46), F(53), F(58), F(62)], 3.0, 0.30, _r(), att=0.8, rel=1.2), 0.0, 0.0)
    hook = [(0.5, Q, 58), (1.0, Q, 62), (1.5, Q, 65), (2.0, Q, 70), (2.5, Q, 74), (3.0, Q, 77)]
    melody(b, "musicbox", hook, 0.5, 0, "musicbox", 0.0)
    melody(b, "glock", hook, 0.32, 12, "glock", -0.35)
    for k, m in enumerate([46, 53, 46, 53]):
        b.add("pluck", I.pluck(F(m), 0.5, _r(), dur=0.5), 0.5 + k * 0.5, -0.05)
    b.add("triangle", I.triangle(0.22, _r()), 4.0, 0.3)
    for k, m in enumerate([82, 81, 82, 84]):   # the question turns up at the end (Bb -> F# neighbour)
        b.add("musicbox", I.musicbox(F(m), 0.42 + 0.05 * k, _r()), 4.5 + 0.35 * k, 0.0)
    roll(b, 4.8, 6.3, 0.2, 0.5)
    b.cues.append((0.0, "hook: curious pizzicato + music-box motif climbing, question turn at 4.5, snare roll into the flash"))
    hook_cut = np.ones(N)
    a, z = ns(T.FLASH - 0.03), ns(T.FLASH + 0.015)
    hook_cut[a:z] = np.linspace(1, 0, z - a)
    hook_cut[z:] = 0
    for k in b.tr:
        b.tr[k] *= hook_cut[None, :]
    for m in [46, 53, 58, 62, 65]:
        b.add("stab", I.brass(F(m), 0.2, 0.75, _r(), "stab", scoop=-15), T.FLASH, (m - 56) / 20)
    b.add("glock", I.glock(F(94), 0.55, _r()), T.FLASH, -0.35)
    b.add("cymbal", I.cymbal(0.35, _r(), dur=1.0), T.FLASH, 0.0)
    b.cues.append((T.FLASH, "Bb button + light cymbal on the white flash, band cut"))

    # ============ DAY 1 6.4 - 13.9: bright little march, theme A1-A2, glock + pluck, tuba on 1/3
    s0 = 6.5
    a12 = theme(s0, bars=[1, 2])
    melody(b, "glock", a12, 0.45, 12, "glock", -0.35)
    melody(b, "musicbox", a12, 0.3, 0, "musicbox", 0.0)
    for bar in (1, 2):
        tb = s0 + (bar - 1) * 2.0
        oompah(b, tb, CHB[bar], 0.5, False, 0.32)
        snare_bar(b, tb, 0.34, "light")
    b.cues.append((s0, "day 1: bright march, theme A1-A2, glock + music box, tuba on 1/3, light snare"))
    # halfway: a lift under 'kulit lembab'
    a34 = theme(s0 + 4.0, bars=[3, 4])
    melody(b, "glock", a34, 0.42, 12, "glock", -0.35)
    melody(b, "pluck", a34, 0.42, -24, "pluck", 0.1)
    for bar in (3, 4):
        tb = s0 + (bar - 1) * 2.0
        oompah(b, tb, CHB[bar], 0.56, True, 0.36)
        snare_bar(b, tb, 0.4, "light")
    b.add("cymbal", I.cymbal(0.3, _r()), s0 + 4.0, 0.0)
    # 12.0-13.9: 'metabolisme berjalan lancar' - busy little run
    for k, m in enumerate([74, 77, 79, 82, 84, 86, 89, 91]):
        b.add("glock", I.glock(F(m), 0.34, _r()), 12.1 + 0.12 * k, -0.3)
    for k, m in enumerate([46, 50, 53, 57, 58, 53, 50, 46]):
        b.add("pluck", I.pluck(F(m), 0.4, _r(), dur=0.35), 12.1 + 0.12 * k, 0.05)
    roll(b, 13.3, 13.85, 0.18, 0.4)

    # ============ DAY 3 13.9 - 22.4: comic waddle (toilet trips), then proud at 'bertenaga'
    w0 = 14.0
    waddle = [(0, .5, 51), (.5, .25, 51), (.75, .25, 46), (1.0, .5, 53), (1.5, .5, 46),
              (2.0, .5, 51), (2.5, .25, 51), (2.75, .25, 46), (3.0, .5, 55), (3.5, .5, 50)]
    for rep in range(3):
        tb = w0 + rep * 2.0
        for (bt, d, m) in waddle:
            b.add("pluck", I.pluck(F(m), 0.62, _r(), dur=d + 0.25), tb + bt, -0.05)
    for rep in range(3):
        tb = w0 + rep * 2.0
        for k in range(4):
            b.add("musicbox", I.musicbox(F(70 + [0, 3, 7, 3][k]), 0.36, _r()), tb + k * 0.5 + 0.25, 0.15)
        snare_bar(b, tb, 0.3, "light", steps=range(8))
    b.add("pad", I.pad([F(51), F(55), F(58)], 6.0, 0.22, _r(), att=1.0, rel=1.5), 14.0, 0.0)
    b.cues.append((w0, "day 3: comic waddle (walking bass + tip-toe music box), 3 x 2 s, light snare"))
    # 18.92 'kamar mandi' -> 20.0: rubbery slide, then ready
    gliss(b, "boing", F(58), F(65), 18.95, 0.5, 0.35, 0.2)
    # proud brass at 21.4-22.2 ('bertenaga')
    for m in [46, 53, 58, 62]:
        b.add("stab", I.brass(F(m), 0.25, 0.8, _r(), "stab", scoop=-10), 21.4, (m - 56) / 20)
    b.add("timpani", I.timpani(F(46), 0.7, _r()), 21.4, -0.1)
    b.add("cymbal", I.cymbal(0.3, _r(), dur=1.0), 21.4, 0.0)
    b.cues.append((21.4, "proud brass + timpani + cymbal on 'badan terasa super ingat dan bertenaga'"))

    # ============ DAY 5 22.4 - 33.4: belly wobble
    b0 = 22.5
    b.add("pad", I.pad([F(46), F(50), F(53), F(57)], 5.5, 0.28, _r(), att=0.6, rel=1.0), b0, 0.0)
    # wobbling tuba ostinato, half-step neighbour, growing
    wob = 0
    tm = b0
    i = 0
    while tm < 28.6:
        m = [34, 35, 34, 33][i % 4]
        b.add("tuba", I.brass(F(m), 0.22, 0.5 + 0.02 * i, _r(), "tuba", scoop=-8), tm, -0.1)
        b.add("vibes", I.vibes(F(m + 24), 0.25, _r(), dur=0.9, damp=0.3), tm + 0.25, 0.2)
        tm += 0.5
        i += 1
    b.cues.append((b0, "day 5: wobbling tuba ostinato + vibes, pad; the belly grows"))
    # 27.4 'perut' -> big belly swell gliss
    gliss(b, "boing", F(41), F(34), 27.4, 0.7, 0.55, -0.1, fn="plain")
    b.add("timpani", I.timpani(F(34), 0.8, _r()), 27.45, -0.1)
    # 28.7 'galon' -> pop
    b.add("musicbox", I.musicbox(F(82), 0.5, _r()), 28.7, 0.1)
    b.add("musicbox", I.musicbox(F(86), 0.4, _r()), 28.95, 0.1)
    # 30.48 'lompat' -> boing + landing
    gliss(b, "boing", F(46), F(70), 30.5, 0.35, 0.6, 0.0)
    b.add("timpani", I.timpani(F(41), 0.8, _r()), 30.9, -0.1)
    b.add("snare", I.snare(0.7, _r()), 30.9, 0.05)
    # 31.92 'kocok' -> sloshing triplets
    for k in range(9):
        b.add("vibes", I.vibes(F(58 + (k % 3) * 2), 0.3, _r(), dur=0.4, damp=0.15), 31.95 + 0.11 * k, 0.15)
        b.add("tuba", I.brass(F(34 + (k % 2) * 5), 0.12, 0.4, _r(), "tuba"), 31.95 + 0.11 * k, -0.1)
    # 33.1-33.4: big wobble settling, roll into golden
    roll(b, 32.9, 33.35, 0.25, 0.5)

    # ============ DAY 7 33.4 - 38.5: golden climb
    g0 = 33.5
    b.add("pad", I.pad([F(46), F(53), F(58), F(62), F(65)], 4.2, 0.34, _r(), att=1.2, rel=1.2), g0, 0.0)
    climb = [(34.0, 70), (34.5, 74), (35.0, 77), (35.5, 82)]
    for (t0c, m) in climb:
        b.add("harp" if False else "pluck", I.pluck(F(m), 0.55, _r(), dur=0.8), t0c, -0.05)
        b.add("glock", I.glock(F(m + 12), 0.3, _r()), t0c + 0.06, -0.3)
    # dewa 35.82: grand bell + brass
    for m in [46, 53, 58, 62, 65]:
        b.add("stab", I.brass(F(m), 0.5, 0.7, _r(), "stab", scoop=-8), 35.82, (m - 56) / 22)
    b.add("timpani", I.timpani(F(46), 0.8, _r(), dur=2.5), 35.82, -0.1)
    b.add("cymbal", I.cymbal(0.35, _r(), dur=1.6), 35.82, 0.0)
    b.add("glock", I.glock(F(94), 0.6, _r(), dur=2.2), 35.82, -0.35)
    # 36.9-38.5 'bersin' inhale: rising swell + roll
    b.add("swell", _swell(1.5, _r(), 300, 5000), 36.95, 0.0)
    roll(b, 37.0, 38.45, 0.2, 0.7)
    b.cues.append((g0, "day 7: golden pad + climbing pluck/glock, big bell + brass on 'tingkat dewa', inhale swell into the sneeze"))

    # ============ SNEEZE 38.5 - 42.5: the blast
    spl = 39.4
    b.add("cymbal", I.cymbal(0.6, _r(), dur=2.0), spl, 0.0)
    b.add("timpani", I.timpani(F(34), 1.0, _r(), dur=2.8), spl, -0.1)
    for m in [34, 41, 46, 53]:
        b.add("stab", I.brass(F(m), 0.35, 0.85, _r(), "stab", scoop=-20), spl, (m - 56) / 20)
    whoosh = _swell(0.7, _r(), 8000, 300)
    b.add("swell", whoosh, spl - 0.35, 0.0, 0.8)
    b.add("boing", gliss_mono(F(70), F(30), 0.9, _r()), spl, 0.0)
    # chaos 39.6-42.5: splatter ticks
    rr = rng(3940)
    tm = spl + 0.15
    while tm < 42.4:
        b.add("musicbox", I.musicbox(F(int(rr.integers(70, 90))), rr.uniform(0.15, 0.3), rr), tm, rr.uniform(-0.7, 0.7))
        tm += rr.exponential(0.22)
    b.cues.append((spl, "sneeze blast: cymbal + timpani + brass + spray ticks"))

    # ============ TWIST 42.5 - 44.6: the neighbour's house caves in (42.84-43.64), deadpan end button
    b.add("timpani", I.timpani(F(29), 0.9, _r(), dur=2.0), 42.84, 0.0)
    b.add("snare", I.snare(0.8, _r()), 42.84, 0.05)
    cr = _crumble(0.9, rng(4284))
    b.add("boing", cr, 42.86, 0.0)
    b.add("glock", I.glock(F(70), 0.5, _r()), 43.7, -0.2)
    b.add("glock", I.glock(F(65), 0.45, _r()), 44.0, -0.2)
    b.add("triangle", I.triangle(0.3, _r()), 44.3, 0.3)
    b.cues.append((42.84, "the house caves in: timpani + crumble; deadpan two-note end button"))
    end = np.ones(N)
    a = ns(44.25)
    end[a:] = np.linspace(1, 0, N - a) ** 1.5
    for k in b.tr:
        b.tr[k] *= end[None, :]
    return b


# ---------------------------------------------------------------- little helpers
def _swell(dur, r, f0, f1):
    n = ns(dur)
    t = np.arange(n) / SR
    nz = r.standard_normal(n)
    env = (t / dur) ** 2
    # one time-varying spectral band sweep (STFT), instead of re-filtering the whole buffer per segment
    from dsp import shape
    f = f0 * (f1 / f0) ** (t / dur)
    ft = lambda Tt: np.interp(Tt, t, f)
    out = shape(nz, lambda Tt, Fq: np.exp(-0.5 * (np.log2(np.maximum(Fq[:, None], 20) / ft(Tt)[None, :]) / 0.5) ** 2), 1024, 256)
    return out * env / (np.std(out) + 1e-9) * 0.5


def gliss_mono(f0, f1, dur, r):
    n = ns(dur)
    t = np.arange(n) / SR
    f = f0 * (f1 / f0) ** (t / dur) * (1 + 0.03 * np.sin(2 * np.pi * 9 * t))
    ph = np.cumsum(2 * np.pi * f / SR)
    env = np.minimum(1, t / 0.01) * np.minimum(1, (dur - t) / 0.05) * np.exp(-t / (dur * 0.7))
    return np.sin(ph) * env


def _crumble(dur, r):
    n = ns(dur)
    y = np.zeros(n)
    for k in range(26):
        tm = r.uniform(0, dur * 0.85)
        L = ns(r.uniform(0.04, 0.12))
        if ns(tm) + L >= n:
            continue
        tl = np.arange(L) / SR
        tone = r.uniform(90, 400)
        x = np.exp(-tl / 0.02) * np.sin(2 * np.pi * tone * tl) * r.uniform(0.2, 1.0)
        x += lp(r.standard_normal(L), 1500) * np.exp(-tl / 0.01) * 0.3
        y[ns(tm): ns(tm) + L] += x
    thud = np.exp(-np.arange(n) / SR / 0.15) * np.sin(2 * np.pi * 40 * np.arange(n) / SR) * 2.0
    return fades(y + thud, 0.001, 0.2)


TARGET = {"tuba": -2.0, "pah": -7.0, "snare": -6.0, "cymbal": -11.0, "stab": -3.5, "timpani": -5.5, "pad": -4.0,
          "vibes": -3.0, "musicbox": -3.5, "glock": -6.5, "pluck": -4.5, "triangle": -14.0, "boing": -4.0, "swell": -6.0}


def render(b, ref=-20.0):
    hall = make_ir(1.3, 7, pre=0.018, hf=1.4)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))
    levels = {}
    for k, x in b.tr.items():
        if not np.any(x):
            continue
        L = integrated(x)
        g = dbg(ref + TARGET.get(k, -6) - L)
        levels[k] = (round(L, 1), round(ref + TARGET.get(k, -6), 1))
        x = x * g
        b.tr[k] = x
        dry += x
        wet += b.send[k] * x
    out = dry + 0.6 * convolve_st(wet.mean(0), hall)
    out = hp(out, 30, 2)
    return out, levels