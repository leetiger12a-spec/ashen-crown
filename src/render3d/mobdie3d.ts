// 일반 몬스터 쓰러짐(3D v140, 그림만): 몸 재질(소리와 같은 표 audio/kind)대로 부서짐. 맞는 순간 조각이 튀고 → 몸이 바닥에 닿을 때 먼지 → 사라지는 동안 잔향.
import type { Mat } from '../audio/kind.ts';
import type { Shapes } from './fxshape3d.ts';

/** 몸이 바닥에 닿는 때(mob3d DIE_HIT 근처)와 땅으로 꺼지기 시작하는 때(초) */
export const DIE_BEAT = { land: .85, sink: 1 } as const;
const R = Math.random, TAU = Math.PI * 2, BONE = 0xd8ccb0, STEEL = 0x4a4f58, WOODC = 0x6a4a2c;
/** 빛깔 a 를 b 쪽으로 k 만큼 */
const blend = (a: number, b: number, k: number) => [16, 8, 0].reduce((s, q) => s | Math.round((a >> q & 255) * (1 - k) + (b >> q & 255) * k) << q, 0);

/** k = 몸 크기 배율(.55~2.2). 한 번에 여럿이 쓰러져도 되게 한 마리 40칸 아래 */
export function mobOut(S: Shapes, mat: Mat, c: number, x: number, y: number, k: number) {
  const h = .75 * k, r = .5 * k, L = DIE_BEAT.land, dust = (col: number, n: number, a = .55) => { n = Math.max(3, Math.round(n * S.k)); for (let i = 0; i < n; i++) { const A = (i + R() * .6) / n * TAU; S.shoot('smoke', [x + Math.cos(A) * r * .5, .1, y + Math.sin(A) * r * .5], [Math.cos(A) * 1.5 * k, .35 + R() * .3, Math.sin(A) * 1.5 * k], .8 + R() * .3, col, .42 * k, 0, L + R() * .06, a); } };
  switch (mat) {
    case 's':   // 돌: 덩어리가 깨져 구르고 금 간 바닥
      S.spray('rock', x, h, y, 11, blend(0x7a7064, c, .2), { v: 2.7, up: 3.3, g: 9.8, life: 1.7, size: .24 * k, sp: r * .6 }); S.spray('rock', x, h * .7, y, 10, blend(0x8a8074, c, .2), { v: 3.6, up: 3.6, g: 9.8, life: 1.3, size: .11 * k, sp: r }); S.disk('scorch', x, y, 0x3a342c, 0, r * 1.7, 1.6, .5, .035, L); S.disk('shock', x, y, 0xb0a48e, .1, r * 2.2, .4, .4, .05, L); dust(0x8a7c6c, 8, .7); break;
    case 'b':   // 뼈: 마디가 흩어짐
      S.spray('ice', x, h, y, 12, BONE, { v: 2.5, up: 2.9, g: 9.8, life: 1.5, size: .105 * k, sp: r * .5 }); S.spray('rock', x, h * 1.3, y, 5, blend(BONE, 0x8a7a5a, .4), { v: 2, up: 3.2, g: 9.8, life: 1.4, size: .09 * k, sp: r * .3 }); dust(0xb4a88e, 6); break;
    case 'j':   // 물렁한 몸: 터져 방울이 튀고 웅덩이가 남음
      S.spray('smoke', x, h * .5, y, 6, c, { v: 1.8, up: 1.6, g: 5, life: .55, size: .5 * k, a: .75 }); S.spray('smoke', x, h * .5, y, 14, blend(c, 0xffffff, .15), { v: 2.6, up: 3.6, g: 10, life: .8, size: .17 * k, sp: r * .5 }); S.spray('spark', x, h * .5, y, 8, blend(c, 0xffffff, .4), { v: 3, up: 3.4, g: 10, life: .6, size: .03 * k, sp: r * .5 }); S.disk('ring', x, y, c, .1, r * 2, .5, .8); S.disk('ring', x, y, c, r * .4, r * 1.3, 1.2, .5, .045, .12); break;
    case 'm':   // 갑옷: 불티와 떨어지는 쇳조각
      S.spray('spark', x, h * 1.1, y, 12, 0xffd89a, { v: 4.4, up: 2.2, g: 9, life: .5, size: .024 }); S.spray('rock', x, h, y, 7, STEEL, { v: 1.9, up: 2.4, g: 9.8, life: 1.4, size: .14 * k, sp: r * .5 }); S.spray('spark', x, .1, y, 6, 0xffc878, { v: 2.6, up: 1.4, g: 9, life: .35, size: .02, sp: r, wait: L }); dust(0x8a8074, 6); break;
    case 'w':   // 나무: 껍질 조각과 떨어지는 잎
      S.spray('rock', x, h, y, 12, WOODC, { v: 2.4, up: 2.8, g: 9.8, life: 1.4, size: .13 * k, sp: r * .6 }); S.spray('rock', x, h * .8, y, 5, blend(WOODC, 0x2a1c10, .4), { v: 1.8, up: 2.4, g: 9.8, life: 1.4, size: .11 * k, sp: r * .5 }); S.spray('rock', x, h * 2.4, y, 10, blend(c, 0x5a8a2a, .6), { v: .9, up: .5, g: 1.4, life: 1.6, size: .06 * k, sp: r * 1.6 }); dust(0x7a6a50, 6); break;
    case 'g':   // 수정: 반짝이며 산산이 깨짐
      S.spray('ice', x, h, y, 15, blend(c, 0xffffff, .25), { v: 3, up: 3, g: 9.8, life: 1.3, size: .12 * k, sp: r * .5 }); S.spray('flash', x, h, y, 1, c, { life: .22, size: 1.3 * k }); S.spray('spark', x, h, y, 12, 0xffffff, { v: 3.4, up: 2.6, g: 5, life: .7, size: .024 }); S.disk('shock', x, y, c, .1, r * 2, .4, .7); break;
    case 'e':   // 바람 같은 몸: 넋이 감겨 오르며 흩어짐
      for (let i = 0; i < 3; i++) S.arc(x, h * (.5 + i * .55), y, r * (1.15 - i * .2), i * 2.1, .12 * (i % 2 ? -1 : 1), 5, .75, c, .8, .34, .15 + i * .13); for (let i = 0, n = Math.round(16 * S.k); i < n; i++) { const A = R() * TAU, q = r * (.3 + R() * .8); S.shoot('spark', [x + Math.cos(A) * q, .2 + R() * h, y + Math.sin(A) * q], [Math.cos(A + 1.4) * .7, 1.2 + R() * 1.3, Math.sin(A + 1.4) * .7], .9 + R() * .5, i % 3 ? c : 0xffffff, .032, -.4, .1 + i / n * .8); } S.spray('smoke', x, h, y, 4, blend(c, 0xc8d4e0, .5), { v: .8, up: 1.2, life: 1.1, size: .5 * k, a: .45, wait: .25 }); break;
    default:   // 살: 맞은 자리에서 가죽·천 조각이 튀고, 넘어지며 땅이 눌려 흙이 튀고 짙은 얼룩이 번짐(v141 에서 더 또렷하게)
      S.spray('smoke', x, h, y, 5, blend(c, 0x4a2c24, .7), { v: 1.8, up: 1.1, life: .7, size: .5 * k, a: .75 }); S.spray('rock', x, h, y, 8, blend(c, 0x5a3426, .55), { v: 2.5, up: 2.9, g: 9.8, life: 1.3, size: .085 * k, sp: r * .5 }); S.spray('spark', x, h, y, 7, 0xffc890, { v: 3.6, up: 2, g: 8, life: .35, size: .022 });
      S.spray('rock', x, .08, y, 9, 0x6a5844, { v: 2.1, up: 2.6, g: 9.8, life: .9, size: .085 * k, sp: r, wait: L }); S.disk('scorch', x, y, 0x2c1a14, .1, r * 1.8, 1.7, .6, .035, L); S.disk('shock', x, y, 0xa08c70, .1, r * 2.1, .4, .4, .05, L); dust(0x8a7c68, 10, .75);
  }
  // 꺼지는 동안 오르는 넋불 몇 점(예전 연출을 이어감)
  if (mat !== 'e') for (let i = 0, n = Math.max(3, Math.round(6 * S.k)); i < n; i++) { const A = i / n * TAU + R(); S.shoot('spark', [x + Math.cos(A) * r * .6, .15, y + Math.sin(A) * r * .6], [Math.cos(A + 1) * .2, .9 + R() * .7, Math.sin(A + 1) * .2], 1, blend(c, 0xdfefff, .6), .026, 0, DIE_BEAT.sink - .1 + R() * .35); }
}
