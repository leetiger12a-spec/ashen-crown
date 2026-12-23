// 임프(3D v70, 코드로 만든 몬스터 4호): 큰 머리에 휜 뿔과 뾰족한 귀, 이빨 드러낸 입, 긴 팔과 갈퀴손, 화살촉 꼬리. 날개는 등에 접음(사용자 12-23 "임프 날개 접은 모습으로 다시 만들어").
// 하늘을 나는 종(defs fly)만 같은 날개를 펴고 퍼덕임: 정점마다 편 자리까지의 차이(aW)를 들고 uSp 로 섞음. 뼈 이름은 코드 기사와 같고 비율만 작은 몸.
import * as THREE from 'three';
import { chain, NOISE, VOR, CARVE } from './see3d.ts';
import { flesh } from './flesh3d.ts';
import { Sculpt } from './sculpt3d.ts';
import { arm, finesse, leg } from './anat3d.ts';
import { Forge, rigOf, sm, bell, type KBONES, type Mt, type W } from './knight3d.ts';

/** 종류: 1 살갗(불씨 금), 2 날개막(aQ.x = 손가락뼈 사이 0~3), 3 뿔·발톱, 4 이빨, 5 어둠, 6 가죽, 8 빛 */
const SKIN_: Mt = [0xffffff, 0, .72, 1], WING: Mt = [0xffffff, 0, .8, 2], HORN: Mt = [0x2a221e, .1, .42, 3], TOOTH: Mt = [0xd8ccb0, 0, .4, 4], VOID: Mt = [0x0a0302, 0, 1, 5], HIDE: Mt = [0x573c26, 0, .85, 6], LIGHT: Mt = [0xffffff, 0, .4, 8];
const rnd = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), PI = Math.PI;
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
    F.grid((u, v) => { const q = Math.min(2.9999, u * 3), i = Math.floor(q), t = q - i, w = v * (1 - .2 * Math.sin(t * Math.PI)); const a = all[i].getPoint(w).lerp(all[i + 1].getPoint(w), t); return a.add(V(0, 0, (open ? -.07 : -.035) * Math.sin(t * Math.PI) * Math.sin(Math.PI * Math.min(1, v * .8 + .1)))); }, 42, 20, false, WING, C, { q: (u, v) => [u * 3, v], out: V(0, 0, -1) });
    F.tube([p(.06, 1.2, -.05), sh, sh.clone().lerp(wr, .5).add(p(open ? -.03 : .03, .04, -.02)), wr], u => .031 - .011 * u + .012 * sm(.3, .1, u), SKIN_, C, 20, 14); fin.forEach((c, i) => F.tube([0, .25, .5, .75, 1].map(t => c.getPoint(t)), u => (.016 - i * .002) * (1 - .75 * u) * (1 + .12 * bell(u, .5, .08)), SKIN_, C, 18, 10));
    F.tube([wr, wr.clone().add(p(.015, .07, .01)), wr.clone().add(p(-.01, .13, .05))], u => .017 * (1 - .92 * u), HORN, C, 10, 9);
  }
}
const NK: W = p => { const t = sm(1.27, 1.4, p.y); return [['head', t], ['chest', 1 - t]]; };
export const impSpine: W = p => { const a = sm(1.0, 1.16, p.y), h = 1 - sm(.82, .96, p.y); return ([['chest', a], ['hips', h], ['spine', Math.max(0, 1 - a - h)]] as [string, number][]).filter(e => e[1] > .001); };
/** 마르고 다부진 작은 몸(임프·고블린): 갈비, 가슴근육, 배, 등뼈, 골반. pot 배 나옴 */
export function runt(S: Sculpt, pot: number) {
  const tw = impSpine, C: W = [['chest', 1]];
  S.add([0, 1.13, .005], [.135, .15, .108], .04, tw); S.add([0, .935, .012 + pot * .018], [.1 + pot * .022, .12, .078 + pot * .04], .05, tw); S.add([0, .8, -.02], [.118, .078, .088], .045, tw); S.add([0, 1.21, -.03], [.12, .075, .075], .045, tw);
  const cg = (a: number, y: number, e = 0) => { const t = Math.sqrt(Math.max(.02, 1 - ((y - 1.13) / .15) ** 2)); return V(Math.sin(a) * (.135 * t + e), y, .005 + Math.cos(a) * (.108 * t + e)); };
  for (const k of [1, -1]) {
    const ua = J[k > 0 ? 'uarmL' : 'uarmR'];
    S.rod([V(0, 1.33, .06), V(k * .06, 1.315, .03), V(k * .13, 1.3, .015), ua.clone().add(V(-k * .01, .02, -.005))], u => .038 - .012 * u, .035, C, 7);   // 등세모근
    S.add([k * .135, 1.245, .016], [.075, .06, .046], .035, C); S.add([k * .064, 1.2, .083], [.068, .048, .028], .013, tw, [-.25, k * .42, k * -.2]); S.mus(V(k * .07, 1.2, .08), V(k * .185, 1.225, .045), .03, .03, [['chest', .75], ['uarm' + (k > 0 ? 'L' : 'R'), .25]], .75);   // 가슴
    for (let i = 0; i < 6; i++) { const y0 = 1.16 - i * .026; S.rod([.5, .85, 1.25, 1.7, 2.2].map((a, j) => cg(k * a, y0 - .022 + .012 * j, -.001)), u => .0066 * Math.sin(PI * (.12 + .76 * u)) ** .5, .008, tw, 8); }
    S.mus(V(k * .145, 1.21, -.03), V(k * .08, .98, -.05), .034, .03, tw, .75); S.rod([V(k * .03, 1.16, -.105), V(k * .032, 1.0, -.085), V(k * .028, .85, -.095)], () => .02, .018, tw, 7); S.rod([V(k * .04, 1.2, -.1), V(k * .09, 1.225, -.085), V(k * .14, 1.245, -.03)], () => .009, .016, tw, 6); S.add([k * .08, 1.16, -.092], [.042, .06, .014], .018, tw, [-.1, k * -.4, 0]);   // 등
    S.rod([V(k * .01, 1.265, .075), V(k * .07, 1.275, .075), V(k * .15, 1.285, .04)], () => .0088, .012, C, 7);   // 쇄골
    if (pot < .5) { for (let i = 0; i < 3; i++) S.add([k * .024, 1.03 - i * .052, .082 - i * .004], [.023, .023, .014], .01, tw); S.mus(V(k * .088, 1.02, .04), V(k * .07, .84, .045), .022, .015, tw, .8); }
    S.rod([V(k * .04, .85, -.085), V(k * .09, .868, -.06), V(k * .112, .856, -.01), V(k * .09, .82, .05)], () => .011, .022, [['hips', 1]], 8); S.add([k * .05, .765, -.075], [.052, .058, .044], .025, [['hips', 1]]);
    S.rod([V(k * .012, 1.27, .08), V(k * .035, 1.34, .1), V(k * .06, 1.41, .13)], () => .0125, .014, NK, 6);
  }
  for (let i = 0; i < 9; i++) { const y = .88 + i * .042; S.add([0, y, -.098 - .012 * sm(.95, 1.1, y) + .03 * sm(1.16, 1.24, y)], [.01, .013, .015], .012, tw, [.35, 0, 0]); }
  S.cut([0, .9, .088 + pot * .055], [.007, .009, .014], .012); S.groove([V(0, 1.24, .118), V(0, 1.15, .122), V(0, 1.07, .112)], () => .0035, .016, 7);
  S.rod([V(0, 1.22, .02), V(0, 1.32, .06), V(0, 1.42, .13)], () => .058, .035, NK, 7);
}
/** 살갗 결(3D v111): 팔다리를 감아 도는 핏줄, 팔꿈치·무릎 주름(임프·고블린) */
export function limbSkin(S: Sculpt) {
  for (const k of [1, -1]) { const s = k > 0 ? 'L' : 'R';
    for (const [m, e, t0, t1, R, n, z] of [['uarm', 'farm', .25, .95, .07, 3, 1], ['farm', 'hand', .06, .95, .06, 5, 2], ['thigh', 'shin', .3, .95, .085, 4, 3], ['shin', 'foot', .1, .9, .07, 4, 4]] as const) {
      const A = J[m + s], B = J[e + s], d = B.clone().sub(A).normalize(), x = V(0, 0, 1).cross(d).normalize(), y = d.clone().cross(x), w: W = [[m + s, 1]], sd = z * 13 + (k > 0 ? 0 : 6), at = (t: number, q: number, o: number) => { const v = x.clone().multiplyScalar(Math.cos(q)).addScaledVector(y, Math.sin(q)); return S.hit(A.clone().lerp(B, t).addScaledVector(v, R), v.clone().negate(), o); };
      const vein = Array.from({ length: n }, (_, i) => { const q0 = i / n * PI * 2 + rnd(sd, i) * .9, a = t0 + rnd(sd + 3, i) * .25, l = (t1 - a) * (.55 + .45 * rnd(sd + 5, i)); return Array.from({ length: 9 }, (_, j) => at(a + l * j / 8, q0 + .34 * Math.sin(j * 1.15 + i * 2.1) + .1 * j * (rnd(sd + 7, i) - .5), .0002)); });
      const fold = Array.from({ length: z % 2 ? 0 : 4 }, (_, i) => { const q = z === 2 ? -PI / 2 : PI / 2; return [-.9, -.45, 0, .45, .9].map(a => at(.015 + i * .032, q + a, .001 + .005 * a * a)); });
      for (const v of vein) S.rod(v, u => .0042 * (1 - .6 * u), .0055, w, 16); for (const g of fold) S.groove(g, () => .0045, .006, 8); } }
}
/** 작은 짐승 해골 버클(깎아 만듦) */
export function skull(F: Forge, c: THREE.Vector3, lite: boolean, m: Mt, hole: Mt) { const HP: W = [['hips', 1]];
  const Q = new Sculpt(), p = (x: number, y: number, z: number) => V(c.x + x, c.y + y, c.z + z);
    Q.add(p(0, .012, -.006), [.025, .021, .024], .006, HP); Q.add(p(0, -.012, .008), [.013, .015, .016], .008, HP); Q.add(p(0, -.026, .012), [.0085, .008, .011], .005, HP);
    for (const k of [1, -1]) { Q.rod([p(k * .004, .008, .019), p(k * .013, .012, .017), p(k * .022, .007, .006)], () => .0036, .004, HP, 6); Q.rod([p(k * .011, -.008, .016), p(k * .02, -.004, .009), p(k * .024, .0, -.004)], () => .0032, .004, HP, 6); Q.cut(p(k * .0112, .0025, .0195), [.0062, .0062, .012], .002, [0, k * .3, k * -.3]); Q.cut(p(k * .0026, -.0105, .025), [.0018, .0042, .006], .001, [0, 0, k * -.25]); for (let i = 0; i < 3; i++) Q.rod([p(k * (.002 + i * .0038), -.028 + i * .0012, .021 - i * .0025), p(k * (.002 + i * .0036), -.037 + i * .0018, .0205 - i * .0025)], u => .0021 * (1 - .5 * u), .001, HP, 3); }
    Q.groove([p(0, .031, .006), p(.0015, .024, .015), p(-.001, .015, .019)], () => .0009, .0012, 6);
    F.L.push(Q.mesh(lite ? .0034 : .0016, new THREE.Box3(p(-.034, -.046, -.036), p(.034, .04, .034)), m)); for (const k of [1, -1]) F.ball([c.x + k * .0112, c.y + .0025, c.z + .008], [.0058, .0058, .005], hole, HP, { seg: 9 });
}
function body(F: Forge, lite: boolean) {
  const H: W = [['head', 1]], C: W = [['chest', 1]], S = new Sculpt(), hz = .19; runt(S, .35);
  // ── 머리(가고일): 좁은 두개골, 치켜 올라간 눈썹뼈, 우묵한 눈, 매부리코, 튀어나온 광대, 뾰족한 턱
  S.add([0, 1.545, hz - .02], [.118, .1, .13], .04, H); S.add([0, 1.475, hz + .05], [.085, .09, .085], .04, H); S.add([0, 1.62, hz + .0], [.07, .045, .085], .035, H);
  S.rod([V(0, 1.528, hz + .13), V(0, 1.502, hz + .158), V(0, 1.47, hz + .182), V(0, 1.446, hz + .185), V(0, 1.432, hz + .168)], u => .0135 + .0045 * bell(u, .72, .2), .016, H, 12);   // 콧대
  S.add([0, 1.43, hz + .118], [.05, .03, .04], .022, H); S.add([0, 1.352, hz + .115], [.03, .026, .028], .02, H);
  for (const k of [1, -1]) {
    S.rod([V(k * .008, 1.532, hz + .138), V(k * .04, 1.54, hz + .13), V(k * .078, 1.566, hz + .1), V(k * .112, 1.598, hz + .045)], u => .0145 * Math.sin(PI * (.16 + .74 * u)) ** .7, .024, H, 11); S.groove([V(k * .009, 1.552, hz + .14), V(k * .012, 1.575, hz + .132)], () => .004, .008, 3);   // 눈썹뼈, 미간 주름
    S.cut([k * .046, 1.508, hz + .118], [.03, .0185, .036], .011, [0, k * .3, k * .34]); S.rod([V(k * .02, 1.505, hz + .118), V(k * .046, 1.526, hz + .108), V(k * .076, 1.528, hz + .08)], () => .006, .008, H, 6); S.rod([V(k * .022, 1.494, hz + .116), V(k * .048, 1.49, hz + .107), V(k * .076, 1.512, hz + .08)], () => .0062, .008, H, 6);
    S.rod([V(k * .036, 1.462, hz + .125), V(k * .078, 1.472, hz + .098), V(k * .112, 1.5, hz + .03)], u => .016 * Math.sin(PI * (.2 + .65 * u)) ** .5, .016, H, 9); S.add([k * .078, 1.42, hz + .02], [.03, .062, .06], .03, H); S.cut([k * .1, 1.42, hz + .06], [.016, .03, .034], .025);   // 광대, 볼
    S.add([k * .0165, 1.448, hz + .167], [.0125, .0105, .015], .008, H); S.cut([k * .0125, 1.436, hz + .176], [.0052, .006, .009], .004); S.groove([V(k * .024, 1.452, hz + .15), V(k * .046, 1.43, hz + .135), V(k * .062, 1.4, hz + .108)], () => .0045, .01, 6);   // 콧방울, 팔자 주름
    S.rod([V(k * .098, 1.46, hz - .01), V(k * .092, 1.39, hz + .01), V(k * .06, 1.355, hz + .07), V(k * .02, 1.346, hz + .118)], u => .0175 - .002 * u, .02, H, 10);   // 턱
    S.add([k * .104, 1.507, hz - .03], [.03, .038, .036], .022, H); S.add([k * .096, 1.597, hz - .035], [.024, .024, .026], .016, H); S.add([k * .085, 1.245, -.098], [.042, .055, .036], .03, C); for (let i = 0; i < 3; i++) S.add([k * (.03 + i * .022), 1.655 - i * .008, hz + .04 - i * .01], [.01, .008, .014], .008, H);
    S.add([k * .072, 1.62, hz + .012], [.034, .03, .034], .02, H);   // 뿔 뿌리
  }
  S.add([0, 1.5, hz + .118], [.0155, .05, .045], .012, H); S.add([0, 1.458, hz + .138], [.02, .03, .036], .016, H);   // 콧등 속(눈구멍 사이가 뚫리지 않게)
  S.add([0, 1.322, hz + .122], [.014, .03, .014], .014, H, [.35, 0, 0]);   // 뾰족턱
  const mw = (a: number, o: number, y = 0) => V(Math.sin(a) * (.082 + o), 1.392 + .03 * (a / .9) ** 2 + y, hz + .035 + Math.cos(a) * (.098 + o)); S.add([0, 1.39, hz + .06], [.066, .034, .066], .02, H);
  S.groove(Array.from({ length: 9 }, (_, i) => mw((i / 8 - .5) * 2.0, -.008)), u => .0185 * Math.sin(PI * (.06 + .88 * u)) ** .6, .006, 16);
  for (const q of [1, -1]) S.rod(Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - .5) * 2.05; return mw(a, -.004, q * (.0215 * Math.max(0, 1 - (a / 1.05) ** 2) ** .6 + .003)); }), u => .0072 * Math.sin(PI * (.1 + .8 * u)) ** .5, .007, H, 16);
  // ── 팔다리
  const b = { g: .98, m: 1.16, f: .04, claw: .072, len: 1.18 }; arm(S, F, J, 'L', b, HORN); arm(S, F, J, 'R', b, HORN); leg(S, F, J, 'L', { ...b, claw: .06, len: 1.05 }, HORN, 3); leg(S, F, J, 'R', { ...b, claw: .06, len: 1.05 }, HORN, 3);
  const HP: W = [['hips', 1]], T = [V(0, .8, -.06), V(0, .64, -.24), V(.04, .43, -.4), V(.11, .39, -.6), V(.16, .54, -.76), V(.145, .7, -.79)], tc = new THREE.CatmullRomCurve3(T); S.rod(T, u => .038 * (1 - u) ** .8 + .0085, .035, HP, 48);
  for (let i = 1; i < 26; i++) { const u = .1 + i * .034, c = tc.getPointAt(u), d = tc.getTangentAt(u), n = V(0, 1, 0).addScaledVector(d, -d.y).normalize(), x = d.clone().cross(n), r0 = .038 * (1 - u) ** .8 + .0085; S.groove([-2.3, -1.4, -.6, 0, .6, 1.4, 2.3].map(a => c.clone().addScaledVector(n, Math.cos(a) * (r0 + .003)).addScaledVector(x, Math.sin(a) * (r0 + .003)).addScaledVector(d, .008 * Math.abs(a) / 2.3)), () => .0052, .007, 8); }   // 꼬리 마디
  limbSkin(S);
  const mouth = (p: THREE.Vector3) => { if (p.y > 1.44 || p.y < 1.34 || p.z < hz) return 0; const a = Math.atan2(p.x, p.z - hz - .035); return Math.abs(a) > 1 ? 0 : sm(-.012, -.018, Math.hypot(p.x / .082, (p.z - hz - .035) / .098) * .09 - .09) * sm(.026, .018, Math.abs(p.y - mw(a, 0).y)); };
  const pt = (p: THREE.Vector3) => { let sway = 0; if (p.z < -.12) { let bt = 9, bu = 0; for (let i = 0; i <= 12; i++) { const d = tc.getPointAt(i / 12).distanceTo(p); if (d < bt) { bt = d; bu = i / 12; } } if (bt < .07) sway = 1.4 * bu * bu; } return { q: [0, mouth(p)] as [number, number], shade: 1 - .2 * sm(.6, .1, p.y), sway }; };
  const rib = new THREE.Box3(V(-.17, .98, -.15), V(.17, 1.31, .15)), fine = finesse(J, new THREE.Box3(V(-.17, 1.27, .03), V(.17, 1.71, .42))); F.L.push(S.mesh(lite ? .0125 : .0062, new THREE.Box3(V(-.45, -.01, -.84), V(.45, 1.72, .43)), SKIN_, pt, lite ? fine : [...fine, rib])); if (!lite) F.L.push(S.mesh(.0062, rib, SKIN_, pt, fine.slice(0, 1))); fine.forEach((q, i) => F.L.push(S.mesh(lite ? .0125 : .0055, q, SKIN_, pt)));
  // ── 눈, 이, 귀, 뿔, 꼬리 끝
  const spike = (P: THREE.Vector3[], r: number, m: Mt, w: W, n = 7, s = 8) => F.tube(P, u => r * (1 - .94 * u ** 1.3), m, w, n, s);
  for (const k of [1, -1]) {
    F.ball([k * .046, 1.508, hz + .092], [.0175, .0165, .0165], [0x0a0302, 0, .12, 5], H, { seg: 22 }); F.ball([k * .0475, 1.508, hz + .1015], [.0098, .0098, .0086], LIGHT, H, { seg: 18 }); F.ball([k * .0482, 1.508, hz + .1102], [.0019, .0072, .0016], VOID, H, { seg: 10 });
    const ear = (u: number, v: number, o: number) => { const w = .05 * Math.sin(Math.min(1, v * 1.2 + .2) * PI * .82) * (1 - v * v) ** .7 * (1 + .05 * Math.sin(v * 31) * sm(.4, 1, u)), a = u * 2 - 1; return V(k * (.1 + v * .262 - .012 * a * a), 1.505 + v * .13 - .02 * v * v + a * w, .165 - v * .12 + (1 - a * a) * -.026 * (1 - v) + o); };
    F.grid((u, v) => ear(u, v, 0), 14, 22, false, SKIN_, H, { out: V(0, 0, 1), shade: u => .45 + .55 * Math.abs(u * 2 - 1) }); F.grid((u, v) => ear(u, v, -.01 * Math.sin(u * PI) * (1 - v)), 14, 22, false, SKIN_, H, { out: V(0, 0, -1) }); for (const e of [0, 1]) F.tube(Array.from({ length: 9 }, (_, i) => ear(e, i / 8 * .985, -.002)), u => .0068 * (1 - .75 * u), SKIN_, H, 22, 8); F.tube([ear(.5, 0, .006), ear(.45, .3, .008), ear(.5, .7, .006)], u => .006 * (1 - .8 * u), SKIN_, H, 10, 7);
    F.tube([V(k * .07, 1.625, .2), V(k * .125, 1.73, .195), V(k * .165, 1.83, .11), V(k * .14, 1.925, .02), V(k * .085, 1.975, -.005)], u => .034 * (1 - .95 * u) * (1 + (.075 * Math.sin(u * 88) + .03 * Math.sin(u * 31)) * (1 - u)), HORN, H, 64, 16);   // 마디진 뿔
    spike([V(k * .075, 1.57, .17), V(k * .1, 1.6, .15), V(k * .125, 1.64, .1), V(k * .13, 1.67, .05)], .013, HORN, H, 10, 10);
    for (let i = 0; i < 7; i++) for (const q of [1, -1]) { const a = k * (.07 + i * .125) + (q < 0 ? k * .03 : 0), c = i === 2, l = c ? (q > 0 ? .034 : .028) : .0165 + .001 * ((i * 5) % 4); if (Math.abs(a) > .88) continue; const p = mw(a, -.0065, q * .0195 * Math.max(0, 1 - (a / 1.05) ** 2) ** .6), o = V(Math.sin(a), 0, Math.cos(a)); spike([p, p.clone().addScaledVector(o, .0035).add(V(0, -q * l * .5, 0)), p.clone().addScaledVector(o, .001).add(V(0, -q * l, 0))], c ? .0068 : .0054, TOOTH, H); }
  }
  // 꼬리 끝 창날: 가운데 등줄기, 얇은 날, 갈고리처럼 뒤로 뻗은 미늘
  F.grid((u, v) => { const a = u * PI * 2, ca = Math.cos(a), sa = Math.sin(a), e = Math.abs(ca), w = v < .26 ? .0095 + .062 * sm(.1, .26, v) : .0715 * (1 - (v - .26) / .74) ** .8 * (1 + .07 * Math.sin(v * 46) * (1 - v)), t = (.0165 * (1 - v) ** .55 + .002) * (v < .26 ? .75 + .25 * sm(0, .2, v) : 1); return V(.145 + Math.sign(ca) * e ** .85 * w - .02 * v, .69 + v * .2 - .05 * sm(.35, 1, e) * sm(.12, .3, v) * (1 - v) ** 2, -.79 + Math.sign(sa) * Math.abs(sa) ** 1.7 * t + v * .03); }, lite ? 24 : 40, lite ? 18 : 34, true, HORN, HP, { sway: () => 1.4 });
  // ── 팔꿈치·정강이·등뼈 가시
  for (const k of [1, -1]) { const s = k > 0 ? 'L' : 'R', e = J['farm' + s], f = J['hand' + s], n = J['shin' + s];
    spike([e.clone().add(V(0, .012, -.018)), e.clone().add(V(k * .012, .022, -.062)), e.clone().add(V(k * .016, .056, -.1))], .0165, HORN, [['farm' + s, 1]], 12, 12);
    for (let i = 0; i < 3; i++) { const p = e.clone().lerp(f, .2 + i * .2); spike([p.clone().add(V(0, 0, -.016)), p.clone().add(V(k * .012, .006, -.042 + i * .005)), p.clone().add(V(k * .015, .026, -.058 + i * .009))], .0095 - i * .0015, HORN, [['farm' + s, 1]], 9, 9); }
    spike([n.clone().add(V(0, .004, .03)), n.clone().add(V(0, .018, .078)), n.clone().add(V(0, .05, .1))], .0165, HORN, [['shin' + s, 1]], 10, 10); }
  for (let i = 0; i < 8; i++) { const y = .9 + i * .046, z = -.105 - .012 * sm(.95, 1.1, y) + .03 * sm(1.16, 1.24, y), l = .03 + .02 * Math.sin(i / 7 * PI); spike([V(0, y, z + .01), V(0, y - .004, z - l * .55), V(0, y - .022, z - l)], .0105, HORN, impSpine, 9, 9); }
  for (let i = 0; i < 9; i++) { const u = .08 + i * .085, c = tc.getPointAt(u), d = tc.getTangentAt(u), n = V(0, 1, 0).addScaledVector(d, -d.y).normalize(), r0 = .038 * (1 - u) ** .8 + .0085, l = .03 * (1 - u) + .012; spike([c.clone().addScaledVector(n, r0 - .006), c.clone().addScaledVector(n, r0 + l * .6).addScaledVector(d, l * .3), c.clone().addScaledVector(n, r0 + l * .9).addScaledVector(d, l)], .0095 * (1 - .5 * u), HORN, HP, 8, 8); }
  // ── 허리: 해진 가죽, 새끼줄, 해골 장식
  const el = (a: number, e: number, y: number) => V(Math.sin(a) * (.122 + e), y, -.018 + Math.cos(a) * (.094 + e));
  for (const f of [0, PI]) F.grid((u, v) => { const a = (u - .5) * 2.5, l = (.3 + .05 * Math.sin(u * 23 + f) + .028 * Math.sin(u * 51)) * (1 - .35 * (Math.abs(a) / 1.25) ** 3); return el(a * (1 - .2 * v) + f, .006 + .022 * v + .011 * Math.sin(a * 8 + f) * sm(.02, .5, v), .85 - l * v); }, 46, 20, false, HIDE, p => { const t = .42 * sm(.82, .55, p.y), l = sm(-.06, .06, p.x); return [['hips', 1 - t], ['thighL', t * l], ['thighR', t * (1 - l)]]; }, { sway: (_u, v) => .3 * v * v, out: V(0, 0, f ? -1 : 1), shade: (u, v) => (.75 + .25 * Math.sin((u - .5) * 20 + f)) * (.55 + .45 * sm(0, .15, v)) });
  for (const [dy, ph] of [[.01, 0], [-.005, 2]]) F.tube(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * PI * 2; return el(a, .012, .845 + dy + .005 * Math.sin(a * 2 + ph)); }), u => .0072 + .001 * Math.sin(u * 220), HIDE, HP, 72, 8, true);
  skull(F, el(0, .03, .846), lite, TOOTH, VOID);
}
export const impGeo = (lite = false) => flesh('imp', lite);
export function carveImp(lite: boolean) {
  const F = new Forge(lite ? .55 : 1), O = new Forge(lite ? .55 : 1); body(F, lite); wings(F, false); wings(O, true); const g = F.done(), o = O.done(), P = g.attributes.position, Q = o.attributes.position, off = P.count - Q.count, A = new Float32Array(P.count * 4);
  for (let i = 0; i < Q.count; i++) { const j = off + i; A[j * 4] = Q.getX(i) - P.getX(j); A[j * 4 + 1] = Q.getY(i) - P.getY(j); A[j * 4 + 2] = Q.getZ(i) - P.getZ(j); A[j * 4 + 3] = P.getX(j) > 0 ? 1 : -1; }
  o.dispose(); g.setAttribute('aW', new THREE.BufferAttribute(A, 4)); return g;
}
export const impBase = () => rigOf(impGeo(true), 'imp', IBONES);

/** 종마다 살갗·날개막·빛 색 */
export interface ImpSkin { skin: number; wing: number; glow: number }
const SKIN: Record<string, ImpSkin> = {
  imp: { skin: 0x8a3a22, wing: 0x5a1c12, glow: 0xff7a20 }, embrg: { skin: 0x3a201a, wing: 0xb8481c, glow: 0xffb030 },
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
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; uniform vec3 uCl, uWi, uGl; uniform float uPt; vec3 kE = vec3(0.); float gH, kMe, kRo; vec2 gD;' + NOISE + VOR)
      .replace('#include <map_fragment>', `
  { vec3 p = vLo; float px = length(fwidth(p)), fm = 1. - smoothstep(.005, .018, px), k = floor(vM.z + .5); vec3 c = vC; kMe = vM.x; kRo = vM.y; gH = 0.; float a = n3(p * 7.), g = n3(p * 26.);
    if (k > .5 && k < 1.5) { c *= uCl * (.45 + a * .65 + (g - .5) * .5); c = mix(c, c * .3, smoothstep(.55, .75, n3(p * 11. + 9.)) * .6); float w = smoothstep(.5, .7, n3(p * 4.2 + 12.) * .8 + g * .2) * smoothstep(1.3, 1.22, p.y) * (1. - vQ.y);
      if (fm > 0.) { vec2 s1 = vor(p * vec3(190., 135., 190.) + (a - .5) * 3.); float pb = smoothstep(.0, .42, s1.y - s1.x), rg = .35 + .65 * smoothstep(.35, .65, n3(p * 6. + 50.)); gH += (pb - .6) * .0007 * rg * fm; c *= 1. - .16 * (1. - pb) * rg * fm; }   // 가죽 알갱이
      float hot = 0.; if (w > .01) { vec2 s2 = vor(p * vec3(26., 19., 26.) + (g - .5) * .9); float e = s2.y - s2.x, cr = 1. - smoothstep(.0, .05 + px * 14., e); hot = cr * w * w * smoothstep(.35, .75, n3(p * 17. + 4.)); c = mix(c, c * vec3(.22, .2, .2), w * .85 * smoothstep(.5, .1, e)); gH -= cr * w * .003 * fm; kRo += w * .15; kE = uGl * uGl * hot * (.6 + .25 * sin(uPt * 2.4 + p.y * 6.)) + uGl * uGl * vec3(1., .35, .2) * w * w * .035 * smoothstep(.35, .0, e); }
      kRo -= g * .22; gH += (g - .5) * .004 * fm; c = mix(c, vec3(.17, .022, .02) * (.5 + g * .9), smoothstep(.2, .7, vQ.y)); }
    else if (k > 1.5 && k < 2.5) { float f = abs(fract(vQ.x + .5) - .5), wq = vQ.x * 3.2 + (n3(vec3(vQ * 9., 7.)) - .5) * .5; vec2 wv = vor(vec3(wq, vQ.y * 5.5, .5)); float ve = 1. - smoothstep(.0, .05 + px * 4., wv.y - wv.x); c *= uWi * (.5 + a * .5 + (g - .5) * .25) * (.55 + .45 * smoothstep(.0, .3, f)) * (1. - ve * .35); c = mix(c, c * .4, smoothstep(.72, 1., vQ.y) * .7); kE = uWi * uWi * .12 * smoothstep(.1, .5, f) + uGl * uGl * ve * .05; gH = ve * .0016 * fm + (g - .5) * .002 * fm; kRo -= g * .2; }
    else if (k > 2.5 && k < 3.5) { c *= .55 + a * .5 + g * .35; float hr = n3(p * vec3(150., 14., 150.)); c = mix(c, c * 1.8, smoothstep(.55, .8, hr) * .4 * fm); gH = hr * .0012 * fm; }
    else if (k > 5.5 && k < 6.5) { c *= .5 + a * .6 + g * .5; gH = (g - .5) * .004 * fm; }
    else if (k > 7.5) { c = vec3(0.); kE = uGl * sqrt(uGl) * 1.5; }
    diffuseColor.rgb *= c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(kRo, .1, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kMe;')
      .replace('#include <normal_fragment_maps>', 'if (vM.z > 1.5 && vM.z < 2.5) normal = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));   // 편 날개는 저장된 법선이 안 맞음\n' + '  gD = vec2(dFdx(gH), dFdy(gH));\n' + CARVE)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += kE + uGl * step(vM.z, 1.5) * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.) * .14;');
  });
  return u;
}
