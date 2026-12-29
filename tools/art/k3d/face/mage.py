# 마법사 얼굴(230): 변환한 머리에서 얼굴만 떼어 입력 사진에 맞추고, 은빛 머리카락·목·두건 안감을 새로 빚어 몸(mage_lo.glb)의 옛 얼굴과 바꿈.
# 몸 GLB 는 압축되지 않은 것이라 파이썬만으로 씀. 사용: python -I mage.py <변환 머리.glb> <입력 사진.png> <몸.glb> <나갈.glb>
import sys,json,struct,io,numpy as np; from PIL import Image,ImageDraw; from scipy.interpolate import RBFInterpolator; from scipy.spatial import cKDTree; from scipy.ndimage import gaussian_filter as G,map_coordinates as MC,distance_transform_edt as DT,binary_erosion as BE
headF,photoF,bodyF,outF=sys.argv[1:5]; rg=np.random.default_rng(7); st=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
TY={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}; WD=dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4,MAT4=16)
class Glb:
    def __init__(s,f):
        b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; s.j=json.loads(b[20:20+n]); s.b=b[28+n:]
    def bv(s,i): v=s.j['bufferViews'][i]; o=v.get('byteOffset',0); return s.b[o:o+v['byteLength']]
    def acc(s,i):
        a=s.j['accessors'][i]; v=s.j['bufferViews'][a['bufferView']]; t=TY[a['componentType']]; z=np.dtype(t).itemsize*WD[a['type']]; q=v.get('byteStride') or z; o=v.get('byteOffset',0)+a.get('byteOffset',0)
        r=np.lib.stride_tricks.as_strided(np.frombuffer(s.b,np.uint8,(a['count']-1)*q+z,o),(a['count'],z),(q,1)).copy().view(t).reshape(-1,WD[a['type']]); return np.maximum(r.astype(np.float32)/np.iinfo(t).max,-1) if a.get('normalized') else r
    def tex(s,k='baseColorTexture'): t=s.j['textures'][s.j['materials'][0]['pbrMetallicRoughness'][k]['index']]; i=t.get('source',t.get('extensions',{}).get('EXT_texture_webp',{}).get('source')); return i,Image.open(io.BytesIO(s.bv(s.j['images'][i]['bufferView']))).convert('RGB')
def nrm(P,I): f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); n=np.zeros_like(P); [np.add.at(n,I[:,k],f) for k in range(3)]; return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
S=1024; ATLAS={'face':(0,0,760,760),'hair':(0,770,1024,250),'skin':(770,0,250,250)}   # 얼굴 사진 · 머리카락 결 · 목 살색
# ── 1. 얼굴: 변환 모델 앞모습(1024칸) → 사진 자리. 모양도 이 짝을 따라 옮겨 사진과 같은 비율이 되게
PAIR=[((404,377),(361,393)),((352,376),(319,387)),((452,378),(420,413)),((600,376),(577,390)),((545,384),(527,404)),((656,378),(631,389)),((457,349),(443,367)),((376,316),(349,336)),((322,327),(289,343)),((538,349),(505,354)),((630,312),(616,328)),((678,330),(657,343)),
 ((500,492),(479,513)),((499,520),(465,549)),((453,497),(419,527)),((549,497),(517,535)),((500,378),(470,389)),((420,594),(383,618)),((583,584),(557,616)),((500,563),(468,598)),((500,581),(470,618)),((500,619),(470,658)),((498,709),(476,745)),((500,152),(468,168)),((338,217),(305,221)),((651,227),(641,246)),
 ((280,405),(257,405)),((300,492),(262,486)),((311,547),(281,547)),((319,600),(294,600)),((354,654),(321,654)),((424,697),(386,708)),((710,405),(687,405)),((691,492),(680,492)),((682,547),(670,547)),((674,600),(657,600)),((640,654),(627,654)),((565,692),(576,708))]
OPEN=[(258,300),(262,221),(297,160),(340,117),(393,88),(468,70),(553,80),(606,112),(654,170),(681,238),(687,330),(686,405),(679,492),(668,547),(655,600),(625,654),(574,708),(525,734),(476,744),(430,734),(388,708),(323,654),(296,600),(283,547),(264,486),(259,405)]
h=Glb(headF); p=h.j['meshes'][0]['primitives'][0]; HP=h.acc(p['attributes']['POSITION']).astype(float); HI=h.acc(p['indices']).reshape(-1,3).astype(int)
_,ix,iv=np.unique(np.round(HP*2e4).astype(int),axis=0,return_index=True,return_inverse=True); HP=HP[ix]; HI=iv.ravel()[HI]; HI=HI[(HI[:,0]!=HI[:,1])&(HI[:,1]!=HI[:,2])&(HI[:,0]!=HI[:,2])]
A=np.array([a for a,_ in PAIR],float); B=np.array([b for _,b in PAIR],float); mp=RBFInterpolator(A,B,kernel='thin_plate_spline',smoothing=60); px=np.c_[(HP[:,0]+.5)*1024,(.5-HP[:,1])*1024]; ph=mp(px)
K=.325; CX,CY,CZ=472,512,0; TO=np.array([0,1.663,-.002]); W3=lambda x,y,z:np.c_[(x-CX)/1024*K,(CY-y)/1024*K,z*K]+TO
P0=np.c_[ph,HP[:,2]]
m=Image.new('L',(1024,1024)); ImageDraw.Draw(m).polygon(OPEN,fill=255); inn=DT(np.asarray(m)>0); zb=np.full((256,256),-1e9); gx=np.clip((ph/4).astype(int),0,255); np.maximum.at(zb,(gx[:,1],gx[:,0]),HP[:,2])
ok=(MC(inn,[ph[:,1],ph[:,0]],order=1)>np.interp(ph[:,1],[460,600],[1.5,7]))&(HP[:,2]>zb[gx[:,1],gx[:,0]]-np.where(MC(inn,[ph[:,1],ph[:,0]],order=1)>40,.2,.02))&(HP[:,2]>-.02); FI=HI[ok[HI].all(1)]
# 틈으로 갈라진 정점을 붙이고(변환본은 얼굴이 두 쪽), 큰 덩어리만
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as CC
def comp(e,n): return CC(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(n,n)))[1]
def pack(P,I): u,i=np.unique(I,return_inverse=True); return P[u],i.reshape(-1,3)
FP,FI=pack(P0,FI); FQ=W3(*FP.T); l=comp(cKDTree(FQ).query_pairs(.0006,output_type='ndarray'),len(FQ)); k=np.unique(l,return_counts=True)[1]; FQ=np.stack([np.bincount(l,FQ[:,i])/k for i in range(3)],1); FI=l[FI]; FI=FI[(FI[:,0]!=FI[:,1])&(FI[:,1]!=FI[:,2])&(FI[:,0]!=FI[:,2])]
l=comp(np.r_[FI[:,[0,1]],FI[:,[1,2]]],len(FQ))[FI[:,0]]; v,k=np.unique(l,return_counts=True); print('얼굴 덩어리',np.sort(k)[::-1][:5]); FI=FI[np.isin(l,v[k>300])]
fn_=np.cross(FQ[FI[:,1]]-FQ[FI[:,0]],FQ[FI[:,2]]-FQ[FI[:,0]]); fn_/=np.maximum(np.linalg.norm(fn_,axis=1,keepdims=True),1e-12); FI=FI[fn_[:,2]>-.12]; FQ2,FI2=pack(FQ,FI); FN=nrm(FQ2,FI2)   # 뒤를 보는 속겹(콧방울 옆)이 빛 방향을 망가뜨려 뺌
for _ in range(2): z_=FN.copy(); [np.add.at(z_,FI2[:,a_],FN[FI2[:,b_]]*.5) for a_ in range(3) for b_ in range(3) if a_!=b_]; FN=z_/np.maximum(np.linalg.norm(z_,axis=1,keepdims=True),1e-9); print('얼굴 면',len(FI2))
# ── 2. 사진: 왼쪽 그늘을 밝은 오른쪽(거울)으로 고르게
im=np.asarray(Image.open(photoF).convert('RGB')).astype(float); MIR=[((361,393),(577,390)),((319,387),(631,389)),((420,413),(527,404)),((443,367),(505,354)),((349,336),(616,328)),((289,343),(657,343)),((419,527),(524,535)),((383,618),(557,616)),((476,745),(476,745)),((468,598),(469,598)),((470,618),(470,618)),((470,658),(470,658)),((468,168),(468,168)),((305,221),(641,246)),((257,405),(687,405)),((262,486),(680,492)),((281,547),(670,547)),((294,600),(657,600)),((321,654),(627,654)),((386,708),(576,708)),((471,389),(471,389)),((470,450),(470,450)),((472,513),(472,513)),((468,549),(468,549)),((468,100),(468,100)),((340,117),(606,112)),((262,221),(684,238))]
R=RBFInterpolator(np.array([a for a,_ in MIR],float),np.array([b for _,b in MIR],float),kernel='thin_plate_spline',smoothing=8); yy,xx=np.mgrid[0:1024:4,0:1024:4]; r=R(np.c_[xx.ravel(),yy.ravel()]).reshape(256,256,2); up=lambda a:np.asarray(Image.fromarray(a.astype(np.float32)).resize((1024,1024),Image.BICUBIC)); RX,RY=up(r[...,0]),up(r[...,1])
mir=np.stack([MC(im[...,k],[RY,RX],order=1,mode='nearest') for k in range(3)],2); X=np.arange(1024)[None,:]; Y=np.arange(1024)[:,None]; w=st(488,456,X+0*Y)[...,None]; sm=im*(1-w)+mir*w
low=np.stack([G(sm[...,k],26) for k in range(3)],2); msk=np.asarray(m)>0; md=np.median(low[msk&(Y>300)&(Y<700)],0); sm=sm*(1-.35*(1-md/np.maximum(low,40)))   # 남은 큰 그늘 살짝 고르게
hy=np.interp(np.arange(1024),[257,305,340,400,468,540,600,641,690],[330,221,196,176,166,172,198,246,330]); hm=st(4,-10,Y-hy[None,:]); g=sm.mean(2,keepdims=True); hair_c=np.array([188,190,200.]); sm=sm*(1-(1-hm[...,None])*np.array([0,.055,.10])); sm=sm*(1-hm[...,None]*.8)+(hair_c*(.35+.62*np.clip(g/200,0,1.1)))*hm[...,None]*.8   # 앞머리: 갈색 끼를 빼 은빛으로
# 눈 밑 주름을 옅게, 입술과 눈썹은 멀리서도 보이게
for ex in(361,578,369): sg=np.exp(-(((X-ex)/52)**2+((Y-440)/26)**2)**2)*.75; bl=np.stack([G(sm[...,k],16) for k in range(3)],2)*1.05; sm=sm+(np.maximum(sm,bl)-sm)*sg[...,None]
lp=np.exp(-(((X-470)/82)**2+((Y-628)/30)**2)**2)*st(14,34,sm[...,0]-sm[...,1]-8)*1.0; sm=sm*(1-lp[...,None]*np.array([.08,.30,.24])); br=G(st(326,338,Y)*st(384,366,Y)*st(205,150,sm.mean(2))*(st(86,70,np.abs(X-361))+st(86,70,np.abs(X-585))),2.5); sm=sm*(1-.20*br[...,None])
e=DT(~(inn>5),return_distances=False,return_indices=True); sm=sm[e[0],e[1]]   # 두건 자락 색이 얼굴 가장자리에 배지 않게
x0,y0,x1,y1=240,50,710,765; sc=760/max(x1-x0,y1-y0); T=np.zeros((S,S,3)); q_=np.asarray(Image.fromarray(np.clip(sm,0,255).astype(np.uint8)).crop((x0,y0,x1,y1)).resize((int((x1-x0)*sc),int((y1-y0)*sc)),Image.LANCZOS)); T[:q_.shape[0],:q_.shape[1]]=q_
pp=np.c_[(FQ2[:,0]-TO[0])/K*1024+CX,CY-(FQ2[:,1]-TO[1])/K*1024]; FU=(pp-[x0,y0])*sc/S
skin=np.median(sm[640:700,560:600].reshape(-1,3),0)*.5+np.median(sm[430:560,560:650].reshape(-1,3),0)*.5; print('살색',skin)
# 머리카락 결(가로로 가닥, 세로로 뿌리→끝)
hw,hh=1024,250; n=np.zeros(hw)
for s,a in((1.2,.35),(4,.35),(14,.3)): v=G(rg.standard_normal(hw),s,mode='wrap'); n+=a*v/v.std()
lon=G(rg.standard_normal((hh,hw)),(30,1.0),mode='wrap'); lon/=lon.std(); t=np.linspace(0,1,hh)[:,None]; L=np.clip(.80+.13*n[None,:]+.05*lon,.32,1.12)*(1-.18*t); T[770:1020,:]=np.clip(np.array([204,202,206.])*L[...,None],0,255); T[0:770,770:]=skin; T[0:250,770:]*=np.linspace(1,.55,250)[:,None,None]; T[760:770]=T[770]
# ── 3. 머리카락 바탕: 변환한 두건 자락을 조금 줄여 머리통으로 쓰고, 가닥을 얹음
MV,MU,MI,MN=[],[],[],[]
def add(P,U,I,N=None): MI.append(np.asarray(I)+sum(map(len,MV))); MV.append(np.asarray(P,float)); MU.append(np.asarray(U,float)); MN.append(nrm(np.asarray(P,float),np.asarray(I)) if N is None else N)
add(FQ2,FU,FI2,FN)
hv=lambda u,v:np.c_[(8+1008*np.clip(u,0,1))/S,(774+240*np.clip(v,0,1))/S]
# 몸: 옛 얼굴·머리카락·목을 뗌
g=Glb(bodyF); j=g.j; pr=j['meshes'][0]['primitives'][0]; AT=pr['attributes']; BP,BN,BU,BW=(g.acc(AT[k]).astype(float) for k in('POSITION','NORMAL','TEXCOORD_0','WEIGHTS_0')); BJ=g.acc(AT['JOINTS_0']).astype(int); BI=g.acc(pr['indices']).reshape(-1,3).astype(int); ti,bt=g.tex(); BT=np.asarray(bt).astype(float).copy(); TH,TW=BT.shape[:2]
bn=[j['nodes'][i]['name'].replace('.','').replace('_','') for i in j['skins'][0]['joints']]; HJ,CJ=bn.index('head'),bn.index('chest')
c=BP[BI].mean(1); uv=np.stack([(BU[BI]*w_).sum(1) for w_ in(np.array([1,1,1])[None,:,None]/3,np.array([.6,.2,.2])[None,:,None],np.array([.2,.6,.2])[None,:,None],np.array([.2,.2,.6])[None,:,None])],1); col=BT[np.clip((uv[...,1]*TH).astype(int),0,TH-1),np.clip((uv[...,0]*TW).astype(int),0,TW-1)].mean(1); lum=col.mean(1); x,y,z=c.T; ax=np.abs(x); warm=col[:,0]-col[:,2]
skn=(col[:,0]>1.25*col[:,2])&(col[:,0]>col[:,1]*1.12)
back=np.interp(y,[1.5,1.6,1.68,1.72,1.76,1.8,1.84],[-.13,-.135,-.125,-.11,-.085,-.05,.0])   # 두건 뒷면 안쪽
opn=np.interp(ax,[0,.06,.10,.13,.15],[1.783,1.752,1.69,1.62,1.50])-.006   # 두건 앞 트인 곳의 위쪽 선
kill=((ax<.092)&(y>1.545)&(y<np.where(z>.04,opn,1.80))&(z>back)&~((y<1.60)&(ax>.05)&(z<.03)))|(skn&(np.hypot(ax,z-.03)<.13)&(y>1.5)&(z>back))|((z>.05)&(ax<.118)&(y>1.535)&(y<opn)&((warm<13)|(z>.075))&(lum<200))
print('뗀 면',kill.sum(),'/',len(BI)); kill|=(z>.05)&(ax<.07)&(y>1.7)&(BP[BI][:,:,1].min(1)<opn-.004)&(y<opn+.012); kill|=(z>-.01)&(ax>.07)&(ax<.135)&(y>1.60)&(y<opn+.01)&(warm<11)&(lum>95)&(lum<200)
kill|=(z>-.06)&(ax<.10)&(y>1.555)&(y<1.66)&(lum<80)&(z<.05)
kill|=(z>.055)&(ax<.125)&(y>1.64)&(y<opn+.022)&(lum<125)   # 두건 테 아래로 비죽 나온 어두운 안감 조각
BI2=BI[~kill]; _,wl=np.unique(np.round(BP*2e4).astype(int),axis=0,return_inverse=True); wl=wl.ravel(); F_=wl[BI2]; l=comp(np.r_[F_[:,[0,1]],F_[:,[1,2]]],wl.max()+1)[F_[:,0]]; v,k=np.unique(l,return_counts=True); cy2=BP[BI2].mean(1)[:,1]; cz2=BP[BI2].mean(1)[:,2]; BI2=BI2[~((np.isin(l,v[k<60])&(cy2>1.5))|(np.isin(l,v[k<220])&(cy2<1.05)&(cz2<.05)))]; print('조각 뗀 뒤',len(BI2))   # 떨어져 뜬 조각
# ── 4. 머리카락: 가르마에서 귀 옆으로 흘러 앞쪽 가닥은 가슴까지. 바탕 껍질 + 납작한 타래
MV,MU,MI,MN=[],[],[],[]
def add(P,U,I,N=None): MI.append(np.asarray(I)+sum(map(len,MV))); MV.append(np.asarray(P,float)); MU.append(np.asarray(U,float)); MN.append(nrm(np.asarray(P,float),np.asarray(I)) if N is None else N)
add(FQ2,FU,FI2,FN)
hv=lambda u,v:np.c_[(8+1008*(np.asarray(u)%1))/S,(774+240*np.clip(v,0,1))/S]
BT3=BP[BI2]; smp=np.concatenate([(BT3*np.array(w_)[None,:,None]).sum(1) for w_ in((1/3,1/3,1/3),(.7,.15,.15),(.15,.7,.15),(.15,.15,.7),(1,0,0),(0,1,0),(0,0,1))])
fr=smp[(smp[:,2]>.0)&(smp[:,1]>1.38)&(smp[:,1]<1.62)]; ft=cKDTree(fr[:,:2])
def chest(x,y): q=ft.query_ball_point([x,y],.022); return fr[q,2].max() if q else -1
EY=1.690; EX,ET=.0735,1.796-EY; ftr=cKDTree(FQ2[:,:2])
def rim(a):   # 얼굴 가장자리의 앞뒤 자리(각도 0 정수리 ~ 90 관자놀이)
    q=ftr.query_ball_point([np.sin(a)*.070,EY+np.cos(a)*(ET-.012)],.012); return FQ2[q,2].max() if q else np.nan
ra=np.radians(np.arange(0,101,5)); rz=np.array([rim(a) for a in ra]); rz=np.interp(ra,ra[~np.isnan(rz)],rz[~np.isnan(rz)]); rz=G(rz,1.2,mode='nearest'); print('가장자리',np.round(rz,3))
def path(sd,back,yend,off,n,ph_):
    La=np.radians(95); out=[]; top=EY-.0
    down=max(.01,top-yend); arc=.16; tot=arc+down
    for t in np.linspace(0,1,n):
        l=t*tot
        if l<arc: a=l/arc*np.pi/2; a=max(a,.03); X_=np.sin(a)*(EX+off); Y_=EY+np.cos(a)*(ET+off); Z_=np.interp(a,ra,rz)-back
        else:
            Y_=top-(l-arc); k=(top-Y_); X_=EX+off+np.interp(Y_,[1.46,1.52,1.60,1.66,1.69],[.019,.010,-.005,-.003,0]); Z_=rz[18]-back+.018*st(0,.09,k)*(back<.03)
            if back<.05: z_=chest(sd*X_,Y_); Z_=max(Z_,z_+.009+.004*(back<.01)) if z_>0 else Z_
        out.append([sd*(X_+.0022*np.sin(l*46+ph_)),Y_,Z_+.004*np.sin(l*33+ph_*1.7)])
    o=np.array(out); o[:,2]=np.maximum.accumulate(G(o[:,2],1.1,mode='nearest')) if 0 else G(o[:,2],1.1,mode='nearest'); return o
def lock(P,w,th,u0,K_=7,root=.75,tip=.12,sd=1):
    n=len(P); T_=np.gradient(P,axis=0); T_/=np.linalg.norm(T_,axis=1,keepdims=True); Z=np.array([0,0,1.]); V=[];U=[];I=[]
    for i in range(n):
        t=i/(n-1); wd=Z-T_[i]*(Z@T_[i]); wd/=np.linalg.norm(wd); nn=np.cross(T_[i],wd)*sd; o=P[i]-np.array([0,1.60,-.01]); nn=nn if nn@o>0 else -nn
        k=(root+(1-root)*st(0,.25,t))*(1-(1-tip)*st(.62,1,t)); an=np.linspace(0,np.pi,K_); r_=np.c_[np.cos(an)*w*k,np.sin(an)**.8*th*k]; r_=np.vstack([r_,[[0,-th*.35*k]]])
        for m_,(a_,b_) in enumerate(r_): V.append(P[i]+wd*a_+nn*b_); U.append((u0+a_*2.2,t))
    M=K_+1
    for i in range(n-1):
        for m_ in range(M): a_=i*M+m_; b_=i*M+(m_+1)%M; I+=[[a_,b_,a_+M],[b_,b_+M,a_+M]]
    V=np.array(V); I=np.array(I); N=nrm(V,I); c_=np.repeat(P,M,0)
    if ((V-c_)*N).sum()<0: I=I[:,::-1]; N=-N
    U=np.array(U); add(V,hv(U[:,0],U[:,1]),I,N)
for sd in(-1,1):
    # 바탕 껍질
    bk=np.linspace(.004,.13,7); G_=np.stack([path(sd,b_,1.56,-.004,15,0) for b_ in bk],1); n,mm=G_.shape[:2]; V=G_.reshape(-1,3); I=np.array([[i*mm+k,i*mm+k+1,(i+1)*mm+k] for i in range(n-1) for k in range(mm-1)]+[[i*mm+k+1,(i+1)*mm+k+1,(i+1)*mm+k] for i in range(n-1) for k in range(mm-1)]); N=nrm(V,I)
    if ((V-np.array([0,1.68,-.03]))*N).sum()<0: I=I[:,::-1]; N=-N
    U=np.stack([np.repeat(np.linspace(0,1,n),mm),np.tile(bk,n)],1); add(V,hv(U[:,1]*3+.3,U[:,0]),I,N)
    for b_,ye,w_,th,of,n_ in((-.004,1.50,.0120,.0100,-.0045,20),(.008,1.465,.0140,.0125,.001,20),(.024,1.45,.0145,.0125,.004,20),(.040,1.50,.0140,.0105,.005,17),(.060,1.54,.0150,.0095,.004,14),(.080,1.56,.0150,.0085,.004,12)):
        lock(path(sd,b_,ye+rg.uniform(-.008,.008),of,n_,rg.uniform(0,6)),w_,th,rg.uniform(0,1),sd=sd)
# ── 5. 턱 밑과 목
jp=[(296,600),(308,628),(323,654),(352,683),(388,708),(430,734),(476,744),(525,734),(574,708),(601,682),(625,654),(642,628),(655,600)]; jw=[]
for a_,b_ in jp: q=np.array([(a_-CX)/1024*K,(CY-b_)/1024*K+TO[1]]); d_,i_=ftr.query(q,k=6); jw.append(FQ2[i_][FQ2[i_][:,2].argmax()]) 
jw=np.array(jw); jw=np.array([[np.interp(t,np.arange(13),jw[:,k]) for k in range(3)] for t in np.linspace(0,12,25)]); jw=G(jw,(1.0,0),mode='nearest'); jw[:,2]-=.003; an=np.linspace(-100,100,25)*np.pi/180
ring=lambda y_,r_,z_:np.c_[np.sin(an)*r_,np.full(25,y_),z_+np.cos(an)*r_*1.02]
rows=[]; n0=ring(1.578,.045,-.006)
for v in np.linspace(0,1,6): mid_=np.c_[(jw[:,0]*.75+n0[:,0]*.25),np.minimum(jw[:,1],1.60)-.004,(jw[:,2]*.5+n0[:,2]*.5)]; rows.append((1-v)**2*jw+2*v*(1-v)*mid_+v*v*n0)
for y_,r_,z_ in((1.558,.0445,-.010),(1.535,.047,-.014),(1.505,.056,-.016)): rows.append(ring(y_,r_,z_))
V=np.concatenate(rows); R_=len(rows); I=np.array([q for i in range(R_-1) for k in range(24) for q in([i*25+k,i*25+k+1,(i+1)*25+k],[i*25+k+1,(i+1)*25+k+1,(i+1)*25+k])]); N=nrm(V,I)
if ((V-np.array([0,1.59,-.02]))*N).sum()<0: I=I[:,::-1]; N=-N
vv=np.repeat(np.r_[np.linspace(.0,.9,6),.75,.6,.55],25); add(V,np.c_[np.full(len(V),900/S),(4+240*vv)/S],I,N)
HV,HU,HI_,HN_=map(np.concatenate,(MV,MU,MI,MN)); print('머리 정점',len(HV),'면',len(HI_))
# ── 6. 두건 뒤 구멍: 두건 겉을 방향마다 재서 빈 곳을 둘레 값으로 메운 천을 덧댐(안팎 두 면)
hc=np.array([0,1.66,-.02]); q=smp[(smp[:,1]>1.44)&(smp[:,2]<.06)]; d=q-hc; r=np.linalg.norm(d,axis=1); th=np.degrees(np.arctan2(d[:,0],-d[:,2])); la=np.degrees(np.arcsin(d[:,1]/r)); TA=np.arange(-112,113,2.5); LA=np.arange(-42,81,2.5); RR=np.full((len(LA),len(TA)),np.nan)
fine=[]; t_=BP[BI2[(BP[BI2][:,:,1].min(1)>1.42)&(BP[BI2][:,:,2].min(1)<.08)]]; ar=np.linalg.norm(np.cross(t_[:,1]-t_[:,0],t_[:,2]-t_[:,0]),axis=1)/2; t_=np.repeat(t_,np.maximum(3,(ar/2.5e-6).astype(int)),0); u=rg.random((len(t_),2)); f_=u.sum(1)>1; u[f_]=1-u[f_]; q=t_[:,0]+(t_[:,1]-t_[:,0])*u[:,:1]+(t_[:,2]-t_[:,0])*u[:,1:]; d=q-hc; r=np.linalg.norm(d,axis=1); th=np.degrees(np.arctan2(d[:,0],-d[:,2])); la=np.degrees(np.arcsin(d[:,1]/r))
for i,l_ in enumerate(LA):
    m_=np.abs(la-l_)<1.25
    for k,a_ in enumerate(TA):
        g_=m_&(np.abs(th-a_)*np.cos(np.radians(l_))<1.25)
        if g_.sum()>3: v=np.quantile(r[g_],.9); RR[i,k]=v if v>.115 else np.nan
from scipy.ndimage import binary_dilation as BD,median_filter as MF
w_=np.where(np.isnan(RR),0,1.); wide=G(np.nan_to_num(RR),6,mode='nearest')/np.maximum(G(w_,6,mode='nearest'),1e-6); RR[(RR<wide-.010)&(np.abs(TA)[None,:]<62)&(LA[:,None]>-24)]=np.nan   # 안쪽 벽만 보이는 칸도 구멍
hole=np.isnan(RR); hole=BD(hole&(np.abs(TA)[None,:]<100),iterations=2)|hole; hole=BD(hole&(np.abs(TA)[None,:]<50),iterations=1)|hole   # 찢어진 언저리의 말린 조각까지
fill=np.where(hole,np.nanmedian(RR),RR)
for _ in range(900): fill=np.where(hole,G(fill,1.1,mode='nearest'),RR)
edge=DT(np.pad(hole,1)[1:-1,1:-1]); sm_=np.where(hole,G(fill,1.8,mode='nearest'),fill)+np.where(hole,np.clip(edge-1,-1,2)*.003,-.004)
hole&=(np.abs(TA)[None,:]<100); use=BD(hole,iterations=1); th_,la_=np.meshgrid(np.radians(TA),np.radians(LA)); V=hc+np.stack([np.sin(th_)*np.cos(la_),np.sin(la_),-np.cos(th_)*np.cos(la_)],2)*sm_[...,None]; nT=len(TA); I=[]
for i in range(len(LA)-1):
    for k in range(nT-1):
        if use[i,k]or use[i+1,k]or use[i,k+1]or use[i+1,k+1]: a_=i*nT+k; I+=[[a_,a_+1,a_+nT],[a_+1,a_+nT+1,a_+nT]]
I=np.array(I); V=V.reshape(-1,3); N=nrm(V,I); s_=np.sign(((V-hc)*N).sum()); I=I if s_>0 else I[:,::-1]; N=N*s_
# 깨끗한 두건 천 자리(그림에서 밝고 고른 네모)를 빌림. 두건에 배어 있던 머리카락 얼룩은 천 색으로 지움
tm=Image.new('L',(TW,TH)); dr=ImageDraw.Draw(tm); hb=BI2[(BP[BI2].mean(1)[:,1]>1.52)&(BP[BI2].mean(1)[:,2]<-.055)&(np.linalg.norm(BP[BI2].mean(1)-hc,axis=1)>.11)]
for t_ in BU[hb]: dr.polygon([(float(a_*TW),float(b_*TH)) for a_,b_ in t_],fill=255)
tm=np.asarray(tm)>0; lm=BT.mean(2); good=tm&(lm>185); cl=np.stack([G(BT[...,k]*good,24)/np.maximum(G(good.astype(float),24),1e-4) for k in range(3)],2); bad=G(((lm<172)&tm).astype(float),5)>.12; w_=np.clip(G(bad.astype(float),4)*1.6,0,1)*tm; w_=(w_*(G(good.astype(float),24)>.02))[...,None]; BT=BT*(1-w_)+cl*w_
lm=BT.mean(2); iN=G(tm.astype(float),1); sd_=np.sqrt(np.maximum(G(lm**2,14)-G(lm,14)**2,0)); full=DT(tm)>46; full=(lm>195)&(DT(tm&(lm>180))>14) if not full.any() else full; ref=np.median(BT[np.clip((BU[np.unique(hb)][:,1]*TH).astype(int),0,TH-1),np.clip((BU[np.unique(hb)][:,0]*TW).astype(int),0,TW-1)],0); print('천 색',ref); sc_=np.where(full,sd_+np.abs(BT-ref).sum(2)*.6,1e9); cy_,cx_=np.unravel_index(sc_.argmin(),sc_.shape); print('천 자리',cx_,cy_,'빈 칸',hole.sum(),'덧댄 면',len(I)); hw_=int(min(30,DT(tm)[cy_,cx_]*.65)); print('천 폭',hw_)
UVp=np.stack([(cx_+(th_/np.radians(112))*hw_)/TW,(cy_-(la_-np.radians(20))/np.radians(60)*hw_)/TH],2).reshape(-1,2); pu,pi=np.unique(I,return_inverse=True); pi=pi.reshape(-1,3); PV,PU_,PN=V[pu],UVp[pu],N[pu]
import fast_simplification as FS; q_,f_=FS.simplify(PV.astype(np.float32),pi.astype(np.int32),target_count=560); k_=cKDTree(PV).query(q_)[1]; PV,PU_,PN,pi=q_.astype(float),PU_[k_],PN[k_],f_.astype(int); n=len(PV)   # 몸 면 상한 4.5만(body3d 시험)
PV=np.r_[PV,PV-PN*.003]; PU_=np.r_[PU_,PU_]; PN=np.r_[PN,-PN]; pi=np.r_[pi,pi[:,::-1]+n]
# ── 6-2. 치마 뒤: 찢어져 뚫린 칸마다 바로 안쪽에 천을 댐. 빛깔은 칸에서 가장 가까운 겉감을 그대로 빌려 흰 줄·보랏빛 줄이 이어짐
LG=[i for i,n_ in enumerate(bn) if n_.startswith(('hips','thigh','shin','foot','spine'))]; lw=(np.isin(BJ,LG)*BW).sum(1); t_=BI2[(lw[BI2].min(1)>.6)&(BP[BI2][:,:,1].max(1)<1.19)]; tp=BP[t_]; ar=np.linalg.norm(np.cross(tp[:,1]-tp[:,0],tp[:,2]-tp[:,0]),axis=1)/2; rp=np.maximum(2,(ar/6e-6).astype(int)); t2=np.repeat(t_,rp,0); u=rg.random((len(t2),2)); f_=u.sum(1)>1; u[f_]=1-u[f_]; bc=np.c_[1-u.sum(1),u]; sq=(BP[t2]*bc[...,None]).sum(1); su=(BU[t2]*bc[...,None]).sum(1)
DY,NT=.0607,44; Y0=np.arange(.068,1.14,DY); nR=len(Y0); zc=np.zeros(nR); xc=np.zeros(nR)
for i,y_ in enumerate(Y0): m_=np.abs(sq[:,1]-y_)<.03; zc[i]=np.quantile(sq[m_,2],[.02,.98]).mean(); xc[i]=np.quantile(sq[m_,0],[.02,.98]).mean()
zc,xc=G(zc,2,mode='nearest'),G(xc,2,mode='nearest'); cxq,czq=np.interp(sq[:,1],Y0,xc),np.interp(sq[:,1],Y0,zc); an_=np.arctan2(sq[:,0]-cxq,sq[:,2]-czq)%(2*np.pi); rr=np.hypot(sq[:,0]-cxq,sq[:,2]-czq); ci=(sq[:,1]-Y0[0]+DY/2)/DY; ck=an_/(2*np.pi)*NT
R0=np.full((nR,NT),np.nan); cov=np.zeros((nR,NT,9),bool); ii,kk=np.floor(ci).astype(int),np.floor(ck).astype(int)%NT; ok_=(ii>=0)&(ii<nR); sub=np.clip(((ci-np.floor(ci))*3).astype(int),0,2)*3+np.clip(((ck-np.floor(ck))*3).astype(int),0,2)
o_=np.lexsort((rr,kk,ii)); o_=o_[ok_[o_]]; key=ii[o_]*NT+kk[o_]; ub,us,uc=np.unique(key,return_index=True,return_counts=True)
for b_,s0,n_ in zip(ub,us,uc): v=rr[o_[s0:s0+n_]]; R0.flat[b_]=v[int(n_*.6)]; g_=o_[s0:s0+n_][v>v[int(n_*.6)]-.028]; cov.reshape(-1,9)[b_,sub[g_]]=True
R1=np.where(np.isnan(R0),np.nan,R0); wv=(~np.isnan(R1)).astype(float); fl_=G(np.nan_to_num(R1),(1.3,2.0),mode=('nearest','wrap'))/np.maximum(G(wv,(1.3,2.0),mode=('nearest','wrap')),1e-6); fl_=G(fl_,(.8,1.2),mode=('nearest','wrap'))-.007
ang=np.arange(NT)*2*np.pi/NT; rear=np.abs((ang+np.pi/NT+np.pi)%(2*np.pi)-np.pi)>np.radians(68); need=np.repeat(rear[None,:],nR,0); fl_-=.02*st(1.75,1.2,np.abs((ang+np.pi)%(2*np.pi)-np.pi))[None,:]+.028*st(.93,1.10,Y0)[:,None]   # 뒤쪽은 통째로 한 장(칸마다 대면 얼룩이 짐), 옆 끝은 안으로 숨김
# 그림: 몸 그림의 빈 네모에 흰 줄·짙은 줄이 이어지는 천을 그려 씀(둘레 PW × 높이 PH 칸)
used=Image.new('L',(TW,TH)); dr=ImageDraw.Draw(used)
for t_ in BU[BI2]: dr.polygon([(float(a_*TW),float(b_*TH)) for a_,b_ in t_],fill=255,outline=255)
PW,PH=next(((w_,h_) for w_,h_ in((512,256),(384,192),(256,128),(192,96),(128,64)) if (lambda c_:c_.max()>=(w_+8)*(h_+8)*.999)(__import__('scipy.ndimage',fromlist=['x']).uniform_filter((np.asarray(used)[::2,::2]==0).astype(float),((h_+8)//2,(w_+8)//2),mode='constant')*(w_+8)*(h_+8))),(0,0)); assert PW,'그림에 빈 자리가 없음'
uf=__import__('scipy.ndimage',fromlist=['x']).uniform_filter((np.asarray(used)[::2,::2]==0).astype(float),((PH+8)//2,(PW+8)//2),mode='constant'); qy,qx=np.unravel_index(uf.argmax(),uf.shape); QX,QY=qx*2-PW//2,qy*2-PH//2; print('빈 네모',PW,PH,QX,QY)
out_=rr>np.interp(ci,np.arange(nR),np.nanmedian(R0,1))*0+fl_[np.clip(ii,0,nR-1),kk]-.02; sc_=BT[np.clip((su[:,1]*TH).astype(int),0,TH-1),np.clip((su[:,0]*TW).astype(int),0,TW-1)]
gx_=np.clip((ck/NT*PW).astype(int),0,PW-1); gy_=((1-(sq[:,1]-Y0[0]+DY/2)/(nR*DY))*PH).astype(int); g_=out_&(gy_>=0)&(gy_<PH); acc_=np.zeros((PH,PW,3)); wt=np.zeros((PH,PW)); np.add.at(acc_,(gy_[g_],gx_[g_]),sc_[g_]); np.add.at(wt,(gy_[g_],gx_[g_]),1)
def sp(sy,sx): m_=('nearest','wrap'); return np.stack([G(acc_[...,k],(sy,sx),mode=m_) for k in range(3)],2),G(wt,(sy,sx),mode=m_)[...,None]
a1,w1=sp(PH*.10,PW*.006); a2,w2=sp(PH*.3,PW*.02); cs=(a1+a2*.02)/np.maximum(w1+w2*.02,1e-6); lc=cs.mean(2); lc=G(lc,(PH*.08,PW*.004),mode=('nearest','wrap')); rear_=np.abs((np.arange(PW)/PW*2*np.pi+np.pi)%(2*np.pi)-np.pi)>.85; q_=lc/np.quantile(lc[:,rear_],.55,axis=1)[:,None]; wh=st(.98,1.22,.6*q_+.4*q_[:int(PH*.55)].mean(0)[None,:])[...,None]   # 줄마다 견주어 밝은 가닥 자리를 흰 줄로
def cols(m_): return np.median(sc_[m_],0)
WHT,DRK=cols((sc_.mean(1)>190)),cols((sc_[:,2]>sc_[:,1]*2)&(sc_[:,2]>70)); DRK=np.array([42,12,64.]); print('흰 천',WHT,'짙은 천',DRK)   # 앞자락의 짙은 보라와 같은 밝기: 더 밝으면 옷 색으로 물들 때 이 천만 환해짐
fo=G(rg.standard_normal(PW),PW*.008,mode='wrap'); fo/=fo.std(); fo=np.tile(fo,(PH,1)); fo=fo*.6+.4*np.sin(np.arange(PW)/PW*2*np.pi*22+np.linspace(0,.8,PH)[:,None]); v_=np.linspace(1,.8,PH)[:,None]
pic=(DRK*(1-wh)+WHT*wh)*np.clip(.93+.12*fo*v_,.55,1.12)[...,None]; pad=np.pad(pic,((4,4),(4,4),(0,0)),mode='edge'); BT[QY-4:QY+PH+4,QX-4:QX+PW+4]=pad
corner=lambda i,k:(lambda q_,y_,a_:[np.interp(y_,Y0,xc)+np.sin(a_)*q_,y_,np.interp(y_,Y0,zc)+np.cos(a_)*q_])(np.mean([fl_[min(max(i-d1,0),nR-1),(k-d2)%NT] for d1 in(0,1) for d2 in(0,1)]),Y0[0]-DY/2+i*DY,k*2*np.pi/NT)
SV_,SU_,SI_,vm=[],[],[],{}
def vert(i,k):
    if (i,k) not in vm: vm[(i,k)]=len(SV_); SV_.append(corner(i,k)); SU_.append([(QX+k/NT*PW)/TW,(QY+(1-i/nR)*PH)/TH])
    return vm[(i,k)]
for i,k in zip(*np.where(need)): a_,b_,c_,d_=vert(i,k),vert(i,k+1),vert(i+1,k+1),vert(i+1,k); SI_+=[[a_,b_,c_],[a_,c_,d_]]
SV_,SU_,SI_=np.array(SV_),np.array(SU_),np.array(SI_); ax_=np.c_[np.interp(SV_[:,1],Y0,xc),SV_[:,1],np.interp(SV_[:,1],Y0,zc)]; SN_=SV_-ax_; SN_[:,1]=.12; SN_/=np.linalg.norm(SN_,axis=1,keepdims=True); f_=np.cross(SV_[SI_[:,1]]-SV_[SI_[:,0]],SV_[SI_[:,2]]-SV_[SI_[:,0]]); fl2=(f_*SN_[SI_[:,0]]).sum(1)<0; SI_[fl2]=SI_[fl2][:,::-1]; print('치마 덧댄 칸',need.sum())
nh=len(PV); PV,PU_,PN,pi=np.r_[PV,SV_],np.r_[PU_,SU_],np.r_[PN,SN_],np.r_[pi,SI_+len(PV)]
# ── 7. 무게: 두건은 가까운 몸, 얼굴·머리카락은 머리뼈에서 아래로 갈수록 가슴뼈
bu=np.unique(BI2); bt_=cKDTree(BP[bu]); W16=np.zeros((len(BP),16)); [np.add.at(W16,(np.arange(len(BP)),BJ[:,k]),BW[:,k]) for k in range(4)]
def near(V,k=8): d_,i_=bt_.query(V,k=k); w_=1/(d_+.004); return (W16[bu[i_]]*w_[...,None]).sum(1)/w_.sum(1)[:,None]
def top4(M): o=np.argsort(-M,axis=1)[:,:4]; w_=np.take_along_axis(M,o,1); w_/=w_.sum(1,keepdims=True); o[w_<=0]=0; return o.astype(np.uint16),w_.astype(np.float32)
hW=np.zeros((len(HV),16)); k=st(1.50,1.60,HV[:,1]); hW[:,HJ]=k; hW[:,CJ]=1-k; fl=len(FQ2); hW[:fl]=0; hW[:fl,HJ]=1
if len(sys.argv)>5: np.savez(sys.argv[5],P=np.r_[BP,PV],N=np.r_[BN,PN],U=np.r_[BU,PU_],I=np.r_[BI2,pi+len(BP)],T=BT,FQ=HV,FI=HI_,FN=HN_,FU=HU,FT=T)
# ── 8. GLB 쓰기(쓰는 것만 다시 담음)
u,i=np.unique(BI2,return_inverse=True); i=i.reshape(-1,3); pj,pw=top4(near(PV)); hj,hw2=top4(hW); jt=g.acc(AT['JOINTS_0']).dtype
body=dict(POSITION=np.r_[BP[u],PV].astype('f4'),NORMAL=np.r_[BN[u],PN].astype('f4'),TEXCOORD_0=np.r_[BU[u],PU_].astype('f4'),JOINTS_0=np.r_[BJ[u],pj].astype(jt),WEIGHTS_0=np.r_[BW[u],pw].astype('f4')); bi=np.r_[i,pi+len(u)]
head=dict(POSITION=HV.astype('f4'),NORMAL=HN_.astype('f4'),TEXCOORD_0=HU.astype('f4'),JOINTS_0=hj.astype(jt),WEIGHTS_0=hw2)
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
for an_ in j['animations']:
    for s_ in an_['samplers']:
        for k in('input','output'): 
            if s_[k] not in memo: memo[s_[k]]=keep(s_[k])
            s_[k]=memo[s_[k]]
for i_,m_ in enumerate(j['images']): m_['bufferView']=bview(webp(BT,90) if i_==ti else g.bv(m_['bufferView']))
j['images'].append({'name':'head','mimeType':'image/webp','bufferView':bview(webp(T,90))}); j['textures'].append({'sampler':j['textures'][0]['sampler'],'extensions':{'EXT_texture_webp':{'source':len(j['images'])-1}}} if 'sampler' in j['textures'][0] else {'extensions':{'EXT_texture_webp':{'source':len(j['images'])-1}}})
j['materials'].append({'name':'head','pbrMetallicRoughness':{'baseColorTexture':{'index':len(j['textures'])-1},'metallicFactor':0,'roughnessFactor':.8}})
j['meshes'][0]['primitives']=[prim(body,bi,0)]; j['meshes'].append({'name':'head_0','primitives':[prim(head,HI_,len(j['materials'])-1)]}); bnode=next(i for i,n_ in enumerate(j['nodes']) if 'mesh' in n_); nn={'name':'head_0','mesh':len(j['meshes'])-1,'skin':j['nodes'][bnode]['skin'],'extras':{'clean':1}}; nn.update({k:j['nodes'][bnode][k] for k in('scale','translation','rotation','matrix') if k in j['nodes'][bnode]}); j['nodes'].append(nn); nid=len(j['nodes'])-1
par=next((n_ for n_ in j['nodes'] if bnode in n_.get('children',[])),None); (par['children'] if par else j['scenes'][0]['nodes']).append(nid)
j['accessors']=acs; j['bufferViews']=bvs
while len(out)%4: out.append(0)
j['buffers']=[{'byteLength':len(out)}]; J=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode(); J+=b' '*(-len(J)%4); open(outF,'wb').write(b'glTF'+struct.pack('<II',2,28+len(J)+len(out))+struct.pack('<I',len(J))+b'JSON'+J+struct.pack('<I',len(out))+b'BIN\0'+bytes(out)); print('나감',28+len(J)+len(out),'몸 면',len(bi))
