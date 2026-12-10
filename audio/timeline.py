# Timeline for the water what-if short, mirrored read-only from src/videos/invisible/story.ts.
# 30 fps, TOTAL frames. Voice 44.5 s (Pak Imam), word onsets from voice/words.json.
import math
import numpy as np

FPS = 30
TOTAL = 1338
DUR = TOTAL / FPS            # 44.6 s
fr = lambda f: f / FPS

# id: (first frame, end frame, light, set)
SHOTS = {
    1: (0, 192, "day", "kitchen"),      # hook: WHAT IF?
    2: (192, 417, "day", "kitchen"),    # day 1: segar
    3: (417, 582, "day", "hall"),       # day 3: racun keluar
    4: (582, 672, "day", "hall"),       # day 3: badan ringan
    5: (672, 891, "day", "kitchen"),    # day 5: perut kaya galon
    6: (891, 1002, "day", "kitchen"),   # day 5: lompat, air kocok
    7: (1002, 1155, "golden", "street"),  # day 7: tingkat dewa
    8: (1155, 1275, "golden", "street"),  # day 7: bersin -> semprot
    9: (1275, TOTAL, "golden", "street"),  # twist: timbuk tetangga
}
XFADE = {2: 8, 3: 8, 5: 10, 7: 10, 8: 8, 9: 8}
FLASH = fr(192)   # white flash after the hook

# word onsets (s) straight from voice/words.json
W = {
    "disiplin": 2.14, "minum": 2.6, "liter": 3.16, "minggu": 5.28, "penuh": 5.64,
    "day1": 6.6, "segar": 9.02, "kulit": 9.76, "fokus": 10.92, "meta": 11.92,
    "day3": 14.16, "racun": 15.12, "mandi": 18.92, "bertenaga": 21.66,
    "day5": 23.18, "kapasitas": 23.86, "evolusi": 25.66, "perut": 27.4, "galon": 28.7,
    "lompat": 30.48, "suara": 31.48, "kocok": 31.92,
    "day7": 33.88, "dewa": 35.82, "bersin": 36.9, "semprot": 39.4, "fire": 41.66,
    "bobol": 42.84, "timbuk": 43.16, "tetangga": 43.64,
}


def shot_t(i):
    a, b = SHOTS[i][:2]
    return fr(a), fr(b)


def shot_at(t):
    f = t * FPS
    for i, (a, b, *_r) in SHOTS.items():
        if a <= f < b:
            return i
    return 9


def words(path):
    import json
    return json.load(open(path, encoding="utf-8"))


def hh(i, s=0):
    """same hash as cast.ts (IEEE doubles)"""
    v = math.sin(i * 127.1 + s * 311.7) * 43758.5453
    return v - math.floor(v)


def easeout(u):
    u = min(1.0, max(0.0, u))
    return 1 - (1 - u) ** 4