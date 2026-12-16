"""Record every German line in the app and write <out>/clips.js. Then run tools/make_mouth.py <out>.

Fritz (v2.2 / v3.0):  python tools/make_audio.py de_DE-thorsten-high.onnx           (Piper, free, offline)
Lena (v4.2):          python tools/make_audio.py azure:de-DE-SeraphinaMultilingualNeural --tutor js/tutor-lena.js --out audio-lena

Lena's voice is a Microsoft Azure neural voice. It needs your own Azure Speech key, set in the
terminal first (never put it in a file in this folder):
    export AZURE_SPEECH_KEY=...   AZURE_SPEECH_REGION=westeurope   (the region of your Speech resource)
To hear every German female voice and pick one:
    python tools/make_audio.py azure --samples      → tools/.work/samples/index.html
The free tier (F0) allows only a few requests a minute, so a full recording takes about an hour;
it can be stopped and run again, and carries on where it stopped.
"""
import argparse, html, json, os, re, shutil, subprocess, sys, time, urllib.error, urllib.request, wave, warnings
warnings.filterwarnings('ignore')

# Needs macOS (afconvert + osascript); Piper voices also need:  pip install piper-tts
HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
ap = argparse.ArgumentParser()
ap.add_argument('model', help="Piper voice (.onnx), or azure:<voice name>")
ap.add_argument('--samples', action='store_true', help='Azure: record two lines in every German female voice, to choose one')
ap.add_argument('--out', default='audio', help='folder for the clips (relative to the app)')
ap.add_argument('--tutor', help="a js/tutor-*.js file: record that tutor's version of every line")
args = ap.parse_args()
MODEL = args.model
SP = os.path.join(HERE, '.work')
os.makedirs(SP, exist_ok=True)
OUT = os.path.join(APP, args.out)
TMP = os.path.join(SP, 'wav')
os.makedirs(OUT, exist_ok=True); os.makedirs(TMP, exist_ok=True)

# ---------- Azure neural voices ----------
AZ_KEY, AZ_REGION = os.environ.get('AZURE_SPEECH_KEY', ''), os.environ.get('AZURE_SPEECH_REGION', '')
def azure(path, body=None, headers=None):
    if not AZ_KEY or not AZ_REGION: sys.exit('Set AZURE_SPEECH_KEY and AZURE_SPEECH_REGION in this terminal first (see the top of this file).')
    req = urllib.request.Request(f'https://{AZ_REGION}.tts.speech.microsoft.com/cognitiveservices/{path}', data=body,
                                 headers={'Ocp-Apim-Subscription-Key': AZ_KEY, 'User-Agent': 'make_audio', **(headers or {})})
    for attempt in range(8):
        try:
            with urllib.request.urlopen(req, timeout=60) as r: return r.read()
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504):  # too many requests (the free tier's limit): wait, then retry
                wait = int(e.headers.get('Retry-After') or 0) or min(60, 5 * 2 ** attempt)
                time.sleep(wait); continue
            if e.code in (401, 403): sys.exit('Azure refused the key: check AZURE_SPEECH_KEY and AZURE_SPEECH_REGION.')
            raise
        except urllib.error.URLError: time.sleep(5)
    sys.exit('Azure did not answer; try again later (the recording carries on where it stopped).')

def azure_wav(voice, text, dst):
    # A warm, unhurried teacher: a touch slower than the voice's default.
    ssml = (f"<speak version='1.0' xml:lang='de-DE'><voice name='{voice}'><prosody rate='-6%'>"
            f"{html.escape(text, quote=False)}</prosody></voice></speak>")
    audio = azure('v1', ssml.encode('utf-8'), {'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'riff-24khz-16bit-mono-pcm'})
    open(dst, 'wb').write(audio)

def norm(t): return re.sub(r'\s+', ' ', t).strip()
def fnv(t):  # must match Speech.hash in js/speech.js
    h = 0x811c9dc5
    for ch in norm(t):
        h ^= ord(ch); h = (h * 0x01000193) & 0xffffffff
    return f'{h:08x}'

def collect():
    course = json.loads(subprocess.run(['osascript', '-l', 'JavaScript', os.path.join(HERE, 'collect_texts.js'), APP], capture_output=True, text=True, check=True).stdout)
    fixed = []
    lit = r"'((?:[^'\\]|\\.)*)'"
    for f in ['js/app.js', 'js/buddy.js']:
        s = open(os.path.join(APP, f), encoding='utf-8').read()
        fixed += [m.group(1) for m in re.finditer(r"\[\s*" + lit + r"\s*,\s*['`]", s)]
        fixed += [m.group(1) for m in re.finditer(r"(?:Buddy\.say|Speech\.speak)\(\s*" + lit, s)]
    fixed = [t.replace("\\'", "'") for t in fixed if re.search(r"[A-ZÄÖÜ]", t) and not re.search(r"[<>${}#]", t)]
    fixed += [f"{n} richtig hintereinander!" for n in (3, 5, 10, 15)]
    out, seen = [], set()
    for t in map(norm, course + fixed):
        if t and t not in seen: seen.add(t); out.append(t)
    return out

if args.samples:
    voices = json.loads(azure('voices/list'))
    voices = [v for v in voices if v.get('Locale') == 'de-DE' and v.get('Gender') == 'Female']
    out = os.path.join(SP, 'samples'); os.makedirs(out, exist_ok=True)
    line = 'Hallo! Ich bin Lena, deine Deutschlehrerin. Wie geht es dir heute? Super, das hast du sehr gut gesagt!'
    rows = []
    for v in voices:
        name = v['ShortName']; wav = os.path.join(out, name + '.wav'); m4a = os.path.join(out, name + '.m4a')
        azure_wav(name, line, wav)
        subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '64000', wav, m4a], check=True); os.remove(wav)
        rows.append(f'<p><b>{html.escape(name)}</b> <small>{html.escape(v.get("VoiceType", ""))}</small><br><audio controls src="{html.escape(name)}.m4a"></audio></p>')
        print('sample', name, flush=True)
    open(os.path.join(out, 'index.html'), 'w').write('<!DOCTYPE html><meta charset="utf-8"><title>Voices for Lena</title><body style="font:16px system-ui;margin:2em">'
        f'<h1>Voices for Lena</h1><p>{html.escape(line)}</p>' + ''.join(rows))
    print(f'{len(rows)} samples in {out}/index.html'); sys.exit()

texts = collect()
if args.tutor:  # same replacements as TUTOR.fix in the browser
    src = open(os.path.join(APP, args.tutor), encoding='utf-8').read()
    tutor = json.loads(src.split('/*JSON*/', 1)[1].split('/*END*/', 1)[0])
    def fix(t):
        for a, b in tutor['replace']: t = t.replace(a, b)
        return t
    texts = list(dict.fromkeys(norm(fix(t)) for t in texts))
hashes = {}
for t in texts:
    h = fnv(t)
    assert h not in hashes or hashes[h] == t, f'hash collision: {t!r} / {hashes[h]!r}'
    hashes[h] = t

AZURE = MODEL.startswith('azure:') and MODEL[6:]
if AZURE:
    # Record into a work folder first, so the old voice stays until every line has the new one.
    FINAL, OUT = OUT, os.path.join(SP, 'rec-' + AZURE)
    os.makedirs(OUT, exist_ok=True)
    print(f'{len(hashes)} lines, {sum(len(t) for t in hashes.values())} characters', flush=True)
else:
    from piper import PiperVoice, SynthesisConfig
    voice = PiperVoice.load(MODEL)
    cfg = SynthesisConfig(length_scale=1.05, noise_scale=0.6, noise_w_scale=0.7)

def speakable(t):
    # Read „quotes“ and dashes naturally; keep everything else as written.
    return t.replace('„', '').replace('“', '').replace('–', ',').replace('…', '.')

t0 = time.time(); made = 0
for i, (h, t) in enumerate(hashes.items()):
    dst = os.path.join(OUT, f'{h}.m4a')
    if os.path.exists(dst): continue
    wav = os.path.join(TMP, f'{h}.wav')
    if AZURE:
        azure_wav(AZURE, speakable(t), wav)
    else:
        with wave.open(wav, 'wb') as wf:
            voice.synthesize_wav(speakable(t), wf, syn_config=cfg)
    subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '40000', '-q', '127', wav, dst], check=True)
    os.remove(wav); made += 1
    if made % 100 == 0: print(f'{made} done, {time.time()-t0:.0f}s', flush=True)

keep = set(hashes)
if AZURE:  # every line is recorded: now replace the old voice
    for f in os.listdir(FINAL):
        if f.endswith('.m4a'): os.remove(os.path.join(FINAL, f))
    for f in os.listdir(OUT):
        if f.endswith('.m4a') and f[:-4] in keep: shutil.move(os.path.join(OUT, f), os.path.join(FINAL, f))
    OUT = FINAL

# drop recordings for lines that no longer exist
for f in os.listdir(OUT):
    if f.endswith('.m4a') and f[:-4] not in keep: os.remove(os.path.join(OUT, f))

with open(os.path.join(OUT, 'clips.js'), 'w') as f:
    f.write(f'// Generated by tools/make_audio.py from {os.path.basename(MODEL)}: recorded lines (FNV-1a hashes of the German text).\n')
    f.write(f'const CLIPS_VERSION = {2 if AZURE else 1};  // in the clips\' links: a new voice must not come from old caches\n')
    f.write('const CLIPS = "' + ' '.join(sorted(keep)) + '";\n')
size = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
print(f'made {made}, total {len(keep)} clips, {size/1e6:.1f} MB, {time.time()-t0:.0f}s')
