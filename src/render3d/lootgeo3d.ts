// 바닥 전리품 모양(195, 사용자 12-25 "1·2번만 먼저"): 납작한 그림판 대신 진짜 모양. 물건마다 따로 만들지 않고 종류별 모양에 색(IT.col)을 입힘.
// 무기는 손에 드는 것과 같은 모양(sword3d·stick3d·mx3d), 갑옷은 입는 몸에서 몸통과 어깨만 떼어 냄(armor3d·leather3d). 로브·물약·두루마리·반지·목걸이·금화는 여기서 지음.
// 열쇠(lootKey)가 같으면 같은 모양을 나눠 씀. 짓는 일은 별도 스레드(geo.worker)에서 → 떨어지는 순간 화면이 멈추지 않음.
import * as THREE from 'three';
import { IT } from '../data/defs.ts';
import { DEPTH } from '../data/balance.ts';
import { SOUL } from '../data/soul.ts';
import { Kit } from './hallgeo3d.ts';
import { V, coin, itemGeos, ring as hoop } from './depthgeo3d.ts';
import { ocoin } from './tombgeo3d.ts';
import { gem, soulGeo } from './soul3d.ts';
import { swordGeoOf } from './sword3d.ts';
import { bladeKind, bowArt, staffArt, staffGem, staffKind } from './mx3d.ts';
import { BOSS_STICK, bossBow, bossStaff, dressStick, gemTone, taper, type SM } from './stick3d.ts';
import { lootBody, type ArmorLook } from './armor3d.ts';
import { CLOTH, CLOTH_OWN, OUTFITS, outfitGeo, type Anchors } from './outfit3d.ts';
import { clusterIndex } from './lowdraw.ts';
import { Forge, BI, sm, type Mt, type W } from './knight3d.ts';

type G = THREE.BufferGeometry;
const PI = Math.PI, C = (h: number, k = 1) => new THREE.Color(h).multiplyScalar(k), hex = (s: string) => new THREE.Color(s).getHex();
const WOOD = 1, METAL = 2, GLOW = 3, PAPER = 6, GLASS = 7;

// ── 열쇠
const POT: Record<string, string> = { red: 'round', blue: 'round', calm: 'round', haste: 'tall', haste2: 'tall', dew: 'drop', fury: 'horn', blood: 'royal' };
const SCR: Record<string, string> = { ret: 'roll', poly: 'roll2', sw: 'sword', sa: 'shield', bsw: 'swordB', bsa: 'shieldB', gsw: 'swordG', gsa: 'shieldG', tpt: 'roll2' };
/** 반지·목걸이의 쇠: 따뜻한 색은 금, 어두운 보라·파랑은 검은 쇠, 나머지는 은 */
const metalOf = (c: string) => { const q = new THREE.Color(c), hi = Math.max(q.r, q.g, q.b), lo = Math.min(q.r, q.g, q.b); return q.r > q.b * 1.35 ? 'g' : (hi - lo) / hi > .5 ? 'd' : 's'; };
/** 떨어진 것 → 모양 열쇠. 같은 물건도 직업에 따라 칼·활·지팡이, 갑옷·경갑·로브(가방 그림과 같게) */
export function lootKey(l: { id?: string; gold?: number }, cls: string): string {
  const id = l.id; if (!id) return 'gold:' + ((l.gold ?? 0) < 300 ? 0 : (l.gold ?? 0) < 2000 ? 1 : 2);
  if (id.startsWith('soul')) return 'soul:' + id.slice(4); if (id === 'sshard' || id === 'dkey' || id === 'vscale' || id === 'ocoin' || DEPTH.relic.includes(id)) return 'item:' + id;
  if (POT[id]) return 'pot:' + POT[id]; if (SCR[id]) return 'scr:' + SCR[id]; const it = IT[id]; if (!it) return 'pot:round';
  if (it.k === 'ring' || it.k === 'neck') return `${it.k}:${metalOf(it.col)}${(+id.replace(/\D/g, '') || 0) % 3}`;
  if (it.k === 'wep') return cls === 'archer' ? 'bow:' + staffKind(id) : cls === 'mage' ? 'stf:' + (BOSS_STICK[id] ? id : staffKind(id)) : 'swd:' + id;
  return it.k === 'arm' ? (cls === 'archer' ? 'lite:' : cls === 'mage' ? 'robe:' : 'plt:') + id : 'pot:round';
}
export type Pose = 'lie' | 'stand' | 'lean' | 'flat' | 'spin';
/** 놓이는 모습: 눕기(무기)·서기(갑옷·물약)·기대기(두루마리·장신구)·깔리기(금화)·떠서 돌기(유물·영혼석, 예전 그대로) */
export const poseOf = (key: string): Pose => { const k = key.slice(0, key.indexOf(':')); return k === 'swd' || k === 'bow' || k === 'stf' ? 'lie' : k === 'gold' ? 'flat' : k === 'soul' || k === 'item' ? 'spin' : k === 'ring' || k === 'neck' || k === 'scr' ? 'lean' : 'stand'; };
/** 재질: 세간 재질(hall, 색은 자리마다) 또는 장비 재질(knight, 색은 꼭짓점에) */
export const skinOf = (key: string): 'hall' | 'knight' => /^(swd|bow|stf|plt|lite|robe):/.test(key) ? 'knight' : 'hall';
/** 물약 속과 끈의 색: 가방 그림에 맞춤(IT.col 은 글자색이라 옅음) */
const TINT: Record<string, string> = { red: '#e01c1c', blue: '#1c60f0', haste: '#3a9c8c', haste2: '#14645c', fury: '#ff5a14', dew: '#28c84c', blood: '#b00c24', calm: '#8c5cf0', ret: '#c01c1c', poly: '#8c28e0', sw: '#d02020', sa: '#2060d0', bsw: '#ff9010', bsa: '#ff9010', gsw: '#80b0ff', gsa: '#80b0ff' };
/** 자리 색: 물약 속·보석·끈 */
export function tintOf(l: { id?: string }, key: string): number { if (!l.id) return 0xffffff; if (key.startsWith('soul')) return SOUL[key[5] as 'r'].c; const c = new THREE.Color(TINT[l.id] ?? IT[l.id]?.col ?? '#ffffff'); return (key.startsWith('ring') || key.startsWith('neck') ? gemTone(c) : c).getHex(); }

// ── 세간 재질로 짓는 것
/** 물약: 빛나는 물 + 유리 목 + 마개. 병 모양 다섯 가지 */
const BOTTLE: Record<string, { b: [number, number][]; fill: number; neck: number }> = {
  round: { b: [[0, 0], [.075, 0], [.11, .02], [.15, .07], [.166, .13], [.15, .19], [.1, .24], [.055, .265], [.046, .3], [.046, .36]], fill: 5, neck: .046 },
  tall: { b: [[0, 0], [.075, 0], [.1, .015], [.108, .06], [.108, .22], [.1, .27], [.06, .31], [.044, .33], [.042, .36], [.042, .42]], fill: 4, neck: .042 },
  drop: { b: [[0, 0], [.07, 0], [.125, .02], [.155, .07], [.15, .12], [.115, .19], [.075, .26], [.05, .32], [.044, .36], [.05, .41]], fill: 5, neck: .046 },
  horn: { b: [[0, 0], [.09, 0], [.14, .03], [.168, .1], [.16, .17], [.12, .22], [.07, .25], [.05, .27], [.05, .31], [.055, .35]], fill: 4, neck: .05 },
  royal: { b: [[0, .03], [.07, .03], [.12, .06], [.15, .13], [.15, .2], [.12, .25], [.08, .28], [.055, .3], [.05, .33], [.055, .37]], fill: 4, neck: .05 },
};
function potion(k: string) {
  const m = new Kit(), { b, fill, neck } = BOTTLE[k] ?? BOTTLE.round, y1 = b[b.length - 1][1], n = 16, gold = C(0xe0a83c, 1.35), G1 = C(0x7c98a4, .8);
  m.lathe(GLOW, V(0, 0, 0), b.slice(0, fill + 1), n, i => C(0xffffff, .16 + .6 * (i / fill) ** 1.5));
  m.lathe(GLOW, V(0, 0, 0), [[b[fill][0], b[fill][1]], [b[fill][0] * .96, b[fill][1] + .012], [0, b[fill][1] + .012]], n, i => C(0xffffff, i ? 1.15 : 1));   // 물 겉면
  m.lathe(GLASS, V(0, 0, 0), [...b.slice(fill), [neck + .02, y1 + .008], [neck + .02, y1 + .03], [neck - .006, y1 + .036]], n, () => G1);
  m.lathe(WOOD, V(0, y1 + .01, 0), [[neck - .008, 0], [neck - .002, .05], [neck - .012, .072], [0, .074]], 10, () => C(0xb88858));
  for (const [a, y, r] of [[2.15, .6, .03], [2.4, .42, .014]]) { const i = b.findIndex(p => p[1] >= b[fill][1] * y), R = b[Math.max(1, i)][0]; m.blob(PAPER, V(Math.cos(a) * R * .99, b[fill][1] * y, Math.sin(a) * R * .99), V(r * .8, r * 1.5, r * .5), C(0xffffff, 1.5), 7, 5); }   // 유리에 맺힌 빛
  if (k === 'round' || k === 'tall' || k === 'drop') hoop(m, WOOD, V(0, y1 - .035, 0), neck + .008, .009, C(0x8a5a34), 'y', 14);
  if (k === 'horn') { hoop(m, METAL, V(0, .265, 0), .062, .013, gold, 'y', 18); hoop(m, METAL, V(0, .02, 0), .125, .014, gold, 'y', 22); for (const s of [1, -1]) m.pipe(METAL, [V(s * .06, .265, 0), V(s * .13, .29, 0), V(s * .19, .25, 0), V(s * .2, .33, 0)], u => .014 * (1 - .7 * u), gold, 10, 6); }
  if (k === 'royal') { m.lathe(METAL, V(0, 0, 0), [[0, 0], [.1, 0], [.11, .02], [.06, .035], [.09, .06], [.1, .075], [.05, .07]], 16, () => gold); hoop(m, METAL, V(0, .29, 0), .072, .013, gold, 'y', 18); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, d = (r: number, y: number) => V(Math.cos(a) * r, y, Math.sin(a) * r); m.pipe(METAL, [d(.09, .06), d(.158, .13), d(.156, .21), d(.075, .29)], .009, gold, 12, 5); } for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2 + .3; m.pipe(METAL, [V(Math.cos(a) * .06, .4, Math.sin(a) * .06), V(Math.cos(a) * .085, .48, Math.sin(a) * .085)], u => .02 * (1 - .8 * u), gold, 3, 5); } hoop(m, METAL, V(0, .4, 0), .06, .014, gold, 'y', 16); }
  return m.done();
}
/** 앞뒤가 있는 종이 한 장(살짝 배부름). 아래에서 위로 */
function page(m: Kit, w: number, h: number, y0: number, z: (v: number) => number, col: THREE.Color) {
  const nx = 4, ny = 8; for (const s of [1, -1]) m.as(PAPER, 0, () => { const k = m.P.length / 3; for (let i = 0; i <= ny; i++) for (let j = 0; j <= nx; j++) { const v = i / ny, u = j / nx * 2 - 1, dz = (z(Math.min(1, v + .01)) - z(Math.max(0, v - .01))) / (.02 * h); m.vert(V(u * w, y0 + v * h, z(v) - (s < 0 ? .006 : 0)), V(0, -dz * s, s).normalize(), col.clone().multiplyScalar(.82 + .3 * Math.sin(v * PI) - .1 * u * u), 0, 0); } for (let i = 0; i < ny; i++) for (let j = 0; j < nx; j++) { const a = k + i * (nx + 1) + j, b = a + nx + 1; if (s > 0) m.I.push(a, a + 1, b, a + 1, b + 1, b); else m.I.push(a, b, a + 1, a + 1, b, b + 1); } });
}
/** 앞을 보는 납작한 조각(문장): 점들의 가운데에서 부채꼴로 */
function face(m: Kit, L: [number, number][], z: number, col: THREE.Color, dome = .02) { m.as(METAL, 0, () => { const c = L.reduce((a, p) => [a[0] + p[0] / L.length, a[1] + p[1] / L.length], [0, 0]), o = m.vert(V(c[0], c[1], z + dome), V(0, 0, 1), col, 0, 0), r = L.map(([x, y]) => m.vert(V(x, y, z), V((x - c[0]) * 4, (y - c[1]) * 4, 1).normalize(), col.clone().multiplyScalar(.8), 0, 0)); r.forEach((a, i) => m.I.push(o, a, r[(i + 1) % r.length])); }); }
/** 두루마리: 펼쳐져 문장(칼·방패)이 보이는 것과 끈으로 묶인 것 */
function scroll(k: string) {
  const m = new Kit(), star = k.endsWith('G'), holy = k.endsWith('B'), paper = C(star ? 0x34569c : holy ? 0xf6d890 : k.startsWith('roll') ? 0xd8b880 : 0xe8d2a4, 1.12), dark = C(star ? 0x20386c : holy ? 0xc89848 : 0xb0905c), rod = holy ? C(0xe0a83c, 1.3) : star ? C(0xb8c4e0, 1.2) : C(0x6a4428), rk = holy || star ? METAL : WOOD;
  if (k.startsWith('roll')) {   // 말아서 묶은 것: 겉 종이가 한 겹 들떠 있음
    m.pipe(PAPER, [V(-.21, .07, 0), V(0, .07, 0), V(.21, .07, 0)], .068, paper, 6, 14); for (const s of [1, -1]) { m.pipe(PAPER, [V(s * .2, .07, 0), V(s * .228, .07, 0)], .05, dark, 1, 12); m.pipe(PAPER, [V(s * .226, .07, 0), V(s * .24, .07, 0)], u => .03 * (1 - u * .9), paper, 1, 10); m.pipe(PAPER, [V(s * .2, .07, 0), V(s * .212, .07, 0)], .074, dark, 1, 14); }
    page(m, .19, .12, .0, v => .066 + .03 * v, paper); hoop(m, GLOW, V(0, .07, 0), .074, .014, C(0xffffff, .8), 'x', 20); for (const s of [1, -1]) m.pipe(GLOW, [V(.0, .13, .05), V(s * .05, .15, .07), V(s * .08, .1, .1), V(s * .1, .03, .12)], u => .014 * (1 - .4 * u), C(0xffffff, .7), 8, 5); m.blob(GLOW, V(0, .13, .055), V(.028, .02, .022), C(0xffffff, .95), 10, 6);
    if (k === 'roll2') for (const s of [1, -1]) m.pipe(METAL, [V(s * .235, .07, 0), V(s * .29, .07, 0)], u => .022 + .014 * Math.sin(u * PI), C(0xc89048, 1.3), 6, 10);
    return m.done();
  }
  const W = .17, H = .34; page(m, W, H, .05, v => .045 * Math.sin(v * PI) ** .7 * (v < .5 ? 1 : .8), paper);
  for (const [y, r] of [[.04, .042], [H + .06, .046]]) { m.pipe(PAPER, [V(-W - .008, y, 0), V(0, y, 0), V(W + .008, y, 0)], r, paper, 4, 14); for (const s of [1, -1]) { m.pipe(PAPER, [V(s * (W + .006), y, 0), V(s * (W + .012), y, 0)], u => r * (1 - u * .95), dark, 1, 12); m.pipe(rk, [V(s * W, y, 0), V(s * (W + .035), y, 0), V(s * (W + .07), y, 0)], u => .017 + .016 * Math.sin(Math.min(1, u * 1.1) * PI), rod, 8, 9); } }
  const z = .052, mc = holy ? C(0xffc848, 1.5) : star ? C(0xe8f0ff, 1.5) : C(0x4c5868, 1.25), y = .225;
  if (k.startsWith('sword')) { face(m, [[-.02, y - .02], [.02, y - .02], [.02, y + .09], [0, y + .13], [-.02, y + .09]], z, mc, .016); m.box(METAL, 0, V(0, y - .035, z + .006), V(.065, .013, .01), mc, .006); m.pipe(METAL, [V(0, y - .04, z + .006), V(0, y - .1, z + .004)], .012, mc, 2, 7); m.blob(METAL, V(0, y - .115, z + .004), V(.02, .02, .014), mc, 9, 6); }
  else { const L: [number, number][] = [[-.085, y + .085], [0, y + .105], [.085, y + .085], [.08, y - .01], [.05, y - .07], [0, y - .115], [-.05, y - .07], [-.08, y - .01]].reverse() as [number, number][]; face(m, L, z, mc.clone().multiplyScalar(.8), .035); m.pipe(METAL, [...L, L[0]].map(p => V(p[0], p[1], z + .003)), .0095, mc.clone().multiplyScalar(1.25), 32, 5); m.box(METAL, 0, V(0, y, z + .036), V(.007, .075, .005), mc.clone().multiplyScalar(1.3), .003); }
  m.blob(GLOW, V(0, .075, .045), V(.03, .03, .014), C(0xffffff, .85), 12, 7);   // 봉인(아이템 색)
  return m.done();
}
/** 금화 더미: 적음·보통·많음 */
function pile(n: number) { const m = new Kit(), N = [6, 12, 24][n] ?? 6, R = [.13, .19, .25][n] ?? .13, r = .078, g = [0xf0b83c, 0xe0a02c, 0xf8cc58]; for (let i = 0; i < N; i++) { const a = i * 2.399 + n, q = Math.sqrt(i / N), h = (1 - q) * [1.6, 3.2, 5][n], y = .012 + Math.floor(h) * .021 + (h % 1) * .008, t = i % 4 === 3 ? .5 : .12; coin(m, V(Math.cos(a) * q * R, y + (t > .3 ? .02 : 0), Math.sin(a) * q * R), r, t * Math.sin(i * 5.1), t * Math.cos(i * 3.7), g[i % 3]); } const k = m.P.length; for (let i = 0; i < m.C.length && i < k; i++) m.C[i] *= 1.35; return m.done(); }
const MC: Record<string, THREE.Color> = { g: C(0xe0a438, 1.45), s: C(0xc4ccd8, 1.35), d: C(0x8a86a0, 1.3) };
/** 보석 깎기 셋: 달걀꼴·네모·눈꼴 */
const CUT: [[number, number][], number, number][] = [[[[.001, -.05], [.05, -.02], [.056, .01], [.036, .045], [.001, .055]], 9, 1], [[[.001, -.05], [.058, -.02], [.06, .012], [.042, .042], [.001, .046]], 4, 1], [[[.001, -.05], [.044, -.02], [.05, .008], [.03, .044], [.001, .06]], 6, .7]];
function stone(m: Kit, at: THREE.Vector3, cut: number, k: number, rx = 0) { const s = m.P.length / 3, [p, n, f] = CUT[cut]; gem(m, p, n, n === 4 ? .0 : .2, f); m.moveFrom(s, new THREE.Matrix4().compose(at, new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, n === 4 ? PI / 4 : 0, 0)), V(k, k, k))); }
function ringGeo(k: string) {
  const m = new Kit(), M = MC[k[0]], cut = +k[1], R = .1; m.pipe(METAL, Array.from({ length: 25 }, (_, i) => { const a = i / 24 * PI * 2; return V(Math.sin(a) * R, .12 - Math.cos(a) * R, 0); }), u => .024 + .018 * sm(.25, .5, .5 - Math.abs(u - .5)), M, 32, 9);
  for (const s of [1, -1]) { m.blob(METAL, V(s * .055, .21, 0), V(.036, .024, .034), M, 10, 7); m.blob(GLOW, V(s * .075, .2, .024), V(.012, .012, .01), C(0xffffff, .8), 8, 5); }
  m.lathe(METAL, V(0, .215, 0), [[0, 0], [.045, .004], [.062, .024], [.066, .034], [.055, .036]], cut === 1 ? 4 : 14, () => M); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + (cut === 1 ? 0 : PI / 4), d = (r: number, y: number) => V(Math.cos(a) * r, y, Math.sin(a) * r); m.pipe(METAL, [d(.085, .245), d(.105, .29), d(.072, .345)], u => .014 * (1 - .4 * u), M, 5, 5); }
  m.lathe(METAL, V(0, .225, 0), [[.03, 0], [.085, .02], [.094, .036], [.08, .04]], cut === 1 ? 4 : 14, () => M); stone(m, V(0, .285, 0), cut, 1.75); return m.done();
}
function neckGeo(k: string) {
  const m = new Kit(), M = MC[k[0]], cut = +k[1], n = 26, P = (i: number) => { const a = PI + .24 + (i / n) * (PI * 2 - .48); return V(Math.sin(a) * .13 * (1 + .12 * Math.cos(a)), .235 + Math.cos(a) * .12, .006 * Math.sin(i * 2.6)); };
  for (let i = 0; i <= n; i++) { const p = P(i); m.blob(METAL, p, V(.014, .014, .01), M, 6, 4); if (i < n) m.pipe(METAL, [p, P(i + 1)], .0075, M, 1, 4); } for (const i of [6, 13, 20]) m.blob(GLOW, P(i), V(.015, .015, .012), C(0xffffff, .7), 8, 5);
  for (const s of [0, n]) m.pipe(METAL, [P(s), V(0, .105, 0)], .006, M, 2, 5); hoop(m, METAL, V(0, .1, 0), .017, .006, M, 'z', 12);
  const F = cut === 1 ? [[0, .085], [.07, .03], [.06, -.045], [0, -.09], [-.06, -.045], [-.07, .03]] : cut === 2 ? [[0, .095], [.056, .02], [.05, -.045], [0, -.12], [-.05, -.045], [-.056, .02]] : Array.from({ length: 14 }, (_, i) => [Math.sin(i / 14 * PI * 2) * .078, .008 + Math.cos(i / 14 * PI * 2) * .085]);
  m.pipe(METAL, [...F, F[0]].map(p => V(p[0], p[1], 0)), .013, M, 40, 6); stone(m, V(0, 0, 0), cut, 1.5, PI / 2); for (const [x, y] of [F[0], F[Math.floor(F.length / 2)]]) m.blob(METAL, V(x, y, 0), V(.017, .017, .014), M, 9, 6); return m.done();
}

// ── 장비 재질로 짓는 것
const KEEP = [['position', 3], ['normal', 3], ['aC', 3], ['aM', 4], ['aQ', 2]] as const;
/** 재질이 쓰는 칸만 남겨 하나로(뼈 정보는 버림) */
function join(L: G[]): G {
  let nv = 0, ni = 0; for (const g of L) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; } const o = new THREE.BufferGeometry(), I = new Uint32Array(ni);
  for (const [k, s] of KEEP) { const A = new Float32Array(nv * s); let at = 0; for (const g of L) { const a = g.attributes[k]; if (a) A.set(a.array as Float32Array, at); at += g.attributes.position.count * s; } o.setAttribute(k, new THREE.BufferAttribute(A, s)); }
  let v = 0, i = 0; for (const g of L) { const n = g.attributes.position.count; if (g.index) for (let j = 0; j < g.index.count; j++) I[i++] = g.index.getX(j) + v; else for (let j = 0; j < n; j++) I[i++] = v + j; v += n; } o.setIndex(new THREE.BufferAttribute(I, 1)); return o;
}
/** 입는 몸에서 몸통과 어깨만: 머리·팔뚝·다리·망토·앞천을 뺌 */
export function torso(g: G): G {
  const P = g.attributes.position, S = g.attributes.skinIndex, Q = g.attributes.skinWeight, M = g.attributes.aM, B = (n: string) => BI.get(n)!, ch = B('chest'), hi = B('hips'), sp = B('spine'), uL = B('uarmL'), uR = B('uarmR'), tL = B('thighL'), tR = B('thighR'), n = P.count, ok = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const w: Record<number, number> = {}; for (let k = 0; k < 4; k++) { const q = Q.getComponent(i, k); if (q > 0) { const b = S.getComponent(i, k); w[b] = (w[b] ?? 0) + q; } } const y = P.getY(i), leg = (w[tL] ?? 0) + (w[tR] ?? 0), up = (w[ch] ?? 0) + (w[hi] ?? 0) + (w[sp] ?? 0) + (w[uL] ?? 0) + (w[uR] ?? 0);
    ok[i] = +(y > 1.18 && M.getW(i) === 0 && up + leg > .98 && leg <= .5 && !((w[ch] ?? 0) > 0 && (w[hi] ?? 0) > 0) && !(y > 1.83 && Math.hypot(P.getX(i), P.getZ(i)) < .09) && y < 1.885); }
  const X = g.index!, map = new Int32Array(n).fill(-1), I: number[] = [], keep: number[] = []; for (let i = 0; i < X.count; i += 3) { const t = [X.getX(i), X.getX(i + 1), X.getX(i + 2)]; if (!t.every(q => ok[q])) continue; for (const q of t) { if (map[q] < 0) { map[q] = keep.length; keep.push(q); } I.push(map[q]); } }
  const o = new THREE.BufferGeometry(); for (const [k, s] of KEEP) { const a = g.attributes[k], A = new Float32Array(keep.length * s); keep.forEach((q, j) => { for (let c = 0; c < s; c++) A[j * s + c] = a.getComponent(q, c); });
    if (k === 'position') keep.forEach((q, j) => { let arm = 0; for (let c = 0; c < 4; c++) { const b = S.getComponent(q, c); if (b === uL || b === uR) arm += Q.getComponent(q, c); } const y = A[j * 3 + 1], x = A[j * 3];   // 속이 빈 채 놓인 모습: 어깨가 몸에 붙고 가슴은 넓게, 허리 아래는 벌어짐
      if (arm > .5) { const sg = Math.sign(x), dn = Math.max(0, 1.72 - y); A[j * 3] = x - sg * (.03 + dn * .06); A[j * 3 + 1] = y - .03 - dn * .18; } else { const f = 1.13 + .1 * Math.max(0, 1.42 - y) / .2; A[j * 3] = x * f; } }); o.setAttribute(k, new THREE.BufferAttribute(A, s)); } o.setIndex(I); return o;
}
const dress = (g: G | null | undefined, m: SM) => g ? [dressStick(g, m)] : [], GEMM = (c: number): SM => [c, .1, .12, 9];
const trims = (id: string, A: Anchors): G[] => { const R = outfitGeo(id, A); if (!R) return []; R.t.computeVertexNormals(); return [R.t, ...dress(R.g, GEMM(gemTone(new THREE.Color(R.o.g)).getHex()))]; };
/** 엘프 경갑: 가죽 몸통에 옷 색(outfit3d CLOTH)과 어깨·가슴 장식 */
function lite(id: string) {
  const [c0, c1] = CLOTH_OWN.archer[id] ?? CLOTH[id] ?? CLOTH.plate, o = OUTFITS[id] ?? OUTFITS.plate, a = hex(c0), k: ArmorLook = { form: 'leather', c: a, sh: C(a, .72).getHex(), t: o.m[1] > .35 ? o.m[0] : 0x9a948c, cape: hex(c1), helm: 'hood', mark: 'lace', mc: C(a, .4).getHex() };
  return join([torso(lootBody(k)), ...trims(id, { l: V(.285, 1.835, 0), r: V(-.285, 1.835, 0), c: V(0, 1.69, .185), b: V(0, 1.7, -.17), k: 1.1 })]);
}
/** 마법사 로브: 속이 빈 채로 선 옷. 겉감·안감·띠 + 어깨·가슴 장식 */
function robe(id: string) {
  const [c0, c1] = CLOTH[id] ?? CLOTH.plate, o = OUTFITS[id] ?? OUTFITS.plate, F = new Forge(.8), W1: W = [['chest', 1]], A = V(0, 0, 0), B = V(0, 1, 0), X: Mt = [hex(c0), 0, .88, 2], L: Mt = [hex(c1), 0, .9, 2], LD: Mt = [C(hex(c1), .3).getHex(), 0, .95, 2], T: Mt = [o.m[0], o.m[1], o.m[2], o.m[1] > .35 ? 1 : 3];
  const rad: [number, number][] = [[0, .37], [.06, .35], [.3, .275], [.58, .2], [.76, .168], [.95, .185], [1.08, .2], [1.18, .175], [1.24, .11]], at = (y: number) => { let i = 0; while (i < rad.length - 2 && y > rad[i + 1][0]) i++; const t = (y - rad[i][0]) / (rad[i + 1][0] - rad[i][0]); return rad[i][1] + (rad[i + 1][1] - rad[i][1]) * Math.min(1, Math.max(0, t)); };
  const fold = (th: number, y: number) => 1 + (.075 * Math.sin(th * 9 + .6) + .03 * Math.sin(th * 4 + 2)) * sm(.78, .05, y);
  F.turn(A, B, rad, X, W1, { k: .74, seg: 60, f: fold, rim: [0], rimM: T, rw: .013, shade: (u, v) => .74 + .26 * Math.sin((u * 2 - 1) * PI * 9 + .6) * (1 - v) });
  F.grid((u, v) => { const y = .03 + v * .72, x = (u * 2 - 1) * (.085 - .05 * v), q = at(y), th = Math.asin(Math.min(1, x / q)); return V(x, y, Math.cos(th) * q * .74 * fold(th, y) + .014); }, 4, 10, false, L, W1, { out: V(0, 0, 1) });   // 앞섶 사이로 보이는 안감
  for (const s of [1, -1]) F.tube(Array.from({ length: 9 }, (_, i) => { const v = i / 8, y = .03 + v * .72, x = s * (.088 - .05 * v), q = at(y), th = Math.asin(Math.min(1, x / q)); return V(x, y, Math.cos(th) * q * .74 * fold(th, y) + .016); }), () => .011, T, W1, 16, 5);
  F.turn(A, B, [[.735, .172], [.74, .186], [.785, .186], [.79, .174]], T, W1, { k: .76, seg: 28 }); F.ball([0, .762, .142], [.034, .034, .016], [o.g, .1, .12, 9], W1, { seg: 10 });
  for (const s of [1, -1]) { const P = [V(s * .15, 1.17, 0), V(s * .27, 1.05, .01), V(s * .35, .84, .05), V(s * .41, .62, .09)]; F.tube(P, u => .07 + .075 * u * u, X, W1, 14, 14); F.tube(P.map((p, i) => i === 3 ? V(p.x, p.y + .004, p.z) : p), u => .058 + .075 * u * u, LD, W1, 10, 12); const e = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * PI * 2, d = P[3].clone().sub(P[2]).normalize(), x = V(0, 0, 1).cross(d).normalize(), z = d.clone().cross(x); return P[3].clone().addScaledVector(x, Math.cos(a) * .146).addScaledVector(z, Math.sin(a) * .146); }); F.tube(e, () => .012, T, W1, 26, 5, true); }
  F.turn(A, B, [[1.245, .12], [1.2, .2], [1.1, .262], [1.04, .275]], X, W1, { k: .78, seg: 34, lap: true, rim: [1], rimM: T, rw: .011 });   // 어깨 덮개
  const O = .72, H: [number, number][] = [[1.18, .12], [1.25, .14], [1.35, .15], [1.45, .137], [1.53, .09], [1.57, .035], [1.575, .001]]; F.turn(V(0, 0, -.02), V(0, 1, -.02), H, X, W1, { k: 1.05, seg: 28, arc: [O, PI * 2 - O], rim: [0], rimM: T, rw: .012 }); F.turn(V(0, 0, -.02), V(0, 1, -.02), H.map(([y, r]) => [y - .006, Math.max(.001, r - .012)] as [number, number]), LD, W1, { k: 1.05, seg: 24, arc: [O, PI * 2 - O] });
  return join([F.done(), ...trims(id, { l: V(.23, 1.2, 0), r: V(-.23, 1.2, 0), c: V(0, 1.0, .165), b: V(0, 1.1, -.17), k: 1.1 })]);
}
/** 지팡이·활: 손에 드는 것과 같은 머리·장식, 길이만 줄여 굵게 보임 */
function staff(k: string, col?: string) { const boss = !!BOSS_STICK[k], dn = -.36, top = .3, A = boss ? { glow: undefined, ...bossStaff(k, dn, top) } : staffArt(k as 'mana', dn, top), c = new THREE.Color(boss ? staffGem(k, col) : A.gemC); return join([...dress(A.shaft, A.shaftM), ...dress(A.trim, A.trimM), ...dress(A.gem, GEMM((boss ? gemTone(c) : c).getHex())), ...dress(A.glow, [0xff5a14, 0, .5, 7])]); }
function bow(k: string, col?: string) { const boss = !!BOSS_STICK[k], H = .92, A: ReturnType<typeof bowArt> = boss ? bossBow(k, H) : bowArt(k as 'mana', H), c = new THREE.Color(staffGem(boss ? k : { novice: 'dagger', mana: 'sword', silver: 'great', ember: 'ember' }[k], col)); return join([...dress(A.limb, A.limbM), ...dress(A.trim, A.trimM), ...dress(A.gem, GEMM((boss ? gemTone(c) : c).getHex())), ...dress(A.glow, [0xff5a14, 0, .5, 7]), ...dress(taper([A.top, A.top.clone().lerp(A.bot, .5), A.bot], () => .0045, 4, 4), [0xe8e2d4, 0, .8, 3])]); }

/** 면 줄이기(low 는 절약·가볍게 화질): min 보다 많으면 cells 칸으로 나눠 합침(max 아래가 될 때까지 성기게) */
export const THIN = { min: 1500, max: 5000, cells: [150, 110, 80, 60], low: { min: 250, max: 700, cells: [48, 36, 28] } };
/** 화면에서 알아볼 크기(m): 가장 긴 쪽. 물약·반지는 실제보다 크게 */
const SIZE: Record<string, number> = { gold0: .4, gold1: .52, gold2: .66, pot: .52, scr: .58, ring: .45, neck: .56, swd: 1, bow: 1.04, stf: 1.14, plt: .72, lite: .72, robe: .9 };
/** 열쇠 → 모양. 눕거나 기대는 것은 가운데가, 서는 것은 밑면 가운데가 원점 */
export function lootGeo(key: string, low = false): G {
  const at = key.indexOf(':'), k = key.slice(0, at), v = key.slice(at + 1), col = IT[v]?.col;
  if (k === 'soul') return soulGeo(v[0] as 'r', +v[1]); if (k === 'item') return v === 'ocoin' ? ocoin() : itemGeos()[v];
  const g = k === 'gold' ? pile(+v) : k === 'pot' ? potion(v) : k === 'scr' ? scroll(v) : k === 'ring' ? ringGeo(v) : k === 'neck' ? neckGeo(v) : k === 'swd' ? join([swordGeoOf({ dagger: .42, sword: .92, great: 1.1 }[bladeKind(v)], { dagger: .95, sword: 1.12, great: 1.5 }[bladeKind(v)], v)]) : k === 'bow' ? bow(v, col) : k === 'stf' ? staff(v, col) : k === 'lite' ? lite(v) : k === 'robe' ? robe(v) : torso(lootBody(v));
  g.computeBoundingBox(); const b = g.boundingBox!, c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), stand = poseOf(key) === 'stand' || k === 'gold', L = (k === 'swd' && bladeKind(v) === 'dagger' ? .66 : SIZE[k === 'gold' ? key.replace(':', '') : k]) * (v.startsWith('roll') ? 1.25 : 1) / Math.max(s.x, s.y, s.z);
  g.translate(-c.x, stand ? -b.min.y : -c.y, -c.z); g.scale(L, L, L);
  { const n = g.index!.count / 3; const T = low ? THIN.low : THIN; if (n > T.min) for (const c of T.cells) { const ix = clusterIndex(g.attributes.position.array, g.index!.array, c, true); if (ix.length / 3 <= T.max || c === T.cells[T.cells.length - 1]) { g.setIndex(new THREE.BufferAttribute(ix, 1)); break; } } }   // 화면에서 60~90점 크기라 한 점보다 작은 면은 합침
  return g;
}
/** 시험·미리 짓기용: 게임에서 떨어질 수 있는 모든 모양의 열쇠 */
export const allKeys = () => { const s = new Set<string>(['gold:0', 'gold:1', 'gold:2']); for (const id in IT) for (const c of ['knight', 'archer', 'mage']) s.add(lootKey({ id }, c)); for (const q of ['r', 'b', 'g']) for (const n of [1, 2, 3]) s.add('soul:' + q + n); return [...s]; };
