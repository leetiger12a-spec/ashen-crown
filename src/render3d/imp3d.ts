// 임프(3D v70, 코드로 만든 몬스터 4호): 큰 머리에 휜 뿔과 뾰족한 귀, 이빨 드러낸 입, 긴 팔과 갈퀴손, 화살촉 꼬리. 날개는 등에 접음(사용자 12-23 "임프 날개 접은 모습으로 다시 만들어").
// 하늘을 나는 종(defs fly)만 같은 날개를 펴고 퍼덕임: 정점마다 편 자리까지의 차이(aW)를 들고 uSp 로 섞음. 뼈 이름은 코드 기사와 같고 비율만 작은 몸.
import * as THREE from 'three';
import { chain, NOISE, CARVE } from './see3d.ts';
import { flesh } from './flesh3d.ts';
import { Sculpt } from './sculpt3d.ts';
import { arm, finesse, leg } from './anat3d.ts';
import { Forge, rigOf, sm, bell, type KBONES, type Mt, type W } from './knight3d.ts';

/** 종류: 1 살갗(불씨 금), 2 날개막(aQ.x = 손가락뼈 사이 0~3), 3 뿔·발톱, 4 이빨, 5 어둠, 6 가죽, 8 빛 */
const SKIN_: Mt = [0xffffff, 0, .72, 1], WING: Mt = [0xffffff, 0, .8, 2], HORN: Mt = [0x2a221e, .1, .42, 3], TOOTH: Mt = [0xd8ccb0, 0, .4, 4], VOID: Mt = [0x0a0302, 0, 1, 5], HIDE: Mt = [0x3a281a, 0, .85, 6], LIGHT: Mt = [0xffffff, 0, .4, 8];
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
  const b = { g: .96, m: .98, f: .08, claw: .072, len: 1.18 }; arm(S, F, J, 'L', b, HORN); arm(S, F, J, 'R', b, HORN); leg(S, F, J, 'L', { ...b, claw: .06, len: 1.05 }, HORN, 3); leg(S, F, J, 'R', { ...b, claw: .06, len: 1.05 }, HORN, 3);
  const HP: W = [['hips', 1]], T = [V(0, .8, -.06), V(0, .64, -.24), V(.04, .43, -.4), V(.11, .39, -.6), V(.16, .54, -.76), V(.145, .7, -.79)], tc = new THREE.CatmullRomCurve3(T); S.rod(T, u => .038 * (1 - u) ** .8 + .0085, .035, HP, 24);
  const mouth = (p: THREE.Vector3) => { if (p.y > 1.44 || p.y < 1.34 || p.z < hz) return 0; const a = Math.atan2(p.x, p.z - hz - .035); return Math.abs(a) > 1 ? 0 : sm(-.012, -.018, Math.hypot(p.x / .082, (p.z - hz - .035) / .098) * .09 - .09) * sm(.026, .018, Math.abs(p.y - mw(a, 0).y)); };
  const pt = (p: THREE.Vector3) => { let sway = 0; if (p.z < -.12) { let bt = 9, bu = 0; for (let i = 0; i <= 12; i++) { const d = tc.getPointAt(i / 12).distanceTo(p); if (d < bt) { bt = d; bu = i / 12; } } if (bt < .07) sway = 1.4 * bu * bu; } return { q: [0, mouth(p)] as [number, number], shade: 1 - .2 * sm(.6, .1, p.y), sway }; };
  const rib = new THREE.Box3(V(-.17, .98, -.15), V(.17, 1.31, .15)), fine = finesse(J, new THREE.Box3(V(-.17, 1.27, .03), V(.17, 1.71, .42))); F.L.push(S.mesh(lite ? .024 : .0148, new THREE.Box3(V(-.45, -.01, -.84), V(.45, 1.72, .43)), SKIN_, pt, lite ? fine : [...fine, rib])); if (!lite) F.L.push(S.mesh(.0092, rib, SKIN_, pt, fine.slice(0, 1))); fine.forEach((q, i) => F.L.push(S.mesh(lite ? .0152 : i ? .0086 : .007, q, SKIN_, pt)));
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
  F.grid((u, v) => { const a = u * PI * 2, r = v < .3 ? .009 + v * .22 : .075 * (1 - (v - .3) / .7) ** .85; return V(.145 + Math.cos(a) * r - .02 * v, .69 + v * .17, -.79 + Math.sin(a) * r * .26 + v * .03); }, 18, 14, true, HORN, HP, { sway: () => 1.4 });
  // ── 허리: 해진 가죽, 새끼줄, 해골 장식
  const el = (a: number, e: number, y: number) => V(Math.sin(a) * (.122 + e), y, -.018 + Math.cos(a) * (.094 + e));
  for (const f of [0, PI]) F.grid((u, v) => { const a = (u - .5) * 2.5, l = (.3 + .05 * Math.sin(u * 23 + f) + .028 * Math.sin(u * 51)) * (1 - .35 * (Math.abs(a) / 1.25) ** 3); return el(a * (1 - .2 * v) + f, .006 + .022 * v + .011 * Math.sin(a * 8 + f) * sm(.02, .5, v), .85 - l * v); }, 46, 20, false, HIDE, p => { const t = .42 * sm(.82, .55, p.y), l = sm(-.06, .06, p.x); return [['hips', 1 - t], ['thighL', t * l], ['thighR', t * (1 - l)]]; }, { sway: (_u, v) => .3 * v * v, out: V(0, 0, f ? -1 : 1), shade: (u, v) => (.75 + .25 * Math.sin((u - .5) * 20 + f)) * (.55 + .45 * sm(0, .15, v)) });
  for (const [dy, ph] of [[.01, 0], [-.005, 2]]) F.tube(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * PI * 2; return el(a, .012, .845 + dy + .005 * Math.sin(a * 2 + ph)); }), u => .0072 + .001 * Math.sin(u * 220), HIDE, HP, 72, 8, true);
  { const c = el(0, .022, .842); F.ball([c.x, c.y, c.z], [.021, .024, .017], TOOTH, HP, { seg: 18, f: d => 1 - .22 * sm(-.2, -.9, d.y) }); for (const k of [1, -1]) F.ball([k * .008, c.y + .002, c.z + .0145], [.0052, .006, .004], VOID, HP, { seg: 9 }); F.ball([0, c.y - .009, c.z + .0145], [.002, .0035, .003], VOID, HP, { seg: 6 }); }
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
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; uniform vec3 uCl, uWi, uGl; uniform float uPt; vec3 kE = vec3(0.); float gH, kMe, kRo; vec2 gD;' + NOISE)
      .replace('#include <map_fragment>', `
  { vec3 p = vLo; float px = length(fwidth(p)), fm = 1. - smoothstep(.005, .018, px), k = floor(vM.z + .5); vec3 c = vC; kMe = vM.x; kRo = vM.y; gH = 0.; float a = n3(p * 7.), g = n3(p * 26.);
    if (k > .5 && k < 1.5) { c *= uCl * (.45 + a * .65 + (g - .5) * .5); c = mix(c, c * .3, smoothstep(.55, .75, n3(p * 11. + 9.)) * .6); float r = abs(n3(p * 9. + 31.) - .5), w = smoothstep(.5, .66, n3(p * 3.5 + 12.)) * smoothstep(1.3, 1.22, p.y); float e = (1. - smoothstep(.0, .022 + px * 3., r)) * w; c *= 1. - .6 * (1. - smoothstep(.02, .07, r)) * w; kE = uGl * uGl * e * (.8 + .3 * sin(uPt * 2.4 + p.y * 6.)); kRo -= g * .15; gH = (g - .5) * .005 * fm + (n3(p * 60.) - .5) * .002 * fm; c = mix(c, vec3(.17, .022, .02) * (.5 + g * .9), smoothstep(.2, .7, vQ.y)); kE *= 1. - vQ.y; }
    else if (k > 1.5 && k < 2.5) { float f = abs(fract(vQ.x + .5) - .5), ve = 1. - smoothstep(.0, .045 + px, abs(n3(vec3(vQ.x * 5., vQ.y * 3., 3.)) - .5)); c *= uWi * (.5 + a * .5 + (g - .5) * .25) * (.55 + .45 * smoothstep(.0, .3, f)) * (1. - ve * .35); c = mix(c, c * .4, smoothstep(.72, 1., vQ.y) * .7); kE = uWi * uWi * .12 * smoothstep(.1, .5, f) + uGl * uGl * ve * .05; gH = -ve * .0015 * fm; }
    else if (k > 2.5 && k < 3.5) { c *= .6 + a * .6 + sin(p.y * 190.) * .12 * fm; gH = sin(p.y * 190.) * .0012 * fm; }
    else if (k > 5.5 && k < 6.5) { c *= .5 + a * .6 + g * .5; gH = (g - .5) * .004 * fm; }
    else if (k > 7.5) { c = vec3(0.); kE = uGl * sqrt(uGl) * 1.5; }
    diffuseColor.rgb *= c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(kRo, .1, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kMe;')
      .replace('#include <normal_fragment_maps>', 'if (vM.z > 1.5 && vM.z < 2.5) normal = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));   // 편 날개는 저장된 법선이 안 맞음\n' + '  gD = vec2(dFdx(gH), dFdy(gH));\n' + CARVE)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += kE + uGl * step(vM.z, 1.5) * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.) * .14;');
  });
  return u;
}
