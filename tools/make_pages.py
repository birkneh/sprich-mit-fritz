"""Build every version's page from one template, tools/page.html, so all versions share everything else.

    index.html            the main address: opens the newest version, Lena v4.2 (keeps any #/… lesson link)
    fritz/index.html      Fritz v2.2 (classic): the flat cartoon fox (until v4.2 this was the main address)
    3d/index.html         Fritz v3.0: the 3D fox (js/fox3d.js)
    lena-doll/index.html  Lena v4.0: a 3D doll-like teacher in a living room (js/lena-stage.js, js/lena3d.js)
    lena/index.html       Lena v4.2: a realistic 3D woman on a video call who looks at you and reacts as you speak (js/lena-call.js, js/lena-human.js,
                          avatars/lena.glb, TalkingHead from a CDN)
    Both Lenas use js/tutor-lena.js and her own recordings in audio-lena/.

Usage:  python tools/make_pages.py      (run after changing tools/page.html; don't edit the built pages)
"""
import os, re

APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
THREE = 'https://cdn.jsdelivr.net/npm/three@0.170.0'
V = '4.2.10'  # bump to make phones fetch the new files (only in file links; not shown)
SRC = open(os.path.join(APP, 'tools', 'page.html'), encoding='utf-8').read()  # paths in it are as seen from the main folder
SRC = re.sub(r'\?v=[0-9][0-9.\-]*"', f'?v={V}"', SRC)
# Lena v4.1 uses TalkingHead (MIT, github.com/met4citizen/TalkingHead), which needs three.js r186.
THREE_TH = 'https://cdn.jsdelivr.net/npm/three@0.186.0'
TALKINGHEAD = 'https://cdn.jsdelivr.net/gh/met4citizen/TalkingHead@1.8.2/modules/talkinghead.mjs'
IMPORTMAP_TH = f'''  <script type="importmap">
    {{ "imports": {{ "three": "{THREE_TH}/build/three.module.min.js", "three/addons/": "{THREE_TH}/examples/jsm/", "talkinghead": "{TALKINGHEAD}" }} }}
  </script>
'''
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

LINKS = '<p class="small editions">Other versions: <a class="link" href="../3d/">Fritz v3.0 (3D fox)</a> · <a class="link" href="../lena-doll/">Lena v4.0 (3D doll)</a> · <a class="link" href="../lena/">Lena v4.2 (video call)</a></p>'
def links(*keep):
    all_ = {'2.2': '<a class="link" href="../fritz/">Fritz v2.2 (classic)</a>', '3.0': '<a class="link" href="../3d/">Fritz v3.0 (3D fox)</a>',
            '4.0': '<a class="link" href="../lena-doll/">Lena v4.0 (3D doll)</a>', '4.2': '<a class="link" href="../lena/">Lena v4.2 (video call)</a>'}
    return '<p class="small editions">Other versions: ' + ' · '.join(all_[k] for k in keep) + '</p>'

build('fritz', [
    ('<meta charset="utf-8">', "<meta charset=\"utf-8\">\n  <script>window.FRITZ_BASE = '../';</script>"),
    (LINKS, links('3.0', '4.0', '4.2')),
])

build('3d', [
    ('<title>Sprich mit Fritz v2.2 – Learn to speak German</title>', '<title>Sprich mit Fritz v3.0 (3D) – Learn to speak German</title>'),
    ('<meta name="apple-mobile-web-app-title" content="Fritz v2.2">', '<meta name="apple-mobile-web-app-title" content="Fritz v3.0">'),
    ('<meta charset="utf-8">', "<meta charset=\"utf-8\">\n  <script>window.FRITZ_BASE = '../'; window.FRITZ_EDITION = 'Fritz v3.0 · 3D';</script>"),
    ('<small class="ed">v2.2</small>', '<small class="ed">v3.0 3D</small>'),
    (LINKS, links('2.2', '4.0', '4.2')),
    ('  <script src="../js/match.js', f'  <script src="../audio/mouth.js?v={V}"></script>\n  <script src="../js/match.js'),
    ('</body>', IMPORTMAP + f'  <script type="module" src="../js/fox3d.js?v={V}"></script>\n</body>'),
])

build('lena-doll', [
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
    (LINKS, links('2.2', '3.0', '4.2')),
    ('  <script src="../audio/clips.js', f'  <script src="../js/tutor-lena.js?v={V}"></script>\n  <script src="../audio-lena/clips.js'),
    ('  <script src="../js/match.js', f'  <script src="../audio-lena/mouth.js?v={V}"></script>\n  <script src="../js/match.js'),
    ('  <script src="../js/app.js', f'  <script src="../js/lena-stage.js?v={V}"></script>\n  <script src="../js/app.js'),
    ('</body>', IMPORTMAP + f'  <script type="module" src="../js/lena3d.js?v={V}"></script>\n</body>'),
])

build('lena', [
    ('<title>Sprich mit Fritz v2.2 – Learn to speak German</title>', '<title>Sprich mit Lena v4.2 – Learn to speak German</title>'),
    ('content="Learn to speak German out loud with Fritz the fox:', 'content="Learn to speak German out loud with Lena, your German teacher on a video call:'),
    ('<meta name="apple-mobile-web-app-title" content="Fritz v2.2">', '<meta name="apple-mobile-web-app-title" content="Lena v4.2">'),
    ('<link rel="apple-touch-icon" href="../icons/apple-touch-icon.png">', '<link rel="apple-touch-icon" href="../icons/lena-apple-touch-icon.png">'),
    ('href="../icons/icon.svg" type="image/svg+xml"', 'href="../icons/lena-192.png" type="image/png"'),
    ('href="../icons/icon-192.png" type="image/png" sizes="192x192"', 'href="../icons/lena-192.png" type="image/png" sizes="192x192"'),
    ('<meta charset="utf-8">', "<meta charset=\"utf-8\">\n  <script>window.FRITZ_BASE = '../'; window.FRITZ_AUDIO = 'audio-lena/'; window.FRITZ_EDITION = 'Lena v4.2 · video call';</script>"),
    ('<span class="brand-mark">🦊</span><span>Sprich mit <b>Fritz</b> <small class="ed">v2.2</small></span>',
     '<span class="brand-mark">👩‍🏫</span><span>Sprich mit <b>Lena</b> <small class="ed">v4.2</small></span>'),
    ('(mic opens by itself after Fritz asks)', '(mic opens by itself after Lena asks)'),
    (LINKS, links('2.2', '3.0', '4.0')),
    ('  <script src="../audio/clips.js', f'  <script src="../js/tutor-lena.js?v={V}"></script>\n  <script src="../audio-lena/clips.js'),
    ('  <script src="../js/match.js', f'  <script src="../audio-lena/mouth.js?v={V}"></script>\n  <script src="../audio-lena/align.js?v={V}"></script>\n  <script src="../js/match.js'),
    ('  <script src="../js/app.js', f'  <script src="../js/lena-call.js?v={V}"></script>\n  <script src="../js/app.js'),
    ('</body>', IMPORTMAP_TH + f'  <script type="module" src="../js/lena-human.js?v={V}"></script>\n</body>'),
])

# The main address: straight to the newest version, keeping the rest of the link (#/lesson/…).
# A Home Screen icon made from it before v4.2 (Fritz v2.2) now opens Lena too.
open(os.path.join(APP, 'index.html'), 'w', encoding='utf-8').write('''<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Sprich mit Lena v4.2 – Learn to speak German</title>
  <meta name="description" content="Learn to speak German out loud with Lena, your German teacher on a video call: 35 units, 350 words and real conversations, from first words to C1.">
  <meta name="apple-mobile-web-app-title" content="Lena v4.2">
  <link rel="apple-touch-icon" href="icons/lena-apple-touch-icon.png">
  <link rel="icon" href="icons/lena-192.png" type="image/png">
  <link rel="canonical" href="lena/">
  <script>location.replace('lena/' + location.search + location.hash);</script>
  <meta http-equiv="refresh" content="0; url=lena/">
</head>
<body style="font: 18px system-ui, sans-serif; text-align: center; padding: 3em 1em">
  <p>Opening <a href="lena/">Sprich mit Lena v4.2</a>…</p>
  <p style="font-size: 15px; opacity: .7">Other versions: <a href="fritz/">Fritz v2.2 (classic)</a> · <a href="3d/">Fritz v3.0 (3D fox)</a> · <a href="lena-doll/">Lena v4.0 (3D doll)</a></p>
</body>
</html>
''')
print('wrote index.html (opens lena/)')
