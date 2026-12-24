"""Make the copy of "Fritz erzählt" that runs inside Claude as an artifact:  python3 tools/make_claude_page.py <folder>
The same app, with each story's recordings packed into one file."""
import base64, json, os, re, shutil, subprocess, sys
APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1]
JS = """const {STORIES,LINES}=require(process.argv[1]);const o={lines:Object.values(LINES).flatMap(v=>Array.isArray(v[0])?v.map(x=>x[0]):[v[0]])};
for(const s of STORIES)o[s.id]=[...s.s.map(x=>x.de),...s.q.flatMap(q=>[q.de,q.a]),...s.ask.map(q=>q.a),...s.neu.map(w=>w.de),...s.mc.map(q=>q.de),...s.rf.map(q=>q.de)];console.log(JSON.stringify(o))"""
def key(t):
    h = 0x811c9dc5
    for ch in re.sub(r'\s+', ' ', t).strip(): h = ((h ^ ord(ch)) * 0x01000193) & 0xffffffff
    return f'{h:08x}'
for d in ('js', 'css', 'audio-stories', 'audio-packs'): os.makedirs(os.path.join(OUT, d), exist_ok=True)
page = open(os.path.join(APP, 'index.html'), encoding='utf-8').read()
page = re.sub(r'\?v=[0-9.]+"', '"', page)
page = re.sub(r'  <link rel="(apple-touch-icon|icon)".*\n', '', page)
page = page.replace('  <script src="js/dict.js">', '  <script src="js/packs.js"></script>\n  <script src="js/dict.js">')
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(page)
for f in ['css/stories.css', 'audio-stories/clips.js', 'audio-stories/times.js', 'js/packs.js'] + re.findall(r'src="(js/[^"]+)"', page): shutil.copy(os.path.join(APP, f), os.path.join(OUT, f))
for id_, lines in json.loads(subprocess.check_output(['node', '-e', JS, os.path.join(APP, 'js/stories.js')])).items():
    pack = {key(t): base64.b64encode(open(os.path.join(APP, 'audio-stories', key(t) + '.mp3'), 'rb').read()).decode() for t in lines}
    json.dump(pack, open(os.path.join(OUT, 'audio-packs', id_ + '.json'), 'w'))
