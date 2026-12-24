// 179 용병 공격·기술 효과: 방패 외침, 화살, 등불 빛, 불덩이·불기둥, 미늘창 휩쓸기, 그림자 밟기
import type { Shapes } from './fxshape3d.ts';
import type { Fx } from '../game/state';
const R = Math.random, TAU = Math.PI * 2, HIT = .3;
type M = Extract<Fx, { k: 'merc' }>;
/** 날아가는 것: w 뒤에 떠나 L 초 동안 */
const fly = (S: Shapes, f: M, kind: 'spark' | 'fire' | 'smoke', c: number, size: number, w: number, L: number, h0 = 1.35, h1 = .9, a = 1) => S.shoot(kind, [f.x, h0, f.y], [(f.tx - f.x) / L, (h1 - h0) / L, (f.ty - f.y) / L], L, c, size, 0, w, a);
export function mercFx(S: Shapes, f: M) {
  const { x, y, tx, ty } = f, sk = f.how === 'sk', a = Math.atan2(ty - y, tx - x), n = (k: number) => Math.max(3, Math.round(k * S.k));
  switch (f.v) {
    case 'dorgan':
      if (sk) { for (let i = 0; i < 3; i++) S.disk('shock', x, y, 0xffd890, .3, 4.4, .6, .9 - i * .2, .06, i * .13); S.disk('rune', x, y, 0xffc870, 0, 1.4, 1.2, .8); for (let i = 0; i < n(18); i++) { const A = i / n(18) * TAU; S.shoot('smoke', [x + Math.cos(A) * .6, .15, y + Math.sin(A) * .6], [Math.cos(A) * 4, .4, Math.sin(A) * 4], .7, 0xa89878, .5, 0, .04, .55); } S.spray('spark', x, 1.1, y, n(26), 0xffe0a0, { v: 4, up: 2.4, g: 7, life: .6, size: .03, sp: .3 }); }
      else S.arc(x, .95, y, 1.05, a - .9, .12, 1.8, .24, 0xe8ecf4, .8, .22, HIT - .08); break;
    case 'ien':
      for (let i = 0; i < 6; i++) fly(S, f, 'spark', i ? 0xc8f0a8 : 0xffffff, i ? .022 : .05, HIT - .16 + i * .012, .16); S.bolt([x, 1.35, y], [tx, .9, ty], .16, sk ? 0xb8ff90 : 0xe8f0d8, sk ? .05 : .02, HIT - .1); if (sk) { S.spray('spark', tx, .9, ty, n(14), 0xc0ff98, { v: 2.6, up: 2, g: 6, life: .5, size: .026, wait: HIT }); S.disk('ring', x, y, 0xa8e080, .3, 1.1, .4, .7); } break;
    case 'aris':
      if (sk) { S.pillar(tx, ty, 0xffe8b0, .75, 3.2, 1, .8, HIT - .1); S.disk('rune', tx, ty, 0xffe0a0, 0, 1.3, 1.3, .9, .05, HIT - .1); for (let i = 0; i < n(22); i++) { const A = R() * TAU, q = .3 + R() * .7; S.shoot('spark', [tx + Math.cos(A) * q, .15 + R() * .5, ty + Math.sin(A) * q], [0, 1 + R() * 1.2, 0], .9, i % 3 ? 0xffe6a8 : 0xffffff, .032, -.3, HIT + R() * .4); } }
      else { for (let i = 0; i < 7; i++) fly(S, f, 'spark', i % 2 ? 0xffe6a8 : 0xffffff, .05 - i * .004, HIT - .2 + i * .014, .2, 1.8); S.spray('flash', tx, .9, ty, 1, 0xffe0a0, { life: .22, size: .5, wait: HIT }); } break;
    case 'kazel': {
      const r = f.r ?? 1.3;
      if (sk) { S.disk('warn', tx, ty, 0xff6a20, 0, r, .45, .8); S.disk('scorch', tx, ty, 0xff7a30, 0, r, 2.6, 1, .035, .45); S.pillar(tx, ty, 0xff7a28, r * .5, 5, .7, 1, .42); for (let i = 0; i < n(54); i++) { const A = R() * TAU, q = Math.sqrt(R()) * r * .75, h = R(); S.shoot('fire', [tx + Math.cos(A) * q, .15, ty + Math.sin(A) * q], [Math.cos(A + 1.3) * .9, 2.2 + h * 5, Math.sin(A + 1.3) * .9], .45 + R() * .4, h > .5 ? 0xff7a28 : 0xffb050, 1 - h * .5, 0, .42 + R() * .3); } S.spray('spark', tx, .5, ty, n(34), 0xffc070, { v: r * 1.3, up: 6, g: 8, life: 1, size: .03, sp: r * .4, wait: .45 }); S.spray('smoke', tx, 1.2, ty, n(8), 0x3a302a, { v: r * .5, up: 2, life: 1.6, size: .8, a: .5, wait: .6 }); }
      else { for (let i = 0; i < 9; i++) fly(S, f, 'fire', i % 2 ? 0xff7a28 : 0xffb050, .42 - i * .03, HIT - .2 + i * .012, .2, 1.8); S.spray('fire', tx, .7, ty, n(12), 0xff8a38, { v: 1.8, up: 1.8, life: .4, size: .5, wait: HIT }); S.disk('shock', tx, ty, 0xff8a38, .1, r, .3, .7, .05, HIT); } break;
    }
    case 'brant':
      if (sk) { for (let i = 0; i < 3; i++) S.arc(x, .7 + i * .3, y, 2.3 - i * .25, a - 2.8 + i * .5, .05, 5.6, .42, i ? 0xc8d8f0 : 0xffffff, .95, .42, .1 + i * .06); S.disk('shock', x, y, 0xd8e4f4, .3, 2.7, .45, .8, .05, HIT); for (let i = 0; i < n(16); i++) { const A = i / n(16) * TAU; S.shoot('smoke', [x + Math.cos(A) * 1.6, .15, y + Math.sin(A) * 1.6], [-Math.sin(A) * 3, .5, Math.cos(A) * 3], .7, 0xb0a48c, .5, 0, .18, .55); } }
      else S.arc(x, .95, y, 1.75, a - 1.2, .14, 2.3, .3, 0xdfe8f6, .9, .32, HIT - .12); break;
    case 'nir':
      if (sk && f.r) { for (const [X, Y] of [[x, y], [tx, ty]]) { for (let i = 0; i < n(12); i++) { const A = R() * TAU; S.shoot('smoke', [X, .3 + R() * 1.2, Y], [Math.cos(A) * 1.1, .5, Math.sin(A) * 1.1], .7, 0x2a2036, .6, 0, 0, .85); } S.disk('ring', X, Y, 0x9a70e0, .2, .9, .4, .8); } S.bolt([x, .9, y], [tx, .9, ty], .22, 0x8a60d8, .12, 0); }
      else if (sk) { for (const k of [1, -1]) S.arc(tx, 1, ty, .95, a + k * .8 - 1.3, k * .5, 2.6, .28, 0xd0b0ff, 1, .3, HIT - .1 + (k > 0 ? 0 : .07)); S.spray('spark', tx, 1, ty, n(20), 0xc098ff, { v: 3.4, up: 2, g: 7, life: .5, size: .03, wait: HIT }); }
      else S.arc(x, 1, y, .9, a - .9, R() < .5 ? .4 : -.4, 1.7, .2, 0xe4dcf4, .75, .18, HIT - .1); break;
  }
}
