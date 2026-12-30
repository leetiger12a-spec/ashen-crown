// 237 사람 모습 변신의 등장 그림. 갑옷은 판이 발부터 머리로 차례로 날아와 잠기고, 쿵 내려서며 땅이 갈라짐. 숲은 바람에 실린 잎, 마법은 층층이 올라오는 문양.
// 단계(0~4)가 오를수록 판·고리·빛기둥이 늘고, 높은 단계에서만 금빛(235 "레벨이 올라갈수록 화려해 져야돼", "금빛으로"). 때는 data/arrive.ts.
import { SWAP_K, type Arrive } from '../data/arrive.ts';
import type { Shapes } from './fxshape3d.ts';
import type { How, MorphLook } from './morph3d.ts';
const R = Math.random, TAU = Math.PI * 2, j = (k: number) => (R() - .5) * 2 * k, GOLD = 0xffc860, HOT = 0xfff0c8;
type Ring = (c: number, s0: number, s1: number, t: number, a: number) => void;
const steel = (c: number) => { let o = 0; for (const s of [16, 8, 0]) o |= Math.min(255, Math.round((c >> s & 255) * .6 + 78)) << s; return o; };
/** 화면 흔들림 세기를 돌려줌 */
export function arrive(S: Shapes, beat: 'gather' | 'burst' | 'land', how: How, x: number, y: number, L: MorphLook, A: Arrive, low: boolean, ring: Ring): number {
  const { glow, hide, sub, h, r } = L, T = A.tier, k = how === 'swap' ? .7 : 1, q = (low ? .5 : 1) * S.k, n = (v: number) => Math.max(2, Math.round(v * k * q)), hi = T >= 3, c = hi ? GOLD : glow, D = A.in * (how === 'swap' ? SWAP_K : 1);
  const at = (a: number, d: number, p: number) => [x + Math.cos(a) * d, p, y + Math.sin(a) * d], go = (p: number[], z: number[], t: number) => [(z[0] - p[0]) / t, (z[1] - p[1]) / t, (z[2] - p[2]) / t];
  if (A.kin === 'plate') {
    if (beat === 'gather') {   // 판이 발부터 머리로 차례로 와서 잠김. 잠기는 자리마다 불티
      const N = n(12 + 4 * T), P = steel(hide); ring(c, 1.5 + r, .3, D, .4); if (T >= 2) S.disk('rune', x, y, c, 0, 1.15 + .16 * T, D + .3, .8, .05);
      for (let i = 0; i < N; i++) { const u = i / N, w = u * D * .5, t = D * .5, a = i * 2.4 + j(.3), hh = .1 + u * h * .92, p = at(a, 1.3 + R() * .5, hh + .5 + R() * .5), z = at(a, r * .55, hh); S.shoot('plate', p, go(p, z, t), t / .8, i % 4 === 3 ? hi ? GOLD : sub : P, .1 + .05 * R() + .008 * T, 0, w); if (i % 2 === 0) S.shoot('spark', z, [Math.cos(a) * 2.2, .8 + R(), Math.sin(a) * 2.2], .22, HOT, .016, 9, w + t); }
      if (hi) for (let i = 0, M = n(10 + 6 * (T - 3)); i < M; i++) { const a = i / M * TAU * 2, p = at(a, 1.2, .05); S.shoot('spark', p, [Math.cos(a + 1.8) * 1.6, 2.4 + R(), Math.sin(a + 1.8) * 1.6], D, i % 3 ? GOLD : HOT, .03, 0, i / M * D * .5); }
      return 0;
    }
    if (beat === 'burst') {   // 마지막 판이 잠기는 번쩍임과 이음매의 불티
      S.shoot('flash', [x, h * .72, y], [0, 0, 0], .16, hi ? HOT : sub, h * .34, 0, 0, .75); for (const [a, p] of [[.6, .8], [2.5, .8], [1.6, .5], [4.7, .3]] as const) S.spray('spark', x + Math.cos(a) * r * .6, h * p, y + Math.sin(a) * r * .6, Math.round(5 * k + T), hi && a > 1 ? GOLD : 0xffe2b0, { v: 3, up: 1.6, g: 9.8, life: .34, size: .018 });
      if (A.crown && T >= 1) for (let i = 0; i < 3 + T; i++) { const a = i / (3 + T) * TAU; S.shoot('spark', at(a, r * .5, h * 1.02), [Math.cos(a) * .5, 1.6, Math.sin(a) * .5], .5, GOLD, .03, -.4); }   // 군주: 머리 위로 금빛이 관 모양으로
      return low ? 0 : 1;
    }
    // 쿵: 발밑이 갈라지고 흙먼지가 낮게 퍼짐
    const RR = (1.15 + .22 * T) * k; S.disk('shock', x, y, c, .2, RR * 1.25, .42, .9); S.disk('scorch', x, y, c, 0, RR * (.75 + .06 * T), 1 + .25 * T, .7 + .06 * T, .035);
    for (let i = 0, M = n(9 + 2 * T); i < M; i++) { const a = (i + R() * .6) / M * TAU; S.shoot('smoke', at(a, r * .7, .1), [Math.cos(a) * (2 + .25 * T), .28, Math.sin(a) * (2 + .25 * T)], .6 + .2 * R(), 0x8a7e6e, .36 + .05 * T, 0, 0, .55); }
    S.spray('rock', x, .12, y, Math.round((5 + 2 * T) * k), 0x6e6458, { v: 2.4, up: 2.6 + .4 * T, g: 9.8, life: .8, size: .06 + .012 * T, sp: r }); S.spray('spark', x, .12, y, Math.round((6 + 3 * T) * k), hi ? GOLD : 0xffd8a0, { v: 3.4, up: 1.4, g: 8, life: .36, size: .018 });
    if (hi) { S.disk('shock', x, y, HOT, .1, RR * 1.7, .55, .7, .05, .1); S.pillar(x, y, GOLD, r * .9, 3.4 + T, .7, .7); if (T >= 4) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3; S.pillar(x + Math.cos(a) * RR * .95, y + Math.sin(a) * RR * .95, GOLD, .14, 2.4, .6, .8, .05 + i * .035); } }
    return low ? 0 : (3.2 + 1.1 * T) * k;
  }
  if (A.kin === 'leaf') {
    const LEAF = [0x6f8a3a, 0x8aa84a, 0xb8a04a], leaf = (i: number) => hi && i % 3 === 0 ? GOLD : LEAF[i % 3];
    if (beat === 'gather') {   // 낮게 감겨 드는 바람을 타고 잎이 돌며 오름
      for (let i = 0; i < 2 + Math.min(3, T); i++) S.arc(x, .16 + i * .34, y, 1.1 - i * .12, i * 1.9, .1 * (i % 2 ? -1 : 1), 5.6, D + .16, i % 2 ? sub : c, .55, .22, i * D * .14);
      for (let i = 0, N = n(22 + 5 * T); i < N; i++) { const u = i / N, a = u * TAU * 2.2, p = at(a, 1.15, .1 + u * h * .8); S.shoot('leaf', p, [Math.cos(a + 2) * 2.3, .9 + R() * .8, Math.sin(a + 2) * 2.3], D + .2, leaf(i), .055 + .02 * R(), 0, u * D * .5); } return 0;
    }
    if (beat === 'burst') { S.shoot('flash', [x, h * .55, y], [0, 0, 0], .15, c, h * .3, 0, 0, .5); S.arc(x, h * .5, y, r + .6, R() * TAU, .35, 5.2, .36, c, .75 * k, .2); S.spray('leaf', x, h * .6, y, Math.round((34 + 4 * T) * k), leaf(1), { v: 2.4, up: 1.8, g: 1.6, life: 1, size: .055, sp: r }); return 0; }
    ring(c, .2, 1 + .2 * T, .4, .45); for (let i = 0, N = n(8 + 3 * T); i < N; i++) { const a = i / N * TAU; S.shoot('leaf', at(a, .35, .06), [Math.cos(a) * 1.9, .7 + R() * .5, Math.sin(a) * 1.9], .9 + .3 * R(), leaf(i), .05, 1.5); }   // 사뿐: 발끝에서 잎이 일었다 가라앉음
    for (let i = 0; i < T; i++) S.arc(x, .1 + i * .3, y, .8 + .1 * i, i * 2.1, .05, 5, .5, i % 2 && hi ? GOLD : c, .5, .16, i * .04);
    if (hi) { S.disk('ring', x, y, GOLD, .2, 1.7, .6, .8); for (let i = 0; i < n(7 + 5 * (T - 3)); i++) S.shoot('flash', [x + j(r + .5), h * (.2 + .9 * R()), y + j(r + .5)], [0, .35, 0], .4, i % 2 ? GOLD : c, .22, 0, R() * .3, .9); } if (T >= 4) S.pillar(x, y, HOT, r * .8, 6, .7, .6);
    return 0;
  }
  if (beat === 'gather') {   // 바닥에서 머리 위까지 층층이 켜지는 문양
    const M = 2 + Math.min(3, T); for (let i = 0; i < M; i++) S.disk('rune', x, y, hi && i % 2 ? GOLD : c, 0, (1.15 - .13 * i) * (1 + .05 * T), D + .4 - i * .04, .9, .05 + i * h * .95 / M, i * D * .7 / M);
    for (let i = 0, N = n(16 + 6 * T); i < N; i++) { const u = i / N, a = u * TAU * 3; S.shoot('spark', at(a, 1 - .3 * u, .05), [Math.cos(a + 1.7) * .9, 1.8 + 1.2 * R(), Math.sin(a + 1.7) * .9], D + .15, i % 3 ? c : sub, .028, 0, u * D * .6); } return 0;
  }
  if (beat === 'burst') { S.shoot('flash', [x, h * .55, y], [0, 0, 0], .2, c, h * .4, 0, 0, .7); S.disk('ring', x, y, c, .2, 1.3 + .15 * T, .5, .9, h * .5); for (let i = 0; i < 2; i++) S.arc(x, h * (.35 + .35 * i), y, r + .45, i * 2.4, .14 * (i ? -1 : 1), 5.6, .5, i ? sub : c, .8 * k, .26); return low ? 0 : .6; }
  S.disk('ring', x, y, c, .15, 1.1 + .2 * T, .6, .7); for (let i = 0, N = n(8 + 4 * T); i < N; i++) S.shoot('spark', [x + j(1.1), h * (.8 + .6 * R()), y + j(1.1)], [j(.2), -.9 - .5 * R(), j(.2)], .9, i % 3 && hi ? GOLD : c, .03, 0, R() * .25);   // 내려앉으면 빛가루가 눈처럼
  if (hi) { S.pillar(x, y, c, r * .8, 4 + T, .8, .7); for (let i = 0, M = T >= 4 ? 8 : 5; i < M; i++) { const a = i / M * TAU; S.shoot('flash', at(a, 1.05, h * .7), [0, .2, 0], .45, i % 2 ? GOLD : c, .3, 0, i * .04, 1); } }
  return low ? 0 : .8;
}
