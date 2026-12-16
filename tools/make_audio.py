"""Record every German line in the app and write <out>/clips.js. Then run tools/make_mouth.py <out>.

Fritz (v2.2 / v3.0):  python tools/make_audio.py de_DE-thorsten-high.onnx           (Piper, free, offline)
Lena (v4.2):          python tools/make_audio.py eleven:<voice id> --tutor js/tutor-lena.js --out audio-lena

Lena's voice comes from ElevenLabs (or Microsoft Azure: azure:<voice name>). Both need your own key,
set in the terminal first (never put it in a file in this folder):
    export ELEVENLABS_API_KEY=...
    export AZURE_SPEECH_KEY=...   AZURE_SPEECH_REGION=westeurope   (the region of your Speech resource)
To hear the women's voices and pick one (writes tools/.work/samples/index.html):
    python tools/make_audio.py eleven --samples        (about 100 characters per voice)
    python tools/make_audio.py azure --samples
Exact timing of every sound in Lena's clips, for her lip-sync (writes <out>/align.js; ElevenLabs'
forced alignment, billed like speech-to-text: needs the key's "Forced Alignment" permission):
    python tools/make_audio.py eleven --align --tutor js/tutor-lena.js --out audio-lena
ElevenLabs model: add it after the voice id, e.g. eleven:<id>:eleven_turbo_v2_5 (half the credits);
the default, eleven_multilingual_v2, sounds best. A recording can be stopped and run again: it
carries on where it stopped, and the old voice stays until every line has the new one.
"""
import argparse, html, json, os, re, shutil, subprocess, sys, time, urllib.error, urllib.request, wave, warnings
warnings.filterwarnings('ignore')

# Needs macOS (afconvert + osascript); Piper voices also need:  pip install piper-tts
HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
ap = argparse.ArgumentParser()
ap.add_argument('model', help="Piper voice (.onnx), or azure:<voice name>")
ap.add_argument('--samples', action='store_true', help='record one line in every female voice (eleven or azure), to choose one')
ap.add_argument('--out', default='audio', help='folder for the clips (relative to the app)')
ap.add_argument('--tutor', help="a js/tutor-*.js file: record that tutor's version of every line")
ap.add_argument('--align', action='store_true', help="time every letter of the clips already in --out (ElevenLabs forced alignment), for lip-sync")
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

# ---------- ElevenLabs ----------
EL_KEY = os.environ.get('ELEVENLABS_API_KEY', '')
# ElevenLabs' own (premade) women's voices, for keys that may not list voices.
EL_WOMEN = {'Sarah': 'EXAVITQu4vr4xnSDxMaL', 'Laura': 'FGY2WhTYpPnrIDTdsKH5', 'Alice': 'Xb7hH8MSUJpSbSDYk0k2',
            'Matilda': 'XrExE9yKIg1WjnnlVkGX', 'Jessica': 'cgSgspJ2msm6clMCkdW9', 'Lily': 'pFZP5JQG7iQjIQuC4Bku',
            'Charlotte': 'XB0fDUnXU5powFXDhCwa', 'Aria': '9BWtsMINqrJLrRacOk9x', 'Rachel': '21m00Tcm4TlvDq8ikWAM'}

def eleven(path, body=None, soft=False):
    if not EL_KEY: sys.exit('Set ELEVENLABS_API_KEY in this terminal first (see the top of this file).')
    req = urllib.request.Request('https://api.elevenlabs.io/v1/' + path, data=json.dumps(body).encode() if body else None,
                                 headers={'xi-api-key': EL_KEY, 'Content-Type': 'application/json', 'User-Agent': 'make_audio'})
    last = ''
    for attempt in range(12):  # busy or slow: wait longer each time (up to about 10 minutes in all)
        try:
            with urllib.request.urlopen(req, timeout=120) as r: return r.read()
        except urllib.error.HTTPError as e:
            msg = e.read()[:300].decode('utf-8', 'replace')
            if e.code in (429, 500, 502, 503, 504):
                last = f'{e.code} {msg}'
            elif soft: return None
            elif e.code == 401: sys.exit('ElevenLabs refused the key, or the plan has no characters left: ' + msg)
            else: sys.exit(f'ElevenLabs error {e.code}: {msg}')
        except (urllib.error.URLError, TimeoutError, ConnectionError, OSError) as e:
            last = f'network: {e}'
        wait = min(90, 3 * 2 ** attempt)
        print(f'  ElevenLabs: {last[:160]} - trying again in {wait}s', flush=True)
        time.sleep(wait)
    sys.exit(f'ElevenLabs did not answer ({last[:200]}). Run the same command again later: it carries on where it stopped.')

def eleven_align(path, text):
    """ElevenLabs forced alignment: when each letter and word of `text` is said in the clip at `path`."""
    if not EL_KEY: sys.exit('Set ELEVENLABS_API_KEY in this terminal first (see the top of this file).')
    b = '----lena' + os.urandom(8).hex()
    body = (f'--{b}\r\nContent-Disposition: form-data; name="text"\r\n\r\n{text}\r\n'
            f'--{b}\r\nContent-Disposition: form-data; name="file"; filename="clip.m4a"\r\nContent-Type: audio/mp4\r\n\r\n').encode() \
        + open(path, 'rb').read() + f'\r\n--{b}--\r\n'.encode()
    req = urllib.request.Request('https://api.elevenlabs.io/v1/forced-alignment', data=body,
                                 headers={'xi-api-key': EL_KEY, 'Content-Type': f'multipart/form-data; boundary={b}', 'User-Agent': 'make_audio'})
    last = ''
    for attempt in range(12):
        try:
            with urllib.request.urlopen(req, timeout=120) as r: return json.loads(r.read())
        except urllib.error.HTTPError as e:
            msg = e.read()[:300].decode('utf-8', 'replace')
            if e.code in (429, 500, 502, 503, 504): last = f'{e.code} {msg}'
            elif e.code in (401, 403) or 'authentication_error' in msg or 'invalid_api_key' in msg or 'missing_permissions' in msg:
                sys.exit('ElevenLabs refused the key. Use the secret key itself (it starts with "sk_"), not the key ID, and make sure it has the "Forced Alignment" permission. ' + msg)
            elif e.code in (400, 422): print(f'  could not align {text[:40]!r}: {msg[:120]}', flush=True); return None
            else: sys.exit(f'ElevenLabs error {e.code}: {msg}')
        except (urllib.error.URLError, TimeoutError, ConnectionError, OSError) as e:
            last = f'network: {e}'
        wait = min(90, 3 * 2 ** attempt)
        print(f'  ElevenLabs: {last[:160]} - trying again in {wait}s', flush=True)
        time.sleep(wait)
    sys.exit(f'ElevenLabs did not answer ({last[:200]}). Run the same command again later: it carries on where it stopped.')

def eleven_wav(voice, text, dst, model='eleven_multilingual_v2'):
    # Steady (the same voice in all 1,000 lines), close to the original, warm, a touch unhurried.
    pcm = eleven(f'text-to-speech/{voice}?output_format=pcm_24000', {
        'text': text, 'model_id': model,
        'voice_settings': {'stability': 0.55, 'similarity_boost': 0.8, 'style': 0.15, 'use_speaker_boost': True, 'speed': 0.95}})
    with wave.open(dst, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(pcm)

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
    out = os.path.join(SP, 'samples'); os.makedirs(out, exist_ok=True)
    line = 'Hallo! Ich bin Lena, deine Deutschlehrerin. Wie geht es dir heute? Super, das hast du sehr gut gesagt!'
    if MODEL.startswith('eleven'):
        listed = eleven('voices', soft=True)  # needs the key's "Voices: Read" permission
        if listed is None:
            print("This key can't list voices (no 'Voices: Read' permission): sampling ElevenLabs' own women's voices.", flush=True)
            listed = json.dumps({'voices': [{'name': n, 'voice_id': i, 'labels': {'gender': 'female'}} for n, i in EL_WOMEN.items()]})
        voices = [v for v in json.loads(listed)['voices'] if (v.get('labels') or {}).get('gender') == 'female']
        voices = [{'ShortName': f"{v['name'].split(' ')[0]}-{v['voice_id']}", 'id': v['voice_id'],
                   'VoiceType': ', '.join(x for x in [(v.get('labels') or {}).get('accent'), (v.get('labels') or {}).get('description') or (v.get('labels') or {}).get('descriptive')] if x)} for v in voices]
    else:
        voices = json.loads(azure('voices/list'))
        voices = [v for v in voices if v.get('Locale') == 'de-DE' and v.get('Gender') == 'Female']
    rows = []
    for v in voices:
        name = v['ShortName']; wav = os.path.join(out, name + '.wav'); m4a = os.path.join(out, name + '.m4a')
        if 'id' in v: eleven_wav(v['id'], line, wav)
        else: azure_wav(name, line, wav)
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

def speakable(t):
    # Read „quotes“ and dashes naturally; keep everything else as written.
    return t.replace('„', '').replace('“', '').replace('–', ',').replace('…', '.')

LETTER = re.compile(r'[^\W_]', re.UNICODE)
def align_code(t, r):
    """One clip's timing as stored in align.js, or None if the aligned words don't match the line's words."""
    words = [w for w in norm(t).split(' ') if LETTER.search(w)]
    got = [w for w in (r or {}).get('words', []) if LETTER.search(w.get('text', ''))]
    chars = [c for c in (r or {}).get('characters', []) if LETTER.search(c.get('text', ''))]
    if not r or len(got) != len(words): return None
    cs = lambda x: max(0, round(x * 100))
    out, k = [], 0
    for w in got:
        n = len(LETTER.findall(w['text']))
        letters = [cs(c['start']) for c in chars[k:k + n]]; k += n
        out.append(','.join(map(str, [cs(w['start']), cs(w['end'])] + letters)))
    return ';'.join(out)

if args.align:
    # For each clip: its words (as the app splits them: at spaces, keeping those with a letter or digit),
    # each as start,end then the start of each of its letters, in hundredths of a second.
    # Stored as "s,e,c1,c2…;s,e,…" per clip in <out>/align.js, read by js/lena-human.js.
    path = os.path.join(OUT, 'align.js')
    try: ALIGN = json.loads(open(path, encoding='utf-8').read().split('const ALIGN = ', 1)[1].rstrip().rstrip(';'))
    except (OSError, IndexError, ValueError): ALIGN = {}
    def write():
        with open(path, 'w', encoding='utf-8') as f:
            f.write('// Generated by tools/make_audio.py --align (ElevenLabs forced alignment): for each clip, its words as\n'
                    '// start,end,<start of each letter> in hundredths of a second, words split by ";". Used for Lena\'s lip-sync.\n')
            f.write('const ALIGN = ' + json.dumps(ALIGN, separators=(',', ':'), sort_keys=True) + ';\n')
    todo = [(h, t) for h, t in hashes.items() if h not in ALIGN and os.path.exists(os.path.join(OUT, f'{h}.m4a'))]
    print(f'{len(todo)} clips to time ({len(ALIGN)} done before)', flush=True)
    bad = 0
    for i, (h, t) in enumerate(todo):
        code = align_code(t, eleven_align(os.path.join(OUT, f'{h}.m4a'), speakable(t)))
        if not code:
            bad += 1; print(f'  skipped (words did not match): {t[:60]}', flush=True); continue
        ALIGN[h] = code
        if (i + 1) % 50 == 0: write(); print(f'{i + 1} of {len(todo)} timed', flush=True)
    write()
    print(f'done: {len(ALIGN)} clips timed in {os.path.relpath(path, APP)}' + (f', {bad} skipped (they keep the old lip-sync)' if bad else ''))
    sys.exit()

AZURE = MODEL.startswith('azure:') and MODEL[6:]
ELEVEN = MODEL.startswith('eleven:') and MODEL[7:].split(':')
if ELEVEN:
    ELEVEN = (ELEVEN[0], ELEVEN[1] if len(ELEVEN) > 1 else 'eleven_multilingual_v2')
    AZURE = None
CLOUD = AZURE or (ELEVEN and 'eleven-' + ELEVEN[0])
try: same_voice = f'from {MODEL}:' in open(os.path.join(OUT, 'clips.js'), encoding='utf-8').readline()
except OSError: same_voice = False
if CLOUD and same_voice:
    CLOUD = None  # the folder already has this voice: record only the new lines, straight into it
    print('same voice as the recordings already there: only new lines are recorded', flush=True)
elif CLOUD:
    # A new voice: record into a work folder first, so the old voice stays until every line has the new one.
    FINAL, OUT = OUT, os.path.join(SP, 'rec-' + CLOUD)
    os.makedirs(OUT, exist_ok=True)
    print(f'{len(hashes)} lines, {sum(len(t) for t in hashes.values())} characters', flush=True)
else:
    from piper import PiperVoice, SynthesisConfig
    voice = PiperVoice.load(MODEL)
    cfg = SynthesisConfig(length_scale=1.05, noise_scale=0.6, noise_w_scale=0.7)

t0 = time.time(); made = 0
for i, (h, t) in enumerate(hashes.items()):
    dst = os.path.join(OUT, f'{h}.m4a')
    if os.path.exists(dst): continue
    wav = os.path.join(TMP, f'{h}.wav')
    if ELEVEN:
        eleven_wav(ELEVEN[0], speakable(t), wav, ELEVEN[1])
    elif AZURE:
        azure_wav(AZURE, speakable(t), wav)
    else:
        with wave.open(wav, 'wb') as wf:
            voice.synthesize_wav(speakable(t), wf, syn_config=cfg)
    subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '40000', '-q', '127', wav, dst], check=True)
    os.remove(wav); made += 1
    if made % 100 == 0: print(f'{made} done, {time.time()-t0:.0f}s', flush=True)

keep = set(hashes)
if CLOUD:  # every line is recorded: now replace the old voice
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
    f.write(f'const CLIPS_VERSION = {2 if (AZURE or ELEVEN) else 1};  // in the clips\' links: a new voice must not come from old caches\n')
    f.write('const CLIPS = "' + ' '.join(sorted(keep)) + '";\n')
size = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
print(f'made {made}, total {len(keep)} clips, {size/1e6:.1f} MB, {time.time()-t0:.0f}s')
