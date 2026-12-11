# 바닥 타일 그림(1024 PNG, 이어지는 타일) → src/assets/ground/<kind>.webp (512)
# 지금 그림의 평균 밝기(풀은 색 채널별, 모래·흙은 회색)에 맞춰 셰이더 계수를 그대로 쓸 수 있게 함.
# 사용: python3 tools/art/ground/apply_tiles.py grass=<png> sand=<png> dirt=<png>
# 되돌리기: tools/art/ground/prev/*.webp 를 src/assets/ground/ 로 복사
import sys, numpy as np
from PIL import Image
GRAY = {"sand", "dirt"}
def tile_resize(im, n=512):  # 3x3 로 이어 붙여 줄인 뒤 가운데를 잘라 가장자리 이음매 유지
    w, h = im.size; big = Image.new("RGB", (w * 3, h * 3))
    for x in range(3):
        for y in range(3): big.paste(im, (x * w, y * h))
    return big.resize((n * 3, n * 3), Image.LANCZOS).crop((n, n, 2 * n, 2 * n))
for arg in sys.argv[1:]:
    kind, src = arg.split("=", 1); dst = f"src/assets/ground/{kind}.webp"
    ref = np.asarray(Image.open(f"tools/art/ground/prev/{kind}.webp").convert("RGB")).astype(np.float32) / 255
    im = tile_resize(Image.open(src).convert("RGB"))
    if kind in GRAY: im = im.convert("L").convert("RGB")
    a = np.asarray(im).astype(np.float32) / 255
    a = a * (ref.mean(axis=(0, 1)) / a.mean(axis=(0, 1)))
    if kind in GRAY:  # 사진 무늬가 지금 그림보다 옅어서 대비를 지금의 75% 까지 올림
        m = a.mean(); a = m + (a - m) * max(1.0, 0.75 * ref.std() / a.std())
    a = np.clip(a, 0, 1)
    Image.fromarray((a * 255).round().astype(np.uint8)).save(dst, quality=88, method=6)
    print(kind, "mean", a.mean(axis=(0, 1)).round(3), "ref", ref.mean(axis=(0, 1)).round(3), "std", a.std().round(3), "ref std", ref.std().round(3))
