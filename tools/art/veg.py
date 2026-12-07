# 들판 나무·풀 색을 원작 들판 화면 화풍에 맞춤: python3 tools/art/veg.py <원본 oak*/deco_grass* 폴더>
import sys,numpy as np
from PIL import Image
B=sys.argv[1].rstrip('/')+'/'; O='src/assets/props/'  # B: 원본 렌더 폴더
rng=np.random.default_rng(7)
def load(n): return np.asarray(Image.open(B+n).convert('RGBA')).astype(float)
for i in range(6):
  n=f'oak{i}.webp'; a=load(n); r,g,b,al=[a[...,k] for k in range(4)]
  mx=a[...,:3].max(-1); mn=a[...,:3].min(-1); sat=(mx-mn)/(mx+1)
  lum=(r+g+b)/3/255
  leaf=(g>r*1.05)&(sat>.18)&(al>0)
  out=a.copy()
  # 잎: 연한 황록 + 밝은 꽃잎 점
  base=np.stack([45+150*lum,60+150*lum,22+60*lum],-1)
  spk=rng.random(lum.shape)<.14
  base[spk]=[225,230,150]
  out[...,:3]=np.where(leaf[...,None],np.clip(base,0,255),out[...,:3])
  # 줄기(무채색): 짙은 갈색
  tr=(~leaf)&(sat<.18)&(al>0)
  brown=np.stack([70+125*lum,56+100*lum,42+75*lum],-1)
  # 나무껍질: 세로 결(열마다 다른 밝기, 세로로 길게 늘인 잡음)
  H,Wd=lum.shape; col=rng.random(Wd); col=np.convolve(col,np.ones(3)/3,'same'); vn=rng.random((H//6+1,Wd)).repeat(6,0)[:H]
  f=.55+.9*col[None,:]*(.5+.5*vn); f=np.where(col[None,:]<.3,f*.55,f); brown*=f[...,None]
  out[...,:3]=np.where(tr[...,None],np.clip(brown,0,255),out[...,:3])
  # 잎 듬성듬성: 일부 잎 픽셀을 투명하게
  hole=leaf&(rng.random(lum.shape)<.18)
  out[...,3]=np.where(hole,0,out[...,3])
  Image.fromarray(out.astype('uint8')).save(O+n,quality=88)
for i in range(4):
  n=f'deco_grass{i}.webp'; im=Image.open(B+n).convert('RGBA')
  w,h=im.size; im=im.resize((int(w*1.15),int(h*1.45)),Image.LANCZOS)
  a=np.asarray(im).astype(float); lum=a[...,:3].mean(-1)/255
  a[...,0]=70+130*lum; a[...,1]=95+140*lum; a[...,2]=45+70*lum
  Image.fromarray(np.clip(a,0,255).astype('uint8')).save(O+n,quality=88)
