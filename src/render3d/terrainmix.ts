// 3D 땅 꼭짓점 섞기 계산(시험에서 바로 부를 수 있게 지도·three 만 불러옴)
import * as THREE from 'three';
import { map, W, H, Tl, hash, zoneAt } from '../world/map.ts';
import { STYLE } from '../render/style.ts';
import { LAND, isBlock } from './lands.ts';
import { EARTH, hueOf } from './zonelook.ts';

/** 칸 종류 → [바닥 그림 번호(0 풀, 1 모래, 2 흙, 3 물, 4 그림 없음), 색] */
export const KIND: Record<number, [number, number]> = {
  [Tl.G]: [0, 0xb2c49a], [Tl.TR]: [0, 0x94aa78], [Tl.DK]: [0, 0x7f9a66], [Tl.FO]: [4, 0x8e897f],
  [Tl.PA]: [1, 0xa88e6a], [Tl.WA]: [3, 0x6f6552], [Tl.AS]: [2, 0x6b625b], [Tl.RK]: [2, 0x7a7266],
  [Tl.ST]: [4, 0x8e897f], [Tl.WL]: [4, 0x7d776d], [Tl.HS]: [4, 0x8a8276], [Tl.DF]: [2, 0x55505e], [Tl.DW]: [4, 0x36303f],
};

/** 꼭짓점(gx,gy) 둘레 칸 4개의 섞임 비율·색·높이(시험에서 씀). gr·pv = 색 가운데 풀·돌바닥 몫(비율이 곱해진 값): 경계에서 풀 색과 돌 색이 서로 물들지 않게 나눠 칠함 */
export function vertexMix(gx: number, gy: number) {
  const w = [0, 0, 0, 0, 0], c = new THREE.Color(), col = new THREE.Color(0, 0, 0), gr = new THREE.Color(0, 0, 0), pv = new THREE.Color(0, 0, 0); let n = 0, h = 0;
  for (const [dx, dy] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) {
    const x = gx + dx, y = gy + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue;
    const t = map[y * W + x]; if (t === Tl.VD) continue;
    const [k, hx] = KIND[t] ?? [4, 0x555555];
    const z = zoneAt(x, y), L = LAND[z], blk = isBlock(x, y), e = L && (blk || t === Tl.AS || t === Tl.RK) ? L.rock : t === Tl.AS || t === Tl.RK ? EARTH[z] : t === Tl.HS && STYLE.dark[z] ? 0x55505e : undefined;
    const kk = blk ? 2 : k; w[kk]++; c.setHex(e ?? hx); if (L && e) c.multiplyScalar(.5); if (L && k === 0) c.setRGB(...L.grass).multiplyScalar(t === Tl.TR ? .8 : 1); if (!blk && k === 4 || t === Tl.DF) c.multiply(hueOf(z, STYLE.dark[z] ? .3 : .4)); c.multiplyScalar(.92 + hash(x, y, 7) * .16); col.add(c); if (kk === 0) gr.add(c); else if (kk === 4) pv.add(c); h += t === Tl.WA ? -.1 : 0; n++;
  }
  if (n) { for (let i = 0; i < 5; i++) w[i] /= n; for (const q of [col, gr, pv]) q.multiplyScalar(1 / n); h /= n; }
  return { w, col, gr, pv, h, n };
}
