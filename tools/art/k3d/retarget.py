# 사람형 동작 옮기기: 다른 뼈대(GLB/glTF)의 동작 → 기사 뼈대(16개 뼈) 동작 JSON. 블렌더 없이 numpy 만 씀.
# 사용: python3 retarget.py <원본.glb> <대상 기사.glb> <출력 폴더> [설정.json]
#   설정 {"clips": {"원본 동작 이름": {"as": "atk_1h", "loop": false, "from": 0, "to": 1.2, "raise": .4, "contact": .62}}, "map": {"대상 뼈": "원본 뼈"}}
#   clips 를 안 주면 원본 동작을 모두 같은 이름으로 내보낸다. map 을 안 주면 이름으로 짐작(AUTO).
# 방식: 뼈마다 "쉬는 자세 대비 세계 회전 변화"를 옮긴다. 두 뼈대의 쉬는 자세가 달라도(T자·A자) 뼈 방향을 먼저 맞춘 뒤 옮겨서 팔 각도가 어긋나지 않는다.
# 출력 <이름>.json: {name, fps, n, loop, bones, q(base64 int16 x,y,z,w), p(엉덩이 위치 base64 float32), speed(배율 1 에서 발이 땅을 미는 속도 m/s 어림값, 정확한 값은 lab.js footSpeed), raise, contact}
import json, struct, sys, os, base64, re
import numpy as np

def load(p):
    b = open(p, 'rb').read()
    if b[:4] == b'glTF':
        n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); o = 20 + n
        bin_ = b[o + 8:o + 8 + struct.unpack('<I', b[o:o + 4])[0]] if o < len(b) else b''
        return j, [bin_]
    j = json.loads(b); d = os.path.dirname(p)
    return j, [open(os.path.join(d, x['uri']), 'rb').read() if 'uri' in x and not x['uri'].startswith('data:') else base64.b64decode(x['uri'].split(',', 1)[1]) for x in j['buffers']]

CT = {5126: ('f', 4), 5123: ('H', 2), 5121: ('B', 1), 5122: ('h', 2), 5120: ('b', 1), 5125: ('I', 4)}
NC = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def acc(j, bufs, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; f, s = CT[a['componentType']]; c = NC[a['type']]
    raw = bufs[v.get('buffer', 0)]; off = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride', s * c)
    out = np.array([struct.unpack_from('<' + f * c, raw, off + k * st) for k in range(a['count'])], np.float64)
    if a.get('normalized'): out /= {5121: 255, 5123: 65535, 5120: 127, 5122: 32767}[a['componentType']]
    return out

# 사원수 (x,y,z,w)
def qmul(a, b):
    ax, ay, az, aw = np.moveaxis(a, -1, 0); bx, by, bz, bw = np.moveaxis(b, -1, 0)
    return np.stack([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz], -1)
def qinv(a): return a * np.array([-1, -1, -1, 1.])
def qrot(q, v):
    u = q[..., :3]; w = q[..., 3:4]; t = 2 * np.cross(u, v); return v + w * t + np.cross(u, t)
def qbetween(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); c = np.cross(a, b); d = np.dot(a, b)
    if d < -.9999:
        ax = np.cross(a, [1, 0, 0]); ax = ax if np.linalg.norm(ax) > 1e-6 else np.cross(a, [0, 1, 0]); ax /= np.linalg.norm(ax); return np.array([*ax, 0.])
    q = np.array([*c, 1 + d]); return q / np.linalg.norm(q)
def qbetween_n(a, b):   # 여러 개: (F,3),(F,3) → (F,4) 가장 짧은 돌림
    a = a / np.linalg.norm(a, axis=-1, keepdims=True); b = b / np.linalg.norm(b, axis=-1, keepdims=True)
    c = np.cross(a, b); d = np.sum(a * b, -1, keepdims=True); q = np.concatenate([c, 1 + d], -1)
    bad = d[:, 0] < -.9999
    if bad.any(): q[bad] = np.array([1., 0, 0, 0])
    return q / np.linalg.norm(q, axis=-1, keepdims=True)
def slerp(a, b, u):
    d = np.dot(a, b)
    if d < 0: b = -b; d = -d
    if d > .9995: q = a + (b - a) * u; return q / np.linalg.norm(q)
    th = np.arccos(d); return (np.sin((1 - u) * th) * a + np.sin(u * th) * b) / np.sin(th)

class Rig:
    def __init__(s, path):
        s.j, s.bufs = load(path); N = s.j['nodes']; s.N = N
        s.par = {c: i for i, n in enumerate(N) for c in n.get('children', [])}
        s.name = {i: n.get('name', f'n{i}') for i, n in enumerate(N)}; s.idx = {v: k for k, v in s.name.items()}
        s.joints = s.j['skins'][0]['joints'] if s.j.get('skins') else list(range(len(N)))
        s.t0 = {i: np.array(n.get('translation', [0, 0, 0.])) for i, n in enumerate(N)}
        s.r0 = {i: np.array(n.get('rotation', [0, 0, 0, 1.])) for i, n in enumerate(N)}
        s.s0 = {i: np.array(n.get('scale', [1, 1, 1.])) for i, n in enumerate(N)}
    def chain(s, i):
        c = [];
        while i is not None: c.append(i); i = s.par.get(i)
        return c[::-1]
    def world(s, R, T):   # R,T: {node: (F,4)/(F,3)} 프레임별 지역값 → 세계 회전·위치 {node: ...}
        GR, GP = {}, {}
        def go(i):
            if i in GR: return
            p = s.par.get(i); r, t = R[i], T[i]
            if p is None: GR[i], GP[i] = r, t; return
            go(p); ps = s.scl(p); GR[i] = qmul(GR[p], r); GP[i] = GP[p] + qrot(GR[p], t * ps)
        for i in range(len(s.N)): go(i)
        return GR, GP
    def scl(s, i):   # 조상까지 누적 크기(균일 가정)
        k = 1.
        for c in s.chain(i): k *= s.s0[c][0]
        return k
    def rest(s, F=1):
        return s.world({i: np.repeat(s.r0[i][None], F, 0) for i in s.r0}, {i: np.repeat(s.t0[i][None], F, 0) for i in s.t0})
    def sample(s, anim, fps=None, t0=0, t1=None):
        ch = s.j['animations'][anim]['channels']; sm = s.j['animations'][anim]['samplers']
        ins = [acc(s.j, s.bufs, x['input'])[:, 0] for x in sm]; end = max(x[-1] for x in ins)
        if not fps:   # 원본 열쇠 간격에 맞춤(열쇠 자세를 그대로 지나게), 60 이 넘으면 60
            d = np.concatenate([np.diff(x) for x in ins if len(x) > 2]); fps = min(60, round(1 / np.median(d))) if len(d) else 30
        t1 = end if t1 is None else min(t1, end); n = max(2, int(round((t1 - t0) * fps)) + 1); ts = np.linspace(t0, t1, n)
        R = {i: np.repeat(s.r0[i][None], n, 0) for i in s.r0}; T = {i: np.repeat(s.t0[i][None], n, 0) for i in s.t0}
        for c in ch:
            tg = c['target']; path = tg['path']; node = tg.get('node')
            if node is None or path not in ('rotation', 'translation'): continue
            S = sm[c['sampler']]; ti = acc(s.j, s.bufs, S['input'])[:, 0]; vo = acc(s.j, s.bufs, S['output']); ip = S.get('interpolation', 'LINEAR')
            if ip == 'CUBICSPLINE': vo = vo[1::3]
            out = np.zeros((n, vo.shape[1]))
            for k, t in enumerate(ts):
                h = np.searchsorted(ti, t, 'right') - 1
                if h < 0: out[k] = vo[0]; continue
                if h >= len(ti) - 1 or ip == 'STEP': out[k] = vo[min(h, len(vo) - 1)]; continue
                u = (t - ti[h]) / (ti[h + 1] - ti[h])
                out[k] = slerp(vo[h], vo[h + 1], u) if path == 'rotation' else vo[h] * (1 - u) + vo[h + 1] * u
            (R if path == 'rotation' else T)[node] = out
        return R, T, n, (n - 1) / max(1e-6, t1 - t0)

# 대상(기사) 뼈 → 원본 뼈 이름 짐작: 흔한 이름 규칙(소문자, 구분자 무시)
AUTO = {
    'hips': ['hips', 'pelvis', 'hip', 'root_hips'], 'spine': ['spine', 'spine01', 'spine1', 'abdomen'], 'chest': ['chest', 'spine02', 'spine2', 'upperchest', 'spine03'],
    'head': ['head'],
}
for s, w in (('L', 'l'), ('R', 'r')):
    AUTO.update({f'uarm.{s}': [f'upperarm{w}', f'upperarm_{w}', f'arm{w}', f'leftarm' if s == 'L' else 'rightarm', f'{w}upperarm'],
                 f'farm.{s}': [f'lowerarm{w}', f'forearm{w}', f'leftforearm' if s == 'L' else 'rightforearm', f'{w}forearm'],
                 f'hand.{s}': [f'hand{w}', f'wrist{w}', f'lefthand' if s == 'L' else 'righthand', f'{w}hand'],
                 f'thigh.{s}': [f'upperleg{w}', f'thigh{w}', f'leftupleg' if s == 'L' else 'rightupleg', f'{w}thigh'],
                 f'shin.{s}': [f'lowerleg{w}', f'calf{w}', f'shin{w}', f'leftleg' if s == 'L' else 'rightleg', f'{w}calf'],
                 f'foot.{s}': [f'foot{w}', f'leftfoot' if s == 'L' else 'rightfoot', f'{w}foot']})
key = lambda n: re.sub(r'[^a-z0-9]', '', n.lower().replace('mixamorig', '').replace('def', '').replace('.l', 'l').replace('.r', 'r'))
def automap(src, tgt_names):
    k = {}
    for i in src.joints:
        k.setdefault(key(src.name[i]), i)
    m = {}
    for t in tgt_names:
        for c in [t] + AUTO.get(t, []):
            if key(c) in k: m[t] = k[key(c)]; break
    return m

SWING = re.compile(r'^(uarm|farm|thigh|shin)\.')
def bdir(rig, GR, GP, i, kids):   # 뼈 방향(세계): 대응 자식 쪽, 없으면 지역 +Y
    if kids: return GP[kids[0]][0] - GP[i][0]
    return qrot(GR[i][0], np.array([0, 1., 0]))

def run(src_p, tgt_p, out, cfg):
    S, Tg = Rig(src_p), Rig(tgt_p)
    # 기사 GLB 의 'rig' 마디에는 쓰러짐 동작이 남긴 기울기(-35°)가 박혀 있고, 게임은 이를 없애고 쓴다(src/render3d/upright.ts).
    # 대상 쉬는 자세도 똑같이 세워서 맞춘다(원본이 기사 자신이면 원본도)
    for R_ in (S, Tg):
        if cfg.get('upright', True) and 'rig' in R_.idx: R_.r0[R_.idx['rig']] = np.array([0, 0, 0, 1.])
    TB = [Tg.name[i] for i in Tg.joints]; tj = {Tg.name[i]: i for i in Tg.joints}
    M = {**automap(S, TB), **{k: S.idx[v] for k, v in cfg.get('map', {}).items()}}
    miss = [b for b in TB if b not in M]; print('뼈 짝', {k: S.name[v] for k, v in M.items()}, '없음', miss)
    SR, SP = S.rest(); TR, TP = Tg.rest()
    # 방향 맞춤: 원본 왼쪽(+x)이 대상 왼쪽과 반대면 원본을 y축 180도 돌려 본다
    yaw = np.array([0, 0, 0, 1.])
    if 'uarm.L' in M and 'uarm.R' in M:
        sx = SP[M['uarm.L']][0] - SP[M['uarm.R']][0]; tx = TP[tj['uarm.L']][0] - TP[tj['uarm.R']][0]
        sx[1] = tx[1] = 0; yaw = qbetween(sx, tx)
    # 원본 뼈 방향의 자식은 "대상 자식에 짝지어진 원본 뼈" (중간 뼈를 건너뛰어도 방향이 맞게)
    tkids = {b: [Tg.name[c] for c in Tg.N[tj[b]].get("children", []) if Tg.name[c] in tj] for b in TB}
    O = {}
    # 기준 자세 맞춤(cfg 'ref'): 원본 대기 첫 칸 ↔ 기사 대기 첫 칸을 같은 자세로 보고, 그 차이만 옮긴다.
    # 쉬는 자세(T자)끼리 맞추면 KayKit 처럼 팔을 넓게 벌린 몸통 큰 캐릭터의 팔 각도가 그대로 와서 사람 비율 기사에서는 날개처럼 들린다.
    ref = cfg.get('ref')
    if ref:
        Sr = Rig(ref['src']) if ref.get('src') else S; rn = {a.get('name'): i for i, a in enumerate(Sr.j['animations'])}
        R_, T_, _, _ = Sr.sample(rn[ref['anim']], 30, 0, 0); g1, p1 = Sr.world(R_, T_)
        SR = {i: g1[Sr.idx[S.name[i]]][:1] for i in S.r0 if S.name[i] in Sr.idx}; SP = {i: p1[Sr.idx[S.name[i]]][:1] for i in S.r0 if S.name[i] in Sr.idx}
        tn = {a.get('name'): i for i, a in enumerate(Tg.j['animations'])}
        R_, T_, _, _ = Tg.sample(tn[ref.get('tgt', 'idle')], 30, 0, 0); TR, TP = Tg.world(R_, T_)
        TR = {i: v[:1] for i, v in TR.items()}; TP = {i: v[:1] for i, v in TP.items()}; hip0 = T_[[i for i in Tg.joints if Tg.name[i] == 'hips'][0]][0]
        # 쥐는 방향(cfg 'grip'): 기사 칼날 축(손 지역)을 KayKit 무기 자리(handslot) 칼날 축(+Y)에 맞춘다.
        # 기사는 칼을 손 뒤로 늘어뜨려 쥐고 KayKit 은 앞으로 세워 쥐어서, 손 회전만 옮기면 칼이 뒤나 옆을 친다
        GQ = {}
        for tb, gc in cfg.get('grip', {}).items():
            if 'slot' in gc:  # KayKit: 무기 자리(handslot) 의 +Y 가 칼날
                si = Sr.idx[gc['slot']]; pi = [k for k, nd in enumerate(Sr.N) if si in nd.get('children', [])][0]
                sq = qmul(g1[pi][0], np.array(Sr.N[si].get('rotation', [0, 0, 0, 1.]), float)); sa = [0, 1., 0]
            else:  # Mixamo 등 무기 자리가 없는 뼈대: 원본 손 뼈 지역 축(src_axis)을 칼날로 본다
                sq = g1[Sr.idx[gc['src_bone']]][0]; sa = gc.get('src_axis', [0, 0, 1.])
            dk = qrot(yaw, qrot(sq, np.array(sa, float)))
            GQ[tb] = (qrot(TR[tj[tb]][0], np.array(gc['axis'], float)), dk); print('쥐는 방향', tb, '칼날 세계', np.round(dk, 2))
    for b in TB:
        if b not in M or b == 'hips' or ref: O[b] = np.array([0, 0, 0, 1.]); continue
        kk = [k for k in tkids[b] if k in M]
        dt = bdir(Tg, TR, TP, tj[b], [tj[k] for k in kk]); ds = qrot(yaw, bdir(S, SR, SP, M[b], [M[k] for k in kk]))
        O[b] = qbetween(dt, ds)
    hs, ht = SP[M['hips']][0][1] - min(SP[i][0][1] for i in S.joints if i in SP), TP[tj['hips']][0][1] - min(TP[i][0][1] for i in Tg.joints)
    K = ht / hs; print('키 비율', round(K, 3))
    names = {a.get('name', f'anim{i}'): i for i, a in enumerate(S.j.get('animations', []))}
    clips = cfg.get('clips') or {n: {} for n in names}
    os.makedirs(out, exist_ok=True); res = {}
    for sname, c in clips.items():
        if sname not in names: print('없는 동작', sname); continue
        R, T, n, fps = S.sample(names[sname], c.get('fps'), c.get('from', 0), c.get('to'))   # fps 는 끝이 정확히 맞게 살짝 조정
        GR, GP = S.world(R, T)
        # 대상 세계 회전 = (원본 변화) × 방향맞춤 × 대상 쉬는 자세. 짝 없는 뼈는 부모를 따라감(지역값 = 쉬는 자세)
        G = {}; L = {}
        # 동작마다 칼끝 숙이기(grip_tilt 도): 서기·걷기는 칼을 앞으로 겨누지 않고 비스듬히 내려 든다
        GQc = {}
        # 숫자 하나면 내내 같은 각도, [[비율, 도], ...] 면 칸마다 이어 붙임(손목 꺾기: 들 때 칼끝을 머리 뒤로, 내려칠 때 앞 아래로)
        for tb, (cur, dk) in (GQ.items() if ref else []):
            gt = c.get('grip_tilt', 0); kt = np.array(gt if isinstance(gt, list) else [[0, gt], [1, gt]], float)
            th = np.radians(np.interp(np.linspace(0, 1, n), kt[:, 0], kt[:, 1]))[:, None]; ax = np.cross([0, 1., 0], dk); ax /= np.linalg.norm(ax)
            dt_ = dk * np.cos(th) + np.cross(ax, dk) * np.sin(th) + ax * np.dot(ax, dk) * (1 - np.cos(th))
            GQc[tb] = qbetween_n(np.repeat(cur[None], n, 0), dt_)
        rigp = Tg.par.get(tj['hips']); PR = TR[rigp][0] if rigp is not None else np.array([0, 0, 0, 1.])
        depth = lambda b: len(Tg.chain(tj[b]))
        for b in sorted(TB, key=depth):
            i = tj[b]; p = Tg.name.get(Tg.par.get(i)); pw = G[p] if p in G else np.repeat(PR[None], n, 0)
            if ref and b in M:
                # 부모를 따라 기준 자세에서 움직인 만큼 + 원본이 부모에 대해 바뀐 만큼(팔다리는 방향만, 비틀림은 버림:
                # 원본 뼈축 둘레 비틀림을 축이 다른 기사 뼈에 그대로 주면 팔이 옆으로 들린다)
                Y = lambda q: qmul(qmul(yaw[None], q), qinv(yaw)[None])
                if p in M and p in G:
                    base = qmul(pw, qinv(TR[tj[p]][0])[None]); A = qmul(SR[M[p]][0][None], qinv(GR[M[p]]))   # 원본 부모 지금 → 기준
                else: base = np.repeat(np.array([0, 0, 0, 1.])[None], n, 0); A = None
                kk = [k for k in tkids[b] if k in M]
                if SWING.search(b) and kk:
                    d0 = SP[M[kk[0]]][0] - SP[M[b]][0]; d1 = GP[M[kk[0]]] - GP[M[b]]
                    if A is not None: d1 = qrot(A, d1)
                    Dl = qbetween_n(np.repeat(qrot(yaw, d0)[None], n, 0), qrot(yaw[None], d1))
                    gain = c.get('arm_gain' if b[0] in 'uf' else 'leg_gain', 1)   # 몸통 큰 KayKit 은 팔다리를 크게 휘둘러, 사람 비율에서는 줄여야 자연스럽다
                    if gain != 1: Dl = np.stack([slerp(np.array([0, 0, 0, 1.]), q, gain) for q in Dl])
                else:
                    Dl = qmul(GR[M[b]], qinv(SR[M[b]][0])[None])
                    if A is not None: Dl = qmul(A, Dl)
                    Dl = Y(Dl)
                G[b] = qmul(base, qmul(Dl, qmul(GQc[b], TR[i][0][None]) if b in GQc else TR[i][0][None]))
            elif b in M:
                D = qmul(qmul(yaw[None], qmul(GR[M[b]], qinv(SR[M[b]][0])[None])), qinv(yaw)[None])
                G[b] = qmul(D, qmul(O[b], TR[i][0])[None])
                gc = cfg.get('grip', {}).get(b)
                if gc and 'src_bone' in gc:   # 사람 비율 원본(Mixamo): 칸마다 기사 칼날 축을 원본 손이 쥔 칼날 방향(src_axis)에 맞춘다
                    want = qrot(yaw[None], qrot(GR[S.idx[gc['src_bone']]], np.repeat(np.array(gc['src_axis'], float)[None], n, 0)))
                    G[b] = qmul(qbetween_n(qrot(G[b], np.repeat(np.array(gc['axis'], float)[None], n, 0)), want), G[b])
            else: G[b] = qmul(pw, Tg.r0[i][None])
            l = qmul(qinv(pw), G[b]); l *= np.sign(l[:, 3:4] + 1e-12); L[b] = l / np.linalg.norm(l, axis=1, keepdims=True)
        # 몸 뒤로 젖히기(lean 도, 숫자 또는 [[비율, 도], ...]): 허리·가슴이 반씩 나눠 젖혀 팔·머리가 함께 위를 본다(하늘로 쏘기)
        if c.get('lean') is not None and 'spine' in G and 'chest' in G:
            lk = c['lean']; kt = np.array(lk if isinstance(lk, list) else [[0, lk], [1, lk]], float)
            a = -np.radians(np.interp(np.linspace(0, 1, n), kt[:, 0], kt[:, 1])) / 2
            Qh = np.stack([np.sin(a / 2), 0 * a, 0 * a, np.cos(a / 2)], 1)
            ps = Tg.name.get(Tg.par.get(tj['spine'])); pws = G[ps] if ps in G else np.repeat(PR[None], n, 0)
            gs = qmul(Qh, G['spine']); gc_ = qmul(qmul(Qh, Qh), G['chest'])
            for b_n, lq in (('spine', qmul(qinv(pws), gs)), ('chest', qmul(qinv(gs), gc_))):
                lq = lq * np.sign(lq[:, 3:4] + 1e-12); L[b_n] = lq / np.linalg.norm(lq, axis=1, keepdims=True)
        # 엉덩이 위치: 원본 변화 × 키 비율, 대상 부모 공간으로
        dp = qrot(yaw, GP[M['hips']] - SP[M['hips']][0]) * K
        loop = c.get('loop', bool(re.search(r'idle|walk|run|jog|sprint', sname, re.I)))
        if loop:   # 제자리: 수평 이동 추세 빼서 처음·끝이 이어지게
            tt = np.linspace(0, 1, n)[:, None]; drift = dp[-1] - dp[0]; drift[1] = 0; dp = dp - drift * tt; dp[:, [0, 2]] -= dp[0, [0, 2]]
        elif (ip := c.get('inplace', cfg.get('inplace', True))) == 'drift':   # 몸 싣기·내딛기는 살리고, 끝에는 처음 자리로(앞뒤 이동 추세만 뺌)
            tt = np.linspace(0, 1, n)[:, None]; drift = dp[-1] - dp[0]; drift[1] = 0; dp = dp - drift * tt; dp[:, [0, 2]] -= dp[0, [0, 2]]
        elif ip: dp[:, [0, 2]] = 0
        hip_local = qrot(qinv(PR)[None], dp) / Tg.scl(rigp) if rigp is not None else dp
        hp = (hip0 if ref else Tg.t0[tj['hips']])[None] + hip_local
        # 대상 세계 위치로 다시 계산해 발 속도·칼 손 높이 재기
        RR = {**{i: np.repeat(Tg.r0[i][None], n, 0) for i in Tg.r0}, **{tj[b]: L[b] for b in TB}}
        TT = {**{i: np.repeat(Tg.t0[i][None], n, 0) for i in Tg.t0}, tj['hips']: hp}
        WR, WP = Tg.world(RR, TT); info = {}
        th = c.get('two_hand')
        if th and 'hand.R' in cfg.get('grip', {}):
            # 두 손 쥐기: 왼손을 오른손 아래 칼자루(칼날 반대쪽 th m)로. 사람 비율 기사는 어깨가 넓어 왼팔만으로는 닿지 않아
            # 오른손도 몸 가운데 쪽으로 남은 거리의 반씩 당긴다(칼 방향은 그대로). 두 마디 IK, 팔꿈치는 원래 굽는 쪽
            ax = np.array(cfg['grip']['hand.R']['axis'], float)
            def ik(side, tgt, keep_hand):
                u_, f_, h_ = tj['uarm.' + side], tj['farm.' + side], tj['hand.' + side]; S_, E_, W_ = WP[u_], WP[f_], WP[h_]
                a_ = np.linalg.norm(E_ - S_, axis=1, keepdims=True); b_ = np.linalg.norm(W_ - E_, axis=1, keepdims=True)
                dv = tgt - S_; d_ = np.clip(np.linalg.norm(dv, axis=1, keepdims=True), 1e-4, (a_ + b_) * .999); uu = dv / np.linalg.norm(dv, axis=1, keepdims=True)
                pe = (E_ - S_) - uu * np.sum((E_ - S_) * uu, 1, keepdims=True) + np.array([0, -.02, 0]); nn = pe / np.maximum(np.linalg.norm(pe, axis=1, keepdims=True), 1e-6)
                ca = np.clip((a_ ** 2 + d_ ** 2 - b_ ** 2) / (2 * a_ * d_), -1, 1); E2 = S_ + a_ * (ca * uu + np.sqrt(1 - ca ** 2) * nn); T2 = S_ + uu * d_
                q1 = qbetween_n(E_ - S_, E2 - S_); q2 = qbetween_n(qrot(q1, W_ - E_), T2 - E2); q12 = qmul(q2, q1)
                nu, nf = qmul(q1, WR[u_]), qmul(q12, WR[f_]); nh = WR[h_] if keep_hand else qmul(q12, WR[h_])
                for b_n, lq in (('uarm.' + side, qmul(qinv(WR[Tg.par[u_]]), nu)), ('farm.' + side, qmul(qinv(nu), nf)), ('hand.' + side, qmul(qinv(nf), nh))):
                    lq = lq * np.sign(lq[:, 3:4] + 1e-12); L[b_n] = lq / np.linalg.norm(lq, axis=1, keepdims=True)
                RR.update({tj[b]: L[b] for b in TB})
            for it in range(3):
                WR, WP = Tg.world(RR, TT); bl = qrot(WR[tj['hand.R']], np.repeat(ax[None], n, 0)); tgt = WP[tj['hand.R']] - bl * th
                ik('L', tgt, False); WR, WP = Tg.world(RR, TT); gap = WP[tj['hand.L']] - tgt
                if it < 2: ik('R', WP[tj['hand.R']] + gap * .6, True)
            gl = np.linalg.norm(gap, axis=1); print('두 손 쥐기: 왼손-칼자루 거리 중앙', round(float(np.median(gl)), 3), '최대', round(float(gl.max()), 3), 'm')
        if loop:   # 배율 1 에서 디딘 발이 뒤로 밀리는 속도(제자리 동작) = 이 속도로 앞으로 가면 미끄러짐 없음
            v = []
            for f_ in ('foot.L', 'foot.R'):
                y = WP[tj[f_]][:, 1]; z = WP[tj[f_]][:, 2]; st = y < y.min() + .03
                dz = -np.gradient(z) * fps; v += list(dz[st])
            info['speed'] = round(float(np.median(v)), 3) if v else 0
        else:
            y = WP[tj['hand.R']][:, 1]; r = int(np.argmax(y[:int(n * .75)])); sp = np.linalg.norm(np.gradient(WP[tj['hand.R']], axis=0), axis=1) * fps
            k = r + int(np.argmax(sp[r:]));
            while k < n - 1 and sp[k] > .5 * sp[r:].max(): k += 1
            info['raise'] = round(c.get('raise', r / (n - 1)), 3); info['contact'] = round(c.get('contact', k / (n - 1)), 3)
        q16 = np.round(np.stack([L[b] for b in TB], 1) * 32767).astype('<i2')
        d = {'name': c.get('as', sname), 'src': sname, 'fps': round(fps, 5), 'n': n, 'loop': loop, 'bones': TB, 'q': base64.b64encode(q16.tobytes()).decode(),
             'p': base64.b64encode(hp.astype('<f4').tobytes()).decode(), **info}
        fn = os.path.join(out, re.sub(r'[^A-Za-z0-9_]', '_', d['name']) + '.json'); json.dump(d, open(fn, 'w'), separators=(',', ':'))
        res[d['name']] = {k: v for k, v in d.items() if k not in ('q', 'p', 'bones')}; print(d['name'], n, '칸', info, os.path.getsize(fn), 'B')
    return res, L, M

if __name__ == '__main__':
    a = sys.argv[1:]; cfg = json.load(open(a[3])) if len(a) > 3 else {}
    r = run(a[0], a[1], a[2], cfg)[0]; ix = os.path.join(a[2], 'index.json')   # 여러 원본 파일을 같은 곳에 옮기면 목록을 합친다
    old = json.load(open(ix)) if os.path.exists(ix) else {}
    json.dump({**old, **r}, open(ix, 'w'), ensure_ascii=False, indent=1)
