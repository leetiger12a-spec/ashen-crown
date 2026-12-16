// 길찾기 비용: 장별 행 구간에서 무작위 두 칸 길찾기 300번 평균(ms). 사용: node tools/perf/path.ts
import { findPath, blocked, W, H } from '../../src/world/map.ts';
const rows=[[10,20],[150,170],[250,290],[450,480],[505,550]];
for (const [a,b] of rows){ let pts=[]; for(let y=a;y<b;y++)for(let x=1;x<W-1;x++) if(!blocked(x,y)) pts.push([x,y]);
 const t=performance.now(); let n=0,len=0; for(let i=0;i<300;i++){const p=pts[(i*7919)%pts.length],q=pts[(i*104729)%pts.length]; const r=findPath(p[0],p[1],q[0],q[1]); n++; len+=r?r.length:0;}
 console.log(`rows ${a}-${b}: ${((performance.now()-t)/n).toFixed(3)} ms/path avg len ${(len/n).toFixed(0)}`);}
