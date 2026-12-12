# Sound for "Kalau 8 Miliar Orang Kentut Barengan?": the user's own voice-over (played once, gain only)
# + a light comic score (pluck arpeggio, musicbox, pad, brush) ducked under the speech + a few synthesized puffs.
# Writes audio/mix.wav (48 kHz stereo, -15 LUFS, <= -1.2 dBTP) and the three stems.
import os
import subprocess
import numpy as np
from scipy import ndimage
from dsp import SR, ns, st, dbg, lp, hp, pan, read_wav, write_wav, integrated, true_peak, fades, place
import timeline as T
import instruments as I

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
N = ns(T.DUR)
TARGET = -15.0
CEIL = -1.2


def log(*a):
    print(*a, flush=True)


# ---------------- the voice: one continuous take, converted to 48 kHz mono ----------------
def load_voice():
    src = os.path.join(ROOT, "voice", "voice.mp3")
    mid = os.path.join(HERE, "voice_48k.wav")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src, "-ar", str(SR), "-ac", "1", mid], check=True)
    x, sr = read_wav(mid)
    assert sr == SR, sr
    v = x[0] if x.shape[0] == 1 else x.mean(0)
    out = np.zeros(N)
    out[: min(N, len(v))] = v[:N]
    return dbg(TARGET + 3.0 - integrated(st(out))) * out  # sit the voice a touch above the master target


# ---------------- music ----------------
NOTE = {"C3": 130.81, "E3": 164.81, "G3": 196.0, "A3": 220.0, "B3": 246.94, "C4": 261.63, "D4": 293.66,
        "E4": 329.63, "F4": 349.23, "G4": 392.0, "A4": 440.0, "B4": 493.88, "C5": 523.25, "D5": 587.33, "E5": 659.26}
CHORDS = [  # (root for the pad, arpeggio notes) — C, Am, F, G, twice per 8 s
    (["C3", "E3", "G3", "C4"], ["C4", "E4", "G4", "C5", "G4", "E4", "G4", "C5"]),
    (["A3", "C4", "E4", "A4"], ["A3", "C4", "E4", "A4", "E4", "C4", "E4", "A4"]),
    (["F4", "A4", "C5"], ["F4", "A4", "C5", "A4", "C5", "A4", "F4", "C5"]),
    (["G3", "B3", "D4", "G4"], ["G4", "B4", "D5", "B4", "G4", "B4", "D5", "B4"]),
]


def music(r):
    out = np.zeros((2, N))
    beat = 0.5                     # 120 bpm
    bar = beat * 4
    t = 0.0
    ci = 0
    while t < T.DUR - 0.05:
        pad_f, arp = CHORDS[ci % 4]
        # pad: long, soft, one per bar
        p = I.pad([NOTE[n] for n in pad_f], min(bar * 1.1, T.DUR - t), vel=0.30, r=r, att=0.25, rel=0.5, warm=1100.0)
        place(out, st(p * 0.85), t, 1.0)
        # arpeggio: 8th notes, brighter in the second half of the film
        for k in range(8):
            tt = t + k * beat / 2
            if tt >= T.DUR - 0.05:
                break
            vel = 0.30 + 0.10 * (1 if k % 2 else 0)
            q = I.pluck(NOTE[arp[k]], vel=vel, r=r, dur=0.55, bright=0.45)
            place(out, pan(q, -0.25 + 0.5 * (k % 4) / 3), tt, 1.0)
        # brush on 2 and 4
        for k in (1, 3):
            tt = t + k * beat
            if tt < T.DUR - 0.05:
                place(out, st(I.brush(vel=0.22, r=r, dur=0.3) * 0.6), tt, 1.0)
        t += bar
        ci += 1
    # a little musicbox answer in the last section
    for k, n in enumerate(["C5", "E5", "D5", "C5"]):
        tt = T.W["komen"] + 0.2 + k * 0.28
        if tt < T.DUR - 0.1:
            place(out, pan(I.musicbox(NOTE[n], vel=0.28, r=r, dur=1.4), 0.2), tt, 1.0)
    return out


# ---------------- sound effects ----------------
def puff(r, dur=0.55, f0=220.0, f1=90.0):
    n = ns(dur)
    noise = lp(r.standard_normal(n), f0) * np.exp(-np.linspace(0, 6, n))
    sweep = np.sin(2 * np.pi * np.cumsum(np.linspace(f1, f0 * 0.6, n)) / SR) * np.exp(-np.linspace(0, 9, n)) * 0.4
    return hp(noise * 0.6 + sweep, 60)


def boom(r):
    n = ns(1.6)
    e = np.exp(-np.linspace(0, 5, n))
    s = np.sin(2 * np.pi * np.cumsum(np.linspace(58, 42, n)) / SR) * e
    return s + 0.25 * lp(r.standard_normal(n), 180) * e


def sfx(r):
    out = np.zeros((2, N))
    for i, tt in enumerate([T.W["semua"] + 0.25, T.W["serentak"] + 0.1, T.W["tekanan"] + 0.15,
                            T.W["pohon"] + 0.15, T.W["belerang"] + 0.2, T.W["follow"] + 0.1]):
        if tt < T.DUR - 0.1:
            place(out, pan(puff(r), -0.5 + 0.2 * i), tt, 0.42)
    place(out, st(boom(r) * 0.40), T.W["ton"], 1.0)      # the giant 4-million-ton wave
    place(out, st(boom(r) * 0.65), T.W["sonik"] + 0.05, 1.0)   # the sonic shockwave
    return out


def duck(v, depth_db=-9.0):
    """music under the speech: an envelope from the voice, slow attack/release"""
    env = ndimage.uniform_filter1d(np.abs(v), ns(0.06), mode="nearest")
    env = env / (env.max() or 1)
    k = np.clip((env - 0.02) / 0.12, 0, 1)
    k = ndimage.uniform_filter1d(k, ns(0.18), mode="nearest")
    return 1.0 + (dbg(depth_db) - 1.0) * k


def main():
    r = np.random.default_rng(7)
    v = load_voice()
    m = music(r)
    for name, a, b, lvl in T.SECTIONS:  # per-section level
        seg = slice(ns(a), min(N, ns(b)))
        idx = np.arange(N)[seg]
        ramp = np.ones(len(idx)) * lvl
        m[:, seg] *= ramp[None, :]
    m = m * duck(v)[None, :]
    s = sfx(r)
    mix = st(v) + m + s
    G = TARGET - integrated(mix)
    for _ in range(4):
        y = mix * dbg(G)
        tp = true_peak(y)
        if tp > CEIL:
            G -= tp - CEIL
            y = mix * dbg(G)
        L = integrated(y)
        if abs(L - TARGET) < 0.05:
            break
        G += TARGET - L
    y = fades(mix * dbg(G), 0.0, 0.05)
    tp = true_peak(y)                      # one final trim: the loudness loop can land on the ceiling
    if tp > CEIL:
        y = y * dbg(CEIL - tp)
    write_wav(os.path.join(HERE, "mix.wav"), y)
    write_wav(os.path.join(HERE, "stem_voice.wav"), st(v) * dbg(G))
    write_wav(os.path.join(HERE, "stem_music.wav"), m * dbg(G))
    write_wav(os.path.join(HERE, "stem_sfx.wav"), s * dbg(G))
    log(f"mix: {integrated(y):.2f} LUFS, TP {true_peak(y):.2f} dBTP, gain {G:+.2f} dB, {N / SR:.2f} s")


if __name__ == "__main__":
    main()
