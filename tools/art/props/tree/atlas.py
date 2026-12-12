# 나무 사진판 그림 만들기: python3 tools/art/props/tree/atlas.py public/lab/3d/props/tree_card.webp <tree_small_02 1K glTF 폴더(leaves_alpha.jpg 포함)>
# 찍은 틀 크기(w·below·above·h)를 출력 → src/render3d/tree3d.ts 의 TREE_CARD 에 옮김
# 나무 사진판 그림: 4방향을 같은 크기·같은 밑동 위치로 찍어 2x2 한 장(webp). 밑동 = 그림 가로 가운데, 아래에서 B 비율
import sys; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from load import load; from render import render
import numpy as np, colorsys, json; from PIL import Image
D=sys.argv[2] if len(sys.argv)>2 else '/tmp/ph/src/tree_small_02'; g,rd=load(D,'tree_small_02')
def tex(n,alpha=None,S=512):
    im=np.asarray(Image.open(f'{D}/textures/{n}').convert('RGB').resize((S,S)))
    a=np.asarray(Image.open(f'{D}/textures/{alpha}').convert('L').resize((S,S)))[...,None] if alpha else np.full((S,S,1),255,np.uint8)
    return np.concatenate([im,a],2)
T={'leaves':tex('tree_small_02_leaves_diff_1k.jpg','leaves_alpha.jpg'),'branches':tex('tree_small_02_branch_diff_1k.jpg'),'trunk':tex('tree_small_02_diff_1k.jpg')}
parts=[]; base=None
for p in g['meshes'][0]['primitives']:
    nm=g['materials'][p['material']]['name'].split('_')[-1]
    P=rd(p['attributes']['POSITION']).astype(float); N=rd(p['attributes']['NORMAL']).astype(float); UV=rd(p['attributes']['TEXCOORD_0']).astype(float); I=rd(p['indices']).reshape(-1,3).astype(np.int64)
    if nm=='trunk': base=P[P[:,1]<P[:,1].min()+.08].mean(0)
    parts.append([P,N,UV,I,T[nm],.5 if nm=='leaves' else 0])
for p in parts: p[0]=p[0]-base   # 밑동을 원점으로
HM=max(p[0][:,1].max() for p in parts)
# 판 크기(m, 원본 키 기준): 4방향 투영을 모두 담는 가장 작은 틀(가로는 밑동 기준 좌우 같게)
allP=np.concatenate([p[0] for p in parts]); ext=[]
for yaw in [45,135,225,315]:
    e,y=np.radians(45),np.radians(yaw)
    Ry=np.array([[np.cos(y),0,np.sin(y)],[0,1,0],[-np.sin(y),0,np.cos(y)]]); Rx=np.array([[1,0,0],[0,np.cos(e),-np.sin(e)],[0,np.sin(e),np.cos(e)]])
    Q=allP@(Rx@Ry).T; ext.append((np.abs(Q[:,0]).max(),Q[:,1].min(),Q[:,1].max()))
ext=np.array(ext); FW=2*ext[:,0].max()+.1; FB=ext[:,1].min()-.05; FT=ext[:,2].max()+.05
W=256; H=int(round(W*(FT-FB)/FW))
leaf=np.array(colorsys.hls_to_rgb(.27,.21,.38)); lum=lambda c: c@np.array([.2126,.7152,.0722])
atlas=Image.new('RGBA',(W*2,H*2),(0,0,0,0))
for k,yaw in enumerate([45,135,225,315]):
    # 렌더러는 여백 10px 를 두고 크기를 맞추므로, 여백 포함 크기를 넘겨 정확히 W×H 에 맞춤
    s=W/FW; lo=np.array([-FW/2+10/s,FB+10/s,0]); hi=np.array([FW/2-10/s,FT-10/s,0])
    im=render([tuple(p) for p in parts],W=W,H=H,elev=45,yaw=yaw,light=(-.5,.8,.4),rgba=True,frame=(lo-np.array([10/s,10/s,0]),hi+np.array([10/s,10/s,0])))
    a=np.asarray(im).astype(float)/255.; m=a[...,3]>.5; mean=a[m][:,:3].mean(0)
    want=.5*mean+.5*leaf; want*=max(lum(leaf)*1.35,.12)/lum(want); rgb=a[...,:3]*(want/mean); gr=lum(rgb)[...,None]; rgb=gr+(rgb-gr)*.8
    im=Image.fromarray(np.concatenate([(rgb.clip(0,1)*255).astype(np.uint8),(a[...,3:]*255).astype(np.uint8)],2),'RGBA')
    atlas.paste(im,((k%2)*W,(k//2)*H))
atlas.save(sys.argv[1],quality=82,method=6)
print(json.dumps({'w':round(FW,3),'below':round(-FB,3),'above':round(FT,3),'h':round(float(HM),2),'px':[W,H]}))
