// 들쥐(3D v97): 굽은 등, 처진 배, 긴 주둥이와 누런 앞니, 털 없는 손발과 고리 꼬리. 몸은 sculpt3d 로 깎고 털은 fur3d 로 심음.
import * as THREE from 'three';
import { Forge, sm, bell, type Mt, type W } from './knight3d.ts';
import { ROOT, comb } from './fur3d.ts';
import { Sculpt } from './sculpt3d.ts';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), PI = Math.PI;
const FUR: Mt = [0xffffff, 0, .85, 7], NUDE: Mt = [0x96665c, 0, .52, 3], TOOTH: Mt = [0xc8a860, 0, .32, 3], CLAW: Mt = [0x4a4038, .05, .4, 3], DARK: Mt = [0x050304, 0, .16, 5], EYE: Mt = [0xffffff, 0, .4, 8], NOSE: Mt = [0x5c3632, 0, .3, 3], WHISK: Mt = [0xb8b0a0, 0, .6, 3], TONG: Mt = [0x8c3c3c, 0, .3, 3];
export function carveRat(lite: boolean, J: Record<string, THREE.Vector3>, rw: (p: THREE.Vector3) => [string, number][]) {
  const F = new Forge(lite ? .5 : .9), S = new Sculpt(), H: W = [['head', 1]], HP: W = [['hips', 1]];
  // ── 몸통: 엉덩이가 크고 등이 굽음
  S.add([0, .545, -.34], [.195, .215, .25], .08, rw); S.add([0, .555, -.05], [.165, .19, .25], .08, rw); S.add([0, .505, -.16], [.17, .16, .28], .07, rw); S.add([0, .53, .17], [.14, .165, .19], .08, rw); S.rod([V(0, .56, .2), V(0, .6, .36), V(0, .605, .48)], u => .128 - .018 * u, .06, rw, 6);
  S.rod([V(0, .66, .3), V(0, .725, .08), V(0, .75, -.16), V(0, .72, -.38), V(0, .6, -.56)], () => .025, .06, rw, 9);
  for (const k of [1, -1]) {
    const s = k > 0 ? 'L' : 'R', fa = J['farm' + s], ha = J['hand' + s], sh = J['shin' + s], ft = J['foot' + s], fw: W = [['foot' + s, 1]], hw: W = [['hand' + s, 1]];
    const aw: W = p => { const h = sm(.11, .05, p.y), a = sm(.32, .2, p.y) * (1 - h), c = .3 * sm(.4, .5, p.y); return [['hand' + s, h], ['farm' + s, a], ['chest', c], ['uarm' + s, Math.max(0, 1 - a - c - h)]]; }, lw: W = p => { const f = sm(.15, .1, p.y) * sm(-.36, -.42, p.z), a = sm(-.3, -.2, p.z) * sm(.24, .34, p.y) * (1 - f); return [['foot' + s, f], ['thigh' + s, a], ['shin' + s, Math.max(0, 1 - a - f)]]; };
    S.mus(V(k * .075, .62, .13), V(k * .14, .38, .2), .062, .05, [['uarm' + s, .6], ['chest', .4]], .7); S.rod([V(k * .125, .45, .21), V(k * .155, .35, .165), fa.clone()], u => .05 - .02 * u, .035, aw, 5); S.rod([fa, V(fa.x + k * .004, .15, .185), V(ha.x, .072, ha.z - .012)], u => .0305 - .013 * u, .018, aw, 6); S.add([fa.x, fa.y, fa.z - .018], [.02, .024, .02], .015, aw);
    S.mus(V(k * .1, .58, -.42), V(k * .2, .3, -.25), .115, .06, [['thigh' + s, .75], ['hips', .25]], .72); S.mus(V(k * .1, .5, -.54), V(k * .21, .24, -.32), .055, .045, [['thigh' + s, .7], ['hips', .3]]); S.rod([sh.clone(), sh.clone().lerp(ft, .5).add(V(0, -.012, 0)), ft], u => .046 - .024 * u, .025, lw, 7); S.add([ft.x, ft.y, ft.z - .004], [.024, .028, .026], .014, fw);
    // 손과 발: 마디진 가락과 발톱
    S.rod([V(ha.x, .07, ha.z - .012), V(ha.x, .036, ha.z + .02), V(ha.x, .028, ha.z + .045)], u => .0185 + .003 * u, .012, hw, 5); S.rod([ft.clone(), V(ft.x, .045, -.39), V(ft.x, .03, -.27)], u => .0225 + .002 * u, .014, fw, 7);
    for (const [bx, by, bz, w, n, L] of [[ha.x, .028, ha.z + .05, hw, 4, .042], [ft.x, .03, -.262, fw, 5, .058]] as [number, number, number, W, number, number][]) for (let i = 0; i < n; i++) { const o = i - (n - 1) / 2, x = bx + o * .0135, l = L * (1 - .09 * o * o), a = V(x, by, bz), m = V(x + o * .006, by + .011, bz + l * .5), e = V(x + o * .01, .012, bz + l); S.rod([a, m, e], u => .0082 - .0014 * u + .0014 * Math.max(bell(u, .45, .1), bell(u, .88, .1)), .005, w, 7); F.tube([e.clone().add(V(0, .001, -.002)), e.clone().add(V(o * .002, .004, .016)), e.clone().add(V(o * .003, -.009, .031))], u => .0056 * (1 - .93 * u), CLAW, w, 9, 8); }
  }
  // ── 머리: 낮은 두개골, 긴 주둥이, 불룩한 수염 둔덕
  S.add([0, .628, .52], [.098, .088, .125], .05, H); S.rod([V(0, .61, .6), V(0, .58, .72), V(0, .558, .82), V(0, .552, .885)], u => .077 - .049 * u, .035, H, 8); S.add([0, .552, .875], [.025, .02, .03], .015, H);
  for (const k of [1, -1]) {
    S.add([k * .055, .575, .575], [.048, .056, .075], .035, H); S.add([k * .022, .538, .835], [.024, .024, .042], .015, H); S.rod([V(k * .04, .64, .69), V(k * .078, .673, .635), V(k * .085, .672, .57)], () => .0125, .02, H, 7); S.cut([k * .082, .637, .645], [.02, .021, .025], .01, [0, k * .5, 0]); S.rod([V(k * .05, .612, .7), V(k * .085, .613, .65), V(k * .095, .63, .595)], () => .008, .012, H, 6);
    S.rod([V(k * .02, .5, .8), V(k * .034, .502, .74), V(k * .05, .52, .65)], u => .014 + .012 * u, .016, H, 6); for (let i = 0; i < 3; i++) S.groove([V(k * .032, .55 - i * .009, .855 - i * .004), V(k * .047, .548 - i * .011, .8)], () => .0022, .006, 4);
  }
  S.add([0, .5, .79], [.022, .014, .045], .012, H); S.cut([0, .519, .835], [.02, .009, .07], .006); S.groove([V(0, .55, .915), V(0, .528, .885)], () => .003, .006, 3);
  // ── 살갗과 털 뿌리
  const nude = (p: THREE.Vector3) => Math.max(sm(.095, .07, p.y) * (Math.abs(p.x) > .1 ? 1 : 0), sm(.872, .895, p.z)), belly = (p: THREE.Vector3) => Math.max(sm(.5, .38, p.y) * (Math.abs(p.x) < .16 ? 1 : .6), .75 * sm(.55, .515, p.y) * sm(.5, .6, p.z), .35 * sm(.7, .84, p.z)), inMouth = (p: THREE.Vector3) => sm(.02, .015, Math.abs(p.x)) * sm(.0095, .006, Math.abs(p.y - .519)) * sm(.76, .775, p.z) * sm(.905, .895, p.z);
  const eyeD = (p: THREE.Vector3) => Math.hypot(Math.abs(p.x) - .084, p.y - .637, p.z - .648), all = new THREE.Box3(V(-.32, -.01, -.66), V(.32, .86, .95)), hb = new THREE.Box3(V(-.15, .46, .48), V(.15, .75, .94));
  const pt = (p: THREE.Vector3) => ({ q: [belly(p), 2 * inMouth(p)] as [number, number], shade: .7 }), bare = new THREE.Color(1.12, .66, .62), feet = ['L', 'R'].flatMap(s => { const h = J['hand' + s], f = J['foot' + s]; return [new THREE.Box3(V(h.x - .05, -.005, h.z - .03), V(h.x + .05, .085, h.z + .125)), new THREE.Box3(V(f.x - .05, -.005, -.42), V(f.x + .05, .085, -.18))]; });
  F.L.push(S.mesh(lite ? .026 : .0155, all, FUR, pt, [hb, ...feet])); F.L.push(S.mesh(lite ? .0125 : .0062, hb, FUR, pt)); for (const b of feet) F.L.push(S.mesh(lite ? .0085 : .0044, b, NUDE, () => ({ shade: 1 })));
  for (const g of F.L.slice(-6, -4)) { const P = g.attributes.position, C = g.attributes.aC ?? g.attributes.color, p = V(0, 0, 0); if (C) for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); const n = nude(p); if (n) C.setXYZ(i, C.getX(i) * (1 + (bare.r - 1) * n), C.getY(i) * (1 + (bare.g - 1) * n), C.getZ(i) * (1 + (bare.b - 1) * n)); } }
  const fp = (p: THREE.Vector3) => ({ q: [belly(p), 0] as [number, number], shade: 1 }); F.L.push(S.mesh(lite ? .036 : .023, all, ROOT, fp, [hb])); F.L.push(S.mesh(lite ? .024 : .013, hb, ROOT, fp));
  // ── 귀: 얇고 오목한 살갗, 가장자리가 말림
  for (const k of [1, -1]) { const ear = (u: number, v: number, o: number) => { const a = u * PI * 2, r = .06 * v * (1 + .05 * Math.sin(a * 3)), d = .024 * (1 - v * v) + .009 * sm(.8, 1, v); return V(k * (.088 + Math.sin(a) * r * .86 + .03 * v), .715 + Math.cos(a) * r * 1.12, .485 + d + o - .022 * Math.cos(a) * v); };
    F.grid((u, v) => ear(u, v, .002), 34, 14, true, NUDE, H, { out: V(0, 0, 1), shade: (u, v) => .3 + .55 * v * v - .1 * bell(Math.sin(u * PI * 6), 1, .4) * (1 - v) }); F.grid((u, v) => ear(u, v, -.004), 34, 14, true, FUR, H, { out: V(0, 0, -1) }); F.tube(Array.from({ length: 24 }, (_, i) => ear(i / 24, 1, -.001)), () => .0036, NUDE, H, 48, 7, true);
    F.ball([k * .0795, .637, .6455], [.0205, .0205, .0215], DARK, H, { seg: 26 }); F.ball([k * .0945, .645, .66], [.0045, .0045, .0045], EYE, H, { seg: 10 });
    F.ball([k * .0075, .556, .9035], [.0092, .0085, .009], NOSE, H, { seg: 18 }); F.ball([k * .0115, .5535, .9105], [.0032, .0038, .003], DARK, H, { seg: 10 });
    for (let i = 0; i < 13; i++) { const r = i % 4, c = Math.floor(i / 4), y = .552 - r * .008, z = .862 - c * .017, L = .1 + .055 * ((i * .37) % 1); F.tube([V(k * (.028 + c * .005), y, z), V(k * (.05 + L * .55), y + .012 - r * .009, z + .006), V(k * (.05 + L), y - .004 - r * .022, z - .03)], u => .0013 * (1 - .75 * u), WHISK, H, 10, 4); }
    F.tube([V(k * .0058, .54, .868), V(k * .006, .515, .884), V(k * .0055, .493, .878)], u => .0066 - .0018 * u, TOOTH, H, 9, 10, false, .62); F.tube([V(k * .005, .505, .826), V(k * .005, .522, .845), V(k * .005, .532, .85)], u => .0048 - .001 * u, TOOTH, H, 7, 8, false, .7); }
  F.tube([V(0, .512, .77), V(0, .513, .81), V(0, .508, .832)], u => .013 - .003 * u, TONG, H, 9, 10, false, .4);
  // ── 고리 무늬 꼬리: 마디마다 도드라지고 끝으로 가늘어짐
  const tc = new THREE.CatmullRomCurve3([V(0, .51, -.52), V(0, .46, -.7), V(.02, .33, -.88), V(.08, .16, -1.06), V(.16, .065, -1.26), V(.12, .062, -1.5), V(-.04, .12, -1.7)]);
  F.grid((u, v) => { const c = tc.getPointAt(v), a = u * PI * 2, r = (.036 * (1 - v) ** .75 + .0035) * (1 + .055 * Math.abs(Math.sin(v * 210)) ** .5), t = tc.getTangentAt(v), x = V(1, 0, 0).addScaledVector(t, -t.x).normalize(), y = t.clone().cross(x); return c.addScaledVector(x, Math.cos(a) * r).addScaledVector(y, Math.sin(a) * r); }, 18, lite ? 90 : 230, true, NUDE, HP, { sway: (_u, v) => 1.58 * v * v, shade: (_u, v) => .62 + .38 * Math.abs(Math.sin(v * 210)) ** .5 });
  const len = (p: THREE.Vector3, n: THREE.Vector3) => { const { y, z } = p, ax = Math.abs(p.x); if (nude(p) > .35 || inMouth(p) > .1 || eyeD(p) < .024) return 0; if (z > .5) return (.0055 + .017 * sm(.78, .5, z)) * (1 - .6 * nude(p)) * (1 - .5 * sm(.07, .03, eyeD(p))) * (y < .545 && z > .75 ? .7 : 1); if (y < .24) return .008 + .008 * sm(.1, .24, y); return .027 + .014 * sm(.2, .9, n.y) + .011 * bell(Math.sin(p.x * 40 + p.z * 33) * Math.sin(p.z * 27 - y * 21), 1, .5) + (z < -.5 && ax < .1 ? -.008 : 0); };
  const dir = (p: THREE.Vector3) => (p.y < .26 && Math.abs(p.x) > .1 ? V(0, -1, -.15) : p.z > .5 ? V(p.x * 2, .1, -1) : V(p.x * .6, -.45, -1));
  return comb(F.done(), len, dir, p => (p.z > .5 ? .85 : .72));
}
