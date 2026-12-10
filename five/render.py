#!/usr/bin/env python3
"""FIVE · render per shot, per scene or the whole film, and keep track of approvals.

  python3 render.py --scene 1                 render scene 1 once, cut it into its shots: renders/shots/<id>.mp4 (+ its slice of the mix)
                                              and renders/scenes/scene_1.mp4; every shot of the scene goes back to "pending"
  python3 render.py --shot 2.07 [3.11 ...]    render single shots only (?shot=<id>)
  python3 render.py --all [--cut]             the whole film -> five.mp4 + poster.jpg (warns about shots that aren't approved);
                                              --cut also cuts every scene and shot clip from that one render
  python3 render.py --audio                   rebuild the sound: cue list -> score -> ambience + foley -> voice placement, mix, master
  python3 render.py --contact [scene]         one still from the middle of every shot, tiled per scene (renders/contact/)
  python3 render.py --status                  what is approved, rejected or waiting
  python3 render.py --approve 1.01 1.02       approve shots      --approve-scene 1   approve every shot of a scene
  python3 render.py --reject 1.05 "note"      reject a shot with a note (the note is kept in approvals.json)
Options: --workers 3, --preview (960x540, quicker), --reuse (re-cut / re-mux an existing render, e.g. after a new mix),
         LIB=<library folder> (default /root/lemo-opuscar).
"""
import json, os, re, subprocess, sys, time, shutil

ROOT = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB', '/root/lemo-opuscar')
PY = os.path.join(LIB, '.venv', 'bin', 'python')
FPS = 30
APPROVALS = os.path.join(ROOT, 'approvals.json')
ENV = dict(os.environ, LEMO_ANGLE=os.environ.get('LEMO_ANGLE', 'swiftshader'))


def timeline():
    js = open(os.path.join(ROOT, 'src', 'timeline.js')).read().replace('export ', '')
    out = subprocess.run(['node', '-e', js + ';console.log(JSON.stringify({SHOTS, SCENES, DUR}))'], capture_output=True, text=True, check=True).stdout
    return json.loads(out)


TL = timeline()
SHOTS = {s['id']: s for s in TL['SHOTS']}
SCENES = {s['id']: s for s in TL['SCENES']}


def load_ap():
    ap = json.load(open(APPROVALS)) if os.path.exists(APPROVALS) else {}
    for sid, s in SHOTS.items():
        ap.setdefault(sid, {'scene': s['scene'], 'what': s['what'], 'status': 'not rendered', 'version': 0, 'notes': []})
    return ap


def save_ap(ap):
    json.dump(dict(sorted(ap.items(), key=lambda kv: [int(x) for x in kv[0].split('.')])), open(APPROVALS, 'w'), indent=1)


def run(cmd, **kw):
    print('  $', ' '.join(cmd) if isinstance(cmd, list) else cmd, flush=True)
    subprocess.run(cmd, check=True, **kw)


def arg(name, default=None):
    if name in sys.argv:
        i = sys.argv.index(name); return sys.argv[i + 1] if i + 1 < len(sys.argv) else default
    return default


SIZE = '960x540' if '--preview' in sys.argv else '1920x1080'
WORKERS = arg('--workers', '3')
GRAIN = 'noise=alls=3:allf=t'


def render_video(q, out):
    os.makedirs(os.path.dirname(out), exist_ok=True)
    if '--reuse' in sys.argv and os.path.exists(out):
        print('  reusing', os.path.relpath(out, ROOT)); return
    run(['node', 'core/render/video.mjs', ROOT, '--fps', str(FPS), '--workers', WORKERS, '--size', SIZE, '--q', q, '--out', out], cwd=LIB, env=ENV)


def mux(video, t0, dur, out, vstart=0.0):
    """cut [vstart, vstart+dur] of a rendered video, add [t0, t0+dur] of the master mix"""
    os.makedirs(os.path.dirname(out), exist_ok=True)
    mix = os.path.join(ROOT, 'stems', 'mix.wav')
    a = ['-ss', f'{t0:.4f}', '-t', f'{dur:.4f}', '-i', mix] if os.path.exists(mix) else []
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-ss', f'{vstart:.4f}', '-i', video, *a, '-t', f'{dur:.4f}', '-map', '0:v']
    if a: cmd += ['-map', '1:a', '-c:a', 'aac', '-b:a', '256k']
    cmd += ['-vf', GRAIN, '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-tune', 'grain', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out]
    run(cmd)


def mark(ap, ids):
    for sid in ids:
        e = ap[sid]; e['version'] = e.get('version', 0) + 1; e['status'] = 'pending'
        e['rendered'] = time.strftime('%Y-%m-%d %H:%M:%S'); e['file'] = f'renders/shots/{sid}.mp4'


def do_scene(n):
    sc = SCENES[n]; ap = load_ap()
    tmp = os.path.join(ROOT, 'renders', 'tmp', f'scene_{n}_video.mp4')
    render_video(f'scene={n}', tmp)
    ids = [sid for sid, s in SHOTS.items() if s['scene'] == n]
    for sid in ids:
        s = SHOTS[sid]
        mux(tmp, s['t0'], s['t1'] - s['t0'], os.path.join(ROOT, 'renders', 'shots', f'{sid}.mp4'), vstart=s['t0'] - sc['t0'])
    os.makedirs(os.path.join(ROOT, 'renders', 'scenes'), exist_ok=True)
    mux(tmp, sc['t0'], sc['t1'] - sc['t0'], os.path.join(ROOT, 'renders', 'scenes', f'scene_{n}.mp4'))
    mark(ap, ids); save_ap(ap)
    print(f'scene {n}: renders/scenes/scene_{n}.mp4 and {len(ids)} shot clips in renders/shots/')


def do_shots(ids):
    ap = load_ap()
    for sid in ids:
        if sid not in SHOTS: sys.exit(f'no shot {sid}')
        s = SHOTS[sid]; tmp = os.path.join(ROOT, 'renders', 'tmp', f'shot_{sid}_video.mp4')
        render_video(f'shot={sid}', tmp)
        mux(tmp, s['t0'], s['t1'] - s['t0'], os.path.join(ROOT, 'renders', 'shots', f'{sid}.mp4'))
    mark(ap, ids); save_ap(ap)


def do_all():
    ap = load_ap()
    waiting = [k for k, v in ap.items() if v['status'] != 'approved']
    if waiting: print(f'note: {len(waiting)} shot(s) not approved yet: {", ".join(waiting[:12])}{" ..." if len(waiting) > 12 else ""}')
    tmp = os.path.join(ROOT, 'renders', 'tmp', 'film_video.mp4')
    render_video('', tmp)
    out = os.path.join(ROOT, 'five.mp4')
    mux(tmp, 0.0, TL['DUR'], out)
    if '--cut' in sys.argv:          # every scene and shot clip, cut from this one render
        for n, sc in SCENES.items():
            mux(tmp, sc['t0'], sc['t1'] - sc['t0'], os.path.join(ROOT, 'renders', 'scenes', f'scene_{n}.mp4'), vstart=sc['t0'])
        for sid, s in SHOTS.items():
            mux(tmp, s['t0'], s['t1'] - s['t0'], os.path.join(ROOT, 'renders', 'shots', f'{sid}.mp4'), vstart=s['t0'])
        for sid in SHOTS:
            if ap[sid]['status'] != 'approved': ap[sid]['status'] = 'pending'
            ap[sid]['file'] = f'renders/shots/{sid}.mp4'
        save_ap(ap)
    # poster: the signature frame (sujud doubled in the water)
    run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', f"{SHOTS['5.08']['t0'] + 0.6:.3f}", '-i', tmp, '-frames:v', '1', '-q:v', '2', os.path.join(ROOT, 'poster.jpg')])
    print('film -> five.mp4, poster.jpg')


def do_audio():
    run(['node', 'core/render/events.mjs', ROOT], cwd=LIB, env=ENV)
    for s in ('score.py', 'foley.py', 'mix.py'): run([PY, os.path.join(ROOT, 'audio', s)])


def status():
    ap = load_ap(); cnt = {}
    for sid, e in ap.items():
        cnt[e['status']] = cnt.get(e['status'], 0) + 1
    for n, sc in SCENES.items():
        ids = [k for k in ap if ap[k]['scene'] == n]
        st = ''.join({'approved': '✓', 'rejected': '✗', 'pending': '·', 'not rendered': ' '}[ap[k]['status']] for k in ids)
        print(f'scene {n} {sc["name"]:<22} [{st}]')
    for sid, e in ap.items():
        if e['status'] == 'rejected': print(f'  ✗ {sid}: {e["notes"][-1] if e["notes"] else ""}')
    print('  ' + ', '.join(f'{v} {k}' for k, v in sorted(cnt.items())))


if __name__ == '__main__':
    a = sys.argv[1:]
    if not a or '-h' in a or '--help' in a: print(__doc__); sys.exit(0)
    if '--audio' in a: do_audio()
    if '--scene' in a: do_scene(int(arg('--scene')))
    if '--shot' in a:
        i = a.index('--shot'); ids = [x for x in a[i + 1:] if re.fullmatch(r'\d\.\d\d', x)]; do_shots(ids)
    if '--all' in a: do_all()
    if '--contact' in a:
        sc = arg('--contact', ''); sc = sc if sc and sc.isdigit() else ''
        run(['sh', os.path.join(ROOT, 'tools', 'contact.sh')] + ([sc] if sc else []), env=dict(ENV, LIB=LIB))
    if '--approve' in a:
        ap = load_ap(); i = a.index('--approve'); ids = [x for x in a[i + 1:] if re.fullmatch(r'\d\.\d\d', x)]
        for sid in ids: ap[sid]['status'] = 'approved'
        save_ap(ap); print('approved', ' '.join(ids))
    if '--approve-scene' in a:
        ap = load_ap(); n = int(arg('--approve-scene'))
        for sid in ap:
            if ap[sid]['scene'] == n: ap[sid]['status'] = 'approved'
        save_ap(ap); print('approved scene', n)
    if '--reject' in a:
        ap = load_ap(); i = a.index('--reject'); sid = a[i + 1]; note = a[i + 2] if i + 2 < len(a) else ''
        ap[sid]['status'] = 'rejected'; ap[sid]['notes'].append(note); save_ap(ap); print('rejected', sid, note)
    if '--status' in a: status()
