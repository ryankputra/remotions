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
    "semua": 4.10, "hari": 6.90, "serentak": 10.85, "ton": 13.50, "tekanan": 16.80,
    "pohon": 19.35, "belerang": 21.75, "parah": 24.85, "sonik": 27.40, "follow": 31.85, "komen": 35.10,
}

# score sections (s): name, start, end, level
SECTIONS = [
    ("hook", 0.0, 4.10, 0.72),
    ("half", 4.10, 13.50, 0.82),
    ("ton", 13.50, 16.80, 0.9),
    ("blast", 16.80, 24.85, 0.85),
    ("sonic", 24.85, 31.85, 0.78),
    ("end", 31.85, DUR, 0.95),
]
