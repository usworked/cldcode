"""The young man of FIVE: a pose rig -> ../src/art.json  (+ an optional preview sheet)
Run:  /root/lemo-opuscar/.venv/bin/python tools/rig.py [preview.png]

Every pose is a smooth union of signed-distance shapes (head with nose and beard, a hoodie torso with the hood down,
two-segment legs with sneakers, two-segment arms with hands). The silhouette is traced with marching squares and
opened at one point for the electrodes: ONE bent glass tube per pose, like a real animated neon sign. The near arm is a
second tube laid over the body (so a hand on the chest still reads), and the eye is a thin third tube.
Units: the figure is 1.0 tall standing, faces +x, the ground is y = 0. The film scales and flips it.
"""
import json, math, os, sys
import numpy as np
from sdf import sd_circle, sd_ellipse, sd_capsule, sd_tri, smin, marching, split_loop, smooth, resample, rdp, r2

HERE = os.path.dirname(os.path.abspath(__file__))


def rot(v, a):
    c, s = math.cos(a), math.sin(a)
    return (v[0] * c - v[1] * s, v[0] * s + v[1] * c)


def add(*ps):
    return (sum(p[0] for p in ps), sum(p[1] for p in ps))


def mul(v, k):
    return (v[0] * k, v[1] * k)


def lerp2(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


def unit(v):
    L = math.hypot(*v) or 1e-9
    return (v[0] / L, v[1] / L)


def silhouette(prims, box, step=0.0035, k=0.02):
    xs = np.arange(box[0], box[2], step)
    ys = np.arange(box[1], box[3], step)
    X, Y = np.meshgrid(xs, ys)
    F = None
    for p in prims:
        d = p(X, Y)
        F = d if F is None else smin(F, d, k)
    loops = marching(F, box[0], box[1], step)
    loops.sort(key=lambda L: -len(L))
    return loops[0]


def T(P, c, eps=0.0009):
    P = np.asarray(P, float)
    if eps:
        P = rdp(P, eps)
    return {'p': r2(P), 'c': c}


def cap(a, b, ra, rb):
    return lambda X, Y: sd_capsule(X, Y, a, b, ra, rb)


def ell(c, rx, ry, ang=0.0):
    return lambda X, Y: sd_ellipse(X, Y, c, rx, ry, ang)


def circ(c, r):
    return lambda X, Y: sd_circle(X, Y, c, r)


def tri(a, b, c, rr=0.004):
    return lambda X, Y: sd_tri(X, Y, a, b, c, rr)


HERO = 'hero'


def xform(P):
    """rotate a pose about the origin by P['rot'] (radians) and move it by P['shift']: a lying pose is built upright"""
    a, sh = P.get('rot', 0.0), P.get('shift', (0.0, 0.0))
    if not a and sh == (0.0, 0.0):
        return P
    R = lambda q: add(rot(q, a), sh)
    Q = dict(P)
    for k in ('hip', 'neck', 'head'):
        Q[k] = R(P[k])
    Q['headA'] = P.get('headA', 0.0) + a
    Q['legs'] = [(R(L[0]), R(L[1]), (L[2] if len(L) > 2 else 0.0) + a) for L in P['legs']]
    Q['arms'] = [(R(A[0]), R(A[1]), R(A[2]), (A[3] if len(A) > 3 else math.atan2(A[2][1] - A[1][1], A[2][0] - A[1][0])) + a) for A in P['arms']]
    for k in ('cut', 'armCut'):
        if k in P:
            Q[k] = R(P[k])
    Q['rot'] = 0.0; Q['shift'] = (0.0, 0.0)
    return Q


def figure(P):
    P = xform(P)
    hip, neck, head = P['hip'], P['neck'], P['head']
    ha = P.get('headA', 0.0)
    view = P.get('view', 'side')
    u = unit((neck[0] - hip[0], neck[1] - hip[1]))      # up the spine
    nb = rot(u, math.pi / 2)                             # toward the back (figure faces +x)
    ta = math.atan2(u[1], u[0])
    f = rot((1, 0), ha)                                  # face direction
    up = rot((0, 1), ha)
    back = P.get('back', False)                          # the head turned to look back over the shoulder (mirrored profile)
    if back:
        f = (-f[0], f[1]); up = (-up[0], up[1])
    hv = (lambda q: (lambda r_: (-r_[0], r_[1]) if back else r_)(rot(q, ha)))
    body, pts = [], [hip, neck, head]
    # torso: a hoodie, a little fuller at the chest; the hood lies down behind the neck
    body.append(cap(hip, neck, 0.084, 0.088))
    chest = add(lerp2(hip, neck, 0.62), mul(nb, -0.008))
    body.append(ell(chest, 0.108, 0.098, ta))
    body.append(ell(add(hip, mul(u, 0.03)), 0.09, 0.082, ta))
    hood = add(neck, mul(nb, 0.05), mul(u, -0.012))
    body.append(ell(hood, 0.052, 0.034, ta + math.pi / 2))
    # neck, head
    hb = add(head, mul(up, -0.045))
    body.append(cap(neck, hb, 0.036, 0.034))
    body.append(circ(head, 0.064))
    if view == 'side':
        body.append(tri(add(head, mul(f, 0.056), mul(up, 0.014)), add(head, mul(f, 0.084), mul(up, -0.012)),
                        add(head, mul(f, 0.056), mul(up, -0.026)), 0.004))
        body.append(ell(add(head, mul(f, 0.028), mul(up, -0.047)), 0.047, 0.026, (math.pi - ha + 0.25) if back else (ha - 0.25)))   # short beard on the jaw
    elif view == 'toward':
        body.append(ell(add(head, mul(up, -0.052)), 0.044, 0.028, ha))
    # legs: thigh, shin, sneaker
    for L in P['legs']:
        knee, ankle = L[0], L[1]
        fa = L[2] if len(L) > 2 else 0.0
        body.append(cap(hip, knee, 0.058, 0.046))
        body.append(cap(knee, ankle, 0.043, 0.032))
        body.append(ell(add(ankle, rot((0.042, -0.024), fa)), 0.074, 0.03, fa))
        pts += [knee, ankle]
    arms = P['arms']
    near_i = P.get('near', len(arms) - 1)
    armprims = []
    for i, A in enumerate(arms):
        sh, el, wr = A[0], A[1], A[2]
        hA = A[3] if len(A) > 3 else math.atan2(wr[1] - el[1], wr[0] - el[0])
        pr = [cap(sh, el, 0.037, 0.031), cap(el, wr, 0.03, 0.024),
              ell(add(wr, rot((0.03, 0), hA)), 0.038, 0.019, hA)]
        pts += [sh, el, wr]
        if i == near_i:
            armprims = pr
        else:
            body += pr
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    box = (min(xs) - 0.2, min(ys) - 0.15, max(xs) + 0.2, max(ys) + 0.18)
    out = silhouette(body, box)
    cut = P.get('cut', (hip[0], min(ys) - 0.3))
    o = split_loop(smooth(resample(out, 0.004), 3, closed=True), cut, 0.035)
    res = {'body': T(o, HERO)}
    if armprims:
        A = arms[near_i]
        aout = silhouette(armprims, (min(A[0][0], A[1][0], A[2][0]) - 0.12, min(A[0][1], A[1][1], A[2][1]) - 0.12,
                                     max(A[0][0], A[1][0], A[2][0]) + 0.14, max(A[0][1], A[1][1], A[2][1]) + 0.12))
        acut = P.get('armCut', add(A[0], mul(unit((A[0][0] - A[1][0], A[0][1] - A[1][1])), 0.2)))
        res['arm'] = T(split_loop(smooth(resample(aout, 0.004), 3, closed=True), acut, 0.03), HERO)
    # eye(s)
    eyes = []
    et = P.get('eye', 'open')
    if view == 'side' and et != 'none':
        ec = add(head, mul(f, 0.034), mul(up, 0.014))
        if et == 'closed':
            e = [add(ec, hv((x, -0.007 * (1 - (x / 0.013) ** 2)))) for x in np.linspace(-0.013, 0.013, 9)]
        elif et == 'wide':
            e = [add(ec, (0.0105 * math.cos(a), 0.0105 * math.sin(a))) for a in np.linspace(0.4, 2 * math.pi + 0.1, 20)]
        else:
            hh = 0.0065
            upp = [(x, hh * (1 - (x / 0.014) ** 2)) for x in np.linspace(-0.014, 0.014, 9)]
            dn = [(x, -hh * 0.8 * (1 - (x / 0.014) ** 2)) for x in np.linspace(0.014, -0.012, 8)][1:]
            e = [add(ec, hv(rot(q, -(0.25 if et == 'down' else 0.0)))) for q in upp + dn]
        eyes.append(T(e, 'heroEye', 0.0002))
    elif view == 'toward':
        for s in (-1, 1):
            ec = add(head, rot((s * 0.025, 0.012), ha))
            e = [add(ec, rot((x, -0.004 * (1 - (x / 0.011) ** 2)), ha)) for x in np.linspace(-0.011, 0.011, 7)]
            eyes.append(T(e, 'heroEye', 0.0002))
    res['eye'] = eyes
    # anchors for props and for the camera (head centre, hands, feet)
    res['head'] = [round(head[0], 4), round(head[1], 4)]
    res['hand'] = [round(arms[near_i][2][0], 4), round(arms[near_i][2][1], 4)]
    res['hand2'] = [round(arms[1 - near_i][2][0], 4), round(arms[1 - near_i][2][1], 4)] if len(arms) > 1 else res['hand']
    res['feet'] = [[round(L[1][0], 4), round(L[1][1], 4)] for L in P['legs']]
    res['headA'] = ha
    allp = np.array(o)
    res['bb'] = [round(float(allp[:, 0].min()), 4), round(float(allp[:, 1].min()), 4), round(float(allp[:, 0].max()), 4), round(float(allp[:, 1].max()), 4)]
    for k in ('prop',):
        if k in P:
            res[k] = P[k]
    return res


# ------------------------------------------------------------------ poses (facing +x, 1.0 tall standing)
SH = (0.0, 0.785)
def stand_arms(fwd=0.0):
    return [((-0.012, 0.785), (-0.022, 0.625), (-0.006 + fwd, 0.475), -1.5), ((0.012, 0.785), (0.008, 0.625), (0.028 + fwd, 0.475), -1.45)]


STAND_LEGS = [((-0.004, 0.27), (-0.012, 0.058), 0.0), ((0.014, 0.27), (0.018, 0.058), 0.0)]


def stand(**o):
    P = dict(hip=(0.0, 0.5), neck=(0.008, 0.815), head=(0.022, 0.915), headA=0.0, legs=STAND_LEGS, arms=stand_arms())
    P.update(o)
    return P


def walk(phase, **o):
    if phase == 0:     # contact: legs apart
        legs = [((0.075, 0.27), (0.14, 0.066), 0.25), ((-0.07, 0.265), (-0.165, 0.085), -0.45)]
        hip = (0.0, 0.49)
    else:              # passing: legs together
        legs = [((0.022, 0.272), (0.004, 0.058), 0.0), ((0.05, 0.25), (-0.07, 0.12), -0.35)]
        hip = (0.0, 0.505)
    P = dict(hip=hip, neck=(0.02, hip[1] + 0.312), head=(0.05, hip[1] + 0.4), headA=-0.5, eye='down', legs=legs,
             arms=[((-0.004, hip[1] + 0.285), (-0.03, hip[1] + 0.13), (0.0, hip[1] - 0.02), -1.4),
                   ((0.016, hip[1] + 0.285), (0.03, hip[1] + 0.13), (0.13, hip[1] + 0.2), 1.1)],
             prop={'phone': 'hand'})
    P.update(o)
    return P


def run(phase):
    # 0, 2: flight, legs scissored; 1, 3: gathered over the landing foot. The near arm swings (0 forward, 2 back).
    if phase in (0, 2):
        hip = (0.0, 0.53)
        legs = [((0.17, 0.4), (0.13, 0.19), 0.1), ((-0.1, 0.31), (-0.29, 0.23), -0.9)]
    else:
        hip = (0.0, 0.485)
        legs = [((0.06, 0.27), (0.045, 0.058), 0.05), ((-0.02, 0.31), (-0.2, 0.34), -1.6)]
    lean = 0.28
    neck = add(hip, rot((0, 0.315), -lean))
    head = add(hip, rot((0, 0.41), -lean))
    sh = add(hip, rot((0, 0.29), -lean))
    fwd = ((0.08, -0.13), (0.16, -0.02))
    back = ((-0.1, -0.12), (-0.14, -0.24))
    mid = ((0.0, -0.15), (0.06, -0.27))
    if phase == 0:
        na, fa = fwd, back
    elif phase == 2:
        na, fa = back, fwd
    else:
        na, fa = mid, ((-0.03, -0.15), (0.03, -0.26))
    arms = [(sh, add(sh, fa[0]), add(sh, fa[1])), (sh, add(sh, na[0]), add(sh, na[1]))]
    return dict(hip=hip, neck=neck, head=head, headA=-0.1, eye='wide', legs=legs, arms=arms)


# the fetal curl, upright: rounded back, head bowed onto the knees, heels drawn in; rot = -90 deg lays it down head-right
FETAL = dict(hip=(0.0, 0.2), neck=(0.07, 0.47), head=(0.16, 0.52), headA=-0.75,
             legs=[((0.22, 0.4), (0.11, 0.12), -1.2), ((0.24, 0.38), (0.13, 0.1), -1.2)],
             arms=[((0.05, 0.46), (0.15, 0.36), (0.25, 0.44), 1.2), ((0.06, 0.46), (0.17, 0.34), (0.27, 0.43), 1.2)],
             rot=-math.pi / 2, shift=(-0.33, 0.37), cut=(-0.3, 0.0), armCut=(0.3, 0.55))

POSES = {
    # ---- the bed: curled asleep on his side (head right), the arm that slams the alarm
    'sleep': 'SLEEP', 'sleep_slam': 'SLEEP', 'sleep_wake': 'SLEEP', 'sleep_open': 'SLEEP',
    # ---- the desk: seated, typing (two key frames)
    'type_a': dict(hip=(-0.06, 0.27), neck=(0.02, 0.57), head=(0.06, 0.67), headA=-0.2, eye='down',
                   legs=[((0.17, 0.28), (0.16, 0.058), 0.0), ((0.19, 0.29), (0.19, 0.058), 0.0)],
                   arms=[((0.0, 0.55), (0.05, 0.41), (0.2, 0.44), 0.1), ((0.02, 0.55), (0.07, 0.41), (0.22, 0.44), 0.1)], cut=(0.0, -0.3)),
    'type_b': dict(hip=(-0.06, 0.27), neck=(0.02, 0.57), head=(0.062, 0.672), headA=-0.15, eye='down',
                   legs=[((0.17, 0.28), (0.16, 0.058), 0.0), ((0.19, 0.29), (0.19, 0.058), 0.0)],
                   arms=[((0.0, 0.55), (0.05, 0.41), (0.2, 0.44), 0.1), ((0.02, 0.55), (0.08, 0.43), (0.21, 0.485), 0.5)], cut=(0.0, -0.3)),
    # ---- the couch: slouched with a controller (two frames)
    'game_a': dict(hip=(-0.08, 0.23), neck=(-0.13, 0.52), head=(-0.09, 0.62), headA=-0.2, eye='open',
                   legs=[((0.14, 0.31), (0.15, 0.058), 0.0), ((0.16, 0.3), (0.19, 0.058), 0.0)],
                   arms=[((-0.13, 0.5), (-0.07, 0.35), (0.05, 0.38), 0.2), ((-0.11, 0.5), (-0.05, 0.34), (0.07, 0.37), 0.2)],
                   prop={'pad': 'hand'}, cut=(0.0, -0.3)),
    'game_b': dict(hip=(-0.08, 0.23), neck=(-0.12, 0.525), head=(-0.075, 0.625), headA=-0.08, eye='wide',
                   legs=[((0.14, 0.31), (0.15, 0.058), 0.0), ((0.16, 0.3), (0.19, 0.058), 0.0)],
                   arms=[((-0.13, 0.5), (-0.06, 0.36), (0.06, 0.41), 0.5), ((-0.11, 0.5), (-0.04, 0.35), (0.08, 0.4), 0.5)],
                   prop={'pad': 'hand'}, cut=(0.0, -0.3)),
    # ---- standing, phone at the ear
    'phone_ear': stand(headA=-0.1, arms=[((-0.012, 0.785), (-0.022, 0.625), (-0.006, 0.475), -1.5),
                                         ((0.012, 0.785), (0.085, 0.69), (0.06, 0.87), 1.9)], prop={'phone': 'hand'}),
    # ---- walking away, head down to the phone
    'walk_a': walk(0), 'walk_b': walk(1),
    # ---- night: look up, the start, the run, the stop
    'look_up': stand(headA=0.75, eye='wide', head=(0.0, 0.91), neck=(0.0, 0.815)),
    'crouch': dict(hip=(-0.03, 0.4), neck=(0.17, 0.66), head=(0.26, 0.73), headA=-0.25, eye='wide',
                   legs=[((0.12, 0.25), (0.07, 0.058), 0.0), ((-0.06, 0.2), (-0.2, 0.06), -0.6)],
                   arms=[((0.14, 0.63), (0.05, 0.52), (-0.05, 0.47), -2.5), ((0.15, 0.63), (0.2, 0.5), (0.3, 0.46), -0.4)]),
    'run_1': run(0), 'run_2': run(1), 'run_3': run(2), 'run_4': run(3),
    'stop_a': dict(hip=(-0.05, 0.47), neck=(0.19, 0.67), head=(0.28, 0.715), headA=-0.75, eye='closed',
                   legs=[((0.035, 0.26), (0.0, 0.058), 0.0), ((0.05, 0.26), (0.03, 0.058), 0.0)],
                   arms=[((0.16, 0.65), (0.12, 0.47), (0.05, 0.31), -2.0), ((0.17, 0.65), (0.13, 0.47), (0.065, 0.31), -2.0)]),
    'stop_b': dict(hip=(-0.05, 0.47), neck=(0.185, 0.685), head=(0.275, 0.745), headA=-0.35, eye='open',
                   legs=[((0.035, 0.26), (0.0, 0.058), 0.0), ((0.05, 0.26), (0.03, 0.058), 0.0)],
                   arms=[((0.155, 0.665), (0.12, 0.48), (0.05, 0.31), -2.0), ((0.165, 0.665), (0.13, 0.48), (0.065, 0.31), -2.0)]),
    'look_down': stand(headA=-0.75, eye='down', head=(0.03, 0.91)),
    # ---- wudu in the rain
    'wudu_up': stand(headA=-0.35, eye='down', arms=[((-0.012, 0.785), (0.03, 0.64), (0.16, 0.66), 0.25), ((0.012, 0.785), (0.05, 0.64), (0.18, 0.67), 0.3)]),
    'wudu_face': stand(headA=-0.1, eye='closed', arms=[((-0.012, 0.785), (0.07, 0.7), (0.085, 0.87), 1.75), ((0.012, 0.785), (0.09, 0.7), (0.1, 0.875), 1.8)]),
    'wudu_arm': stand(headA=-0.45, eye='down', arms=[((-0.012, 0.785), (0.08, 0.7), (0.22, 0.7), 0.0), ((0.012, 0.785), (0.05, 0.63), (0.15, 0.68), 0.6)]),
    'wudu_head': stand(headA=0.0, eye='closed', arms=[((-0.012, 0.785), (0.1, 0.86), (0.07, 0.99), 2.6), ((0.012, 0.785), (0.12, 0.87), (0.09, 1.0), 2.7)]),
    # ---- the prayer
    'stand': stand(eye='open'),
    'takbir': stand(headA=-0.1, eye='open', arms=[((-0.012, 0.785), (0.05, 0.67), (0.055, 0.85), 1.57), ((0.012, 0.785), (0.075, 0.67), (0.075, 0.855), 1.57)]),
    'qiyam': stand(headA=-0.4, eye='down', arms=[((-0.012, 0.785), (0.0, 0.63), (0.1, 0.66), 0.2), ((0.012, 0.785), (0.025, 0.625), (0.115, 0.665), 0.15)]),
    'ruku': dict(hip=(-0.05, 0.52), neck=(0.255, 0.54), head=(0.345, 0.53), headA=-1.45, eye='down',
                 legs=[((-0.035, 0.27), (-0.03, 0.058), 0.0), ((-0.02, 0.27), (-0.005, 0.058), 0.0)],
                 arms=[((0.22, 0.53), (0.12, 0.42), (0.0, 0.31), -2.3), ((0.235, 0.53), (0.135, 0.42), (0.015, 0.31), -2.3)]),
    'itidal': stand(headA=-0.25, eye='down'),
    'sujud': dict(hip=(-0.1, 0.33), neck=(0.235, 0.15), head=(0.33, 0.07), headA=-2.0, eye='closed',
                  legs=[((0.0, 0.045), (-0.27, 0.05), 1.55), ((0.02, 0.05), (-0.25, 0.055), 1.55)],
                  arms=[((0.2, 0.16), (0.2, 0.065), (0.33, 0.017), 0.0), ((0.21, 0.165), (0.22, 0.07), (0.35, 0.017), 0.0)],
                  cut=(-0.05, -0.3)),
    'sit': dict(hip=(-0.07, 0.17), neck=(-0.05, 0.475), head=(-0.025, 0.575), headA=-0.3, eye='down',
                legs=[((0.17, 0.05), (-0.13, 0.045), 3.1), ((0.19, 0.055), (-0.11, 0.05), 3.1)],
                arms=[((-0.05, 0.45), (-0.02, 0.3), (0.11, 0.18), -0.1), ((-0.04, 0.45), (-0.01, 0.3), (0.13, 0.185), -0.05)],
                cut=(0.0, -0.3)),
    # salam: the head turns to look back over one shoulder, then forward over the other
    'salam_r': dict(hip=(-0.07, 0.17), neck=(-0.05, 0.475), legs=[((0.17, 0.05), (-0.13, 0.045), 3.1), ((0.19, 0.055), (-0.11, 0.05), 3.1)],
                    arms=[((-0.05, 0.45), (-0.02, 0.3), (0.11, 0.18), -0.1), ((-0.04, 0.45), (-0.01, 0.3), (0.13, 0.185), -0.05)], cut=(0.0, -0.3), head=(-0.065, 0.575), headA=-0.25, back=True, eye='open'),
    'salam_l': dict(hip=(-0.07, 0.17), neck=(-0.05, 0.475), legs=[((0.17, 0.05), (-0.13, 0.045), 3.1), ((0.19, 0.055), (-0.11, 0.05), 3.1)],
                    arms=[((-0.05, 0.45), (-0.02, 0.3), (0.11, 0.18), -0.1), ((-0.04, 0.45), (-0.01, 0.3), (0.13, 0.185), -0.05)], cut=(0.0, -0.3), head=(-0.01, 0.575), headA=-0.2, eye='open'),
}


def sleeper(name):
    """asleep on his back under a blanket, head on the pillow at the LEFT (face up), knees drawn up into a dome.
    The open outline is head + blanket; the flat underside on the mattress is left out. The dome matches the sujud."""
    ha = math.pi / 2
    head = (0.0, 0.1)
    f = rot((1, 0), ha); up = rot((0, 1), ha)
    prims = [circ(head, 0.064),
             tri(add(head, mul(f, 0.056), mul(up, 0.014)), add(head, mul(f, 0.084), mul(up, -0.012)), add(head, mul(f, 0.056), mul(up, -0.026)), 0.004),
             ell(add(head, mul(f, 0.028), mul(up, -0.047)), 0.047, 0.026, ha - 0.25),
             cap((0.12, 0.075), (0.8, 0.055), 0.075, 0.05),
             ell((0.17, 0.085), 0.1, 0.085, 0.0),
             ell((0.53, 0.12), 0.17, 0.13, -0.15)]
    out = silhouette(prims, (-0.2, -0.1, 1.0, 0.4))
    L = smooth(resample(out, 0.004), 3, closed=True)
    # open the loop on the mattress: drop the flat underside, keep the longest run above it
    keep = L[:, 1] > 0.018
    i0 = int(np.argmin(keep))                 # start the walk at a dropped point so runs don't wrap
    R = np.vstack([L[i0:], L[:i0]]); k = np.r_[keep[i0:], keep[:i0]]
    runs, cur = [], []
    for p_, kk in zip(R, k):
        if kk: cur.append(p_)
        elif cur: runs.append(cur); cur = []
    if cur: runs.append(cur)
    body = max(runs, key=len)
    res = {'body': T(body, HERO)}
    if name in ('sleep_slam', 'sleep_wake'):
        sh, el, wr = (0.16, 0.14), (0.02, 0.27), (-0.15, 0.2)
        pr = [cap(sh, el, 0.037, 0.031), cap(el, wr, 0.03, 0.024), ell(add(wr, rot((0.03, 0), -2.8)), 0.038, 0.019, -2.8)]
        aout = silhouette(pr, (-0.3, 0.0, 0.32, 0.45))
        res['arm'] = T(split_loop(smooth(resample(aout, 0.004), 3, closed=True), (0.3, 0.0), 0.03), HERO)
    ec = add(head, mul(f, 0.034), mul(up, 0.014))
    if name in ('sleep_wake', 'sleep_open'):
        hh = 0.0065
        e = [add(ec, rot((x, hh * (1 - (x / 0.014) ** 2)), ha)) for x in np.linspace(-0.014, 0.014, 9)] + \
            [add(ec, rot((x, -hh * 0.8 * (1 - (x / 0.014) ** 2)), ha)) for x in np.linspace(0.014, -0.012, 8)][1:]
    else:
        e = [add(ec, rot((x, -0.007 * (1 - (x / 0.013) ** 2)), ha)) for x in np.linspace(-0.013, 0.013, 9)]
    res['eye'] = [T(e, 'heroEye', 0.0002)]
    allp = np.array(body)
    res.update(head=[head[0], head[1]], hand=[-0.15, 0.2], hand2=[-0.15, 0.2], feet=[[0.8, 0.05]], headA=ha,
               bb=[round(float(allp[:, 0].min()), 4), 0.0, round(float(allp[:, 0].max()), 4), round(float(allp[:, 1].max()), 4)])
    return res


def build():
    out = {}
    for name, P in POSES.items():
        out[name] = sleeper(name) if P == 'SLEEP' else figure(P)
    return out


def sheet(art, path):
    from PIL import Image, ImageDraw
    names = list(art)
    cols = 6
    rows = (len(names) + cols - 1) // cols
    cw, ch = 300, 300
    im = Image.new('RGB', (cols * cw, rows * ch), (8, 10, 16))
    d = ImageDraw.Draw(im)
    for i, n in enumerate(names):
        a = art[n]
        ox, oy = (i % cols) * cw + 110, (i // cols) * ch + 260
        s = 230
        tp = lambda p: (ox + p[0] * s, oy - p[1] * s)
        d.line([tp((-0.45, 0)), tp((0.6, 0))], fill=(40, 40, 50), width=1)
        for key, col, w in (('body', (40, 255, 150), 3), ('arm', (40, 220, 255), 3)):
            if key in a:
                d.line([tp(p) for p in a[key]['p']], fill=col, width=w)
                d.ellipse([tp(a[key]['p'][0])[0] - 4, tp(a[key]['p'][0])[1] - 4, tp(a[key]['p'][0])[0] + 4, tp(a[key]['p'][0])[1] + 4], fill=(255, 80, 80))
                d.ellipse([tp(a[key]['p'][-1])[0] - 4, tp(a[key]['p'][-1])[1] - 4, tp(a[key]['p'][-1])[0] + 4, tp(a[key]['p'][-1])[1] + 4], fill=(255, 80, 80))
        for e in a['eye']:
            d.line([tp(p) for p in e['p']], fill=(255, 255, 255), width=2)
        d.text((ox - 100, oy - 250), n, fill=(200, 200, 200))
    im.save(path)


if __name__ == '__main__':
    art = build()
    dst = os.path.join(HERE, '..', 'src', 'art.json')
    json.dump({'hero': art}, open(dst, 'w'), separators=(',', ':'))
    print('poses:', len(art), '->', os.path.relpath(dst))
    if len(sys.argv) > 1:
        sheet(art, sys.argv[1])
        print('sheet ->', sys.argv[1])
