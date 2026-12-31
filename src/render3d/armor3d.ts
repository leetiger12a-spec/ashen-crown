// 갑옷 겉모습(v84): 입은 갑옷마다 가방 그림(tools/art/ai/<id>.webp)과 같은 색·문장·어깨 장식, 거기에 어울리는 투구와 망토(사용자 12-23 "착용하는 거에 따라서 모양도 바뀌게").
// 투구 칸이 따로 없어 투구도 갑옷을 따라감. 몸·뼈·동작은 하나(knight3d plateBody)라 갑옷을 갈아입어도 자세는 그대로.
import * as THREE from 'three';
import { leatherBody } from './leather3d.ts'; import { FBONES, fchest, femHair, femPlate, FPR } from './fem3d.ts';
import { ashCrown, Forge, PAL, plateBody, plume, rigOf, shieldGeo, visorHelm, J, bell, sm, type Mt, type Pal, type V3, type W } from './knight3d.ts';

type Helm = 'hood' | 'nasal' | 'visor' | 'great' | 'barbute';
type Top = 'plume' | 'ash' | 'fin' | 'horns' | 'back' | 'ice' | 'bolt' | 'star' | 'comb' | 'flame' | 'wings' | 'sun' | 'halo' | 'gate' | 'crown' | 'antler' | 'sprout' | 'gust' | 'cloud' | 'sky' | 'lamp' | 'dial' | 'drake';
type Mark = 'lace' | 'wave' | 'stars' | 'rune' | 'flame' | 'sun' | 'filigree' | 'cloud' | 'gate' | 'crown' | 'roots' | 'wind' | 'vine' | 'storm' | 'rain' | 'wheel' | 'ice' | 'lamp';
export interface ArmorLook {
  form?: 'mail' | 'leather';
  c: number; sh?: number; lm?: number; dk?: number;    // 가슴·어깨와 투구·팔다리·겹친 판
  t: number; cape: number; tab?: number;               // 테두리 쇠, 망토, 앞천
  me?: number; r?: number; wood?: boolean;             // 금속·거칢, 나무결
  helm: Helm; top?: Top; topc?: number;
  mark?: Mark; mc?: number; lit?: boolean;             // 가슴 무늬와 색(lit 면 빛남)
  royal?: boolean;                                     // 군주: 투구 위 금관(192)
  crack?: number; bolt?: boolean; gem?: number; sho?: 'ice' | 'thorn' | 'sprout' | 'gems' | 'rivet';
}
const SILVER = 0x9ea5ae, GOLD = 0xc8943c;
export const ARMORS: Record<string, ArmorLook> = {
  none: { form: 'leather', c: 0x57493a, sh: 0x463a2e, lm: 0x4a4238, t: 0x7a7670, cape: 0x3a3a34, helm: 'hood' },
  leather: { form: 'leather', c: 0x6b4228, sh: 0x543220, lm: 0x54321f, t: 0x8e8a84, cape: 0x4a2a1a, helm: 'hood', mark: 'lace', mc: 0x3a1e12 },
  chain: { form: 'mail', c: 0x565a62, sh: 0x82868e, lm: 0x70747c, t: 0x5e6068, cape: 0x30302e, tab: 0x3c4046, helm: 'nasal', sho: 'rivet' },
  plate: { c: 0xb8bdc6, t: SILVER, cape: 0x24396c, helm: 'visor', top: 'plume', sho: 'rivet' },
  ashen: { c: 0x3c3838, sh: 0x4e4a48, dk: 0x2c2828, t: 0x6e5e54, cape: 0x2c2220, helm: 'visor', top: 'ash', crack: 0xff7a1c, sho: 'rivet' },
  tidep: { c: 0x1c8a72, sh: 0x84b2a6, lm: 0x7aa89c, dk: 0x4a8878, t: 0xa8beb8, cape: 0x124a48, helm: 'visor', top: 'fin', topc: 0x2cb09a, mark: 'wave', mc: 0x9adcc8, sho: 'rivet' },
  obsp: { c: 0x23232a, sh: 0x3a3c46, dk: 0x1c1c22, t: 0x5a5c68, cape: 0x3a0c10, helm: 'great', top: 'horns', topc: 0x2a2a30, crack: 0xff2a1c, r: .3 },
  rimep: { c: 0x64acE4, sh: 0xa6d0f0, lm: 0x94c4ea, dk: 0x5c94c8, t: 0xd4e8f6, cape: 0x9cc0dc, tab: 0x2c68a4, me: .3, r: .26, helm: 'visor', top: 'ice', topc: 0xa8e0ff, mark: 'ice', mc: 0xa8e0ff, sho: 'ice' },
  stormp: { c: 0x56585e, sh: 0x787b82, dk: 0x44464c, t: 0x8a8a8c, cape: 0x282c3c, helm: 'barbute', top: 'bolt', topc: 0xffd820, crack: 0xffd820, bolt: true },
  voidp: { c: 0x5e2ea6, sh: 0x563a92, lm: 0x4a307e, dk: 0x38205e, t: 0x7a6aa0, cape: 0x2a104c, helm: 'great', top: 'back', topc: 0x4a2c80, crack: 0xa050ff },
  starp: { c: 0x2446b4, sh: 0x3c5098, lm: 0x36478c, dk: 0x24306c, t: 0x9aa8cc, cape: 0x141c54, helm: 'visor', top: 'star', topc: 0xe0ecff, mark: 'stars', mc: 0xe0f0ff, lit: true },
  originp: { c: 0xa89c90, sh: 0xb0a598, lm: 0x9c5c3c, dk: 0x7e4a32, t: 0xa8643e, cape: 0x4a2a1c, helm: 'barbute', top: 'comb', topc: 0xa8643e, mark: 'rune', mc: 0x20e0d0, lit: true },
  silentp: { c: 0x484b55, sh: 0x50535d, lm: 0x464953, dk: 0x34363e, t: 0x62656f, cape: 0x15151a, helm: 'great', r: .55 },
  flamep: { c: 0xc83c14, sh: 0xc84a1c, lm: 0xa83a18, dk: 0x842810, t: GOLD, cape: 0x701608, helm: 'visor', top: 'flame', topc: 0xff7a20, mark: 'flame', mc: 0xff7a20 },
  dawnp: { c: 0xdcc090, sh: 0xd8c298, lm: 0xd0b484, dk: 0xb09060, t: 0xd8a858, cape: 0xd8c8a8, tab: 0x8a4a1c, helm: 'barbute', top: 'wings', topc: 0xf4ead8, mark: 'sun', mc: 0xffc048, lit: true },
  sunp: { c: 0xd8982a, sh: 0xd8a03c, lm: 0xc88e30, dk: 0xa06c1c, t: 0xf0c868, cape: 0x8a2414, helm: 'visor', top: 'sun', topc: 0xffc848, mark: 'sun', mc: 0xffd878 },
  haloa: { c: 0xe8dcc8, sh: 0xe4d8c4, lm: 0xd8c8b0, dk: 0xb8a68c, t: GOLD, cape: 0xe4dccc, tab: 0x6a4a20, helm: 'barbute', top: 'halo', topc: 0xffdc80, mark: 'filigree', mc: 0xd8a848 },
  noeraa: { c: 0x48a4e0, sh: 0x84c0e8, lm: 0x74b2dc, dk: 0x4888b8, t: 0xd4e4f0, cape: 0xd4e2f0, tab: 0x1c5c9c, me: .4, helm: 'visor', top: 'cloud', topc: 0xf0f4fa, mark: 'cloud', mc: 0xf4ecd8 },
  isera: { c: 0x8a6830, sh: 0x9c783c, lm: 0x8c6a34, dk: 0x64481e, t: 0xc09a50, cape: 0x164844, helm: 'great', top: 'gate', topc: 0xb08840, mark: 'gate', mc: 0xc8a050, gem: 0x20b8a8 },
  kaira: { c: 0x747880, sh: 0x868a92, dk: 0x5a5d64, t: 0x9a9ea6, cape: 0x7a1420, tab: 0x7a1420, helm: 'visor', top: 'crown', topc: 0xe0a030, mark: 'crown', mc: 0xe0a030 },
  veya: { c: 0x5c4232, sh: 0x6a4e3a, lm: 0x543c2c, dk: 0x3e2c20, t: 0x84664a, cape: 0x2a401c, wood: true, helm: 'barbute', top: 'antler', topc: 0x7a5c40, mark: 'roots', mc: 0x7c5a3e, gem: 0x28d850, sho: 'thorn' },
  orwa: { c: 0x86b06c, sh: 0x98bc84, lm: 0x88ac76, dk: 0x5e8450, t: 0xb4cc9c, cape: 0x38682a, helm: 'visor', top: 'sprout', topc: 0x64c038, mark: 'vine', mc: 0xb8d4a0, gem: 0xffa820, sho: 'sprout' },
  eila: { c: 0x208a68, sh: 0xa0b4ae, lm: 0x94a8a2, dk: 0x5c847a, t: 0xb4c4c0, cape: 0x14584a, tab: 0x1c7a5c, helm: 'barbute', top: 'gust', topc: 0x70d0b0, mark: 'wind', mc: 0x88d8bc },
  tesa: { c: 0x4c505a, sh: 0x5e626c, dk: 0x3a3d46, t: 0x787c88, cape: 0x22283c, helm: 'great', top: 'plume', topc: 0x28406c, mark: 'storm', mc: 0x868c9a, gem: 0x2a8cff },
  urvp: { c: 0x5a5e64, sh: 0x6c7076, dk: 0x44474c, t: 0x8a8e94, cape: 0x1c2c4c, helm: 'barbute', top: 'bolt', topc: 0x40b0ff, mark: 'rain', mc: 0x8c9096, gem: 0x2a9cff, sho: 'gems' },
  arvp: { c: 0xd89a24, sh: 0xe0a834, lm: 0xd09a30, dk: 0xa87418, t: 0xf4d070, cape: 0x1c4488, helm: 'visor', top: 'sky', topc: 0xf0d488, mark: 'wheel', mc: 0xfff0a0, lit: true, crack: 0xfff0a0, bolt: true },
  hesa: { c: 0xa4502c, sh: 0xb8683c, lm: 0x9c5030, dk: 0x5c2c34, t: 0xe8b468, cape: 0x4c1c44, tab: 0x4c1c44, helm: 'great', top: 'lamp', topc: 0xffa840, mark: 'lamp', mc: 0xffc878, lit: true, gem: 0xffa840, sho: 'gems' },
  // 208 Lv 300~600
  crma: { c: 0x8c1422, sh: 0x3a1016, lm: 0x64121c, dk: 0x240a10, t: 0xc09058, cape: 0x4a0410, tab: 0x4a0410, helm: 'great', top: 'back', topc: 0xb01828, mark: 'filigree', mc: 0xff5060, lit: true, gem: 0xff2038, sho: 'thorn', r: .26 },
  glaa: { c: 0xc8e8fa, sh: 0x88c0e8, lm: 0xa8d8f4, dk: 0x4c84b8, t: 0xf4fcff, cape: 0xdcf0fc, tab: 0x3c78b0, me: .35, r: .18, helm: 'barbute', top: 'wings', topc: 0xe4f8ff, mark: 'ice', mc: 0x90ecff, lit: true, gem: 0x70e8ff, sho: 'ice' },
  phta: { c: 0x1c3a34, sh: 0x28544a, lm: 0x20443c, dk: 0x0e1e1c, t: 0x5cb89c, cape: 0x0a1614, tab: 0x0a1614, helm: 'hood', crack: 0x40ffb0, mark: 'wind', mc: 0x60ffc0, lit: true, gem: 0x40ffb0, r: .4 },
  drda: { c: 0x2c2440, sh: 0x40345c, lm: 0x342a4c, dk: 0x181224, t: 0x7c60b0, cape: 0x1c0a34, tab: 0x4a1880, helm: 'great', top: 'horns', topc: 0x8c50e0, crack: 0xa040ff, mark: 'storm', mc: 0xb870ff, lit: true, r: .28 },
  drca: { c: 0xc88018, sh: 0xe0a030, lm: 0xb87018, dk: 0x6a3410, t: 0xffe090, cape: 0x8a1410, tab: 0x8a1410, helm: 'visor', top: 'crown', topc: 0xffc840, mark: 'wheel', mc: 0xffd860, lit: true, gem: 0xff3818, sho: 'thorn', r: .22 },
  phxa: { c: 0xe04810, sh: 0xf88020, lm: 0xd03c10, dk: 0x801808, t: 0xffd860, cape: 0xff7018, tab: 0xa01808, helm: 'barbute', top: 'flame', topc: 0xffb030, crack: 0xffd040, mark: 'flame', mc: 0xffe060, lit: true, gem: 0xffe060, sho: 'gems', r: .22 },
  csma: { c: 0x1c1850, sh: 0xf0e8d0, lm: 0x2c2878, dk: 0x100c34, t: 0xffe8a0, cape: 0x2a1c80, tab: 0xf0e8d0, me: .4, r: .16, helm: 'visor', top: 'halo', topc: 0xfff0b0, crack: 0x9080ff, mark: 'stars', mc: 0xffffff, lit: true, gem: 0xc0b0ff, sho: 'gems' },
  aeoa: { c: 0xf4e6c4, sh: 0xe0a436, lm: 0xd8c49a, dk: 0x0f3a38, t: 0xffd468, cape: 0x0c4a48, tab: 0x0f4e4a, me: .5, r: .14, helm: 'visor', top: 'dial', topc: 0x6cffe4, crack: 0x40e8d0, mark: 'wheel', mc: 0x6cffe4, lit: true, gem: 0x50ffe0, sho: 'gems' },   // 245 Lv 650
  imma: { c: 0x123026, sh: 0xf0e4c0, lm: 0x1c4434, dk: 0x081812, t: 0xffd050, cape: 0x0a4a2c, tab: 0xf0e4c0, me: .45, r: .16, helm: 'great', top: 'drake', topc: 0xf6ecd0, crack: 0x58ffa0, mark: 'crown', mc: 0x8affb8, lit: true, gem: 0x58ffa0, sho: 'thorn' },   // 257 Lv 700
};
export const armorOf = (id?: string | null): ArmorLook => ARMORS[id ?? 'none'] ?? ARMORS.plate;
/** 군주가 입은 모습(192): 몸이 기사와 같아 구분이 안 되던 것 → 갑옷 빛깔·무늬는 그대로, 망토·앞천·방패 천은 진홍, 투구에 금관. 뒤통수·옆에 붙는 투구 장식은 남기고 이마에 서는 것은 금관으로 */
export const ROYAL = 0x8c1622, ROYAL_TOP = new Set<Top | undefined>(['fin', 'horns', 'back', 'wings', 'gust', 'sky', 'halo', 'dial', 'drake']);
export const royalOf = (k: ArmorLook): ArmorLook => ({ ...k, cape: ROYAL, tab: ROYAL, royal: true, top: ROYAL_TOP.has(k.top) ? k.top : undefined });

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), PI = Math.PI, H: W = [['head', 1]], CH: W = [['chest', 1]], hc = .022, BLK: Mt = [0x050506, 0, 1, 5];
export function palOf(k: ArmorLook): Pal {
  const soft = k.form === 'leather', me = k.me ?? .58, r = k.r ?? .4, m = (c: number): Mt => soft ? [c, 0, .72, 3] : k.wood ? [c, .05, .75, 4] : [c, me, r, 0], sh = k.sh ?? k.c, lm = k.lm ?? sh, c: Mt = k.form === 'mail' ? [k.c, .7, .5, 3] : m(k.c);
  return { ...PAL, chest: c, sho: m(sh), arm: m(lm), leg: m(lm), dark: m(k.dk ?? lm), trim: soft ? [k.t, .3, .5, 1] : [k.t, .66, .38, 1], cloth: [k.cape, 0, .85, 2], crest: [k.tab ?? k.cape, .1, .6, 6], plume: [k.topc ?? k.cape, 0, .8, 4], leather: [0x4a2e1c, 0, .72, 3], mail: soft ? [0x2e2822, 0, .9, 2] : PAL.mail };
}

/** 가슴판 겉면의 점: x 가로(m), y 높이, 띄움 */
const PR: [number, number][] = [[1.475, .163], [1.5, .172], [1.55, .19], [1.61, .208], [1.67, .216], [1.73, .212], [1.78, .196], [1.815, .168], [1.835, .14]];
/** 지금 짓는 몸이 여자인지(231): 가슴 무늬가 그 몸의 겉면에 붙게 */
let FEM = false;
export function chestAt(x: number, y: number, off = .003) {
  if (FEM) { let i = 0; while (i < FPR.length - 2 && y > FPR[i + 1][0]) i++; const t = Math.min(1, Math.max(0, (y - FPR[i][0]) / (FPR[i + 1][0] - FPR[i][0]))), th = x / .19, q = (FPR[i][1] + (FPR[i + 1][1] - FPR[i][1]) * t) * fchest(th, y) + off; return V(Math.sin(th) * q, y, Math.cos(th) * q * .82); }
  let i = 0; while (i < PR.length - 2 && y > PR[i + 1][0]) i++; const t = Math.min(1, Math.max(0, (y - PR[i][0]) / (PR[i + 1][0] - PR[i][0]))), R = PR[i][1] + (PR[i + 1][1] - PR[i][1]) * t, th = x / .2;
  const q = R * (1 + .075 * bell(th, 0, .16) * sm(1.46, 1.6, y) + .05 * (bell(th, .62, .42) + bell(th, -.62, .42)) * bell(y, 1.66, .1)) + off; return V(Math.sin(th) * q, y, Math.cos(th) * q * .8);
}
const rng = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
/** 가슴판에 그은 줄들. 점은 [가로, 높이 1.66 기준] */
const lines = (F: Forge, L: [number, number][][], m: Mt, r = .004, taper = 0) => { for (const P of L) F.tube(P.map(p => chestAt(p[0], 1.66 + p[1])), u => r * (1 - taper * u), m, CH, Math.max(4, Math.round(P.length * (P.length > 10 ? 1.4 : 3))), 4); };
/** 각진 줄: 모서리를 둥글리지 않고 토막마다 따로 */
const segs = (F: Forge, L: [number, number][][], m: Mt, r = .004, taper = 0) => { for (const P of L) for (let i = 1; i < P.length; i++) { const k = 1 / (P.length - 1), a = P[i - 1], b = P[i]; F.tube([chestAt(a[0], 1.66 + a[1]), chestAt((a[0] + b[0]) / 2, 1.66 + (a[1] + b[1]) / 2), chestAt(b[0], 1.66 + b[1])], u => r * (1 - taper * (i - 1 + u) * k), m, CH, 3, 4); } };
const arc = (x: number, y: number, r: number, a: number, b: number, n = 8, k = 0): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n, q = r * (1 - k * i / n); return [x + Math.sin(t) * q, y + Math.cos(t) * q]; });
const mir = (L: [number, number][][]) => [...L, ...L.map(P => P.map(([x, y]) => [-x, y] as [number, number]))];
/** 소용돌이 구름 한 덩이의 줄들. f 는 꼬리가 흐르는 쪽 */
const cloud = (x: number, y: number, s: number, f = 1): [number, number][][] => ([[...arc(-.03, .004, .03, -PI * .5, PI * 2.3, 14, .82)], [...arc(.012, .03, .034, -PI * .7, PI * 2.1, 14, .82)], [...arc(.05, .002, .025, -PI * .2, PI * 2.4, 12, .8)], [[-.062, .002], [-.045, -.026], [0, -.034], [.05, -.026], [.085, -.036], [.115, -.026]]] as [number, number][][]).map(L => L.map(([a, b]) => [x + a * s * f, y + b * s] as [number, number]));
const CLOUDS = [[0, .035, 1.12, 1], [.095, -.045, .8, 1], [-.095, -.045, .8, -1], [.115, .1, .55, 1], [-.115, .1, .55, -1]];
/** 조각 가시·깃: 뿌리에서 끝으로 가늘어짐 */
const spike = (F: Forge, P: THREE.Vector3[], r: number, m: Mt, w: W, flat = 1, seg = 8) => F.tube(P, u => r * Math.max(.02, 1 - u ** 1.3), m, w, seg, 6, false, flat);
const crystal = (F: Forge, a: THREE.Vector3, b: THREE.Vector3, r: number, m: Mt, w: W) => { const L = a.distanceTo(b); F.turn(a, b, [[-.01, r * .7], [L * .55, r], [L, .0005]], m, w, { seg: 5 }); };
/** 잎 두 장 달린 새싹 */
function sprout(F: Forge, p: THREE.Vector3, h: number, w: W, c: number) {
  const M: Mt = [c, 0, .55, 2]; F.tube([p, p.clone().add(V(.004, h * .6, .004)), p.clone().add(V(0, h, 0))], () => .0055, M, w, 6, 5);
  for (const s of [1, -1]) F.tube([p.clone().add(V(0, h * .95, 0)), p.clone().add(V(s * h * .4, h * 1.3, .006)), p.clone().add(V(s * h * .95, h * 1.35, 0))], u => h * .24 * Math.sin(PI * Math.min(1, u * .9 + .08)) + .0006, M, w, 8, 7, false, .3);
}

function mark(F: Forge, k: ArmorLook) {
  const m: Mt = [k.mc ?? 0xffffff, .55, .4, k.lit ? 9 : 1], q = (L: [number, number][][], r = .004) => lines(F, L, m, r), z = (L: [number, number][][], r = .004) => segs(F, L, m, r);
  switch (k.mark) {
    case 'lace': for (let i = 0; i < 6; i++) { const y = .14 - i * .052; q([[[-.028, y], [.028, y - .03]], [[.028, y], [-.028, y - .03]]], .0042); } break;
    case 'wave': for (let r = 0; r < 3; r++) for (let i = -2 + (r % 2) * .5; i <= 2; i++) q([arc(i * .052, .03 - r * .062, .024, -PI * .5, PI * 1.15, 9, .55)], .0036); q(mir([[[0, .12], [.07, .1], [.14, .12]], [[0, -.15], [.06, -.12], [.13, -.13]]])); break;
    case 'stars': { const R = rng(7); for (let i = 0; i < 22; i++) { const x = (R() - .5) * .34, y = -.15 + R() * .29, s = .0035 + R() * .0045; F.ball(chestAt(x, 1.66 + y, 0).toArray() as V3, [s, s, s * .7], m, CH, { seg: 5 }); } for (const [a, b] of [[0, .062], [PI / 2, .042], [PI, .062], [-PI / 2, .042]]) lines(F, [[[0, .05], [Math.sin(a) * b, .05 + Math.cos(a) * b]]], m, .009, .95); F.ball(chestAt(0, 1.71, .002).toArray() as V3, [.009, .009, .006], m, CH, { seg: 8 }); break; }
    case 'rune': z([[[0, .1], [.042, .045], [0, -.01], [-.042, .045], [0, .1]], ...mir([[[.055, .1], [.09, .085], [.075, .06], [.115, .045]], [[.055, .02], [.085, .01], [.072, -.02], [.1, -.045]]])], .0052); F.ball(chestAt(0, 1.705, -.004).toArray() as V3, [.028, .036, .012], m, CH, { seg: 4 }); break;
    case 'flame': for (const z of [0, 1]) F.grid((u, v) => chestAt((u * 2 - 1) * (z ? .05 : .09), 1.52 + v * (z ? .17 : .27), .008 + z * .005), 6, 10, false, [z ? 0xffc040 : k.mc!, 0, 1, 10], CH, { q: (u, v) => [(u * 2 - 1) * .92, v * .95 + .05], out: V(0, 0, 1) }); q([arc(0, -.13, .05, PI * .55, PI * 1.45)], .004); break;
    case 'sun': q([arc(0, .03, .042, 0, PI * 2, 20)], .005); F.ball(chestAt(0, 1.69, -.004).toArray() as V3, [.032, .032, .013], m, CH, { seg: 14 }); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, r = i % 2 ? .072 : .095; lines(F, [[[Math.sin(a) * .05, .03 + Math.cos(a) * .05], [Math.sin(a) * r, .03 + Math.cos(a) * r]]], m, .007, .92); } break;
    case 'filigree': q(mir([[[0, .02], [.05, .05], [.1, .09], [.15, .1]], [[0, -.03], [.045, .01], [.11, .035], [.155, .03]], arc(.1, -.02, .03, 0, PI * 1.6, 9, .6)]), .0036); break;
    // 겹소용돌이 구름: 큰 소용돌이 셋이 한 덩이, 아래로 꼬리가 흐름
    case 'cloud': for (const [x, y, s, f] of CLOUDS) q(cloud(x, y, s, f), .0062 * Math.min(1, s + .25)); break;
    case 'gate': z([[[-.062, -.13], [-.062, .02], [-.046, .062], [0, .088], [.046, .062], [.062, .02], [.062, -.13], [-.062, -.13]]], .0085); for (const x of [-.031, 0, .031]) z([[[x, -.13], [x, .08 - Math.abs(x) * .6]]], .0042); for (const y of [-.09, -.045, 0, .04]) z([[[-.055, y], [0, y], [.055, y]]], .0042); break;
    case 'crown': z([[[-.052, 0], [.052, 0]], [[-.052, 0], [-.062, .062], [-.03, .03], [0, .082], [.03, .03], [.062, .062], [.052, 0]]], .0075); q([[[-.05, .013], [.05, .013]]], .012); for (const [x, y] of [[-.062, .068], [0, .09], [.062, .068]]) F.ball(chestAt(x, 1.66 + y).toArray() as V3, [.009, .009, .007], m, CH, { seg: 8 }); break;
    case 'roots': { const R = rng(11), w: Mt = [k.mc!, .05, .8, 4]; for (const s of [1, -1]) for (let i = 0; i < 5; i++) { let x = s * (.015 + i * .03), y = -.17; const P: [number, number][] = [[x, y]]; while (y < .1) { y += .045; x += (R() - .5) * .04 + s * .004; P.push([x, y]); } lines(F, [P], w, .0085, .6); } break; }
    case 'wind': q(mir([[[.012, -.16], [.03, -.11], [.075, -.075], [.125, -.045], [.15, .01], ...arc(.105, .035, .046, PI * .55, -PI * 2.1, 16, .8)], [[.012, -.1], [.03, -.055], [.05, -.01], [.045, .04], ...arc(.066, .1, .034, PI * 1.2, PI * 3.5, 14, .8)], [[.05, -.15], [.09, -.125], [.13, -.1], ...arc(.14, -.08, .02, PI * .8, -PI * 1.2, 9, .7)]]), .0058); break;
    case 'vine': { q(mir([[[.05, -.16], [.075, -.11], [.062, -.055], [.08, -.005], ...arc(.112, .035, .036, -PI * .6, PI * 1.9, 14, .8)], [[.07, -.1], [.105, -.085], ...arc(.13, -.075, .022, -PI * .5, PI * 1.5, 9, .75)]]), .0046); const L: Mt = [k.topc!, 0, .55, 2]; for (const s of [1, -1]) for (const [x, y, a] of [[.064, -.055, -.9], [.078, -.005, 1.1], [.07, -.11, -1.0], [.095, .075, .5], [.15, .03, 1.6]]) F.tube([chestAt(s * x, 1.66 + y), chestAt(s * (x + Math.sin(a) * .018), 1.66 + y + Math.cos(a) * .018, .008), chestAt(s * (x + Math.sin(a) * .036), 1.66 + y + Math.cos(a) * .036, .005)], u => .0105 * Math.sin(PI * Math.min(1, u * .9 + .08)) + .0006, L, CH, 6, 6, false, .5); break; }
    case 'storm': for (const [x, y, s, f] of [[.085, .075, .8, 1], [-.085, .075, .8, -1]]) q(cloud(x, y, s, f), .0055); lines(F, mir([[[.05, -.01], [.042, -.055]], [[.085, .0], [.075, -.075]], [[.12, -.01], [.112, -.06]], [[.063, -.075], [.056, -.12]], [[.1, -.085], [.09, -.14]]]), [k.gem!, .1, .3, 9], .0036, .8); break;
    case 'rain': { const g: Mt = [k.gem!, .1, .25, 9]; for (const s of [1, -1]) segs(F, [[[s * .15, .125], [s * .095, .075], [s * .125, .05], [s * .07, -.02], [s * .1, -.04], [s * .035, -.15]], [[s * .07, -.02], [s * .05, -.05], [s * .06, -.075]], [[s * .125, .05], [s * .155, .01], [s * .145, -.02]]], g, .0072, .75); q(mir([[[.145, -.05], [.138, -.085]], [[.13, -.1], [.122, -.14]], [[.045, .1], [.05, .13]]]), .0034); break; }
    case 'lamp': q([[[-.05, .1], [0, .135], [.05, .1], [-.05, .1]], [[-.042, .1], [-.055, .03], [-.04, -.04], [.04, -.04], [.055, .03], [.042, .1]], [[-.052, -.04], [.052, -.04]], [[-.03, -.06], [.03, -.06]]], .0046); q([[[0, .075], [.018, .035], [.012, -.005], [0, -.018], [-.012, -.005], [-.018, .035], [0, .075]]], .0052); break;
    case 'wheel': q([arc(0, .05, .05, 0, PI * 2, 20), arc(0, .05, .016, 0, PI * 2, 10)], .0045); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; q([[[Math.sin(a) * .016, .05 + Math.cos(a) * .016], [Math.sin(a) * .05, .05 + Math.cos(a) * .05]]], .0036); } break;
    case 'ice': { const R = rng(5), I: Mt = [k.mc!, .1, .12, 9]; for (let i = 0; i < 20; i++) { const x = (R() - .5) * .3, y = .12 - R() * .2 * (1 - Math.abs(x) * 2.4), p = chestAt(x, 1.66 + y, -.012), n = V(x * 2.2, .25 + R() * .3, 1).normalize(); crystal(F, p, p.clone().addScaledVector(n, .03 + R() * .03), .013 + R() * .008, I, CH); } break; }
  }
  if (k.gem) { const y = k.mark === 'gate' ? 1.755 : 1.71, p = chestAt(0, y, 0), s = k.mark === 'gate' ? .6 : 1; F.ball([p.x, p.y, p.z - .003], [.034 * s, .052 * s, .014], [k.t, .66, .35, 1], CH, { seg: 6 }); F.ball([p.x, p.y, p.z + .006], [.024 * s, .04 * s, .014], [k.gem, .1, .1, 9], CH, { seg: 6 }); }
  if (k.crack) {   // 갈라진 틈에서 새는 빛
    const g: Mt = [k.crack, 0, .5, 9], R = rng(k.bolt ? 23 : 41), go = (x: number, y: number, a: number, n: number, r: number, d = 0) => { const P: [number, number][] = [[x, y]]; for (let i = 0; i < n; i++) { const z = a + (k.bolt ? (i % 2 ? .85 : -.75) : (R() - .5) * 1.5); x += Math.sin(z) * .034; y += Math.cos(z) * .034; if (Math.abs(x) > .2 || y > .15 || y < -.17) break; P.push([x, y]); if (d < 2 && R() < (k.bolt ? .3 : .45)) go(x, y, a + (R() < .5 ? 1 : -1) * (.7 + R() * .5), 3, r * .62, d + 1); } if (P.length > 1) segs(F, [P], g, r, .7); };
    if (k.mark === 'wheel') for (const s of [1, -1]) { go(s * .02, -.005, PI - s * .35, 5, .007); go(s * .055, .06, s * 1.75, 4, .005); } else if (k.bolt) for (const s of [1, -1]) { go(s * .12, .13, PI - s * -.25, 9, .0085); go(s * .05, -.02, PI + s * .2, 4, .0055); } else { for (const a of [.5, 1.9, 3.4, 4.6, 5.6]) go(.05, .02, a, 6, .0085); go(-.12, .06, 2.6, 5, .0055); }
    for (const s of [1, -1]) { const t = J['thigh' + (s > 0 ? 'L' : 'R')], w: W = [['thigh' + (s > 0 ? 'L' : 'R'), 1]], P: THREE.Vector3[] = []; for (let i = 0; i < 6; i++) { const a = (i % 2 ? .22 : -.12) + s * .1; P.push(V(t.x + Math.sin(a) * .121, t.y - .16 - i * .05, t.z + Math.cos(a) * (.121 - i * .006))); } F.tube(P, u => .0045 * (1 - u * .7), g, w, 12, 4); }
  }
}

const ENGRAVED = new Set<Mark>(['cloud', 'wind', 'vine', 'storm', 'wheel']);
/** 어깨 장식. d: 어깨판에서 바깥 방향(x 는 바깥이 +) */
function shoulders(F: Forge, k: ArmorLook) {
  if (!k.sho && !(k.mark && ENGRAVED.has(k.mark))) return; const R = rng(3);
  for (const s of [1, -1]) {
    const w: W = [['uarm' + (s > 0 ? 'L' : 'R'), .62], ['chest', .38]], C = V(s * .292, 1.752, -.002), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -s * .5)), at = (x: number, y: number, z: number, o = 0) => { const d = V(s * x, y, z).normalize(); return d.multiply(V(.128 + o, .118 + o, .142 + o)).applyQuaternion(q).add(C); }, n = (x: number, y: number, z: number) => at(x, y, z, .2).sub(at(x, y, z)).normalize();
    if (k.sho === 'rivet') for (const a of [-1.1, -.55, 0, .55, 1.1]) F.ball(at(Math.cos(a), .12, Math.sin(a)).toArray() as V3, [.009, .009, .009], [k.t, .66, .35, 1], w, { seg: 7 });
    if (k.mark && ENGRAVED.has(k.mark)) {   // 가방 그림처럼 가슴 무늬가 어깨판까지 이어짐(앞·뒤)
      const m: Mt = [k.mc!, .55, .4, 1]; for (const f of [1, -1]) {
        const D = V(.5, .5, f * .72).normalize(), T = V(.72, 0, -f * .5).normalize(), U = D.clone().cross(T); if (U.y < 0) U.negate(); const pt = ([x, y]: [number, number], o = .009) => { const d = D.clone().addScaledVector(T, x / .13).addScaledVector(U, y / .13); return at(d.x, d.y, d.z, o); };
        const L: [number, number][][] = k.mark === 'cloud' || k.mark === 'storm' ? cloud(0, .005, .95, 1) : k.mark === 'vine' ? [[[-.06, -.045], [-.03, -.03], ...arc(.012, .008, .034, -PI * .8, PI * 1.6, 13, .8)]] : k.mark === 'wheel' ? [arc(0, .005, .034, 0, PI * 2, 14), ...[0, 1, 2, 3].map(i => [[Math.sin(i * PI / 2) * .012, .005 + Math.cos(i * PI / 2) * .012], [Math.sin(i * PI / 2) * .034, .005 + Math.cos(i * PI / 2) * .034]] as [number, number][])] : [[[-.075, -.04], [-.03, -.045], ...arc(.018, .002, .04, PI * 1.1, -PI * 1.1, 14, .8)], [[-.07, .0], [-.05, .035], ...arc(-.03, .04, .018, -PI * .5, PI * 1.4, 9, .7)]];
        for (const P of L) F.tube(P.map(p => pt(p)), () => .0048, m, w, Math.max(4, Math.round(P.length * 1.4)), 3); } }
    if (k.sho === 'gems') for (const [x, y, z] of [[.3, .9, .5], [.8, .45, .5], [.75, .5, -.2], [.1, .85, .9], [.9, .2, .05]]) { const p = at(x, y, z), g = n(x, y, z); F.ball(p.clone().addScaledVector(g, -.002).toArray() as V3, [.017, .017, .017], [k.t, .66, .35, 1], w, { seg: 7 }); F.ball(p.clone().addScaledVector(g, .008).toArray() as V3, [.012, .012, .012], [k.gem!, .1, .1, 9], w, { seg: 7 }); }
    if (k.sho === 'ice') for (let i = 0; i < 13; i++) { const x = R() * .9 - .1, z = R() * 1.6 - .8, y = .55 + R() * .45, p = at(x, y, z, -.02), g = n(x, y, z).add(V(s * .1, .55, 0)).normalize(); crystal(F, p, p.clone().addScaledVector(g, .06 + R() * .075), .016 + R() * .011, [k.topc!, .1, .12, 9], w); }
    if (k.sho === 'thorn') for (let i = 0; i < 7; i++) { const a = -1.2 + i * .4, p = at(.55, .85, a, -.01), g = n(.55, .7, a).add(V(s * .1, .7, 0)).normalize(), L = .09 + R() * .07, e = V((R() - .5) * .05, .02, (R() - .5) * .05), m: Mt = [k.topc!, .05, .8, 4]; spike(F, [p, p.clone().addScaledVector(g, L * .5).add(e), p.clone().addScaledVector(g, L)], .012, m, w); if (i % 2) spike(F, [p.clone().addScaledVector(g, L * .5).add(e), p.clone().addScaledVector(g, L * .7).add(e).add(V(s * .035, .015, .02))], .006, m, w); }
    if (k.sho === 'sprout') sprout(F, at(-.05, 1, .15, -.008), .085, w, k.topc!);
  }
}

const up = (y: number, z = 0) => [V(0, y, z), V(0, y + 1, z)] as const;
function helm(F: Forge, k: ArmorLook, M: Pal) {
  const S = M.sho, D = M.dark, G = M.trim;
  if (k.helm === 'visor') { visorHelm(F, M); return; }
  F.ball([0, 2.0, hc], [.102, .125, .12], BLK, H, { seg: 14 });
  if (k.helm === 'hood') {   // 두건: 얼굴은 그늘과 천 가리개
    const C: Mt = [k.lm ?? k.c, 0, .85, 2], O = 1.02;
    F.turn(...up(0, hc), [[1.8, .165], [1.84, .15], [1.9, .13], [1.96, .134], [2.03, .138], [2.09, .126], [2.135, .096], [2.165, .055], [2.175, .001]], C, p => { const t = sm(1.8, 1.92, p.y); return [['head', t], ['chest', 1 - t]]; }, { k: 1.14, seg: 34, f: (th, y) => 1 + .1 * bell(Math.abs(th), PI, .5) * bell(y, 2.09, .09) + .02 * Math.sin(th * 7) * sm(1.98, 1.84, y) - (Math.abs(th) < O ? .42 * sm(O, O * .6, Math.abs(th)) * bell(y, 1.985, .062) : 0) });
    F.turn(...up(0, hc), [[1.86, .1], [1.9, .107], [1.945, .112], [1.985, .114]], M.leather, H, { k: 1.17, seg: 20, arc: [-1.35, 1.35], f: (th, y) => 1 + .1 * bell(th, 0, .3) * bell(y, 1.97, .04) });
    F.turn(...up(0, .008), [[1.845, .165], [1.8, .2], [1.765, .235], [1.76, .228]], M.sho, CH, { k: .86, seg: 30, lap: true, rim: [.66], rimM: M.leather, rw: .006 });   // 어깨 두른 깃
  } else if (k.helm === 'nasal') {   // 사슬 두건 + 원뿔 투구 + 코 가리개
    F.turn(...up(0, hc), [[1.79, .19], [1.83, .165], [1.88, .125], [1.93, .121], [1.985, .124]], M.mail, p => { const t = sm(1.8, 1.92, p.y); return [['head', t], ['chest', 1 - t]]; }, { k: 1.1, seg: 30 });
    F.turn(...up(0, hc), [[1.98, .121], [2.05, .126]], M.mail, H, { k: 1.12, seg: 24, arc: [1.0, PI * 2 - 1.0] });
    F.turn(...up(0, hc), [[2.03, .13], [2.07, .13], [2.12, .112], [2.17, .08], [2.21, .044], [2.24, .012], [2.243, .001]], S, H, { k: 1.12, seg: 32, f: th => 1 + .03 * bell(th, 0, .1) }); F.turn(...up(0, hc), [[2.028, .132], [2.032, .137], [2.062, .137], [2.066, .13]], D, H, { k: 1.12, seg: 32, rim: [.34, .66], rw: .0035 });
    F.tube([V(0, 2.05, hc + .15), V(0, 1.99, hc + .152), V(0, 1.945, hc + .15)], u => .014 + .006 * u, S, H, 8, 6, false, .5); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + .3; F.ball([Math.sin(a) * .137, 2.047, hc + Math.cos(a) * .153], [.006, .006, .006], G, H, { seg: 6 }); }
  } else if (k.helm === 'great') {   // 큰 통투구: 십자 테와 가로 눈구멍
    F.turn(...up(0, hc), [[1.87, .112], [1.9, .118], [1.96, .126], [2.02, .13]], S, H, { k: 1.14, seg: 34, f: th => 1 + .09 * bell(th, 0, .22), rim: [0] });
    F.turn(...up(0, hc), [[2.0, .1295], [2.018, .1325], [2.03, .1325]], D, H, { k: 1.14, seg: 30, f: th => 1 + .09 * bell(th, 0, .22) }); F.turn(...up(0, hc), [[2.044, .1335], [2.075, .131], [2.12, .12], [2.145, .1], [2.16, .06], [2.166, .001]], S, H, { k: 1.14, seg: 34, f: (th, y) => 1 + .09 * bell(th, 0, .22) * sm(2.16, 2.08, y), rim: [0] });
    F.turn(...up(0, hc), [[2.018, .127], [2.05, .127]], BLK, H, { k: 1.14, seg: 30, f: th => 1 + .09 * bell(th, 0, .22) }); F.turn(...up(0, hc), [[2.016, .1305], [2.048, .1325]], S, H, { k: 1.14, seg: 20, arc: [1.15, PI * 2 - 1.15] });
    F.tube([V(0, 2.15, hc + .1), V(0, 2.1, hc + .158), V(0, 2.03, hc + .167), V(0, 1.95, hc + .16), V(0, 1.88, hc + .144)], () => .008, G, H, 18, 6, false, .8);
    for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const a = s * (.3 + (i % 3) * .13), y = 1.925 + (i > 2 ? .03 : 0); F.ball([Math.sin(a) * .1245, y, hc + Math.cos(a) * .1245 * 1.14], [.0055, .0055, .004], BLK, H, { seg: 6 }); }
  } else {   // 반투구: T 자로 트인 앞, 볼 가리개가 턱 앞까지
    const op = (th: number, y: number) => 1 + .05 * bell(Math.abs(th), .34, .2) * sm(2.02, 1.9, y);
    F.turn(...up(0, hc), [[1.862, .112], [1.89, .117], [1.94, .124], [1.995, .128]], S, H, { k: 1.13, seg: 34, arc: [.2, PI * 2 - .2], f: op, rim: [0] }); F.turn(...up(0, hc), [[1.993, .128], [2.045, .13]], S, H, { k: 1.13, seg: 26, arc: [.92, PI * 2 - .92] });
    F.turn(...up(0, hc), [[2.043, .131], [2.09, .125], [2.13, .1], [2.155, .06], [2.165, .001]], S, H, { k: 1.13, seg: 36, f: th => 1 + .05 * (bell(Math.abs(th), PI, .14) + bell(th, 0, .1)) });
    for (const s of [1, -1]) F.tube(([[.028, 1.866], [.027, 1.93], [.03, 1.99], [.1, 1.996], [.107, 2.025], [.1, 2.044], [.04, 2.047], [0, 2.05]] as [number, number][]).map(([x, y]) => V(s * x, y, hc + Math.sqrt(Math.max(0, 1 - (x / .134) ** 2)) * .134 * 1.13)), () => .0055, G, H, 26, 5);
  }
}

function crest(F: Forge, k: ArmorLook, M: Pal) {
  const c = k.topc ?? 0xffffff, m: Mt = [c, .6, .36, 1], lit: Mt = [c, .1, .3, 9], ring = (y: number, r: number) => (a: number) => V(Math.sin(a) * r, y, hc + Math.cos(a) * r * 1.13), band = (h: number, mt = m) => F.turn(...up(0, hc), [[2.062, .1315], [2.066, .138], [2.066 + h, .137], [2.07 + h, .126]], mt, H, { k: 1.13, seg: 32 });
  switch (k.top) {
    case 'plume': plume(F, M); break;
    case 'lamp': { band(.016, M.trim); for (const s of [1, -1]) F.tube([V(s * .128, 2.05, hc - .01), V(s * .15, 2.18, hc - .02), V(s * .1, 2.32, hc - .02), V(0, 2.37, hc - .02)], u => .013 - .005 * u, M.trim, H, 18, 7); const y = 2.27, z = hc - .02, tn = (h: number, L: [number, number][]) => F.turn(V(0, y + h, z), V(0, y + h + 1, z), L, M.trim, H, { seg: 16 }); tn(.045, [[.045, .003], [.032, .014], [.006, .046], [-.006, .05], [-.008, .004]]); tn(-.045, [[.01, .004], [.01, .042], [0, .046], [-.012, .036], [-.03, .002]]); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; F.tube([V(Math.sin(a) * .042, y + .042, z + Math.cos(a) * .042), V(Math.sin(a) * .04, y - .042, z + Math.cos(a) * .04)], () => .0035, M.trim, H, 3, 5); } F.ball([0, y, z], [.028, .038, .028], lit, H, { seg: 14 }); break; }
    case 'ash': ashCrown(F, M); break;
    case 'fin': { const pt = (u: number, v: number) => { const a = -.8 + u * 3, h = (.05 + .12 * Math.sin(PI * (u * .75 + .12))) * (1 - .22 * (.5 - .5 * Math.cos(u * 8 * PI * 2))) * v; return V(0, 2.02 + Math.cos(a) * .135 + Math.cos(a - .3 - v * .25) * h, hc - Math.sin(a) * .143 - Math.sin(a - .3 - v * .25) * h); };
      F.grid((u, v) => pt(u, v), 48, 5, false, [c, .3, .3, 0], H, { out: V(1, 0, 0), shade: (u, v) => .5 + .5 * v + .12 * Math.cos(u * 8 * PI * 2) }); for (let i = 0; i <= 8; i++) F.tube([pt(i / 8, 0), pt(i / 8, .5), pt(i / 8, 1.04)], u => .0075 * (1 - u * .8), M.trim, H, 5, 5); }
      for (const s of [1, -1]) for (let i = 0; i < 3; i++) spike(F, [V(s * .125, 2.03 - i * .02, hc - .01), V(s * (.17 - i * .01), 2.07 - i * .035, hc - .06), V(s * (.19 - i * .015), 2.1 - i * .05, hc - .13)], .016, [c, .35, .3, 0], H, .4); break;
    case 'horns': for (const s of [1, -1]) { spike(F, [V(s * .11, 2.085, hc + .02), V(s * .185, 2.1, hc + .03), V(s * .235, 2.165, hc + .035), V(s * .225, 2.26, hc + .05), V(s * .19, 2.33, hc + .075)], .03, [c, .3, .4, 4], H, 1, 18); F.ball([s * .118, 2.085, hc + .02], [.02, .036, .036], M.trim, H, { seg: 12 }); } break;
    case 'back': for (const s of [1, -1]) for (const [r, y, z] of [[.024, .0, 0], [.016, -.045, -.02]]) spike(F, [V(s * .1, 2.1 + y, hc + z), V(s * .16, 2.17 + y, hc - .06 + z), V(s * .2, 2.2 + y, hc - .17 + z), V(s * .19, 2.17 + y * .4, hc - .29 + z)], r, [c, .35, .35, 0], H, 1, 14); spike(F, [V(0, 2.13, hc + .11), V(0, 2.22, hc + .07), V(0, 2.28, hc - .04)], .018, [c, .35, .35, 0], H, .6); break;
    case 'ice': { const R = rng(9); band(.02, [M.trim[0], .5, .3, 1]); for (let i = 0; i < 15; i++) { const a = i / 15 * PI * 2, p = ring(2.085, .128)(a), h = i === 0 ? .15 : .06 + R() * .07; crystal(F, p, p.clone().add(V(Math.sin(a) * .03, h, Math.cos(a) * .03)), .017, lit, H); } break; }
    case 'bolt': for (const s of [1, -1]) { let p = V(s * .125, 2.05, hc - .01); F.ball([s * .128, 2.045, hc - .01], [.016, .032, .032], M.trim, H, { seg: 12 }); const D = [[.05, .055, -.02], [-.012, .03, -.02], [.055, .075, -.03], [-.01, .025, -.02], [.03, .09, -.03]]; D.forEach(([x, y, z], i) => { const q = p.clone().add(V(s * x, y, z)); F.tube([p, q], u => .024 * (1 - (i + u) / 5.1) + .002, lit, H, 2, 5, false, .6); p = q; }); } break;
    case 'star': { band(.014); const C = V(0, 2.2, hc + .125); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, r = i % 4 === 0 ? .12 : i % 2 ? .05 : .085; F.tube([C, C.clone().add(V(Math.sin(a) * r, Math.cos(a) * r, 0))], u => .018 * (1 - u) + .0006, lit, H, 3, 5, false, .5); } F.ball(C.toArray() as V3, [.016, .016, .012], lit, H, { seg: 10 }); spike(F, [V(0, 2.08, hc + .15), C], .01, m, H); for (const s of [1, -1]) spike(F, [V(s * .11, 2.09, hc + .06), V(s * .17, 2.17, hc + .02), V(s * .16, 2.27, hc)], .017, m, H, .6); break; }
    case 'comb': for (let i = 0; i < 7; i++) { const a = -.8 + i * .42, p = V(0, 2.035 + Math.cos(a) * .125, hc - Math.sin(a) * .14); F.ball(p.toArray() as V3, [.013, .036, .036], m, H, { seg: 10 }); } F.ball([0, 2.09, hc + .148], [.014, .02, .012], [k.mc!, 0, .2, 9], H, { seg: 6 }); break;
    case 'flame': for (const [y, z, w, h, r] of [[2.1, -.02, .1, .3, 0], [2.1, -.03, .13, .27, 1], [2.05, -.09, .09, .26, 1]]) F.grid((u, v) => { const x = (u * 2 - 1) * w; return V(r ? 0 : x, y + v * h, hc + z - v * v * .12 + (r ? x : 0)); }, 5, 10, false, [c, 0, 1, 10], H, { q: (u, v) => [(u * 2 - 1) * .95, v], out: r ? V(1, 0, 0) : V(0, 0, 1) }); band(.018, M.trim); break;
    case 'wings': for (const s of [1, -1]) { F.ball([s * .13, 2.05, hc], [.016, .034, .034], M.trim, H, { seg: 12 }); for (let i = 0; i < 6; i++) { const t = i / 5; F.tube([V(s * .132, 2.05, hc - .005), V(s * (.165 + .012 * i), 2.09 + .035 * (1 - t), hc - .05 - .012 * i), V(s * (.185 + .012 * i), 2.15 + .1 * (1 - t) - .03 * t, hc - .13 - .008 * i), V(s * (.18 + .01 * i), 2.24 + .13 * (1 - t) - .11 * t, hc - .185 - .014 * i)], u => .021 * Math.sin(PI * Math.min(1, .22 + u * .78)) ** .7 + .0008, [c, .12, .55, 4], H, 12, 6, false, .35); } } break;
    // 바람 띠: 옆에서 뒤로 쓸려 올라가 끝이 말림
    case 'gust': for (const s of [1, -1]) { F.ball([s * .13, 2.05, hc], [.018, .038, .038], M.trim, H, { seg: 12 }); for (const [y, l, h, w, k2] of [[2.045, .25, .2, .034, 1], [2.035, .27, .11, .03, .85], [2.022, .24, .035, .024, .7]]) {
      const C = [V(s * .128, y, hc + .045), V(s * .16, y + h * .15, hc - l * .3), V(s * .19, y + h * .55, hc - l * .72), V(s * .205, y + h * 1.0, hc - l)]; for (let i = 1; i <= 8; i++) { const a = i * .6, q = .034 * k2 * (1 - i * .07); C.push(V(s * (.205 + .003 * i), y + h + Math.sin(a) * q, hc - l + (1 - Math.cos(a)) * q)); }
      const c3 = new THREE.CatmullRomCurve3(C), wd = (v: number) => w * (v < .62 ? Math.sin(PI * (.14 + v * .62)) : Math.sin(PI * .524) * Math.max(.12, 1 - (v - .62) / .42)); F.grid((u, v) => { const p = c3.getPoint(v), t = c3.getTangent(v), n = V(0, -t.z, t.y).normalize(), e = (u * 2 - 1) * wd(v); return p.addScaledVector(n, e).add(V(s * (.012 * (1 - (u * 2 - 1) ** 2)), 0, 0)); }, 5, 36, false, m, H, { out: V(s, 0, 0), shade: (u, v) => .84 + .16 * Math.abs(u * 2 - 1) + .1 * Math.sin(v * 30) }); } } break;
    // 구름 물마루: 앞이 크고 뒤로 잦아드는 소용돌이 다섯, 양옆에 작은 것
    case 'cloud': { band(.012, M.trim); const curl = (x: number, a: number, r: number, lean: number) => { const C = V(x, 2.02 + Math.cos(a) * (.135 + r * .8), hc - Math.sin(a) * (.145 + r * .8)), P: THREE.Vector3[] = []; for (let i = 0; i <= 18; i++) { const t = a + PI - .5 + i * .42, q = r * (1 - i * .046); P.push(V(C.x + lean * i * .001, C.y + Math.cos(t) * q, C.z - Math.sin(t) * q)); } F.tube(P, u => r * .3 * (1 - u * .45), m, H, 22, 5, false, 1.5); }; for (const [a, r] of [[.1, .066], [.72, .06], [1.28, .048], [1.75, .036]]) curl(0, a, r, 0);
      const face = (x: number, y: number, r: number, s: number) => { const P: THREE.Vector3[] = [V(x + s * r * 1.9, y - r * .75, hc + .1), V(x + s * r * 1.2, y - r * .95, hc + .118)]; for (let i = 0; i <= 16; i++) { const t = PI * .95 - i * .43, q = r * (1 - i * .05); P.push(V(x + s * Math.sin(t) * q, y + Math.cos(t) * q, hc + .125 + i * .0008)); } F.tube(P, u => r * .27 * Math.min(1, .35 + u * 5) * (1 - u * .45), m, H, 24, 6); };   // 이마에 선 구름 문장: 가운데와 양옆
      face(.012, 2.155, .05, 1); for (const s of [1, -1]) face(s * .078, 2.115, .034, s); break; }
    // 첫 하늘: 뒤통수에 선 살바퀴와 번갈아 뻗는 빛살·번개
    case 'sky': { band(.024, M.trim); const Z = hc - .15, C = V(0, 2.12, Z), at = (a: number, r: number, z = 0) => V(Math.sin(a) * r, C.y + Math.cos(a) * r, Z + z); for (const [r, t] of [[.215, .0115], [.175, .006]]) F.tube(Array.from({ length: 32 }, (_, i) => at(i / 32 * PI * 2, r)), () => t, m, H, 48, 6, true);
      for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; F.tube([at(a, .1), at(a, .215)], () => .0062, m, H, 2, 5); if (Math.abs(a - PI) < 1.1) continue; if (i % 2) { const P = [at(a, .215), at(a + .09, .25), at(a - .03, .262), at(a + .03, .315)]; for (let j = 1; j < 4; j++) F.tube([P[j - 1], P[j]], u => .013 * (1 - (j - 1 + u) / 3.1), lit, H, 2, 5, false, .6); } else F.tube([at(a, .205), at(a, i ? .325 : .37)], u => .026 * (1 - u) + .0006, m, H, 4, 6, false, .45); }
      for (const s of [1, -1]) F.tube([V(s * .11, 2.08, hc - .06), V(s * .15, 2.1, hc - .11), V(s * .172, 2.12, Z)], () => .008, M.trim, H, 6, 5); F.ball([0, 2.09, hc + .152], [.022, .03, .012], M.trim, H, { seg: 6 }); F.ball([0, 2.09, hc + .16], [.013, .02, .01], [0x4aa8ff, .1, .1, 9], H, { seg: 6 }); break; }
    case 'sun': band(.02); for (let i = 0; i < 13; i++) { const a = (i - 6) * .32, r = i % 2 ? .07 : .15 - Math.abs(i - 6) * .008, p = V(Math.sin(a) * .1, 2.09 + Math.cos(a) * .1, hc + .06), d = V(Math.sin(a), Math.cos(a), 0); F.tube([p, p.clone().addScaledVector(d, .02 + r)], u => .023 * (1 - u) + .0006, lit, H, 3, 5, false, .4); } F.ball([0, 2.11, hc + .148], [.024, .024, .012], lit, H, { seg: 14 }); break;
    case 'dial': { const o = (a: number, r: number, z = 0) => V(Math.sin(a) * r, 2.15 + Math.cos(a) * r, hc - .15 + z), hp = (r: number, w: number, q: Mt) => F.tube(Array.from({ length: 36 }, (_, i) => o(i / 36 * PI * 2, r)), () => w, q, H, 44, r > .2 ? 6 : 4, true); hp(.235, .0125, M.trim); hp(.195, .0055, lit); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, big = i % 3 === 0; F.tube([o(a, .235), o(a, big ? .3 : .262)], u => (big ? .017 : .013) * (1 - (big ? .85 : .25) * u), M.trim, H, 3, 5, false, .7); F.tube([o(a, .205, .006), o(a, .226, .006)], () => (big ? .0075 : .0042), lit, H, 2, 5); } for (const [a, l] of [[.6, .18], [-1.15, .12]]) F.tube([o(a, .1, .012), o(a, l * .8, .012), o(a, l + .02, .012)], u => .011 * (1.1 - u), lit, H, 5, 5, false, .5); for (const s of [1, -1]) F.tube([V(s * .1, 2.06, hc - .09), V(s * .17, 2.07, hc - .13), V(s * .222, 2.075, hc - .15)], () => .0075, M.trim, H, 6, 5); band(.014, M.trim); break; }
    // 257 용의 뿔관: 뒤로 휘어 오르는 큰 뿔 한 쌍과 옆 뿔, 정수리의 등가시, 금관과 이마의 혼불
    case 'drake': { const bo: Mt = [c, 0, .5, 4]; for (const s of [1, -1]) { F.tube([V(s * .1, 2.12, hc - .01), V(s * .175, 2.2, hc - .07), V(s * .225, 2.3, hc - .17), V(s * .205, 2.39, hc - .24), V(s * .24, 2.46, hc - .22)], u => .037 * (1 - .95 * u ** 1.3) * (1 + .1 * Math.sin(u * 46) * (1 - u)), bo, H, 20, 6); F.tube([V(s * .126, 2.05, hc - .03), V(s * .205, 2.08, hc - .11), V(s * .275, 2.075, hc - .2), V(s * .32, 2.14, hc - .27)], u => .024 * (1 - .95 * u ** 1.2), bo, H, 9, 5); F.ball([s * .108, 2.12, hc - .01], [.03, .04, .04], M.trim, H, { seg: 7 }); F.tube([V(s * .04, 2.165, hc + .125), V(s * .062, 2.24, hc + .125), V(s * .07, 2.3, hc + .1)], u => .014 * (1 - .92 * u), M.trim, H, 5, 5); }
      for (let i = 0; i < 4; i++) { const z = hc + .06 - i * .075, y = 2.2 - .012 * i * i; F.tube([V(0, y - .02, z), V(0, y + .07 - .008 * i, z - .03), V(0, y + .13 - .02 * i, z - .085)], u => .021 * (1 - .93 * u), bo, H, 5, 6, false, .6); } F.tube([V(0, 2.16, hc + .14), V(0, 2.27, hc + .142), V(0, 2.36, hc + .11)], u => .018 * (1 - .92 * u), M.trim, H, 6, 6); F.ball([0, 2.15, hc + .15], [.02, .028, .014], lit, H, { seg: 10 }); band(.015, M.trim); break; }
    case 'halo': F.tube(Array.from({ length: 32 }, (_, i) => { const a = i / 32 * PI * 2; return V(Math.sin(a) * .2, 2.13 + Math.cos(a) * .2, hc - .15); }), () => .0085, lit, H, 48, 6, true); for (const s of [1, -1]) F.tube([V(s * .1, 2.06, hc - .09), V(s * .16, 2.08, hc - .13), V(s * .193, 2.09, hc - .15)], () => .006, M.trim, H, 6, 5); band(.012, M.trim); break;
    case 'gate': for (let i = 0; i < 7; i++) { const a = (i - 3) * .3, p = V(Math.sin(a) * .09, 2.08 + Math.cos(a) * .06, hc + .02), h = .1 + .055 * Math.cos(a * 1.3); F.tube([p, p.clone().add(V(Math.sin(a) * .06, h * .85, 0)), p.clone().add(V(Math.sin(a) * .07, h, 0))], u => .013 - .004 * u, m, H, 6, 6); } F.tube(Array.from({ length: 13 }, (_, i) => { const a = (i - 6) * .16; return V(Math.sin(a) * .155, 2.075 + Math.cos(a) * .165, hc + .02); }), () => .011, m, H, 24, 6); F.ball([0, 2.105, hc + .15], [.016, .022, .012], [k.gem!, 0, .15, 9], H, { seg: 10 }); band(.014, M.trim); break;
    case 'crown': band(.032); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, p = ring(2.09, .134)(a), h = i % 2 ? .055 : .1; F.tube([p, p.clone().add(V(Math.sin(a) * .018, h, Math.cos(a) * .018))], u => .026 * (1 - u) + .0015, m, H, 5, 6, false, 1); F.ball(p.clone().add(V(Math.sin(a) * .02, h + .006, Math.cos(a) * .02)).toArray() as V3, [.011, .011, .011], m, H, { seg: 8 }); if (!(i % 2)) F.ball(ring(2.084, .141)(a).toArray() as V3, [.01, .012, .01], [0xd02030, .1, .12, 9], H, { seg: 8 }); } break;
    case 'antler': { const w: Mt = [c, .05, .8, 4]; for (const s of [1, -1]) { const P = [V(s * .09, 2.1, hc), V(s * .15, 2.19, hc - .02), V(s * .21, 2.26, hc - .03), V(s * .22, 2.36, hc - .01), V(s * .2, 2.44, hc + .01)]; F.tube(P, u => .019 * (1 - u * .85), w, H, 16, 6); for (const [i, x, y, z] of [[1, .03, .11, .06], [2, .09, .05, -.02], [3, .07, .06, .05], [2, -.03, .1, .05]]) spike(F, [P[i], P[i].clone().add(V(s * x * .6, y * .4, z * .6)), P[i].clone().add(V(s * x, y, z))], .011, w, H); } F.tube(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * PI * 2; return V(Math.sin(a) * .137, 2.075 + .008 * Math.sin(a * 5), hc + Math.cos(a) * .155); }), () => .011, w, H, 48, 5, true); break; }
    case 'sprout': { sprout(F, V(0, 2.155, hc), .11, H, c); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2 + .13, p = ring(2.075, .136)(a), d = V(Math.cos(a), .45, -Math.sin(a) * 1.1).multiplyScalar(i < 6 ? 1 : -1); d.y = .45; d.normalize(); F.tube([p, p.clone().addScaledVector(d, .035).add(V(Math.sin(a) * .012, 0, Math.cos(a) * .012)), p.clone().addScaledVector(d, .07)], u => .015 * Math.sin(PI * Math.min(1, u * .9 + .08)) + .0006, [i % 3 ? c : 0x9cd060, 0, .55, 2], H, 6, 6, false, .35); } break; }
  }
}

/** 군주의 금관: 투구 테 위에 두른 띠와 여덟 뿔(앞이 가장 높음), 뿔 사이 붉은 보석 */
function royalCrown(F: Forge) {
  const m: Mt = [0xe2a434, .68, .32, 1], R = .141, at = (a: number, y: number, r = R) => V(Math.sin(a) * r, y, hc + Math.cos(a) * r * 1.13);
  F.turn(...up(0, hc), [[2.058, R - .008], [2.062, R + .003], [2.07, R + .004], [2.074, R], [2.094, R], [2.098, R + .004], [2.106, R + .003], [2.11, R - .012]], m, H, { k: 1.13, seg: 30 });
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * PI * 2, h = i === 0 ? .15 : i % 2 ? .07 : .112, p = at(a, 2.1), q = at(a, 2.1 + h, R + .024);
    F.tube([p, p.clone().lerp(q, .5).add(V(Math.sin(a) * -.004, 0, Math.cos(a) * -.004)), q], u => .03 * (1 - u) ** .8 + .002, m, H, 4, 6, false, .5); F.ball(q.toArray() as V3, [.013, .013, .013], m, H, { seg: 6 });
    if (!(i % 2)) F.ball(at(a, 2.084, R + .004).toArray() as V3, [.012, .014, .012], [0xd01c30, .1, .12, 9], H, { seg: 6 });
  }
}
/** 얼굴이 드러나는 여자 투구(231): 이마를 두른 보호대와 가운데 뾰족한 이마판, 귀 위로 쓸려 올라간 깃판. 군주는 작은 관. 갑옷마다 어깨판·테 색과 보석 색을 따름. 얼굴 파일이 있을 때만 씀(scene3d) */
function openHelm(F: Forge, k: ArmorLook, M: Pal) {
  const S = M.sho, G: Mt = k.royal ? [0xe2a434, .68, .32, 1] : M.trim, gem: Mt = [k.royal ? 0xd01c30 : k.gem ?? k.mc ?? k.topc ?? k.cape, .1, .14, 9], R = .121, dip = (a: number) => 2.075 + .02 * bell(Math.abs(a), PI, 1.1) - .012 * bell(a, 0, .5), at = (a: number, y: number, r = R) => V(Math.sin(a) * r, dip(a) + y, hc + Math.cos(a) * r * 1.13);
  F.grid((u, v) => { const a = (u * 2 - 1) * PI, w = .02 + .014 * bell(a, 0, .5); return at(a, (v * 2 - 1) * w, R + .006 * Math.sin(v * PI)); }, 40, 4, true, S, H, {});
  for (const e of [1, -1]) F.tube(Array.from({ length: 40 }, (_, i) => { const a = i / 40 * PI * 2; return at(a, e * (.02 + .014 * bell(a, 0, .5)), R + .002); }), () => .0048, G, H, 48, 5, true);
  // 이마판: 위로 뾰족, 아래로 미간까지
  F.grid((u, v) => { const x = u * 2 - 1, y = -.036 + v * .136, w = .034 * Math.sin(PI * Math.min(1, .1 + v * .9)) ** .7; const a = x * w / R; return at(a, y, R + .012 - .008 * x * x - .03 * v * v); }, 8, 12, false, S, H, { out: V(0, 0, 1), shade: u => .8 + .2 * bell(u, .5, .2) });
  F.ball(at(0, .005, R + .016).toArray() as V3, [.013, .018, .009], gem, H, { seg: 12 });
  if (k.royal) for (let i = 0; i < 7; i++) { const q = (i - 3) * .36, h = [.13, .085, .062, .045][Math.abs(i - 3)], p = at(q, .02), t = at(q, .02 + h, R + .012); F.tube([p, p.clone().lerp(t, .5), t], u => .021 * (1 - u) ** .8 + .002, G, H, 5, 6, false, .5); F.ball(t.toArray() as V3, [.009, .009, .009], i % 2 ? G : gem, H, { seg: 8 }); }
  else for (const s of [1, -1]) for (let i = 0; i < 3; i++) F.tube([at(s * 1.05, .004 - i * .014, R + .008), at(s * (1.5 + i * .04), .03 - i * .022, R + .026), at(s * (1.95 + i * .03), .1 - i * .042, R + .05), at(s * (2.2 + i * .03), .165 - i * .058, R + .062)], u => .026 * Math.sin(PI * Math.min(1, .2 + u * .79)) ** .7 + .0008, i === 1 ? M.dark : S, H, 14, 6, false, .32);
  for (const s of [1, -1]) F.tube([at(s * 1.12, -.02, R + .003), at(s * 1.16, -.075, R - .002), at(s * 1.06, -.125, R - .012)], u => .024 * Math.sin(PI * Math.min(1, .3 + u * .68)) + .0008, S, H, 10, 6, false, .3);   // 볼 옆으로 내려온 작은 판
}
/** d 는 촘촘함(1 = 입는 몸). 1 보다 작으면 바닥 전리품용: 투구를 만들지 않음 */
function build(k: ArmorLook, d = 1, bare = false, fem = false, open = false) {
  FEM = fem; try {
    if (k.form === 'leather') { const F = leatherBody(k, palOf(k), d, bare, fem); mark(F, k); if (k.royal && !bare) royalCrown(F); if (fem) femHair(F, !!k.royal, .045); if (open) openHelm(F, k, palOf(k)); return F.done(); }   // 가죽은 따로 지은 옷(v90)
    const M = palOf(k), P2 = k.top === 'plume' || k.top === 'ash' ? { ...M, trim: M.trim } : M;
    return (fem ? femPlate : plateBody)({ d, pal: M, form: k.form, head: F => { if (d < 1 || bare) return; helm(F, k, M); if (!(fem && k.top === 'plume')) crest(F, k, P2); if (k.royal) royalCrown(F); }, extra: F => { if (open) openHelm(F, k, M); mark(F, k); shoulders(F, k); if (fem) femHair(F, !!k.royal, k.helm === 'hood' ? .03 : k.helm === 'nasal' ? .02 : 0); } });
  } finally { FEM = false; }
}
/** 바닥에 떨어진 갑옷의 본(195, lootgeo3d 가 몸통과 어깨만 떼어 씀) */
export const lootBody = (k: string | ArmorLook) => build(typeof k === 'string' ? armorOf(k) : k, .42);
const GA = new Map<string, THREE.BufferGeometry>(), GS = new Map<string, THREE.BufferGeometry>(), KEEP = 4;
const keep = (C: Map<string, THREE.BufferGeometry>, id: string, mk: () => THREE.BufferGeometry) => { let g = C.get(id); if (g) C.delete(id); else g = mk(); C.set(id, g); if (C.size > KEEP) { const o = C.keys().next().value!; C.get(o)!.dispose(); C.delete(o); } return g; };
const idOf = (id?: string | null) => id == null ? 'none' : ARMORS[id] ? id : 'plate';
const lookOf = (id: string | null | undefined, lord: boolean) => lord ? royalOf(armorOf(id)) : armorOf(id);
/** 투구를 벗으면(222) 목 속 사슬·옷깃을 걷음: 얼굴에 달린 목이 그 자리에 들어감 */
function noNeck(g: THREE.BufferGeometry) {
  const P = g.attributes.position, I = g.index!.array, L: number[] = [], on = (i: number) => P.getY(i) > 1.845 && Math.hypot(P.getX(i), P.getZ(i)) < .085; for (let i = 0; i < I.length; i += 3) if (!(on(I[i]) && on(I[i + 1]) && on(I[i + 2]))) L.push(I[i], I[i + 1], I[i + 2]); g.setIndex(L); return g;
}
/** 갑옷 몸(최근 네 벌만 기억). 처음 입을 때만 만듦 */
export const armorGeo = (id?: string | null, lord = false, bare = false, fem = false, open = false) => keep(GA, idOf(id) + (lord ? '@' : '') + (bare ? '!' : '') + (fem ? '~' : '') + (open ? '^' : ''), () => bare || open ? noNeck(build(lookOf(id, lord), 1, true, fem, open)) : build(lookOf(id, lord), 1, false, fem));
export const armorShield = (id?: string | null, lord = false) => keep(GS, idOf(id) + (lord ? '@' : ''), () => shieldGeo(1, palOf(lookOf(id, lord))));
export function knightBase(id?: string | null, fem = false) {
  const root = rigOf(armorGeo(id, false, false, fem), 'knight2', fem ? FBONES : undefined), s = new THREE.Mesh(armorShield(id), new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide })); s.name = 'shield'; if (fem) s.scale.setScalar(.88); root.getObjectByName('farmL')!.add(s); return root;
}
/** 갈아입기: 몸·가림 실루엣·방패 모양만 바꿈 */
/** bare: 투구를 뺀 몸(222, 얼굴은 face3d). open: 얼굴이 드러나는 여자 투구(231) */
export function wear(o: THREE.Object3D, id?: string | null, lord = false, bare = false, fem = false, open = false) {
  const g = armorGeo(id, lord, bare, fem, open), s = armorShield(id, lord); o.traverse(n => { const m = n as THREE.SkinnedMesh; if (m.name === 'knight2') { m.geometry = g; for (const c of m.children) if (c.userData.xr) (c as THREE.SkinnedMesh).geometry = g; } else if (m.name === 'shield') m.geometry = s; });
}
