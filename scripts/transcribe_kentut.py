# Transcribes this video's voice take (voice/voice.mp3) with word timings -> voice/kentut_segments.json, voice/kentut_words.json
import numpy as np, scipy.io.wavfile as w, json, io, subprocess, sys
from faster_whisper import WhisperModel
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", "voice/voice.mp3", "-ar", "16000", "-ac", "1", "voice/kentut_16k.wav"], check=True)
sr, x = w.read("voice/kentut_16k.wav")
m = WhisperModel("base", device="cpu", compute_type="int8")
segs, info = m.transcribe(x.astype(np.float32) / 32768, language="id", beam_size=5, condition_on_previous_text=False, word_timestamps=True)
out, words = [], []
for seg in segs:
    out.append({"s": round(seg.start, 2), "e": round(seg.end, 2), "text": seg.text})
    for s in seg.words:
        words.append({"w": s.word.strip(), "s": round(s.start, 2), "e": round(s.end, 2)})
io.open("voice/kentut_segments.json", "w", encoding="utf-8").write(json.dumps(out, ensure_ascii=False, indent=1))
io.open("voice/kentut_words.json", "w", encoding="utf-8").write(json.dumps(words, ensure_ascii=False, indent=0))
for s in out: print(s["s"], "-", s["e"], s["text"])
print("words", len(words), file=sys.stderr)
