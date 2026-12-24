# portraits_merc.ts 결과를 묶음: src/assets/band/<id>.webp(얼굴 160) · <id>_f.webp(온몸 128×192, 2D 화면용)
import sys; from PIL import Image, ImageFilter
D = sys.argv[1]; import os; O = 'src/assets/band'; os.makedirs(O, exist_ok=True)
for i in ('dorgan', 'ien', 'aris', 'kazel', 'brant', 'nir'):
    im = Image.open(f'{D}/{i}_p.png').convert('RGBA'); bg = Image.new('RGBA', im.size, (22, 20, 26, 255)); g = Image.radial_gradient('L').resize((760, 760)).crop((124, 60, 636, 572)); bg = Image.composite(bg, Image.new('RGBA', im.size, (74, 66, 72, 255)), g.point(lambda v: min(255, v * 2))); bg.alpha_composite(im); bg.convert('RGB').resize((160, 160), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1, 60, 2)).save(f'{O}/{i}.webp', quality=86, method=6)
    Image.open(f'{D}/{i}_f.png').convert('RGBA').resize((128, 192), Image.LANCZOS).save(f'{O}/{i}_f.webp', quality=86, method=6)
