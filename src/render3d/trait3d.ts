// 238 무기 특기의 그림. 기본 공격 위에 얹히므로 짧고(0.45초 안) 가볍게, 스킬보다 눈에 띄지 않게. 연출 줄이기면 조각이 절반.
import type { Fx } from '../game/state';
import type { Shapes } from './fxshape3d.ts';
const STEEL = 0xe8eef8, GOLD = 0xffd88a, WIND = 0xcfe8b0, MANA = 0xb890ff;
/** 화면 흔들림 세기를 돌려줌 */
export function traitOut(S: Shapes, f: Extract<Fx, { k: 'trait' }>, low: boolean): number {
  const { x, y, tx, ty, r } = f, dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, yaw = Math.atan2(dy, dx), n = (v: number) => Math.max(2, Math.round(v * (low ? .5 : 1)));
  switch (f.id) {
    case 'combo': for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, w = .07 + .09 * i; S.arc(tx - ux * .7, 1.05 + .12 * s, ty - uy * .7, 1.05, yaw, .95 * s, 1.7 * s, .17, STEEL, .95, .16, w); S.shoot('flash', [tx, 1.05 + .15 * s, ty], [0, 0, 0], .13, STEEL, .34, 0, w, .8); } return 0;   // 엇갈린 두 번의 찌르기
    case 'keen': S.disk('ring', tx, ty, 0xff8a70, .95, .35, .4, .85); S.arc(tx - ux * .6, 1.1, ty - uy * .6, 1.2, yaw, .1, 2.2, .22, 0xffb0a0, .9, .12); return 0;   // 급소를 겨눈 고리가 좁혀짐
    case 'parry': S.shoot('flash', [x + ux * .55, 1.15, y + uy * .55], [0, 0, 0], .14, GOLD, .7, 0, 0, .95); S.spray('spark', x + ux * .55, 1.15, y + uy * .55, n(18), GOLD, { v: 4.6, up: 2.2, g: 9, life: .38, size: .022 }); S.arc(x, 1.1, y, 1.35, yaw, -.7, -2.8, .24, STEEL, 1, .3, .1); return 2;   // 칼날끼리 부딪는 불꽃 → 되베기
    case 'sweep': S.arc(x, .95, y, r * .96, yaw, .1, 3.5, .32, STEEL, 1, .5); S.arc(x, .8, y, r * .72, yaw, .08, 3.1, .28, GOLD, .55, .2, .03); for (let i = 0, M = n(8); i < M; i++) { const a = yaw + (i / (M - 1) - .5) * 2.8; S.shoot('smoke', [x + Math.cos(a) * r * .75, .1, y + Math.sin(a) * r * .75], [Math.cos(a) * 1.4, .25, Math.sin(a) * 1.4], .5, 0x8a8074, .28, 0, .05, .45); } return 3.5;   // 앞을 크게 가르는 반원
    case 'volley': for (let i = 0; i < 2; i++) S.arc(x + ux * .3, 1.2, y + uy * .3, .6 + .15 * i, yaw, 1.2 * (i ? -1 : 1), 1.5, .2, WIND, .8, .1, .08 * i); return 0;
    case 'calm': S.disk('ring', x, y, WIND, 1.1, .4, .45, .8); S.shoot('flash', [x + ux * .4, 1.3, y + uy * .4], [0, .1, 0], .3, 0xf4ffe0, .3, 0, .1, .9); return 0;   // 숨이 모임
    case 'pierce': for (let i = 0, M = n(12); i < M; i++) { const q = i / M * r; S.shoot('spark', [tx + ux * q, 1.05, ty + uy * q], [ux * 7, .1, uy * 7], .26, i % 3 ? STEEL : WIND, .03, 0, i * .008); } S.disk('shock', tx, ty, WIND, .1, .9, .26, .6); return 0;   // 뒤로 꿰뚫고 나가는 빛줄기
    case 'flow': return 0;
    case 'echo': S.disk('ring', tx, ty, MANA, .2, 1.3, .42, .9, .9, .16); S.shoot('flash', [tx, 1.05, ty], [0, 0, 0], .24, MANA, .7, 0, .2, .85); S.spray('spark', tx, 1.05, ty, n(10), MANA, { v: 2.6, up: 1.6, g: 3, life: .45, size: .022, wait: .22 }); return 0;   // 한 박자 뒤 한 번 더
    case 'blast': S.disk('shock', tx, ty, MANA, .2, r * 1.05, .36, .9, .06); S.disk('ring', tx, ty, 0xe8d8ff, .2, r, .32, .7, .7); S.spray('spark', tx, .9, ty, n(20), MANA, { v: r * 2.4, up: 1.4, g: 4, life: .42, size: .026 }); return 1.5;
  }
}
