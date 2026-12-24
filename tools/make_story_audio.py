"""Record every line of js/stories.js that has no recording yet. Writes audio-stories/*.mp3, clips.js (the list)
and times.js (when each word starts, in milliseconds, for the highlighting while Fritz reads).

    pip install piper-tts onnx        (also needs node and ffmpeg)
    python3 -m piper_tts.patch_voice_with_alignment de_DE-thorsten-high.onnx      (once, for the word times)
    python3 tools/make_story_audio.py de_DE-thorsten-high.onnx

The voice is Piper's German "Thorsten" (CC0), the same as Fritz's in the older versions. Free and offline.
A1 stories are read a little slower than B1 ones.
"""
import json, os, re, subprocess, sys
import numpy as np
from piper_tts import PiperVoice, SynthesisConfig

APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(APP, 'audio-stories')
PACE = {'A1': 1.22, 'A2': 1.14, 'B1': 1.06}
os.makedirs(OUT, exist_ok=True)
TIMES = os.path.join(OUT, 'times.js')
times = json.loads(open(TIMES).read().split('=', 1)[1].rstrip(';\n ')) if os.path.exists(TIMES) else {}

def key(t):  # the same hash as in js/speech.js
    h = 0x811c9dc5
    for ch in re.sub(r'\s+', ' ', t).strip():
        h = ((h ^ ord(ch)) * 0x01000193) & 0xffffffff
    return f'{h:08x}'

lines = json.loads(subprocess.check_output(['node', os.path.join(APP, 'tools', 'story_texts.js')]))
voice, wanted, guessed = None, {}, []
for text, level in lines:
    wanted.setdefault(key(text), (text, level))
for h, (text, level) in wanted.items():
    dst = os.path.join(OUT, h + '.mp3')
    if os.path.exists(dst) and h in times:
        continue
    voice = voice or PiperVoice.load(sys.argv[1])
    said = re.sub(r'[„“]', '', text).replace('1989', 'neunzehnhundertneunundachtzig').replace('psst', 'pst')
    audio, starts, at = [], [], 0
    for c in voice.synthesize(said, SynthesisConfig(length_scale=PACE[level]), include_alignments=True):
        new, t = True, at
        for a in c.phoneme_alignments:
            if a.phoneme == ' ': new = True
            elif new and a.phoneme.isalpha() or new and a.phoneme in 'ˈˌ':
                starts.append(t); new = False
            t += a.num_samples
        audio.append(c.audio_float_array); at += len(c.audio_float_array); rate = c.sample_rate
    audio = np.concatenate(audio)
    loud = np.nonzero(np.abs(audio) > 0.01)[0]
    skip = max(0, int(loud[0]) - rate // 50)
    ms = [max(0, round((s - skip) / rate * 1000)) for s in starts]
    words = text.split()
    if len(ms) != len(words):  # the voice joined or split a word: spread them by length instead
        guessed.append(text)
        w = np.cumsum([0] + [len(x) + 1 for x in words]); ms = [round(x / w[-1] * (len(audio) - skip) / rate * 1000) for x in w[:-1]]
    times[h] = ' '.join(map(str, ms))
    pcm = (np.clip(audio[skip:], -1, 1) * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(rate), '-ac', '1', '-i', '-', '-af', 'loudnorm=I=-17:TP=-1.5,apad=pad_dur=0.15',
                    '-ar', '24000', '-b:a', '48k', dst], input=pcm, check=True)
for f in os.listdir(OUT):  # lines that were changed or removed
    if f.endswith('.mp3') and f[:-4] not in wanted:
        os.remove(os.path.join(OUT, f))
times = {h: times[h] for h in sorted(wanted)}
open(TIMES, 'w').write('const TIMES = ' + json.dumps(times, separators=(',', ':')) + ';\n')
open(os.path.join(OUT, 'clips.js'), 'w').write("const CLIPS = '" + ' '.join(sorted(wanted)) + "';\n")
print(len(wanted), 'lines recorded; word times guessed for', guessed)
