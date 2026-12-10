# Final mix of the water short: the voice (gain only) + original comic score (ducked under speech,
# per-section level automation relative to the voice) + synthesized SFX stem. Master gain to -15 LUFS
# integrated, own 4x-oversampled look-ahead limiter for <= -1.2 dBTP, exactly 44.600 s / 48 kHz / stereo / 24-bit.
# Writes mix.wav + stem_voice/music/sfx.wav (at mix gain, pre-limiter) and cues.md.
import os
import time
import json
import subprocess
import numpy as np
from scipy import ndimage, signal
from dsp import (SR, ns, st, dbg, read_wav, write_wav, integrated, momentary, momentary_max, short_term, lra, true_peak, fades)
import timeline as T

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
N = ns(T.DUR)
TARGET_LUFS = -15.0
CEIL_DBTP = -1.2
DUCK_DB = -3.0

MUSIC_TARGET = {"hook": -11.0, "day1": -11.5, "day3": -11.5, "day5": -11.5, "jump": -11.0, "day7": -11.0,
                "sneeze": -10.5, "twist": -11.5}

DIPS = [(35.8, 36.4, -3.0),    # bell under 'tingkat dewa'
        (38.3, 39.3, -3.5),    # inhale under 'bersin satu kali aja'
        (43.5, 44.3, -3.0)]    # end button under 'rumah tetangga'

REPORT = [(f"shot {i} ({a / T.FPS:.1f}-{b / T.FPS:.1f} s)", a / T.FPS, b / T.FPS) for i, (a, b, *_r) in T.SHOTS.items()]


def log(*a):
    print(f"[{time.strftime('%H:%M:%S')}]", *a, flush=True)


# ================================================================ voice
def load_voice():
    x, sr = read_wav(os.path.join(ROOT, "voice", "voice_48k.wav"))
    assert sr == SR, sr
    v = x[0] if x.shape[0] == 1 else x.mean(0)
    out = np.zeros(N)
    out[: min(N, len(v))] = v[:N]
    return st(out)


def speech_spans(words, merge=0.3):
    sp = []
    for w in words:
        s, e = float(w["s"]), float(w["e"])
        if sp and s - sp[-1][1] < merge:
            sp[-1][1] = max(sp[-1][1], e)
        else:
            sp.append([s, e])
    return sp


def duck_db(spans, depth=DUCK_DB, pre=0.08, post=0.12, att=0.07, rel=0.45):
    ctrl = 1000
    nc = int(T.DUR * ctrl) + 2
    va = np.zeros(nc)
    for s, e in spans:
        va[max(0, int((s - pre) * ctrl)): int((e + post) * ctrl)] = 1.0
    ka, kr = 1 - np.exp(-1 / (att * ctrl)), 1 - np.exp(-1 / (rel * ctrl))
    env = np.zeros(nc)
    e = 0.0
    for i in range(nc):
        tgt = va[i]
        e += (tgt - e) * (ka if tgt > e else kr)
        env[i] = e
    return np.interp(np.arange(N) / SR, np.arange(nc) / ctrl, depth * env)


# ================================================================ music level automation
def section_db(m_ducked, v):
    import music
    secs = music.SECTIONS
    gains = {}
    for name, a, b in secs:
        seg = slice(ns(a), ns(b))
        Lm, Lv = integrated(m_ducked[:, seg]), integrated(v[:, seg])
        gains[name] = (Lv + MUSIC_TARGET[name] - Lm) if np.isfinite(Lm) else 0.0
    curve = np.zeros(N)
    t = np.arange(N) / SR
    for name, a, b_ in secs:
        curve[t >= a] = gains[name]
    sm = ndimage.uniform_filter1d(curve, ns(0.4), mode="nearest")
    hard = np.zeros(N, bool)
    hard[ns(T.FLASH - 0.25): ns(T.FLASH + 0.25)] = True
    curve = np.where(hard, curve, sm)
    for a, b_, db in DIPS:
        d = np.zeros(N)
        d[ns(a): ns(b_)] = db
        curve += ndimage.uniform_filter1d(d, ns(0.06), mode="nearest")
    return curve, gains


# ================================================================ limiter
def limiter(x, ceil_db=CEIL_DBTP, look=0.003, rel=0.08):
    c = dbg(ceil_db)
    n = x.shape[1]
    up = np.abs(signal.resample_poly(x, 4, 1, axis=-1)).max(0)
    pk = np.pad(up, (0, max(0, 4 * n - len(up))))[: 4 * n].reshape(n, 4).max(1)
    gr = np.minimum(1.0, c / np.maximum(pk, 1e-12))
    La = max(1, ns(look))
    g1 = ndimage.minimum_filter1d(gr, 2 * La + 1, mode="nearest")
    g2 = g1.copy()
    idx = np.flatnonzero(g1 < 1.0)
    if len(idx):
        kr = 1 - np.exp(-1 / (rel * SR))
        gap = ns(rel * 8)
        brk = np.flatnonzero(np.diff(idx) > gap)
        starts = np.concatenate([[idx[0]], idx[brk + 1]])
        ends = np.concatenate([idx[brk], [idx[-1]]])
        for a, b_ in zip(starts, ends):
            e = min(n, b_ + gap)
            seg = g1[a:e]
            out = np.empty(len(seg))
            g = 1.0
            for k in range(len(seg)):
                g = min(seg[k], g + (1 - g) * kr)
                out[k] = g
            g2[a:e] = out
    g3 = ndimage.uniform_filter1d(g2, 2 * La + 1, mode="nearest")
    g3 = np.minimum(g3, 1.0)
    return x * g3[None, :], g3


def lufs(x):
    v = integrated(x)
    return v if np.isfinite(v) else -99.0


# ================================================================ main
def main():
    t_start = time.time()
    words = T.words(os.path.join(ROOT, "voice", "words.json"))
    spans = speech_spans(words)
    v = load_voice()
    v_ref = integrated(v)
    log(f"voice: {v_ref:.2f} LUFS (as stereo), TP {true_peak(v):.2f} dBTP")

    import music
    b = music.build()
    m_raw, levels = music.render(b, ref=-20.0)
    log("music rendered", f"{lufs(m_raw):.2f} LUFS raw", {k: (a, c) for k, (a, c) in list(levels.items())[:6]})
    dk = duck_db(spans)
    m_d = m_raw * dbg(dk)[None, :]
    sec_curve, sec_gains = section_db(m_d, v)
    m = m_d * dbg(sec_curve)[None, :]
    end = ns(T.DUR - 0.03)
    m[:, end:] *= np.linspace(1, 0, N - end)[None, :]

    import sfx
    s_st, C = sfx.render(v_ref)
    log("sfx rendered", f"{lufs(s_st):.2f} LUFS", f"{len(C)} cues")

    mix0 = v + m + s_st
    G = TARGET_LUFS - lufs(mix0)
    for it in range(5):
        y, g3 = limiter(mix0 * dbg(G))
        L = lufs(y)
        log(f"master iter {it}: gain {G:+.2f} dB -> {L:.2f} LUFS, TP {true_peak(y):.2f} dBTP, max GR {-20 * np.log10(g3.min()):.2f} dB")
        if abs(L - TARGET_LUFS) < 0.02:
            break
        G += TARGET_LUFS - L
    y = fades(y, 0.0, 0.03)
    assert y.shape == (2, N)
    write_wav(os.path.join(HERE, "mix.wav"), y)
    write_wav(os.path.join(HERE, "stem_voice.wav"), v * dbg(G))
    write_wav(os.path.join(HERE, "stem_music.wav"), m * dbg(G))
    write_wav(os.path.join(HERE, "stem_sfx.wav"), s_st * dbg(G))
    log("wrote mix + stems")

    I, TP, LRA = lufs(y), true_peak(y), lra(y)
    log(json.dumps(dict(I=round(I, 2), TP=round(TP, 2), LRA=round(LRA, 2), G=round(G, 2))))

    L = ["# What If Minum 2 Liter Air Tiap Hari? - soundtrack cue sheet", "",
         f"Final mix: -15 LUFS, {TP:.1f} dBTP, {T.DUR:.1f} s, 48 kHz stereo 24-bit.", "",
         "## Music map", "", "| time s | frame | music |", "|---|---|---|"]
    for t, d in sorted(b.cues):
        L.append(f"| {t:.2f} | {int(round(t * T.FPS))} | {d} |")
    L += ["", "## SFX events", "", "| # | time s | frame | cue | what | applied LU | pan |", "|---|---|---|---|---|---|---|"]
    for i, c in enumerate(sorted(C, key=lambda c: (c.t, c.name))):
        L.append(f"| {i + 1} | {c.t:.3f} | {c.t * T.FPS:.1f} | {c.name}{' (bed)' if c.kind == 'bed' else ''} | {c.desc} | {c.applied:+.1f} | {c.p:+.2f} |")
    open(os.path.join(HERE, "cues.md"), "w", encoding="utf-8").write("\n".join(L))
    log(f"done in {time.time() - t_start:.0f} s")


if __name__ == "__main__":
    main()