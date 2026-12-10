import numpy as np, scipy.io.wavfile as w
sr, x = w.read('voice_pak_imam_48k.wav'); x = x.astype(np.float32) / 32768
from faster_whisper import WhisperModel
m = WhisperModel('base', device='cpu', compute_type='int8')
segs, info = m.transcribe(x, beam_size=5, vad_filter=True, condition_on_previous_text=False)
print('lang', info.language, info.language_probability)
for seg in segs:
    print(f"{seg.start:6.2f}-{seg.end:6.2f}  {seg.text}")
