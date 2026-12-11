# Timeline mirror for the sound: "Kalau 8 Miliar Orang Kentut Barengan?"
# 30 fps, TOTAL frames, one continuous voice take (38.92 s) + a 0.5 s tail. Times come from src/videos/invisible/story.ts.
FPS = 30
VOICE_S = 38.92
TAIL_S = 0.5
TOTAL = round((VOICE_S + TAIL_S) * FPS)   # 1183
DUR = TOTAL / FPS                          # 39.43 s
fr = lambda f: f / FPS

# the narrator's phrase starts (s), from silencedetect on the mp3
W = {
    "satu": 1.48, "flash": 4.15, "miliar": 7.14, "hitung": 11.08, "juta": 13.65,
    "kolam": 16.39, "campur": 19.56, "sepertiga": 21.70, "hz": 26.33, "turn": 32.22, "aman": 36.04,
}

# score sections (s): name, start, end, level
SECTIONS = [
    ("hook", 0.0, 4.15, 0.72),
    ("build", 4.15, 13.65, 0.85),
    ("wide", 13.65, 21.70, 0.9),
    ("count", 21.70, 32.22, 0.85),
    ("turn", 32.22, 36.04, 0.72),
    ("end", 36.04, DUR, 0.95),
]
