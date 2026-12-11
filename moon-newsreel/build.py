#!/usr/bin/env python3
"""MOON — It Only Takes One.  A 1920s-newsreel-style 60 s film.
Run with the library venv python:  /root/lemo-opuscar/.venv/bin/python build.py
"""
import os, subprocess, json, numpy as np, soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
MOON = "/mnt/user-data/uploads/c45de696-a3e9-4354-b8d6-79f49c80cbe2/moon.mp4"
LUNE = f"{HERE}/raw/lune.ogv"      # Méliès, Le Voyage dans la Lune (1902), public domain
EIFF = f"{HERE}/raw/eiffel.webm"   # Edison, Eiffel Tower from the Trocadero Palace (1900), public domain
W, H, FPS, SR, DUR = 1480, 1080, 24, 48000, 60.0
B = f"{HERE}/build"; os.makedirs(B, exist_ok=True)
SERIF = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf"

def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode: print(" ".join(cmd)); print(r.stderr[-2500:]); raise SystemExit(1)

# ---------------------------------------------------------------- voice
# (key, src_in, src_out, timeline_start, subtitle)
VOICE = [
 ("pak",  19.18, 20.55, 6.10, "I'm Pakistani."),
 ("doc",  36.16, 38.56, 7.70, "Unless you're telling your parents, \"I'm pursuing a doctorate\""),
 ("att",  38.54, 42.56, 10.10, "or \"I'm gonna be an attorney\" or \"I want to be a scientist\""),
 ("cel",  42.54, 44.70, 14.30, "It's not exactly celebrated, right?"),
 ("me",   31.84, 34.32, 17.20, "\"You know what? I really don't think this is for me.\""),
 ("hard", 91.40, 97.70, 20.20, "Filmmaking is the most difficult profession"),
 ("pre", 104.64, 108.80, 26.40, "Pre-production. Production. Post-production."),
 ("did", 287.91, 291.30, 30.80, "And then you're just waiting... did they like it?"),
 ("quit",457.25, 461.70, 34.60, "I'm not a quitter. I don't know how to quit."),
 ("pass",462.17, 465.10, 39.40, "If it's a passion, I'm going to go for it, no matter what."),
 ("one", 478.90, 483.45, 44.20, "It only takes one project... from nothing to something."),
 ("only",492.90, 494.00, 49.30, "It only takes one."),
 ("go",  508.55, 510.30, 53.00, "Don't give up. Continue going."),
]

def voice_clip(k, a, b):
    raw = f"{B}/v_{k}.wav"
    run(["ffmpeg","-v","error","-y","-ss",str(a-0.25),"-to",str(b+0.25),"-i",MOON,"-vn","-ac","1","-ar",str(SR),raw])
    x, _ = sf.read(raw)
    env = np.sqrt(np.convolve(x**2, np.ones(480)/480, "same"))
    thr = max(env.max()*0.06, 1e-4)
    idx = np.where(env > thr)[0]
    s, e = max(idx[0]-1200, 0), min(idx[-1]+2400, len(x))
    y = x[s:e].copy()
    f = 240; y[:f] *= np.linspace(0,1,f); y[-f*4:] *= np.linspace(1,0,f*4)
    return y, (a-0.25) + s/SR            # samples, true source time of first sample

# ---------------------------------------------------------------- shots
# kinds of framing for moon.mp4 (1920x1080 source)
CROPS = {"med": (1480,1080,160,0), "close": (760,555,520,110), "eyes": (600,438,600,150),
         "lips": (600,438,600,330), "hand": (740,540,1060,380), "wide": (1920,1080,0,0)}
def moon_shot(name, t, dur, crop="med", speed=1.0, freeze=False):
    w,h,x,y = CROPS[crop]
    vf = f"crop={w}:{h}:{x}:{y},scale={W}:{H}:flags=lanczos" if crop!="wide" else f"scale=-2:{H},crop={W}:{H}"
    return dict(name=name, src=MOON, t=t, dur=dur, vf=vf, speed=speed, freeze=freeze, lvl="0.06:0.94")
def arch(name, src, t, dur, speed=1.0, punch=1.0, freeze=False, cx=0.5, cy=0.45):
    if src == LUNE:  base = "crop=370:270:15:0"        # drop the Star Film mark at lower left
    else:            base = "crop=320:234:0:3"
    pw = f",crop=iw/{punch}:ih/{punch}:(iw-iw/{punch})*{cx}:(ih-ih/{punch})*{cy}" if punch!=1 else ""
    vf = base + pw + f",hqdn3d=4:3:6:5,scale={W}:{H}:flags=lanczos,unsharp=5:5:0.55"
    return dict(name=name, src=src, t=t, dur=dur, vf=vf, speed=speed, freeze=freeze, lvl="0.03:0.97")
def card(name, dur, lines, bg="black"):
    return dict(name=name, card=lines, dur=dur)

# Placeholders: sync shots get their src time from the trimmed voice later.
SYNC = {}
VTS = {}
def sync(key, dur, crop="med", off=0.0): return dict(sync=key, dur=dur, crop=crop, off=off)

TIMELINE = [
 # ---- 0. ident / hook ----------------------------------------------------
 card("black0", 0.40, []),
 arch("moonapp", LUNE, 238.0, 1.60, speed=1.6),                 # the Moon hangs in the sky
 moon_shot("eyes0", 19.0, 0.35, "eyes"),                         # her eyes. smash.
 arch("moonapp2", LUNE, 243.0, 0.55, punch=1.6, cx=.55, cy=.4),  # the Moon's face, closer
 moon_shot("eyes1", 44.2, 0.40, "eyes"),
 card("title", 1.40, [("THE LUNAR GAZETTE PRESENTS", SANS, 34, -150), ("M O O N", SERIF, 170, 10)]),
 # ---- 1. who she is / what is expected -------------------------------------
 sync("pak", 1.60),
 arch("scholars", LUNE, 22.0, 1.25, punch=1.2),                  # the learned men in robes
 sync("doc", 1.10, "close", 1.25),
 arch("scholars2", LUNE, 60.0, 1.10, punch=1.5, cx=.5, cy=.3),
 moon_shot("hand0", 40.0, 0.45, "hand"),
 arch("telescopes", LUNE, 5.0, 1.10, punch=1.3),
 sync("att", 1.30, "close", 2.20),
 arch("argue", LUNE, 40.0, 0.70, punch=1.8, cx=.4, cy=.35),
 # ---- 2. doubt -------------------------------------------------------------
 sync("cel", 2.20, "close"),
 card("black1", 0.70, []),                                         # dead stop
 sync("me", 2.55, "eyes"),
 moon_shot("lips0", 33.6, 0.45, "lips"),
 # ---- 3. the difficult craft ---------------------------------------------
 sync("hard", 1.90, "med"),
 arch("forge", LUNE, 140.5, 1.20, punch=1.2),                       # smoking chimneys
 arch("build", LUNE, 112.0, 1.00, punch=1.4, cx=.6),               # workers on the shell
 moon_shot("eyes2", 96.0, 0.40, "eyes"),
 arch("forge2", LUNE, 151.0, 1.00, punch=1.6, cx=.3, cy=.6),
 card("place1", 1.50, [("ACT I  ·  THE HARDEST PROFESSION", SANS, 46, 0)]),
 arch("pre1", LUNE, 118.0, 1.15, punch=1.3),                       # pre-
 arch("pre2", LUNE, 146.0, 1.15, punch=1.5, cx=.6),                 # production
 arch("pre3", LUNE, 167.0, 1.15, punch=1.2),                       # post-
 moon_shot("hand1", 106.5, 1.00, "hand"),
 # ---- 4. waiting --------------------------------------------------------
 sync("did", 1.40, "close"),
 arch("crowd", LUNE, 225.5, 1.00, punch=1.3),                      # the crowd waits
 sync("did", 1.20, "eyes", 2.40),
 arch("cannon", LUNE, 213.0, 0.50, punch=1.2),                     # shell slides into the cannon
 # ---- 5. resolve ----------------------------------------------------------
 sync("quit", 2.40, "close"),
 arch("sword", LUNE, 231.0, 0.40, punch=1.6, cx=.55, cy=.3),
 sync("quit", 1.10, "eyes", 2.95),
 arch("fire", LUNE, 233.5, 0.85, punch=1.1),                       # FIRE
 card("white", 0.08, [], "white"),
 # ---- 6. the flight -----------------------------------------------------
 arch("fly1", LUNE, 236.0, 1.10, speed=2.0),
 sync("pass", 1.20, "close", 0.0),
 arch("fly2", LUNE, 240.0, 1.20, speed=2.2, punch=1.2),
 moon_shot("eyes3", 463.6, 0.40, "eyes"),
 arch("fly3", LUNE, 244.2, 0.80, speed=1.5, punch=1.4, cx=.5, cy=.42),
 arch("impact", LUNE, 246.2, 0.60),                                # the shell in the Moon's eye
 arch("impactF", LUNE, 247.9, 0.70, freeze=True, punch=1.25),      # freeze on the eye
 # ---- 7. it only takes one -------------------------------------------------
 sync("one", 1.50, "med"),
 arch("land", LUNE, 252.4, 1.50),                                  # landing on the moon
 sync("one", 1.10, "close", 2.2),
 arch("stars", LUNE, 309.0, 0.90, punch=1.1),                      # faces in the stars
 sync("only", 1.15, "eyes"),
 arch("phoebe", LUNE, 318.5, 0.80, punch=1.2),                      # woman on the crescent
 arch("comet", LUNE, 301.6, 0.50),
 arch("eiffel", EIFF, 12.0, 1.10),                                  # Paris, 1900 — the world below
 moon_shot("smile", 80.0, 0.50, "close"),
 arch("stars2", LUNE, 312.0, 0.50, punch=1.4, cx=.4, cy=.2),
 sync("go", 1.90, "close"),
 # ---- 8. end ------------------------------------------------------------
 arch("endmoon", LUNE, 241.0, 1.10, speed=0.8, punch=1.2),
 card("end", 2.80, [("IT ONLY TAKES ONE.", SERIF, 92, -40), ("MOON  ·  THE LUNAR GAZETTE", SANS, 30, 70)]),
]

def render():
    vo = {}
    for k,a,b,ts,sub in VOICE: vo[k] = voice_clip(k,a,b)
    t=0.0
    for s_ in TIMELINE:
        if "sync" in s_ and s_["sync"] not in VTS: VTS[s_["sync"]] = t - s_["off"]
        if s_.get("name") == "pre1": VTS["pre"] = t - 0.1
        t += round(s_["dur"]*FPS)/FPS
    for i,(k,a,b,ts,sub) in enumerate(VOICE):
        VOICE[i] = (k,a,b,VTS[k],sub)
    for i in range(len(VOICE)-1):
        k=VOICE[i][0]; end=VOICE[i][3]+len(vo[k][0])/SR; gap=VOICE[i+1][3]-end
        print(f"{k:5s} {VOICE[i][3]:6.2f} -> {end:6.2f}  gap {gap:+.2f}")
    total = sum(s["dur"] for s in TIMELINE)
    TIMELINE[-1]["dur"] = round(TIMELINE[-1]["dur"] + DUR - total, 3)
    print("TOTAL", total); assert TIMELINE[-1]["dur"] >= 0, total
    parts, t0, marks = [], 0.0, []
    for i, s in enumerate(TIMELINE):
        if "sync" in s:
            k = s["sync"]; _, src0 = vo[k]
            s.update(moon_shot(f"sync_{k}_{i}", src0 + s["off"], s["dur"], s["crop"]))
        out = f"{B}/s{i:02d}.mp4"; n = round(s["dur"]*FPS)
        marks.append((t0, s.get("name", "")))
        if n == 0: continue
        if "card" in s:
            col = "white" if s["name"]=="white" else "0x0c0b0a"
            dt = ""
            for txt, font, size, dy in s["card"]:
                dt += (f",drawtext=fontfile={font}:text='{txt}':fontsize={size}:fontcolor=0xf3eee4"
                       f":borderw=3:bordercolor=black:x=(w-tw)/2:y=(h-th)/2+{dy}")
            if s["card"]:   # Deco double frame
                dt = ",drawbox=x=70:y=70:w=iw-140:h=ih-140:color=0xd6cfc0:t=3,drawbox=x=90:y=90:w=iw-180:h=ih-180:color=0xd6cfc0:t=1" + dt
            run(["ffmpeg","-v","error","-y","-f","lavfi","-i",f"color=c={col}:s={W}x{H}:r={FPS}","-frames:v",str(n),
                 "-vf","format=yuv420p"+dt,"-c:v","libx264","-crf","14","-preset","veryfast",out])
        else:
            sp = s["speed"]; srcdur = s["dur"]*sp + 0.2
            pre = f"setpts=PTS/{sp}," if sp!=1 else ""
            fr = "trim=end_frame=1,loop=999:1:0," if s["freeze"] else ""
            vf = (f"{fr}fps={FPS},{pre}{s['vf']},format=gray,normalize=blackpt=black:whitept=white:smoothing=48,"
                  f"curves=all='0/0.06 0.25/0.2 0.5/0.5 0.75/0.82 1/0.93',format=yuv420p")
            run(["ffmpeg","-v","error","-y","-ss",f"{s['t']:.3f}","-t",f"{srcdur:.3f}","-i",s["src"],"-an",
                 "-vf",vf,"-frames:v",str(n),"-r",str(FPS),"-c:v","libx264","-crf","14","-preset","veryfast",out])
        parts.append(out); t0 += n/FPS
    with open(f"{B}/list.txt","w") as f:
        for p in parts: f.write(f"file '{p}'\n")
    run(["ffmpeg","-v","error","-y","-f","concat","-safe","0","-i",f"{B}/list.txt","-c","copy",f"{B}/picture.mp4"])
    json.dump(marks, open(f"{B}/marks.json","w"))
    return vo, marks

# ---------------------------------------------------------------- sound
rng = np.random.default_rng(7)
def tone(f, d, a=0.3, kind="sine"):
    t = np.arange(int(d*SR))/SR
    if kind=="saw": w = 2*((t*f)%1)-1
    else: w = np.sin(2*np.pi*f*t)
    return a*w
def env(n, att, rel):
    e = np.ones(n); a=int(att*SR); r=int(rel*SR)
    if a: e[:a] = np.linspace(0,1,a)
    if r: e[-r:] *= np.linspace(1,0,r)
    return e
def add(buf, x, t):
    i = int(t*SR); j = min(i+len(x), len(buf)); buf[i:j] += x[:j-i]
def boom(d=1.6, f0=55):
    t = np.arange(int(d*SR))/SR
    return 0.9*np.sin(2*np.pi*f0*t*np.exp(-t*1.2))*np.exp(-t*3) + 0.25*rng.standard_normal(len(t))*np.exp(-t*18)
def tick():
    t = np.arange(int(0.03*SR))/SR; return 0.35*np.sin(2*np.pi*2400*t)*np.exp(-t*220)
def heart():
    t = np.arange(int(0.35*SR))/SR
    return 0.7*np.sin(2*np.pi*48*t)*np.exp(-t*14) + 0.4*np.sin(2*np.pi*52*(t-0.17).clip(0))*np.exp(-(t-0.17).clip(0)*16)*(t>0.17)
def snap():
    n = int(0.12*SR); return 0.6*rng.standard_normal(n)*np.exp(-np.arange(n)/SR*40)
def pad(freqs, d, a=0.05, att=1.0, rel=1.0):
    x = sum(tone(f*(1+dt), d, a, "saw") for f in freqs for dt in (-0.003, 0, 0.004))
    # gentle low-pass via moving average
    k = 24; x = np.convolve(x, np.ones(k)/k, "same")
    return x*env(len(x), att, rel)
def bell(f, a=0.25, d=2.5):
    t = np.arange(int(d*SR))/SR
    return a*(np.sin(2*np.pi*f*t)+0.4*np.sin(2*np.pi*f*2.76*t)*np.exp(-t*3))*np.exp(-t*1.8)

def period_voice(x):
    from scipy.signal import butter, sosfilt
    x = sosfilt(butter(4, 260, "hp", fs=SR, output="sos"), x)
    x = sosfilt(butter(4, 3700, "lp", fs=SR, output="sos"), x)
    x = x/ (np.abs(x).max()+1e-9)
    x = np.tanh(2.0*x)/np.tanh(2.0)
    d1, d2 = int(0.031*SR), int(0.067*SR)
    y = x.copy(); y[d1:] += 0.18*x[:-d1]; y[d2:] += 0.1*x[:-d2]
    return y*0.55

def mix(vo, marks):
    n = int(DUR*SR); music = np.zeros(n); fx = np.zeros(n); voice = np.zeros(n)
    for k,a,b,ts,sub in VOICE: add(voice, period_voice(vo[k][0]), ts)
    M = {name: t for t, name in marks}
    # projector bed
    t = np.arange(n)/SR
    claw = (np.sin(2*np.pi*24*t) > 0.95).astype(float)*rng.standard_normal(n)*0.05
    bed = claw + 0.012*rng.standard_normal(n) + 0.01*np.sin(2*np.pi*50*t)
    # ACT 0-2: intrigue — ticking clock, heartbeat, low drone (A minor-ish)
    for i in range(int(20.2/0.5)): add(fx, tick()*(0.6 if i%2 else 1), 0.4+i*0.5)
    for tt in np.arange(0.4, 20.0, 1.0): add(music, heart()*0.9, tt)
    add(music, pad([55, 82.4, 110], 6.0, 0.03, 0.5, 1.0), 0.4)
    add(music, pad([55, 82.4, 130.8], 8.6, 0.035, 1.0, 0.6), 6.0)
    add(music, pad([49, 73.4, 116.5], 5.6, 0.04, 0.6, 0.05), 14.6)       # darker: doubt
    # ACT 3-5: the craft — driving pulse that accelerates
    pulse_t, step = 20.2, 0.5
    while pulse_t < 37.0:
        add(music, boom(0.35, 70)*0.45, pulse_t); add(fx, tick()*0.7, pulse_t+step/2)
        pulse_t += step; step = max(0.25, step*0.985)
    add(music, pad([65.4, 98, 130.8], 6.2, 0.035, 0.4, 0.3), 20.2)
    add(music, pad([58.3, 87.3, 116.5, 146.8], 6.0, 0.04, 0.3, 0.3), 26.3)
    add(music, pad([55, 82.4, 110, 164.8], 4.2, 0.045, 0.3, 0.3), 30.6)
    add(music, pad([49, 73.4, 98, 146.8, 196], 4.0, 0.055, 2.5, 0.05), 34.6)  # rising tension
    # smash punctuation
    for name in ("eyes0","title","black1","fire","impact","impactF"):
        if name in M: add(fx, boom(1.8, 50 if name!="fire" else 40), M[name])
    for name in ("moonapp","eyes1","place1","land","end"): add(fx, snap(), M[name])
    # ACT 6-8: release — major, bells, uplifting
    add(music, pad([65.4, 98, 130.8, 164.8, 196], 10.0, 0.05, 0.05, 1.0), M["fly1"])     # C major
    add(music, pad([87.3, 130.8, 174.6, 220, 261.6], 7.0, 0.05, 0.3, 1.0), M["impactF"]+0.9)  # F major
    add(music, pad([98, 146.8, 196, 246.9, 293.7], 5.0, 0.05, 0.3, 1.0), 50.0)              # G
    add(music, pad([65.4, 98, 130.8, 164.8, 196, 261.6], 9.0, 0.06, 0.5, 4.0), 54.5)        # C, held to the end
    mel = [(523.3,41.8),(659.3,43.2),(784,44.6),(698.5,46.0),(659.3,47.4),(784,49.0),(880,50.4),(784,51.8),
           (659.3,53.2),(784,54.8),(1046.5,56.2)]
    for f, tt in mel: add(music, bell(f, 0.12), tt)
    for tt in np.arange(M["fly1"], 52.0, 0.5): add(music, boom(0.25, 80)*0.25, tt)   # lift pulse
    # ducking under voice
    venv = np.convolve(np.abs(voice), np.ones(2400)/2400, "same")
    duck = 1 - 0.55*np.clip(venv/0.03, 0, 1)
    out = voice*1.0 + music*duck*0.9 + fx*0.8 + bed
    fade = int(1.5*SR); out[-fade:] *= np.linspace(1, 0, fade)
    out = np.tanh(out*1.2)/1.2
    sf.write(f"{B}/mix_raw.wav", out.astype(np.float32), SR)
    return M

# ---------------------------------------------------------------- finish
def esc(s): return s.replace("\\","\\\\").replace("'", "’").replace(":", "\\:").replace(",", "\\,").replace('"', "”")
def finish(M):
    from PIL import Image, ImageDraw
    m = Image.new("L", (1920,1080), 0); ImageDraw.Draw(m).rounded_rectangle((220,0,1699,1079), 26, fill=255)
    m.save(f"{B}/gate.png")
    subs = []
    for k,a,b,ts,sub in VOICE:
        d = len(VOICE and [0]) and None
        subs.append((ts, sub))
    starts = [s for s,_ in subs] + [DUR]
    dt = []
    for i,(s,txt) in enumerate(subs):
        e = min(starts[i+1]-0.05, s + max(1.8, 0.075*len(txt)+0.8))
        dt.append(f"drawtext=fontfile={SANS}:text='{esc(txt)}':fontsize=34:fontcolor=0xf3eee4:borderw=5:bordercolor=black"
                  f":x=(w-tw)/2:y=h-96:enable='between(t,{s:.2f},{e:.2f})'")
    # film look on picture: weave, flicker, vignette, scratches, dust; then gate
    look = ("[0:v]pad=1520:1120:20:20:black,"
            "crop=1480:1080:'20+1.6*sin(n*1.7)+1.1*sin(n*0.37)':'20+2.2*sin(n*1.3)+1.2*sin(n*0.23)',"
            "eq=brightness='0.035*sin(n*2.9)+0.02*sin(n*0.8)':eval=frame,"
            "vignette=angle=0.75,"
            "geq=lum='lum(X,Y)+if(lt(abs(X-mod(N*97,1480)),1.5)*lt(mod(N,11),3),60,0)-if(lt(hypot(X-mod(N*331,1480),Y-mod(N*173,1080)),4)*lt(mod(N,5),1),90,0)':cb=128:cr=128,"
            "colorchannelmixer=rr=0.94:gg=0.905:bb=0.84,"
            "noise=alls=14:allf=t,"
            "pad=1920:1080:220:0:black[pic];"
            "[1:v]format=gray[mk];[pic]format=yuv444p[p2];[p2][mk]alphamerge,format=yuva444p[pa];"
            "color=c=black:s=1920x1080:r=24[bk];[bk][pa]overlay=shortest=1,")
    vf = look + ",".join(dt) + ",format=yuv420p[v]"
    run(["ffmpeg","-v","error","-y","-i",f"{B}/picture.mp4","-loop","1","-i",f"{B}/gate.png","-i",f"{B}/mix_raw.wav",
         "-filter_complex",vf+";[2:a]loudnorm=I=-14:TP=-1.5:LRA=9[a]","-map","[v]","-map","[a]","-t",str(DUR),
         "-c:v","libx264","-crf","17","-preset","medium","-pix_fmt","yuv420p","-c:a","aac","-b:a","256k",
         "-movflags","+faststart",f"{HERE}/moon-newsreel.mp4"])

if __name__ == "__main__":
    vo, marks = render()
    M = mix(vo, marks)
    finish(M)
    print("done", f"{HERE}/moon-newsreel.mp4")
