"""Make the Lena v4.1 avatar small enough for phones (about 37 MB → a few MB), keeping every face shape.

Usage:  python tools/slim_avatar.py <mpfb.glb> avatars/lena.glb
Source: mpfb.glb from https://github.com/met4citizen/TalkingHead (avatars/), made with Blender + MPFB, CC0.

What it does:
- drops the lighting (NORMAL) part of the face shapes, which the app doesn't need,
- stores each face shape only where it actually moves vertices (all-zero shapes take no space),
  as 16-bit numbers (KHR_mesh_quantization: 0.03 mm steps, far below what you can see),
- re-saves the textures smaller (JPEG where there's no transparency),
- turns the dark red irises a natural warm brown, the grey teeth whiter and the gums a natural pink.
Needs Pillow and numpy.
"""
import io, json, struct, sys
import numpy as np
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
b = open(src, 'rb').read()
clen = struct.unpack('<I', b[12:16])[0]
g = json.loads(b[20:20 + clen])
BIN = 20 + clen + 8
bv, A = g['bufferViews'], g['accessors']
COMP = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NCOMP = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

def view_bytes(i):
    v = bv[i]
    return b[BIN + v.get('byteOffset', 0): BIN + v.get('byteOffset', 0) + v['byteLength']]

def read(ai):
    a = A[ai]
    n, k, dt = a['count'], NCOMP[a['type']], COMP[a['componentType']]
    if 'bufferView' in a:
        v = bv[a['bufferView']]
        stride = v.get('byteStride')
        raw = view_bytes(a['bufferView'])[a.get('byteOffset', 0):]
        if stride and stride != k * np.dtype(dt).itemsize:
            arr = np.ndarray((n, k), dt, raw, 0, (stride, np.dtype(dt).itemsize)).copy()
        else:
            arr = np.frombuffer(raw, dt, n * k).reshape(n, k).copy()
    else:
        arr = np.zeros((n, k), dt)
    if 'sparse' in a:
        s = a['sparse']
        idx = np.frombuffer(view_bytes(s['indices']['bufferView'])[s['indices'].get('byteOffset', 0):], COMP[s['indices']['componentType']], s['count'])
        val = np.frombuffer(view_bytes(s['values']['bufferView'])[s['values'].get('byteOffset', 0):], dt, s['count'] * k).reshape(-1, k)
        arr[idx] = val
    return arr

# ---- new binary chunk ----
blob = bytearray()
new_views = []
def add_view(data, target=None):
    while len(blob) % 4: blob.append(0)
    v = {'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data)}
    if target: v['target'] = target
    blob.extend(data)
    new_views.append(v)
    return len(new_views) - 1

view_map = {}
def keep_view(i):
    if i not in view_map:
        old = bv[i]
        view_map[i] = add_view(view_bytes(i), old.get('target'))
        if 'byteStride' in old: new_views[view_map[i]]['byteStride'] = old['byteStride']
    return view_map[i]

# 1) face shapes: POSITION only, sparse
stats = {'zero': 0, 'sparse': 0, 'dense': 0}
for m in g['meshes']:
    for p in m['primitives']:
        if not p.get('targets'): continue
        newt = []
        for t in p['targets']:
            ai = t['POSITION']
            d = read(ai).astype(np.float32)
            moving = np.where(np.abs(d).max(axis=1) > 1e-6)[0]
            a = A[ai]
            assert np.abs(d).max() < 1, 'face shape moves more than 1 m?'
            q = np.round(d * 32767).astype(np.int16)  # normalized SHORT
            na = {'componentType': 5122, 'normalized': True, 'count': a['count'], 'type': 'VEC3',
                  'min': q.min(axis=0).astype(int).tolist(), 'max': q.max(axis=0).astype(int).tolist()}
            if len(moving) == 0:
                stats['zero'] += 1
            elif len(moving) < 0.66 * a['count']:
                it, ct = (np.uint16, 5123) if a['count'] < 65536 else (np.uint32, 5125)
                na['sparse'] = {'count': int(len(moving)),
                                'indices': {'bufferView': add_view(moving.astype(it).tobytes()), 'componentType': ct},
                                'values': {'bufferView': add_view(q[moving].tobytes())}}
                stats['sparse'] += 1
            else:
                na['bufferView'] = add_view(q.tobytes(), 34962)
                stats['dense'] += 1
            A.append(na)
            newt.append({'POSITION': len(A) - 1})
        p['targets'] = newt

# 2) everything else keeps its data (re-packed)
used = set()
for m in g['meshes']:
    for p in m['primitives']:
        used |= set(p['attributes'].values())
        if 'indices' in p: used.add(p['indices'])
        for t in p.get('targets', []): used |= set(t.values())
for s in g.get('skins', []):
    if 'inverseBindMatrices' in s: used.add(s['inverseBindMatrices'])
for an in g.get('animations', []):
    for sm in an['samplers']: used |= {sm['input'], sm['output']}
# the face-shape accessors made in step 1 are the last ones and already point at new data
n_new = sum(len(p.get('targets', [])) for m in g['meshes'] for p in m['primitives'])
fresh = set(range(len(A) - n_new, len(A)))
for ai in sorted(used - fresh):
    a = A[ai]
    if 'bufferView' in a: a['bufferView'] = keep_view(a['bufferView'])
    if 'sparse' in a:
        a['sparse']['indices']['bufferView'] = keep_view(a['sparse']['indices']['bufferView'])
        a['sparse']['values']['bufferView'] = keep_view(a['sparse']['values']['bufferView'])

# 3) textures, smaller
LIMIT = {'young_lightskinned_female_diffuse2': 2048, 'female_casualsuit01_normal': 1024, 'female_casualsuit01_diffuse': 1024,
         'brown_eye': 512, 'ponytail01_diffuse': 1024, 'teeth': 1024, 'tongue01_diffuse': 256}
def warm_iris(I):
    """The model's irises are a dark red-brown: turn them a natural warm brown."""
    rgba = np.asarray(I.convert('RGBA')).astype(np.float32) / 255
    hsv = np.asarray(I.convert('RGB').convert('HSV')).astype(np.float32) / 255
    iris = (hsv[..., 1] > 0.42) & (hsv[..., 2] > 0.08)  # the saturated part; the whites are grey
    hsv[..., 0] = np.where(iris, 0.075, hsv[..., 0])                    # hue ~27°: brown, not red
    hsv[..., 1] = np.where(iris, hsv[..., 1] * 0.82, hsv[..., 1])
    hsv[..., 2] = np.where(iris, np.minimum(1, hsv[..., 2] * 1.12), hsv[..., 2])
    h8 = (hsv * 255).astype(np.uint8)
    rgb = Image.merge('HSV', [Image.fromarray(h8[..., k]) for k in range(3)]).convert('RGB')
    out = rgb.convert('RGBA'); out.putalpha(Image.fromarray((rgba[..., 3] * 255).astype(np.uint8)))
    return out

def fresh_teeth(I):
    """The teeth are a dull grey and the gums a deep red: make the teeth whiter, the gums a natural pink."""
    rgba = np.asarray(I.convert('RGBA')).astype(np.float32) / 255
    hsv = np.asarray(I.convert('RGB').convert('HSV')).astype(np.float32) / 255
    h, sat, val = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    enamel = sat < 0.25
    gum = ~enamel
    val = np.where(enamel, np.minimum(1, 0.25 + val * 0.95), val)                 # lift the grey
    sat = np.where(enamel, sat * 0.5, np.where(gum, sat * 0.72, sat))            # whiter teeth, softer gums
    val = np.where(gum, np.minimum(1, val * 1.15 + 0.05), val)
    h8 = (np.stack([h, sat, val], -1) * 255).astype(np.uint8)
    out = Image.merge('HSV', [Image.fromarray(h8[..., k]) for k in range(3)]).convert('RGBA')
    out.putalpha(Image.fromarray((rgba[..., 3] * 255).astype(np.uint8)))
    return out

for im in g['images']:
    I = Image.open(io.BytesIO(view_bytes(im['bufferView'])))
    if im.get('name') == 'brown_eye': I = warm_iris(I)
    if im.get('name') == 'teeth': I = fresh_teeth(I)
    size = LIMIT.get(im.get('name'), 1024)
    if I.size[0] > size: I = I.resize((size, size), Image.LANCZOS)
    out = io.BytesIO()
    alpha = I.mode == 'RGBA' and I.getchannel('A').getextrema()[0] < 250
    if im.get('name') == 'teeth': alpha = False  # the teeth material is opaque: its transparency is never used
    if alpha and im.get('name') == 'brown_eye':  # full colour: fewer colours left bands on the eye whites
        I.save(out, 'PNG', optimize=True); im['mimeType'] = 'image/png'
    elif alpha:  # hair, teeth: keep transparency, fewer colours
        I.quantize(256, method=Image.FASTOCTREE, dither=Image.NONE).save(out, 'PNG', optimize=True); im['mimeType'] = 'image/png'
    else:
        I.convert('RGB').save(out, 'JPEG', quality=86, optimize=True, progressive=False); im['mimeType'] = 'image/jpeg'
    im['bufferView'] = add_view(out.getvalue())
    print(f"  texture {im.get('name')}: {I.size[0]}px {'PNG' if alpha else 'JPEG'} {len(out.getvalue())/1e6:.2f} MB")

g['bufferViews'] = new_views
while len(blob) % 4: blob.append(0)
g['buffers'] = [{'byteLength': len(blob)}]
g['extensionsUsed'] = sorted(set(g.get('extensionsUsed', [])) | {'KHR_mesh_quantization'})
g['extensionsRequired'] = sorted(set(g.get('extensionsRequired', [])) | {'KHR_mesh_quantization'})
g.setdefault('asset', {})['extras'] = {'source': 'TalkingHead mpfb.glb (CC0), slimmed by tools/slim_avatar.py'}

js = json.dumps(g, separators=(',', ':')).encode()
while len(js) % 4: js += b' '
out = struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(js) + 8 + len(blob))
out += struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(blob), b'BIN\x00') + bytes(blob)
open(dst, 'wb').write(out)
print(f"face shapes: {stats}; {len(b)/1e6:.1f} MB → {len(out)/1e6:.1f} MB")
