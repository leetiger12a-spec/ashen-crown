# 점 뿌리기 소프트 렌더(미리보기용): 삼각형마다 화면 넓이만큼 점을 찍고 그림 알파로 거르고 z 버퍼
import numpy as np
from PIL import Image
def render(parts, W=360, H=480, elev=40, yaw=30, light=(0.4,0.8,0.45), bg=(60,70,55), rgba=False, frame=None):
    # parts: [(P(n,3), N(n,3), UV(n,2), I(m,3), tex RGBA array or None, alphaTest)]
    e,y=np.radians(elev),np.radians(yaw)
    Ry=np.array([[np.cos(y),0,np.sin(y)],[0,1,0],[-np.sin(y),0,np.cos(y)]]); Rx=np.array([[1,0,0],[0,np.cos(e),-np.sin(e)],[0,np.sin(e),np.cos(e)]])
    R=Rx@Ry; allP=np.concatenate([p[0] for p in parts]); Q=allP@R.T
    lo,hi=(Q.min(0),Q.max(0)) if frame is None else frame; s=min((W-20)/(hi[0]-lo[0]),(H-20)/(hi[1]-lo[1]))
    img=np.zeros((H,W,3)); img[:]=np.array(bg)/255; al=np.zeros(H*W); zb=np.full(H*W,1e9); L=np.array(light)/np.linalg.norm(light)
    for P,N,UV,I,tex,at in parts:
        q=P@R.T; sx=(q[:,0]-lo[0])*s+10; sy=H-((q[:,1]-lo[1])*s+10); z=-q[:,2]
        a,b,c=I[:,0],I[:,1],I[:,2]
        area=np.abs((sx[b]-sx[a])*(sy[c]-sy[a])-(sx[c]-sx[a])*(sy[b]-sy[a]))/2
        k=np.clip(np.ceil(area*2.5),1,4000).astype(int); t=np.repeat(np.arange(len(I)),k)
        r1,r2=np.random.rand(len(t)),np.random.rand(len(t)); f=r1+r2>1; r1[f],r2[f]=1-r1[f],1-r2[f]; r0=1-r1-r2
        def lerp(A): return A[a[t]]*r0[:,None]+A[b[t]]*r1[:,None]+A[c[t]]*r2[:,None]
        X=(sx[a[t]]*r0+sx[b[t]]*r1+sx[c[t]]*r2).astype(int); Y=(sy[a[t]]*r0+sy[b[t]]*r1+sy[c[t]]*r2).astype(int); Z=z[a[t]]*r0+z[b[t]]*r1+z[c[t]]*r2
        uv=lerp(UV); nn=lerp(N); nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9
        if tex is not None:
            th,tw=tex.shape[:2]; u=(uv[:,0]%1*tw).astype(int).clip(0,tw-1); v=(uv[:,1]%1*th).astype(int).clip(0,th-1); col=tex[v,u]/255.
        else: col=np.ones((len(t),4))*.5
        ok=(X>=0)&(X<W)&(Y>=0)&(Y<H)&(col[:,3]>=at)
        X,Y,Z,col,nn=X[ok],Y[ok],Z[ok],col[ok],nn[ok]; sh=.35+.65*np.abs(nn@L)
        idx=Y*W+X; o=np.lexsort((Z,idx)); idx,Z,col,sh=idx[o],Z[o],col[o],sh[o]; first=np.r_[True,idx[1:]!=idx[:-1]]
        idx,Z,col,sh=idx[first],Z[first],col[first],sh[first]; w=Z<zb[idx]; zb[idx[w]]=Z[w]
        flat=img.reshape(-1,3); flat[idx[w]]=col[w,:3]*sh[w,None]; al[idx[w]]=1
    if rgba: return Image.fromarray(np.concatenate([(img.clip(0,1)*255).astype(np.uint8),(al.reshape(H,W,1)*255).astype(np.uint8)],2),'RGBA')
    return Image.fromarray((img.clip(0,1)*255).astype(np.uint8))
