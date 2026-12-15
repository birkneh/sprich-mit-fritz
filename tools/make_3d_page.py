"""Build 3d/index.html (the 3D version) from index.html, so both versions share everything else.

Usage:  python tools/make_3d_page.py      (run after changing index.html)
"""
import os, re

APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
THREE = 'https://cdn.jsdelivr.net/npm/three@0.170.0'
s = open(os.path.join(APP, 'index.html'), encoding='utf-8').read()

def rep(old, new, count=1):
    global s
    assert s.count(old) == count, (old, s.count(old))
    s = s.replace(old, new)

# every local file lives one folder up
s = re.sub(r'(href|src)="(?!https?:|data:|#|\.\./)([^"]+)"', r'\1="../\2"', s)
rep('<title>Sprich mit Fritz v2.2 – Learn to speak German</title>', '<title>Sprich mit Fritz v3.0 (3D) – Learn to speak German</title>')
rep('<meta name="apple-mobile-web-app-title" content="Fritz v2.2">', '<meta name="apple-mobile-web-app-title" content="Fritz v3.0">')
rep('<meta charset="utf-8">', '<meta charset="utf-8">\n  <script>window.FRITZ_BASE = \'../\'; window.FRITZ_EDITION = \'Fritz v3.0 · 3D\';</script>')
rep('<small class="ed">v2.2</small>', '<small class="ed">v3.0 3D</small>')
rep('<a class="link" href="../3d/">Try Fritz v3.0 in 3D →</a>', '<a class="link" href="../">Switch to classic Fritz v2.2 (2D) →</a>')
rep('  <script src="../js/match.js', '  <script src="../audio/mouth.js?v=3.0.0"></script>\n  <script src="../js/match.js')
rep('</body>', f'''  <script type="importmap">
    {{ "imports": {{ "three": "{THREE}/build/three.module.min.js", "three/addons/": "{THREE}/examples/jsm/" }} }}
  </script>
  <script type="module" src="../js/fox3d.js?v=3.0.0"></script>
</body>''')
os.makedirs(os.path.join(APP, '3d'), exist_ok=True)
open(os.path.join(APP, '3d', 'index.html'), 'w', encoding='utf-8').write(s)
print('wrote 3d/index.html')
