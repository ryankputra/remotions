# Every sound effect + ambience bed of the water short as a cue list timed to the picture (timeline.py),
# rendered into one stereo SFX stem. Each EVENT has a naive level (LU under the voice) and is placed
# SFX_DB = -6 dB under it; ambience BEDS (integrated) are not reduced.
import math
import numpy as np
from dsp import (SR, ns, tt, rng, dbg, lp, hp, bp, peq, pan, st, place, fades, widen, make_ir, convolve_st,
                 momentary_max, integrated, colored, smooth_noise, modal, phase)
import sfx_gen as G
import timeline as T

N = ns(T.DUR)
SFX_DB = -6.0


class Cue:
    def __init__(self, t, name, desc, gen, naive, kind="event", p=0.0, extra=0.0, lpf=None, send=0.12, group=None, cut=None):
        self.t, self.name, self.desc, self.gen, self.naive = t, name, desc, gen, naive
        self.kind, self.p, self.extra, self.lpf, self.send, self.cut = kind, p, extra, lpf, send, cut
        self.group = group or name
        self.applied = naive + (SFX_DB if kind == "event" else 0.0) + extra
        self.measured = None


def mixm(a, b, bg=1.0):
    """a + b, mono or stereo mixed, zero-padded to the longest (mono stays mono)"""
    a, b = np.asarray(a, float), np.asarray(b, float)
    if a.ndim == 2:
        a = a.mean(0)
    if b.ndim == 2:
        b = b.mean(0) * bg
    n = max(len(a), len(b))
    y = np.zeros(n)
    y[: len(a)] += a
    y[: len(b)] += b
    return y


def _m(x):
    return np.asarray(x, float).mean(0) if np.ndim(x) == 2 else np.asarray(x, float)


# ================================================================ new little generators for this story
def gulp(r, n_=3, pitch=1.0):
    """swallowing gulps: low 'glug' blips with a wet resonance"""
    out = np.zeros(ns(0.14 * n_ + 0.2))
    for k in range(n_):
        d = r.uniform(0.10, 0.14)
        t = tt(d)
        f = r.uniform(190, 260) * pitch * (1 - 0.35 * t / d)
        y = np.sin(phase(f)) * np.exp(-t / 0.035) * (1 - np.exp(-t / 0.004))
        y += bp(r.standard_normal(len(t)), 300, 900, 2) * np.exp(-t / 0.02) * 0.4
        k0 = ns(k * 0.14 + r.uniform(0, 0.02))
        out[k0:k0 + len(y)] += y
    return fades(out, 0.002, 0.05)


def slosh(r, dur=0.7, low=False):
    """water rocking inside a belly: wobbly band-passed noise with lapping bubbles"""
    n = ns(dur)
    t = np.arange(n) / SR
    wob = 0.5 + 0.5 * np.sin(2 * np.pi * (2.2 if not low else 1.4) * t + r.uniform(0, 6))
    x = bp(colored(n, r, 0.7), 180 if low else 260, 1400 if low else 2200, 1) * wob
    x += G.bubbles(dur, r, 130 * wob + 20, 250, 1400, (0.006, 0.025)) * 0.8
    return fades(x, 0.02, 0.08)


def spray(r, dur=1.2, rate=1.0):
    """pressurized water jet: bright hiss with a pressure bend + droplets"""
    n = ns(dur)
    t = np.arange(n) / SR
    nz = colored(n, r, 0.35)
    env = np.minimum(1, t / 0.02) * (0.8 + 0.2 * smooth_noise(n, r, 6.0)) * np.minimum(1, (dur - t) / 0.25)
    x = bp(nz, 900, 9000, 1) * env
    x += G.bubbles(dur, r, 600 * rate * env + 30, 800, 5000, (0.003, 0.012)) * 0.7
    return fades(x, 0.005, 0.1)


def boing(r, f0=120, f1=42, dur=0.6):
    """comic spring boing for the jump"""
    n = ns(dur)
    t = np.arange(n) / SR
    f = f0 * (f1 / f0) ** (t / dur) * (1 + 0.06 * np.sin(2 * np.pi * 13 * t))
    ph = phase(f)
    y = np.sin(ph) * np.exp(-t / (dur * 0.45))
    y += 0.35 * np.sin(2.1 * ph) * np.exp(-t / (dur * 0.3))
    return fades(y, 0.003, 0.08)


def thud(r, f=60):
    t = tt(0.25)
    y = np.exp(-t / 0.06) * np.sin(phase(f * (1 + 0.5 * np.exp(-t / 0.01))))
    y += lp(r.standard_normal(len(t)), 300) * np.exp(-t / 0.02) * 0.5
    return fades(y, 0.001, 0.05)


def flush(r):
    """toilet flush: rush of water + gurgle, 1.6 s"""
    dur = 1.6
    n = ns(dur)
    t = np.arange(n) / SR
    nz = colored(n, r, 0.5)
    env = np.minimum(1, t / 0.05) * np.exp(-t / 0.7) * (1 - np.exp(-t / 0.1))
    y = bp(nz, 300, 4000, 1) * env
    y += G.bubbles(dur, r, 90 * np.exp(-t / 0.6) + 8, 200, 1000, (0.01, 0.04), env) * 1.2
    return fades(y, 0.01, 0.2)


def stretch(r, dur=0.9):
    """belly growing: rubbery stretch creak + tiny pops"""
    n = ns(dur)
    y = np.zeros(n)
    t = np.arange(n) / SR
    f = 300 + 250 * t / dur
    y += np.sin(phase(f * (1 + 0.05 * np.sin(2 * np.pi * 7 * t)))) * (t / dur) ** 2 * 0.5
    y += G.creak(dur, r, 60, 160, [(400, 12, 1.0), (900, 14, 0.6), (1600, 18, 0.3)], rough=0.1, scale=1.2)
    return fades(y, 0.02, 0.1)


def sparkle(r, dur=0.5, base=2000):
    n = ns(dur)
    y = np.zeros(n)
    for k in range(6):
        f = base * r.uniform(0.8, 1.6) * (1 + k * 0.15)
        c = modal(0.18, [(f, 1.0, 0.05), (f * 2.76, 0.4, 0.02)], r)
        k0 = ns(k * dur / 8)
        y[k0:k0 + len(c)] += c * r.uniform(0.3, 1.0)
    return fades(y, 0.002, 0.08)


def door_boom(r):
    """water smashing through the neighbour's wall: pressure burst + splintering + house crash"""
    dur = 1.6
    n = ns(dur)
    t = np.arange(n) / SR
    thump = np.exp(-t / 0.18) * np.sin(phase(48 * (1 + 0.6 * np.exp(-t / 0.02)))) * 2.2
    burst = bp(r.standard_normal(n), 200, 8000, 1) * np.exp(-t / 0.08) * 1.4
    spl = np.zeros(n)
    for k in range(14):
        tm = abs(r.normal(0.12, 0.15)) + 0.02
        L = ns(r.uniform(0.05, 0.15))
        k0 = ns(tm)
        if k0 + L >= n:
            continue
        tl = np.arange(L) / SR
        m = modal(L / SR, [(r.uniform(300, 900), 1.0, 0.03), (r.uniform(1200, 3000), 0.6, 0.015)], r)
        spl[k0:k0 + L] += m * r.uniform(0.3, 1.0)
    rumble = lp(r.standard_normal(n), 120, 2) * np.exp(-t / 0.5) * 0.8
    return fades(thump + burst + spl + rumble, 0.0, 0.3)


def pop(r):
    t = tt(0.12)
    f = 900 * np.exp(-t / 0.03) + 200
    y = np.sin(phase(f)) * np.exp(-t / 0.03)
    return fades(y, 0.001, 0.03)


# ================================================================ the cue list
def cues():
    C = []
    R = rng(2402)
    rr = lambda: rng(int(R.integers(1 << 30)))
    add = C.append

    # ------------------------------------------------ ambience beds
    def kitchen_air(dur, seed):
        def g():
            r = rng(seed)
            n = ns(dur)
            x = G.breeze(dur, r, 0.55, 0.12, 700)
            x += pan(G.bird_chirps(dur, r, 0.35, "sparrow") * 0.06, 0.5)
            x += pan(G.bird_chirps(dur, r, 0.2, "sparrow") * 0.04, -0.6)
            hum = lp(colored(n, r, 1.2), 220, 2) * 0.04            # fridge hum
            x += st(hum)
            return fades(x, 0.4, 0.6), 0.0
        return g

    add(Cue(0.0, "amb_kitchen", "kitchen morning air: breeze, sparrows, fridge hum (shots 1-2, 5-6)", kitchen_air(33.5, 11), -30, "bed", send=0.0))
    add(Cue(T.fr(417), "amb_hall", "hallway / bathroom: echoey air, a dripping tap (shots 3-4)",
            lambda: (_hall(13.2, rng(12)), 0.0), -31, "bed", send=0.0))
    add(Cue(T.fr(1002), "amb_street", "golden street: breeze, blackbird, distant town (shots 7-9)",
            lambda: (_street(11.2, rng(13)), 0.0), -29, "bed", send=0.0))

    # ------------------------------------------------ hook
    add(Cue(0.4, "calendar_flip", "calendar pages flip '7 HARI'", lambda: (_pages(rng(40)), 0.0), -12, send=0.1))
    add(Cue(1.0, "bottle_glug", "2 L bottle glugs as it is raised", lambda: (mixm(gulp(rng(41), 4, 0.8), slosh(rng(42), 0.5)), 0.0), -8))
    add(Cue(4.5, "question_chime", "the question mark wobbles: curious chime", lambda: (sparkle(rng(43), 0.6, 1400), 0.0), -12, send=0.2))
    add(Cue(T.FLASH, "flash_whoosh", "reverse swell into the white flash + soft whoomp",
            lambda: (_flash(rng(130)), 0.0), -6, send=0.2))

    # ------------------------------------------------ day 1
    for t0_, k in [(7.6, 2), (8.2, 2)]:
        add(Cue(t0_, "gulp", "drinking gulps", lambda r=rr(), k=k: (gulp(r, k), 0.0), -9, group="gulps"))
    add(Cue(T.W["segar"], "fresh_sparkle", "'terasa lebih segar': bright sparkle", lambda: (sparkle(rng(90), 0.7, 2600), 0.0), -10, send=0.2))
    add(Cue(T.W["kulit"], "skin_pat", "'kulit lembab': soft skin pat + dewy shimmer", lambda: (_skin(rng(97)), 0.0), -13, send=0.15))
    add(Cue(T.W["fokus"], "focus_ding", "'fokus meningkat': a mind brightens", lambda: (_ding(rng(109)), 0.0), -11, send=0.25))
    add(Cue(T.W["meta"], "meta_whoosh", "'metabolisme berjalan lancar': quick inner rush", lambda: (G.whoosh(1.2, rng(119), 0.4, 200, 2000, 0.9, 0.3, 0.1), 0.4), -12, send=0.12))

    # ------------------------------------------------ day 3
    add(Cue(T.W["day3"], "waddle_steps", "waddling to the bathroom", lambda: (_steps(rng(141), 1.2), 0.0), -14, group="steps"))
    add(Cue(T.W["mandi"], "flush", "'bulak balik ke kamar mandi': flush + door", lambda: (flush(rng(189)), 0.0), -12, send=0.3))
    add(Cue(T.W["mandi"] + 1.3, "waddle_steps", "and back", lambda: (_steps(rng(142), 1.0), 0.0), -14, group="steps"))
    add(Cue(T.W["bertenaga"], "flex", "'super ingat dan bertenaga': brass flex + whoosh", lambda: (_flex(rng(216)), 0.0), -8, send=0.18))

    # ------------------------------------------------ day 5
    add(Cue(T.W["perut"], "belly_grow", "'perut kamu membesar': stretch creak + slosh", lambda: (st(mixm(stretch(rng(274), 1.1), 0.8 * slosh(rng(275), 1.1, low=True))), 0.0), -8, send=0.15))
    add(Cue(T.W["galon"], "gallon_glug", "'kaya galon isi ulang': deep water glug-glug", lambda: (st(mixm(gulp(rng(287), 3, 0.55), slosh(rng(288), 0.8, low=True))), 0.0), -8))
    add(Cue(T.W["lompat"], "jump_boing", "'tiap kali kamu lompat': boing", lambda: (boing(rng(304)), 0.0), -7, send=0.15))
    add(Cue(T.W["lompat"] + 0.45, "land", "landing thud", lambda: (st(mixm(thud(rng(305)), slosh(rng(306), 0.5, low=True))), 0.0), -8))
    add(Cue(T.W["kocok"], "belly_slosh", "'suara air kocok di dalam badan': slosh slosh", lambda: (_sloshes(rng(319)), 0.0), -8, send=0.12))

    # ------------------------------------------------ day 7
    add(Cue(T.W["dewa"], "god_sparkle", "'kelebihan cairan tingkat dewa': heavenly shimmer", lambda: (sparkle(rng(358), 1.0, 1200), 0.0), -9, send=0.3))
    add(Cue(T.W["bersin"], "inhale", "'pas kamu bersin': inhale", lambda: (G.whoosh(0.55, rng(369), 0.45, 300, 3000, 0.6, 0.12, 0.3), 0.45), -8, send=0.1))
    add(Cue(T.W["semprot"], "sneeze_blast", "THE SNEEZE: water jet blast", lambda: (spray(rng(394), 1.0, 1.3), 0.02), -4, send=0.2))
    add(Cue(T.W["fire"], "firehose", "'kaya selang pemadam dan kebakaran': firehose pressure", lambda: (st(mixm(spray(rng(416), 1.0, 1.6), 0.5 * bp(colored(ns(1.0), rng(417), 0.6), 300, 3000, 1))), 0.02), -5, send=0.18))

    # ------------------------------------------------ twist: the neighbour's house
    add(Cue(T.W["bobol"], "house_boom", "'sampai ngebobol rumah tetangga': boom + splinters + water burst",
            lambda: (st(mixm(door_boom(rng(428)), spray(rng(429), 1.2, 0.8))), 0.0), -3, send=0.25))
    add(Cue(T.W["tetangga"], "deadpan", "deadpan button on 'tetangga'", lambda: (mixm(pop(rng(436)), G.clink(rng(437), 2200, 0.4)), 0.0), -12, send=0.2))
    return C


# ================================================================ composite helpers
def _hall(dur, r):
    n = ns(dur)
    x = G.breeze(dur, r, 0.35, 0.1, 500)
    drip = G.bubbles(dur, r, 2.5, 900, 2200, (0.004, 0.012), rise=(8, 20)) * 1.2
    x += st(drip)
    x += st(lp(colored(n, r, 1.6), 400, 2) * 0.05)
    return fades(x, 0.3, 0.5)


def _street(dur, r):
    x = G.breeze(dur, r, 0.6, 0.12, 600)
    x += pan(G.bird_chirps(dur, r, 0.3, "blackbird") * 0.05, -0.5)
    x += st(lp(colored(ns(dur), r, 1.4), 300, 2) * 0.04)
    return fades(x, 0.4, 0.6)


def _pages(r):
    y = np.zeros(ns(1.2))
    for k in range(7):
        w = G.whoosh(0.12, r, 0.05, 1500, 6000, 1.2, 0.03, 0.2) * (0.5 + 0.1 * k)
        k0 = ns(0.10 * k)
        y[k0:k0 + len(w)] += w
    return y


def _flash(r):
    dur = 0.75
    y = G.whoosh(dur, r, 0.33, 500, 4200, 0.9, 0.09, 0.4)
    t = tt(dur)
    boom = np.where(t > 0.33, np.exp(-(t - 0.33) / 0.12) * np.sin(2 * np.pi * 62 * (t - 0.33)), 0) * 0.8
    return widen(y + boom, r, 12, 0.9)


def _skin(r):
    y = np.zeros(ns(0.6))
    for k in range(3):
        s = bp(r.standard_normal(ns(0.08)), 600, 2500, 1) * np.exp(-tt(0.08) / 0.02) * 0.5
        k0 = ns(k * 0.12)
        y[k0:k0 + len(s)] += s
    return mixm(y, sparkle(r, 0.5, 3200) * 0.5)


def _ding(r):
    return modal(1.2, [(1568, 1.0, 0.5), (3136, 0.35, 0.2), (4704, 0.15, 0.08)], r)


def _flex(r):
    y = np.zeros(ns(0.9))
    for k in range(3):
        c = G.creak(0.18, r, 90, 150, [(300, 12, 1.0), (700, 14, 0.5)], rough=0.05, scale=0.8)
        k0 = ns(k * 0.18)
        y[k0:k0 + len(c)] += c
    th = np.exp(-tt(0.9) / 0.05) * np.sin(phase(70 * np.exp(-tt(0.9) / 0.2) + 40)) * 1.2
    return mixm(fades(y + th, 0.005, 0.1), G.whoosh(0.6, r, 0.1, 600, 3000, 0.8, 0.2, 0.2))


def _steps(r, dur):
    y = np.zeros((2, ns(dur + 0.3)))
    t = 0.0
    while t < dur:
        s = G.stroll_step(r, r.uniform(0.5, 1.0))
        place(y, pan(s, r.uniform(-0.3, 0.3)), t)
        t += r.uniform(0.36, 0.42)
    return y


def _sloshes(r):
    y = np.zeros(ns(1.4))
    for k, tm in enumerate([0.0, 0.35, 0.72, 1.05]):
        s = slosh(r, 0.4, low=True)
        y = mixm(y, np.concatenate([np.zeros(ns(tm)), s]) * (1 - 0.15 * k))
    return y


# ================================================================ render
def render(v_ref, on_event=None):
    C = cues()
    out = np.zeros((2, N))
    send = np.zeros(N)
    for c in C:
        x, anchor = c.gen()
        x = np.asarray(x, float)
        x = pan(x, c.p) if x.ndim == 1 else x
        if c.cut is not None:
            k = ns(c.cut - (c.t - anchor))
            if 0 < k < x.shape[1]:
                x = fades(x[:, :k], 0.0, 0.02)
        tgt = v_ref + c.applied
        cur = momentary_max(x) if c.kind == "event" else integrated(x)
        if np.isfinite(cur):
            x = x * dbg(tgt - cur)
        if c.lpf:
            x = lp(x, c.lpf, 1)
        c.measured = momentary_max(x) - v_ref if c.kind == "event" else integrated(x) - v_ref
        t0 = c.t - anchor
        place(out, x, t0)
        if on_event:
            on_event(c, x, t0)
        if c.send > 0:
            G._place_mono(send, c.send * x.mean(0), t0)
    hall = make_ir(1.0, 77, pre=0.01, hf=1.6, early=[(0.09, 0.45, -0.5), (0.14, 0.3, 0.6), (0.23, 0.2, -0.2)])
    out += 0.5 * convolve_st(send, hall)
    out = hp(out, 25, 2)
    end = ns(T.DUR - 0.12)
    out[:, end:] *= np.linspace(1, 0, N - end)[None, :] ** 2
    return out, C