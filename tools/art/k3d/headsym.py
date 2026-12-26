# 한쪽이 그늘진 얼굴 그림을 밝은 쪽으로 대칭시켜 조명을 고르게 함(knight_head_in.png 를 읽어 sym.png 로). 축과 줄 높이는 그림마다 맞출 것
import numpy as np
from PIL import Image
a=np.array(Image.open('knight_head_in.png')).astype(float); xs=np.arange(1024); ys=np.arange(1024)
# 세로 축: 눈썹 사이 519, 코끝 526, 입 513, 턱 508
ax=np.interp(ys,[0,400,470,540,610,660,740,930,1023],[514,518,526,531,531,520,514,510,510])
o=a.copy()
for y in ys:
    m=2*ax[y]-xs; src=np.stack([np.interp(m,xs,a[y,:,c],left=0,right=0) for c in range(3)],1); t=np.clip((xs-(ax[y]-9))/18,0,1); t=(t*t*(3-2*t))[:,None]; o[y]=a[y]*(1-t)+src*t
from scipy.ndimage import gaussian_filter as g
low=np.stack([g(o[...,c],(3,5)) for c in range(3)],2); hf=o-low
for y in ys:   # 가운데 어두운 줄: 양옆 밝기로 이음(잔결은 남김)
    st=np.interp(y,[440,470,600,630,645,700,712,775,800,905,930,945,1010],[0,.55,.55,.0,.6,.6,0,0,.6,.6,.0,1,1]); w=34
    if st<=0: continue
    x0,x1=int(ax[y]-w),int(ax[y]+w); t=np.linspace(0,1,x1-x0)[:,None]; line=low[y,x0]*(1-t)+low[y,x1]*t; seg=low[y,x0:x1]; dark=np.clip((line-seg).mean(1,keepdims=True)/14,0,1); o[y,x0:x1]=hf[y,x0:x1]+seg+(line-seg)*st*dark
im=Image.fromarray(np.clip(o,0,255).astype(np.uint8)); b=np.array(im).max(2); r=np.where((b>10).any(0))[0]; print(r.min(),r.max()); im.save('sym.png')
