# portraits_form.ts·portraits_mob.ts 결과를 묶음: src/assets/look/<이름>.webp (112). 뒤에 그 몸의 빛깔로 은은한 배경을 깖
import sys, os, glob, colorsys; from PIL import Image, ImageFilter
D, O = sys.argv[1], 'src/assets/look'; os.makedirs(O, exist_ok=True); N = 512
for f in sorted(glob.glob(f'{D}/form_*.png') + glob.glob(f'{D}/doll_*.png') + glob.glob(f'{D}/pet_*.png') + glob.glob(f'{D}/mob_*.png')):
    im = Image.open(f).convert('RGBA'); s = im.resize((32, 32)); h = [0] * 12
    for r, g, b, a in s.getdata():
        if a > 128: H, S, V = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255); h[int(H * 12) % 12] += S * V
    H = (h.index(max(h)) + .5) / 12; c = lambda sat, v: tuple(int(x * 255) for x in colorsys.hsv_to_rgb(H, sat, v)) + (255,)
    g = Image.radial_gradient('L').resize((820, 820)).crop((154, 110, 666, 622)); bg = Image.composite(Image.new('RGBA', im.size, c(.45, .1)), Image.new('RGBA', im.size, c(.5, .36)), g.point(lambda v: min(255, int(v * 1.7))))
    bg.alpha_composite(im); bg.convert('RGB').resize((112, 112), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1, 60, 2)).save(f'{O}/{os.path.basename(f)[:-4]}.webp', quality=84, method=6)
