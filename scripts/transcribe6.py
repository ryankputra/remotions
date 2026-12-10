import numpy as np, scipy.io.wavfile as w, json, io, sys
from faster_whisper import WhisperModel
m = WhisperModel('base', device='cpu', compute_type='int8')
sr, x = w.read('voice_pak_imam_48k.wav'); x = x.astype(np.float32) / 32768
segs, info = m.transcribe(x, language='id', beam_size=5, condition_on_previous_text=False, word_timestamps=True)
out, words = [], []
for seg in segs:
    out.append({'s': round(seg.start, 2), 'e': round(seg.end, 2), 'text': seg.text})
    for s in seg.words: words.append({'w': s.word.strip(), 's': round(s.start, 2), 'e': round(s.end, 2)})
print('segs', len(out), 'words', len(words), file=sys.stderr)
io.open('voice/segments.json', 'w', encoding='utf-8').write(json.dumps(out, ensure_ascii=False, indent=1))
io.open('voice/words.json', 'w', encoding='utf-8').write(json.dumps(words, ensure_ascii=False, indent=0))
