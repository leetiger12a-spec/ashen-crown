// 연속 처치 효과(197): 이어 잡을수록 쓰러진 자리의 불이 커지고(다섯 단계), 단계에 오르는 순간 주인공 발밑에서 한 번 솟음. 화면은 흔들지 않음(자동 사냥을 오래 봐도 어지럽지 않게)
import { FLAMES } from '../game/streak.ts';
import type { Shapes } from './fxshape3d.ts';
const COL = FLAMES.map(f => parseInt(f.c.slice(1), 16));
/** tier 지금 단계(0~5), up 방금 오른 단계, x·y 쓰러진 자리, k 몸 크기, h 주인공 자리 */
export function streakOut(S: Shapes, tier: number, up: number, x: number, y: number, k: number, h: { x: number; y: number } | null) {
  if (tier > 0) {
    const c = COL[tier - 1], r = (.5 + .16 * tier) * k;
    S.disk('shock', x, y, c, .1, r * 1.5, .4, .35 + .1 * tier); S.spray('spark', x, .5 * k, y, 3 + 3 * tier, c, { v: 1 + .25 * tier, up: 2.4 + .5 * tier, g: 4, life: .7, size: .018 + .002 * tier, sp: r * .5 });
    if (tier >= 2) S.spray('fire', x, .25, y, 2 + tier, c, { v: .4, up: 1.4 + .3 * tier, life: .5, size: .2 + .05 * tier, sp: r * .5 });
    if (tier >= 4) S.pillar(x, y, c, .3 * k, 1.2 + .2 * tier, .6, .5);
  }
  if (up > 0 && h) {
    const c = COL[up - 1]; S.disk('shock', h.x, h.y, c, .2, 1.3 + .28 * up, .55, .8); S.disk('rune', h.x, h.y, c, .2, .9 + .14 * up, 1, .7);
    S.pillar(h.x, h.y, c, .4 + .06 * up, 1.8 + .4 * up, .9, .55); S.spray('spark', h.x, .2, h.y, 8 + 5 * up, c, { v: .9, up: 3 + .4 * up, g: 1.5, life: 1, size: .022, sp: .6 });
  }
}
