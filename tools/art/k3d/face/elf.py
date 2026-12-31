# 엘프 얼굴(250): 변환한 머리(얼굴·귀·넘긴 머리)를 통째로 몸(archer_lo.glb)에 넣고, 옛 얼굴·머리카락은 뗌. 뒤로 묶은 꽁지머리는 코드로 빚음.
# 질감은 변환 모델의 것을 여러 방향에서 찍어 굽고(사진 짝 맞추기 없음), 머리카락 자리는 금발 결로 칠함. 파이썬만(numpy·scipy·pillow·fast_simplification).
# 사용: python -I elf.py <변환 머리.glb> <몸.glb> <나갈.glb>   (몸은 커밋 b4748ff 의 public/lab/3d/archer_lo.glb)
import sys,json,struct,io,numpy as np; from PIL import Image; from scipy.spatial import cKDTree; from scipy.ndimage import gaussian_filter as G,distance_transform_edt as DT; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as CC; import fast_simplification as FS
headF,bodyF,outF=sys.argv[1:4]; rg=np.random.default_rng(7); st=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
TY={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}; WD=dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4,MAT4=16)
class Glb:
    def __init__(s,f):
        b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; s.j=json.loads(b[20:20+n]); s.b=b[28+n:]
    def bv(s,i): v=s.j['bufferViews'][i]; o=v.get('byteOffset',0); return s.b[o:o+v['byteLength']]
    def acc(s,i):
        a=s.j['accessors'][i]; v=s.j['bufferViews'][a['bufferView']]; t=TY[a['componentType']]; z=np.dtype(t).itemsize*WD[a['type']]; q=v.get('byteStride') or z; o=v.get('byteOffset',0)+a.get('byteOffset',0)
        r=np.lib.stride_tricks.as_strided(np.frombuffer(s.b,np.uint8,(a['count']-1)*q+z,o),(a['count'],z),(q,1)).copy().view(t).reshape(-1,WD[a['type']]); return np.maximum(r.astype(np.float32)/np.iinfo(t).max,-1) if a.get('normalized') else r
    def tex(s,m=0,k='baseColorTexture'): t=s.j['textures'][s.j['materials'][m]['pbrMetallicRoughness'][k]['index']]; i=t.get('source',t.get('extensions',{}).get('EXT_texture_webp',{}).get('source')); return i,Image.open(io.BytesIO(s.bv(s.j['images'][i]['bufferView']))).convert('RGB')
def nrm(P,I): f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); n=np.zeros_like(P); [np.add.at(n,I[:,k],f) for k in range(3)]; return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def adj(I,n): r=np.r_[I[:,0],I[:,1],I[:,2],I[:,1],I[:,2],I[:,0]]; c=np.r_[I[:,1],I[:,2],I[:,0],I[:,0],I[:,1],I[:,2]]; A=coo_matrix((np.ones(len(r)),(r,c)),shape=(n,n)).tocsr(); A.data[:]=1; return A,np.maximum(np.asarray(A.sum(1)).ravel(),1)
S_,TY_,TZ_=.335,1.692,.02   # 변환 머리(±0.5) → 몸: 정수리~턱 0.26m(옛 엘프와 같게), 턱 1.60(깃 위로 목이 보이게), 머리 꼭대기 1.86
# ── 1. 변환 머리: 점 합치기, 머리카락 자리(어두운 곳 + 정수리·뒤통수, 얼굴 앞과 귀는 뺌)
h=Glb(headF); p=h.j['meshes'][0]['primitives'][0]; HP=h.acc(p['attributes']['POSITION']).astype(float); HI=h.acc(p['indices']).reshape(-1,3).astype(int); HU=h.acc(p['attributes']['TEXCOORD_0']).astype(float); _,ht=h.tex(); HT=np.asarray(ht).astype(float)
# 귀: 0.85배로 줄이고 0.04 올림(턱 가까이 낮고 커 보이던 것). 귀뿌리(|x| 0.29~0.33)에서 부드럽게 이어짐
ax_=np.abs(HP[:,0]); em=st(.29,.33,ax_)*st(-.22,-.14,HP[:,1])*st(.36,.30,HP[:,1]); root=np.c_[np.sign(HP[:,0])*.30,np.full(len(HP),.04),np.full(len(HP),-.10)]; HP=HP+em[:,None]*((root+(HP-root)*.85+[0,.04,0])-HP)
hc=HT[np.clip((HU[:,1]*HT.shape[0]).astype(int),0,HT.shape[0]-1),np.clip((HU[:,0]*HT.shape[1]).astype(int),0,HT.shape[1]-1)]
_,ix,iv=np.unique(np.round(HP*2e4).astype(int),axis=0,return_index=True,return_inverse=True); iv=iv.ravel(); W0=HP[ix]; WI=iv[HI]; WI=WI[(WI[:,0]!=WI[:,1])&(WI[:,1]!=WI[:,2])&(WI[:,0]!=WI[:,2])]
A,dg=adj(WI,len(W0)); lum=np.zeros(len(W0)); np.add.at(lum,iv,hc.mean(1)); lum/=np.bincount(iv,minlength=len(W0))
x,y,z=W0.T; face=st(.05,.12,z)*st(.32,.24,y)*st(.33,.27,np.abs(x))*st(-.36,-.28,y); ear=st(.33,.37,np.abs(x))*st(-.2,-.12,y)*st(.34,.28,y)
hs=st(150,122,lum)
for _ in range(25): hs=(A@hs)/dg*.6+hs*.4
hs=np.clip(np.maximum(hs*1.25,st(.36,.42,y)),0,1)*(1-face)*(1-ear)*st(-.24,-.12,y)
for _ in range(6): hs=(A@hs)/dg*.5+hs*.5
print('머리카락 정점',(hs>.5).sum(),'/',len(W0))
# ── 3. 여러 방향 찍어 굽기: 정면 512칸, 나머지 256칸 9곳, 머리카락 결 512×256
def cam(f,up=(0,1,0)):
    f=np.array(f,float); f/=np.linalg.norm(f); r=np.cross(np.array(up,float),f); r/=np.linalg.norm(r); u=np.cross(f,r); return np.stack([r,u,f])
yawv=lambda a:(np.sin(np.radians(a)),0,np.cos(np.radians(a)))
VIEWS=[(cam((0,0,1)),(0,.05),.36,(0,0,512))]+[(cam(f,up),(0,0),.52,(tx,ty_,256)) for (f,up),(tx,ty_) in zip([(yawv(a),(0,1,0)) for a in(45,90,135,180,225,270,315)]+[((0,1,.0001),(0,0,-1)),((0,-.7,.7),(0,1,0))],[(512,0),(768,0),(512,256),(768,256),(0,512),(256,512),(512,512),(768,512),(0,768),(256,768)])]
AT=np.zeros((1024,1024,3)); hsT=np.zeros((1024,1024)); PT=np.zeros((1024,1024,3)); ZB=[]
hsv=hs[iv]   # 정점마다(합치기 전)
for R,(cx,cy),half,(tx,ty_,ts) in VIEWS:
    Q=HP@R.T; Q[:,0]-=cx; Q[:,1]-=cy; Ar=Q[HI]; n_=np.cross(Ar[:,1]-Ar[:,0],Ar[:,2]-Ar[:,0]); ar=np.linalg.norm(n_,axis=1); px=ar/2*(ts/(2*half))**2; k=np.clip((px*9).astype(int)+4,4,3000)
    t=np.repeat(np.arange(len(HI)),k); u=rg.random((len(t),2)); f_=u.sum(1)>1; u[f_]=1-u[f_]; b=np.c_[1-u.sum(1),u]
    q=(Ar[t]*b[...,None]).sum(1); uv=(HU[HI][t]*b[...,None]).sum(1); cl=HT[np.clip((uv[:,1]*HT.shape[0]).astype(int),0,HT.shape[0]-1),np.clip((uv[:,0]*HT.shape[1]).astype(int),0,HT.shape[1]-1)]; hv=(hsv[HI][t]*b).sum(1); pw=(HP[HI][t]*b[...,None]).sum(1)
    X=((q[:,0]/half+1)*ts/2).astype(int); Y=((1-q[:,1]/half)*ts/2).astype(int); ok=(X>=0)&(X<ts)&(Y>=0)&(Y<ts); idx=Y[ok]*ts+X[ok]; zz=q[ok,2]; o=np.lexsort((zz,idx)); idx=idx[o]; last=np.r_[idx[1:]!=idx[:-1],True]; sel=np.flatnonzero(ok)[o][last]; idx=idx[last]
    zb=np.full(ts*ts,-1e9); zb[idx]=q[sel,2]; cb=np.zeros((ts*ts,3)); cb[idx]=cl[sel]; hb=np.zeros(ts*ts); hb[idx]=hv[sel]; pb=np.zeros((ts*ts,3)); pb[idx]=pw[sel]
    zb=zb.reshape(ts,ts); cov=zb>-1e8; mx=np.max(np.stack([np.pad(zb,1,constant_values=-1e9)[1+a:1+a+ts,1+c:1+c+ts] for a in(-1,0,1) for c in(-1,0,1)]),0); hole=cov&(zb<mx-.03); cov&=~hole   # 앞면 틈으로 보인 뒷면 점
    e=DT(~cov,return_distances=False,return_indices=True); cb=cb.reshape(ts,ts,3)[e[0],e[1]]; hb=hb.reshape(ts,ts)[e[0],e[1]]; pb=pb.reshape(ts,ts,3)[e[0],e[1]]; zf=np.where(cov,zb,-1e9)
    AT[ty_:ty_+ts,tx:tx+ts]=cb; hsT[ty_:ty_+ts,tx:tx+ts]=hb; PT[ty_:ty_+ts,tx:tx+ts]=pb; ZB.append(zf)
# ── 2. 면 줄이기(9천). 두 겹 껍데기의 안쪽 겹은 아래 '바로잡음'에서 겉과 같은 쪽을 보게 되거나 '안쪽 면 버림'에서 빠짐
SV,SI=FS.simplify((W0).astype(np.float32),WI.astype(np.int32),target_count=9000); SV=SV.astype(float); SI=SI.astype(int)
SN=nrm(SV,SI)
for _ in range(1): A2,d2=adj(SI,len(SV)); SN=(A2@SN)/d2[:,None]*.4+SN*.6; SN/=np.linalg.norm(SN,axis=1,keepdims=True)
print('머리 면',len(SI))
# 머리카락: 넘긴 금발. 결은 이마에서 뒤통수로(앞뒤 축 둘레의 각도마다 밝기)
ph=np.arctan2(PT[...,0],PT[...,1]+.15); NP=4096; tab=np.zeros(NP)
for s_,a_ in((1.5,.45),(5,.35),(18,.2)): v=G(rg.standard_normal(NP),s_,mode='wrap'); tab+=a_*v/v.std()
ln=lambda t:np.interp((t/(2*np.pi)%1)*NP,np.arange(NP+1),np.r_[tab,tab[0]]); along=np.linalg.norm(PT,axis=-1); nz=ln(ph*1.0)*.75+ln(ph*1.0+1.7+.6*along)*.25   # 가닥은 가늘고 불규칙(나뭇결처럼 고르지 않게)
base=np.array([150,124,86.]); val=np.clip(.92+.13*nz+.10*st(.0,.45,PT[...,1]),.6,1.25); hcol=base*val[...,None]
yh=.30-1.4*PT[...,0]**2; fw=st(-.02,.16,PT[...,2])*st(.34,.22,np.abs(PT[...,0])); lf=G(rg.standard_normal((1024,1024)),2.5); lf/=lf.std(); edge=st(-.018,.018,PT[...,1]-yh+.012*lf)
hs2=np.where(fw>0,hsT*(1-fw)+edge*fw,hsT)   # 이마 선: 둥근 활 모양, 가장자리에 잔털
hm=st(.3,.7,hs2)[...,None]; AT=AT*(1-hm)+hcol*hm
# 머리카락 결 그림(꽁지머리용): 가로 가닥, 세로 뿌리→끝
hw,hh=512,256; n1=np.zeros(hw)
for s_,a_ in((1.2,.35),(4,.35),(14,.3)): v=G(rg.standard_normal(hw),s_,mode='wrap'); n1+=a_*v/v.std()
lon=G(rg.standard_normal((hh,hw)),(30,1.0),mode='wrap'); lon/=lon.std(); tt=np.linspace(0,1,hh)[:,None]; L=np.clip(.86+.15*n1[None,:]+.05*lon,.4,1.25)*(1-.22*tt); AT[768:1024,512:1024]=np.clip(base*L[...,None],0,255)
# 면마다 고를 쪽: 보이고, 정면을 볼수록·칸이 촘촘할수록
fN=np.cross(SV[SI[:,1]]-SV[SI[:,0]],SV[SI[:,2]]-SV[SI[:,0]]); fN/=np.maximum(np.linalg.norm(fN,axis=1,keepdims=True),1e-12); VIS=[]
for vi,(R,(cx,cy),half,(tx,ty_,ts)) in enumerate(VIEWS):
    Q=SV@R.T; Q[:,0]-=cx; Q[:,1]-=cy; X=((Q[:,0]/half+1)*ts/2); Y=((1-Q[:,1]/half)*ts/2); zb=ZB[vi]
    vis=np.ones(len(SI),bool); inn=np.ones(len(SI),bool)
    for w_ in((.7,.15,.15),(.15,.7,.15),(.15,.15,.7),(1/3,1/3,1/3)):   # 그 칸에 찍힌 점이 정말 이 면인지(3D 자리로 견줌): 가려진 쪽을 고르면 얼룩이 짐
        xs=(X[SI]*w_).sum(1); ys=(Y[SI]*w_).sum(1); inn&=(xs>=1)&(xs<ts-1)&(ys>=1)&(ys<ts-1); xi=np.clip(xs.astype(int),0,ts-1); yi=np.clip(ys.astype(int),0,ts-1); p3=(SV[SI]*np.array(w_)[None,:,None]).sum(1); vis&=(zb[yi,xi]>-1e8)&(np.linalg.norm(PT[ty_+yi,tx+xi]-p3,axis=1)<.02)
    VIS.append(vis&inn)
# 줄이다 뒤집힌 면(앞면만 그리는 게임에서 구멍): 그 면이 보이는 쪽을 향하게 바로잡음
vote=sum(np.where(V_,np.sign(fN@VIEWS[vi][0][2])*np.maximum(np.abs(fN@VIEWS[vi][0][2]),.05),0) for vi,V_ in enumerate(VIS)); fl=vote<0; SI[fl]=SI[fl][:,::-1]; fN[fl]*=-1; print('뒤집힌 면 바로잡음',fl.sum())
for _ in range(3):   # 이웃과 반대로 감긴 외톨이 면(양면 재질에서 검게 보임)
    SN=nrm(SV,SI); A2,d2=adj(SI,len(SV)); SN=(A2@SN)/d2[:,None]*.5+SN*.5; q=(fN*SN[SI].sum(1)).sum(1)<0; SI[q]=SI[q][:,::-1]; fN[q]*=-1; print('외톨이 면 바로잡음',q.sum())
SN=nrm(SV,SI); A2,d2=adj(SI,len(SV)); SN=(A2@SN)/d2[:,None]*.4+SN*.6; SN/=np.maximum(np.linalg.norm(SN,axis=1,keepdims=True),1e-12)   # 변환 모델은 면 방향이 섞여 있음: 앞면만 그리는 게임에서 구멍
best=np.full(len(SI),-1e9); who=np.zeros(len(SI),int)
for vi,(R,(cx,cy),half,(tx,ty_,ts)) in enumerate(VIEWS):
    vis=VIS[vi]; d=fN@R[2]; sc=np.where(vis&(d>.15),d*ts/half,np.where(vis,1e-3*(d+1),-1e8))
    m=sc>best; best[m]=sc[m]; who[m]=vi
print('쪽마다 면',np.bincount(who,minlength=len(VIEWS)),'맞는 쪽 없음',(best<-1e7).sum())
none=best<-1e7; FS_none=SV[SI[none]].mean(1)   # 어느 쪽에서도 안 보인 면: 두 겹 껍데기의 안쪽은 버리고, 겉(눈꺼풀 밑 등)은 정면 질감
ud=SV/np.linalg.norm(SV,axis=1,keepdims=True); ut=cKDTree(ud); cn=SV[SI].mean(1); rr=np.linalg.norm(cn,axis=1); rmax=np.array([np.linalg.norm(SV[q],axis=1).max(initial=0) for q in ut.query_ball_point(cn/rr[:,None],.05)]); inner=none&(rr<rmax*.9)
SI=SI[~inner]; who=np.where(none,0,who)[~inner]; print('안쪽 면 버림',inner.sum())
# 쪽마다 정점을 따로(경계에서 질감이 이어지게)
key=SI*len(VIEWS)+who[:,None]; uk,inv=np.unique(key.ravel(),return_inverse=True); FI=inv.reshape(-1,3); vsrc=uk//len(VIEWS); vv=uk%len(VIEWS); FU=np.zeros((len(uk),2))
for vi,(R,(cx,cy),half,(tx,ty_,ts)) in enumerate(VIEWS):
    m=vv==vi; Q=SV[vsrc[m]]@R.T; FU[m,0]=((Q[:,0]-cx)/half+1)/2*ts/1024+tx/1024; FU[m,1]=(1-(Q[:,1]-cy)/half)/2*ts/1024+ty_/1024
FQ=SV[vsrc]*S_+[0,TY_,TZ_]; FN=SN[vsrc]
# ── 4. 몸: 옛 얼굴·머리카락·귀를 뗌(새 머리 안이나 가까이, 초록 옷과 활은 남김)
g=Glb(bodyF); j=g.j; pr=j['meshes'][0]['primitives'][0]; ATT=pr['attributes']; BP,BN,BU,BW=(g.acc(ATT[k]).astype(float) for k in('POSITION','NORMAL','TEXCOORD_0','WEIGHTS_0')); BJ=g.acc(ATT['JOINTS_0']).astype(int); BI=g.acc(pr['indices']).reshape(-1,3).astype(int); ti,bt=g.tex(); BT=np.asarray(bt).astype(float); TH,TW=BT.shape[:2]
bn=[j['nodes'][i]['name'].replace('.','').replace('_','') for i in j['skins'][0]['joints']]; HJ,CJ=bn.index('head'),bn.index('chest')
QW=W0*S_+[0,TY_,TZ_]; QN=nrm(QW,WI); kt=cKDTree(QW)
c=BP[BI].mean(1); uv=BU[BI].mean(1); col=BT[np.clip((uv[:,1]*TH).astype(int),0,TH-1),np.clip((uv[:,0]*TW).astype(int),0,TW-1)]; r_,g_,b_=col.T
skin=((r_>150)&(b_>r_*.66)&(r_>g_*1.1))|((r_>120)&(g_<r_*.72)); green=g_>r_*1.05
d,i=kt.query(c); sd=((c-QW[i])*QN[i]).sum(1); yb=TY_-.5*S_
kill=((c[:,1]>yb+.06)&(np.abs(c[:,0])<.2)&~green&((col.mean(1)>75)|(sd<.07)))|(skin&(c[:,1]>1.5)&(np.abs(c[:,0])<.25))|((sd<0)&(c[:,1]>yb+.02)&(d<.1))|((c[:,1]>1.35)&(np.abs(c[:,0])<.25)&(c[:,2]<.05)&(r_>110)&(g_>r_*.74)&(b_<r_*.8)&(b_>r_*.35))   # 머리가 작아져 드러난 옛 꽁지·머리 가닥(금발)
BI2=BI[~kill]; _,wl=np.unique(np.round(BP*2e4).astype(int),axis=0,return_inverse=True); wl=wl.ravel(); F_=wl[BI2]; l=CC(coo_matrix((np.ones(len(F_)*2),(np.r_[F_[:,0],F_[:,1]],np.r_[F_[:,1],F_[:,2]])),shape=(wl.max()+1,)*2))[1][F_[:,0]]; v_,k_=np.unique(l,return_counts=True); cy2=BP[BI2].mean(1)[:,1]
BI2=BI2[~(np.isin(l,v_[k_<80])&(cy2>1.5))]; print('뗀 면',len(BI)-len(BI2),'남은 몸 면',len(BI2))
# ── 5. 꽁지머리: 뒤통수에서 묶어 등으로(등 겉에서 띄움)
back=BP[BI2].mean(1); bk=back[(back[:,2]<-.05)&(back[:,1]>1.25)&(back[:,1]<1.62)&(np.abs(back[:,0])<.09)]; bkt=cKDTree(bk[:,:2])
def bz(x_,y_): q=bkt.query_ball_point([x_,y_],.03); return bk[q,2].min() if q else 0
hb_=QW[(np.abs(QW[:,0])<.02)&(np.abs(QW[:,1]-1.74)<.01)][:,2].min(); print('뒤통수',round(hb_,3))
MV,MU,MI,MN=[],[],[],[]
def add(P,U,I,N): MI.append(np.asarray(I)+sum(map(len,MV))); MV.append(np.asarray(P,float)); MU.append(np.asarray(U,float)); MN.append(N)
hv_=lambda u,v:np.c_[(516+504*(np.asarray(u)%1))/1024,(772+248*np.clip(v,0,1))/1024]
def lock(P,w,th,u0,K_=7,root=.9,tip=.15):
    n=len(P); T_=np.gradient(P,axis=0); T_/=np.linalg.norm(T_,axis=1,keepdims=True); V=[];U=[];I=[]
    for i_ in range(n):
        t=i_/(n-1); wd=np.array([1.,0,0])-T_[i_]*T_[i_,0]; wd/=np.linalg.norm(wd); nn=np.cross(T_[i_],wd); nn=nn if nn[2]<0 else -nn
        k=(root+(1-root)*st(0,.2,t))*(1-(1-tip)*st(.55,1,t)); an=np.linspace(0,2*np.pi,K_,endpoint=False); r__=np.c_[np.cos(an)*w*k,np.sin(an)*th*k]
        for a_,b2 in r__: V.append(P[i_]+wd*a_+nn*b2); U.append((u0+a_*2.2,t))
    for i_ in range(n-1):
        for m_ in range(K_): a_=i_*K_+m_; b2=i_*K_+(m_+1)%K_; I+=[[a_,b2,a_+K_],[b2,b2+K_,a_+K_]]
    V=np.array(V); I=np.array(I); N=nrm(V,I); c_=np.repeat(P,K_,0)
    if ((V-c_)*N).sum()<0: I=I[:,::-1]; N=-N
    U=np.array(U); add(V,hv_(U[:,0],U[:,1]),I,N)
def tail(dx,dz,yend,ph_,n=18):
    out=[]; ys=np.linspace(1.745,yend,n)
    for t,y_ in enumerate(ys):
        f=t/(n-1); x_=dx*(1+.25*f)+.004*np.sin(f*5+ph_); z0=hb_+.012-.05*st(0,.25,f)+dz
        zb_=bz(x_,y_); z_=min(z0,zb_-.018) if zb_<0 else z0; out.append([x_,y_,z_])
    o=np.array(out); o[:,2]=G(o[:,2],1.2,mode='nearest'); return o
for dx,dz,ye,w,th in((0,-.004,1.45,.020,.015),(-.010,0,1.47,.016,.012),(.010,0,1.465,.016,.012),(-.005,-.010,1.49,.015,.011),(.006,-.010,1.485,.015,.011),(0,.006,1.51,.016,.011)):
    lock(tail(dx,dz,ye,rg.uniform(0,6)),w,th,rg.uniform(0,1))
# 묶은 끈(가죽빛): 굽힌 고리
lc=np.array([0,1.715,hb_-.028]); an=np.linspace(0,2*np.pi,15); ring=np.c_[np.cos(an)*.02,np.zeros(15)-.0,np.sin(an)*.02]*[1,1,.8]+lc
AT[1020:1024,1016:1024]=[70,45,28]
for k_ in range(3):
    P_=ring+[0,-.007*k_,0]; lock(P_,.006,.006,0,K_=6,root=1,tip=1); MU[-1][:]=[1020/1024,1022/1024]
TV,TU,TI,TN=map(np.concatenate,(MV,MU,MI,MN)); print('꽁지 면',len(TI))
HV=np.r_[FQ,TV]; HU2=np.r_[FU,TU]; HI_=np.r_[FI,TI+len(FQ)]; HN_=np.r_[FN,TN]
# ── 6. 무게: 얼굴·머리는 머리뼈, 목 아래와 꽁지 끝은 가슴뼈로
k=st(1.47,1.57,HV[:,1]); k[len(FQ):]=st(1.46,1.66,TV[:,1]); hW=np.zeros((len(HV),16)); hW[:,HJ]=k; hW[:,CJ]=1-k
def top4(M): o=np.argsort(-M,axis=1)[:,:4]; w_=np.take_along_axis(M,o,1); w_/=w_.sum(1,keepdims=True); o[w_<=0]=0; return o.astype(np.uint16),w_.astype(np.float32)
if len(sys.argv)>4: np.savez(sys.argv[4],NONE=FS_none,SV=SV,BP=BP,BI=BI2,BU=BU,BT=BT,HV=HV,HI=HI_,HU=HU2,AT=AT)
# ── 7. GLB 쓰기(쓰는 것만 다시 담음)
u,i=np.unique(BI2,return_inverse=True); i=i.reshape(-1,3); hj,hw2=top4(hW); jt=g.acc(ATT['JOINTS_0']).dtype
body=dict(POSITION=BP[u].astype('f4'),NORMAL=BN[u].astype('f4'),TEXCOORD_0=BU[u].astype('f4'),JOINTS_0=BJ[u].astype(jt),WEIGHTS_0=BW[u].astype('f4')); bi=i
head=dict(POSITION=HV.astype('f4'),NORMAL=HN_.astype('f4'),TEXCOORD_0=HU2.astype('f4'),JOINTS_0=hj.astype(jt),WEIGHTS_0=hw2)
out=bytearray(); bvs=[]; acs=[]
def bview(b,tg=None):
    while len(out)%4: out.append(0)
    bvs.append({'buffer':0,'byteOffset':len(out),'byteLength':len(b),**({'target':tg} if tg else {})}); out.extend(b); return len(bvs)-1
def acc(a,ty,tg=None,mm=False):
    ct={v:k for k,v in TY.items()}[a.dtype.type]; q={'bufferView':bview(a.tobytes(),tg),'componentType':ct,'count':len(a) if a.ndim>1 else a.size,'type':ty}
    if mm: q['min']=np.atleast_1d(a.min(0)).tolist(); q['max']=np.atleast_1d(a.max(0)).tolist()
    acs.append(q); return len(acs)-1
old=g.j['accessors']
def keep(i): a=g.acc(i); o=old[i]; q=acc(a,o['type'],None,'min' in o); acs[q]['componentType']=o['componentType']; [acs[q].__setitem__(k,o[k]) for k in('normalized','min','max') if k in o]; return q
def webp(a,q_): b=io.BytesIO(); Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(b,'WEBP',quality=q_,method=6); return b.getvalue()
def prim(A_,I_,mt): I_=I_.astype(np.uint16 if len(A_['POSITION'])<65536 else np.uint32).ravel(); return {'attributes':{k:acc(v,'VEC3' if v.shape[1]==3 else 'VEC2' if v.shape[1]==2 else 'VEC4',34962,k=='POSITION') for k,v in A_.items()},'indices':acc(I_,'SCALAR',34963),'material':mt}
for sk in j['skins']: sk['inverseBindMatrices']=keep(sk['inverseBindMatrices'])
memo={}
for an_ in j.get('animations',[]):
    for s_ in an_['samplers']:
        for kk in('input','output'):
            if s_[kk] not in memo: memo[s_[kk]]=keep(s_[kk])
            s_[kk]=memo[s_[kk]]
for i_,m_ in enumerate(j['images']): m_['bufferView']=bview(g.bv(m_['bufferView']))
j['images'].append({'name':'head','mimeType':'image/webp','bufferView':bview(webp(AT,90))}); t0=j['textures'][0]; j['textures'].append({**({'sampler':t0['sampler']} if 'sampler' in t0 else {}),'extensions':{'EXT_texture_webp':{'source':len(j['images'])-1}}})
j['materials'].append({'name':'head','doubleSided':True,'pbrMetallicRoughness':{'baseColorTexture':{'index':len(j['textures'])-1},'metallicFactor':0,'roughnessFactor':.8}})   # 두 겹 껍데기 사이 틈(정수리·귀뿌리)으로 뒤가 비치지 않게 안쪽 겹도 그림
j['meshes'][0]['primitives']=[prim(body,bi,0)]; j['meshes'].append({'name':'head_0','primitives':[prim(head,HI_,len(j['materials'])-1)]}); bnode=next(i for i,n_ in enumerate(j['nodes']) if 'mesh' in n_); nn={'name':'head_0','mesh':len(j['meshes'])-1,'skin':j['nodes'][bnode]['skin'],'extras':{'clean':1}}; nn.update({k:j['nodes'][bnode][k] for k in('scale','translation','rotation','matrix') if k in j['nodes'][bnode]}); j['nodes'].append(nn); nid=len(j['nodes'])-1
par=next((n_ for n_ in j['nodes'] if bnode in n_.get('children',[])),None); (par['children'] if par else j['scenes'][0]['nodes']).append(nid)
j['accessors']=acs; j['bufferViews']=bvs
while len(out)%4: out.append(0)
j['buffers']=[{'byteLength':len(out)}]; J=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode(); J+=b' '*(-len(J)%4); open(outF,'wb').write(b'glTF'+struct.pack('<II',2,28+len(J)+len(out))+struct.pack('<I',len(J))+b'JSON'+J+struct.pack('<I',len(out))+b'BIN\0'+bytes(out)); print('나감',28+len(J)+len(out),'몸 면',len(bi),'머리 면',len(HI_))
