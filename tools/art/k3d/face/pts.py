# 변환한 머리 겉에 점을 뿌려 색을 담음 → pts.npz(bake.py 가 읽음). 사용: python -I pts.py <앞이름> <변환 색 그림.png>
import sys,json,numpy as np; from PIL import Image
pre,tex=sys.argv[1:3]; m=json.load(open(pre+'.json')); b=open(pre+'.bin','rb').read(); o=0
def rd(n,t):
    global o; a=np.frombuffer(b,t,n,o); o+=n*4; return a
P=rd(m['np']*3,'f4').reshape(-1,3); U=rd(m['np']*2,'f4').reshape(-1,2); I=rd(m['ni'],'u4').reshape(-1,3)
T=np.array(Image.open(tex).convert('RGB')); r=np.random.default_rng(1); A=P[I]; ar=np.linalg.norm(np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]),axis=1); f=r.choice(len(I),3000000,p=ar/ar.sum()); w=r.random((len(f),2)); s=w.sum(1)>1; w[s]=1-w[s]; w=np.c_[1-w.sum(1),w]
X=np.einsum('ij,ijk->ik',w,P[I[f]]); uv=np.einsum('ij,ijk->ik',w,U[I[f]]); C=T[np.clip((uv[:,1]*T.shape[0]).astype(int),0,T.shape[0]-1),np.clip((uv[:,0]*T.shape[0]).astype(int),0,T.shape[0]-1)]
np.savez('pts.npz',X=X.astype('f4'),C=C)
