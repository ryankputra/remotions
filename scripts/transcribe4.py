import numpy as np, scipy.io.wavfile as w, json, io, sys
sr, x = w.read('voice/voice_48k.wav'); x = x.astype(np.float32) / 32768
print('sr', sr, 'len', len(x) / sr, file=sys.stderr)
from faster_whisper import WhisperModel
m = WhisperModel('base', device='cpu', compute_type='int8')
segs, info = m.transcribe(x, language='id', beam_size=5, vad_filter=True, condition_on_previous_text=False)
segout = []
for seg in segs:
    segout.append({'s': round(seg.start, 2), 'e': round(seg.end, 2), 'text': seg.text})
print('n', len(segout), file=sys.stderr)
io.open('voice/segments.json', 'w', encoding='utf-8').write(json.dumps(segout, ensure_ascii=False, indent=1))
