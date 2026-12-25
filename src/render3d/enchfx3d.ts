// 강화 성공·증발·축복 −1 연출(3D 194, 사용자 12-25 "강화 성공 연출 해"). 예전엔 몇 강이든 같은 파란 빛기둥이었음.
// 색과 크기는 단계표(enchtier.ts)에서만 나옴: 무기 빛 색을 바꾸면 여기도 같이 바뀜. 모양은 fxshape3d 의 것을 써서 그리기가 안 늘어남.
import * as THREE from 'three';
import { burstOf, type Burst } from './enchtier.ts';
import type { EnchSpec } from './enchant3d.ts';
import type { Shapes } from './fxshape3d.ts';

type V3 = [number, number, number];
/** 쥔 무기의 줄(밑동 → 끝, 세상 좌표)과 빛이 터지는 자리 */
export interface WepAt { L: V3[]; hot: V3 }
/** 무기에 붙은 강화 빛 자리(enchGroup)에서 읽음. 칼은 끝, 지팡이는 수정, 활은 손잡이에서 터짐 */
export function wepAt(gl?: THREE.Object3D): WepAt | null {
  const d = gl?.userData as { spec?: () => EnchSpec; made?: EnchSpec } | undefined; if (!gl || !d?.spec) return null;
  const s = d.made ?? d.spec(), v = new THREE.Vector3(); gl.updateWorldMatrix(true, false);
  const L = s.line.map(p => gl.localToWorld(v.copy(p)).toArray() as V3); return { L, hot: L[Math.round((L.length - 1) * [1, .82, .5][s.mode])] };
}
/** 갑옷(또는 무기 자리를 모를 때): 몸을 감고 오르는 줄 */
const bodyAt = (x: number, y: number): WepAt => ({ L: Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI * 3; return [x + Math.cos(a) * .36, .25 + i / 12 * 1.4, y + Math.sin(a) * .36] as V3; }), hot: [x, 1.15, y] });

export interface EnchEv { x: number; y: number; r?: 'ok' | 'down' | 'gone'; slot?: 'wep' | 'arm'; id?: string; e?: number; from?: number }
const LOST = 0xff5a4a, WARN = 0xffcf7a, j = (k: number) => (Math.random() - .5) * 2 * k;
/** ring 은 줄어드는 고리(fx3d). 화면 흔들림 세기를 돌려줌 */
export function enchOut(S: Shapes, f: EnchEv, w: WepAt | null, low: boolean, ring: (c: number, s0: number, s1: number, t: number, a: number) => void): number {
  const { x, y } = f, { L, hot } = w ?? bodyAt(x, y), t = burstOf(f.e ?? 0, f.slot, f.id), q = (low ? .5 : 1) * S.k, C = pick(t);
  const at = (u: number): V3 => { const k = u * (L.length - 1), i = Math.min(L.length - 2, Math.floor(k)), g = k - i; return [0, 1, 2].map(n => L[i][n] + (L[i + 1][n] - L[i][n]) * g) as V3; };
  if (f.r === 'gone') return gone(S, x, y, Math.max(1, t.k), C, L, at, q, low, ring);
  if (f.r === 'down') {   // 축복이 막아 한 단계만 내려감: 빛이 무기에서 흘러내림
    const n = Math.round(20 * q); S.spray('flash', ...hot, 1, WARN, { life: .26, size: .6 }); for (let i = 0; i < n; i++) { const p = at(i / n); S.shoot('spark', p, [j(.7), .2 + Math.random() * .5, j(.7)], .6, i % 3 ? WARN : C(i), .024, 6, i / n * .14); }
    for (let i = 0; i < 3; i++) S.shoot('smoke', at(.3 + i * .3), [j(.2), .5, j(.2)], .7, 0x6a5c48, .22, 0, .1, .5); ring(WARN, 1.1, .3, .4, .5); return 0;
  }
  const K = t.k, m = !K || K > burstOf(f.from ?? 0, f.slot, f.id).k ? 1 : .78;   // 빛의 단계가 오르는 순간은 온전히, 같은 단계 안에서는 조금 작게
  // ① 빛이 밑동에서 끝으로 달려가 ② 끝에서 터짐
  const run = .09, n = 6 + K * 2; for (let i = 0; i < n; i++) S.shoot('spark', at(i / (n - 1)), [j(.5), .7 + Math.random(), j(.5)], .34, C(i), .02 + .003 * K, 1, i / (n - 1) * run);
  S.spray('flash', ...hot, 1, t.a, { life: .24 + .03 * K, size: (.5 + .24 * K) * m, wait: run * .7 });
  for (const i of [0, 1]) S.spray('spark', ...hot, (6 + 5 * K) * m * (low ? .5 : 1), C(i), { v: 1.5 + .55 * K, up: 1.8 + .5 * K, g: 5, life: .45 + .08 * K, size: .02 + .002 * K, wait: run });
  if (!K) return 0;
  // ③ 단계가 오를수록 겹이 늚: 땅 고리·빛기둥 → 둘째 고리·불길 → 마법진 → 몸을 감는 빛 → 오로라 장막
  const R = (1 + .36 * K) * m; S.disk('shock', x, y, t.b, .15, R, .4 + .05 * K, 1, .05, .05); S.pillar(x, y, t.a, .3 + .07 * K, (1.6 + .55 * K) * m, .6 + .08 * K, .75 + .1 * K, .04);
  if (K >= 3) { S.disk('shock', x, y, C(2), .1, R * .72, .5, .9, .06, .2); S.pillar(x, y, t.b, .45 + .08 * K, (1 + .4 * K) * m, .7 + .06 * K, .8, .12); }
  if (K === 3 || K === 4) for (let i = 0; i < 9 * q; i++) S.shoot('fire', at(i / 9), [j(.5), .9 + Math.random() * .9, j(.5)], .5, t.b, .2, -.6, run * i / 9, .8);
  if (K >= 4) S.disk('rune', x, y, t.a, 0, (1 + .2 * K) * m, .9 + .05 * K, .95, .05, .06);
  if (K >= 5 && !low) for (let i = 0; i < K - 2; i++) S.arc(x, .35 + i * .45, y, (.8 + .05 * K) * m, i * 2.1, .12, 5.4, .5, C(i), .85, .3, .05 + i * .07);
  if (K >= 6 && !low) {   // 오로라 장막: 둘레에 두 색 빛기둥이 차례로 섬 + 천천히 내려앉는 빛가루
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + .4; S.pillar(x + Math.cos(a) * 1.35, y + Math.sin(a) * 1.35, C(i), .42, 2.7 + (i % 2) * .7, .8, .85, .08 + i * .05); }
    for (const i of [0, 1]) S.spray('spark', x, 2.1, y, 16, C(i), { v: .9, up: .7, g: 1.1, life: 1.1, size: .026, sp: 1.1, wait: .25 });
  }
  return low ? 0 : [0, 0, 0, 2, 3, 4, 6][K] * m;
}
/** 단계의 색을 번갈아. 두 색이 흐르는 단계(two)는 네 색 */
const pick = (t: Burst) => { const c = t.two ? [t.a, t.two[0], t.b, t.two[1]] : [t.a, t.b]; return (i: number) => c[i % c.length]; };
/** 증발: 무기가 하얗게 달아올랐다가 밑동부터 재와 불씨로 풀려 올라감. 땅의 빛은 안으로 빨려 듦. 잃은 단계가 높을수록 많음 */
function gone(S: Shapes, x: number, y: number, K: number, C: (i: number) => number, L: V3[], at: (u: number) => V3, q: number, low: boolean, ring: (c: number, s0: number, s1: number, t: number, a: number) => void): number {
  for (let i = 0; i < L.length - 1; i += 2) S.bolt(L[i], L[Math.min(L.length - 1, i + 2)], .3 + i * .012, C(0), .075 + .008 * K);
  S.spray('flash', ...at(.6), 1, C(0), { life: .22, size: .9 + .1 * K }); ring(C(0), 1.5 + .13 * K, .08, .5, .9); if (K >= 3) ring(LOST, 1.1 + .1 * K, .05, .62, .7);
  const n = Math.round((26 + 7 * K) * q), s = Math.round((9 + K) * (low ? .5 : 1));
  for (let i = 0; i < n; i++) { const u = i / n, p = at(u); S.shoot('spark', [p[0] + j(.05), p[1], p[2] + j(.05)], [j(.45), .7 + Math.random() * 1.1, j(.45)], .6 + Math.random() * .5, i % 3 ? C(i) : LOST, .02 + .002 * K, -1.1, .1 + u * .32); }
  for (let i = 0; i < s; i++) { const u = i / s; S.shoot('smoke', at(u), [j(.25), .8 + Math.random() * .5, j(.25)], .8 + Math.random() * .35, i % 2 ? 0x544a50 : 0x332e34, .2 + Math.random() * .1, 0, .13 + u * .32, .8); }
  S.disk('scorch', x, y, LOST, 0, .75, 1.3, .55, .035, .2); return low ? 0 : 3;
}
