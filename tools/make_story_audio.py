"""Record the stories in a clear lady voice. Writes audio-stories/*.mp3, clips.js (the list) and
times.js (when each word starts, in milliseconds, for the highlighting while Fritz reads).

1. Lines that Lena already has (audio-lena/, ElevenLabs' "Sarah"; their text is in tools/lena_lines.json) are reused.
2. All others are spoken by Supertonic 3 (free, offline, voice F1). A take is checked with speech recognition
   (Whisper small) and repeated if it is misheard; the best take is kept.
Every clip gets the same loudness. Only new lines are recorded.

    pip install sherpa-onnx piper-tts onnx librosa        (also needs node and ffmpeg)
    MODELS=<folder> python3 tools/make_story_audio.py
MODELS holds, unpacked from github.com/k2-fsa/sherpa-onnx/releases (tts-models, asr-models):
    sherpa-onnx-supertonic-3-tts-int8-2026-05-11, sherpa-onnx-whisper-small, vits-piper-de_DE-eva_k-x_low
    (for the last one, once: python3 -m piper_tts.patch_voice_with_alignment <its .onnx>; it only gives the word times)
"""
import json, os, re, subprocess, sys
import librosa, numpy as np, sherpa_onnx as so
from piper_tts import PiperVoice, SynthesisConfig

APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT, M = os.path.join(APP, 'audio-stories'), os.environ['MODELS']
SPEED = {'A0': 0.78, 'A1': 0.84, 'A2': 0.9, 'B1': 0.95}
SR = 32000
os.makedirs(OUT, exist_ok=True)

def key(t):  # the same hash as in js/speech.js
    h = 0x811c9dc5
    for ch in re.sub(r'\s+', ' ', t).strip(): h = ((h ^ ord(ch)) * 0x01000193) & 0xffffffff
    return f'{h:08x}'
def bare(t): return re.sub('[„“]', '', t).rstrip('.!') .strip()
def spoken(t):
    t = re.sub('[„“]', '', t).replace('1989', 'neunzehnhundertneunundachtzig').replace('Psst', 'Pst').replace('psst', 'pst')
    return t if t[-1] in '.!?:,' else t + '.'
def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, 'float32')

def save(x, dst):
    """Clearer and louder: cut the rumble, lift the consonants, even out, then the same speech level for all."""
    p = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af',
                        'highpass=f=85,equalizer=f=3300:t=q:w=0.9:g=3,acompressor=threshold=-26dB:ratio=3:attack=5:release=90',
                        '-f', 'f32le', '-'], input=x.astype('<f4').tobytes(), capture_output=True, check=True).stdout
    x = np.frombuffer(p, 'float32').copy()
    e = librosa.feature.rms(y=x, frame_length=1024, hop_length=256)[0]
    level = np.sqrt(np.mean(e[e > e.max() * 0.12] ** 2))
    x *= 10 ** (-12.5 / 20) / level
    x = np.where(np.abs(x) > 0.7, np.sign(x) * (0.7 + 0.22 * np.tanh((np.abs(x) - 0.7) / 0.22)), x)  # soft limit
    x = np.concatenate([x, np.zeros(int(SR * 0.15), 'float32')])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '56k', dst], input=x.astype('<f4').tobytes(), check=True)

def trim(x, at=0.012):
    on = np.nonzero(np.abs(x) > at * max(0.2, np.abs(x).max()))[0]
    return x[max(0, on[0] - SR // 40):on[-1] + SR // 12], max(0, on[0] - SR // 40) / SR

def spread(words, sec):
    w = np.cumsum([0] + [len(x) + 1 for x in words]); return [round(x / w[-1] * sec * 1000) for x in w[:-1]]

# ---------- Lena ----------
LENA = {}
for t in json.load(open(os.path.join(APP, 'tools', 'lena_lines.json'), encoding='utf-8')): LENA.setdefault(bare(t), t)
LENA['Nein'] = 'nein'
ALIGN = json.loads(open(os.path.join(APP, 'audio-lena', 'align.js'), encoding='utf-8').read().split('const ALIGN = ', 1)[1].rstrip().rstrip(';'))
def lena(text, dst):
    src = LENA[bare(text)]
    x, off = trim(load(os.path.join(APP, 'audio-lena', key(src) + '.m4a')))
    save(x, dst)
    words = text.split(); said = [i for i, w in enumerate(words) if re.search(r'[^\W_]', w)]
    code = ALIGN.get(key(src), '').split(';')
    if len(code) != len(said): return spread(words, len(x) / SR)
    ms, last = [], 0
    for i in range(len(words)):
        if i in said: last = max(0, round(int(code[said.index(i)].split(',')[0]) * 10 - off * 1000))
        ms.append(last)
    return ms

# ---------- the lady voice ----------
D = os.path.join(M, 'sherpa-onnx-supertonic-3-tts-int8-2026-05-11', '')
W = os.path.join(M, 'sherpa-onnx-whisper-small', 'small-')
tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(num_threads=2, supertonic=so.OfflineTtsSupertonicModelConfig(
    duration_predictor=D + 'duration_predictor.int8.onnx', text_encoder=D + 'text_encoder.int8.onnx', vector_estimator=D + 'vector_estimator.int8.onnx',
    vocoder=D + 'vocoder.int8.onnx', tts_json=D + 'tts.json', unicode_indexer=D + 'unicode_indexer.bin', voice_style=D + 'voice.bin'))))
asr = so.OfflineRecognizer.from_whisper(encoder=W + 'encoder.int8.onnx', decoder=W + 'decoder.int8.onnx', tokens=W + 'tokens.txt', language='de', num_threads=2)
guide = PiperVoice.load(os.path.join(M, 'vits-piper-de_DE-eva_k-x_low', 'de_DE-eva_k-x_low.onnx'))
NUM = dict(zip('0 1 2 3 4 5 6 7 8 9 10 11 12 15 20 25 30 40 49 50 70 80 100 200 1989'.split(), 'null ein zwei drei vier fünf sechs sieben acht neun zehn elf zwölf fünfzehn zwanzig fünfundzwanzig dreißig vierzig neunundvierzig fünfzig siebzig achtzig hundert zweihundert neunzehnhundertneunundachtzig'.split()))
def flat(t):
    t = re.sub(r'\d+', lambda m: NUM.get(m.group(), m.group()), t.lower()).replace('ß', 'ss').replace('isst', 'ist')
    return re.sub(r'[^a-zäöü0-9]', '', t)
def off(a, b):
    p = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        c = [i]
        for j, y in enumerate(b, 1): c.append(min(p[j] + 1, c[-1] + 1, p[j - 1] + (x != y)))
        p = c
    return p[-1] / max(1, len(a))
def hear(x, before=None):
    s = asr.create_stream(); s.accept_waveform(SR, np.concatenate([np.zeros(SR // 3) if before is None else before, np.zeros(SR // 3), x, np.zeros(SR // 3)]).astype('float32')); asr.decode_stream(s); return s.result.text
CONTEXT = load(os.path.join(APP, 'audio-lena', key(LENA[bare('Meine Eltern wohnen in Hamburg.')]) + '.m4a'))
def misheard(text, x):
    """0 = understood perfectly. Very short clips are also judged after a German sentence, which helps the checker."""
    e = off(flat(spoken(text)), flat(hear(x)))
    if e < 0.04: return e
    m = re.split(r'Hamburg\W*', hear(x, CONTEXT), maxsplit=1)
    return min(e, off(flat(spoken(text)), flat(m[1])) if len(m) > 1 else 1)

def word_times(text, x):
    """Match the take with a guide voice whose word times are known (dynamic time warping)."""
    words, audio, starts, at = text.split(), [], [], 0
    for c in guide.synthesize(spoken(text), SynthesisConfig(length_scale=1.2), include_alignments=True):
        new, t = True, at
        for a in c.phoneme_alignments:
            if a.phoneme == ' ': new = True
            elif new and (a.phoneme.isalpha() or a.phoneme in 'ˈˌ'): starts.append(t); new = False
            t += a.num_samples
        audio.append(c.audio_float_array); at += len(c.audio_float_array); rate = c.sample_rate
    if len(starts) != len(words): return spread(words, len(x) / SR)
    f = lambda y, r: librosa.feature.mfcc(y=librosa.resample(y, orig_sr=r, target_sr=16000), sr=16000, n_mfcc=13, hop_length=160, n_fft=400)
    cm = lambda m: (m - m.mean(1, keepdims=True)) / (m.std(1, keepdims=True) + 1e-6)
    path = librosa.sequence.dtw(cm(f(np.concatenate(audio), rate)), cm(f(x, SR)))[1][::-1]
    ms, last = [], 0
    for s in starts:
        k = np.searchsorted(path[:, 0], s / rate * 100); last = max(last, int(path[min(k, len(path) - 1), 1]) * 10); ms.append(last)
    ms[0] = 0
    return ms

def speak(text, speed, steps):
    g = so.GenerationConfig(); g.sid = 0; g.num_steps = steps; g.speed = speed; g.extra['lang'] = 'de'
    a = tts.generate(text, g)
    return librosa.resample(np.array(a.samples, 'float32'), orig_sr=a.sample_rate, target_sr=SR)

LONG = {}
def after(lead, text, speed, steps):
    """Say a German lead-in first and cut it off at its pause: alone, short lines can slip into an English accent."""
    x = speak(lead + text, speed, steps)
    if (lead, speed) not in LONG: LONG[lead, speed] = len(trim(speak(lead.strip(' :') + '.', speed, 8))[0]) / 320
    want = LONG[lead, speed]
    e = librosa.feature.rms(y=x, frame_length=1024, hop_length=320)[0]; q, best, i = e < e.max() * 0.05, None, 0
    while i < len(q):
        j = i
        while j < len(q) and q[j]: j += 1
        if j - i >= 7 and i > 10 and j < len(q) - 3 and (best is None or j - i - abs(i - want) * 0.5 > best[0]): best = (j - i - abs(i - want) * 0.5, j)
        i = max(j, i + 1)
    return None if best is None or abs(best[1] - want) > 60 else trim(x[max(0, best[1] * 320 - 600):])[0]

LEADS = ['Auf Deutsch sagen wir: ', 'Wir lesen jetzt zusammen: ', 'Die Lehrerin sagt: ', 'Auf Deutsch heißt das: ']
def lady(text, level, dst, best=None, takes=6):
    for take in range(takes):
        speed, steps = SPEED[level] + 0.03 * (take % 3), 8 + 2 * (take > 3)
        x = after(LEADS[take % 4], spoken(text), speed, steps) if take < takes - 1 else trim(speak(spoken(text), speed, steps))[0]
        if x is None or len(x) < SR * 0.2 or len(x) > SR * (1 + len(text) * 0.13): continue
        e = misheard(text, x)
        if best is None or e < best[0]: best = (e, x)
        if e < 0.04: break
    save(best[1], dst)
    return word_times(text, best[1]), best[0]

lines, wanted = json.loads(subprocess.check_output(['node', os.path.join(APP, 'tools', 'story_texts.js')])), {}
for text, level in lines: wanted.setdefault(key(text), (text, level))
LOG = os.path.join(APP, 'tools', '.work', 'done.json'); os.makedirs(os.path.dirname(LOG), exist_ok=True)
done = json.load(open(LOG)) if os.path.exists(LOG) else {}  # hash: [who, times, how much was misheard]
for n, (h, (text, level)) in enumerate(wanted.items()):
    dst = os.path.join(OUT, h + '.mp3')
    if h in done and os.path.exists(dst): continue
    if bare(text) in LENA and LENA[bare(text)].endswith('?') == text.rstrip('“').endswith('?'): done[h] = ['lena', lena(text, dst), 0]
    else: t, e = lady(text, level, dst); done[h] = ['lady', t, round(e, 2)]
    if n % 25 == 0: json.dump(done, open(LOG, 'w')); print(n, 'of', len(wanted), flush=True)
for h, (text, level) in wanted.items():  # a second round for the lines that were misheard most
    if done[h][0] == 'lady' and done[h][2] >= 0.04 and len(done[h]) < 4:
        dst = os.path.join(OUT, h + '.mp3'); keep = open(dst, 'rb').read()
        t, e = lady(text, level, dst)
        if e <= done[h][2]: done[h] = ['lady', t, round(e, 2), 2]
        else: open(dst, 'wb').write(keep); done[h] = done[h][:3] + [2]
        json.dump(done, open(LOG, 'w'))
done = {h: done[h] for h in sorted(wanted)}
json.dump(done, open(LOG, 'w'))
for f in os.listdir(OUT):
    if f.endswith('.mp3') and f[:-4] not in wanted: os.remove(os.path.join(OUT, f))
open(os.path.join(OUT, 'times.js'), 'w').write('const TIMES = ' + json.dumps({h: ' '.join(map(str, v[1])) for h, v in done.items()}, separators=(',', ':')) + ';\n')
open(os.path.join(OUT, 'clips.js'), 'w').write("const CLIPS = '" + ' '.join(done) + "';\n")
json.dump([[h, *wanted[h]] for h in wanted if done[h][0] == 'lady'], open(os.path.join(APP, 'tools', 'story_lines.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print(len(done), 'lines;', sum(v[0] == 'lena' for v in done.values()), 'from Lena; misheard:', [(wanted[h][0], v[2]) for h, v in done.items() if v[2] > 0.12])
