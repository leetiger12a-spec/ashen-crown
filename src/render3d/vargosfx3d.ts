// 180 바르고스 공격 효과: 바위가 튀는 내리찍기, 먼지를 끄는 꼬리, 날개 돌풍, 불길 숨결, 갈라지는 땅, 알 깨짐
import type { Shapes } from './fxshape3d.ts';
import type { Fx } from '../game/state';
const R = Math.random, TAU = Math.PI * 2, DUST = 0x9a8868, ROCK = 0x6a5c46, FIRE = 0xff7a28, GOLD = 0xffb050;
const around = (S: Shapes, n0: number, f: (A: number, i: number) => void) => { const n = Math.max(4, Math.round(n0 * S.k)); for (let i = 0; i < n; i++) f((i + R() * .6) / n * TAU, i); };
const dust = (S: Shapes, x: number, y: number, r: number, n: number, v = 2.4, wait = 0) => around(S, n, A => S.shoot('smoke', [x + Math.cos(A) * r * .4, .2, y + Math.sin(A) * r * .4], [Math.cos(A) * v, .5 + R() * .5, Math.sin(A) * v], .9 + R() * .5, DUST, .55 + R() * .3, 0, wait, .5));
/** 바닥에 알린 자리가 터짐 */
export function vargosHit(S: Shapes, mk: string, x: number, y: number, r: number): number {
  const n = (k: number) => Math.max(3, Math.round(k * S.k));
  switch (mk) {
    case 'vpaw': S.disk('shock', x, y, 0xffe0b0, .3, r * 1.35, .5, 1); S.disk('scorch', x, y, FIRE, 0, r * .8, 2.4, .9, .035); S.spray('rock', x, .2, y, n(30), ROCK, { v: r * 2.1, up: 5.2, g: 11, life: 1.2, size: .13, sp: r * .5 }); S.spray('spark', x, .3, y, n(22), GOLD, { v: 4, up: 3.6, g: 9, life: .7, size: .03, sp: r * .4 }); dust(S, x, y, r, 18, 3.2); return 12;
    case 'vtail': S.disk('shock', x, y, 0xe8d8b8, .2, r * 1.15, .4, .8); S.spray('rock', x, .2, y, n(14), ROCK, { v: 3.6, up: 3.4, g: 10, life: .9, size: .1, sp: r * .5 }); dust(S, x, y, r, 12, 2.8); return 7;
    case 'vbite': S.spray('flash', x, 1.1, y, 1, 0xffe0c0, { life: .18, size: 1.2 }); for (const k of [1, -1]) S.arc(x, 1.1, y, 1, R() * TAU, k * .9, 2, .22, 0xf0e4d0, .8, .2); S.spray('rock', x, .2, y, n(7), ROCK, { v: 2, up: 2.6, g: 10, life: .7, size: .07, sp: .5 }); return 3;
    case 'vwing': S.disk('ring', x, y, 0xe8e0cc, .3, r * 1.2, .5, .7); around(S, 16, A => S.shoot('smoke', [x + Math.cos(A) * .5, .25, y + Math.sin(A) * .5], [Math.cos(A) * 5, .7, Math.sin(A) * 5], .7, 0xb8a888, .8, 0, 0, .45)); return 5;
    case 'vfire': S.disk('scorch', x, y, FIRE, 0, r * .95, 1.9, 1, .035); for (let i = 0; i < n(13); i++) { const A = R() * TAU, q = Math.sqrt(R()) * r * .8; S.shoot('fire', [x + Math.cos(A) * q, .15, y + Math.sin(A) * q], [Math.cos(A) * .5, 1.2 + R() * 2, Math.sin(A) * .5], .5 + R() * .45, i % 3 ? FIRE : GOLD, .7 + R() * .4, 0, R() * .15); } S.spray('spark', x, .3, y, n(8), GOLD, { v: 1.4, up: 3, g: 3, life: .9, size: .028, sp: r * .5 }); return 2;
    default: S.disk('scorch', x, y, FIRE, 0, r * 1.05, 2.8, 1, .035); S.pillar(x, y, FIRE, r * .38, 2.6, .5, .85); for (let i = 0; i < n(9); i++) S.shoot('fire', [x + (R() - .5) * r * .7, .1, y + (R() - .5) * r * .7], [(R() - .5) * .8, 2.6 + R() * 2.6, (R() - .5) * .8], .4 + R() * .3, i % 2 ? FIRE : GOLD, .55, 0, 0); S.spray('rock', x, .15, y, n(9), ROCK, { v: 1.7, up: 4.4, g: 11, life: .9, size: .1, sp: r * .4 }); return 4;
  }
}
/** 몸짓에 따르는 효과 */
export function vargosFx(S: Shapes, f: Extract<Fx, { k: 'vargos' }>): number {
  const { x, y, dir, v } = f, n = (k: number) => Math.max(3, Math.round(k * S.k));
  if (v === 'roar' || v === 'end') S.unwarn(); if (v === 'end') return 0;
  if (v === 'roar') { for (let i = 0; i < 4; i++) S.disk('shock', x, y, i % 2 ? GOLD : 0xffe6c0, .6, 8.5, .9, .7 - i * .12, .06, .35 + i * .22); S.spray('spark', x, 1.6, y, n(50), GOLD, { v: 4.6, up: 4, g: 3, life: 1.5, size: .035, sp: 1.4, wait: .3 }); dust(S, x, y, 2.4, 26, 4, .35); return 14; }
  if (v === 'egg') { S.spray('rock', x, .5, y, n(24), 0x6a5a44, { v: 3, up: 3.8, g: 10, life: 1, size: .1, sp: .35 }); S.spray('spark', x, .6, y, n(26), GOLD, { v: 2.4, up: 3, g: 4, life: 1, size: .035, sp: .3 }); S.spray('flash', x, .7, y, 1, GOLD, { life: .35, size: 1.6 }); return 4; }
  if (v === 'crack') { const X = x + Math.cos(dir) * 1.5, Y = y + Math.sin(dir) * 1.5; S.disk('shock', X, Y, 0xffd8a0, .4, 4.4, .6, 1); dust(S, X, Y, 2.2, 24, 4.2); S.spray('rock', X, .2, Y, n(26), ROCK, { v: 4.6, up: 5, g: 11, life: 1.2, size: .13, sp: 1 }); return 13; }
  if (v === 'wing') { around(S, 30, A => { const c = Math.cos(A - dir); if (c > -.3) S.shoot('smoke', [x + Math.cos(A) * 1.4, .3 + R() * .5, y + Math.sin(A) * 1.4], [Math.cos(A) * 8, .4, Math.sin(A) * 8], .75, 0xb8a888, 1, 0, 0, .4); }); for (let i = 0; i < 3; i++) S.arc(x, .4 + i * .4, y, 3 + i * .9, dir - 1.25, .04, 2.5, .4, 0xefe6d2, .55, .5, i * .06); return 8; }
  return 0;
}
/** 숨결 줄기: 입에서 앞바닥으로 쏟아지는 불길(한 칸 몫) */
export function breathStream(S: Shapes, p: number[], dir: number, dt: number) {
  const n = Math.max(1, Math.round(150 * dt * S.k)); for (let i = 0; i < n; i++) { const a = dir + (R() - .5) * .26, v = 10 + R() * 4, L = .55 + R() * .2; S.shoot(i % 6 ? 'fire' : 'smoke', [p[0], p[1], p[2]], [Math.cos(a) * v, -p[1] / L * (.75 + R() * .25), Math.sin(a) * v], L, i % 6 ? (i % 3 ? FIRE : GOLD) : 0x3a302a, i % 6 ? .6 + R() * .7 : 1.1, 0, 0, i % 6 ? 1 : .5); }
  for (let i = 0; i < Math.ceil(n / 2); i++) S.shoot('spark', [p[0], p[1], p[2]], [Math.cos(dir) * 9 + (R() - .5) * 4, -3 + R() * 3, Math.sin(dir) * 9 + (R() - .5) * 4], .8, 0xffd080, .04, 4);
}
