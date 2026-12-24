"""Record every line of js/stories.js that has no recording yet, and write audio-stories/clips.js.

    pip install piper-tts        (also needs node and ffmpeg)
    python3 tools/make_story_audio.py de_DE-thorsten-high.onnx

The voice is Piper's German "Thorsten" (CC0), the same as Fritz's in the older versions. Free and offline.
A1 stories are read a little slower than B1 ones.
"""
import json, os, re, subprocess, sys, tempfile, wave
from piper import PiperVoice, SynthesisConfig

APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(APP, 'audio-stories')
PACE = {'A1': 1.22, 'A2': 1.14, 'B1': 1.06}
os.makedirs(OUT, exist_ok=True)

def key(t):  # the same hash as in js/speech.js
    h = 0x811c9dc5
    for ch in re.sub(r'\s+', ' ', t).strip():
        h = ((h ^ ord(ch)) * 0x01000193) & 0xffffffff
    return f'{h:08x}'

lines = json.loads(subprocess.check_output(['node', os.path.join(APP, 'tools', 'story_texts.js')]))
voice, wanted = None, {}
for text, level in lines:
    wanted.setdefault(key(text), (text, level))
for h, (text, level) in wanted.items():
    dst = os.path.join(OUT, h + '.mp3')
    if os.path.exists(dst):
        continue
    voice = voice or PiperVoice.load(sys.argv[1])
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, 'a.wav')
        said = re.sub(r'[„“]', '', text).replace('1989', 'neunzehnhundertneunundachtzig').replace('psst', 'pst')
        with wave.open(wav, 'wb') as w:
            voice.synthesize_wav(said, w, syn_config=SynthesisConfig(length_scale=PACE[level]))
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-af',
                        'silenceremove=start_periods=1:start_threshold=-50dB,loudnorm=I=-17:TP=-1.5,apad=pad_dur=0.15',
                        '-ar', '24000', '-ac', '1', '-b:a', '48k', dst], check=True)
for f in os.listdir(OUT):  # lines that were changed or removed
    if f.endswith('.mp3') and f[:-4] not in wanted:
        os.remove(os.path.join(OUT, f))
open(os.path.join(OUT, 'clips.js'), 'w').write("const CLIPS = '" + ' '.join(sorted(wanted)) + "';\n")
print(len(wanted), 'lines recorded')
