// 여왕(3D v72, 코드로 만든 몬스터 6호): 백자 가면, 긴 머리, 높이 선 부채 깃, 판금 조끼, 앞이 갈라진 겹치마와 끌리는 자락. 땅 위에 떠 있어 다리는 없음.
// 이 몸을 쓰는 9종(defs sh:'queen')은 모두 장 보스라 빛깔뿐 아니라 등 장식도 하나씩 다름(orn). 뼈대는 코드 기사와 같아(KBONES) 마법 동작을 옮겨 입힘.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { chain, NOISE, BUMP } from './see3d.ts';
import { Forge, J, rigOf, sm, bell, type Mt, type W } from './knight3d.ts';
import { glove } from './priest3d.ts';

/** 종류: 0 장식 금속, 2 치마 천(aQ.y = 단까지 m), 3 가면, 4 머리카락, 5 어둠, 6 앞자락·깃(aQ = 가로 -1~1, 세로 m), 7 판금, 8 빛, 9 빛나는 장식(aQ = 가로 -1~1, 뿌리 0 → 끝 1), 10 뼈(리치). 리치(lich3d)도 같은 재질을 씀 */
export const TRIM: Mt = [0xffffff, .5, .36, 0], ROBE: Mt = [0xffffff, 0, .8, 2], MASK: Mt = [0xe6e0d6, .05, .3, 3], HAIR: Mt = [0xffffff, .1, .5, 4], VOID: Mt = [0x030304, 0, 1, 5], BAND: Mt = [0xffffff, 0, .7, 6], PLATE: Mt = [0xffffff, .35, .36, 7], LIGHT: Mt = [0xffffff, 0, .4, 8], AURA: Mt = [0xffffff, 0, .5, 9];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), H: W = [['head', 1]], C: W = [['chest', 1]], Z = V(0, 0, 1);
/** 납작한 잎·깃·살: 길 P 를 따라 폭 w(v). n 은 넓은 면이 보는 쪽 */
export function leaf(F: Forge, P: THREE.Vector3[], w: (v: number) => number, m: Mt, b: W, o: { n?: THREE.Vector3; seg?: number; ridge?: number; sway?: number; nu?: number } = {}) {
  const c = new THREE.CatmullRomCurve3(P), n = o.n ?? Z;
  F.grid((u, v) => { const t = c.getTangentAt(v), s = t.clone().cross(n).normalize(), x = u * 2 - 1, q = w(v); return c.getPointAt(v).addScaledVector(s, x * q).addScaledVector(n, (o.ridge ?? .3) * q * (1 - x * x)); }, o.nu ?? 4, o.seg ?? 10, false, m, b, { q: (u, v) => [u * 2 - 1, v], out: n, sway: o.sway ? (_u, v) => o.sway! * v * v : undefined });
}
export const ring = (F: Forge, c: THREE.Vector3, r: number, t: number, b: W, rx = 0, ry = 0, m = TRIM, seg = 48) => { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0)); F.tube(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2; return V(Math.sin(a) * r, Math.cos(a) * r, 0).applyQuaternion(q).add(c); }), () => t, m, b, seg, 6, true); };

function body() {
  const F = new Forge(.62), HC: W = p => { const t = sm(1.55, 1.86, p.y); return [['head', t], ['chest', 1 - t]]; };
  const HW: W = p => { const t = sm(1.66, 1.88, p.y), h = 1 - sm(1.12, 1.6, p.y); return [['head', t], ['chest', (1 - t) * (1 - h)], ['hips', (1 - t) * h]]; };   // 긴 머리: 끝은 허리를 따라가 몸을 숙여도 등에 늘어짐
  // 얼굴 가면: 갸름한 턱, 오뚝한 콧날, 눈꼬리가 올라간 눈틈
  F.ball([0, 1.9, .016], [.078, .12, .094], MASK, H, { seg: 28, f: d => 1 + .13 * bell(d.x, 0, .1) * bell(d.y, -.1, .2) * sm(.5, 1, d.z) + .035 * bell(d.y, .22, .1) * sm(.4, 1, d.z) - .06 * bell(Math.abs(d.x), .4, .18) * bell(d.y, .06, .12) * sm(.4, .9, d.z) + .03 * bell(Math.abs(d.x), .5, .2) * bell(d.y, -.22, .16) * sm(.3, .8, d.z) - .16 * sm(-.3, -1, d.y) * (1 - .4 * bell(d.x, 0, .3)) });
  for (const k of [1, -1]) { F.ball([k * .033, 1.91, .0955], [.0215, .0062, .01], LIGHT, H, { seg: 10, rot: [0, k * .35, k * .24] }); leaf(F, [V(k * .012, 1.924, .112), V(k * .036, 1.933, .106), V(k * .06, 1.938, .086)], v => .0035 * (1 - v * .7), TRIM, H, { seg: 6, nu: 2 }); }
  F.ball([0, 1.838, .1], [.0165, .0055, .008], BAND, H, { seg: 8 });
  // 머리카락: 정수리에서 갈라져 뒤로 넘기고, 긴 가닥이 허리까지
  F.grid((u, v) => { const a = .62 + (Math.PI * 2 - 1.24) * u, t = v * 2.05, r = Math.sin(Math.min(t, 1.75)); return V(Math.sin(a) * .1 * r, 1.905 + Math.cos(t) * .134, Math.cos(a) * .118 * r - .008); }, 36, 12, false, HAIR, H, { q: (u, v) => [u * 14, v] });
  F.grid((u, v) => { const a = (u - .5) * 1.5, t = .12 + v * .95; return V(Math.sin(a) * .1 * Math.sin(t), 1.905 + Math.cos(t) * .136, Math.cos(a) * .116 * Math.sin(t) - .006); }, 14, 5, false, HAIR, H, { q: (u, v) => [u * 5, v] });
  for (let g = 0; g < 2; g++) for (let i = 0; i < 9 - g; i++) { const x = (i - 4 + g * .5) / 4, L = 1 - .2 * x * x + g * .12, z = g * -.014; F.tube([V(x * .078, 1.97 - .05 * x * x, -.07 + .05 * Math.abs(x)), V(x * .11, 1.83, -.115 + .06 * x * x + z), V(x * .14, 1.68, -.19 + .04 * x * x + z), V(x * .15, 1.68 - .28 * L, -.215 + .03 * x * x + z), V(x * .145 + Math.sin(i * 1.9 + g) * .02, 1.68 - .62 * L, -.25 + z)], u => .036 * (1 - .8 * u ** 4) * (.75 + .25 * Math.min(1, u * 6)), HAIR, HW, 12, 7, false, .55); }
  for (const k of [1, -1]) F.tube([V(k * .062, 1.975, .062), V(k * .098, 1.9, .058), V(k * .11, 1.79, .085), V(k * .125, 1.66, .155), V(k * .11, 1.52, .175), V(k * .12, 1.42, .165)], u => .018 * (1 - .85 * u * u), HAIR, HW, 16, 6);
  // 관: 이마띠와 가는 살, 가운데 보석
  F.turn(V(0, 1.965, -.002), V(0, 2.1, -.006), [[0, .1], [.003, .106], [.016, .108], [.02, .1]], TRIM, H, { k: 1.12, seg: 36 }); F.ball([0, 1.965, .118], [.012, .021, .008], LIGHT, H, { seg: 10 });
  for (let i = 0; i < 9; i++) { const a = (i - 4) * .3, h = [.15, .075, .11, .06, .085][Math.abs(i - 4)], p = V(Math.sin(a) * .106, 1.978, Math.cos(a) * .119 - .004), n = V(Math.sin(a), 0, Math.cos(a)); leaf(F, [p, p.clone().add(V(0, h * .5, 0)).addScaledVector(n, .006), p.clone().add(V(0, h, 0)).addScaledVector(n, .03)], v => .0135 * (1 - v) ** .8 * (1 + .5 * bell(v, .3, .15)), TRIM, H, { n, seg: 7 }); if (i % 2 === 0) F.ball([p.x + n.x * .008, 1.99, p.z + n.z * .008], [.0065, .0085, .0065], LIGHT, H, { seg: 6 }); }
  // 목, 목걸이 판
  F.turn(V(0, 1.7, -.004), V(0, 1.9, .002), [[0, .05], [.05, .046], [.1, .044], [.17, .046]], MASK, HC, { k: 1.02, seg: 24 }); F.turn(V(0, 1.735, 0), V(0, 1.84, 0), [[-.012, .118], [.0, .112], [.014, .088], [.03, .066], [.05, .057], [.054, .044]], TRIM, C, { k: .98, seg: 44 });
  // 판금 조끼: 가운데 능선, 허리로 조임. 허리 아래는 뾰족한 치마판
  const torso: W = p => { const c = sm(1.42, 1.6, p.y), h = 1 - sm(1.3, 1.44, p.y); return [['chest', c], ['hips', h], ['spine', Math.max(0, 1 - c - h)]]; };
  F.turn(V(0, 0, 0), V(0, 1, 0), [[1.3, .142], [1.34, .131], [1.39, .124], [1.44, .129], [1.5, .147], [1.56, .165], [1.61, .174], [1.66, .172], [1.7, .16], [1.735, .132], [1.755, .09]], PLATE, torso, { k: .78, seg: 44, f: (th, y) => 1 + .05 * bell(th, 0, .1) * sm(1.36, 1.5, y) * sm(1.72, 1.64, y) + .06 * (bell(th, .6, .4) + bell(th, -.6, .4)) * bell(y, 1.6, .07) });
  for (const k of [1, -1]) { F.tube([V(k * .02, 1.33, .118), V(k * .06, 1.45, .112), V(k * .125, 1.57, .128), V(k * .15, 1.68, .09)], () => .005, TRIM, torso, 14, 5); }
  F.ball([0, 1.565, .147], [.021, .032, .013], LIGHT, C, { seg: 12 }); ring(F, V(0, 1.565, .146), .031, .0042, C, -.08, 0, TRIM, 24);
  F.turn(V(0, 1.296, 0), V(0, 1.4, 0), [[0, .15], [.004, .163], [.02, .166], [.044, .156], [.05, .12]], TRIM, [['hips', .8], ['spine', .2]], { k: .84, seg: 36 }); F.ball([0, 1.32, .142], [.02, .024, .01], LIGHT, [['hips', .8], ['spine', .2]], { seg: 10 });
  // 치마: 안치마(앞이 보임)와 앞이 갈라진 겉치마, 뒤로 끌리는 자락
  const bw: W = p => { const h = 1 - sm(1.28, 1.42, p.y), t = h * .16 * sm(1.15, .45, p.y), l = sm(-.2, .2, p.x); return [['hips', h - t], ['spine', 1 - h], ['thighL', t * l], ['thighR', t * (1 - l)]]; }, LEN = 1.36;
  const skirt = (s: number, n: number, ph: number, tr: number) => (a: number, v: number) => { const r = (.114 + .133 * sm(0, .28, v) + .06 * v + .24 * v ** 2.6) * s, fo = 1 + (.012 + .075 * v) * Math.sin(a * n + ph) + .03 * v * Math.sin(a * 3 + ph), b = Math.max(0, -Math.cos(a)); return V(Math.sin(a) * r * fo, 1.335 - v * LEN, Math.cos(a) * r * fo * (.82 + .1 * v) - tr * b * v ** 3); };
  const inn = skirt(1, 12, 0, .16), out = skirt(1.1, 9, .8, .42);
  F.grid((u, v) => inn((u - .5) * 2.9, v), 54, 24, false, ROBE, bw, { q: (u, v) => [u * 6, (1 - v) * LEN], sway: (_u, v) => .28 * sm(.35, 1, v), shade: (u, v) => .62 + .38 * (.5 + .5 * Math.sin((u - .5) * 34.8)) - .2 * bell(v, 0, .2), out: Z });   // 겉치마가 덮는 뒤쪽은 만들지 않음
  F.grid((u, v) => { const op = .3 + .62 * v ** .8; return out(op + (Math.PI * 2 - op * 2) * u, v * .985); }, 88, 24, false, BAND, bw, { q: (u, v) => [(u * 2 - 1), (1 - v) * LEN + 1], sway: (_u, v) => .34 * sm(.35, 1, v), shade: (u, v) => .7 + .3 * (.5 + .5 * Math.sin((.3 + .62 * v + (Math.PI * 2 - .6 - 1.24 * v) * u) * 9 + .8)) - .25 * bell(v, 0, .12) });
  // 앞자락: 치마 위로 내려온 무늬 띠
  F.grid((u, v) => { const a = (u - .5) * (.62 - .12 * v) * (1 - .35 * sm(.2, .6, v) + .1 * v), t = .02 + v * .8; return inn(a, t).add(V(0, 0, .02 + .012 * v)); }, 8, 16, false, BAND, bw, { q: (u, v) => [u * 2 - 1, (1 - v) * .8 * LEN], sway: (_u, v) => .28 * sm(.35, 1, .8 * v), out: Z });
  // 골반 치마판: 옆으로 겹친 꽃잎 셋씩
  for (const k of [1, -1]) for (let i = 0; i < 3; i++) { const a = k * (.5 + i * .68), n = V(Math.sin(a), 0, Math.cos(a)), p = (v: number) => out(a, v).addScaledVector(n, .02 + i * .004); leaf(F, [p(0), p(.12), p(.25), p(.36 - i * .03)], v => .085 * Math.sin(Math.min(1, .3 + v * .7) * Math.PI) ** .7 * (1 - v * .35) + .002, PLATE, bw, { n, ridge: .22, nu: 6 }); }
  // 높이 선 깃: 뒤통수를 감싼 부채
  const fan = (a: number, v: number) => { const h = .3 * (1 - .5 * Math.abs(a / 1.8) ** 2.2) * (1 + .1 * Math.cos(a * 9)), r = .115 + .2 * v ** 1.15; return V(Math.sin(a) * r * 1.08, 1.745 + h * v - .035 * Math.cos(a) * (1 - v), -Math.cos(a) * r * .8 - .02); };
  F.grid((u, v) => fan((u - .5) * 3.6, v), 54, 8, false, BAND, C, { q: (u, v) => [((u * 9) % 1) * 2 - 1, v * .3 + .02], shade: (_u, v) => .55 + .45 * v, out: V(0, .2, 1) }); F.tube(Array.from({ length: 28 }, (_, i) => fan((i / 27 - .5) * 3.6, 1)), () => .0065, TRIM, C, 72, 5); for (let i = 0; i <= 9; i++) { const a = (i / 9 - .5) * 3.6; F.tube([fan(a, 0), fan(a, .5), fan(a, 1)], u => .006 * (1 - .4 * u), TRIM, C, 5, 4); }
  for (const k of [1, -1]) {
    const s = k > 0 ? 'L' : 'R', ua = J['uarm' + s], fa = J['farm' + s], ha = J['hand' + s], uw: W = p => { const t = .75 * sm(.16, .29, Math.abs(p.x)); return [['uarm' + s, t], ['chest', 1 - t]]; };
    // 어깨: 겹친 꽃잎 판 셋과 뾰족한 끝
    const sc = V(k * .245, 1.7, 0); F.ball([sc.x, sc.y, sc.z], [.088, .08, .088], PLATE, uw, { seg: 18 });
    for (let i = 0; i < 3; i++) for (const z of i ? [-1, 1] : [0]) { const dz = z * .055 * i, e = .16 - i * .022; leaf(F, [V(k * .17, 1.765 - i * .012, dz * .6), V(k * .245, 1.8 - i * .022, dz), V(k * (.245 + e * .62), 1.775 - i * .035, dz * 1.35), V(k * (.245 + e), 1.79 - i * .055, dz * 1.6)], v => .058 * Math.sin((.22 + v * .78) * Math.PI) ** .8 + .001, i % 2 ? TRIM : PLATE, uw, { n: V(k * .35, 1, z * .5).normalize(), ridge: .5, nu: 6 }); }
    // 붙는 소매 + 팔꿈치부터 길게 흘러내린 덧소매
    const d = ha.clone().sub(fa).normalize(), sw: W = p => { const e = sm(1.56, 1.39, p.y); return [['uarm' + s, 1 - e], ['farm' + s, e]]; };
    F.tube([V(k * .25, 1.72, 0), ua.clone().lerp(fa, .5), fa.clone(), ha.clone().addScaledVector(d, -.01)], u => .058 - .025 * u, PLATE, sw, 14, 12);
    for (const t of [.18, .55, .92]) { const c = fa.clone().lerp(ha, t); F.turn(c.clone().addScaledVector(d, -.008), c.clone().addScaledVector(d, .008), [[0, .046 - .009 * t], [.003, .05 - .009 * t], [.013, .05 - .009 * t], [.016, .046 - .009 * t]], TRIM, [['farm' + s, 1]], { seg: 14 }); }
    F.grid((u, v) => { const a = (u - .5) * 4.4 + Math.PI, c = fa.clone().addScaledVector(d, -.03 + .2 * v * (1 - Math.max(0, -Math.cos(a)) * .3)), b = Math.max(0, -Math.cos(a)), r = .054 + .06 * v; return V(c.x + Math.sin(a) * r + k * .05 * v * b, c.y - .52 * v ** 1.3 * b ** 1.5, c.z + Math.cos(a) * r - .13 * v * b); }, 24, 12, false, ROBE, [['farm' + s, 1]], { q: (u, v) => [u * 3, (1 - v) * .6], sway: (_u, v) => .16 * v * v, shade: (u, v) => .7 + .3 * Math.cos((u - .5) * 24) * v });
    glove(F, k, PLATE);
    for (let i = 0; i < 4; i++) { const a = ha.clone().add(V((i - 1.5) * .0195, 0, .034)).addScaledVector(d, .08 + .066 * [.85, 1, .95, .78][k > 0 ? i : 3 - i]); F.tube([a, a.clone().add(V(0, 0, .012)).addScaledVector(d, .022), a.clone().add(V(0, 0, .034)).addScaledVector(d, .04)], u => .0068 * (1 - .92 * u), TRIM, [['hand' + s, 1]], 4, 5); }
  }
  return F.done();
}

/** 등 장식 9가지: 0 산호, 1 별, 2 불꽃 날개, 3 해, 4 고리, 5 뿌리와 뿔가지, 6 폭풍 소용돌이, 7 번개, 8 깃털 날개 */
const ORN: ((F: Forge) => void)[] = [
  F => { for (let i = 0; i < 9; i++) { const a = (i - 4) * .33, L = .62 - .035 * Math.abs(i - 4) + (i % 2 ? -.12 : 0), b = V(Math.sin(a) * .1, 1.76 + Math.cos(a) * .08, -.2), at = (t: number, o = 0) => b.clone().add(V(Math.sin(a + o + .1 * Math.sin(t * 5 + i)) * L * t, Math.cos(a + o) * L * t, -.03 * t));
      F.tube([at(0), at(.35), at(.7), at(1)], u => .022 * (1 - .72 * u), AURA, C, 12, 7); F.ball([at(1).x, at(1).y, at(1).z], [.012, .012, .012], LIGHT, C, { seg: 8 });
      for (const [t, k] of [[.42, 1], [.6, -1], [.76, 1]]) { const p = at(t), g = a + k * .75, q = L * (.34 - .16 * t); F.tube([p, p.clone().add(V(Math.sin(g) * q * .55, Math.cos(g) * q * .55, .01)), p.clone().add(V(Math.sin(g - k * .3) * q, Math.cos(g - k * .3) * q, .02))], u => .0125 * (1 - .6 * u), AURA, C, 6, 6); } } },
  F => { const c = V(0, 1.98, -.2); ring(F, c, .3, .011, C); ring(F, c, .345, .0045, C); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, L = i % 4 === 0 ? .36 : i % 2 ? .1 : .2, d = V(Math.sin(a), Math.cos(a), 0); leaf(F, [c.clone().addScaledVector(d, .27), c.clone().addScaledVector(d, .3 + L * .4), c.clone().addScaledVector(d, .3 + L)], v => (i % 2 ? .012 : .026) * (v < .25 ? .4 + v * 2.4 : (1 - v) / .75) + .0005, i % 2 ? TRIM : AURA, C, { seg: 8 }); if (i % 2 === 0) F.ball([c.x + d.x * .3, c.y + d.y * .3, c.z + .012], [.016, .016, .012], LIGHT, C, { seg: 8 }); }
    for (let i = 0; i < 7; i++) { const a = i * 2.4, r = .5 + .1 * Math.sin(i * 3.1), p = V(Math.sin(a) * r, 1.98 + Math.cos(a) * r * .9, -.2 + .1 * Math.sin(i)); for (const q of [0, 1]) leaf(F, [p.clone().add(q ? V(-.035, 0, 0) : V(0, -.05, 0)), p, p.clone().add(q ? V(.035, 0, 0) : V(0, .05, 0))], v => .008 * Math.sin(v * Math.PI) ** 1.5 + .0004, LIGHT, C, { seg: 6, nu: 2 }); } },
  F => { for (const k of [1, -1]) for (let i = 0; i < 8; i++) { const a = -.35 + i * .205, L = [.95, 1.0, .98, .9, .78, .64, .5, .38][7 - i], r = V(k * .07, 1.62 + .012 * i, -.17 - .006 * i), p = (t: number, w: number) => r.clone().add(V(k * Math.cos(a + w) * L * t, Math.sin(a + w) * L * t, -.12 * t)); leaf(F, [p(0, 0), p(.35, -.22), p(.7, .02), p(1, .34)], v => .075 * (L * .6 + .4) * Math.sin(Math.min(1, .12 + v * .88) * Math.PI) ** .75 + .001, AURA, C, { seg: 14, sway: .14 }); }
    for (let i = 0; i < 7; i++) { const x = (i - 3) / 3, h = .24 - .1 * x * x; leaf(F, [V(x * .08, 2.0, -.05), V(x * .12 + .01, 2.0 + h * .5, -.07), V(x * .13 - .02, 2.0 + h, -.11)], v => .03 * Math.sin((.2 + v * .8) * Math.PI) ** .8 + .001, AURA, H, { seg: 9, sway: .06 }); } },
  F => { const c = V(0, 1.9, -.21); for (const [r, t] of [[.27, .012], [.4, .006]]) ring(F, c, r, t, C, 0, 0, TRIM, 56); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, L = i % 2 ? .16 : .33, d = V(Math.sin(a), Math.cos(a), 0), s = V(Math.cos(a), -Math.sin(a), 0), w = i % 2 ? .035 : 0; if (Math.cos(a) < -.72) continue; leaf(F, [c.clone().addScaledVector(d, .28), c.clone().addScaledVector(d, .29 + L * .35).addScaledVector(s, w), c.clone().addScaledVector(d, .29 + L * .7).addScaledVector(s, -w), c.clone().addScaledVector(d, .29 + L)], v => (i % 2 ? .022 : .034) * (1 - v) ** .8 + .0005, i % 2 ? AURA : TRIM, C, { seg: 10 }); }
    F.grid((u, v) => { const a = u * Math.PI * 2, r = .13 + .135 * v; return V(Math.sin(a) * r, 1.9 + Math.cos(a) * r, -.215); }, 40, 3, false, AURA, C, { q: (_u, v) => [.6, v * .7], out: Z }); },
  F => { const c = V(0, 1.72, -.1); for (const [r, t, rx, ry] of [[.62, .013, .35, .3], [.7, .01, -.45, -.35], [.54, .01, 1.25, .1]]) { ring(F, c, r, t, C, rx, ry, TRIM, 72); const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0)); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + r * 9, p = V(Math.sin(a) * r, Math.cos(a) * r, 0).applyQuaternion(q).add(c); F.ball([p.x, p.y, p.z], [.024, .024, .024], i % 2 ? TRIM : LIGHT, C, { seg: 10 }); } }
    ring(F, V(0, 2.02, -.16), .2, .008, H); ring(F, V(0, 2.02, -.16), .235, .004, H); },
  F => { const br = (P: number[][], r: number, b: W, m = TRIM) => F.tube(P.map(p => V(p[0], p[1], p[2])), u => r * (1 - .85 * u), m, b, 14, 7), lf = (x: number, y: number, z: number, a: number, s: number, b: W) => leaf(F, [V(x, y, z), V(x + Math.sin(a) * s * .5, y + Math.cos(a) * s * .5, z + .015), V(x + Math.sin(a) * s, y + Math.cos(a) * s, z)], v => s * .26 * Math.sin((.06 + .94 * v) * Math.PI) + .0005, AURA, b, { seg: 7 });
    for (const k of [1, -1]) { br([[k * .07, 2.02, 0], [k * .16, 2.13, -.03], [k * .27, 2.2, -.05], [k * .33, 2.35, -.04], [k * .3, 2.52, -.02]], .026, H); br([[k * .17, 2.135, -.03], [k * .19, 2.27, -.02], [k * .15, 2.39, 0]], .016, H); br([[k * .29, 2.23, -.05], [k * .41, 2.29, -.07], [k * .47, 2.42, -.07]], .016, H); br([[k * .325, 2.38, -.04], [k * .25, 2.47, -.02], [k * .22, 2.57, -.01]], .011, H);
      for (const [x, y, a] of [[.3, 2.52, .1], [.47, 2.42, .5], [.15, 2.39, -.4], [.4, 2.3, 1.4], [.22, 2.57, -.2], [.25, 2.19, 2.2], [.34, 2.4, .9]]) lf(k * x, y, -.02, k * a, .1, H);
      for (let i = 0; i < 4; i++) { const y = 1.62 - i * .1, e = .62 - i * .07; br([[k * .05, y, -.17], [k * (.22 + .02 * i), y + .1, -.24], [k * e * .8, y + .02, -.2], [k * e, y + .16 - i * .04, -.12], [k * (e - .06), y + .3 - i * .05, -.08]], .03 - i * .003, C); lf(k * e, y + .16 - i * .04, -.12, k * 1.2, .12, C); lf(k * (e - .06), y + .3 - i * .05, -.08, k * .2, .12, C); } } },
  F => { const c = V(0, 1.95, -.22); for (let j = 0; j < 5; j++) { const a0 = j / 5 * Math.PI * 2, P = Array.from({ length: 9 }, (_, i) => { const t = i / 8, a = a0 + t * 2.5, r = .12 + .5 * t ** 1.1; return c.clone().add(V(Math.sin(a) * r, Math.cos(a) * r * .92, .04 * Math.sin(t * 3 + j))); }); leaf(F, P, v => .058 * Math.sin((.1 + .9 * v) * Math.PI) ** .7 + .001, AURA, C, { seg: 26, ridge: .5 }); }
    F.ball([c.x, c.y, c.z], [.1, .1, .03], VOID, C, { seg: 20 }); ring(F, c.clone().add(V(0, 0, .01)), .105, .01, C, 0, 0, TRIM, 36); ring(F, V(0, 1.95, -.2), .3, .006, C, .2, .15, LIGHT); },
  F => { const c = V(0, 1.86, -.21); for (let i = 0; i < 9; i++) { const a = (i - 4) * .42, L = i % 2 ? .42 : .64, d = V(Math.sin(a), Math.cos(a), 0), s = V(Math.cos(a), -Math.sin(a), 0), k = i < 4 ? -1 : 1, T = [[.12, 0], [.42, .11], [.36, -.03], [.72, .06], [.66, -.05], [1, .02]].map(([t, x]) => c.clone().addScaledVector(d, .1 + L * t).addScaledVector(s, k * x * .9)); for (const [p, q, w] of [[0, 1, .03], [2, 3, .024], [4, 5, .017]]) leaf(F, [T[p], T[p].clone().lerp(T[q], .5), T[q]], v => w * (1 - v * .75), AURA, C, { seg: 4, nu: 2 }); for (const [p, q, w] of [[1, 2, .012], [3, 4, .009]]) leaf(F, [T[p], T[p].clone().lerp(T[q], .5), T[q]], () => w, AURA, C, { seg: 2, nu: 2 }); }
    ring(F, c, .15, .01, C, 0, 0, TRIM, 36); },
  F => { for (const k of [1, -1]) for (let g = 0; g < 3; g++) for (let i = 0; i < 8 - g; i++) { const n = 7 - g, a = -.62 + i / n * 1.75, L = (.5 + .52 * Math.sin((i / n) * 1.35 + .25)) * (1 - g * .27), w0 = .06 + .28 * i / n * (1 - g * .2), r = V(k * (.07 + w0 * .55), 1.6 + w0 * .62, -.17 + g * .018), p = (t: number, b: number) => r.clone().add(V(k * Math.cos(a + b) * L * t, Math.sin(a + b) * L * t, -.1 * t * t)); leaf(F, [p(0, 0), p(.45, .07), p(1, -.06)], v => .05 * (1 - g * .12) * Math.min(1, .35 + v * 3) * (1 - v ** 5) + .0005, g === 2 ? PLATE : AURA, C, { seg: 9, ridge: .22, sway: .03 }); }
    for (const k of [1, -1]) F.tube([V(k * .06, 1.58, -.15), V(k * .16, 1.7, -.17), V(k * .28, 1.86, -.17), V(k * .34, 1.95, -.15)], u => .03 * (1 - .6 * u), TRIM, C, 10, 8); },
];
const GO: THREE.BufferGeometry[] = []; let G: THREE.BufferGeometry | null = null;
export const ORNS = ORN.length;
export function queenGeoOf(o: number): THREE.BufferGeometry { if (GO[o]) return GO[o]; const F = new Forge(.7); ORN[o](F); return GO[o] = mergeGeometries([G ??= body(), F.done()])!; }
export const queenBase = () => rigOf(queenGeoOf(0), 'queen');

/** 종마다 치마·겹치마·장식 금속·판금·머리·빛 색과 등 장식 */
export interface QueenSkin { robe: number; band: number; trim: number; plate: number; hair: number; glow: number; orn: number }
const K = (robe: number, band: number, trim: number, plate: number, hair: number, glow: number, orn: number): QueenSkin => ({ robe, band, trim, plate, hair, glow, orn });
const SKIN: Record<string, QueenSkin> = {
  queen: K(0x2f7486, 0x123848, 0xb8a878, 0x5c8c98, 0x1c4a50, 0x6fe8ff, 0), elion: K(0xd8d0b8, 0x26306c, 0xd8b050, 0xb8b4b0, 0xe8dcb0, 0xfff0a8, 1), ashara: K(0x8c2414, 0x2c100c, 0xc88030, 0x5a2a20, 0xb83c14, 0xff8a30, 2),
  solen: K(0xe0b048, 0x7a1c1c, 0xf0c050, 0xc89838, 0xf0d890, 0xffd050, 3), noera: K(0x98a8c4, 0x3c3464, 0xc8d0dc, 0x8894ac, 0xd8dce8, 0xc8e0ff, 4), veyra: K(0x5c7c3c, 0x3a2a18, 0x7c5c38, 0x54603c, 0x6c4a28, 0xc8ff80, 5),
  tesra: K(0x44546c, 0x181c2c, 0x98a4b8, 0x4c586c, 0xb0bccc, 0x90b8ff, 6), urva: K(0x4c4470, 0x1c1830, 0xd8b840, 0x585068, 0x2c2440, 0xfff070, 7), arven: K(0xb0d0e4, 0x3c78a8, 0xd8c890, 0xc0d0d8, 0xe0ecf0, 0xa8e8ff, 8),
};
export function queenOf(key: string, d: { col: string; tint?: number }): QueenSkin {
  if (SKIN[key]) return SKIN[key]; const h = { h: 0, s: 0, l: 0 }; new THREE.Color(d.tint ?? d.col).getHSL(h); const c = (s: number, l: number) => new THREE.Color().setHSL(h.h, h.s * s, l).getHex();
  return K(c(.5, .4), c(.4, .14), 0xb89850, c(.25, .45), c(.4, .25), c(1, .75), 1);
}
export type QueenU = { uCl: { value: THREE.Color }; uBa: { value: THREE.Color }; uTr: { value: THREE.Color }; uPl: { value: THREE.Color }; uHa: { value: THREE.Color }; uGl: { value: THREE.Color }; uPt: { value: number } };
/** 재질: 치마(단으로 갈수록 빛가루), 겹치마·깃(금실 무늬), 백자 가면, 머리결, 판금, 빛나는 장식 */
export function queenSkin(m: THREE.MeshStandardMaterial): QueenU {
  const n = () => ({ value: new THREE.Color() }), u: QueenU = { uCl: n(), uBa: n(), uTr: n(), uPl: n(), uHa: n(), uGl: n(), uPt: { value: 0 } };
  chain(m, 'queen', s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC; attribute vec4 aM; attribute vec2 aQ; varying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; uniform float uPt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vC = aC; vM = aM; vQ = aQ; vLo = position;').replace('#include <skinning_vertex>', '#include <skinning_vertex>\n  if (aM.w > .002) transformed += aM.w * vec3(sin(uPt * 1.3 + position.y * 4. + position.x * 5.) * .06, 0., sin(uPt * 1.6 + position.y * 5. + position.x * 6.) * .07);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; uniform vec3 uCl, uBa, uTr, uPl, uHa, uGl; uniform float uPt; vec3 kE = vec3(0.); float gH, kMe, kRo;' + NOISE)
      .replace('#include <map_fragment>', `
  { vec3 p = vLo; float px = length(fwidth(p)), fm = 1. - smoothstep(.005, .018, px), k = floor(vM.z + .5), gd = 0.; vec3 c = vC; kMe = vM.x; kRo = vM.y; gH = 0.;
    bool bk = !gl_FrontFacing && (abs(k - 2.) < .5 || abs(k - 6.) < .5); float a = bk ? .5 : n3(p * 6.), g = fm > .05 && !bk ? mix(.5, n3(p * 23.), fm) : .5;
    if (bk) c *= k < 3. ? uCl * .3 : uCl * .24; else
    if (k < .5) { c *= uTr * (.7 + a * .3 + g * .3); kRo += (1. - g) * .14; }
    else if (k < 2.5) { float h = smoothstep(.75, .0, vQ.y); c *= uCl * (.72 + a * .4 + (g - .5) * .16); c = mix(c, c * .35 + uBa * .35, h * .75);
      float sp = 0.; if (h > .02) { sp = smoothstep(.79, .87, n3(p * 44. + 9.)) * .55; if (fm > .05) sp += smoothstep(.8, .87, n3(p * 88.)) * fm; } kE = uGl * uGl * sp * h * (.5 + .4 * sin(uPt * 2. + p.x * 30. + p.y * 17.));
      gd = smoothstep(.02 + px, .02 - px, vQ.y) + (1. - smoothstep(.0035, .0035 + px * 1.5, abs(vQ.y - .04))); gH = (g - .5) * .0015 * fm; }
    else if (k < 3.5) { c *= .86 + a * .16; float cr = fm > .05 ? (1. - smoothstep(.0, .008 + px * 4., abs(n3(p * 12. + 7.) - .5))) * smoothstep(.62, .72, n3(p * 5. + 20.)) * fm : 0.; c = mix(c, uTr * .8, cr * .8); }
    else if (k < 4.5) { float st = n3(vec3(vQ.x * 9. + p.x * 60., p.y * 5., p.z * 40.)); c *= uHa * (.55 + st * .85); kRo = .35 + st * .25; gH = (st - .5) * .002 * fm; }
    else if (k > 5.5 && k < 6.5) { c *= uBa * (.8 + a * .4 + (g - .5) * .2); float x = abs(vQ.x), fr = step(vQ.y, .999), dg = .5 + .5 * smoothstep(1.7, 1., vQ.y); if (fr > .5) { float y = abs(fract(vQ.y / .11) - .5) * .11, di = x * .045 + y; gd = smoothstep(.86 - px * 14., .86 + px * 14., x) * step(x, 1.01) + smoothstep(.02 + px, .02 - px, di) * smoothstep(.009 - px, .009 + px, di) + smoothstep(.012 + px, .012 - px, vQ.y); }
      else { float y = vQ.y - 1., w = abs(sin(vQ.x * 26.)) * .05; gd = smoothstep(.022 + px, .022 - px, y) + (1. - smoothstep(.0035, .0035 + px * 1.5, abs(y - .075 - w))) + (1. - smoothstep(.003, .003 + px * 1.5, abs(y - .1 - w))) * .7; gd += smoothstep(.972 - px, .972 + px, x); float h = smoothstep(.7, .1, y); if (h > .02 && fm > .05) kE = uGl * uGl * smoothstep(.8, .87, n3(p * 80. + 5.)) * fm * h * .55; }
      gH = (g - .5) * .003 * fm; }
    else if (k > 6.5 && k < 7.5) { c *= uPl * (1.05 + a * .4 + g * .2); kRo += (.5 - g) * .16; float cr = fm > .05 && a > .5 ? (1. - smoothstep(.0, .012 + px * 5., abs(n3(p * 15.) - .5))) * smoothstep(.5, .65, a) * fm : 0.; c = mix(c, uTr, cr * .55); gH = cr * .0012; }
    else if (k > 7.5 && k < 8.5) { c = vec3(0.); kE = uGl * sqrt(uGl) * (1.1 + .2 * sin(uPt * 2.4)); }
    else if (k > 9.5) { float st = smoothstep(.35, .8, a), cr = fm > .05 ? (1. - smoothstep(.0, .014 + px * 5., abs(n3(p * 17. + 3.) - .5))) * smoothstep(.5, .66, n3(p * 6. + 11.)) * fm : 0.; c *= mix(vec3(1.), vec3(.62, .5, .36), st * .8) * (.82 + g * .36) * (1. - cr * .7); gH = (g - .5) * .003 * fm - cr * .002; if (vM.y < .2) { float gf = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); c = mix(c, vC * uGl * .5, .6); kE = uGl * (.1 + .75 * gf * gf); } }   // 거칢 .2 아래는 유리 뼈(유리 해골)
    else if (k > 8.5) { float t = clamp(vQ.y, 0., 1.), e = abs(vQ.x), f = n3(vec3(p.xy * 9., uPt * .5)); c = mix(uTr * .55, uGl * .6, t * .7) * (.7 + g * .5); kE = uGl * sqrt(uGl) * (.12 + .5 * t * t + .4 * smoothstep(.55, 1., e) * (1. - t * .4) + .25 * smoothstep(.12, .0, e)) * (.65 + .6 * f); kRo = .45; }
    gd = clamp(gd, 0., 1.); c = mix(c, uTr * (.6 + g * .5), gd); kMe = mix(kMe, .65, gd); kRo = mix(kRo, .4, gd); gH += gd * .0015 * fm;
    diffuseColor.rgb *= c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = min(1., kRo);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kMe;').replace('#include <normal_fragment_maps>', BUMP)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += kE + uGl * step(1.5, vM.z) * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.) * .14;');
  });
  return u;
}
