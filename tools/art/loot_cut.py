# 가방 아이콘 원본(tools/art/ai/<id>.webp) → 배경을 지운 바닥 그림(src/assets/loot/<id>.webp, 64칸 투명)
# 쓰는 법: python loot_cut.py <모델 폴더> <나갈 폴더> [id ...]   필요: onnxruntime opencv-python-headless pillow numpy
# 모델(무료·로컬 실행): isnet-general-use.onnx → isnet.onnx, u2net.onnx (github.com/danielgatis/rembg v0.0.0 릴리스)
import sys, os, glob
import numpy as np, onnxruntime as ort, cv2
from PIL import Image, ImageFilter, ImageDraw
M, OUT, ids = sys.argv[1], sys.argv[2], sys.argv[3:]
H = os.path.dirname(os.path.abspath(__file__)); ids = ids or sorted(os.path.basename(f)[:-5] for f in glob.glob(H + '/ai/*.webp'))
U2 = 'arvb bsa bsw ember flameb gsa halob iserb noerab poly rimeb starb sword'.split()   # isnet 이 칼날·종이를 놓치는 것
GRAB = {'ignw': 'sword', 'voidp': 'body'}   # 둘 다 놓치는 것: 색 경계로
ARM_L = [(66, 8), (78, 34), (88, 58), (86, 80), (73, 94), (68, 100), (60, 120), (62, 138), (54, 164), (44, 168), (38, 205), (42, 232), (36, 236), (38, 250), (26, 252), (2, 236), (2, 204), (10, 166), (2, 158), (2, 132), (12, 112), (24, 104), (14, 100), (18, 90), (18, 64), (12, 60), (22, 48), (42, 30)]
POLY = {   # 어두운 배경에 어두운 그림: 직접 딴 테두리(256칸 좌표)
    'urvp': [ARM_L, [(256 - x if x > 2 else 255, y) for x, y in ARM_L], [(92, 18), (130, 11), (167, 18), (166, 34), (176, 44), (184, 84), (184, 100), (166, 128), (174, 144), (188, 162), (198, 186), (212, 250), (170, 250), (168, 255), (96, 255), (94, 250), (48, 250), (62, 186), (74, 160), (84, 142), (92, 128), (76, 100), (84, 84), (90, 42), (94, 34)]],
    'tesb': [[(22, 8), (38, 9), (42, 28), (73, 64), (96, 60), (99, 51), (108, 50), (112, 62), (102, 68), (92, 76), (106, 86), (206, 212), (215, 251), (180, 232), (80, 112), (69, 92), (58, 94), (52, 105), (42, 102), (42, 91), (54, 88), (66, 78), (64, 66), (34, 32), (21, 26)]],
}
E = {}
def sess(n):
    if n not in E: o = ort.SessionOptions(); o.intra_op_num_threads = 3; E[n] = ort.InferenceSession(f'{M}/{n}.onnx', o)
    return E[n]
def net(im, n, sz, mean, std):
    x = np.asarray(im.resize((sz, sz), Image.LANCZOS), np.float32) / 255; x = ((x - mean) / std).transpose(2, 0, 1)[None].astype(np.float32); s = sess(n)
    m = s.run(None, {s.get_inputs()[0].name: x})[0][0, 0]; m = (m - m.min()) / max(m.max() - m.min(), 1e-6); return np.clip((m - .25) / .5, 0, 1)   # 어중간한 후광은 지움
def mask(i, im):
    if i in POLY: a = Image.new('L', (1024, 1024)); d = ImageDraw.Draw(a); [d.polygon([(x * 4, y * 4) for x, y in p], fill=255) for p in POLY[i]]; return np.asarray(a.resize((256, 256), Image.LANCZOS), np.float32) / 255
    if i not in U2 and i not in GRAB: return net(im, 'isnet', 1024, .5, 1)
    u = net(im, 'u2net', 320, np.array([.485, .456, .406]), np.array([.229, .224, .225]))
    if i in U2: return u
    u = cv2.resize(u, (256, 256)); b = np.asarray(im)[..., ::-1].copy(); g = np.full((256, 256), cv2.GC_PR_BGD, np.uint8); yy, xx = np.mgrid[:256, :256]
    if GRAB[i] == 'sword': g[(np.abs(xx - yy) < 34)] = cv2.GC_PR_FGD
    else: g[34:222, 40:216] = cv2.GC_PR_FGD
    g[u > .99] = cv2.GC_FGD; g[:7] = g[-7:] = 0; g[:, :7] = g[:, -7:] = 0; cv2.grabCut(b, g, None, np.zeros((1, 65)), np.zeros((1, 65)), 8, cv2.GC_INIT_WITH_MASK)
    f = np.isin(g, (1, 3)).astype(np.uint8); n, l, st, _ = cv2.connectedComponentsWithStats(f); return cv2.GaussianBlur(np.isin(l, [j for j in range(1, n) if st[j, 4] > st[1:, 4].max() * .12]).astype(np.float32), (3, 3), 0)
os.makedirs(OUT, exist_ok=True)
for i in ids:
    im = Image.open(f'{H}/ai/{i}.webp').convert('RGB')
    a = im.convert('RGBA'); a.putalpha(Image.fromarray(np.uint8(mask(i, im) * 255)).resize(im.size, Image.LANCZOS)); a = a.crop(a.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
    k = 60 / max(a.size); p = np.asarray(a, np.float32) / 255; p[..., :3] *= p[..., 3:]   # 미리 곱해 줄여야 가장자리에 배경색이 안 묻음
    q = np.stack([np.asarray(Image.fromarray(p[..., c]).resize((max(1, round(a.width * k)), max(1, round(a.height * k))), Image.LANCZOS)) for c in range(4)], -1); q[..., :3] /= np.maximum(q[..., 3:], 1e-3)
    s = Image.fromarray(np.uint8(np.clip(q, 0, 1) * 255), 'RGBA').filter(ImageFilter.UnsharpMask(.6, 60, 0)); c = Image.new('RGBA', (64, 64)); c.paste(s, ((64 - s.width) // 2, (64 - s.height) // 2)); c.save(f'{OUT}/{i}.webp', quality=86, method=6, alpha_quality=90)
