// 임프(3D v70, 코드로 만든 몬스터 4호): 큰 머리에 휜 뿔과 뾰족한 귀, 이빨 드러낸 입, 긴 팔과 갈퀴손, 화살촉 꼬리. 날개는 등에 접음(사용자 12-23 "임프 날개 접은 모습으로 다시 만들어").
// 하늘을 나는 종(defs fly)만 같은 날개를 펴고 퍼덕임: 정점마다 편 자리까지의 차이(aW)를 들고 uSp 로 섞음. 뼈 이름은 코드 기사와 같고 비율만 작은 몸.
import * as THREE from 'three';
import { chain, NOISE, BUMP } from './see3d.ts';
import { Forge, rigOf, sm, bell, type KBONES, type Mt, type W } from './knight3d.ts';

/** 종류: 1 살갗(불씨 금), 2 날개막(aQ.x = 손가락뼈 사이 0~3), 3 뿔·발톱, 4 이빨, 5 어둠, 6 가죽, 8 빛 */
const SKIN_: Mt = [0xffffff, 0, .72, 1], WING: Mt = [0xffffff, 0, .8, 2], HORN: Mt = [0x2a221e, .1, .42, 3], TOOTH: Mt = [0xd8ccb0, 0, .4, 4], VOID: Mt = [0x0a0302, 0, 1, 5], HIDE: Mt = [0x3a281a, 0, .85, 6], LIGHT: Mt = [0xffffff, 0, .4, 8];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const IBONES: typeof KBONES = [
  ['hips', 'rig', 0, .8, -.02], ['spine', 'hips', 0, .92, -.02], ['chest', 'spine', 0, 1.1, .02], ['head', 'chest', 0, 1.34, .13],
  ...(['L', 'R'] as const).flatMap(s => { const k = s === 'L' ? 1 : -1; return [
    ['uarm' + s, 'chest', k * .2, 1.27, .04], ['farm' + s, 'uarm' + s, k * .28, .98, .02], ['hand' + s, 'farm' + s, k * .33, .67, .07],
    ['thigh' + s, 'hips', k * .1, .79, 0], ['shin' + s, 'thigh' + s, k * .17, .46, .1], ['foot' + s, 'shin' + s, k * .2, .13, .02]] as typeof KBONES; }),
];
const J = Object.fromEntries(IBONES.map(b => [b[0], V(b[2], b[3], b[4])]));

function wings(F: Forge, open: boolean) {
  const C: W = [['chest', 1]];
  for (const k of [1, -1]) {
    const p = (x: number, y: number, z: number) => V(x * k, y, z), sh = p(.09, 1.27, -.1);
    const wr = open ? p(.62, 1.72, -.24) : p(.2, 1.6, -.27);
    const tip = open ? [p(1.36, 1.5, -.42), p(1.22, .98, -.4), p(.78, .72, -.32)] : [p(.27, .5, -.4), p(.2, .58, -.5), p(.12, .7, -.47)];
    const bow = open ? [p(.22, .16, 0), p(.16, .05, 0), p(.08, 0, 0)] : [p(.07, 0, -.03), p(.03, 0, -.1), p(-.01, 0, -.1)];
    const fin = tip.map((t, i) => new THREE.QuadraticBezierCurve3(wr, wr.clone().lerp(t, .5).add(bow[i]), t)), side = new THREE.QuadraticBezierCurve3(sh, p(.1, 1.05, open ? -.16 : -.2), p(.07, .84, -.13)), all = [...fin, side];
    F.grid((u, v) => { const q = Math.min(2.9999, u * 3), i = Math.floor(q), t = q - i, w = v * (1 - .2 * Math.sin(t * Math.PI)); const a = all[i].getPoint(w).lerp(all[i + 1].getPoint(w), t); return a.add(V(0, 0, (open ? -.07 : -.035) * Math.sin(t * Math.PI) * Math.sin(Math.PI * Math.min(1, v * .8 + .1)))); }, 18, 9, false, WING, C, { q: (u, v) => [u * 3, v], out: V(0, 0, -1) });
    F.tube([sh, sh.clone().lerp(wr, .5).add(p(open ? -.03 : .03, .04, -.02)), wr], u => .03 - .01 * u, SKIN_, C, 6, 6); fin.forEach((c, i) => F.tube([0, .25, .5, .75, 1].map(t => c.getPoint(t)), u => (.016 - i * .002) * (1 - .75 * u), SKIN_, C, 8, 5));
    F.tube([wr, wr.clone().add(p(.015, .07, .01)), wr.clone().add(p(-.01, .13, .05))], u => .017 * (1 - .92 * u), HORN, C, 4, 5);
  }
}
function body(F: Forge) {
  const H: W = [['head', 1]], zc = (y: number) => -.03 + .07 * sm(.95, 1.3, y);
  // 몸통: 볼록한 배, 갈비 자국, 앞으로 굽은 등
  const tw: W = p => { const a = sm(1.0, 1.16, p.y), h = 1 - sm(.82, .96, p.y); return [['chest', a], ['hips', h], ['spine', Math.max(0, 1 - a - h)]]; };
  F.grid((u, v) => { const a = (u - .5) * Math.PI * 2, y = .7 + v * .68, c = Math.cos(a), r = (.045 + .11 * sm(0, .16, v) + .055 * bell(v, .74, .2) - .02 * bell(v, .45, .1) - .1 * sm(.88, 1, v)) * (1 - .035 * (.5 + .5 * Math.sin(v * 62)) * bell(v, .62, .14) * sm(.1, .5, Math.abs(Math.sin(a)))); return V(Math.sin(a) * r * 1.12, y, c * r * (c > 0 ? .95 + .35 * bell(v, .3, .15) : .8) + zc(y) - .025 * bell(a > 0 ? a : -a, Math.PI, .2) * bell(v, .6, .4)); }, 26, 18, true, SKIN_, tw, { shade: (_u, v) => .75 + .25 * sm(0, .3, v) });
  for (let i = 0; i < 6; i++) { const y = .86 + i * .08; F.ball([0, y, zc(y) - .135 - .02 * Math.sin(i / 5 * Math.PI)], [.012, .02, .034], HORN, tw, { seg: 6, rot: [.5, 0, 0] }); }
  F.tube([V(0, 1.24, .02), V(0, 1.34, .08), V(0, 1.43, .15)], () => .072, SKIN_, p => { const t = sm(1.28, 1.4, p.y); return [['head', t], ['chest', 1 - t]]; }, 4, 10);
  // 머리: 넓은 이마, 튀어나온 눈썹뼈, 좁은 턱, 뾰족한 코
  const hx = 0, hy = 1.5, hz = .19; F.ball([hx, hy, hz], [.2, .17, .18], SKIN_, H, { seg: 30, f: d => 1 + .12 * sm(.1, .7, d.y) * (1 - Math.abs(d.x)) + .17 * bell(d.y, .22, .1) * sm(.45, .85, d.z) - .16 * bell(Math.abs(d.x), .42, .2) * bell(d.y, .0, .14) * sm(.5, .85, d.z) + .3 * bell(d.x, 0, .13) * bell(d.y, -.12, .15) * sm(.7, 1, d.z) - .34 * sm(.15, .8, Math.abs(d.x)) * sm(.05, -.6, d.y) + .1 * sm(-.5, -.85, d.y) * sm(-.2, .5, d.z) });
  for (const k of [1, -1]) {
    F.ball([k * .072, 1.502, hz + .137], [.036, .017, .02], LIGHT, H, { seg: 10, rot: [0, k * .4, k * .38] });
    F.tube([V(k * .012, 1.505, hz + .185), V(k * .07, 1.532, hz + .178), V(k * .135, 1.572, hz + .125), V(k * .17, 1.6, hz + .06)], u => .026 * Math.sin(Math.PI * Math.min(.99, .01 + u)) ** .6, SKIN_, H, 8, 6); F.tube([V(k * .125, 1.46, hz + .12), V(k * .155, 1.45, hz + .06), V(k * .16, 1.47, hz)], u => .024 * Math.sin(Math.PI * Math.min(.99, .01 + u)) ** .7, SKIN_, H, 6, 6);   // 눈썹뼈, 광대
    F.ball([k * .016, 1.443, hz + .216], [.007, .008, .006], VOID, H, { seg: 6 });
    // 귀, 뿔
    F.grid((u, v) => { const w = .055 * Math.sin(Math.min(1, v * 1.25 + .18) * Math.PI * .8) * (1 - v) ** .5, e = V(k * (.15 + v * .27), 1.5 + v * .14 + .03 * v * v, .17 - v * .12); return e.add(V(0, (u - .5) * 2 * w, .035 * (1 - (u * 2 - 1) ** 2) * -(1 - v))); }, 6, 8, false, SKIN_, H, { out: V(0, 0, 1), shade: u => .6 + .4 * Math.abs(u * 2 - 1) });
    F.tube([V(k * .085, 1.62, .2), V(k * .15, 1.73, .19), V(k * .19, 1.84, .1), V(k * .15, 1.94, .02), V(k * .08, 1.98, .0)], u => .042 * (1 - .93 * u) * (1 + .07 * Math.sin(u * 60)), HORN, H, 16, 8);
  }
  F.tube([V(0, 1.53, hz + .16), V(0, 1.485, hz + .2), V(0, 1.45, hz + .222), V(0, 1.428, hz + .19)], u => .016 + .014 * sm(.2, .7, u), SKIN_, H, 8, 7);   // 매부리코
  // 씩 벌린 입과 이빨
  const mouth = (a: number, y: number, o: number) => V(Math.sin(a) * (.125 + o), y + .055 * (a / .8) ** 2, hz + Math.cos(a) * (.138 + o)); F.grid((u, v) => mouth((u - .5) * 1.7, 1.385 + (v - .5) * .055 * Math.sin(u * Math.PI) ** .6, .017), 16, 4, false, VOID, H, { out: V(0, 0, 1) });
  for (let i = 0; i < 9; i++) for (const s of [1, -1]) { const a = (i - 4) * .165 + (s < 0 ? .08 : 0); if (Math.abs(a) > .72) continue; const p = mouth(a, 1.385 + s * .029, .018), l = i === 2 || i === 6 ? .044 : .026; F.tube([p, p.clone().add(V(0, -s * l * .5, .006)), p.clone().add(V(0, -s * l, .002))], u => .0095 * (1 - .9 * u), TOOTH, H, 2, 4); }
  // 허리에 두른 낡은 가죽
  F.turn(V(0, 0, -.02), V(0, 1, -.02), [[.835, .15], [.84, .18], [.885, .186], [.89, .15]], HIDE, [['hips', 1]], { k: .98, seg: 24, f: th => 1 - .16 * bell(Math.abs(th), Math.PI, 1.1) }); F.ball([0, .862, .182], [.028, .032, .018], TOOTH, [['hips', 1]], { seg: 10 });
  for (const f of [1, -1]) F.grid((u, v) => { const x = (u - .5) * (.24 - .05 * v), e = v * (.3 + .035 * Math.sin(u * 23) + .02 * Math.sin(u * 9 + f)); return V(x + .012 * Math.sin(v * 5 + u * 8), .86 - e, -.02 + f * (.165 - 1.6 * x * x + .035 * Math.sin(v * 2.2) + .008 * Math.sin(u * 14))); }, 12, 7, false, HIDE, p => { const t = .3 * sm(.8, .55, p.y), l = sm(-.08, .08, p.x); return [['hips', 1 - t], ['thighL', t * l], ['thighR', t * (1 - l)]]; }, { sway: (_u, v) => .3 * v, out: V(0, 0, f) });
  // 꼬리: 화살촉 끝
  const T = [V(0, .78, -.12), V(0, .62, -.28), V(.05, .42, -.42), V(.12, .4, -.62), V(.16, .56, -.76), V(.14, .72, -.78)], tc = new THREE.CatmullRomCurve3(T), HP: W = [['hips', 1]];
  F.grid((u, v) => { const c = tc.getPointAt(v), a = u * Math.PI * 2, r = .042 * (1 - .72 * v); const t = tc.getTangentAt(v), x = V(1, 0, 0).addScaledVector(t, -t.x).normalize(), y = t.clone().cross(x); return c.addScaledVector(x, Math.cos(a) * r).addScaledVector(y, Math.sin(a) * r); }, 7, 18, true, SKIN_, HP, { sway: (_u, v) => 1.4 * v * v });
  F.grid((u, v) => { const a = u * Math.PI * 2, r = v < .3 ? .012 + v * .24 : .084 * (1 - (v - .3) / .7); return V(.14 + Math.cos(a) * r - .02 * v, .71 + v * .17, -.78 + Math.sin(a) * r * .3 + v * .03); }, 8, 7, true, HORN, HP, { sway: () => 1.4 });
  for (const k of [1, -1]) {
    const s = k > 0 ? 'L' : 'R', ua = J['uarm' + s], fa = J['farm' + s], ha = J['hand' + s], th = J['thigh' + s], sh = J['shin' + s], ft = J['foot' + s], two = (a: string, b: string, y0: number, y1: number): W => p => { const t = sm(y0, y1, p.y); return [[a + s, 1 - t], [b + s, t]]; };
    // 팔: 마른 근육
    F.ball([ua.x - k * .01, ua.y, ua.z], [.078, .062, .062], SKIN_, [['uarm' + s, .4], ['chest', .6]], { seg: 14 });
    F.tube([ua.clone().add(V(-k * .06, .012, 0)), ua.clone().add(V(k * .006, -.01, 0)), ua.clone().lerp(fa, .5).add(V(k * .012, 0, .012)), fa, fa.clone().lerp(ha, .35).add(V(k * .012, 0, 0)), ha], u => .054 - .012 * bell(u, .52, .1) - .02 * sm(.6, 1, u) + .006 * bell(u, .65, .1), SKIN_, two('uarm', 'farm', 1.04, .92), 14, 9);
    F.tube([fa.clone().add(V(0, .01, -.03)), fa.clone().add(V(k * .01, .03, -.075)), fa.clone().add(V(k * .012, .07, -.11))], u => .02 * (1 - .92 * u), HORN, [['farm' + s, .6], ['uarm' + s, .4]], 3, 5);
    // 갈퀴손: 손가락 4개, 긴 손톱
    const hw: W = [['hand' + s, 1]], d = ha.clone().sub(fa).normalize(); F.ball([ha.x + d.x * .045, ha.y + d.y * .045, ha.z + .01], [.045, .056, .028], SKIN_, hw, { seg: 10 });
    for (let i = 0; i < 4; i++) { const t = i === 3, o = t ? V(-k * .035, -.02, .03) : V((i - 1) * .029, -.085, .012), a = ha.clone().add(o), L = t ? .7 : [.92, 1.05, .92][i], sx = t ? -k * .022 : (i - 1) * .014, b = a.clone().add(V(sx, -.045 * L, .022)), c = a.clone().add(V(sx * 1.6, -.085 * L, .03)); F.tube([a, b, c], u => .0155 - .004 * u, SKIN_, hw, 4, 6); F.tube([c.clone().add(V(0, .012, -.002)), c.clone().add(V(sx * .3, -.04 * L, .018)), c.clone().add(V(sx * .4, -.085 * L, .058))], u => .0135 * (1 - .94 * u), HORN, hw, 4, 5); }
    // 다리: 굵은 허벅지, 뒤로 꺾인 발목, 발톱 셋
    const lw = two('shin', 'thigh', .4, .53); F.tube([th.clone().add(V(-k * .01, .03, 0)), th.clone().lerp(sh, .45).add(V(k * .02, 0, .01)), sh, sh.clone().lerp(ft, .45).add(V(0, 0, -.035)), ft.clone().add(V(0, .01, -.02)), V(ft.x, .055, ft.z + .02)], u => .096 - .045 * sm(.1, .5, u) - .012 * sm(.55, .85, u) + .012 * bell(u, .6, .1), SKIN_, p => p.y < .2 ? (t => [['foot' + s, 1 - t], ['shin' + s, t]] as [string, number][])(sm(.1, .2, p.y)) : p.y > .7 ? (t => [['hips', t], ['thigh' + s, 1 - t]] as [string, number][])(.5 * sm(.7, .84, p.y)) : (lw as (p: THREE.Vector3) => [string, number][])(p), 18, 10);
    const fw: W = [['foot' + s, 1]]; F.ball([ft.x, .06, ft.z + .05], [.055, .052, .095], SKIN_, fw, { seg: 12, rot: [.25, 0, 0] });
    for (const i of [-1, 0, 1]) { const a = V(ft.x + i * .034, .045, ft.z + .105); F.tube([a, a.clone().add(V(i * .014, .008, .045)), a.clone().add(V(i * .02, -.012, .08))], u => .024 - .006 * u, SKIN_, fw, 3, 6); F.tube([a.clone().add(V(i * .02, -.008, .072)), a.clone().add(V(i * .026, .0, .112)), a.clone().add(V(i * .03, -.035, .15))], u => .016 * (1 - .92 * u), HORN, fw, 4, 5); }
    F.tube([V(ft.x, .05, ft.z - .01), V(ft.x, .045, ft.z - .05), V(ft.x, .012, ft.z - .085)], u => .018 * (1 - .9 * u), HORN, fw, 3, 5);
  }
}
let G: THREE.BufferGeometry | null = null;
export function impGeo() {
  if (G) return G; const F = new Forge(), O = new Forge(); body(F); wings(F, false); wings(O, true); const g = F.done(), o = O.done(), P = g.attributes.position, Q = o.attributes.position, off = P.count - Q.count, A = new Float32Array(P.count * 4);
  for (let i = 0; i < Q.count; i++) { const j = off + i; A[j * 4] = Q.getX(i) - P.getX(j); A[j * 4 + 1] = Q.getY(i) - P.getY(j); A[j * 4 + 2] = Q.getZ(i) - P.getZ(j); A[j * 4 + 3] = P.getX(j) > 0 ? 1 : -1; }
  o.dispose(); g.setAttribute('aW', new THREE.BufferAttribute(A, 4)); return G = g;
}
export const impBase = () => rigOf(impGeo(), 'imp', IBONES);

/** 종마다 살갗·날개막·빛 색 */
export interface ImpSkin { skin: number; wing: number; glow: number }
const SKIN: Record<string, ImpSkin> = {
  imp: { skin: 0x8a3a22, wing: 0x5a1c12, glow: 0xff7a20 }, spark: { skin: 0x565248, wing: 0xb09a30, glow: 0xfff060 }, ashwg: { skin: 0x5a5250, wing: 0x342c2c, glow: 0xff9060 }, skyhk: { skin: 0x8a6848, wing: 0xb89468, glow: 0xffd080 }, embrg: { skin: 0x3a201a, wing: 0xb8481c, glow: 0xffb030 },
  lightb: { skin: 0xa89050, wing: 0xd8c070, glow: 0xfff0a0 }, halow: { skin: 0xb0a890, wing: 0xd0c8a8, glow: 0xffe8a0 }, cloudw: { skin: 0x8098b0, wing: 0xb8ccdc, glow: 0xd0f0ff }, isleh: { skin: 0x487860, wing: 0x88b898, glow: 0xa0ffc8 }, ashcr: { skin: 0x2c2a2e, wing: 0x1c1a20, glow: 0xffc870 },
  sprtw: { skin: 0x5c7038, wing: 0xa060a8, glow: 0xd0ff80 }, leafw: { skin: 0x3c6028, wing: 0x78a838, glow: 0xb0ff70 }, windw: { skin: 0x5c8890, wing: 0x90c8c8, glow: 0xb0ffff }, stormw: { skin: 0x3c4860, wing: 0x586c90, glow: 0x80c0ff }, sparkw: { skin: 0x44386a, wing: 0xa08c30, glow: 0xffe850 }, skyw: { skin: 0x2c6890, wing: 0x58a8d0, glow: 0xa0e8ff },
};
export function impOf(key: string, d: { col: string; tint?: number }): ImpSkin {
  if (SKIN[key]) return SKIN[key]; const h = { h: 0, s: 0, l: 0 }; new THREE.Color(d.tint ?? d.col).getHSL(h);
  return { skin: new THREE.Color().setHSL(h.h, h.s * .4, .3).getHex(), wing: new THREE.Color().setHSL(h.h, h.s * .5, .42).getHex(), glow: new THREE.Color().setHSL(h.h, Math.min(1, h.s * 1.3), .7).getHex() };
}
export type ImpU = { uCl: { value: THREE.Color }; uWi: { value: THREE.Color }; uGl: { value: THREE.Color }; uSp: { value: number }; uPt: { value: number } };
export function impSkin(m: THREE.MeshStandardMaterial): ImpU {
  const u: ImpU = { uCl: { value: new THREE.Color() }, uWi: { value: new THREE.Color() }, uGl: { value: new THREE.Color() }, uSp: { value: 0 }, uPt: { value: 0 } };
  chain(m, 'imp', s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC; attribute vec4 aM, aW; attribute vec2 aQ; varying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; uniform float uPt, uSp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vC = aC; vM = aM; vQ = aQ; vLo = position;
  if (abs(aW.w) > .5) { transformed += aW.xyz * uSp; vec2 o = vec2(aW.w * .09, 1.27), d = transformed.xy - o; float g = aW.w * (sin(uPt * 11. - abs(d.x) * 1.6) * .5 * uSp + sin(uPt * 2.2) * .03), c = cos(g), n = sin(g); transformed.xy = o + vec2(d.x * c - d.y * n, d.x * n + d.y * c); }
  if (aM.w > .002) transformed += aM.w * vec3(sin(uPt * 2.6 + position.z * 4.) * .09, sin(uPt * 1.7 + position.z * 3.) * .04, 0.);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; uniform vec3 uCl, uWi, uGl; uniform float uPt; vec3 kE = vec3(0.); float gH, kMe, kRo;' + NOISE)
      .replace('#include <map_fragment>', `
  { vec3 p = vLo; float px = length(fwidth(p)), fm = 1. - smoothstep(.005, .018, px), k = floor(vM.z + .5); vec3 c = vC; kMe = vM.x; kRo = vM.y; gH = 0.; float a = n3(p * 7.), g = n3(p * 26.);
    if (k > .5 && k < 1.5) { c *= uCl * (.45 + a * .65 + (g - .5) * .5); c = mix(c, c * .3, smoothstep(.55, .75, n3(p * 11. + 9.)) * .6); float r = abs(n3(p * 9. + 31.) - .5), w = smoothstep(.5, .66, n3(p * 3.5 + 12.)) * smoothstep(1.3, 1.22, p.y); float e = (1. - smoothstep(.0, .022 + px * 3., r)) * w; c *= 1. - .6 * (1. - smoothstep(.02, .07, r)) * w; kE = uGl * uGl * e * (.8 + .3 * sin(uPt * 2.4 + p.y * 6.)); kRo -= g * .15; gH = (g - .5) * .005 * fm + (n3(p * 60.) - .5) * .002 * fm; }
    else if (k > 1.5 && k < 2.5) { float f = abs(fract(vQ.x + .5) - .5), ve = 1. - smoothstep(.0, .045 + px, abs(n3(vec3(vQ.x * 5., vQ.y * 3., 3.)) - .5)); c *= uWi * (.5 + a * .5 + (g - .5) * .25) * (.55 + .45 * smoothstep(.0, .3, f)) * (1. - ve * .35); c = mix(c, c * .4, smoothstep(.72, 1., vQ.y) * .7); kE = uWi * uWi * .12 * smoothstep(.1, .5, f) + uGl * uGl * ve * .05; gH = -ve * .0015 * fm; }
    else if (k > 2.5 && k < 3.5) { c *= .6 + a * .6 + sin(p.y * 190.) * .12 * fm; gH = sin(p.y * 190.) * .0012 * fm; }
    else if (k > 5.5 && k < 6.5) { c *= .5 + a * .6 + g * .5; gH = (g - .5) * .004 * fm; }
    else if (k > 7.5) { c = vec3(0.); kE = uGl * sqrt(uGl) * 1.5; }
    diffuseColor.rgb *= c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(kRo, .1, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kMe;')
      .replace('#include <normal_fragment_maps>', 'if (vM.z > 1.5 && vM.z < 2.5) normal = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));   // 편 날개는 저장된 법선이 안 맞음\n' + BUMP)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += kE + uGl * step(vM.z, 1.5) * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.) * .14;');
  });
  return u;
}
