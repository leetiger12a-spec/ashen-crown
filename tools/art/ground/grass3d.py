# 3D 풀밭 바닥 그림(3D v130): 잎을 한 장씩 겹쳐 그린 이어지는 그림. 평균 색은 예전 grass.webp 와 같게 맞춤.
# 저장소 뿌리에서: python3 tools/art/ground/grass3d.py src/assets/ground/grass3d.webp 72
import numpy as np, math, random
from PIL import Image, ImageDraw, ImageFilter
random.seed(7); np.random.seed(7); N=1024; SS=2; M=N*SS
old=Image.open('src/assets/ground/grass.webp').convert('RGB'); tgt=(np.asarray(old,float)/255)**2.2
def tn(f,seed):   # 이어지는 잡음
    r=np.random.RandomState(seed); g=r.rand(f,f); g=np.pad(g,((0,1),(0,1)),mode='wrap'); u=np.arange(M)/M*f; i=u.astype(int); t=u-i; t=t*t*(3-2*t)
    a=g[i][:,i]*(1-t)[None]+g[i][:,i+1]*t[None]; b=g[i+1][:,i]*(1-t)[None]+g[i+1][:,i+1]*t[None]; return a*(1-t)[:,None]+b*t[:,None]
dirn=tn(5,1)*.6+tn(11,2)*.4; tone=tn(4,3)*.6+tn(9,4)*.4
base=np.stack([24+16*tn(60,5),30+18*tn(60,6),12+8*tn(60,7)],-1).astype('uint8'); im=Image.fromarray(base)
L=5; per=[9000,11000,11000,9000,5200]
for l in range(L):
    d=ImageDraw.Draw(im); k=l/(L-1)
    for _ in range(per[l]):
        x,y=random.random()*M,random.random()*M; a=dirn[int(y)%M,int(x)%M]*math.tau*2.2+random.gauss(0,.75); ln=random.uniform(34,74)*SS*(.62+.3*k); w=random.uniform(1.5,3.0)*SS; bend=random.gauss(0,.55); T=tone[int(y)%M,int(x)%M]
        hue=random.random(); dry=random.random()<.05+.10*max(0,T-.55)*4; br=(.34+.62*k)*(.80+.4*random.random())*(.8+.42*T)
        c=(168,150,84) if dry else (92+52*hue,132+22*hue,44+16*(1-hue)); n=6; P=[];X,Y=x,y
        for i in range(n+1): P.append((X,Y,w*(1-(i/n)**1.6)+.5)); X+=math.cos(a)*ln/n; Y+=math.sin(a)*ln/n; a+=bend/n
        xs=[p[0] for p in P]; ys=[p[1] for p in P]
        for ox in ([0]+([-M] if max(xs)>M-8 else [])+([M] if min(xs)<8 else [])):
            for oy in ([0]+([-M] if max(ys)>M-8 else [])+([M] if min(ys)<8 else [])):
                for i in range(n):
                    (x0,y0,w0),(x1,y1,w1)=P[i],P[i+1]; dx,dy=x1-x0,y1-y0; q=math.hypot(dx,dy) or 1; nx,ny=-dy/q,dx/q; b=br*(.55+.6*(i+.5)/n)
                    lit=1+.22*(nx*-.6+ny*-.8)
                    for s,m in ((1,1.10*lit),(-1,.86*lit)):   # 잎 가운데 접힌 선 양쪽 밝기
                        d.polygon([(x0+ox,y0+oy),(x1+ox,y1+oy),(x1+ox+s*nx*w1/2,y1+oy+s*ny*w1/2),(x0+ox+s*nx*w0/2,y0+oy+s*ny*w0/2)],fill=tuple(int(min(255,v*b*m)) for v in c))
    if l<L-1: im=Image.blend(im,im.filter(ImageFilter.GaussianBlur(2.2*SS*(1-k))),.45*(1-k))
im=im.resize((N,N),Image.LANCZOS); a=(np.asarray(im,float)/255)**2.2
lo=np.asarray(Image.fromarray((np.tile(a,(3,3,1))[N//2:N*5//2,N//2:N*5//2].mean(-1)*255*3).clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(70)),float)[N//2:N*3//2,N//2:N*3//2]; a*=((lo.mean()/lo)**.7)[...,None]   # 큰 얼룩을 눌러 반복 티를 줄임
a*= (tgt.mean((0,1))/a.mean((0,1)))[None,None]; a=np.clip(a,0,1)**(1/2.2)*255
o=Image.fromarray(a.astype('uint8')); import sys; o.save(sys.argv[1],quality=int(sys.argv[2]),method=6)
import os; print(os.path.getsize(sys.argv[1]),((np.asarray(o)/255.)**2.2).mean((0,1)),tgt.mean((0,1)))
