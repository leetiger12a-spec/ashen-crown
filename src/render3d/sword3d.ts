// 검 모양(v82): 무기마다 칼날·코등이·자루끝·색이 다름. 길이와 쥐는 자리는 모두 같아 동작·닿는 거리는 그대로(mx3d BLADE).
// y 가 칼끝 쪽, 손바닥 가운데가 원점. 칼날 넓은 면이 ±Z.
import * as THREE from 'three';
import { Forge, bell, sm, type Mt, type V3, type W } from './knight3d.ts';

/** 칼날: 곧은·잎·넓은·불꽃(물결)·송곳니(휜)·수정(깎은 면)·갈래(가운데 틈)·성벽(밑동에 갈고리)·번개(꺾인) */
export type BladeForm = 'plain' | 'leaf' | 'broad' | 'flame' | 'fang' | 'ice' | 'twin' | 'gate' | 'bolt';
/** 코등이: 휜 막대·날개·고리·초승달·가시덩굴·쇠못·왕관·물결 */
export type GuardForm = 'bar' | 'wing' | 'ring' | 'moon' | 'thorn' | 'spike' | 'crown' | 'wave';
/** b 칼날 g 코등이, s 칼날 색 m 쇠붙이 색 c 보석 색, e 칼날 홈의 빛(없으면 빛 없음), r 칼날 거칢 */
export interface SwordLook { b: BladeForm; g: GuardForm; s: number; m: number; c: number; e?: number; r?: number; grip?: number }

const PLAIN: SwordLook = { b: 'plain', g: 'bar', s: 0xdfe6f0, m: 0xb88a3c, c: 0x2a66e0 };
export const SWORDS: Record<string, SwordLook> = {
  dagger: { b: 'plain', g: 'bar', s: 0x8d7a6c, m: 0x5a4a3c, c: 0x3a3430, r: .5 },
  sword: PLAIN,
  great: { b: 'gate', g: 'bar', s: 0xe8edf6, m: 0x9aa4b4, c: 0x9fc4ff },
  ember: { b: 'flame', g: 'spike', s: 0x5a4a46, m: 0x3a3334, c: 0xff5a1a, e: 0xff5a18, r: .36 },
  tide: { b: 'fang', g: 'wave', s: 0xa8ccd2, m: 0x2f7d88, c: 0x38c8e0, e: 0x2fb8d8 },
  ignw: { b: 'flame', g: 'moon', s: 0x3c2c2c, m: 0x8a3a20, c: 0xff3a10, e: 0xff3208, r: .34 },
  rimeb: { b: 'ice', g: 'spike', s: 0xc4e2f6, m: 0x7a94aa, c: 0x8fdcff, e: 0x6fc8ff, r: .14 },
  stormb: { b: 'twin', g: 'wing', s: 0xe4dfc4, m: 0xc09a3a, c: 0xffe060, e: 0xffd040 },
  voidb: { b: 'fang', g: 'moon', s: 0x3a3048, m: 0x54406e, c: 0xb060ff, e: 0x9a48ff, r: .28 },
  starb: { b: 'leaf', g: 'crown', s: 0xe6e8f4, m: 0xd8c078, c: 0xfff0b0, e: 0xffe8a0 },
  originb: { b: 'broad', g: 'crown', s: 0xd8b898, m: 0x8a5a34, c: 0xff9a4a, e: 0xff8a3a },
  silentb: { b: 'plain', g: 'spike', s: 0x9aaabc, m: 0x46505e, c: 0xa8c8e8, r: .3 },
  flameb: { b: 'leaf', g: 'moon', s: 0xd89a68, m: 0x9a4a22, c: 0xffa040, e: 0xff8a28 },
  dawnb: { b: 'broad', g: 'wing', s: 0xf0e4c4, m: 0xd0a040, c: 0xffd070, e: 0xffc860 },
  sunb: { b: 'gate', g: 'ring', s: 0xf0d898, m: 0xd89a28, c: 0xffb020, e: 0xffb428 },
  halob: { b: 'plain', g: 'ring', s: 0xf6f2e2, m: 0xe0cc90, c: 0xfff4d0, e: 0xfff0c0 },
  noerab: { b: 'fang', g: 'wing', s: 0xdce8f4, m: 0x8aa4c0, c: 0xc0e0ff },
  iserb: { b: 'gate', g: 'crown', s: 0xb8d0c0, m: 0x5c8070, c: 0x80e8b0, e: 0x60d898 },
  kairb: { b: 'broad', g: 'crown', s: 0x9c9a98, m: 0xb89a58, c: 0xff6a1a },
  veyb: { b: 'leaf', g: 'thorn', s: 0x9cb488, m: 0x5a4630, c: 0x90e060, grip: 0x4a3622 },
  orwb: { b: 'plain', g: 'thorn', s: 0xd0e4c0, m: 0x8a7a48, c: 0xc8f090, e: 0xa8e070, grip: 0x5a4a28 },
  eilb: { b: 'twin', g: 'wave', s: 0xdcf0f6, m: 0x90b4c4, c: 0xb8f0ff },
  tesb: { b: 'bolt', g: 'spike', s: 0x8494b4, m: 0x3c4660, c: 0x70a8ff, e: 0x5a98ff },
  urvb: { b: 'bolt', g: 'wing', s: 0xd8cc80, m: 0x8a7a30, c: 0xffe840, e: 0xffe030 },
  arvb: { b: 'ice', g: 'wing', s: 0x98d0f0, m: 0xd0dce8, c: 0x60c0ff, e: 0x48b0ff, r: .16 },
};
export const swordOf = (id?: string): SwordLook => SWORDS[id ?? ''] ?? PLAIN;

const GUARD_Y = .076;
/** 칼날 옆모습: [반쪽 너비(1 = 기본), 가운데가 옆으로 밀린 정도(1 = 기본 너비)]. v 0 밑동 ~ 1 끝 */
function edge(b: BladeForm, v: number): [number, number] {
  const tip = (at: number, p = .5) => v < at ? 1 : Math.max(0, (1 - v) / (1 - at)) ** p;
  switch (b) {
    case 'leaf': return [(.72 + .62 * bell(v, .6, .26)) * tip(.66, .8), 0];
    case 'broad': return [(1.42 - .14 * v) * tip(.86, .75), 0];
    case 'flame': return [(1.12 - .3 * v) * tip(.84, .7), .5 * Math.sin(v * Math.PI * 7) * sm(.02, .2, v) * (1 - v * .55)];
    case 'fang': return [(1 + .5 * bell(v, .68, .22)) * tip(.7, .85), 1.5 * v * v - 1.1 * sm(.1, .7, v) * v - .1];
    case 'ice': { const z = v * 5 + .25, f = z - Math.floor(z); return [(1.55 - .75 * v) * (f < .82 ? .72 + .5 * f : 1.13 - (f - .82) * 2.3) * tip(.84, 1), .12 * (Math.floor(z) % 2 ? 1 : -1) * sm(0, .2, v) * (1 - v)]; }
    case 'twin': return [(1.5 + .25 * bell(v, .38, .2) - .3 * v) * tip(.74, .7), 0];
    case 'gate': return [(1.08 - .2 * v + .95 * bell(v, .115, .032)) * (v < .06 ? .8 : 1) * tip(.84, .6), 0];
    case 'bolt': { const z = v * 4, i = Math.floor(z), f = z - i, t = (i % 2 ? 1 - f : f) * 2 - 1; return [(1.2 - .4 * v) * tip(.82, .8), 1.0 * t * sm(0, .12, v) * (1 - sm(.7, 1, v))]; }
    default: return [(1 - .22 * v) * tip(.82), 0];
  }
}
const ROWS: Record<BladeForm, number> = { plain: 18, leaf: 20, broad: 18, flame: 34, fang: 22, ice: 36, twin: 20, gate: 26, bolt: 32 };
const R: W = [['handR', 1]], v3 = (a: V3) => new THREE.Vector3(...a);

export function swordArt(L: number, w: number, k: SwordLook = PLAIN) {
  const F = new Forge(), y0 = .085, hw = .031 * w, tk = .0085 * w, ST: Mt = [new THREE.Color(k.s).lerp(new THREE.Color(0xcfd6e0), k === SWORDS.dagger ? 0 : .22).getHex(), .7, k.r ?? .22, 0], ME: Mt = [k.m, .7, .42, 1], GEM: Mt = [k.c, .2, .1, 9];
  // ── 칼날: 단면의 꼭짓점을 따라 면을 하나씩(모서리가 날카롭게)
  const face = (a: (v: number) => [number, number], b: (v: number) => [number, number], out: THREE.Vector3, m: Mt = ST, v0 = 0, v1 = 1, shade?: (u: number, v: number) => number) => F.grid((u, t) => { const v = v0 + (v1 - v0) * t, [q, c] = edge(k.b, v), s = Math.min(1, q), A = a(v), B = b(v), X = A[0] + (B[0] - A[0]) * u, Z = A[1] + (B[1] - A[1]) * u; return new THREE.Vector3((X * q + c) * hw, y0 + v * L, Z * tk * (.35 + .65 * s)); }, 1, Math.max(4, Math.round(ROWS[k.b] * (v1 - v0))), false, m, R, { out, shade });
  const poly = (P: ((v: number) => [number, number])[]) => P.forEach((a, i) => { const b = P[(i + 1) % P.length], p = a(.3), q = b(.3); face(a, b, new THREE.Vector3((p[0] + q[0]) * .15, 0, p[1] + q[1])); });
  if (k.b === 'twin') {
    const gap = (v: number) => (.46 * (1 - sm(.5, .64, v))) * sm(.03, .09, v);
    for (const s of [1, -1]) { const P: ((v: number) => [number, number])[] = [v => [s * gap(v), .55], v => [s * (.5 + gap(v) * .4), .85], () => [s, 0], v => [s * (.5 + gap(v) * .4), -.85], v => [s * gap(v), -.55]]; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; face(a, b, i === 4 ? new THREE.Vector3(-s, 0, 0) : new THREE.Vector3(s * .3, 0, i < 2 ? 1 : -1)); }); }
  } else if (k.b === 'ice') poly([() => [-1, 0], () => [-.25, 1.5], () => [.3, 1.25], () => [1, 0], () => [.25, -1.5], () => [-.3, -1.25]]);
  else {   // 피홈: 가운데가 얕게 파였다가 칼끝 앞에서 능선으로 모임
    const g = (v: number) => 1 - sm(.62, .74, v), at = (x: number, z: number) => (v: number): [number, number] => [x, z * g(v) + Math.sign(z) * .95 * (1 - Math.abs(x)) * (1 - g(v))];
    poly([at(-1, 0), at(-.42, .8), at(-.2, .42), at(.2, .42), at(.42, .8), at(1, 0), at(.42, -.8), at(.2, -.42), at(-.2, -.42), at(-.42, -.8)]);
  }
  if (k.e) {   // 홈에 스민 빛
    const E: Mt = [k.e, 0, .5, 8], x = k.b === 'ice' ? .07 : .13, z = k.b === 'ice' ? 1.5 : k.b === 'twin' ? .1 : .5, end = k.b === 'twin' ? .62 : .66;
    for (const s of [1, -1]) face(v => [-x * (1 - v * .8) * 1.2, s * z], v => [x * (1 - v * .8) * 1.2, s * z], new THREE.Vector3(0, 0, s), E, .035, end, (_u, v) => 1 - .85 * v ** 1.5);
  }
  // ── 코등이
  const G = w * (k.b === 'plain' && k === SWORDS.dagger ? .8 : 1), Y = GUARD_Y, T = (P: V3[], r: (u: number) => number, m = ME, n = 14, rs = 7, flat = 1) => F.tube(P.map(p => v3(p)), r, m, R, n, rs, false, flat);
  switch (k.g) {
    case 'bar': T([[-.125 * G, .102, 0], [-.07 * G, .078, 0], [0, .074, 0], [.07 * G, .078, 0], [.125 * G, .102, 0]], u => .011 + .009 * Math.abs(u * 2 - 1) ** 3, ME, 20, 8); break;
    case 'wing': for (const s of [1, -1]) for (let i = 0; i < 4; i++) T([[s * .012, Y + .004, 0], [s * (.06 + i * .006) * G, Y - .012 + i * .012, 0], [s * (.12 - i * .012) * G, Y + .012 + i * .03, 0], [s * (.155 - i * .03) * G, Y + .06 + i * .034, 0]], u => .0115 * (1 - u) ** .6 + .001, ME, 7, 5); break;
    case 'ring': { const r = .068 * G, P = Array.from({ length: 20 }, (_, i) => { const a = i / 20 * Math.PI * 2; return new THREE.Vector3(Math.sin(a) * r, Y + .052 + Math.cos(a) * r, 0); }); F.tube(P, () => .009, ME, R, 26, 6, true);
      T([[-.085 * G, Y, 0], [0, Y - .004, 0], [.085 * G, Y, 0]], u => .0125 - .004 * Math.abs(u * 2 - 1)); for (let i = 1; i < 8; i++) { const a = i / 8 * Math.PI * 2; if (Math.abs(Math.sin(a)) > .3) T([[Math.sin(a) * r, Y + .052 + Math.cos(a) * r, 0], [Math.sin(a) * r * 1.5, Y + .052 + Math.cos(a) * r * 1.5, 0]], u => .008 * (1 - u) + .0008, ME, 4, 6); } break; }
    case 'moon': for (const s of [1, -1]) T([[0, Y - .004, 0], [s * .06 * G, Y - .006, 0], [s * .115 * G, Y + .03, 0], [s * .118 * G, Y + .085, 0], [s * .085 * G, Y + .125, 0]], u => .018 * (1 - u) ** .7 + .001, ME, 16, 7); break;
    case 'thorn': for (const s of [1, -1]) { T([[0, Y, 0], [s * .05 * G, Y - .014, .01], [s * .09 * G, Y + .012, -.008], [s * .135 * G, Y + .006, .004], [s * .16 * G, Y + .045, 0]], u => .013 * (1 - u) ** .6 + .0015, ME, 16, 6); T([[s * .02, Y, 0], [s * .045, Y + .04, .014], [s * .03, Y + .085, .012], [s * .012, Y + .13, .013]], u => .008 * (1 - u) + .0012, ME, 12, 5);
      for (const [x, y, d] of [[.055, -.012, -1], [.092, .012, 1], [.125, .006, -1]]) T([[s * x * G, Y + y, 0], [s * (x + .014) * G, Y + y + d * .034, 0]], u => .0065 * (1 - u) + .0005, ME, 4, 5); } break;
    case 'spike': for (const s of [1, -1]) { T([[0, Y, 0], [s * .06 * G, Y - .002, 0], [s * .15 * G, Y - .022, 0]], u => .0165 * (1 - u) + .0008, ME, 8, 4); T([[s * .03, Y, 0], [s * .06 * G, Y + .035, 0], [s * .066 * G, Y + .085, 0]], u => .01 * (1 - u) + .0006, ME, 8, 4); } break;
    case 'crown': T([[-.11 * G, Y + .004, 0], [0, Y - .004, 0], [.11 * G, Y + .004, 0]], () => .013, ME, 12, 8); for (let i = -2; i <= 2; i++) { const x = i * .05 * G, h = [.085, .05, .0, .05, .085][i + 2]; if (h) T([[x, Y, 0], [x * 1.06, Y + h * .6, 0], [x * 1.12, Y + h, 0]], u => .0125 * (1 - u) ** .8 + .0008, ME, 6, 4); F.ball([x * 1.12, Y - .014, 0], [.008, .008, .008], ME, R, { seg: 8 }); } break;
    case 'wave': for (const s of [1, -1]) T([[0, Y, 0], [s * .045 * G, Y + .018, 0], [s * .085 * G, Y - .008, 0], [s * .125 * G, Y + .012, 0], [s * .135 * G, Y + .05, 0], [s * .108 * G, Y + .058, 0], [s * .102 * G, Y + .036, 0]], u => .0145 * (1 - u) ** .5 + .002, ME, 22, 7); break;
  }
  F.ball([0, Y, 0], [.026, .02, .02], ME, R, { seg: 12 });
  if (k.g !== 'bar') for (const z of [1, -1]) F.ball([0, Y, z * .017], [.0115, .0115, .008], GEM, R, { seg: 10 });
  // ── 손잡이와 자루끝
  const gl = .17 + .1 * (w - 1), H: [number, number][] = []; for (let i = 0; i <= 26; i++) H.push([.066 - gl * i / 26, .0145 + (i % 2 ? .0022 : 0)]);
  F.turn(new THREE.Vector3(), new THREE.Vector3(0, 1, 0), H, [k.grip ?? 0x3c281a, 0, .75, 3], R, { seg: 10 });
  const pe = .05 - gl;
  if (k.g === 'spike' || k.g === 'thorn') { F.ball([0, pe, 0], [.021, .02, .021], ME, R, { seg: 10 }); T([[0, pe - .01, 0], [0, pe - .055, 0]], u => .014 * (1 - u) + .0006, ME, 4, 6); }
  else if (k.g === 'ring' || k.g === 'moon') { const P = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return new THREE.Vector3(Math.sin(a) * .021, pe - .012 + Math.cos(a) * .021, 0); }); F.tube(P, () => .0065, ME, R, 22, 6, true); F.ball([0, pe - .012, 0], [.011, .011, .009], GEM, R, { seg: 10 }); }
  else { F.ball([0, pe, 0], [.028, .028, .016], ME, R, { seg: 14 }); for (const z of [1, -1]) F.ball([0, pe, z * .013], [.013, .013, .008], GEM, R, { seg: 10 }); }
  return F.done();
}
const SG = new Map<string, THREE.BufferGeometry>();
/** 한 번 만든 검은 다시 씀 */
export const swordGeoOf = (L: number, w: number, id?: string) => { const k = swordOf(id), key = `${id && SWORDS[id] ? id : ''}:${L.toFixed(3)}:${w}`; let g = SG.get(key); if (!g) { g = swordArt(L, w, k); SG.set(key, g); } return g; };
