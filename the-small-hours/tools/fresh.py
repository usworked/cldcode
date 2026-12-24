"""Is every rendered piece of the film drawn with today's source?   python tools/fresh.py   (LIB=<library>, ffmpeg on PATH)
Draws two frames of each two-second piece again and compares them with out/video.mp4; names the pieces to pass to render.mjs --redo."""
import os, sys, glob, shutil, subprocess, tempfile, numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); LIB = os.environ.get('LIB', '/root/lemo-opuscar'); V = f'{HERE}/out/video.mp4'; N, FPS, AT, W, H = 48, 24, (7, 33), 480, 270
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', V, '-vf', "select='" + '+'.join(f'eq(mod(n,{N}),{a})' for a in AT) + f"',scale={W}:{H}:flags=area:in_color_matrix=bt601:in_range=pc:out_range=pc", '-fps_mode', 'passthrough', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
film = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3).astype(np.float32); idx = [i * N + a for i in range(len(film)) for a in AT][:len(film)]; tmp = tempfile.mkdtemp()
def draw(k): subprocess.run(['node', 'core/render/still.mjs', HERE, *[f'{n / FPS:.4f}' for n in idx[k::4]], '--out', tmp, '--prefix', 's_'], cwd=LIB, capture_output=True, check=True)
list(ThreadPoolExecutor(4).map(draw, range(4))); stale = {}
for k, n in enumerate(idx):
    a = np.asarray(Image.open(f'{tmp}/s_{n / FPS:.4f}.jpg').convert('RGB').resize((W, H), Image.BOX), np.float32); worst = np.abs(a - film[k]).mean(2).reshape(H // 10, 10, W // 10, 10).mean((1, 3)).max()
    if worst > 25: stale[n // N] = max(worst, stale.get(n // N, 0))
shutil.rmtree(tmp); print(f'{len(idx)} frames compared; ' + ('every piece is up to date' if not stale else 'stale: --redo "' + ','.join(f'{i * 2 + .1:.1f}-{i * 2 + 1.9:.1f}' for i in sorted(stale)) + '"')); sys.exit(bool(stale))
