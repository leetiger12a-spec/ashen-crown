# 변환한 머리 다시 굽기: 앞면은 입력 사진, 옆·뒤는 변환 색을 사진 살색에 맞추고 머리카락은 새로. 사용: python -I bake.py <앞이름 k> <사진> <설정.json> <나갈 앞이름>
import os,sys,json,numpy as np; from PIL import Image; from scipy.spatial import cKDTree; from scipy.interpolate import RBFInterpolator; from scipy.ndimage import map_coordinates,gaussian_filter as G,distance_transform_edt as DT,binary_fill_holes as BF,binary_closing as BC
pre,photo,cfg,out=sys.argv[1:5]; c=json.load(open(cfg)); m=json.load(open(pre+'.json')); b=open(pre+'.bin','rb').read(); o=0
def rd(n,t):
    global o; a=np.frombuffer(b,t,n,o); o+=n*4; return a
rd(m['np']*3,'f4'); rd(m['np']*2,'f4'); rd(m['ni'],'u4'); W=rd(m['nw']*3,'f4').reshape(-1,3).astype(float); WI=rd(m['nh'],'u4').reshape(-1,3); L=rd(m['nl'],'u4').reshape(-1,3)
d=np.load('pts.npz'); X=d['X'][::3]; C=d['C'][::3].astype(float); tree=cKDTree(X)
def nrm(P,I):
    f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); n=np.zeros_like(P); [np.add.at(n,I[:,k],f) for k in range(3)]; return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
NW=nrm(W,WI); L=L[W[L][:,:,1].mean(1)>c['cut']] if not c.get('clamp') else L[W[L][:,:,1].max(1)>c['cut']]
if 'fbox' in c:   # 껍질과 살이 만나는 언저리는 빛 방향을 고르게(이음선이 안 보이게)
    fc=np.cross(W[L[:,1]]-W[L[:,0]],W[L[:,2]]-W[L[:,0]]); ce=W[L].mean(1); SHv=np.fromfile(pre+'.shl','f4'); n0=c['n0']=json.load(open(pre+'.json'))['n0']; oth=[np.unique(L[L[:,0]>=n0]),np.unique(L[L[:,0]<n0])]; ct=cKDTree(ce)
    for A_,B_ in (oth,oth[::-1]):
        dA=cKDTree(W[B_]).query(W[A_])[0]; w_=np.clip((.05-dA)/.03,0,1)*(W[A_][:,2]>.02)*(np.abs(W[A_][:,0])<.2); g_=w_>0; A2=A_[g_]; w2=w_[g_][:,None]; av=np.zeros((len(A2),3))
        for q_,(v,lst) in enumerate(zip(A2,ct.query_ball_point(W[A2],.035))): f_=fc[lst]; f_=f_[f_@(W[v]-np.array([0,.05,-.05]))>0]; av[q_]=f_.sum(0) if len(f_) else NW[v]
        av/=np.maximum(np.linalg.norm(av,axis=1,keepdims=True),1e-9); z_=NW[A2]*(1-w2)+av*w2; NW[A2]=z_/np.maximum(np.linalg.norm(z_,axis=1,keepdims=True),1e-9)
if c.get('clamp'): W[:,1]=np.maximum(W[:,1],c['cut']-.02)
fn=np.cross(W[L[:,1]]-W[L[:,0]],W[L[:,2]]-W[L[:,0]]); fn/=np.maximum(np.linalg.norm(fn,axis=1,keepdims=True),1e-12); vn=NW[L].mean(1); fn=fn*.5+vn*.5
# 판 여섯: 앞(크게) 왼 오른 뒤 위 아래
D=np.stack([fn[:,2]*c.get('fb',1.6),fn[:,0],-fn[:,0],-fn[:,2],fn[:,1],-fn[:,1]],1); 
if 'fbox' in c: ce=W[L].mean(1); bx=c['fbox']; D[:,0]+=2.5*((np.abs(ce[:,0])<bx[0])&(ce[:,1]<bx[1])&(ce[:,1]>bx[2])&(ce[:,2]>bx[3])&(fn[:,2]>-.2))   # 얼굴 앞쪽은 옆 그림을 안 씀(볼·수염과 자리가 겹침)
ch=D.argmax(1); S=1024
lay=[(0,0,870),(600,0,330),(600,342,330),(600,684,330),(4,882,160),(150,882,160)]; ax=[(0,1,1,1),(2,1,-1,1),(2,1,1,1),(0,1,-1,1),(0,2,1,-1),(0,2,1,1)]
lo,hi=W.min(0),W.max(0); lo[1]=c['cut']-.03
def uvof(P,k):
    x0,y0,s=lay[k]; a,q,sa,sq=ax[k]; u=(P[...,a]-lo[a])if sa>0 else(hi[a]-P[...,a]); v=(hi[q]-P[...,q])if sq>0 else(P[...,q]-lo[q]); return np.stack([x0+4+u*s,y0+4+v*s],-1)
key={};V=[];T=[]
for t,k in zip(L,ch):
    r=[]
    for v in t:
        q=(v,k); 
        if q not in key: key[q]=len(V); V.append(q)
        r.append(key[q])
    T.append(r)
T=np.array(T); vi=np.array([v[0] for v in V]); vk=np.array([v[1] for v in V]); P=W[vi]; N=NW[vi]; UV=np.zeros((len(V),2)); 
for k in range(6): UV[vk==k]=uvof(P[vk==k],k)
pos=np.zeros((S,S,3)); nor=np.zeros((S,S,3)); hit=np.zeros((S,S),bool); SH=np.fromfile(pre+'.shl','f4').astype(float) if os.path.exists(pre+'.shl') else np.zeros(len(W)); shi=np.zeros((S,S)); SV=SH[vi]   # 새로 입힌 머리카락(0~1)·수염(0~2) 껍질(hair.py)
DIR=np.array([[0,0,1],[1,0,0],[-1,0,0],[0,0,-1],[0,1,0],[0,-1,0]],float); T=T[np.argsort((P[T].mean(1)*DIR[vk[T[:,0]]]).sum(1))]   # 바깥 면을 나중에(위에) 칠함
for t in T:
    a=UV[t]; x0,y0=np.floor(a.min(0)-1).astype(int); x1,y1=np.ceil(a.max(0)+1).astype(int); xx,yy=np.meshgrid(np.arange(max(x0,0),min(x1+1,S)),np.arange(max(y0,0),min(y1+1,S))); p=np.stack([xx+.5,yy+.5],-1)-a[0]; e1,e2=a[1]-a[0],a[2]-a[0]; de=e1[0]*e2[1]-e1[1]*e2[0]
    if abs(de)<1e-9: continue
    u=(p[...,0]*e2[1]-p[...,1]*e2[0])/de; v=(e1[0]*p[...,1]-e1[1]*p[...,0])/de; e_=max(.02,min(.6,1.3/abs(de)**.5)) if 'fbox' in c else .02; g=(u>-e_)&(v>-e_)&(u+v<1+e_)
    if not g.any(): continue
    w=np.stack([1-u-v,u,v],-1)[g]; pos[yy[g],xx[g]]=w@P[t]; nor[yy[g],xx[g]]=w@N[t]; shi[yy[g],xx[g]]=w@SV[t]; hit[yy[g],xx[g]]=1
Q=pos[hit]; M=nor[hit]; M/=np.linalg.norm(M,axis=1,keepdims=True)
dd,ii=tree.query(Q,k=80,workers=4); base=C[ii[:,:10]].mean(1); base2=C[ii].mean(1)
# 사진 짝맞춤(왼쪽 짝 + 거울)
A=[];B=[]
for (x,y,u,v) in c['pairs']:
    A.append((x,y));B.append((u,v))
    if abs(x-c['mx'])>3: A.append((2*c['mx']-x,y)); au=np.interp(v,c['axy'],c['axx']); B.append((2*au-u,v))
R=RBFInterpolator(np.array(A,float),np.array(B,float),kernel='thin_plate_spline',smoothing=c.get('sm',2)); ph=np.array(Image.open(photo).convert('RGB')).astype(float); sc=ph.shape[0]/768
o2=np.c_[(Q[:,0]+.5)*768,(.5-Q[:,1])*768]; pq=R(o2)*sc; fr=np.stack([map_coordinates(ph[...,k],[pq[:,1],pq[:,0]],order=1,mode='nearest') for k in range(3)],1)
ma=DT(np.pad(BF(BC(np.pad(ph.max(2)>25,9),iterations=9)),0)[9:-9,9:-9]);   # 검은 머리·수염 속 어두운 점은 배경이 아님
ins=map_coordinates(ma,[pq[:,1],pq[:,0]],order=1); st=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
lum=base.mean(1); x,y,z=Q.T; ax_=np.abs(x)
if 'earlum' in c: ek=(ax_>c['earx'])&(y>c['ear'][1]-.04)&(y<c['ear'][2]+.04)&(np.abs(z)<.2); lum=np.where(ek,np.maximum(base2.mean(1),c['earlum']),lum); base=np.where(ek[:,None],base2,base)
H=c['hair']; fb_=np.zeros(len(Q)) if 'fbox' not in c else st(c['fbox'][0]+.02,c['fbox'][0],ax_)*(y<c['fbox'][1])*(y>c['fbox'][2])*st(c['fbox'][3],c['fbox'][3]+.04,z); wf=np.maximum(st(*c['fz'],M[:,2]),fb_)*st(6,26,ins)*st(c['fside'],c['fside']-.05,ax_)*st(c['fzmin'],c['fzmin']+.08,z)*st(c['ftop']+.05,c['ftop']-.03,y)
# 살: 사진 살색에 맞춤
ski=(wf>.9)&(lum>140); sp=np.median(fr[ski],0); sb=np.median(base[ski],0); print('살',sp,sb,'머리',len(V),len(T)); rel=np.clip(lum/np.median(lum[ski]),0,1.25); dk=1-rel
stub=np.array(H['stub']); t=np.clip(dk*1.25,0,1)[:,None]; skin=sp*(1-t)+stub*t; red=np.clip(((base[:,0]-base[:,1])-(sb[0]-sb[1]))/60,0,1)[:,None]*.5; skin=skin*(1-red*np.array([.05,.3,.3]))
rg=np.random.default_rng(3); no=rg.random((64,64,64))
def nz(p): return map_coordinates(no,(p%64).T,order=1,mode='grid-wrap')
s1=nz(np.c_[x*210,y*46,z*210]); s2=nz(np.c_[x*430,y*150,z*430]); s3=nz(Q*16)
hm=eval(H['mask'],{'st':st,'x':ax_,'y':y,'z':z,'np':np,'M':M}); hm=np.maximum(hm,st(120,75,lum)*st(H['lowY'],H['lowY']+.05,y)*H.get('dark',1)); shl=shi[hit]; hm=np.maximum(hm*(1-.0*shl),np.clip(shl*2.2-.35,0,1)); hm=np.clip(hm+(s2-.5)*.7*(hm>.02)*(hm<.98),0,1)[:,None]
hc=np.array(H['c'],float)
if 'mix' in H: mx=np.clip(eval(H['mix'],{'st':st,'x':ax_,'y':y,'z':z,'np':np,'shl':shl})*(.55+.9*s2),0,1)[:,None]; hc=hc*(1-mx)+np.array(H['c2'],float)*mx
hair=hc*(.62+.5*s1+.34*s2+.2*s3)[:,None]; side=skin*(1-hm)+hair*hm
col=side*(1-wf[:,None])+fr*wf[:,None]
if 'lift' in H: lw=(np.clip(shl*1.5,0,1)*st(150,90,col.mean(1)))[:,None]; col=col*(1-lw)+(col*H['lift'][0]+H['lift'][1])*lw   # 검은 털이 게임 빛에서 뭉개지지 않게
for ex,ey,r,ic in c.get('eyes',[]):   # 눈동자: 테두리·홍채·동공·반짝임(변환이 뭉개므로 그려 넣음)
    X2,Y2=o2.T; r2=np.hypot(X2-ex,Y2-ey); lid=st(ey-c['lid'][0]-1,ey-c['lid'][0]+1.5,Y2)*st(ey+c['lid'][1]+1,ey+c['lid'][1]-1.5,Y2)*(M[:,2]>.2); wh=lid*st(c['lid'][2]+3,c['lid'][2]-3,np.abs(X2-ex)); wc=np.array([196,186,178.])*(.72+.28*st(ey-8,ey+4,Y2))[:,None]; col=col*(1-wh[:,None]*.6)+wc*wh[:,None]*.6
    k=lid*st(r+1,r-1,r2); irc=np.array(ic,float)*(.75+.5*st(r*.9,r*.45,r2))[:,None]*(1-.6*st(r*.72,r,r2))[:,None]; irc=irc*(1-st(r*.5,r*.36,r2))[:,None]+8*st(r*.5,r*.36,r2)[:,None]; g=st(2.4,1.2,np.hypot(X2-ex+3,Y2-ey+3))[:,None]; irc=irc*(1-g)+235*g; irc*=(.6+.4*st(ey-c['lid'][0],ey-c['lid'][0]+5,Y2))[:,None]; col=col*(1-k[:,None])+irc*k[:,None]
im=np.zeros((S,S,3)); im[hit]=np.clip(col,0,255); q=DT(~hit,return_distances=False,return_indices=True); im=im[q[0],q[1]]; Image.fromarray(im.astype(np.uint8)).save(out+'.png')
# 원근으로 작아진 이목구비를 되돌림: 앞쪽일수록 조금 크게
cy=c.get('cy',.05); s=1+c['persp']*st(-.1,.4,P[:,2]); P2=P.copy(); P2[:,0]*=s; P2[:,1]=cy+(P[:,1]-cy)*(1+(s-1)*c.get('py',.6)); e=c['ear']; k=st(e[0],e[0]+.05,np.abs(P[:,0]))*st(e[1]-.03,e[1],P[:,1])*st(e[2]+.03,e[2],P[:,1]); P2[:,0]=np.sign(P2[:,0])*(np.abs(P2[:,0])-k*(np.abs(P[:,0])-e[0])*e[3])
json.dump({'nv':len(V),'nt':len(T)},open(out+'.json','w')); open(out+'.bin','wb').write(P2.astype('f4').tobytes()+N.astype('f4').tobytes()+(UV/S).astype('f4').tobytes()+T.astype('u4').tobytes())
