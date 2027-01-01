// 별도 스레드: 몬스터 몸을 풀거나 지어 배열만 돌려줌(geowork.ts 가 부름)
import * as THREE from 'three';
import { fleshOf, fleshPut } from './flesh3d';
import { treantGeoOf } from './treant3d';
import { spriteGeoOf } from './sprite3d';
import { birdGeoOf } from './wing3d';
import { lootGeo } from './lootgeo3d';
import { slimReady, slimRun } from './slim3d';
import { folkGeo } from './folkbody3d';
import { kidGeo } from './kid3d';
import { addLow } from './lowdraw';
import { dump, type Job } from './geowork';

const got = async (u: string) => { const r = await fetch(u); if (!r.ok) throw new Error(String(r.status)); return new Uint8Array(await r.arrayBuffer()); };
const spirit = new Map<boolean, Promise<void>>();
async function run(j: Job): Promise<THREE.BufferGeometry> {
  if (j.k === 'slim') { await slimReady; const g = new THREE.BufferGeometry(), ix = slimRun(j.idx, j.pos, j.nor, j.target, j.kind); if (ix) g.setIndex(new THREE.BufferAttribute(ix, 1)); return g; }   // 가벼운 화질의 면 줄이기(296)
  if (j.k === 'folk') { const g = j.key === 'boy' || j.key === 'girl' ? kidGeo(j.key) : folkGeo(j.key); if (g.userData.full) g.setIndex(g.userData.full as THREE.BufferAttribute); else addLow(g); return g; }   // 쥔 손이 있는 몸은 두 손 면을 다 넘기고 받는 쪽에서 고름
  if (j.k === 'loot') return lootGeo(j.key, j.low);
  if (j.k === 'flesh') return fleshOf(await got(j.url), j.lite);
  if (j.k === 'sprite') {   // 정령은 구운 옷·손·가면 조각을 함께 씀
    let p = spirit.get(j.lite); if (!p) { p = got(j.url!).then(b => fleshPut('spirit', j.lite, b)); spirit.set(j.lite, p); p.catch(() => spirit.delete(j.lite)); }
    await p; return spriteGeoOf(j.n, j.lite);
  }
  return (j.k === 'treant' ? treantGeoOf : birdGeoOf)(j.n, j.lite);
}
self.onmessage = (e: MessageEvent<{ id: number; j: Job }>) => {
  const { id, j } = e.data, post = self.postMessage.bind(self) as unknown as (m: unknown, t?: Transferable[]) => void;
  run(j).then(g => { const { p, move } = dump(g); post({ id, p }, move); }).catch(err => post({ id, err: String(err) }));
};
