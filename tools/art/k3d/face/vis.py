# 바깥에서 안 보이는 안쪽 면을 버림(보이는 방향이 하나라도 있으면 남김)
import sys,json,numpy as np; pre=sys.argv[1]; m=json.load(open(pre+'.json')); b=open(pre+'.bin','rb').read(); o=(m['np']*5+m['ni'])*4
W=np.frombuffer(b,'f4',m['nw']*3,o).reshape(-1,3); I=np.frombuffer(b,'u4',m['nh'],o+m['nw']*12).reshape(-1,3); A=W[I]; c=A.mean(1); n=np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
P=np.concatenate([c,W]+[A@np.array(w) if 0 else np.einsum('j,ijk->ik',np.array(w),A) for w in ([.6,.2,.2],[.2,.6,.2],[.2,.2,.6])]); see=np.zeros(len(I),int); K=160
for i in range(K):
    y=1-2*(i+.5)/K; a=i*2.39996; r=(1-y*y)**.5; d=np.array([np.cos(a)*r,y,np.sin(a)*r]); u=np.cross(d,[0,1,0] if abs(y)<.9 else [1,0,0]); u/=np.linalg.norm(u); v=np.cross(d,u); N=260
    f=lambda q:(((q@u)+.8)/1.6*N).astype(int)*N+(((q@v)+.8)/1.6*N).astype(int); z=np.full(N*N,-9.); np.maximum.at(z,f(P),P@d); see+=((c@d)>z[f(c)]-.012)&((n@d)>.1)
k=see>0; J=I[k]; print(len(I),'→',len(J)); np.concatenate([J.ravel()]).astype('u4').tofile(pre+'.vis')
