import numpy as np, scipy.io.wavfile as w, json, io
sr, x = w.read('voice_35.wav'); x = x.astype(np.float32) / 32768
from faster_whisper import WhisperModel
m = WhisperModel('base', device='cpu', compute_type='int8')
segs, _ = m.transcribe(x, language='id', word_timestamps=True, vad_filter=False)
words = [{'w': s.word, 's': round(s.start, 2), 'e': round(s.end, 2)} for seg in segs for s in seg.words]
io.open('voice/words.json', 'w', encoding='utf-8').write(json.dumps(words, ensure_ascii=False))
for z in words: print(f"{z['s']:5.2f} {z['w']}")
