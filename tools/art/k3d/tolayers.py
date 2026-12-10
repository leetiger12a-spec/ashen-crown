# 3D 렌더(body_*, w_*) → 주인공 시트 입력 겹: body(판금 뺀 나머지) / armor(밝고 채도 낮은 판금 → 회색, 갑옷 색 곱하기용) / w0~w3(검 → 회색)
# 사용: python3 tolayers.py <렌더폴더> <출력폴더>   (walk 8칸 → 4칸, 0·2·4·6)
import sys, os, glob, json, numpy as np; from PIL import Image
G, D = sys.argv[1:3]; os.makedirs(D, exist_ok=True)
AK, WK = float(os.environ.get('AK', 1.12)), float(os.environ.get('WK', 1.35))   # 회색 밝기 배율(판금 색 #dfe3ea·장검 색 #cfdbe6 곱해도 원래 밝기 근처)
json.dump({'size': 128, 'layers': ['armor', 'body', 'w0']}, open(f'{D}/meta.json', 'w'))
def gray(a, k):
    o = a.copy(); l = (a[..., :3] @ [.299, .587, .114]) * k; o[..., 0] = o[..., 1] = o[..., 2] = np.clip(l, 0, 255); return o
for f in glob.glob(f'{G}/body_*.png'):
    n = os.path.basename(f)[5:-4]; an, d, fr = n.split('_'); fi = int(fr[1:])
    if an == 'walk' and not os.environ.get('RAW'):   # RAW=1: 프레임 번호 그대로(걷기 8·공격 8, pack3d.sh 가 나눔)
        if fi % 2: continue
        fi //= 2
    key = f'{an}_{d}_f{fi}'
    b = np.array(Image.open(f).convert('RGBA')).astype(float); w = np.array(Image.open(f'{G}/w_{n}.png').convert('RGBA')).astype(float)
    mx, mn = b[..., :3].max(-1), b[..., :3].min(-1); sat = (mx - mn) / np.maximum(mx, 1)
    m = (mx > 120) & (sat < .2) & (b[..., 3] > 0)   # 판금(밝고 무채색)
    ar = gray(b, AK); ar[..., 3] *= m; bo = b.copy(); bo[..., 3] *= ~m
    for nm, a in (('body', bo), ('armor', ar)): Image.fromarray(a.astype(np.uint8), 'RGBA').save(f'{D}/{nm}_{key}.png')
    wg = Image.fromarray(gray(w, WK).astype(np.uint8), 'RGBA')
    wg.save(f'{D}/w0_{key}.png')
print('ok', len(glob.glob(f'{D}/body_*.png')))
