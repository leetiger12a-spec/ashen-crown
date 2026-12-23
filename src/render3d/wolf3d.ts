// 늑대 무리(3D v76, 코드로 만든 몬스터 11호): 회색 늑대, 잿눈 늑대(얼음 갈기), 공허 사냥개(등에 솟은 공허 수정), 재빛 사냥개(뼈 가면과 뿔).
// 네 발 동작은 beast3d 의 quadClips, 털 재질은 bog3d 의 hideSkin(종류 7). 배·다리·주둥이가 옅은 무늬는 다 만든 뒤 자리로 정함.
import * as THREE from 'three';
import { Forge, rigOf, sm, bell, type KBONES, type Mt, type W } from './knight3d.ts';
import { quadClips } from './beast3d.ts';
import type { HideSkin } from './bog3d.ts';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), PI = Math.PI;
const FUR: Mt = [0xffffff, 0, .88, 7], NOSE: Mt = [0x141214, 0, .35, 3], PAD: Mt = [0x2c2624, 0, .7, 3], CLAW: Mt = [0x3a342e, .05, .4, 3], GUM: Mt = [0x6c2c2c, 0, .4, 3], TOOTH: Mt = [0xf0e6cc, 0, .3, 3], DARK: Mt = [0x060405, 0, .4, 5], EYE: Mt = [0xffffff, 0, .4, 8], EAR: Mt = [0xd0a498, 0, .88, 7], BONE: Mt = [0xcfc4ac, 0, .55, 3], FIN: Mt = [0xffffff, .1, .25, 9];
export const WBONES: typeof KBONES = [
  ['hips', 'rig', 0, .86, -.4], ['spine', 'hips', 0, .88, -.1], ['chest', 'spine', 0, .84, .26], ['head', 'chest', 0, .95, .58],
  ...(['L', 'R'] as const).flatMap(s => { const k = s === 'L' ? 1 : -1; return [
    ['uarm' + s, 'chest', k * .12, .76, .34], ['farm' + s, 'uarm' + s, k * .145, .52, .27], ['hand' + s, 'farm' + s, k * .14, .145, .34],
    ['thigh' + s, 'hips', k * .11, .8, -.42], ['shin' + s, 'thigh' + s, k * .155, .53, -.29], ['foot' + s, 'shin' + s, k * .145, .28, -.56]] as typeof KBONES; }),
];
const WJ = Object.fromEntries(WBONES.map(b => [b[0], V(b[2], b[3], b[4])]));
/** 몸 단면: [z, 가운데 높이, 옆 반지름, 위아래 반지름]. 깊은 가슴, 홀쭉한 허리, 치켜든 목 */
const SEC: [number, number, number, number][] = [[-.67, .83, .01, .01], [-.64, .83, .075, .085], [-.54, .83, .14, .155], [-.38, .84, .155, .17], [-.18, .85, .14, .155], [.02, .82, .16, .195], [.2, .785, .178, .24], [.36, .8, .17, .235], [.49, .88, .145, .19], [.6, .97, .125, .155], [.7, 1.04, .124, .126], [.79, 1.055, .12, .108], [.86, 1.035, .1, .088], [.93, 1.01, .072, .066], [1.01, .998, .058, .052], [1.065, .997, .043, .039], [1.08, .997, .006, .006]];
const at = (v: number) => { const n = SEC.length - 1, x = Math.min(n - 1e-4, Math.max(0, v) * n), i = Math.floor(x), t = x - i, g = (j: number) => SEC[Math.max(0, Math.min(n, j))]; return [0, 1, 2, 3].map(c => { const a = g(i - 1)[c], b = g(i)[c], d = g(i + 1)[c], e = g(i + 2)[c]; return b + .5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a))); }); };
/** z 자리의 단면 */
const atZ = (z: number) => { let i = 0; while (i < SEC.length - 2 && SEC[i + 1][0] < z) i++; const a = SEC[i], b = SEC[i + 1], t = Math.min(1, Math.max(0, (z - a[0]) / (b[0] - a[0]))); return a.map((x, j) => x + (b[j] - x) * t); };
const ww: W = p => { const h = sm(.44, .66, p.z), c = sm(-.04, .2, p.z) * (1 - h), k = 1 - sm(-.36, -.14, p.z); return [['head', h], ['chest', c], ['hips', k], ['spine', Math.max(0, 1 - h - c - k)]]; };
const rnd = (i: number, s: number) => { const y = Math.sin(i * s + s) * 43758.5; return y - Math.floor(y); };

function build(orn: number) {
  const F = new Forge(.58), H: W = [['head', 1]], hd = V(0, 0, 0), surf = (a: number, v: number, e = 0) => { const [z, y, rx, ry] = at(v), c = Math.cos(a); return V(Math.sin(a) * (rx + e), y + c * (ry + e), z); };
  F.grid((u, v) => surf(u * PI * 2, v), 40, 72, true, FUR, ww);
  // 털 뭉치: 납작하고 끝이 뾰족, 뒤로 누움
  const tuft = (p: THREE.Vector3, dir: THREE.Vector3, n: THREE.Vector3, L: number, r: number, w: W = ww) => { const x = dir.clone().cross(n).normalize(); F.grid((u, v) => { const a = u * 2 - 1, q = r * 1.1 * (1 - v) ** .75 * (.75 + .9 * v * (1 - v)) + .0004; return p.clone().addScaledVector(dir, L * v).addScaledVector(n, L * .34 * Math.sin(v * 1.9) + q * .6 * (1 - a * a) - .004).addScaledVector(x, a * q); }, 2, 5, false, FUR, typeof w === 'function' ? (() => { const f = w(p); return () => f; })() : w, { out: n }); };
  const mane = orn === 1 ? 1.35 : orn === 3 ? .6 : 1;
  for (let i = 0; i < 215; i++) { const z = -.5 + 1.16 * rnd(i, 12.9), up = z > .16, a = (rnd(i, 78.2) - .5) * (z > .44 ? 5.2 : up ? 3.3 : 2.9), [, y, rx, ry] = atZ(z), c = Math.cos(a), s = Math.sin(a), n = V(s / rx, c / ry, 0).normalize(), ne = sm(.1, .45, z) * (1 - .4 * sm(.52, .66, z)), L = (.075 + .05 * rnd(i, 37.7) + .075 * ne * mane + (Math.abs(a) < .35 ? .035 : 0)); tuft(V(s * rx * .97, y + c * ry * .97, z), V(s * .12, up ? -.42 : -.12, -1).normalize(), n, L, .0165 + .009 * ne); }
  for (let i = 0; i < 30; i++) { const a = (i / 29 - .5) * 2.0 + PI, z = .45 + .12 * rnd(i, 5.1), [, y, rx, ry] = atZ(z); tuft(V(Math.sin(a) * rx * .95, y + Math.cos(a) * ry * .95, z), V(Math.sin(a) * .2, -.85, -.35).normalize(), V(Math.sin(a), 0, .7).normalize(), .1 * mane + .04 * rnd(i, 2.7), .017); }
  // 꼬리: 북슬북슬
  const tc = new THREE.CatmullRomCurve3([V(0, .88, -.6), V(0, .84, -.76), V(0, .68, -.92), V(0, .5, -1.02), V(0, .4, -1.12)]), HP: W = [['hips', 1]], sw = (v: number) => .75 * v * v;
  F.grid((u, v) => { const c = tc.getPointAt(v), t = tc.getTangentAt(v), y = t.clone().cross(V(1, 0, 0)), a = u * PI * 2, r = (.034 + .05 * Math.sin(Math.min(1, v * 1.15) * PI) ** .8) * (1 - v ** 7) + .0006; return c.add(V(Math.cos(a) * r * .9, 0, 0)).addScaledVector(y, Math.sin(a) * r); }, 16, 18, true, FUR, HP, { sway: (_u, v) => sw(v) });
  for (let i = 0; i < 44; i++) { const v = .1 + .66 * rnd(i, 9.3), a = i * 2.4, c = tc.getPointAt(v), t = tc.getTangentAt(v), y = t.clone().cross(V(1, 0, 0)), n = V(Math.cos(a), 0, 0).addScaledVector(y, Math.sin(a)), r = .034 + .042 * Math.sin(v * PI), L = .1 + .05 * rnd(i, 3.3), p = c.addScaledVector(n, r * .9), x = t.clone().cross(n); F.grid((u, w) => { const b = u * 2 - 1, q = .019 * (1 - w) ** .8 + .0004; return p.clone().addScaledVector(t, L * w).addScaledVector(n, L * .22 * w + q * .6 * (1 - b * b)).addScaledVector(x, b * q); }, 2, 5, false, FUR, HP, { sway: () => sw(v), out: n }); }
  // 얼굴: 이마와 눈두덩, 눈, 코, 벌린 입과 이빨
  const jaw = (u: number) => V(0, .955 - .05 * u - .018 * Math.sin(u * PI), .82 + .2 * u); F.tube([jaw(-.35), jaw(.2), jaw(.6), jaw(1)], u => .058 - .03 * u, FUR, H, 14, 14, false, .55); F.ball([jaw(1).x, jaw(1).y, jaw(1).z], [.029, .017, .02], FUR, H, { seg: 12 }); F.grid((u, v) => { const p = jaw(-.1 + v * 1.05), w = (.044 - .02 * v) * (u * 2 - 1); return V(w, p.y + .021 - .3 * Math.abs(w) * .2, p.z); }, 6, 8, false, GUM, H, { out: V(0, 1, 0) }); F.tube([V(0, .952, .87), V(0, .925, .93), V(0, .92, .99)], u => .022 - .006 * u, [0xa04848, 0, .35, 3], H, 8, 9, false, .4);
  F.grid((u, v) => { const z = .84 + .225 * v, w = (.07 - .034 * v) * (u * 2 - 1); return V(w, .966 + .004 * v, z); }, 6, 8, false, DARK, H, { out: V(0, -1, 0) }); F.ball([0, 1.011, 1.07], [.026, .021, .02], NOSE, H, { seg: 14 }); 
  for (const k of [1, -1]) {
    const s = k > 0 ? 'L' : 'R', tooth = (x: number, y: number, z: number, h: number, r: number) => F.tube([V(x, y, z), V(x * 1.02, y + h * .5, z + .003), V(x * .97, y + h, z - .004)], u => r * (1 - .92 * u), TOOTH, H, 5, 7);
    tooth(k * .034, .972, 1.028, -.05, .009); for (let i = 0; i < 5; i++) tooth(k * (.034 + i * .006), .972, 1.0 - i * .03, -.02 - .004 * (i % 2), .0068); for (let i = 0; i < 2; i++) tooth(k * (.007 + i * .012), .974, 1.055 - i * .006, -.016, .005);
    { const j = jaw(.9); tooth(k * .02, j.y + .012, j.z, .042, .0075); for (let i = 0; i < 4; i++) { const q = jaw(.7 - i * .16); tooth(k * (.027 + i * .005), q.y + .014, q.z, .017, .006); } }
    F.ball([k * .068, 1.068, .868], [.028, .02, .024], DARK, H, { seg: 20, rot: [0, k * .7, k * .32] }); F.ball([k * .077, 1.069, .876], [.016, .0125, .014], EYE, H, { seg: 20, rot: [0, k * .7, k * .32] }); F.tube([V(k * .1, 1.105, .812), V(k * .077, 1.1, .87), V(k * .036, 1.076, .918)], u => .017 - .006 * Math.abs(u * 2 - 1), FUR, H, 9, 9);
    // 귀: 세모꼴, 앞쪽이 오목
    for (const f of [0, 1]) F.grid((u, v) => { const a = (u * 2 - 1), w = .06 * (1 - v) ** .7 * (1 + .3 * v); return V(k * (.08 + .03 * v) + a * w * .85, 1.12 + .145 * v - .012 * a * a, .735 - .022 * v - (f ? .02 : .006) * (1 - a * a) * (1 - v * .7) - .028 * a * a * (1 - v)); }, 9, 9, false, f ? FUR : EAR, H, { out: V(0, 0, f ? -1 : 1) }); F.ball([k * .08, 1.128, .722], [.052, .026, .034], FUR, H, { seg: 16 });
    for (let i = 0; i < 9; i++) { const a = 1.15 + i * .17, z = .7 + .045 * rnd(i, 4.4), [, y, rx, ry] = atZ(z); tuft(V(k * Math.sin(a) * rx * .96, y + Math.cos(a) * ry * .96, z), V(k * .3, -.4, -.85).normalize(), V(k * Math.sin(a), Math.cos(a), .15).normalize(), (.09 + .03 * rnd(i, 6.6)) * (mane > 1 ? 1.2 : 1), .016, H); }
    // 앞다리
    const ua = WJ['uarm' + s], fa = WJ['farm' + s], ha = WJ['hand' + s], th = WJ['thigh' + s], sh = WJ['shin' + s], ft = WJ['foot' + s], hw: W = [['hand' + s, 1]], fw: W = [['foot' + s, 1]];
    F.ball([k * .115, .7, .33], [.07, .18, .115], FUR, [['uarm' + s, .7], ['chest', .3]], { seg: 24, rot: [.3, 0, k * .06] });
    F.tube([ua.clone().add(V(0, -.06, -.01)), fa.clone().add(V(0, .06, .01)), fa, fa.clone().lerp(ha, .5).add(V(0, 0, .012)), ha, V(ha.x, .07, ha.z + .015)], u => .068 - .039 * sm(.05, .55, u) + .006 * bell(u, .82, .06), FUR, p => { const h = sm(.2, .1, p.y), a = sm(.6, .46, p.y) * (1 - h), c = .3 * sm(.66, .78, p.y); return [['hand' + s, h], ['farm' + s, a], ['chest', c], ['uarm' + s, Math.max(0, 1 - a - c - h)]]; }, 30, 15);
    // 뒷다리: 굵은 넓적다리, 뒤로 꺾인 발목
    F.ball([k * .105, .72, -.43], [.09, .2, .155], FUR, [['thigh' + s, .75], ['hips', .25]], { seg: 26, rot: [-.35, 0, k * .1] });
    F.tube([th.clone().add(V(k * .02, -.08, .03)), sh.clone().add(V(0, .04, 0)), sh.clone().lerp(ft, .5).add(V(0, -.012, .012)), ft, V(ft.x, .17, ft.z + .022), V(ft.x, .07, ft.z + .05)], u => .092 - .06 * sm(.05, .58, u) + .004 * bell(u, .68, .06), FUR, p => { const f = sm(-.5, -.55, p.z) * sm(.34, .27, p.y) + (p.y < .2 ? 1 : 0), g = Math.min(1, f), a = sm(.46, .6, p.y) * (1 - g); return [['foot' + s, g], ['thigh' + s, a], ['shin' + s, Math.max(0, 1 - g - a)]]; }, 32, 15);
    for (let i = 0; i < 7; i++) tuft(V(k * (.1 + .05 * rnd(i, 2.2)), .8 - i * .035, -.56 + .02 * i), V(0, -.85, -.5).normalize(), V(k * .5, .2, -1).normalize(), .09 + .03 * rnd(i, 7.7), .016, [['thigh' + s, .8], ['hips', .2]]);
    // 발: 발가락 넷과 발톱
    for (const [q, w] of [[V(ha.x, 0, ha.z + .035), hw], [V(ft.x, 0, ft.z + .075), fw]] as const) { F.ball([q.x, .046, q.z], [.045, .04, .055], FUR, w, { seg: 16 }); F.ball([q.x, .014, q.z + .01], [.036, .014, .045], PAD, w, { seg: 10 }); for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .0235, z = q.z + .052 - Math.abs(i - 1.5) * .009; F.ball([q.x + x, .028, z], [.0155, .025, .031], FUR, w, { seg: 12 }); F.tube([V(q.x + x, .03, z + .022), V(q.x + x * 1.05, .028, z + .042), V(q.x + x * 1.08, .008, z + .054)], u => .0068 * (1 - .9 * u), CLAW, w, 5, 6); } }
    if (orn === 3) { // 재빛 사냥개: 뒤로 휜 뿔, 드러난 갈비뼈
      F.tube([V(k * .055, 1.13, .8), V(k * .1, 1.24, .74), V(k * .13, 1.29, .6), V(k * .12, 1.26, .47)], u => .026 * (1 - .93 * u) * (1 + .1 * Math.sin(u * 60)), BONE, H, 34, 10); for (let i = 0; i < 5; i++) { const z = .19 - i * .07, [, y, rx, ry] = atZ(z), p = (a: number) => V(k * Math.sin(a) * (rx + .004), y + Math.cos(a) * (ry + .004), z - .05 * (a - 1)); F.tube([p(.75), p(1.15), p(1.6), p(2.05), p(2.35)], u => .0125 * (1 - .55 * Math.abs(u * 2 - 1) ** 3), BONE, ww, 16, 8); } }
    if (orn === 2) F.ball([k * .086, 1.028, .9], [.0135, .0085, .011], EYE, H, { seg: 10, rot: [0, k * .7, k * .32] });
  }
  if (orn === 3) { F.grid((u, v) => { const z = .77 + .22 * v, [, y, rx, ry] = atZ(z), a = (u * 2 - 1) * (.75 - .1 * v); return V(Math.sin(a) * (rx + .011), y + Math.cos(a) * (ry + .013) + .004, z); }, 16, 18, false, BONE, H, { out: V(0, 1, .2) }); F.tube([V(0, 1.185, .76), V(0, 1.145, .86), V(0, 1.085, .94), V(0, 1.058, 1.0)], u => .012 * (1 - .4 * u), BONE, H, 14, 8); }
  // 등 장식: 잿눈 늑대 얼음, 공허 사냥개 수정, 재빛 사냥개 등뼈 가시
  if (orn) for (let i = 0; i < (orn === 1 ? 13 : 11); i++) { const z = .5 - i * (orn === 1 ? .055 : .098), [, y, , ry] = atZ(z), side = orn === 3 ? 0 : (i % 3 - 1) * .45, L = (orn === 3 ? .075 : orn === 2 ? .2 : .14) * (.65 + .6 * bell(i, 3, 3.5)) * (.75 + .5 * rnd(i, 8.8)), p = V(Math.sin(side) * .1, y + ry * Math.cos(side) - .02, z), d = V(Math.sin(side) * .8, 1, -.55).normalize(); F.tube([p, p.clone().addScaledVector(d, L * .5).add(V(0, 0, -.004)), p.clone().addScaledVector(d, L).add(V(0, 0, -.03))], u => (orn === 3 ? .017 : .026) * (u < .35 ? .8 + u * .6 : 1.01 * (1 - u) / .65) + .0004, orn === 3 ? BONE : FIN, ww, 9, 6); }
  const g = F.done(), P = g.attributes.position, M = g.attributes.aM, Q = g.attributes.aQ;
  // 무늬: 배·가슴 밑, 다리 아래, 주둥이 옆과 턱이 옅음. 다리 앞은 살짝 짙음
  for (let i = 0; i < P.count; i++) if (Math.round(M.getZ(i)) === 7) { hd.fromBufferAttribute(P, i); const { x, y, z } = hd, [, cy, , ry] = atZ(z), body = sm(.1, -.75, (y - cy) / Math.max(.05, ry)) * sm(-.6, -.45, z), leg = .6 * sm(.62, .3, y) * (z > -.75 ? 1 : 0), muz = sm(.8, .92, z) * sm(1.045, 1.0, y) * .9, chk = .55 * bell(z, .74, .07) * sm(1.06, 1.0, y) * sm(.06, .1, Math.abs(x)), tail = z < -.72 ? .3 * sm(.0, .1, tc.getPointAt(Math.min(1, Math.max(0, (-z - .6) / .52))).y - y) : 0; Q.setY(i, z < -.62 && y > .3 ? .4 : sm(.72, .55, y)); Q.setX(i, Math.min(1, Math.max(z < -.72 ? tail : body, leg, muz, chk))); }
  return g;
}
const G: THREE.BufferGeometry[] = [];
/** 0 회색 늑대, 1 잿눈 늑대, 2 공허 사냥개, 3 재빛 사냥개 */
export const wolfGeoOf = (n: number) => G[n] ??= build(n), wolfBase = () => rigOf(wolfGeoOf(0), 'wolf', WBONES);
export const wolfClips = () => quadClips(WBONES, { n: 'w', wa: .4, wT: .7, ws: 1.6, ra: .72, rT: .46, rs: 4.2, h: 1.5, drop: .66, low: .1 });
const K = (skin: number, belly: number, fin: number, glow: number, geo: number): HideSkin => ({ skin, belly, fin, rag: 0x40362c, glow, scale: 0, geo });
const SKIN: Record<string, HideSkin> = { wolf: K(0x747478, 0xb8aea0, 0x808080, 0xffb030, 0), frwolf: K(0xa4b4c4, 0xf0f4f8, 0x90ccf0, 0x70d0ff, 1), vhound: K(0x4c3c70, 0x8470b0, 0x9060ff, 0xc080ff, 2), ashhd: K(0x5c5854, 0x98948c, 0x808080, 0xff6020, 3),
  pet: K(0xb86830, 0xf0d0a0, 0xff8030, 0xffa040, 0), pet2: K(0x8c4424, 0xe0a870, 0xff6820, 0xffa030, 1) };
export const wolfOf = (key: string): HideSkin => SKIN[key] ?? SKIN.wolf;
