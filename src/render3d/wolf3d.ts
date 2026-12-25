// 늑대 무리(3D v76, 코드로 만든 몬스터 11호): 회색 늑대, 잿눈 늑대(얼음 갈기), 공허 사냥개(등에 솟은 공허 수정), 재빛 사냥개(뼈 가면과 뿔).
// 네 발 동작은 beast3d 의 quadClips, 털 재질은 bog3d 의 hideSkin(종류 7). 배·다리·주둥이가 옅은 무늬는 다 만든 뒤 자리로 정함.
import * as THREE from 'three';
import { Forge, rigOf, sm, bell, type KBONES, type Mt, type W } from './knight3d.ts';
import { flesh } from './flesh3d.ts';
import { ROOT, comb } from './fur3d.ts';
import { Sculpt } from './sculpt3d.ts';
import { quadClips } from './beast3d.ts';
import type { HideSkin } from './bog3d.ts';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), PI = Math.PI;
const FUR: Mt = [0xffffff, 0, .88, 7], NOSE: Mt = [0x141214, 0, .35, 3], PAD: Mt = [0x2c2624, 0, .7, 3], CLAW: Mt = [0x3a342e, .05, .4, 3], TONG: Mt = [0x8c3c3c, 0, .3, 3], TOOTH: Mt = [0xf0e6cc, 0, .3, 3], DARK: Mt = [0x060405, 0, .4, 5], EYE: Mt = [0xffffff, 0, .4, 8], BONE: Mt = [0xcfc4ac, 0, .55, 3], FIN: Mt = [0xffffff, .1, .25, 9];
export const WBONES: typeof KBONES = [
  ['hips', 'rig', 0, .86, -.4], ['spine', 'hips', 0, .88, -.1], ['chest', 'spine', 0, .84, .26], ['head', 'chest', 0, .95, .58],
  ...(['L', 'R'] as const).flatMap(s => { const k = s === 'L' ? 1 : -1; return [
    ['uarm' + s, 'chest', k * .12, .76, .34], ['farm' + s, 'uarm' + s, k * .145, .52, .27], ['hand' + s, 'farm' + s, k * .14, .145, .34],
    ['thigh' + s, 'hips', k * .11, .8, -.42], ['shin' + s, 'thigh' + s, k * .155, .53, -.29], ['foot' + s, 'shin' + s, k * .145, .28, -.56]] as typeof KBONES; }),
];
const WJ = Object.fromEntries(WBONES.map(b => [b[0], V(b[2], b[3], b[4])]));
/** 몸 단면: [z, 가운데 높이, 옆 반지름, 위아래 반지름]. 깊은 가슴, 홀쭉한 허리, 치켜든 목 */
const SEC: [number, number, number, number][] = [[-.67, .83, .01, .01], [-.64, .83, .075, .085], [-.54, .83, .14, .155], [-.38, .84, .155, .17], [-.18, .85, .14, .155], [.02, .82, .16, .195], [.2, .785, .178, .24], [.36, .8, .17, .235], [.49, .88, .145, .19], [.6, .97, .125, .155], [.7, 1.04, .124, .126], [.79, 1.055, .12, .108], [.86, 1.035, .1, .088], [.93, 1.01, .072, .066], [1.01, .998, .058, .052], [1.065, .997, .043, .039], [1.08, .997, .006, .006]];
/** z 자리의 단면 */
const atZ = (z: number) => { let i = 0; while (i < SEC.length - 2 && SEC[i + 1][0] < z) i++; const a = SEC[i], b = SEC[i + 1], t = Math.min(1, Math.max(0, (z - a[0]) / (b[0] - a[0]))); return a.map((x, j) => x + (b[j] - x) * t); };
const ww: W = p => { const h = sm(.44, .66, p.z), c = sm(-.04, .2, p.z) * (1 - h), k = 1 - sm(-.36, -.14, p.z); return [['head', h], ['chest', c], ['hips', k], ['spine', Math.max(0, 1 - h - c - k)]]; };
const rnd = (i: number, s: number) => { const y = Math.sin(i * s + s) * 43758.5; return y - Math.floor(y); };

/** 다리 뼈 무게 */
const lw = (s: string, hind: boolean): W => hind ? p => { const g = Math.min(1, sm(-.47, -.53, p.z) * sm(.35, .27, p.y) + sm(.24, .18, p.y)), a = sm(.46, .6, p.y) * (1 - g); return [['foot' + s, g], ['thigh' + s, a], ['shin' + s, Math.max(0, 1 - g - a)]]; }
  : p => { const h = sm(.2, .1, p.y), a = sm(.6, .46, p.y) * (1 - h), c = .3 * sm(.66, .8, p.y); return [['hand' + s, h], ['farm' + s, a], ['chest', c], ['uarm' + s, Math.max(0, 1 - a - c - h)]]; };

/** 0 회색 늑대, 1 잿눈 늑대, 2 공허 사냥개, 3 재빛 사냥개: 뼈·근육을 깎고 털 뿌리를 심음 */
export function carveWolf(orn: number, lite: boolean) {
  const F = new Forge(lite ? .5 : .9), S = new Sculpt(), H: W = [['head', 1]], HP: W = [['hips', 1]], mane = orn === 1 ? 1.3 : orn === 3 ? .5 : 1, thin = orn === 3 ? .55 : 1;
  // ── 몸통: 깊은 가슴, 홀쭉한 배, 등줄기와 어깨뼈
  S.add([0, .815, .16], [.128, .19, .27], .06, ww); S.add([0, .73, .33], [.085, .15, .13], .06, ww); S.add([0, .87, -.13], [.112, .118, .26], .07, ww); S.add([0, .865, -.42], [.118, .125, .19], .06, ww);
  S.rod([V(0, .84, .32), V(0, .93, .5), V(0, 1.02, .66), V(0, 1.06, .75)], u => .135 - .045 * u, .06, ww, 8); S.add([0, .85, .45], [.1, .13, .11], .08, ww); S.rod([V(0, .87, .45), V(0, .955, .24), V(0, .965, 0), V(0, .97, -.25), V(0, .955, -.46), V(0, .9, -.6)], () => .032, .06, ww, 11);
  for (const k of [1, -1]) {
    const s = k > 0 ? 'L' : 'R', aw = lw(s, false), hw = lw(s, true), fa = WJ['farm' + s], ha = WJ['hand' + s], sh = WJ['shin' + s], ft = WJ['foot' + s], x = k;
    for (let i = 0; i < 7; i++) { const z = .24 - i * .062, r = (a: number) => { const d = V(x * Math.sin(a), Math.cos(a), 0), q = z - .035 * (a - .8); return S.hit(V(d.x * .4, .85 + d.y * .4, q), d.negate(), -.002); }; S.rod([r(.7), r(1.15), r(1.6), r(2.1), r(2.4)], u => .009 * Math.sin(PI * (.15 + .7 * u)) * (orn === 3 ? 1.5 : 1), .012, ww, 8); }   // 갈비
    S.mus(V(x * .075, .9, .21), V(x * .125, .74, .37), .046, .06, [['uarm' + s, .55], ['chest', .45]], .6); S.mus(V(x * .085, .88, .12), V(x * .14, .62, .29), .05, .055, [['uarm' + s, .6], ['chest', .4]], .7); S.mus(V(x * .05, .78, .43), V(x * .125, .66, .35), .05, .04, [['uarm' + s, .5], ['chest', .5]]);   // 어깨뼈, 세갈래근, 앞가슴
    S.rod([V(x * .118, .76, .36), V(x * .135, .64, .3), fa.clone()], u => .056 - .02 * u, .035, aw, 6); S.add([fa.x, fa.y + .012, fa.z - .026], [.022, .03, .024], .02, aw);
    S.rod([fa, V(x * .146, .4, .285), V(x * .142, .27, .318), ha], u => .038 - .0165 * sm(0, .75, u), .02, aw, 8); S.rod([V(x * .144, .47, .25), V(x * .143, .3, .3), V(x * .14, .17, .318)], u => .013 - .004 * u, .014, aw, 6); S.add([ha.x, ha.y + .005, ha.z], [.0265, .032, .026], .015, aw); S.rod([ha, V(ha.x, .06, ha.z + .024)], () => .0225, .015, aw, 3);
    S.mus(V(x * .07, .92, -.4), V(x * .15, .53, -.31), .098, .05, [['thigh' + s, .75], ['hips', .25]], .72); S.mus(V(x * .06, .88, -.56), V(x * .145, .49, -.41), .056, .035, [['thigh' + s, .8], ['hips', .2]], .8); S.mus(V(x * .11, .84, -.28), V(x * .15, .57, -.28), .045, .04, [['thigh' + s, .7], ['hips', .3]]);
    S.rod([sh.clone().add(V(0, .03, 0)), V(x * .153, .42, -.375), V(x * .149, .34, -.48), ft], u => .046 - .024 * sm(0, .85, u), .025, hw, 7); S.mus(V(x * .152, .52, -.35), V(x * .148, .33, -.5), .034, .02, hw); S.rod([V(x * .15, .43, -.46), V(x * .146, .305, -.588)], () => .0095, .016, hw, 4); S.add([ft.x, ft.y + .012, ft.z - .012], [.022, .034, .026], .014, hw); S.rod([ft, V(ft.x, .17, ft.z + .02), V(ft.x, .06, ft.z + .052)], u => .0215 + .002 * u, .015, hw, 5);
    for (const [qx, qz, w] of [[ha.x, ha.z + .035, [['hand' + s, 1]]], [ft.x, ft.z + .075, [['foot' + s, 1]]]] as [number, number, W][]) {
      S.add([qx, .045, qz - .004], [.036, .03, .043], .018, w); for (let i = 0; i < 4; i++) { const o = i - 1.5, tx = qx + o * .0235, tz = qz + .05 - Math.abs(o) * .011; S.rod([V(qx + o * .017, .048, qz + .012), V(tx, .046, tz - .006), V(tx * 1, .024, tz + .012)], u => .0165 - .002 * u, .008, w, 5); F.ball([tx, .0095, tz + .006], [.0115, .0085, .015], PAD, w, { seg: 12 }); F.tube([V(tx, .03, tz + .02), V(tx + o * .002, .027, tz + .042), V(tx + o * .003, .007, tz + .055)], u => .0062 * (1 - .92 * u), CLAW, w, 8, 8); }
      F.ball([qx, .011, qz - .012], [.027, .011, .026], PAD, w, { seg: 14 });
    }
  }
  // ── 꼬리
  const tc = new THREE.CatmullRomCurve3([V(0, .895, -.56), V(0, .85, -.75), V(0, .69, -.9), V(0, .52, -1.0), V(0, .42, -1.1)]), tu = (p: THREE.Vector3) => { let b = 9, u = 0; for (let i = 0; i <= 14; i++) { const d = tc.getPointAt(i / 14).distanceTo(p); if (d < b) { b = d; u = i / 14; } } return [u, b]; };
  S.rod([0, .25, .5, .75, 1].map(u => tc.getPointAt(u)), u => .034 - .02 * u, .03, HP, 12);
  // ── 머리: 넓은 광대, 이마 고랑, 긴 주둥이, 말려 올라간 입술
  S.add([0, 1.072, .765], [.078, .066, .098], .035, H); S.rod([V(0, 1.075, .82), V(0, 1.045, .895), V(0, 1.03, .97), V(0, 1.018, 1.048)], u => .044 - .015 * u, .028, H, 8); S.add([0, 1.002, .955], [.045, .026, .1], .025, H); S.add([0, 1.0, 1.035], [.031, .024, .028], .015, H); S.groove([V(0, 1.142, .8), V(0, 1.108, .87), V(0, 1.078, .92)], () => .006, .025, 6);
  for (const k of [1, -1]) {
    S.add([k * .062, 1.02, .775], [.04, .05, .068], .03, H); S.rod([V(k * .046, 1.022, .915), V(k * .076, 1.035, .855), V(k * .09, 1.045, .78)], u => .017 + .004 * u, .02, H, 7); S.cut([k * .066, 1.069, .872], [.024, .0165, .026], .01, [0, k * .7, k * .32]);
    S.rod([V(k * .03, 1.07, .918), V(k * .062, 1.0865, .882), V(k * .094, 1.1, .826)], u => .0125 + .003 * Math.sin(u * PI), .011, H, 7); S.rod([V(k * .046, 1.052, .902), V(k * .074, 1.05, .87), V(k * .092, 1.066, .834)], () => .0065, .008, H, 6);   // 눈썹뼈, 아래 눈꺼풀
    S.rod([V(k * .02, .985, 1.05), V(k * .04, .978, .99), V(k * .05, .976, .92), V(k * .056, .985, .86)], u => .0115 + .001 * u, .01, H, 9); S.groove([V(k * .036, 1.03, .985), V(k * .046, 1.024, .945), V(k * .054, 1.03, .905)], () => .0045, .012, 6); S.groove([V(k * .034, 1.012, 1.0), V(k * .047, 1.006, .955), V(k * .057, 1.01, .91)], () => .004, .01, 6);   // 말린 윗입술과 주름
    S.rod([V(k * .012, .938, 1.0), V(k * .03, .937, .95), V(k * .046, .948, .88), V(k * .058, .975, .81)], u => .0155 + .008 * u, .014, H, 8);
    for (let i = 0; i < 9; i++) { const u = i / 8, r = .046 * (1 - u) ** .8 + .004; S.add([k * (.08 + .034 * u), 1.105 + .118 * u, .728 - .012 * u], [r, .02, .0135 - .006 * u], .012, H, [0, k * .35, k * -.25]); } S.cut([k * .094, 1.148, .7435], [.026, .056, .0145], .008, [-.08, k * .35, k * -.25]); S.add([k * .076, 1.1, .718], [.04, .026, .034], .028, H);   // 귀
  }
  S.add([0, .932, .935], [.026, .014, .085], .015, H); S.add([0, .933, 1.0], [.02, .0135, .02], .01, H); S.cut([0, .963, .955], [.034, .0125, .1], .008);
  const top = (a: number, z: number, e = 0) => { const [, y] = atZ(z), d = V(Math.sin(a), Math.cos(a), 0); return S.hit(V(d.x * .4, y + d.y * .4, z), d.clone().negate(), e); };
  // ── 살갗과 털 뿌리
  const patt = (p: THREE.Vector3) => { const { x, y, z } = p, [, cy, , ry] = atZ(z), body = sm(.1, -.7, (y - cy) / Math.max(.05, ry)) * sm(-.6, -.45, z), leg = .65 * sm(.62, .3, y) * (z > -.75 ? 1 : 0), muz = sm(.82, .93, z) * sm(1.045, 1.0, y) * .95, chk = .6 * bell(z, .74, .07) * sm(1.06, 1.0, y) * sm(.05, .09, Math.abs(x)), inr = .7 * sm(.725, .735, z) * sm(1.13, 1.16, y); return Math.min(1, Math.max(z < -.72 ? .25 : body, leg, muz, chk, inr)); };
  const inMouth = (p: THREE.Vector3) => sm(.0, .007, p.z - .845) * sm(1.045, 1.03, p.z) * sm(.018, .0125, Math.abs(p.y - .9625)) * sm(.043, .038, Math.abs(p.x)), sway = (p: THREE.Vector3) => { if (p.z > -.62) return 0; const [u, d] = tu(p); return d < .12 ? .75 * u * u : 0; };
  const pt = (p: THREE.Vector3) => { const m = inMouth(p); return { q: [patt(p), Math.max(p.z < -.62 && p.y > .3 ? .4 : sm(.72, .55, p.y), 2 * m)] as [number, number], shade: .62 + .2 * sm(.8, .95, p.z) + .33 * sm(.7, .55, p.y), sway: sway(p) }; };
  const all = new THREE.Box3(V(-.24, -.01, -1.16), V(.24, 1.36, 1.11)), lb = new THREE.Box3(V(-.24, -.01, -.74), V(.24, .5, .42)), hb = new THREE.Box3(V(-.15, .88, .63), V(.15, 1.33, 1.1)); F.L.push(S.mesh(lite ? .028 : .0165, all, FUR, pt, [hb])); F.L.push(S.mesh(lite ? .0135 : .0066, hb, FUR, pt));
  const fp = (p: THREE.Vector3) => ({ q: [patt(p), 0] as [number, number], shade: 1, sway: sway(p) }); F.L.push(S.mesh(lite ? .042 : .03, all, ROOT, fp, [hb, lb])); F.L.push(S.mesh(lite ? .028 : .0165, lb, ROOT, fp)); F.L.push(S.mesh(lite ? .022 : .0125, hb, ROOT, fp));
  // ── 얼굴: 눈, 코, 이빨, 혀
  F.ball([0, 1.018, 1.066], [.0235, .019, .0185], NOSE, H, { seg: 22, f: d => 1 - .18 * bell(d.y, -.75, .3) }); for (const k of [1, -1]) F.ball([k * .0115, 1.016, 1.0805], [.0062, .0055, .006], DARK, H, { seg: 10 });
  F.tube([V(0, .952, .85), V(0, .952, .92), V(0, .95, .985), V(0, .944, 1.012)], u => .0235 - .009 * u, TONG, H, 18, 14, false, .34);
  const tooth = (P: THREE.Vector3[], r: number) => F.tube(P, u => r * (1 - .93 * u ** 1.3), TOOTH, H, 8, 9);
  for (const k of [1, -1]) {
    F.ball([k * .0635, 1.069, .8715], [.0185, .0165, .0185], DARK, H, { seg: 22 }); F.ball([k * .0705, 1.0665, .8785], [.0116, .0108, .0116], EYE, H, { seg: 22 }); F.ball([k * .0768, 1.0665, .8848], [.0052, .0062, .0052], DARK, H, { seg: 14 });
    tooth([V(k * .027, .99, 1.016), V(k * .0285, .964, 1.022), V(k * .0275, .94, 1.013)], .0074); for (let i = 0; i < 6; i++) { const z = 1.0 - i * .024; tooth([V(k * (.034 + i * .003), .98, z), V(k * (.035 + i * .003), .968, z + .002), V(k * (.0345 + i * .003), .9565 - .004 * (i === 3 ? 1.6 : 0), z - .001)], .0062); } for (let i = 0; i < 3; i++) tooth([V(k * (.005 + i * .0085), .985, 1.05 - i * .005), V(k * (.005 + i * .0085), .968, 1.052 - i * .005)], .0044);
    tooth([V(k * .021, .942, 1.0), V(k * .025, .962, 1.008), V(k * .026, .983, 1.0)], .0066); for (let i = 0; i < 5; i++) { const z = .975 - i * .025; tooth([V(k * (.027 + i * .003), .943, z), V(k * (.028 + i * .003), .963, z - .001)], .0054); }
    if (orn === 2) { F.ball([k * .0635, 1.04, .899], [.0125, .0092, .012], DARK, H, { seg: 16 }); F.ball([k * .068, 1.04, .9035], [.0085, .0062, .0085], EYE, H, { seg: 14 }); }
    for (let i = 0; i < 6; i++) { const y = 1.004 + (i % 3) * .009, z = 1.02 - (i >> 1) * .02; F.tube([V(k * .034, y, z), V(k * (.08 + .01 * (i % 2)), y - .004, z - .015), V(k * (.118 + .012 * (i % 3)), y - .022, z - .05)], u => .0011 * (1 - .7 * u), NOSE, H, 8, 4); }   // 수염
    if (orn === 3) { F.tube([V(k * .05, 1.115, .79), V(k * .1, 1.24, .74), V(k * .13, 1.29, .6), V(k * .12, 1.26, .47)], u => .026 * (1 - .93 * u) * (1 + .09 * Math.sin(u * 70) * (1 - u)), BONE, H, 52, 14);
      for (let i = 0; i < 5; i++) { const z = .2 - i * .07, p = (a: number) => top(k * a, z - .04 * (a - 1), -.003); F.tube([p(.75), p(1.1), p(1.5), p(1.9), p(2.25)], u => .0135 * (1 - .55 * Math.abs(u * 2 - 1) ** 3), BONE, ww, 26, 10); } }
  }
  if (orn === 3) { F.grid((u, v) => { const z = .765 + .23 * v, a = (u * 2 - 1) * (.62 - .2 * v + .16 * bell(v, .1, .12)); return top(a, z).add(V(Math.sin(a), Math.cos(a), 0).multiplyScalar(.007 + .003 * Math.sin(u * PI))); }, 30, 30, false, BONE, H, { out: V(0, 1, .2), shade: (u, v) => .62 + .38 * Math.sin(u * PI) ** .5 * sm(0, .12, v) }); F.tube([.77, .84, .91, .985].map(z => top(0, z, 0).add(V(0, .011, 0))), u => .009 * (1 - .4 * u), BONE, H, 20, 10); }
  // 등 장식: 잿눈 늑대 얼음, 공허 사냥개 수정, 재빛 사냥개 등뼈 가시
  if (orn) for (let i = 0; i < (orn === 1 ? 26 : orn === 2 ? 24 : 11); i++) { const z = orn === 3 ? .5 - i * .098 : .52 - i * (orn === 1 ? .029 : .043), side = orn === 3 ? 0 : (i % 3 - 1) * (.42 + .2 * rnd(i, 3.7)), L = (orn === 3 ? .085 : orn === 2 ? .2 : .15) * (.6 + .6 * bell(z, .25, .3)) * (.6 + .65 * rnd(i, 8.8)), p = top(side, z, -.012), d = V(Math.sin(side) * .9, 1, -.55).normalize(), m = orn === 3 ? BONE : FIN;
    F.tube([p, p.clone().addScaledVector(d, L * .5).add(V(0, 0, -.004)), p.clone().addScaledVector(d, L).add(V(0, 0, orn === 3 ? -.03 : 0))], u => (orn === 3 ? .016 : .011 + .06 * L) * (orn === 3 ? 1 - .95 * u : u < .7 ? .85 + u * .2 : (1 - u) * 3.3) + .0004, m, ww, 12, orn === 3 ? 10 : 6, false, orn === 3 ? 1 : .85); if (orn !== 3) { const g = F.L[F.L.length - 1].toNonIndexed(); g.computeVertexNormals(); g.setIndex(Array.from({ length: g.attributes.position.count }, (_, q) => q)); F.L[F.L.length - 1] = g; const Q = g.attributes.aQ, X = g.attributes.position; for (let j = 0; j < Q.count; j++) Q.setXY(j, 0, THREE.MathUtils.clamp(V(X.getX(j), X.getY(j), X.getZ(j)).sub(p).dot(d) / L, 0, 1)); } }
  // ── 털 길이와 결
  const len = (p: THREE.Vector3, n: THREE.Vector3) => {
    const { y, z } = p, ax = Math.abs(p.x); if (y < .05 && n.y < -.3) return 0; if (z < -.6) { const [u, d] = tu(p); if (d < .1) return (.03 + .075 * Math.sin(Math.min(1, u * 1.1 + .1) * PI) ** .7) * thin * (orn === 1 ? 1.15 : 1); }
    if (z > .8 && y > .85) { if (inMouth(p) > .1 || Math.hypot(ax - .068, y - 1.07, z - .88) < .021 || z > 1.056) return 0; return .0032 + .0125 * sm(.95, .82, z) - .0008 * sm(.99, .975, y) * sm(.93, .945, y) * sm(.85, .87, z) + (orn === 3 && y > 1.03 ? -.004 : 0); }
    if (y > 1.125 && z > .66) return p.z > .728 ? .0045 : .006;   // 귀
    if (y < .62) return (.011 + .012 * sm(.35, .6, y) + (z < -.4 && y > .38 && n.z < -.2 ? .024 : 0)) * (.6 + .4 * thin);
    const nk = sm(.12, .42, z) * sm(.86, .7, z), ch = bell(z, .72, .06) * sm(.05, .09, ax) * sm(1.12, 1.03, y); return (.034 + (.05 * nk * mane) + .022 * sm(.2, .9, n.y) + .03 * ch * mane + .02 * sm(-.3, -.8, n.y) * sm(-.2, .1, z) + (z < -.5 ? .02 : 0)) * thin * (1 - .55 * sm(.66, .74, z) * sm(1.07, 1.12, y)) * (1 - .55 * sm(.9, .72, y) * sm(.0, -.12, z));
  };
  const dir = (p: THREE.Vector3) => { if (p.z < -.6) { const [u, d] = tu(p); if (d < .1) return tc.getTangentAt(Math.min(.99, u)); } if (p.y > 1.125 && p.z > .66 && p.z < .8) return V(Math.sign(p.x) * .2, 1, -.1); if (p.y < .62) return V(0, -1, -.2); if (p.z > .8) return V(p.x * 3, .12 * Math.sign(p.y - 1.0), -1); const f = sm(.2, .5, p.z) * sm(1.08, .68, p.y); return V(p.x * .8, -.35 - .9 * f, -1 + .55 * f); };
  return comb(F.done(), len, dir, p => (p.z > .4 && p.z < .8 && p.y > .62 ? .66 : .8));
}
/** 0 회색 늑대, 1 잿눈 늑대, 2 공허 사냥개, 3 재빛 사냥개 */
export const wolfGeoOf = (n: number, lite = false) => flesh((['wolf', 'frwolf', 'vhound', 'ashhd'] as const)[n], lite), wolfBase = () => rigOf(wolfGeoOf(0, true), 'wolf', WBONES);
export const wolfClips = () => quadClips(WBONES, { n: 'w', wa: .4, wT: .7, ws: 1.6, ra: .72, rT: .46, rs: 4.2, h: 1.5, drop: .66, low: .1 });
const K = (skin: number, belly: number, fin: number, glow: number, geo: number): HideSkin => ({ skin, belly, fin, rag: 0x40362c, glow, scale: 0, geo });
const SKIN: Record<string, HideSkin> = { wolf: K(0x747478, 0xb8aea0, 0x808080, 0xffb030, 0), frwolf: K(0xa4b4c4, 0xf0f4f8, 0x90ccf0, 0x70d0ff, 1), vhound: K(0x4c3c70, 0x8470b0, 0x9060ff, 0xc080ff, 2), ashhd: K(0x5c5854, 0x98948c, 0x808080, 0xff6020, 3), duskf: { ...K(0xcc6c2c, 0xf8e8d0, 0xffa04c, 0xffd070, 0), sock: 1 },
  pet: K(0xb86830, 0xf0d0a0, 0xff8030, 0xffa040, 0), pet2: K(0x8c4424, 0xe0a870, 0xff6820, 0xffa030, 1) };
export const wolfOf = (key: string): HideSkin => SKIN[key] ?? SKIN.wolf;
