# 250 여자 엘프 변신 몸(src/assets/forms/<id>f_*.bin)의 머리카락 빛깔만 바꿈: 엘프 얼굴의 금발에 맞춤.
# forms.ts 굽기(npm 필요)와 같은 결과를 파이썬만으로: 머리카락 재질([0,.55,4]) 정점의 aC 를 비율로 옮김. forms.ts 의 같은 값도 함께 바꿔 둠.
# 사용: python -I formhair.py <옛 색 hex> <새 색 hex> <파일.bin>...
import sys,gzip,json,struct,numpy as np
lin=lambda h:np.array([(((h>>s)&255)/255)**2.2 for s in(16,8,0)])
a,b=(int(x,16) for x in sys.argv[1:3]); K=np.sqrt(lin(b))/np.sqrt(lin(a))
for f in sys.argv[3:]:
    z=bytearray(gzip.decompress(open(f,'rb').read())); hl=struct.unpack('<I',z[:4])[0]; h=json.loads(z[4:4+hl]); n=h['n']; at=4+hl+n*9
    hi=[i for i,p in enumerate(h['pal']) if p==[0,0.55,4]]; M=np.frombuffer(bytes(z[at+n*3:at+n*3+n]),np.uint8); m=np.isin(M,hi)
    C=np.frombuffer(bytes(z[at:at+n*3]),np.uint8).reshape(3,n).astype(float); C[:,m]=np.clip(np.round(C[:,m]*K[:,None]),0,255); z[at:at+n*3]=C.astype(np.uint8).tobytes()
    open(f,'wb').write(gzip.compress(bytes(z),9,mtime=0)); print(f,'머리카락 정점',int(m.sum()))
