// 변신 연출(3D 199, 사용자 12-25 "3 4 7 8 도해" 중 4번). 예전엔 이동과 같은 하늘색 빛이었음.
// 변신: 빛깔이 몸으로 모여듦 → 몸이 바뀌며 터짐. 바꾸기: 더 짧게 모임. 풀림: 껍데기가 흩어지고 원래 몸(가장 짧음).
// 빛깔·재질·크기는 변신할 몸에서 읽음(scene3d formLook) → 변신을 더해도 여기 적을 것이 없음. 게임은 멈추지 않음: 능력은 누른 순간 바뀌고 그림만 따라옴.
import type { Mat } from '../audio/kind.ts';
import type { Shapes } from './fxshape3d.ts';
import { SWAP_K, type Arrive } from '../data/arrive.ts'; import { arrive } from './arrive3d.ts';

/** 초: 모이는 때(변신·바꾸기·풀림), 바뀐 몸이 튀어 오르는 때, 달아오른 빛이 식는 때. wait: 진짜 몸을 이만큼 못 받으면 대역으로 */
export const MORPH = { in: .2, swap: .13, out: .09, pop: .3, cool: .36, coolOut: .22, wait: 4, pulse: .17 } as const;
/** 가장 달아올랐을 때도 몸의 굴곡이 보이게(1 이면 종이처럼 납작해 보임) */
const HOT = .62;
export type How = 'in' | 'swap' | 'out';
export type Beat = '' | 'gather' | 'wait' | 'burst' | 'land' | 'shed';
/** who: 보일 몸(old 바뀌기 전 몸), heat: 몸이 빛깔로 달아오른 정도(0~1), xz·y: 몸 크기 배율, lift: 떠 있는 높이(m, 237) */
export interface Pose { who: 'old' | 'form' | 'hero' | 'any'; heat: number; xz: number; y: number; beat: Beat; lift?: number }

/** 변신 순간의 차례. 그림을 모르고 시간만 셈(시험에서 그대로 돌려 봄) */
export class Morph {
  how: How | '' = ''; private t = 0; private hit = false; private pt = 0; private told = false; private down = true; /** 237 사람 모습이면 그 등장의 때(모임·떨어짐·높이) */ way: Arrive | null = null;
  /** 바뀌기 전 몸이 아직 보이는 중 */
  get before() { return !!this.how && !this.hit; }
  reset() { this.how = ''; this.t = 0; this.hit = false; }
  cue(how: How) {
    const pre = this.before; if (how === 'out' && pre && this.how === 'in') { this.reset(); return; }   // 모습이 바뀌기도 전에 풀면 아무 일도 없던 것
    if (!pre) { this.t = 0; this.told = false; } this.how = how; this.hit = false; this.pt = 0;   // 모이는 동안 또 누르면 처음부터 다시 모으지 않음
  }
  /** ready: 바뀔 몸이 그려질 준비가 됨(풀림은 언제나) */
  step(dt: number, ready: boolean): Pose {
    if (!this.how) return { who: 'any', heat: 0, xz: 1, y: 1, beat: '' };
    this.t += dt; const out = this.how === 'out'; let beat: Beat = '';
    if (!this.hit) {
      const W = out ? null : this.way, T = W ? W.in * (this.how === 'swap' ? SWAP_K : 1) : MORPH[this.how];
      if (this.t >= T && (out || ready)) { this.hit = true; this.t = 0; this.down = !W; beat = out ? 'shed' : 'burst'; }
      else {
        const e = Math.min(1, this.t / T); if (!this.told) { this.told = true; if (!out) beat = 'gather'; }
        const late = this.t - T; if (late > 0 && (this.pt -= dt) <= 0) { this.pt = MORPH.pulse; beat = 'wait'; }   // 몸이 아직 안 왔으면 원래 몸 둘레로 빛이 잔잔히 돎
        const h = late > 0 ? Math.max(.2 + .08 * Math.sin(late * 9), HOT - late * 3) : e * e * HOT; return { who: out ? 'form' : 'old', heat: h, xz: 1 - .1 * h, y: 1 + .05 * h, beat };
      }
    }
    const W = out ? null : this.way; if (W && !this.down) {   // 237 떨어지는 중: 갑옷은 갈수록 빠르게, 마법은 천천히 내려앉음
      const u = Math.min(1, this.t / (W.fall * (this.how === 'swap' ? .8 : 1))), e = W.kin === 'plate' ? u * u : W.kin === 'leaf' ? u ** 1.4 : u * (2 - u); if (u < 1) return { who: 'form', heat: HOT * (1 - .45 * u), xz: 1, y: 1 + (W.kin === 'plate' ? .03 : 0), beat, lift: W.lift * (this.how === 'swap' ? SWAP_K : 1) * (1 - e) };
      this.down = true; this.t = 0; beat = 'land';
    }
    const c = out ? MORPH.coolOut : MORPH.cool, q = Math.min(1, this.t / MORPH.pop), w = out ? 0 : Math.exp(-5 * q) * Math.cos(q * 7) * (1 - q); if (this.t >= Math.max(c, out ? 0 : MORPH.pop)) { const p: Pose = { who: out ? 'hero' : 'form', heat: 0, xz: 1, y: 1, beat }; this.reset(); return p; }
    return { who: out ? 'hero' : 'form', heat: HOT * (1 - Math.min(1, this.t / c)) ** 1.6, xz: 1 - .16 * w, y: 1 - .3 * w, beat };   // 낮게 웅크렸다 살짝 넘치게 일어섬
  }
}

/** 변신할 몸에서 읽은 것: glow 빛, hide 겉(갑옷·돌·가죽), sub 장식, mat 재질, h 키·r 반지름(m) */
export interface MorphLook { /** 237 사람 모습 */ way?: Arrive | null; glow: number; hide: number; sub: number; mat: Mat; h: number; r: number }
export type Air = 'fire' | 'bolt' | 'leaf' | 'wind' | 'shade' | 'light';
/** 빛깔이 말해 주는 기운: 주황 불 · 노랑 번개 · 풀빛 잎 · 푸른 바람 · 보라 그림자 · 흰빛·금빛 별 */
export function airOf(c: number): Air {
  const [r, g, b] = [c >> 16 & 255, c >> 8 & 255, c & 255].map(v => v / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2; if (l > .92 || d < .12) return 'light';
  const h = ((M === r ? (g - b) / d + 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) % 6) / 6;
  return h < .1 || h > .93 ? 'fire' : h < .135 ? 'light' : h < .19 ? 'bolt' : h < .42 ? 'leaf' : h < .68 ? 'wind' : 'shade';
}
const R = Math.random, TAU = Math.PI * 2, j = (k: number) => (R() - .5) * 2 * k;
type Ring = (c: number, s0: number, s1: number, t: number, a: number) => void;
/** 재질마다 흩날리는 조각 */
const BIT: Record<Mat, 'rock' | 'ice' | ''> = { m: 'rock', s: 'rock', w: 'rock', b: 'ice', g: 'ice', f: '', j: '', e: '' };
const SHAKE: Record<Mat, number> = { s: 5, w: 4, m: 2.5, f: 1.5, b: 1.5, g: 2, j: 1, e: 0 };

/** 한 박자를 그림. 화면 흔들림 세기를 돌려줌 */
export function morphOut(S: Shapes, beat: Beat, how: How, x: number, y: number, L: MorphLook, low: boolean, ring: Ring): number {
  if (L.way && (beat === 'gather' || beat === 'burst' || beat === 'land')) return arrive(S, beat, how, x, y, L, L.way, low, ring);
  const { glow: c, hide, sub, mat, h, r } = L, q = (low ? .5 : 1) * S.k, n = (v: number) => Math.max(2, Math.round(v * q)), bit = BIT[mat], air = airOf(c), big = Math.min(1.6, r / .45), C = (i: number) => i % 3 ? c : sub;
  if (beat === 'gather') {   // 둘레에서 몸으로 빨려 듦
    const T = MORPH[how] + .03, R0 = 1 + r * 1.6, from = (a: number, d: number, p: number) => [x + Math.cos(a) * d, p, y + Math.sin(a) * d], to = (p: number[], ty: number) => [(x - p[0]) * .86 / T, (ty - p[1]) / T, (y - p[2]) * .86 / T];
    if (how === 'in') S.disk('rune', x, y, c, 0, R0 * .95, .75, .85, .05); ring(c, R0 * 1.25, .15, T + .06, .55);
    for (let i = 0, N = n(24); i < N; i++) { const p = from(i / N * TAU + j(.2), R0 * (.8 + .5 * R()), .1 + R() * h); S.shoot('spark', p, to(p, .3 + R() * 1.2), T, C(i), .03, 0, R() * .04); }
    if (bit) for (let i = 0, N = n(13); i < N; i++) { const p = from(i / N * TAU, R0 * (.7 + .4 * R()), mat === 's' || mat === 'w' ? .06 : .2 + R() * h); S.shoot(bit, p, to(p, .3 + R() * 1.1), T + .06, i % 3 ? hide : sub, .06 + .05 * R() * big); }   // 갑옷 조각·돌·껍질이 와서 붙음
    else for (let i = 0; i < 3; i++) S.arc(x, .25 + i * .5, y, .95 - i * .16, i * 2.1, .1, 5.2, T + .12, C(i + 1), .8, .3, i * .03);
    return 0;
  }
  if (beat === 'wait') { const a = R() * TAU; for (let i = 0; i < n(6); i++) { const A = a + i / 6 * TAU; S.shoot('spark', [x + Math.cos(A) * .55, .15, y + Math.sin(A) * .55], [Math.cos(A + 1.7) * .9, 1.7 + R() * .6, Math.sin(A + 1.7) * .9], .6, C(i), .022); } return 0; }
  if (beat === 'shed') {   // 풀림: 껍데기가 빛가루로 흩어지고 고리가 안으로
    ring(c, 1 + r, .2, .34, .5); for (let i = 0, N = n(26); i < N; i++) { const A = R() * TAU, d = r * (.5 + .6 * R()), p = .1 + R() * h; S.shoot('spark', [x + Math.cos(A) * d, p, y + Math.sin(A) * d], [Math.cos(A) * .9, .5 + R(), Math.sin(A) * .9], .3 + .2 * R(), C(i), .026, -.6); }
    if (bit) for (let i = 0; i < n(7); i++) { const A = R() * TAU; S.shoot(bit, [x + Math.cos(A) * r * .8, h * (.3 + .5 * R()), y + Math.sin(A) * r * .8], [Math.cos(A) * 1.4, .8, Math.sin(A) * 1.4], .5, i % 3 ? hide : sub, .06, 9.8); } else for (let i = 0; i < 4; i++) S.shoot('smoke', [x + j(r * .6), h * (.2 + .2 * i), y + j(r * .6)], [j(.5), .6, j(.5)], .45, c, .3, 0, 0, .3);
    return 0;
  }
  // 터짐: 새 몸의 키와 몸집에 맞춰
  const k = how === 'swap' ? .75 : 1, RR = (1.1 + r * 1.9) * k; S.shoot('flash', [x, h * .5, y], [0, 0, 0], .2, c, h * .5 * k, 0, 0, .8); S.disk('shock', x, y, c, .15, RR, .45, .95);
  S.arc(x, h * .3, y, r + .5, R() * TAU, .16, 5.4, .42, c, .9 * k, .34); S.arc(x, h * .66, y, r + .32, R() * TAU, -.2, -5.2, .4, sub, .7 * k, .3, .04);
  for (let i = 0, N = n(20 * k); i < N; i++) { const A = (i + R()) / N * TAU, v = 2.4 + 2 * R(); S.shoot('spark', [x + Math.cos(A) * r * .7, h * (.2 + .7 * R()), y + Math.sin(A) * r * .7], [Math.cos(A) * v, 1 + R() * 1.8, Math.sin(A) * v], .4 + .2 * R(), C(i), .026, 5); }
  const dust = (col: number, m: number, sz: number, v: number) => { for (let i = 0, N = n(m); i < N; i++) { const A = (i + R() * .6) / N * TAU; S.shoot('smoke', [x + Math.cos(A) * r * .7, .12, y + Math.sin(A) * r * .7], [Math.cos(A) * v, .35, Math.sin(A) * v], .6 + .2 * R(), col, sz, 0, 0, .55); } };
  if (mat === 's' || mat === 'w') { S.disk('scorch', x, y, c, 0, r * 2, 1.1, .6, .035); dust(0x8a7e6e, 9, .5 * big, 2.2); S.spray(bit || 'rock', x, .15, y, 9, hide, { v: 2.6, up: 3, g: 9.8, life: .9, size: .1 * big, sp: r }); }   // 무거운 몸: 땅이 갈라지고 흙먼지
  else if (mat === 'm') { S.spray('spark', x, h * .72, y, 12, 0xffe2b0, { v: 3.6, up: 1.8, g: 9, life: .35, size: .02, sp: r * .5 }); dust(0x8a8074, 5, .34, 1.5); }   // 갑옷: 이음매마다 불티
  else if (mat === 'f') { const a = R() * TAU; for (let i = -1; i < 2; i++) S.arc(x, h * .55 + i * .16, y, r + .75, a, .75, 2.1, .3, i ? c : sub, .85 * k, .16, .03 + (i + 1) * .03); dust(0x8a7c68, 7, .4, 1.9); }   // 짐승: 발톱 세 줄과 흙먼지
  else if (bit) S.spray(bit, x, h * .5, y, 9, hide, { v: 2.6, up: 2.4, g: 9.8, life: .7, size: .07, sp: r * .5 });
  else for (let i = 0, N = n(12); i < N; i++) { const A = i / N * TAU * 2; S.shoot('spark', [x + Math.cos(A) * r, .1 + i / N * h * .8, y + Math.sin(A) * r], [Math.cos(A + 1.5) * .9, 1.5, Math.sin(A + 1.5) * .9], .7, C(i), .03, -.5, i / N * .16); }   // 정령: 감겨 오르는 빛
  if (air === 'fire') for (let i = 0, N = n(9 * k); i < N; i++) { const A = i / N * TAU; S.shoot('fire', [x + Math.cos(A) * (r + .25), .1 + R() * h * .25, y + Math.sin(A) * (r + .25)], [Math.cos(A) * .5, 1.9 + R(), Math.sin(A) * .5], .5, c, .22, -.5, R() * .08); }
  else if (air === 'bolt') for (let i = 0; i < (low ? 2 : 4); i++) { const A = i / 4 * TAU + j(.4); let p = [x + Math.cos(A) * (r + .1), h * 1.05, y + Math.sin(A) * (r + .1)]; for (let s = 1; s <= 4; s++) { const z = [x + Math.cos(A) * (r + .1 + s * .14) + j(.13), h * 1.05 * (1 - s / 4) + .03, y + Math.sin(A) * (r + .1 + s * .14) + j(.13)]; S.bolt(p, z, .24, c, .075, i * .04); p = z; } }
  else if (air === 'leaf') S.spray('rock', x, h * .7, y, 12 * k, c, { v: 1.7, up: 1.3, g: 1.8, life: 1, size: .04, sp: r });
  else if (air === 'wind') for (let i = 0; i < 2; i++) S.arc(x, h * (.18 + i * .7), y, RR * (.75 - i * .2), i * 2.6, .06, 5.6, .5, c, .55 * k, .16, .06 + i * .06);
  else if (air === 'shade') for (let i = 0; i < n(7 * k); i++) S.shoot('smoke', [x + j(r), .2 + R() * h * .7, y + j(r)], [j(1), .7, j(1)], .7, c, .36, 0, R() * .08, .32);
  else for (let i = 0; i < n(5 * k); i++) S.shoot('flash', [x + j(r + .35), h * (.25 + .8 * R()), y + j(r + .35)], [0, .3, 0], .34, c, .24, 0, .05 + R() * .22, .9);   // 별빛: 둘레에 반짝임
  return low ? 0 : SHAKE[mat] * k * Math.min(1.2, big);
}
