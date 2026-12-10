import numpy as np, scipy.io.wavfile as w, json, io
sr, x = w.read('voice/voice_48k.wav'); x = x.astype(np.float32) / 32768
from faster_whisper import WhisperModel
m = WhisperModel('base', device='cpu', compute_type='int8')
segs, info = m.transcribe(x, language='id', beam_size=5, vad_filter=True, condition_on_previous_text=False, word_timestamps=True)
segout, words = [], []
for seg in segs:
    segout.append({'s': round(seg.start, 2), 'e': round(seg.end, 2), 'text': seg.text})
    for s in seg.words:
        words.append({'w': s.word.strip(), 's': round(s.start, 2), 'e': round(s.end, 2)})
io.open('voice/segments.json', 'w', encoding='utf-8').write(json.dumps(segout, ensure_ascii=False, indent=1))
io.open('voice/words.json', 'w', encoding='utf-8').write(json.dumps(words, ensure_ascii=False, indent=0))
for z in words: print(f"{z['s']:5.2f} {z['w']}")
