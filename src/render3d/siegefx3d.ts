// 181 공성전 효과: 투석기 돌, 수호탑 벼락, 화살비, 성문·탑 무너짐, 성주의 망치, 깃발 꽂기
import type { Shapes } from './fxshape3d.ts';
import type { Fx } from '../game/state';
import { bolt } from './bossfx3d.ts';
const R = Math.random, TAU = Math.PI * 2, DUST = 0xa89a80, ROCK = 0x8a7e6a, WOOD = 0x6a4a2e, BLUE = 0x8fd0ff, GOLD = 0xffc870, HOT = 0xff8a3c;
const dust = (S: Shapes, x: number, y: number, r: number, n0: number, v = 2.4, wait = 0) => { const n = Math.max(4, Math.round(n0 * S.k)); for (let i = 0; i < n; i++) { const A = (i + R() * .6) / n * TAU; S.shoot('smoke', [x + Math.cos(A) * r * .4, .2, y + Math.sin(A) * r * .4], [Math.cos(A) * v, .5 + R() * .5, Math.sin(A) * v], .9 + R() * .5, DUST, .55 + R() * .3, 0, wait, .5); } };
/** 바닥에 알린 자리가 터짐 */
export function siegeHit(S: Shapes, mk: string, x: number, y: number, r: number): number {
  switch (mk) {
    case 'sward': bolt(S, x, y, BLUE, 0); S.disk('shock', x, y, BLUE, .2, r * 1.4, .5, 1); S.disk('scorch', x, y, 0x4090ff, 0, r * .9, 1.8, .9, .035); S.spray('flash', x, .5, y, 1, 0xd8f0ff, { life: .25, size: 1.7 }); S.spray('spark', x, .4, y, 26, 0xc8e8ff, { v: 4.6, up: 3.6, g: 7, life: .6, size: .026, sp: .3 }); S.spray('rock', x, .15, y, 9, ROCK, { v: 2.4, up: 3.6, g: 10, life: .9, size: .07 }); return 4;
    case 'svolley': S.spray('smoke', x, .12, y, 7, DUST, { v: 1.1, up: .5, life: .6, size: .3, sp: r * .6, a: .5 }); S.spray('rock', x, .08, y, 5, ROCK, { v: 1.4, up: 2, g: 9, life: .5, size: .035, sp: r * .6 }); return 0;
    case 'ssweep': S.spray('spark', x, .7, y, 10, GOLD, { v: 4, up: 2, g: 8, life: .4, size: .024, sp: .4 }); dust(S, x, y, r, 7, 2.6); return 5;
    case 'sslam': S.disk('shock', x, y, 0xffe0b0, .3, r * 1.4, .55, 1); S.disk('scorch', x, y, HOT, 0, r * .85, 2.6, 1, .035); S.spray('rock', x, .2, y, 30, ROCK, { v: r * 2.1, up: 5.4, g: 11, life: 1.2, size: .13, sp: r * .4 }); S.spray('spark', x, .3, y, 30, GOLD, { v: 5, up: 4, g: 9, life: .7, size: .03, sp: .4 }); S.spray('flash', x, .5, y, 1, GOLD, { life: .22, size: 2 }); dust(S, x, y, r, 20, 3.6); return 14;
    case 'scharge': S.spray('rock', x, .15, y, 6, ROCK, { v: 2.4, up: 2.8, g: 10, life: .7, size: .07, sp: .4 }); dust(S, x, y, r, 7, 1.8); return 5;
    default: S.disk('scorch', x, y, HOT, 0, r, 2.2, 1, .035); S.pillar(x, y, HOT, r * .34, 1.9, .42, .8); S.spray('rock', x, .15, y, 12, ROCK, { v: 1.8, up: 4.8, g: 11, life: 1, size: .11, sp: r * .5 }); dust(S, x, y, r, 6, 1.4); return 5;
  }
}
/** 일이 벌어지는 자리의 효과. 돌려주는 값 = 화면 흔들림 */
export function siegeFx(S: Shapes, f: Extract<Fx, { k: 'siege' }>): number {
  const { x, y, v } = f, tx = f.tx ?? 0, ty = f.ty ?? 0, a = Math.atan2(ty, tx);
  switch (v) {
    case 'treb': dust(S, x, y, 1.4, 12, 1.6, .15); return 0;   // 돌과 지렛대는 castle3d 가 그림
    case 'gatehit': S.spray('rock', x, 2, y + .5, 22, ROCK, { v: 4.4, up: 2.6, g: 10, life: 1.1, size: .1, sp: .4 }); S.spray('rock', x, 1.8, y + .4, 12, WOOD, { v: 3.6, up: 2.4, g: 10, life: 1, size: .07, sp: .5 }); S.spray('smoke', x, 1.8, y + .5, 12, DUST, { v: 2.2, up: .8, life: 1.2, size: .8, a: .6 }); return 9;
    case 'gate': S.unwarn(); S.spray('rock', x, 1.6, y, 46, WOOD, { v: 6, up: 4.4, g: 10, life: 1.5, size: .13, sp: 1 }); S.spray('rock', x, 1.4, y, 20, 0x46403c, { v: 5, up: 4, g: 10, life: 1.4, size: .08, sp: 1 }); for (let i = 0; i < 3; i++) S.spray('smoke', x - 1 + i, .8, y, 10, DUST, { v: 3, up: 1.4, life: 2, size: 1.1, sp: .6, wait: i * .1, a: .65 }); S.disk('shock', x, y, 0xe8d8b8, .5, 5.5, .8, 1); S.spray('flash', x, 1.6, y, 1, GOLD, { life: .3, size: 3 }); return 20;
    case 'tower': S.unwarn(); S.pillar(x, y, BLUE, .8, 9, 1.1); S.disk('shock', x, y, BLUE, .4, 6, .9, 1); S.spray('spark', x, 3.2, y, 50, 0xc8e8ff, { v: 6, up: 3, g: 6, life: 1.2, size: .034, sp: .3 }); for (let i = 0; i < 4; i++) S.spray('rock', x, 2.8 - i * .7, y, 14, ROCK, { v: 3.2, up: 2.4, g: 10, life: 1.5, size: .17, sp: .4, wait: i * .12 }); dust(S, x, y, 2, 24, 3.2, .3); S.spray('smoke', x, 1, y, 16, DUST, { v: 1.6, up: 1.2, life: 2.2, size: 1.1, sp: .6, wait: .3, a: .6 }); return 16;
    case 'door': dust(S, x, y, 2, 16, 1.6, .3); S.disk('rune', x, y, GOLD, 0, 2.4, 1.4, .8); return 6;
    case 'ward': { const p = [x, 3.36, y], q = [tx, .1, ty]; for (let i = 0; i < 3; i++) { const j = () => (R() - .5) * .5, m1 = [x + (tx - x) * .35 + j(), 2.4 + j(), y + (ty - y) * .35 + j()], m2 = [x + (tx - x) * .7 + j(), 1.2 + j(), y + (ty - y) * .7 + j()], w = .2 + i * .05; S.bolt(p, m1, .2, i ? BLUE : 0xffffff, .1, w); S.bolt(m1, m2, .2, i ? BLUE : 0xffffff, .1, w); S.bolt(m2, q, .2, i ? BLUE : 0xffffff, .1, w); } S.spray('flash', x, 3.36, y, 1, BLUE, { life: .3, size: 1.5 }); return 0; }
    case 'claim': S.disk('ring', x, y + 1.6, GOLD, .3, 2.6, .9, .9); S.spray('spark', x, .2, y + 1.6, 18, GOLD, { v: .8, up: 3.4, g: 1, life: 1.2, size: .024, sp: 1.6 }); return 2;
    case 'flaghit': S.spray('spark', x, 1, y, 9, GOLD, { v: 3, up: 2, g: 8, life: .4, size: .024 }); S.spray('rock', x, .6, y, 4, WOOD, { v: 2, up: 2, g: 9, life: .7, size: .05 }); return 2;
    case 'roar': S.unwarn(); for (let i = 0; i < 3; i++) S.disk('shock', x, y, i % 2 ? HOT : 0xffe6c0, .5, 6.5, .8, .8 - i * .15, .06, i * .18); S.spray('spark', x, 1.6, y, 34, GOLD, { v: 4, up: 3.6, g: 3, life: 1.2, size: .03, sp: .5 }); dust(S, x, y, 1.6, 20, 3.4); return 11;
    case 'sweep': S.arc(x, 1.0, y, 2.3, a, .1, 3.4, .34, 0xffd8a0, 1, .55); S.arc(x, 1.15, y, 1.9, a, .1, 3, .28, 0xffffff, .4, .25); return 6;
    case 'charge': for (let i = 0; i < 5; i++) S.shoot('smoke', [x - tx * i * .7, .3, y - ty * i * .7], [(R() - .5) * 1.4, .8, (R() - .5) * 1.4], 1.1, DUST, .8, 0, i * .02, .55); S.spray('flash', x + tx, 1.1, y + ty, 1, GOLD, { life: .22, size: 1.6 }); S.spray('spark', x + tx, 1, y + ty, 20, GOLD, { v: 5, up: 2.4, g: 8, life: .5, size: .03 }); return 10;
    case 'quake': S.disk('shock', x, y, 0xffd0a0, .4, 5.4, .8, 1); S.disk('scorch', x, y, HOT, 0, 1.6, 2.4, 1, .035); S.spray('rock', x, .2, y, 20, ROCK, { v: 4, up: 5, g: 11, life: 1.2, size: .13, sp: .8 }); dust(S, x, y, 1.6, 20, 4.4); return 14;
    default: return 0;   // slam·volley 는 바닥이 터질 때 그림
  }
}
