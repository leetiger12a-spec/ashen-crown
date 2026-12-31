// 검 모양(v83): 무기마다 가방 그림(src/assets/icons)과 같은 칼날·코등이·색(사용자 12-23 "가방에 있는 무기 모양과 일치"). 길이와 쥐는 자리는 모두 같아 동작·닿는 거리는 그대로(mx3d BLADE).
// y 가 칼끝 쪽, 손바닥 가운데가 원점. 칼날 넓은 면이 ±Z.
import * as THREE from 'three';
import { Forge, bell, sm, type Mt, type V3, type W } from './knight3d.ts';

/** 칼날: 곧은·끝이 벌어진(단검)·물결 톱니(대검)·끝으로 넓어지는(조류·근원)·휜 외날(공허)·가는(별빛·침묵) */
export type BladeForm = 'std' | 'clip' | 'saw' | 'swell' | 'flare' | 'saber' | 'thin';
export interface SwordLook {
  b: BladeForm; teeth?: boolean;      // 밑동 톱니
  s: number; p: number; glow?: boolean; vein?: number;   // 날 색, 가운데 띠 색(glow 면 스스로 빛), 띠에 새긴 빛줄기
  motif?: number;                     // 밑동의 꺾쇠 무늬
  m: number; c: number; grip: number; ball?: boolean;   // 쇠붙이·보석·손잡이, 자루끝이 공 모양인지(아니면 각진 마개)
  x?: 'fire' | 'wings' | 'sun' | 'halo' | 'roots' | 'sprout' | 'bolt' | 'gear' | 'jaws'; r?: number;
}
const GOLD = 0xc8963c, SILVER = 0xb8bfca, BROWN = 0x4a2618, DARK = 0x2a2430;
export const SWORDS: Record<string, SwordLook> = {
  dagger: { b: 'clip', s: 0xaaa6a4, p: 0x8f8078, m: GOLD, c: 0x3a90d0, grip: 0x5a2a1c, r: .42 },
  sword: { b: 'std', teeth: true, s: 0xd0d4dc, p: 0xa4a9b2, motif: SILVER, m: SILVER, c: 0x2a78e0, grip: BROWN },
  great: { b: 'saw', s: 0xccced2, p: 0x9da0a6, motif: GOLD, m: GOLD, c: 0x2a90d0, grip: BROWN },
  ember: { b: 'std', s: 0xffa040, p: 0xff5a10, glow: true, m: 0xd88434, c: 0x60b0ff, grip: 0x6a2414, x: 'fire' },
  tide: { b: 'swell', s: 0xd4dfea, p: 0x1e6ee0, glow: true, m: SILVER, c: 0xf0c050, grip: DARK },
  ignw: { b: 'std', teeth: true, s: 0xffd070, p: 0xe83808, glow: true, m: GOLD, c: 0xffc040, grip: 0x6a2414, x: 'fire' },
  rimeb: { b: 'std', teeth: true, s: 0xdcf0fa, p: 0x3cb0e4, glow: true, motif: 0xb0e4f8, m: 0xc0d8ea, c: 0x40d0f0, grip: 0x343c4a, r: .16 },
  stormb: { b: 'std', s: 0xc4c0ba, p: 0x6a645f, vein: 0xffc840, m: GOLD, c: 0xffe080, grip: BROWN },
  voidb: { b: 'saber', s: 0x8a58e0, p: 0x6a2cd0, glow: true, m: 0xa8a4b2, c: 0x9a8cc0, grip: DARK },
  starb: { b: 'thin', s: 0xd4d8e2, p: 0x6a7082, m: 0x9aa0b0, c: 0xd8e4ff, grip: DARK },
  originb: { b: 'flare', teeth: true, s: 0xb8ab9a, p: 0x9a6424, vein: 0xffa828, m: 0xb07a34, c: 0xf0d090, grip: BROWN },
  silentb: { b: 'thin', s: 0xc0bcc8, p: 0x55516a, m: 0x565262, c: 0x8a86a0, grip: 0x1c1a20, ball: true },
  flameb: { b: 'std', teeth: true, s: 0xffb458, p: 0xff6414, glow: true, m: GOLD, c: 0xff5a20, grip: 0x7a1c18, ball: true, x: 'fire' },
  dawnb: { b: 'std', s: 0xe8ecf4, p: 0xc4c9d6, motif: GOLD, m: GOLD, c: 0xf4f0e4, grip: BROWN, x: 'wings' },
  sunb: { b: 'std', teeth: true, s: 0xe6e6ee, p: 0xc0c1ca, motif: 0xff8a28, m: 0xd89a30, c: 0xff7a20, grip: 0x6a2a1c, x: 'sun' },
  halob: { b: 'std', teeth: true, s: 0xeceef6, p: 0xc6cad6, motif: SILVER, m: GOLD, c: 0xfff4e0, grip: 0x5a2230, ball: true, x: 'halo' },
  noerab: { b: 'std', s: 0xe4f0f8, p: 0x4cb8e4, glow: true, motif: GOLD, m: GOLD, c: 0x38b0d0, grip: 0x22304a },
  iserb: { b: 'std', teeth: true, s: 0xc4aa9a, p: 0x8a5e4c, motif: 0xa86a3c, m: 0xa86a3c, c: 0x20b080, grip: BROWN },
  kairb: { b: 'std', teeth: true, s: 0xa8b0bd, p: 0x7c8596, motif: GOLD, m: GOLD, c: 0x2aa0b8, grip: 0x6a1830 },
  veyb: { b: 'std', teeth: true, s: 0xb0a48e, p: 0x7a4c2c, m: 0xb0723a, c: 0x20a858, grip: BROWN, x: 'roots' },
  orwb: { b: 'std', teeth: true, s: 0xe2f2da, p: 0x50cc24, glow: true, motif: GOLD, m: GOLD, c: 0xc0e040, grip: BROWN, x: 'sprout' },
  eilb: { b: 'std', teeth: true, s: 0xccd8d4, p: 0x84948f, motif: 0x20b080, m: 0xb0bcbc, c: 0x30c890, grip: DARK },
  tesb: { b: 'std', s: 0xb8bcc4, p: 0x747a86, motif: 0x8a8e98, m: 0x8a8e98, c: 0xd0d8e8, grip: DARK },
  urvb: { b: 'std', s: 0xffe078, p: 0xe8a010, glow: true, motif: GOLD, m: GOLD, c: 0xc0e040, grip: BROWN, x: 'bolt' },
  arvb: { b: 'std', teeth: true, s: 0xe2ecf4, p: 0xb0c6d8, motif: GOLD, m: 0xd8b058, c: 0x20c0a0, grip: DARK },
  hesb: { b: 'swell', s: 0xf4dcc4, p: 0xf06428, glow: true, motif: 0xe8a848, m: 0xc88438, c: 0xffc058, grip: 0x4a1e34, ball: true },
  // 208 Lv 300~600: 단계가 오를수록 날이 넓고 화려함
  crmb: { b: 'saw', s: 0xe8a0a8, p: 0xc81028, glow: true, motif: 0x8a1420, m: 0x6a1a22, c: 0xff3048, grip: 0x240a10 },
  glab: { b: 'swell', teeth: true, s: 0xeefaff, p: 0x68c8ff, glow: true, motif: 0xd8f4ff, m: 0x9cc8e4, c: 0x90f0ff, grip: 0x24405c, r: .1, x: 'halo' },
  phtb: { b: 'thin', s: 0xb8ffe0, p: 0x18c890, glow: true, vein: 0x40ffb0, m: 0x24443c, c: 0x60ffc0, grip: 0x101c1a, ball: true, motif: 0x60ffc0 },
  drdb: { b: 'flare', teeth: true, s: 0x54486c, p: 0x7c20f0, glow: true, vein: 0xb060ff, m: 0x342a48, c: 0xc070ff, grip: 0x140e1e, x: 'bolt' },
  drcb: { b: 'saw', s: 0xf8d890, p: 0xd87808, glow: true, vein: 0xffd040, m: 0xe0a030, c: 0xff4020, grip: 0x5a1a10 },
  phxb: { b: 'flare', s: 0xfff0b0, p: 0xff5008, glow: true, motif: 0xffc040, m: 0xf0a828, c: 0xffe060, grip: 0x7a1c08, ball: true, x: 'fire' },
  csmb: { b: 'swell', s: 0xfafaff, p: 0x5a48ff, glow: true, vein: 0xffe8a0, motif: 0xffe8a0, m: 0xf0dca0, c: 0xb0a0ff, grip: 0x181040, x: 'sun' },
  aeob: { b: 'flare', teeth: true, s: 0xfff6e0, p: 0x149484, glow: true, vein: 0x7cffe4, m: 0xecb440, c: 0x5cffe0, grip: 0x123a38, x: 'gear' },   // 245 톱니 코등이와 두 바늘
  immb: { b: 'flare', s: 0xfff6dc, p: 0x0c7a48, glow: true, vein: 0x70ffb0, m: 0xf0bc40, c: 0x60ffa0, grip: 0x0c2a1c, x: 'jaws' },   // 257 용의 턱이 날을 문 코등이
};
export const swordOf = (id?: string): SwordLook => SWORDS[id ?? ''] ?? SWORDS.sword;

const Y0 = .085, YG = .076;
/** 칼날 옆모습: [반쪽 너비(1 = 기본), 가운데가 옆으로 밀린 정도]. v 0 밑동 ~ 1 끝 */
function edge(k: SwordLook, v: number): [number, number] {
  const tip = (at: number, p = 1) => v < at ? 1 : Math.max(0, (1 - v) / (1 - at)) ** p, saw = (n: number, h: number) => { const z = v * n, f = z - Math.floor(z); return h * Math.max(0, 1 - f * 2.4); };
  const T = k.teeth && v < .19 ? 1.02 + saw(16, .42) : 1;
  switch (k.b) {
    case 'clip': return [v < .68 ? 1 - .06 * v : (v < .74 ? .96 + (v - .68) * 7 : 1.38) * tip(.76), 0];
    case 'saw': { const z = v * 11, c = Math.abs(Math.sin(z * Math.PI)); return [v < .72 ? .9 + (v > .05 ? .34 * (1 - c) ** 1.5 : 0) : (v < .77 ? .9 + (v - .72) * 7.5 : 1.27) * tip(.8), 0]; }
    case 'swell': return [(.86 + .36 * sm(.2, .76, v)) * tip(.77, .95), 0];
    case 'flare': return [(k.teeth && v < .16 ? .95 + saw(16, .3) : .86 + .52 * sm(.2, .8, v)) * tip(.82, .8), 0];
    case 'saber': return [(.78 + .2 * bell(v, .5, .3)) * Math.max(0, 1 - v ** 5) ** .9, 5 * v * v - 2.6 * v];
    case 'thin': return [(.5 - .1 * v) * tip(.92), 0];
    default: return [T * tip(.85), 0];
  }
}
const ROWS: Record<BladeForm, number> = { std: 26, clip: 25, saw: 66, swell: 18, flare: 28, saber: 24, thin: 14 };
const R: W = [['handR', 1]], v3 = (a: V3) => new THREE.Vector3(...a);

export function swordArt(L: number, w: number, k: SwordLook = SWORDS.sword, gripL?: number) {
  const F = new Forge(), hw = .064 * w, tk = .0125 * w, ST: Mt = [k.s, .22, (k.r ?? .24) + .06, 0], ME: Mt = [k.m, .45, .36, 1], GEM: Mt = [k.c, .2, .1, 9], thin = k.b === 'thin', G = w * (thin ? .95 : 1.28);
  const T = (P: V3[], r: (u: number) => number, m = ME, n = 10, rs = 6, flat = 1) => F.tube(P.map(v3), r, m, R, n, rs, false, flat);
  const at = (v: number, x: number, z: number) => { const [q, c] = edge(k, v), s = Math.min(1, q); return new THREE.Vector3((x * q + c) * hw, Y0 + v * L, z * tk * (.3 + .7 * s)); };
  // ── 칼날: 은빛 날(빗면) + 살짝 파인 가운데 띠. 띠는 칼끝 앞에서 뾰족하게 모이고 그 앞은 능선
  const N = ROWS[k.b], pw = (v: number) => .56 * (1 - sm(.8, .93, v)), P: Mt = k.glow ? [k.p, 0, .4, 11] : [k.p, .22, .4, 0];
  const strip = (a: (v: number) => [number, number], b: (v: number) => [number, number], out: V3, m: Mt, v0 = 0, v1 = 1, n = N) => F.grid((u, t) => { const v = v0 + (v1 - v0) * t, A = a(v), B = b(v); return at(v, A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u); }, 1, n, false, m, R, { out: v3(out), q: (u, t) => [u * 2 - 1, v0 + (v1 - v0) * t] });
  for (const z of [1, -1]) {
    for (const x of [1, -1]) { strip(() => [x, 0], v => [x * (pw(v) + .1), z], [x * .5, 0, z], ST); strip(v => [x * (pw(v) + .1), z], v => [x * pw(v), z * .72], [-x * .3, 0, z], ST, 0, .94, 12); }
    strip(v => [-pw(v), z * .72], v => [pw(v), z * .72], [0, 0, z], P, 0, .94, 14); strip(v => [-pw(v) - .1, z], v => [pw(v) + .1, z], [0, 0, z], ST, .9, 1, 3);
    if (k.vein) { const V: Mt = [k.vein, 0, .5, 8], Q = Array.from({ length: 11 }, (_, i) => { const v = .06 + i * .07; return at(v, (k.b === 'flare' ? .24 * Math.sin(i * 1.9) : (i % 2 ? .2 : -.2) * (1 - i * .05)), z * .8); }); F.tube(Q, u => .0075 * w * (1 - u * .5), V, R, k.x === 'gear' ? 18 : 30, k.x === 'gear' ? 4 : 5); if (k.b === 'flare') F.ball(at(.84, 0, z * .8).toArray() as V3, [.02 * w, .034 * w, .005], [k.vein, 0, .5, 9], R, { seg: 4 }); }
    if (k.motif) { const q: Mt = [k.motif, .4, .4, k.x === 'sun' ? 9 : 1]; for (const [a, b] of [[.03, .13], [.075, .185]]) F.tube([at(a, -.5, z * .86), at(b, 0, z * .86), at(a, .5, z * .86)], () => .0052 * w, q, R, 8, 4); }
  }
  // ── 코등이: 가운데 마름모 받침에 보석, 팔 끝은 위아래로 벌어진 발톱
  for (const s of [1, -1]) {
    T([[0, YG, 0], [s * .05 * G, YG - .002, 0], [s * .102 * G, YG + .008, 0]], u => (.025 - .007 * u) * G ** .5, ME, 5, 8, .8);
    T([[s * .108 * G, YG - .03 * G, 0], [s * .1 * G, YG - .004, 0], [s * .106 * G, YG + .022, 0], [s * .126 * G, YG + .052 * G, 0]], u => .0145 * Math.sin(Math.PI * Math.min(1, .12 + u * .86)) ** .6 * 1.35 * G ** .5 + .0008, ME, 10, 6, .85);
    F.ball([s * .108 * G, YG + .004, 0], [.013 * G, .013 * G, .012], ME, R, { seg: 6 });
  }
  F.ball([0, YG, 0], [.04 * G, .05 * G, .025], ME, R, { seg: 4 });
  for (const z of [1, -1]) F.ball([0, YG, z * .019], [.018 * G, .024 * G, .01], GEM, R, { seg: 4 });
  // ── 손잡이와 자루끝
  const gl = gripL ?? .17 + .1 * (w - 1), H: [number, number][] = []; for (let i = 0; i <= 20; i++) H.push([.062 - gl * i / 20, .0145 + (i % 2 ? .0026 : 0)]);
  F.turn(new THREE.Vector3(), new THREE.Vector3(0, 1, 0), H, [k.grip, 0, .75, 3], R, { seg: 9 });
  const pe = .05 - gl, cap = (Q: [number, number][], seg: number) => F.turn(new THREE.Vector3(), new THREE.Vector3(0, 1, 0), Q, ME, R, { seg });
  if (k.ball) { cap([[pe + .02, .015], [pe + .012, .022], [pe + .004, .016]], 10); F.ball([0, pe - .02, 0], [.034, .034, .034], ME, R, { seg: 12 }); for (const z of [1, -1]) F.ball([0, pe - .02, z * .025], [.017, .017, .012], GEM, R, { seg: 8 }); }
  else { cap([[pe + .018, .016], [pe + .008, .026], [pe - .016, .04], [pe - .036, .03], [pe - .052, .0005]], 4); for (const z of [1, -1]) for (const x of [1, -1]) F.ball([x * .017, pe - .014, z * .017], [.013, .016, .013], GEM, R, { seg: 6 }); }
  // ── 그림의 특별한 조각
  const y = (v: number) => Y0 + v * L;
  switch (k.x) {
    case 'fire': for (const a of [0, 1]) F.grid((u, v) => { const x = u * 2 - 1, r = hw * (a ? 1.3 : 2.3) * (1 - .25 * v); return new THREE.Vector3(a ? 0 : x * r, y(-.01 + v * 1.01), a ? x * r : 0); }, 4, 10, false, [0xff7a20, 0, 1, 10], R, { q: (u, v) => [u * 2 - 1, v], out: a ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1) }); break;
    case 'wings': for (const s of [1, -1]) for (let i = 0; i < 5; i++) T([[s * .04, YG + .02, 0], [s * (.12 - i * .004), YG + .03 - i * .008, .004], [s * (.2 - i * .02), YG - .0 - i * .012, .006], [s * (.255 - i * .034), YG - .1 - i * .016 + (i === 0 ? .02 : 0), 0]], u => .025 * Math.sin(Math.PI * Math.min(1, .2 + u * .8)) ** .8 + .0008, [0xf2ece0, 0, .7, 4], 7, 5, .4); break;
    case 'gear': { const c = YG + .06, GO: Mt = [0xffcc58, .85, .22, 1], LI: Mt = [k.c, .3, .35, 9], hp = (r: number, w: number, m: Mt) => F.tube(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2; return new THREE.Vector3(Math.sin(a) * r, c + Math.cos(a) * r, 0); }), () => w, m, R, r > .1 ? 26 : 20, r > .1 ? 4 : 3, true); hp(.125, .0165, GO); hp(.098, .006, LI); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, s = Math.sin(a), e = Math.cos(a), r = i % 3 ? .162 : .2; T([[s * .12, c + e * .12, 0], [s * (r - .012), c + e * (r - .012), 0], [s * r, c + e * r, 0]], u => (i % 3 ? .0145 : .019) * (u > .9 ? .5 : 1), GO, 2, 4, .7); }
      for (const z of [.02, -.02]) for (const [a, l] of [[.65, .092], [-1.2, .062]]) T([[0, c, z], [Math.sin(a) * l * .7, c + Math.cos(a) * l * .7, z], [Math.sin(a) * l, c + Math.cos(a) * l, z]], u => .0095 * (1.1 - u), LI, 2, 3, .5); break; }
    case 'jaws': { const c = YG, GO: Mt = [0xffc848, .85, .22, 1], BO: Mt = [0xf8eed2, 0, .45, 4], LI: Mt = [k.c, .3, .35, 9]; F.ball([0, c + .015, 0], [.078, .05, .036], GO, R, { seg: 7 }); for (const s of [1, -1]) { T([[s * .05, c + .02, 0], [s * .15, c - .025, 0], [s * .235, c + .035, 0], [s * .245, c + .16, 0]], u => .026 * (1 - .95 * u ** 1.2), GO, 5, 4); T([[s * .06, c - .01, 0], [s * .14, c - .075, 0], [s * .205, c - .07, 0]], u => .017 * (1 - .93 * u), GO, 4, 3); T([[s * .058, c + .04, 0], [s * .098, c + .13, 0], [s * .062, c + .25, 0]], u => .022 * (1 - .94 * u ** 1.4), BO, 5, 4); T([[s * .16, c, 0], [s * .19, c + .07, 0], [s * .172, c + .13, 0]], u => .013 * (1 - .92 * u), BO, 2, 3); for (const z of [1, -1]) { T([[s * .026, c + .04, z * .022], [s * .04, c + .105, z * .026], [s * .018, c + .17, z * .021]], u => .0125 * (1 - .93 * u), BO, 2, 3); F.ball([s * .036, c + .022, z * .03], [.014, .011, .008], LI, R, { seg: 4 }); } } break; }
    case 'sun': { const c = YG + .06, SU: Mt = [0xffb428, .3, .35, 9]; F.turn(new THREE.Vector3(0, c, -.004), new THREE.Vector3(0, c, 1), [[0, .0005], [0, .1], [.008, .1], [.008, .0005]], SU, R, { seg: 20, fw: new THREE.Vector3(0, 1, 0) }); for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * Math.PI * 2, r = i % 2 ? .155 : .2; T([[Math.sin(a) * .094, c + Math.cos(a) * .094, 0], [Math.sin(a) * r, c + Math.cos(a) * r, 0]], u => .024 * (1 - u) + .0005, SU, 2, 4, .3); } break; }
    case 'halo': { const c = y(.3), H: Mt = [0xffe6a0, 0, .5, 9]; F.tube(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2; return new THREE.Vector3(Math.sin(a) * .165, c + Math.cos(a) * .165, 0); }), () => .0075, H, R, 36, 5, true); break; }
    case 'roots': { const M: Mt = [0x84583a, 0, .85, 2]; for (const s of [1, -1]) { F.tube(Array.from({ length: 13 }, (_, i) => { const v = .03 + i * .058, a = i * .95 + (s > 0 ? 0 : Math.PI); return new THREE.Vector3(Math.sin(a) * hw * 1.35, y(v), Math.cos(a) * .024); }), u => .0125 * (1 - u * .65), M, R, 36, 5); T([[s * hw * 1.2, y(.52), 0], [s * hw * 2, y(.56), .01], [s * hw * 2.3, y(.63), 0]], u => .0095 * (1 - u) + .0006, M, 6, 4); T([[s * hw * 1.1, y(.7), 0], [s * hw * 1.8, y(.71), -.01], [s * hw * 2.4, y(.76), 0]], u => .0085 * (1 - u) + .0006, M, 6, 4); } break; }
    case 'sprout': { const M: Mt = [0x58a828, 0, .6, 2]; T([[.03, YG + .02, .012], [.052, YG + .05, .016], [.06, YG + .08, .014]], () => .003, M, 5, 5); for (const s of [1, -1]) T([[.06, YG + .078, .014], [.06 + s * .022, YG + .1, .016], [.06 + s * .046, YG + .106, .012]], u => .0125 * Math.sin(Math.PI * Math.min(1, u * .9 + .08)) + .0005, M, 6, 6, .3); break; }
    case 'bolt': { const M: Mt = [0xffe45a, 0, .5, 9]; for (const [s, a] of [[1, .12], [-1, .4], [1, .62]]) for (let i = 0, p = v3([s * hw * .9, y(a), 0]); i < 4; i++) { const q = p.clone().add(v3([s * (i % 2 ? -.016 : .05), .045, (i % 2 ? .012 : -.012)])); F.tube([p, q], u => .0062 - .0012 * i * (1 - u) - .0012 * (i + 1) * u, M, R, 1, 4); p = q; } break; }
  }
  return F.done();
}
const SG = new Map<string, THREE.BufferGeometry>();
/** 한 번 만든 검은 다시 씀 */
export const swordGeoOf = (L: number, w: number, id?: string, /** 손잡이 길이(두 손으로 쥘 때) */ grip?: number) => { const key = `${id && SWORDS[id] ? id : 'sword'}:${L.toFixed(3)}:${w}:${grip ?? ''}`; let g = SG.get(key); if (!g) { g = swordArt(L, w, swordOf(id), grip); SG.set(key, g); } return g; };
/** 칼날 가운데가 옆으로 밀린 거리(m): 휜 칼만 0 이 아님. 강화 빛이 날을 따라가게 */
export const swordMid = (id: string | undefined, v: number, w: number) => edge(swordOf(id), v)[1] * .064 * w;
