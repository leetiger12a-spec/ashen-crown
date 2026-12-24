// 보스 공격 예고(3D v139, 그림만·판정과 무관). 바닥의 알림 원은 모든 보스가 같고(피할 자리를 한눈에), 그 위에서 보스의 기운이 차올랐다가 원 크기 그대로 터짐.
import { AURA, bolt, HOT, type Aura } from './bossfx3d.ts';
import type { Shapes } from './fxshape3d.ts';

/** 창백한 보스 빛깔도 기운이 읽히게 하는 진한 빛깔(알림 원은 보스 빛깔 그대로) */
const DEEP: Record<Aura, number> = { fire: 0xff5a1a, ice: 0x6cc4ff, holy: 0xffcf5a, void: 0x9a3cff, star: 0x7a9cff, water: 0x2cb8c8, root: 0x7ad03a, wind: 0x7ce8d0, storm: 0xffd23c, rock: 0xffa050 };
const TAU = Math.PI * 2, R = Math.random;
/** 원 안의 고르게 흩어진 자리 */
const spot = (x: number, y: number, r: number) => { const a = R() * TAU, q = Math.sqrt(R()) * r; return [x + Math.cos(a) * q, y + Math.sin(a) * q] as const; };
/** 테두리 자리 */
const rim = (x: number, y: number, r: number, i: number, n: number) => { const a = i / n * TAU; return [x + Math.cos(a) * r, y + Math.sin(a) * r, a] as const; };
/** u(0~1) → 갈수록 잦아지는 때(초) */
const late = (u: number, t: number) => t * (1 - (1 - u) ** 1.7) * .96;

/** 차오름: t 초 뒤 터짐 */
export function warnIn(S: Shapes, key: string, c: number, x: number, y: number, r: number, t: number) {
  S.disk('warn', x, y, c, 0, r, t, 1); const a = AURA[key]; if (!a) return;
  const hot = HOT[a], big = r > 2, n = Math.round((big ? 38 : 16) * S.k); c = DEEP[a];
  const up = (k: 'fire' | 'spark' | 'smoke', col: number, v: number, life: number, size: number, al = 1) => { for (let i = 0; i < n; i++) { const [X, Y] = spot(x, y, r * .9); S.shoot(k, [X, .08, Y], [0, v * (.6 + R() * .8), 0], life, i % 3 ? col : hot, size, 0, late(i / n, t), al); } };
  switch (a) {
    case 'fire': up('fire', c, 1.5, .5, .34); S.disk('scorch', x, y, c, 0, r * .85, t, .8, .035); break;
    case 'ice': for (let i = 0; i < n; i++) { const [X, Y] = rim(x, y, r * (.94 - .3 * (i % 3) / 2), i * 1.618, n); S.spray('ice', X, .04, Y, 1, i % 3 ? c : hot, { v: .05, up: .14, life: t * (1 - .7 * i / n), size: .12 + .07 * (i % 3), wait: t * .7 * i / n }); } for (let i = 0; i < n / 3; i++) { const [X, Y] = spot(x, y, r * .7); S.shoot('smoke', [X, .12, Y], [0, .08, 0], t * .8, 0xd4ecff, .7, 0, t * .2 * R(), .4); } break;
    case 'holy': S.pillar(x, y, c, r * .55, 5.5, t, .4); up('spark', c, 1.9, .8, .04); break;
    case 'void': for (let i = 0; i < n; i++) { const [X, Y, A] = rim(x, y, r, i * 1.618, n), L = .42; S.shoot(i % 3 ? 'spark' : 'smoke', [X, .15 + R() * .5, Y], [-Math.cos(A) * r * .9 / L, .3, -Math.sin(A) * r * .9 / L], L, i % 3 ? c : 0x1c1026, i % 3 ? .055 : .55, 0, late(i / n, t - L), .95); } break;
    case 'star': up('spark', c, 1.3, .7, .038); { const L = .42, w = t - L; S.shoot('spark', [x + 2.4, 8.2, y + 1.6], [-2.4 / L, -8 / L, -1.6 / L], L, hot, big ? .3 : .17, 0, w); for (let i = 0; i < 8; i++) { const u = i / 8; S.shoot('spark', [x + 2.4 * (1 - u), 8.2 - 8 * u, y + 1.6 * (1 - u)], [R() - .5, .4, R() - .5], .4, c, .05, 0, w + u * L); } } break;
    case 'water': S.disk('ring', x, y, c, r * .3, r * .95, t * .5, .7, .05); S.disk('ring', x, y, c, r * .3, r * .95, t * .5, .7, .05, t * .5); up('spark', c, 2.1, .5, .05); break;
    case 'root': S.disk('rune', x, y, c, 0, r * .92, t, .6, .045); for (let i = 0; i < n; i++) { const [X, Y] = spot(x, y, r * .85); S.spray(i % 2 ? 'rock' : 'spark', X, .06, Y, 1, i % 2 ? 0x5a4632 : c, { v: .3, up: 2.6, g: 9, life: .45, size: i % 2 ? .12 : .04, wait: late(i / n, t - .3) }); } break;
    case 'wind': { const m = big ? 6 : 4; for (let i = 0; i < m; i++) S.arc(x, .12 + i * .16, y, r * (.92 - i * .1), i * 1.9, .04, 5.2, t / m * 1.35, i % 2 ? hot : c, .95, .42, t * i / m); break; }
    case 'storm': { const m = big ? 9 : 4; for (let i = 0; i < m; i++) { const [X, Y, A] = rim(x, y, r * .92, i * 1.618, m), B = A + .5 + R() * .5, w = late((i + .5) / m, t), h = .5 + R() * .6; const q = [x + Math.cos((A + B) / 2) * r * .86, h, y + Math.sin((A + B) / 2) * r * .86]; S.bolt([X, .06, Y], q, .13, i % 2 ? c : hot, .16, w); S.bolt(q, [x + Math.cos(B) * r * .92, .06, y + Math.sin(B) * r * .92], .13, i % 2 ? c : hot, .16, w); } up('spark', hot, 1.6, .35, .03); break; }
    case 'rock': for (let i = 0; i < n; i++) { const [X, Y] = spot(x, y, r * .9), w = late(i / n, t - .35); S.spray('rock', X, .06, Y, 1, 0x6e6458, { v: .25, up: 1.8 + 1.8 * i / n, g: 9, life: .5, size: .1 + R() * .08, wait: w }); if (i % 3 === 0) S.shoot('smoke', [X, .08, Y], [0, .35, 0], .7, 0x8a7c6c, .4, 0, w, .45); } break;
  }
}
/** 터짐: 다치는 원 크기 그대로 */
export function warnOut(S: Shapes, key: string, c: number, x: number, y: number, r: number) {
  const a = AURA[key]; if (!a) return; const hot = HOT[a], big = r > 2, n = Math.round((big ? 34 : 14) * S.k); c = DEEP[a];
  S.disk('shock', x, y, c, .2, r * 1.06, .42, 1, .05); S.spray('flash', x, .5, y, 1, hot, { life: .22, size: r * .9 });
  const out = (k: 'fire' | 'smoke', col: number, v: number, h: number, life: number, size: number, al = 1) => { for (let i = 0; i < n; i++) { const [X, Y, A] = rim(x, y, r * (.25 + .5 * R()), i, n); S.shoot(k, [X, .2, Y], [Math.cos(A) * v, h * (.4 + R()), Math.sin(A) * v], life * (.7 + .5 * R()), i % 3 ? col : hot, size, 0, R() * .08, al); } };
  switch (a) {
    case 'fire': out('fire', c, r * .7, 3.4, .5, .75); S.disk('scorch', x, y, c, 0, r * .9, 1.8, 1, .035); S.spray('spark', x, .3, y, n, hot, { v: r * 1.8, up: 4, g: 9, life: .7, size: .026 }); break;
    case 'ice': for (let i = 0; i < n; i++) { const [X, Y] = rim(x, y, r * (.3 + .55 * (i % 3) / 2), i, n); S.spray('ice', X, .05, Y, 1, i % 3 ? c : hot, { v: .6, up: 3.4, g: 6.5, life: 1, size: .2 + .1 * (i % 2) }); } S.spray('smoke', x, .2, y, big ? 9 : 4, 0xd4ecff, { v: r, up: .4, life: .9, size: .6, a: .5 }); break;
    case 'holy': S.pillar(x, y, hot, r * .6, 6.5, .65, 1); S.disk('rune', x, y, c, 0, r * .95, .9, 1, .045); S.spray('spark', x, .2, y, n, hot, { v: r * .5, up: 5, g: 2, life: .9, size: .026, sp: r * .6 }); break;
    case 'void': S.pillar(x, y, c, r * .6, 4.5, .6, 1); for (let i = 0; i < 4; i++) S.arc(x, .2 + i * .4, y, r * (.98 - i * .16), i * 1.7, .1 * (i % 2 ? -1 : 1), 5.4, .6, i % 3 ? c : hot, 1, .6, i * .04); out('smoke', 0x1c1026, r * .9, 1.6, 1.1, .85, 1); S.spray('spark', x, .4, y, n, c, { v: r * 1.6, up: 3, g: 4, life: .8, size: .05 }); break;
    case 'star': S.pillar(x, y, c, r * .34, 6, .55, 1); S.disk('ring', x, y, hot, r * .1, r, .45, 1, .06); S.disk('shock', x, y, hot, .1, r * .7, .35, 1, .06, .08); S.spray('spark', x, .4, y, n * 2, c, { v: r * 2.6, up: 5, g: 7, life: .8, size: .06 }); S.spray('spark', x, .4, y, n, hot, { v: r * 1.4, up: 6.5, g: 8, life: .9, size: .045 }); S.disk('scorch', x, y, c, 0, r * .7, 1.6, 1, .035); break;
    case 'water': S.pillar(x, y, c, r * .55, 4, .6, 1); S.spray('spark', x, .3, y, n * 2, c, { v: r * .9, up: 7, g: 11, life: 1.05, size: .065, sp: r * .5 }); S.spray('spark', x, .3, y, n, hot, { v: r * 1.3, up: 5, g: 11, life: .9, size: .05, sp: r * .5 }); S.disk('ring', x, y, c, r * .2, r * 1.05, .7, 1, .05, .1); out('smoke', 0xa8dcd8, r * .8, 1.2, .9, .75, .7); break;
    case 'root': for (let i = 0; i < n; i++) { const [X, Y] = rim(x, y, r * (.15 + .75 * (i % 4) / 3), i * 1.618, n); S.spray('rock', X, .05, Y, 1, i % 3 ? 0x5a4026 : 0x3c5a20, { v: .5, up: 5.2, g: 11, life: 1.1, size: .24 + .1 * (i % 2) }); } S.pillar(x, y, c, r * .5, 2.6, .5, .8); S.spray('spark', x, .3, y, n * 2, c, { v: r * .6, up: 3.4, g: 1.5, life: 1.3, size: .05, sp: r * .6 }); S.disk('rune', x, y, c, 0, r * .98, .9, 1, .045); out('smoke', 0x6a5a44, r * .7, .9, .9, .7, .7); break;
    case 'wind': for (let i = 0; i < 6; i++) S.arc(x, .15 + i * .42, y, r * (.4 + .12 * i), i * 1.4, .08 * (i % 2 ? -1 : 1), 5.6, .55, i % 3 ? c : hot, 1, .6, i * .03); out('smoke', 0xb4c4c0, r * 1.5, .9, .8, .65, .6); S.spray('spark', x, .3, y, n, hot, { v: r * 1.2, up: 6, g: 5, life: .8, size: .04, sp: r * .4 }); break;
    case 'storm': bolt(S, x, y, hot, 0); if (big) for (let i = 0; i < 4; i++) { const [X, Y] = rim(x, y, r * .7, i + .3, 4); bolt(S, X, Y, c, .05 + i * .05); } S.disk('scorch', x, y, c, 0, r * .7, 1.5, .9, .035); S.spray('spark', x, .3, y, n, hot, { v: r * 2.4, up: 2.6, g: 8, life: .45, size: .026 }); break;
    case 'rock': for (let i = 0; i < n; i++) { const [X, Y] = rim(x, y, r * (.15 + .75 * (i % 4) / 3), i * 1.618, n); S.spray('rock', X, .05, Y, 1, i % 2 ? 0x8a7c6c : 0x5e564c, { v: 1.2, up: 5.6, g: 11, life: 1.15, size: .22 + .14 * (i % 2) }); } S.spray('fire', x, .2, y, big ? 8 : 4, c, { v: r * .5, up: 1.2, life: .4, size: .7, sp: r * .3 }); S.disk('scorch', x, y, c, 0, r * .98, 2, 1, .035); out('smoke', 0x8a7c6c, r, 1.3, 1.1, .85, .8); break;
  }
}
export type { Aura };
