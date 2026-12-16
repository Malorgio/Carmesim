#!/usr/bin/env python3
"""Rebuilds assets/audio from the original CC0 files listed in audio-manifest.json.
Needs macOS (afconvert) and Python 3. Nothing else. --check only verifies that every file is present."""
import array, hashlib, json, pathlib, shutil, subprocess, sys, tempfile, urllib.request, wave, zipfile
here = pathlib.Path(__file__).resolve().parent; out = here.parent / 'assets' / 'audio'; man = json.loads((here / 'audio-manifest.json').read_text())
if '--check' in sys.argv:
    miss = [f['file'] for f in man['files'] if not (out / f['file']).is_file()]; print('missing: ' + ', '.join(miss) if miss else f"{len(man['files'])} audio files present"); sys.exit(bool(miss))
if not shutil.which('afconvert'): sys.exit('afconvert not found: run this on macOS.')
out.mkdir(parents=True, exist_ok=True)

def polish(path):  # trim silence, cap the length, normalise and fade out
    with wave.open(str(path)) as w: a = array.array('h', w.readframes(w.getnframes()))
    pk = max(map(abs, a)) or 1; i = next(k for k, v in enumerate(a) if abs(v) > pk * .02); j = len(a) - next(k for k, v in enumerate(reversed(a)) if abs(v) > pk * .01)
    b = a[max(0, i - 100):j][:44100 * (7 if path.stem in ('defeat', 'victory', 'turn') else 2)]; gain = 26000 / pk; fade = min(len(b) // 3, 11025)
    for k in range(len(b)): b[k] = max(-32767, min(32767, int(b[k] * gain * (min(1, (len(b) - k) / fade) if fade else 1))))
    with wave.open(str(path), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(44100); w.writeframes(b.tobytes())

with tempfile.TemporaryDirectory() as t:
    t = pathlib.Path(t); got = {}
    for k, s in man['sources'].items():
        p = t / (k + pathlib.Path(s['url']).suffix); print('fetching', s['title'])
        with urllib.request.urlopen(urllib.request.Request(s['url'], headers={'User-Agent': 'asset-fetch'}), timeout=120) as r: p.write_bytes(r.read())
        if hashlib.sha256(p.read_bytes()).hexdigest() != s['sha256']: sys.exit(f"{s['url']}: checksum mismatch")
        got[k] = p
    for f in man['files']:
        p, to = got[f['source']], out / f['file']
        if f.get('member'):
            with zipfile.ZipFile(p) as z: n = next(n for n in z.namelist() if n.split('/')[-1] == f['member']); p = t / ('m-' + f['member']); p.write_bytes(z.read(n))
        if to.suffix == p.suffix == '.mp3': shutil.copy(p, to); continue
        if to.suffix == '.m4a':
            mid = t / (to.stem + '.wav'); subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEI16', p, mid], check=True)
            subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '64000' if to.stem == 'ambience' else '112000', mid, to], check=True); continue
        subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEI16@44100', '-c', '1', p, to], check=True); polish(to)
print('done:', out)
