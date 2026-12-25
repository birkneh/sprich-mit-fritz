"""Give Fritz an ElevenLabs voice: records every line that Lena's recordings don't have, with the time of each word.

    export ELEVENLABS_API_KEY=...        (in the terminal only; never put the key in a file here)
    python3 tools/make_story_audio_eleven.py --check                 what it needs and what you have left
    python3 tools/make_story_audio_eleven.py EXAVITQu4vr4xnSDxMaL    Sarah, the voice of Lena

Any voice id works. It needs only Python and a key with the Text to Speech permission. It can be stopped and
run again: it carries on where it stopped, and the old voice stays until every line has the new one.
"""
import base64, json, os, re, shutil, sys, time, urllib.error, urllib.request

APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(APP, 'audio-stories')
API = os.environ.get('ELEVENLABS_URL', 'https://api.elevenlabs.io/v1/')
KEY = os.environ.get('ELEVENLABS_API_KEY') or sys.exit('First: export ELEVENLABS_API_KEY=...')
MODEL = 'eleven_turbo_v2_5'  # half a credit per character
SPEED = {'A0': 0.8, 'A1': 0.85, 'A2': 0.92, 'B1': 0.98}
LINES = json.load(open(os.path.join(APP, 'tools', 'story_lines.json'), encoding='utf-8'))  # [hash, text, level]

def call(path, body=None):
    req = urllib.request.Request(API + path, data=json.dumps(body).encode() if body else None, headers={'xi-api-key': KEY, 'Content-Type': 'application/json'})
    for attempt in range(8):
        try:
            with urllib.request.urlopen(req, timeout=120) as r: return json.loads(r.read())
        except urllib.error.HTTPError as e:
            msg = e.read()[:300].decode('utf-8', 'replace')
            if e.code != 429 and e.code < 500: sys.exit(f'ElevenLabs said no ({e.code}): {msg}\nWhat is recorded so far is kept. Run the same command again later.')
        except OSError as e: msg = str(e)
        time.sleep(min(60, 2 ** attempt))
    sys.exit(f'ElevenLabs did not answer: {msg}\nRun the same command again later.')

def spoken(t): return re.sub('[„“]', '', t)

def word_times(text, al):
    """When each word starts, in ms: the app splits a line at its spaces, and so does this."""
    out, new = [], True
    for c, s in zip(al['characters'], al['character_start_times_seconds']):
        if c.isspace(): new = True
        elif new: out.append(round(s * 1000)); new = False
    return ' '.join(map(str, out)) if len(out) == len(text.split()) else None

chars = sum(len(spoken(t)) for _, t, _ in LINES)
if len(sys.argv) != 2: sys.exit(__doc__)
if sys.argv[1] == '--check':
    s = call('user/subscription')
    print(f"{len(LINES)} lines need about {chars // 2} credits. You have {s['character_limit'] - s['character_count']} left.")
    sys.exit()
VOICE = sys.argv[1]
WORK = os.path.join(APP, 'tools', '.work', 'stories-' + VOICE)
os.makedirs(WORK, exist_ok=True)
for i, (h, text, level) in enumerate(LINES):
    mp3, tim = os.path.join(WORK, h + '.mp3'), os.path.join(WORK, h + '.json')
    if not os.path.exists(tim):
        r = call(f'text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_64', {'text': spoken(text), 'model_id': MODEL, 'language_code': 'de',
                 'voice_settings': {'stability': 0.5, 'similarity_boost': 0.8, 'style': 0.15, 'speed': SPEED[level]}})
        open(mp3, 'wb').write(base64.b64decode(r['audio_base64']))
        json.dump(word_times(text, r['alignment']) if r.get('alignment') else None, open(tim, 'w'))
    if (i + 1) % 50 == 0: print(i + 1, 'of', len(LINES), flush=True)

TIMES = os.path.join(OUT, 'times.js')
times = json.loads(open(TIMES, encoding='utf-8').read().split('=', 1)[1].rstrip(';\n '))  # Lena's lines keep theirs
for h, _, _ in LINES:
    shutil.copy(os.path.join(WORK, h + '.mp3'), OUT)
    t = json.load(open(os.path.join(WORK, h + '.json')))
    if t: times[h] = t
open(TIMES, 'w').write('const TIMES = ' + json.dumps(times, separators=(',', ':')) + ';\n')
v = str(int(time.time()))  # new links, so phones fetch the new voice
page = os.path.join(APP, 'index.html'); s = open(page, encoding='utf-8').read()
s = re.sub(r"window\.FRITZ_EXT = '[^']*'", f"window.FRITZ_EXT = 'mp3?v={v}'", s)
s = re.sub(r'(audio-stories/(?:clips|times)\.js)\?v=[0-9.]+', rf'\1?v={v}', s)
open(page, 'w', encoding='utf-8').write(s)
print(f'Done: {len(LINES)} lines in the new voice. Put it online with:\n  git add -A && git commit -m "New voice for Fritz" && git push')
