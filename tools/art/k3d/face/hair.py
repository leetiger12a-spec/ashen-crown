# 머리카락·수염이 조각난 머리(군주)에 덩어리를 새로 입힘: 살갗의 거리표(가운데서 방향마다 잰 반지름)를 고르게 편 뒤 자리마다 두께를 더한 껍질(hs 털이 난 정도, mask 껍질이 덮는 곳, h 두께; 털 없는 곳은 구멍 난 살을 얇게 덮음). 사용: python -I hair.py <앞이름> <설정.json>  (simp 두 번 뒤, bake 앞. pts.npz 필요)
import sys,json,numpy as np; from scipy.ndimage import gaussian_filter as G,distance_transform_edt as DT,map_coordinates as MC,median_filter as MF
pre,cfg=sys.argv[1:3]; m=json.load(open(pre+'.json')); b=open(pre+'.bin','rb').read(); c=json.load(open(cfg)); q0=(m['np']*5+m['ni'])*4
W=np.frombuffer(b,'f4',m['nw']*3,q0).reshape(-1,3).astype(float); WI=np.frombuffer(b,'u4',m['nh'],q0+m['nw']*12).reshape(-1,3); L=np.frombuffer(b,'u4',m['nl'],q0+m['nw']*12+m['nh']*4).reshape(-1,3)
d=np.load('pts.npz'); X=d['X'].astype(float); C=d['C'].astype(int); st=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); skin=(C.max(1)-C.min(1)>=22)&~((C[:,0]<120)&(C[:,1]<50)); e=c['ear']; ear=(np.abs(X[:,0])>c.get('earx',.232))&(X[:,1]>e[1]-.02)&(X[:,1]<e[2]+.02)&(np.abs(X[:,2])<.2); X=X[skin&~ear]
for x0,x1,y0,y1,z0,z1 in c.get('hole',[]): X=X[~((X[:,0]>x0)&(X[:,0]<x1)&(X[:,1]>y0)&(X[:,1]<y1)&(X[:,2]>z0)&(X[:,2]<z1))]   # 구멍 속으로 들여다보이는 안쪽
Wa=[W];Fa=[];sh=[np.zeros(len(W))]; n0=len(W); drop=np.zeros(len(L),bool); A,B=360,180; rg=np.random.default_rng(5)
for s in c['shells']:
    o=np.array(s['at']); v=X-o; r=np.linalg.norm(v,axis=1); i=((np.arctan2(v[:,0],v[:,2])/np.pi+1)/2*A).astype(int)%A; j=(np.arccos(np.clip(v[:,1]/r,-1,1))/np.pi*B).astype(int).clip(0,B-1)
    R=np.zeros((B,A)); np.maximum.at(R,(j,i),r); R3=np.concatenate([R]*3,1); H3=R3>0; q=DT(~H3,return_distances=False,return_indices=True); N3=R3[q[0],q[1]]
    for sg in (24,12,6,3): w3=G(H3*1.,sg); N3=np.where(H3,R3,np.where(w3>.12,G(R3*H3,sg)/np.maximum(w3,1e-6),N3))   # 빈 곳은 둘레 값으로 고르게
    R3=N3; R3=G(MF(R3,9),s.get('sm',3)); R=R3[:,A:2*A]
    na,nb=s['n']; th=np.arange(na)/na*2*np.pi-np.pi; ph=np.linspace(0,np.pi,nb+1); T,Q=np.meshgrid(th,ph); D=np.stack([np.sin(T)*np.sin(Q),np.cos(Q),np.cos(T)*np.sin(Q)],-1)
    smp=lambda M:MC(np.concatenate([M]*3,1),[Q/np.pi*B-.5,(T/np.pi+1)/2*A-.5+A],order=1,mode='nearest'); r0=smp(R); P=o+D*r0[...,None]; x,y,z=P[...,0],P[...,1],P[...,2]
    env={'st':st,'x':x,'ax':np.abs(x),'y':y,'z':z,'np':np,'th':T,'ph':Q}; hs=np.clip(eval(s['hs'],env),0,1); env['hs']=hs; k=np.clip(eval(s['mask'],env),0,1); h=np.broadcast_to(eval(s['h'],env),k.shape)*1.
    P=o+D*(r0+k*h-.012*(1-k))[...,None]; P=P+k[...,None]*np.stack(np.broadcast_arrays(*eval(s.get('push','(0,0,0)'),env)),-1)
    id=len(np.concatenate(Wa))+np.arange(P[...,0].size).reshape(k.shape); I=[]
    for a in range(nb):
        for g in range(na):
            g2=(g+1)%na
            if max(k[a,g],k[a+1,g],k[a,g2],k[a+1,g2])<.04: continue
            if a>0: I.append((id[a,g],id[a+1,g],id[a,g2]))
            if a<nb-1: I.append((id[a,g2],id[a+1,g],id[a+1,g2]))
    Wa.append(P.reshape(-1,3)); Fa.append(np.array(I)); sh.append(hs.ravel()*s.get('id',1))
    v=W-o; rr=np.linalg.norm(v,axis=1); jj=np.arccos(np.clip(v[:,1]/rr,-1,1))/np.pi*nb; ii=(np.arctan2(v[:,0],v[:,2])/np.pi+1)/2*na; f=lambda M:MC(np.concatenate([M]*3,1),[jj,ii+na],order=1,mode='nearest')
    ins=(f(k)>.97)&(rr<f(np.linalg.norm(P-o,axis=2))-.004)&~((np.abs(W[:,0])>c.get('earx',.232))&(W[:,1]<e[2]+.02)&(W[:,1]>e[1]-.02)&(np.abs(W[:,2])<.2)); out=(f(hs*1.)>.6)&(W[:,1]>.12)&(rr>=f(np.linalg.norm(P-o,axis=2))-.004)&s.get('trim',False); drop|=ins[L].all(1)|out[L].all(1)|((f(hs*1.)>.9)&(W[:,1]>.2)&s.get('trim',False))[L].any(1)
W2=np.concatenate(Wa); Fn=np.concatenate(Fa).astype('u4'); L2=np.concatenate([L[~drop],Fn]); I2=np.concatenate([WI,Fn]); print('살',(~drop).sum(),'껍질',len(Fn))
open(pre+'.bin','wb').write(b[:q0]+W2.astype('f4').tobytes()+I2.astype('u4').tobytes()+L2.astype('u4').tobytes()); json.dump({**m,'n0':n0,'nw':len(W2),'nh':I2.size,'nl':L2.size},open(pre+'.json','w')); np.concatenate(sh).astype('f4').tofile(pre+'.shl')
