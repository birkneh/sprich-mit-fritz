"""Build the other versions' pages from index.html (Fritz v2.2), so all versions share everything else.

    3d/index.html    Fritz v3.0: the 3D fox (js/fox3d.js)
    lena/index.html  Lena v4.0: a 3D teacher in a living room (js/lena-stage.js, js/lena3d.js,
                     js/tutor-lena.js) with her own recordings in audio-lena/

Usage:  python tools/make_pages.py      (run after changing index.html; don't edit the built pages)
"""
import os, re

APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
THREE = 'https://cdn.jsdelivr.net/npm/three@0.170.0'
V = '4.0.0'  # bump to make phones fetch the new 3D files
SRC = open(os.path.join(APP, 'index.html'), encoding='utf-8').read()
IMPORTMAP = f'''  <script type="importmap">
    {{ "imports": {{ "three": "{THREE}/build/three.module.min.js", "three/addons/": "{THREE}/examples/jsm/" }} }}
  </script>
'''

def build(folder, pairs):
    s = re.sub(r'(href|src)="(?!https?:|data:|#|\.\./)([^"]+)"', r'\1="../\2"', SRC)  # files live one folder up
    for old, new in pairs:
        assert s.count(old) == 1, (folder, old, s.count(old))
        s = s.replace(old, new)
    os.makedirs(os.path.join(APP, folder), exist_ok=True)
    open(os.path.join(APP, folder, 'index.html'), 'w', encoding='utf-8').write(s)
    print('wrote', folder + '/index.html')

LINKS = '<p class="small editions">Other versions: <a class="link" href="../3d/">Fritz v3.0 (3D fox)</a> · <a class="link" href="../lena/">Lena v4.0 (3D teacher)</a></p>'

build('3d', [
    ('<title>Sprich mit Fritz v2.2 – Learn to speak German</title>', '<title>Sprich mit Fritz v3.0 (3D) – Learn to speak German</title>'),
    ('<meta name="apple-mobile-web-app-title" content="Fritz v2.2">', '<meta name="apple-mobile-web-app-title" content="Fritz v3.0">'),
    ('<meta charset="utf-8">', "<meta charset=\"utf-8\">\n  <script>window.FRITZ_BASE = '../'; window.FRITZ_EDITION = 'Fritz v3.0 · 3D';</script>"),
    ('<small class="ed">v2.2</small>', '<small class="ed">v3.0 3D</small>'),
    (LINKS, '<p class="small editions">Other versions: <a class="link" href="../">Fritz v2.2 (classic)</a> · <a class="link" href="../lena/">Lena v4.0 (3D teacher)</a></p>'),
    ('  <script src="../js/match.js', f'  <script src="../audio/mouth.js?v={V}"></script>\n  <script src="../js/match.js'),
    ('</body>', IMPORTMAP + f'  <script type="module" src="../js/fox3d.js?v={V}"></script>\n</body>'),
])

build('lena', [
    ('<title>Sprich mit Fritz v2.2 – Learn to speak German</title>', '<title>Sprich mit Lena v4.0 – Learn to speak German</title>'),
    ('content="Learn to speak German out loud with Fritz the fox:', 'content="Learn to speak German out loud with Lena, your 3D German teacher:'),
    ('<meta name="apple-mobile-web-app-title" content="Fritz v2.2">', '<meta name="apple-mobile-web-app-title" content="Lena v4.0">'),
    ('<link rel="apple-touch-icon" href="../icons/apple-touch-icon.png">', '<link rel="apple-touch-icon" href="../icons/lena-apple-touch-icon.png">'),
    ('href="../icons/icon.svg" type="image/svg+xml"', 'href="../icons/lena-192.png" type="image/png"'),
    ('href="../icons/icon-192.png" type="image/png" sizes="192x192"', 'href="../icons/lena-192.png" type="image/png" sizes="192x192"'),
    ('<meta charset="utf-8">', "<meta charset=\"utf-8\">\n  <script>window.FRITZ_BASE = '../'; window.FRITZ_AUDIO = 'audio-lena/'; window.FRITZ_EDITION = 'Lena v4.0 · 3D';</script>"),
    ('<span class="brand-mark">🦊</span><span>Sprich mit <b>Fritz</b> <small class="ed">v2.2</small></span>',
     '<span class="brand-mark">👩‍🏫</span><span>Sprich mit <b>Lena</b> <small class="ed">v4.0</small></span>'),
    ('(mic opens by itself after Fritz asks)', '(mic opens by itself after Lena asks)'),
    (LINKS, '<p class="small editions">Other versions: <a class="link" href="../">Fritz v2.2 (classic)</a> · <a class="link" href="../3d/">Fritz v3.0 (3D fox)</a></p>'),
    ('  <script src="../audio/clips.js', f'  <script src="../js/tutor-lena.js?v={V}"></script>\n  <script src="../audio-lena/clips.js'),
    ('  <script src="../js/match.js', f'  <script src="../audio-lena/mouth.js?v={V}"></script>\n  <script src="../js/match.js'),
    ('  <script src="../js/app.js', f'  <script src="../js/lena-stage.js?v={V}"></script>\n  <script src="../js/app.js'),
    ('</body>', IMPORTMAP + f'  <script type="module" src="../js/lena3d.js?v={V}"></script>\n</body>'),
])
