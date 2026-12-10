import numpy as np, scipy.io.wavfile as w, json, io, sys
sr, x = w.read('voice/voice_48k.wav'); x = x.astype(np.float32) / 32768
from faster_whisper import WhisperModel
for vad in (False, True):
    m = WhisperModel('base', device='cpu', compute_type='int8')
    segs, info = m.transcribe(x, language='id', beam_size=5, vad_filter=vad, condition_on_previous_text=False, word_timestamps=True)
    out, words = [], []
    for seg in segs:
        out.append({'s': round(seg.start, 2), 'e': round(seg.end, 2), 'text': seg.text})
        for s in seg.words: words.append({'w': s.word.strip(), 's': round(s.start, 2), 'e': round(s.end, 2)})
    print('vad', vad, 'segs', len(out), file=sys.stderr)
    io.open(f'voice/segments_{vad}.json', 'w', encoding='utf-8').write(json.dumps(out, ensure_ascii=False, indent=1))
    io.open(f'voice/words_{vad}.json', 'w', encoding='utf-8').write(json.dumps(words, ensure_ascii=False, indent=0))
