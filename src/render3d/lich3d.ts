// 리치(3D v73, 코드로 만든 몬스터 7호): 해골 왕. 열린 갈비뼈 속 영혼 불, 높은 두 갈래 깃, 가시 어깨판, 찢긴 겹옷과 망토, 뼈 손. 떠 있어 다리는 없음.
// 이 몸을 쓰는 8종(defs sh:'lich')은 모두 장 보스 왕이라 관·등 장식이 하나씩 다르고, 살아 있는 셋(침묵의 군주·새벽의 사도·빛고리의 수호자)은 해골 대신 가면. 재질은 여왕 것(queenSkin).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Forge, J, rigOf, sm, bell, type Mt, type W } from './knight3d.ts';
import { glove } from './priest3d.ts';
import { leaf, ring, TRIM, type QueenSkin } from './queen3d.ts';

const ROBE: Mt = [0xffffff, 0, .85, 2], MASK: Mt = [0xe6e0d6, .05, .3, 3], VOID: Mt = [0x030304, 0, 1, 5], BAND: Mt = [0xffffff, 0, .8, 6], PLATE: Mt = [0xffffff, .4, .4, 7], LIGHT: Mt = [0xffffff, 0, .4, 8], AURA: Mt = [0xffffff, 0, .5, 9], BONE: Mt = [0xcfc4a8, 0, .62, 10];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), H: W = [['head', 1]], C: W = [['chest', 1]], Z = V(0, 0, 1);
const jag = (x: number) => { const n = Math.floor(x), r = (i: number) => { const s = Math.sin(i * 127.1) * 43758.5; return s - Math.floor(s); }, t = x - n; return (1 - Math.abs(t * 2 - 1)) * (.35 + .65 * r(n)); };   // 찢긴 단: 조각마다 깊이가 다른 톱니
const flame = (F: Forge, c: THREE.Vector3, s: number, b: W, n = 5) => { F.ball([c.x, c.y, c.z], [s * .5, s * .55, s * .5], LIGHT, b, { seg: 12 }); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, o = V(Math.sin(a), 0, Math.cos(a)); leaf(F, [c.clone().addScaledVector(o, s * .35).add(V(0, -s * .5, 0)), c.clone().addScaledVector(o, s * .72).add(V(0, s * .3, 0)), c.clone().addScaledVector(o, s * .3).add(V(0, s * (1.5 + .5 * (i % 2)), 0))], v => s * .42 * Math.sin((.15 + .85 * v) * Math.PI) ** .8 + .0005, AURA, b, { n: o, seg: 7, sway: .06 }); } };

export function skull(F: Forge, B = BONE) {
  // 머리뼈: 튀어나온 눈썹뼈와 광대, 꺼진 관자놀이
  F.ball([0, 1.93, -.004], [.082, .098, .103], B, H, { seg: 34, f: d => 1 + .07 * bell(d.y, .02, .16) * sm(.35, .9, d.z) - .09 * bell(Math.abs(d.x), .85, .25) * bell(d.y, -.05, .3) * sm(-.2, .5, d.z) - .16 * sm(-.25, -.8, d.y) * sm(0, .8, d.z) + .05 * bell(Math.abs(d.x), .62, .16) * bell(d.y, -.36, .14) * sm(.3, .8, d.z) });
  F.ball([0, 1.858, .052], [.046, .034, .044], B, H, { seg: 18 });
  for (const k of [1, -1]) {
    F.ball([k * .034, 1.908, .087], [.0245, .0215, .018], VOID, H, { seg: 14, rot: [0, k * .3, k * .3] }); F.ball([k * .034, 1.906, .102], [.0095, .0065, .006], LIGHT, H, { seg: 10 });
    F.tube([V(k * .008, 1.92, .109), V(k * .036, 1.935, .106), V(k * .068, 1.945, .076)], u => .0105 - .004 * u, B, H, 8, 6); F.tube([V(k * .028, 1.874, .088), V(k * .054, 1.876, .07), V(k * .072, 1.886, .028)], u => .008 - .002 * u, B, H, 8, 6);
    F.ball([k * .0075, 1.876, .098], [.0065, .0125, .007], VOID, H, { seg: 8, rot: [0, 0, k * .3] });
    F.tube([V(k * .066, 1.885, .008), V(k * .06, 1.838, .02), V(k * .036, 1.793, .062), V(0, 1.783, .083)], u => .011 + .004 * u, B, H, 14, 8);   // 아래턱
  }
  F.ball([0, 1.822, .068], [.034, .013, .024], VOID, H, { seg: 10 });
  for (let i = 0; i < 8; i++) { const a = (i - 3.5) * .27; for (const [y, h] of [[1.832, .0095], [1.806, .0085]]) F.ball([Math.sin(a) * .041, y, .052 + Math.cos(a) * .042], [.0052, h, .0045], B, H, { seg: 6 }); }
}
function mask(F: Forge) {
  // 두건 쓴 가면: 세로 금선, 가는 눈틈, 입은 없음
  F.ball([0, 1.9, .014], [.084, .125, .1], MASK, H, { seg: 28, f: d => 1 + .1 * bell(d.x, 0, .09) * sm(.4, .9, d.z) - .06 * bell(Math.abs(d.x), .42, .2) * bell(d.y, .06, .13) * sm(.4, .9, d.z) - .12 * sm(-.3, -1, d.y) });
  for (const k of [1, -1]) F.ball([k * .036, 1.91, .1], [.024, .0055, .011], LIGHT, H, { seg: 10, rot: [0, k * .35, k * .18] });
  F.tube([V(0, 2.015, .065), V(0, 1.95, .117), V(0, 1.88, .124), V(0, 1.8, .098)], () => .0045, TRIM, H, 12, 5);
  F.grid((u, v) => { const op = .92 - .12 * v, a = op + (Math.PI * 2 - op * 2) * u, t = v * 1.5; return V(Math.sin(a) * (.175 - .06 * sm(0, .4, v)) * Math.cos(Math.max(0, t - .62) * 1.55), 1.69 + .36 * Math.sin(Math.min(1, v * 1.02) * Math.PI / 2), Math.cos(a) * (.18 - .045 * sm(0, .4, v)) * Math.cos(Math.max(0, t - .62) * 1.55) - .004); }, 30, 12, false, BAND, p => { const t = sm(1.72, 1.86, p.y); return [['head', t], ['chest', 1 - t]]; }, { q: () => [0, .5], shade: (u, v) => .55 + .35 * sm(0, .12, Math.min(u, 1 - u)) + .1 * v });
}
/** 몸. bone: 해골(가슴을 열고 뼈 팔), 아니면 산 사람(가슴을 여미고 장갑) */
function body(bone: boolean) {
  const F = new Forge(.55), torso: W = p => { const c = sm(1.42, 1.6, p.y), h = 1 - sm(1.3, 1.44, p.y); return [['chest', c], ['hips', h], ['spine', Math.max(0, 1 - c - h)]]; };
  // 목뼈·등뼈, 갈비뼈 여섯 쌍, 복장뼈, 속의 영혼 불
  if (bone) {
    for (let i = 0; i < 9; i++) F.ball([0, 1.81 - i * .058, -.03 - .05 * Math.sin(i / 8 * Math.PI)], [.026, .022, .026], BONE, p => p.y > 1.75 ? [['head', .4], ['chest', .6]] : (torso as (p: THREE.Vector3) => [string, number][])(p), { seg: 10 });
    for (let i = 0; i < 6; i++) for (const k of [1, -1]) { const y = 1.7 - i * .05, r = .115 + .032 * Math.sin((i + 1) / 7 * Math.PI) - .004 * i, e = i < 5 ? .016 : .07; F.tube([V(k * .015, y + .02, -.09), V(k * r * .8, y + .018, -.075), V(k * r, y - .012, .015), V(k * r * .7, y - .04, .098), V(k * e, y - .036, .125)], u => .0115 - .002 * u, BONE, C, 16, 7); }
    F.tube([V(0, 1.7, .118), V(0, 1.58, .13), V(0, 1.44, .124)], u => .017 - .006 * u, BONE, C, 8, 8); for (const k of [1, -1]) F.tube([V(k * .012, 1.715, .112), V(k * .11, 1.735, .1), V(k * .22, 1.745, .03)], () => .012, BONE, C, 10, 7);
    flame(F, V(0, 1.54, .015), .06, C, 5);
  } else {
    F.turn(V(0, 0, 0), V(0, 1, 0), [[1.32, .13], [1.42, .138], [1.52, .16], [1.62, .176], [1.7, .165], [1.76, .12], [1.8, .075]], PLATE, torso, { k: .8, seg: 40, f: (th, y) => 1 + .06 * bell(th, 0, .1) * sm(1.36, 1.5, y) }); F.ball([0, 1.6, .15], [.03, .042, .014], LIGHT, C, { seg: 12 }); ring(F, V(0, 1.6, .148), .044, .006, C, -.08, 0, TRIM, 28);
  }
  // 겹옷 윗도리: 가슴을 열어 갈비뼈가 보임. 가장자리 금테
  const coat = (a: number, y: number) => { const r = y > 1.62 ? .19 - .08 * sm(1.66, 1.79, y) : .142 + .048 * sm(1.36, 1.62, y); return V(Math.sin(a) * r, y, Math.cos(a) * r * .84); }, open = (y: number) => .16 + (bone ? .62 : .3) * sm(1.36, 1.6, y);
  F.grid((u, v) => { const y = 1.33 + v * .455, o = open(y); return coat(o + (Math.PI * 2 - o * 2) * u, y); }, 44, 12, false, BAND, torso, { q: (u, v) => [(u * 7 % 1) * 2 - 1, .02 + v * .45], shade: (_u, v) => .75 + .25 * v });
  for (const k of [1, -1]) F.tube(Array.from({ length: 8 }, (_, i) => { const y = 1.33 + i / 7 * .455; return coat(k * open(y), y).add(V(0, 0, .004)); }), () => .009, TRIM, torso, 16, 6);
  // 허리띠와 해골 고리
  F.turn(V(0, 1.296, 0), V(0, 1.4, 0), [[0, .155], [.004, .17], [.022, .173], [.05, .162], [.056, .12]], TRIM, [['hips', .8], ['spine', .2]], { k: .86, seg: 40 }); F.ball([0, 1.325, .152], [.034, .038, .018], bone ? BONE : LIGHT, [['hips', .8], ['spine', .2]], { seg: 14 }); if (bone) for (const k of [1, -1]) F.ball([k * .013, 1.33, .168], [.009, .0085, .005], VOID, [['hips', .8], ['spine', .2]], { seg: 8 });
  // 속치마(앞)와 찢긴 겉자락
  const bw: W = p => { const h = 1 - sm(1.28, 1.42, p.y), t = h * .18 * sm(1.15, .45, p.y), l = sm(-.2, .2, p.x); return [['hips', h - t], ['spine', 1 - h], ['thighL', t * l], ['thighR', t * (1 - l)]]; }, LEN = 1.34;
  const skirt = (s: number, n: number, ph: number, tr: number) => (a: number, v: number) => { const r = (.12 + .11 * sm(0, .3, v) + .1 * v + .1 * v ** 2.6) * s, fo = 1 + (.012 + .08 * v) * Math.sin(a * n + ph), b = Math.max(0, -Math.cos(a)); return V(Math.sin(a) * r * fo, 1.335 - v * LEN, Math.cos(a) * r * fo * (.84 + .08 * v) - tr * b * v ** 2.5); }, inn = skirt(1, 13, 0, .1), out = skirt(1.12, 10, .7, .3);
  F.grid((u, v) => inn((u - .5) * 2.7, v * (1 - .12 * jag(u * 9 + 3))), 58, 22, false, ROBE, bw, { q: (u, v) => [u * 6, (1 - v) * LEN + .07], sway: (_u, v) => .3 * sm(.35, 1, v), shade: (u, v) => .6 + .4 * (.5 + .5 * Math.sin((u - .5) * 35)) - .2 * bell(v, 0, .2), out: Z });
  F.grid((u, v) => { const op = .26 + .5 * v; return out(op + (Math.PI * 2 - op * 2) * u, v * (.99 - .2 * jag(u * 15))); }, 104, 22, false, BAND, bw, { q: (u, v) => [u * 2 - 1, (1 - v) * LEN + 1.14], sway: (_u, v) => .36 * sm(.35, 1, v), shade: (u, v) => .66 + .34 * (.5 + .5 * Math.sin((.26 + .5 * v + (Math.PI * 2 - .52 - v) * u) * 10 + .7)) - .25 * bell(v, 0, .12) });
  F.grid((u, v) => { const a = (u - .5) * .5, t = .03 + v * .72; return inn(a, t * (1 - (v > .9 ? .12 * Math.abs(u - .5) * 2 : 0))).add(V(0, 0, .022 + .012 * v)); }, 8, 16, false, BAND, bw, { q: (u, v) => [u * 2 - 1, (1 - v) * .72 * LEN], sway: (_u, v) => .28 * sm(.35, 1, .8 * v), out: Z });
  // 망토: 어깨에서 바닥까지, 끝이 찢김
  F.grid((u, v) => { const x = u * 2 - 1, t = v * (1 - .16 * jag(u * 11 + 5)); return V(x * (.25 + .3 * t) , 1.77 - 1.72 * t - .03 * x * x, -.15 + .09 * x * x - .1 * sm(0, .3, t) - .34 * t ** 1.8 + .035 * t * Math.sin(x * 11)); }, 72, 18, false, BAND, p => { const h = 1 - sm(.95, 1.6, p.y); return [['chest', 1 - h], ['hips', h]]; }, { q: (u, v) => [u * 2 - 1, (1 - v) * 1.7 + 1.14], sway: (_u, v) => .5 * sm(.25, 1, v), shade: (u, v) => .6 + .4 * (.5 + .5 * Math.sin((u * 2 - 1) * 11)) * (.4 + .6 * v), out: V(0, 0, -1) });
  // 높은 두 갈래 깃
  const fan = (a: number, v: number) => { const h = .13 + .2 * bell(Math.abs(a), 1.02, .5), r = .12 + .15 * v ** 1.1; return V(Math.sin(a) * r * 1.12, 1.75 + h * v, -Math.cos(a) * r * .82 - .015); };
  F.grid((u, v) => fan((u - .5) * 3.7, v), 54, 8, false, BAND, C, { q: (u, v) => [((u * 7) % 1) * 2 - 1, v * .3 + .02], shade: (_u, v) => .55 + .45 * v, out: V(0, .2, 1) }); F.tube(Array.from({ length: 28 }, (_, i) => fan((i / 27 - .5) * 3.7, 1)), () => .0075, TRIM, C, 72, 6);
  for (const k of [1, -1]) {
    const s = k > 0 ? 'L' : 'R', ua = J['uarm' + s], fa = J['farm' + s], ha = J['hand' + s], d = ha.clone().sub(fa).normalize(), hw: W = [['hand' + s, 1]], uw: W = p => { const t = .75 * sm(.16, .29, Math.abs(p.x)); return [['uarm' + s, t], ['chest', 1 - t]]; };
    // 어깨: 겹친 판 셋과 위로 솟은 가시
    for (let i = 0; i < 3; i++) F.ball([k * (.235 + i * .04), 1.752 - i * .05, 0], [.112 - i * .008, .072, .118 - i * .006], PLATE, uw, { seg: 22, top: .58, rot: [0, 0, -k * (.35 + i * .22)] });
    for (let i = 0; i < 3; i++) F.ball([k * (.235 + i * .04), 1.75 - i * .05, 0], [.1135 - i * .008, .01, .1195 - i * .006], TRIM, uw, { seg: 22, rot: [0, 0, -k * (.35 + i * .22)] });
    for (const [z, L, x] of [[-.05, .15, .0], [.045, .13, .01], [0, .19, .06]]) F.tube([V(k * (.235 + x), 1.79 - x * .5, z), V(k * (.275 + x * 1.4), 1.83 + L * .3, z * 1.3), V(k * (.29 + x * 1.7), 1.8 + L, z * 1.5)], u => .021 * (1 - .95 * u), BONE, uw, 7, 8);
    // 넓은 찢긴 소매
    const path = new THREE.CatmullRomCurve3([ua.clone().add(V(-k * .05, .02, 0)), ua.clone().lerp(fa, .5), fa.clone(), fa.clone().lerp(ha, .62)]), sw: W = p => { const e = sm(1.56, 1.39, p.y); return [['uarm' + s, 1 - e], ['farm' + s, e]]; };
    F.grid((u, v) => { const a = (u - .5) * Math.PI * 2, t = v * (1 - (v > .5 ? .13 * jag(u * 8 + k) : 0)), c = path.getPointAt(Math.min(1, t)), fl = sm(.42, 1, t), r = (.086 - .02 * sm(0, .35, t) + .06 * fl) * Math.sqrt(sm(-.004, .2, t)), b = Math.max(0, Math.cos(a)); return V(c.x + Math.sin(a) * r, c.y - .06 * fl * b, c.z - Math.cos(a) * r - .15 * fl * fl * b); }, 36, 14, false, ROBE, sw, { q: (u, v) => [u, (1 - v) * .62 + .07], sway: (_u, v) => .14 * sm(.6, 1, v), shade: (u, v) => .75 + .25 * Math.sin(u * 38) * v });
    // 장갑 손, 또는 뼈 팔과 손
    if (!bone) { F.tube([fa.clone(), ha.clone().addScaledVector(d, -.01)], u => .046 - .012 * u, PLATE, [['farm' + s, 1]], 6, 12); glove(F, k, PLATE); continue; }
    for (const o of [-.013, .013]) F.tube([fa.clone().add(V(o, 0, 0)), fa.clone().lerp(ha, .5).add(V(o * 1.7, 0, 0)), ha.clone().add(V(o * .8, 0, 0))], u => .0125 - .004 * Math.sin(u * Math.PI), BONE, [['farm' + s, 1]], 8, 7); F.ball([ha.x, ha.y, ha.z], [.024, .018, .019], BONE, hw, { seg: 10 });
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .02, L = [.88, 1, .95, .8][k > 0 ? i : 3 - i], P = [[0, 0], [.075, .004], [.118, .014], [.156, .034], [.19, .066]].map(([t, z]) => ha.clone().add(V(x * (.5 + Math.min(1, t * 9)), 0, z)).addScaledVector(d, t < .08 ? t : .075 + (t - .075) * L * 1.12)); for (let j = 0; j < 4; j++) { F.tube([P[j], P[j].clone().lerp(P[j + 1], .5), P[j + 1]], u => (j === 3 ? .0068 * (1 - .9 * u) : .0062 + .002 * Math.abs(u * 2 - 1)), BONE, hw, 3, 5); if (j) F.ball([P[j].x, P[j].y, P[j].z], [.0088, .0088, .0088], BONE, hw, { seg: 6 }); } }
    { const P = [[0, 0], [.022, .016], [.04, .046], [.036, .08]].map(([x, z], j) => ha.clone().add(V(-k * x, 0, z)).addScaledVector(d, j * .03)); for (let j = 0; j < 3; j++) F.tube([P[j], P[j].clone().lerp(P[j + 1], .5), P[j + 1]], u => (j === 2 ? .0072 * (1 - .85 * u) : .0075), BONE, hw, 3, 5); }
  }
  const o = J.handR.clone().addScaledVector(J.handR.clone().sub(J.farmR).normalize(), .28).add(V(0, 0, .04)); flame(F, o, .05, [['handR', 1]], 5);
  return F.done();
}
/** 관: 띠 + 살 n 개(높이 h, 홀짝이 다름) */
const crown = (F: Forge, y: number, r: number, n: number, h: number, m = TRIM, flare = .03, w = .02) => { F.turn(V(0, y, -.004), V(0, y + 1, -.004), [[0, r - .006], [.004, r + .003], [.034, r + .006], [.038, r - .004]], TRIM, H, { k: 1.14, seg: 48 }); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, q = i === 0 ? 1.3 : i % 2 ? .55 : 1, e = V(Math.sin(a), 0, Math.cos(a) * 1.14), p = V(0, y + .03, -.004).addScaledVector(e, r + .002), N = e.clone().normalize(); leaf(F, [p, p.clone().add(V(0, h * q * .5, 0)).addScaledVector(N, flare * .3), p.clone().add(V(0, h * q, 0)).addScaledVector(N, flare)], v => w * (1 - v) ** .75 * (1 + .45 * bell(v, .25, .16)) + .0004, m, H, { n: N, seg: 9 }); if (i % 2 === 0) F.ball([p.x + N.x * .008, y + .02, p.z + N.z * .008], [.0085, .0105, .0085], LIGHT, H, { seg: 8 }); } };
/** 결정·바위 조각: 양 끝이 뾰족한 육각 기둥 */
const shard = (F: Forge, p: THREE.Vector3, d: THREE.Vector3, L: number, r: number, b: W, m = AURA) => F.tube([p, p.clone().addScaledVector(d, L * .5), p.clone().addScaledVector(d, L)], u => r * (u < .3 ? .55 + u * 1.5 : (1 - u) / .7) + .0004, m, b, 10, 8);
/** 등 장식 8가지: 0 잿빛 왕(부러진 쇠 관과 떠도는 영혼 불), 1 서리(얼음 결정), 2 근원(도는 바위), 3 침묵(초승달), 4 새벽(빛의 검), 5 빛고리(여섯 날개), 6 첫 왕관(떠 있는 세 관), 7 씨앗(새싹 가지) */
const ORN: [face: (F: Forge) => void, orn: (F: Forge) => void][] = [
  [F => skull(F), F => { crown(F, 1.985, .094, 10, .2); for (let i = 0; i < 5; i++) { const a = (i - 2) * .62; flame(F, V(Math.sin(a) * .62, 1.72 + Math.cos(a) * .5, -.24), .052, C, 4); } for (const k of [1, -1]) for (let i = 0; i < 3; i++) F.tube([V(k * .06, 1.66 - i * .08, -.08), V(k * (.3 + i * .05), 1.74 - i * .04, -.3), V(k * (.46 + i * .05), 1.98 - i * .13, -.28), V(k * (.44 + i * .05), 2.2 - i * .2, -.2)], u => .026 * (1 - .92 * u), BONE, C, 14, 8); }],
  [F => skull(F), F => { crown(F, 1.985, .094, 10, .17, AURA, .02, .018); for (let i = 0; i < 11; i++) { const a = (i - 5) * .24, L = [.62, .42, .55, .36, .46, .3][Math.abs(i - 5)]; shard(F, V(Math.sin(a) * .1, 1.72 + Math.cos(a) * .06, -.2), V(Math.sin(a), Math.cos(a), -.12).normalize(), L, .042, C); } for (const k of [1, -1]) for (const [x, z, L, t] of [[.27, .04, .24, .35], [.31, -.05, .3, .5], [.35, .03, .2, .85], [.24, -.07, .2, .1]]) shard(F, V(k * x, 1.74, z), V(k * Math.sin(t), Math.cos(t), z * 2).normalize(), L, .032, p => { const q = .75 * sm(.16, .29, Math.abs(p.x)); return [['uarm' + (k > 0 ? 'L' : 'R'), q], ['chest', 1 - q]]; }); }],
  [F => skull(F), F => { crown(F, 1.985, .096, 8, .15, TRIM, .045, .028); const c = V(0, 1.82, -.24); for (let i = 0; i < 13; i++) { const a = i / 13 * Math.PI * 2 + .2, r = .56 + .06 * Math.sin(i * 2.7), s = .045 + .028 * Math.abs(Math.sin(i * 1.9)), p = V(Math.sin(a) * r, Math.cos(a) * r, .05 * Math.sin(i * 1.3)).add(c); F.ball([p.x, p.y, p.z], [s, s * 1.25, s * .8], PLATE, C, { seg: 12, rot: [i, i * 2, i * .7], f: d => 1 + .22 * Math.sin(d.x * 5 + i) * Math.sin(d.y * 4 + i * 2) }); F.ball([p.x, p.y, p.z], [s * .32, s * 1.38, s * .92], LIGHT, C, { seg: 8, rot: [i, i * 2, i * .7] }); } ring(F, c, .42, .009, C, .1, .1, LIGHT, 64); ring(F, c, .36, .012, C, .1, .1, TRIM, 60); }],
  [mask, F => { crown(F, 1.995, .118, 6, .1, TRIM, .02, .014); const c = V(0, 1.95, -.24); F.grid((u, v) => { const a = -2.35 + u * 4.7, t = Math.sin(u * Math.PI) ** .8, r0 = .52, w = .17 * t + .004, r = r0 - w * v, o = .06 * t * 0; return c.clone().add(V(Math.sin(a) * r, -Math.cos(a) * r * 1 + o, .02 * (1 - (v * 2 - 1) ** 2))); }, 90, 5, false, AURA, C, { q: (u, v) => [v * 2 - 1, .4 + .4 * Math.abs(u * 2 - 1)], out: Z }); for (const k of [1, -1]) for (let i = 0; i < 3; i++) { const a = .75 + i * .32, p = c.clone().add(V(k * Math.sin(a) * .52, -Math.cos(a) * .52, 0)); F.tube([p, p.clone().add(V(0, -.05, 0)), p.clone().add(V(0, -.11 - i * .02, 0))], () => .0035, TRIM, C, 3, 4); F.ball([p.x, p.y - .13 - i * .02, p.z], [.02, .026, .02], TRIM, C, { seg: 10 }); }
    F.grid((u, v) => { const a = (u - .5) * 2.4; return V(Math.sin(a) * .1, 1.835 + (v - .5) * .042 + .006 * Math.sin(a * 3), .014 + Math.cos(a) * .115); }, 16, 3, false, BAND, H, { q: (u, v) => [v * 2 - 1, u * .3], out: Z }); }],
  [mask, F => { crown(F, 1.995, .118, 12, .13, TRIM, .05, .016); for (let i = 0; i < 8; i++) { const k = i < 4 ? -1 : 1, j = i % 4, a = k * (.28 + j * .42), d = V(Math.sin(a), Math.cos(a), 0), s = V(d.y, -d.x, 0), L = .72 - j * .06, p = V(0, 1.72, -.24 - j * .012).addScaledVector(d, .27); leaf(F, [p.clone().addScaledVector(d, .1), p.clone().addScaledVector(d, .1 + L * .5), p.clone().addScaledVector(d, .1 + L)], v => .03 * (v < .8 ? 1 - v * .25 : (1 - v) * 4) + .0004, AURA, C, { seg: 12, ridge: .5 }); F.tube([p.clone().addScaledVector(s, -.065).addScaledVector(d, .1), p.clone().addScaledVector(d, .085), p.clone().addScaledVector(s, .065).addScaledVector(d, .1)], () => .011, TRIM, C, 6, 6); F.tube([p.clone().addScaledVector(d, -.03), p.clone().addScaledVector(d, .03), p.clone().addScaledVector(d, .09)], () => .009, TRIM, C, 3, 6); F.ball([p.x - d.x * .04, p.y - d.y * .04, p.z], [.015, .015, .015], LIGHT, C, { seg: 8 }); } }],
  [mask, F => { crown(F, 1.995, .118, 8, .08, TRIM, .02, .013); for (const [y, r, t] of [[2.16, .2, .011], [2.24, .14, .008], [2.09, .265, .007]]) ring(F, V(0, y, -.02), r, t, H, Math.PI / 2 - .16, 0, LIGHT, 56);
    for (const k of [1, -1]) for (const [a0, L0, y0, n] of [[.72, .92, 1.7, 8], [.02, .78, 1.6, 7], [-.62, .66, 1.5, 6]]) for (let i = 0; i < n; i++) { const t = i / (n - 1), a = a0 + (t - .5) * .62, L = L0 * (.55 + .45 * Math.sin((.2 + t * .75) * Math.PI)), r = V(k * (.07 + .1 * t), y0 + .05 * t, -.19 - i * .004), p = (q: number, b: number) => r.clone().add(V(k * Math.cos(a + b) * L * q, Math.sin(a + b) * L * q, -.12 * q * q)); leaf(F, [p(0, 0), p(.5, .08), p(1, -.05)], v => .046 * Math.min(1, .35 + v * 3) * (1 - v ** 5) + .0005, AURA, C, { seg: 9, ridge: .22, sway: .03 }); } }],
  [F => skull(F), F => { crown(F, 1.985, .098, 12, .24, TRIM, .06, .024); crown(F, 2.03, .082, 8, .3, AURA, .0, .014); for (const [x, y, s, t] of [[0, 2.52, 1, 0], [-.52, 2.12, .75, .35], [.52, 2.12, .75, -.35]]) { const c = V(x, y, -.2), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(.15, 0, t)), at = (a: number, r: number, h: number) => V(Math.sin(a) * r * s, h * s, Math.cos(a) * r * s).applyQuaternion(q).add(c); F.grid((u, v) => at(u * Math.PI * 2, .1 + .006 * v, v * .035), 40, 3, true, TRIM, C); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; leaf(F, [at(a, .106, .03), at(a, .112, .07), at(a, .13, i % 2 ? .1 : .14)], v => .019 * s * (1 - v) ** .75 + .0004, TRIM, C, { n: V(Math.sin(a), 0, Math.cos(a)).applyQuaternion(q), seg: 6 }); if (i % 2 === 0) { const g = at(a, .11, .018); F.ball([g.x, g.y, g.z], [.01, .01, .01], LIGHT, C, { seg: 6 }); } } } }],
  [F => skull(F), F => { crown(F, 1.985, .094, 8, .1, TRIM, .02, .016); for (let i = 0; i < 9; i++) { const a = (i - 4) * .36, L = .66 - .05 * Math.abs(i - 4), b = V(Math.sin(a) * .06, 1.72, -.09), at = (t: number) => b.clone().add(V(Math.sin(a + .22 * Math.sin(t * 4 + i)) * L * t, Math.cos(a + .22 * Math.sin(t * 4 + i)) * L * t, -.16 * Math.min(1, t * 3) - .05 * Math.sin(t * 3))); F.tube([at(0), at(.2), at(.35), at(.7), at(1)], u => .016 * (1 - .6 * u), TRIM, C, 12, 6); for (let j = 0; j < 5; j++) { const t = .4 + j * .13, p = at(t), g = a + (j % 2 ? 1 : -1) * .8; leaf(F, [p, p.clone().add(V(Math.sin(g) * .05, Math.cos(g) * .05, .02)), p.clone().add(V(Math.sin(g) * .105, Math.cos(g) * .105, 0))], v => .026 * Math.sin((.06 + .94 * v) * Math.PI) + .0005, AURA, C, { seg: 7 }); } const e = at(1.03); F.ball([e.x, e.y, e.z], [.024, .034, .024], LIGHT, C, { seg: 10, rot: [0, 0, -a] }); } }],
];
const GO: THREE.BufferGeometry[] = []; const G: THREE.BufferGeometry[] = [];
export const LICH_ORNS = ORN.length;
export function lichGeoOf(o: number): THREE.BufferGeometry { if (GO[o]) return GO[o]; const F = new Forge(.7); ORN[o][0](F); ORN[o][1](F); return GO[o] = mergeGeometries([G[ORN[o][0] === mask ? 0 : 1] ??= body(ORN[o][0] !== mask), F.done()])!; }
export const lichBase = () => rigOf(lichGeoOf(0), 'lich');

/** 종마다 속옷·겉옷과 망토·장식 금속·어깨판·빛 색과 관·등 장식(hair 는 안 씀) */
const K = (robe: number, band: number, trim: number, plate: number, glow: number, orn: number): QueenSkin => ({ robe, band, trim, plate, hair: 0, glow, orn });
const SKIN: Record<string, QueenSkin> = {
  lich: K(0x6c5a8c, 0x463a60, 0xa09888, 0x787088, 0xb48aff, 0), halv: K(0x7c98b4, 0x2c4868, 0xb8c8d8, 0x7088a0, 0x9fe0ff, 1), orden: K(0x94583a, 0x5c3420, 0xb87840, 0x6c5444, 0xff9850, 2), velas: K(0x7484a0, 0x364460, 0xa0acbc, 0x485468, 0xa8c8f8, 3),
  riel: K(0xe0d0a8, 0x9c4c2c, 0xe0b050, 0xc8b080, 0xffd070, 4), seraph: K(0xe4e0d0, 0x5c6c9c, 0xe0c878, 0xd0ccc0, 0xfff0b0, 5), kairen: K(0x94262c, 0x641820, 0xe0b448, 0x88683c, 0xffd890, 6), orwin: K(0x6c8c4c, 0x2c4424, 0x8c6c40, 0x5c6c44, 0xc0ff88, 7),
};
export function lichOf(key: string, d: { col: string; tint?: number }): QueenSkin {
  if (SKIN[key]) return SKIN[key]; const h = { h: 0, s: 0, l: 0 }; new THREE.Color(d.tint ?? d.col).getHSL(h); const c = (s: number, l: number) => new THREE.Color().setHSL(h.h, h.s * s, l).getHex();
  return K(c(.4, .32), c(.4, .16), 0x9c9080, c(.25, .35), c(1, .75), 0);
}
