# 마법사 치마 뒤(234): 찢긴 가닥을 떼고, 앞자락과 짝이 맞는 주름 천 한 장으로 바꿈. 몸 GLB(mage.py 가 쓴 것)를 받아 다시 씀. 뼈대·동작·얼굴은 그대로.
# 사용: python -I mageskirt.py <mage_lo.glb> <나갈.glb>   (numpy·scipy·pillow)
import sys,json,struct,io,numpy as np; from PIL import Image; from scipy.ndimage import gaussian_filter as G,gaussian_filter1d as G1,map_coordinates as MC,distance_transform_edt as DT; from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as CC
inF,outF=sys.argv[1:3]; rg=np.random.default_rng(3); st=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
TY={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}; WD=dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4,MAT4=16)
b=open(inF,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); B=b[28+n:]
def bv(i): v=j['bufferViews'][i]; o=v.get('byteOffset',0); return B[o:o+v['byteLength']]
def acc(i): a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; assert not v.get('byteStride'); return np.frombuffer(B,TY[a['componentType']],a['count']*WD[a['type']],v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,WD[a['type']])
pr=j['meshes'][0]['primitives'][0]; AT=pr['attributes']; P,N,U,J,W=[acc(AT[k]).astype(float) for k in('POSITION','NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0')]; J=J.astype(int); I=acc(pr['indices']).reshape(-1,3).astype(int)
bn=[j['nodes'][i]['name'] for i in j['skins'][0]['joints']]; ti=j['textures'][j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['extensions']['EXT_texture_webp']['source']; T=np.asarray(Image.open(io.BytesIO(bv(j['images'][ti]['bufferView']))).convert('RGB')).astype(float); S=T.shape[0]
# ── 1. 230 에서 댄 천(마지막 덩어리)을 찾고, 남은 치마 겉을 둘레·높이로 펼침
l=CC(coo_matrix((np.ones(len(I)*2),np.r_[I[:,[0,1]],I[:,[1,2]]].T),shape=(len(P),)*2))[1]; last=l[I[-1,0]]; old=l[I[:,0]]==last; pu=U[l==last]*S; QX,QY=12,588; assert abs(pu[:,1].min()-QY)<1.5 and abs(pu[:,1].max()-QY-256)<1.5,'230 의 천이 아님'
LG=[i for i,q in enumerate(bn) if q.startswith(('hips','thigh','shin','foot'))]; lw=(np.isin(J,LG)*W).sum(1); rob=~old&(lw[I].min(1)>.6)&(P[I][:,:,1].max(1)<1.17)
t_=P[I[rob]]; ar=np.linalg.norm(np.cross(t_[:,1]-t_[:,0],t_[:,2]-t_[:,0]),axis=1)/2; r_=np.repeat(np.where(rob)[0],np.maximum(3,(ar/1e-6).astype(int))); u=rg.random((len(r_),2)); f=u.sum(1)>1; u[f]=1-u[f]; bc=np.c_[1-u.sum(1),u]
mix=lambda A:(A[I[r_]]*bc[...,None]).sum(1); q=mix(P); uv=mix(U); px=T[np.clip((uv[:,1]*S).astype(int),0,S-1),np.clip((uv[:,0]*S).astype(int),0,S-1)]
Y=np.arange(.02,1.18,.04); mid=lambda k:G1(np.array([np.quantile(q[np.abs(q[:,1]-y)<.03,k],[.02,.98]).mean() for y in Y]),2); xc,zc=mid(0),mid(2); C=lambda y:(np.interp(y,Y,xc),np.interp(y,Y,zc))
def polar(V): cx,cz=C(V[...,1]); return np.degrees(np.arctan2(V[...,0]-cx,V[...,2]-cz)),np.hypot(V[...,0]-cx,V[...,2]-cz)
an,rr=polar(q); D,HH=4,480; X=((an+180)*D).astype(int)%(360*D); V=((1.16-q[:,1])*400).astype(int); k=(V>=0)&(V<HH); o=np.argsort(rr); o=o[k[o]]; sky=np.zeros((HH,360*D,3)); rad=np.zeros((HH,360*D)); sky[V[o],X[o]]=px[o]; rad[V[o],X[o]]=rr[o]   # 가장 바깥 겉감만
hole=rad==0; e=DT(hole,return_distances=False,return_indices=True); skyF,radF=sky[e[0],e[1]],rad[e[0],e[1]]
# ── 2. 뗄 면: 옆 흰 자락부터 뒤쪽 전부. 앞의 보랏빛 자락(±78도 안)과 허리 아래 멀쩡한 윗단, 주머니는 남김
c=P[I].mean(1); ca,cr=polar(c); cu=U[I].mean(1); cp=T[np.clip((cu[:,1]*S).astype(int),0,S-1),np.clip((cu[:,0]*S).astype(int),0,S-1)]; white=(cp.min(1)>88)&(cp.max(1)-cp.min(1)<70); brown=(cp[:,0]>cp[:,2]+6)&(cp.max(1)<130)
vio_=(cp[:,2]>cp[:,1]*1.6)&(cp[:,2]>18); cutY=lambda a:1.045+.045*st(112,126,np.abs(a))+.018*st(146,153,np.abs(a)); cut=rob&(np.abs(ca)>66)&(c[:,1]<cutY(ca))&((np.abs(ca)>80)|white)&~(brown&(c[:,1]>.95)&(np.abs(ca)<112))|rob&(np.abs(ca)>58)&(c[:,1]<.13)&~vio_; drop=cut|old; print('뗀 면',cut.sum(),'옛 천',old.sum())
# ── 3. 새 천의 모양: 겉감의 바깥 자리를 고르게 잇고 아래로 갈수록 주름. 양 끝은 보랏빛 앞자락 안으로
A0,A1,NA,NY=66,294,112,26; ga=np.linspace(A0,A1,NA+1); gy=np.linspace(1.145,.036,NY+1); AA,YY=np.meshgrid(ga,gy)
w=(~hole).astype(float); sm=G(rad*w,(14,26),mode=('nearest','wrap'))/np.maximum(G(w,(14,26),mode=('nearest','wrap')),1e-3); at=lambda M,a,y,o_=1:MC(M,[(1.16-y)*400,((a+180)%360)*D],order=o_,mode='nearest')
base=at(sm,AA,YY); fr=at(G(radF,(5,3)),AA,YY); side=np.minimum(AA-A0,A1-AA); R=base; R=np.maximum.accumulate(R,axis=0); R=G(R,(1.2,2.2),mode='nearest')
fold=np.sin(np.radians(AA-A0)*360/ (A1-A0)*13+.5*np.sin(YY*3.1))*.62+np.sin(np.radians(AA-A0)*360/(A1-A0)*7+1.3)*.38; amp=.021*st(1.04,.25,YY)*st(4,22,side); R=R+fold*amp+.004*st(1.0,.8,YY)
tuck=fr-.012; R=R*st(8,20,side)+tuck*(1-st(8,20,side)); CT=cutY(180-np.abs(180-AA)); R=np.where(YY>CT-.02,np.minimum(R,fr-.007+.007*st(CT+.015,CT-.03,YY)),R)   # 윗단은 남은 겉감 바로 안쪽
cx,cz=C(YY); GP=np.stack([cx+np.sin(np.radians(AA))*R,YY,cz+np.cos(np.radians(AA))*R],2); GP[-1,:,1]+=.004*np.sin(np.radians(ga)*9)
# ── 4. 그림: 뒤 가운데 흰 폭은 앞자락(수놓은 가장자리째)을, 보랏빛 폭은 앞 보랏빛 자락을 펼친 그림에서 옮겨 와 윗단의 줄 자리에 맞춤
PW,PH=512,256; pa=np.linspace(A0,A1,PW)[None,:].repeat(PH,0); py=np.linspace(gy[0],gy[-1],PH)[:,None].repeat(PW,1); off=np.abs(pa-180); E1,E2=30,71
samp=lambda M,a,y:np.stack([MC(M[...,k_],[(1.16-y)*400,((a+180)%360)*D],order=1,mode='nearest') for k_ in range(3)],2)
# 가운데 흰 폭 · 보랏빛 폭의 끝(뒤에서 잰 각도)
fc=samp(skyF,-2.5+(180-pa)/E1*35.5,np.interp(py,[.02,1.1],[.062,1.08])); vio=samp(skyF,-46-(off-E1)/(E2-E1)*28,np.interp(py,[.02,1.1],[.062,.86])); wh_=np.median(px[(px.min(1)>175)],0)
pf=fold_=np.array(np.sin(np.radians(pa-A0)*360/(A1-A0)*13+.5*np.sin(py*3.1))*.62+np.sin(np.radians(pa-A0)*360/(A1-A0)*7+1.3)*.38); sh=1+(.13+.09*st(E2-2,E2+2,off))*pf*st(1.05,.5,py)
plain=wh_[None,None]*(.93-.25*st(.22,.03,py))[...,None]*(1-np.array([0,.01,.05])*st(.35,.03,py)[...,None])
soft=lambda e_,w_=.6:st(e_-w_,e_+w_,off)[...,None]; pic=fc*(1-soft(E1))+vio*soft(E1); pic=pic*(1-soft(E2))+plain*soft(E2); seam=(np.exp(-((off-E1)/.7)**2)+np.exp(-((off-E2)/.7)**2))[...,None]; pic=pic*(1-.35*seam)*sh[...,None]
ct_=cutY(180-off); top=st(ct_-.035,ct_+.005,py)[...,None]; near_=samp(np.stack([G(skyF[...,k_],(3,5)) for k_ in range(3)],2),pa,np.maximum(py,ct_+.012)); pic=pic*(1-top)+near_*top; pic=np.clip(pic,0,255)
T[QY-4:QY+PH+4,QX-4:QX+PW+4]=np.pad(pic,((4,4),(4,4),(0,0)),mode='edge')
GU=np.stack([(QX+.5+(AA-A0)/(A1-A0)*(PW-1))/S,(QY+.5+(gy[0]-YY)/(gy[0]-gy[-1])*(PH-1))/S],2)
# ── 5. 면·법선·무게(떼기 전 겉감에서 재서 고르게)
m=NA+1; id_=np.arange((NY+1)*m).reshape(NY+1,m); a_,b_,c_,d_=[x.ravel() for x in(id_[:-1,:-1],id_[:-1,1:],id_[1:,1:],id_[1:,:-1])]; GI=np.r_[np.c_[a_,d_,c_],np.c_[a_,c_,b_]]; V_=GP.reshape(-1,3); fn=np.cross(V_[GI[:,1]]-V_[GI[:,0]],V_[GI[:,2]]-V_[GI[:,0]]); GN=np.zeros_like(V_); [np.add.at(GN,GI[:,k_],fn) for k_ in range(3)]; GN/=np.maximum(np.linalg.norm(GN,axis=1,keepdims=True),1e-12)
if (GN*np.c_[np.sin(np.radians(AA)).ravel(),np.zeros(AA.size),np.cos(np.radians(AA)).ravel()]).sum()<0: GI=GI[:,::-1]; GN=-GN
rv=np.unique(I[rob]); D16=np.zeros((len(rv),16)); [np.add.at(D16,(np.arange(len(rv)),J[rv,k_]),W[rv,k_]) for k_ in range(4)]; D16[:,[i for i in range(16) if i not in LG]]=0; D16/=D16.sum(1,keepdims=True)
d,i_=cKDTree(P[rv]).query(V_,k=24); w=1/(d+.012); GW=(D16[i_]*w[...,None]).sum(1)/w.sum(1)[:,None]; GW=GW.reshape(NY+1,m,16); s_=G(GW,(1.6,5,0),mode='nearest'); mx=st(3,16,side)[...,None]; GW=(GW*(1-mx)+s_*mx).reshape(-1,16); o=np.argsort(-GW,axis=1)[:,:4]; w4=np.take_along_axis(GW,o,1); w4/=w4.sum(1,keepdims=True); o[w4<=0]=0
# ── 6. 쓰기: 바뀐 것만 새로, 나머지는 그대로 옮김
ki=I[~drop]; u,inv=np.unique(ki,return_inverse=True); bi=np.r_[inv.reshape(-1,3),GI+len(u)]; jt=TY[j['accessors'][AT['JOINTS_0']]['componentType']]
new={AT['POSITION']:np.r_[P[u],V_].astype('f4'),AT['NORMAL']:np.r_[N[u],GN].astype('f4'),AT['TEXCOORD_0']:np.r_[U[u],GU.reshape(-1,2)].astype('f4'),AT['JOINTS_0']:np.r_[J[u],o].astype(jt),AT['WEIGHTS_0']:np.r_[W[u],w4].astype('f4'),pr['indices']:bi.astype(np.uint16 if len(u)+len(V_)<65536 else np.uint32).ravel()}
buf=io.BytesIO(); Image.fromarray(T.astype(np.uint8)).save(buf,'WEBP',quality=90,method=6); im={j['images'][ti]['bufferView']:buf.getvalue()}; by={j['accessors'][i]['bufferView']:(i,a) for i,a in new.items()}; assert len(by)==len(new)
out=bytearray()
for i,v in enumerate(j['bufferViews']):
    if i in by: ai,a=by[i]; d_=a.tobytes(); A=j['accessors'][ai]; A['count']=len(a); A['componentType']={v_:k_ for k_,v_ in TY.items()}[a.dtype.type]
    else: d_=im.get(i) or bv(i)
    if i in by and 'min' in A: A['min'],A['max']=np.atleast_1d(a.min(0)).tolist(),np.atleast_1d(a.max(0)).tolist()
    while len(out)%4: out.append(0)
    v['byteOffset']=len(out); v['byteLength']=len(d_); out.extend(d_)
while len(out)%4: out.append(0)
j['buffers']=[{'byteLength':len(out)}]; J_=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode(); J_+=b' '*(-len(J_)%4)
open(outF,'wb').write(struct.pack('<III',0x46546C67,2,28+len(J_)+len(out))+struct.pack('<II',len(J_),0x4E4F534A)+J_+struct.pack('<II',len(out),0x004E4942)+bytes(out)); print('면',len(bi),'정점',len(u)+len(V_),'용량',28+len(J_)+len(out))
Image.fromarray(pic.astype(np.uint8)).save('/tmp/w/pic.png') if len(sys.argv)>3 else None
