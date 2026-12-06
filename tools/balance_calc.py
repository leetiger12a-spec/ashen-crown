# 밸런스 기준 계산기 (설계 01 참고용). 수치는 src/data/defs.ts, src/game/state.ts 에서 옮겨 적음.
# 개발 단계에서 코드 상수를 직접 읽는 방식으로 교체 예정 (수치 이중 관리 방지).
import math
MD={'jelly':(1,28,5,0,7,(1,4)),'rat':(3,55,8,1,15,(3,8)),'wolf':(6,120,15,3,36,(6,14)),'gob':(8,170,19,5,52,(10,24)),'skel':(11,280,29,9,92,(18,40)),'wraith':(14,360,37,8,140,(25,55)),'imp':(17,480,47,14,210,(40,80)),'ghoul':(20,720,58,18,330,(60,110)),'dknight':(23,980,70,26,460,(80,150)),'wyrm':(22,3200,70,20,2600,(800,1500)),'lich':(28,7200,96,30,9000,(2500,4000))}
IT={'dagger':3,'sword':8,'great':15,'ember':26,'leather':3,'chain':7,'plate':12}
GM=[1,1.15,1.35,1.65,2.1]
CLS={'knight':(1,1,1,.85),'archer':(.85,.9,.8,.7),'mage':(.74,1.12,.6,1.0)} # hp,atk,def,cd
need=lambda l: math.floor(22*l**1.85)
def stat(c,lv,w,a):
  hp,am,dm,cd=CLS[c]
  atk=(6+lv*2.2+IT[w[0]]*GM[w[2]]+w[1]*2)*am
  df=(lv*.6+IT[a[0]]*GM[a[2]]+a[1]*1.5)*dm
  mhp=round((80+lv*22)*hp)
  return atk,df,mhp,cd
CASES=[(1,'rat',3,('dagger',0,0),('leather',0,0)),(2,'wolf',7,('sword',0,0),('leather',2,0)),(2,'gob',9,('sword',2,0),('leather',3,0)),(3,'skel',12,('sword',4,1),('chain',2,0)),(3,'wraith',15,('great',3,1),('chain',3,0)),(4,'imp',18,('great',4,1),('chain',4,1)),(5,'ghoul',21,('great',6,1),('plate',3,1)),(5,'dknight',24,('great',6,2),('plate',4,1))]
print('| 지역 | 몬스터(Lv) | 캐릭터 Lv | 직업 | 처치 타수 | 처치 시간(초) | 1마리당 받는 피해 | 분당 경험치 | 분당 골드 |')
print('|---|---|---|---|---|---|---|---|---|')
for z,k,lv,w,a in CASES:
  ml,mh,ma,md,mx,mg=MD[k]
  for c in CLS:
    atk,df,mhp,cd=stat(c,lv,w,a)
    hit=max(1,atk-md)*1.06; n=math.ceil(mh/hit); ttk=n*cd
    taken=max(1,ma-df)*1.06*(ttk/1.4)*(1 if c=='knight' else .4)
    per=ttk+3  # 이동·줍기 3초 가정
    print(f'| {z} | {k}({ml}) | {lv} | {c} | {n} | {ttk:.1f} | {taken:.0f} ({taken/mhp*100:.0f}% of {mhp}) | {mx*60/per:.0f} | {sum(mg)/2*60/per:.0f} |')
# 레벨업 소요(분): 해당 구간 대표 몬스터 기사 기준
print()
band=[(1,3,'rat',3,('dagger',0,0),('leather',0,0)),(3,6,'rat',4,('dagger',0,0),('leather',0,0)),(6,9,'wolf',7,('sword',0,0),('leather',2,0)),(9,12,'gob',10,('sword',2,0),('leather',3,0)),(12,15,'skel',13,('sword',4,1),('chain',2,0)),(15,18,'wraith',16,('great',3,1),('chain',3,0)),(18,21,'imp',19,('great',4,1),('chain',4,1)),(21,24,'ghoul',22,('great',6,1),('plate',3,1)),(24,28,'dknight',25,('great',6,2),('plate',4,1))]
tot=0
print('| 레벨 구간 | 필요 경험치 | 사냥터 | 기사 분당 경험치 | 소요(분) | 누적(시간) |')
print('|---|---|---|---|---|---|')
for l0,l1,k,lv,w,a in band:
  ml,mh,ma,md,mx,mg=MD[k]; atk,df,mhp,cd=stat('knight',lv,w,a)
  n=math.ceil(mh/(max(1,atk-md)*1.06)); per=n*cd+3; xm=mx*60/per
  nd=sum(need(l) for l in range(l0,l1)); mins=nd/xm; tot+=mins
  print(f'| {l0}→{l1} | {nd:,} | {k} | {xm:.0f} | {mins:.0f} | {tot/60:.1f} |')
# 보스
for k,lv,w,a in [('wyrm',22,('great',6,1),('plate',3,1)),('lich',28,('great',7,2),('plate',4,2))]:
  ml,mh,ma,md,mx,mg=MD[k]
  for c in CLS:
    atk,df,mhp,cd=stat(c,lv,w,a); dps=max(1,atk-md)*1.06/cd; ttk=mh/dps; inc=max(1,ma-df)*1.06/1.6
    print(f'boss {k} {c} lv{lv}: 처치 {ttk:.0f}초, 보스 평타 초당피해 {inc:.0f}, 버티는 시간 {mhp/inc:.0f}초 (물약 없이)')
print('offline lv20 min', 4+20*3.2, 2+20*1.1)
