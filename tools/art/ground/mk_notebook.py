import json, sys
# 바닥 타일 Colab 노트북 생성기: python3 tools/art/ground/mk_notebook.py tools/art/ground/colab_ground_tiles.ipynb
md = """# 잿빛왕관 바닥 타일 그림 만들기 (무료 Colab · SDXL)

바닥 그림을 **끝이 이어지는 타일**로 뽑습니다. 이번(v2)은 풀·흙을 사실적인 사진풍으로 6장씩(모두 12장) 뽑습니다.

**순서 (폰에서도 됨)**
1. 메뉴 **런타임 → 런타임 유형 변경 → T4 GPU** → 저장
2. 메뉴 **런타임 → 모두 실행**
3. Google Drive 허용 창이 뜨면 **허용**
4. 맨 아래 칸에 `끝` 이 나오면 Claude 에게 "끝났어" 라고 알려 주세요

결과는 내 드라이브 `ashen-crown-colab/ground` 폴더에 저장됩니다. 설정은 바꾸지 않아도 됩니다.

모델: Stable Diffusion XL base 1.0 (CreativeML Open RAIL++-M, 상업 이용 가능) + SDXL VAE fp16 fix (MIT).
"""
cfg = '''# 설정 (그대로 두면 됨)
RUN = ["grass", "dirt"]  # 이번에 뽑을 종류 (아래 KINDS 중에서)
VER = "v2"            # 결과 이름 꼬리표 (이전 결과를 덮어쓰지 않게)
COUNT = 6             # 종류마다 뽑을 장수
STEPS = 30            # 그리기 단계 (빨리 보려면 20)
SIZE = 1024           # 그림 크기
SAVE_TO_DRIVE = True  # 내 드라이브/ashen-crown-colab/ground 에 저장
KINDS = {
    "grass": "photograph of a natural meadow seen straight down from above, short thin grass blades in mixed green and yellow-green, a few dry blades and tiny specks of soil, small fine detail, natural random distribution",
    "dirt":  "photograph of natural bare earth seen straight down from above, brown packed soil with small pebbles, fine dust and scattered dry grass bits, uneven surface, small fine detail, natural random distribution",
    "sand":  "worn light sandy dirt road, fine sand grains with faint wheel ruts and small stones",
    "stone": "old grey cobblestone path, irregular rounded stones with moss and soil in the gaps",
}
'''
run = r'''# 실행 (모두 실행만 누르면 끝까지 진행)
import os, time, glob, numpy as np, torch, torch.nn.functional as F
assert torch.cuda.is_available(), "GPU 가 없습니다. 런타임 → 런타임 유형 변경 → T4 GPU 를 고른 뒤 다시 모두 실행하세요."
print("GPU:", torch.cuda.get_device_name(0))
!pip -q install diffusers accelerate
from diffusers import StableDiffusionXLPipeline, AutoencoderKL
from PIL import Image

OUT = "/content/ground/" + VER
if SAVE_TO_DRIVE:
    from google.colab import drive
    drive.mount("/content/drive")
    OUT = "/content/drive/MyDrive/ashen-crown-colab/ground/" + VER
os.makedirs(OUT, exist_ok=True)

t0 = time.time()
vae = AutoencoderKL.from_pretrained("madebyollin/sdxl-vae-fp16-fix", torch_dtype=torch.float16)
pipe = StableDiffusionXLPipeline.from_pretrained(
    "stabilityai/stable-diffusion-xl-base-1.0", vae=vae,
    torch_dtype=torch.float16, variant="fp16", use_safetensors=True).to("cuda")
pipe.set_progress_bar_config(disable=True)

# 끝이 이어지게: 모든 합성곱의 가장자리 채움을 반대편 가장자리로 감싸기
def make_circular(model):
    for m in model.modules():
        if isinstance(m, torch.nn.Conv2d) and isinstance(m.padding, tuple) and any(m.padding):
            def fwd(x, m=m, p=m.padding):
                x = F.pad(x, (p[1], p[1], p[0], p[0]), mode="circular")
                return F.conv2d(x, m.weight, m.bias, m.stride, 0, m.dilation, m.groups)
            m.forward = fwd
make_circular(pipe.unet); make_circular(pipe.vae)
print("모델 준비", round(time.time() - t0), "초")

COMMON = "seamless tileable PBR ground texture, photoscan, realistic photograph, top-down orthographic view, flat diffuse overcast lighting, no shadows, high resolution"
NEG = "cartoon, illustration, painting, drawing, stylized, anime, 3d render, cgi, clover, flowers, cracks, large shapes, repeating pattern, grid, symmetry, perspective, horizon, sky, buildings, people, animals, objects, text, watermark, logo, frame, border, vignette, strong shadows, blurry"

def seam(a):  # 1에 가까울수록 이음매 티가 안 남
    a = a.astype(np.float32)
    inner = (np.abs(np.diff(a, axis=1)).mean() + np.abs(np.diff(a, axis=0)).mean()) / 2
    edge = (np.abs(a[:, 0] - a[:, -1]).mean() + np.abs(a[0] - a[-1]).mean()) / 2
    return edge / max(inner, 1e-6)

for ki, (kind, desc) in enumerate(KINDS.items()):
    if kind not in RUN: continue
    tiles = []
    for n in range(COUNT):
        g = torch.Generator("cuda").manual_seed(1000 * ki + n + (500 if VER != "v1" else 0))
        img = pipe(prompt=f"{desc}, {COMMON}", negative_prompt=NEG, width=SIZE, height=SIZE,
                   num_inference_steps=STEPS, guidance_scale=5.0, generator=g).images[0]
        img.save(f"{OUT}/{kind}_{VER}_{n + 1}.png")
        s = seam(np.asarray(img))
        print(f"{kind}_{VER}_{n + 1}  이음매 {s:.2f}  ({round(time.time() - t0)}초)")
        tiles.append(img.resize((256, 256), Image.LANCZOS))
    # 비교 그림: 후보마다 2x2 로 이어 붙여 이음매가 보이는지 확인
    sheet = Image.new("RGB", (512 * COUNT, 512))
    for n, t in enumerate(tiles):
        for dx in (0, 256):
            for dy in (0, 256):
                sheet.paste(t, (512 * n + dx, dy))
    sheet.save(f"{OUT}/sheet_{kind}_{VER}.jpg", quality=90)

print("끝", round(time.time() - t0), "초 · 저장 위치:", OUT)
'''
def code(src): return {"cell_type": "code", "metadata": {}, "execution_count": None, "outputs": [], "source": src}
nb = {"cells": [{"cell_type": "markdown", "metadata": {}, "source": md}, code(cfg), code(run)],
      "metadata": {"accelerator": "GPU", "colab": {"gpuType": "T4", "provenance": []},
                   "kernelspec": {"display_name": "Python 3", "name": "python3"}, "language_info": {"name": "python"}},
      "nbformat": 4, "nbformat_minor": 0}
json.dump(nb, open(sys.argv[1], "w"), ensure_ascii=False, indent=1)
# syntax check (shell lines out)
import ast
for c in (cfg, run): ast.parse("\n".join(l for l in c.splitlines() if not l.lstrip().startswith(("!", "%"))))
print("ok")
