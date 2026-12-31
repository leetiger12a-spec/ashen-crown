// 세트 문양의 모양(3D 201): 세트 4개를 맞추면 발밑에 뜨는 문양. three 없이 점과 줄만(시험에서 바로 부름). 그리기는 setmark3d.ts
// 세트마다 이름·지역에 맞는 다른 그림(M). 표에 없는 새 세트는 갑옷 문장(armor3d mark)에서, 그것도 없거나 이미 쓰였으면 세트 이름에서 저절로 지음 → 세트를 더해도 여기 적을 것이 없음
import { SETS, type SetDef } from '../data/content.ts';
import { SEASONS } from '../data/season.ts';
import { ARMORS } from './armor3d.ts';

export type P2 = [number, number];
/** 한 획: 점들을 이은 줄(굵기 a → b, 반지름 1 기준) 또는 속을 채운 꼴. fr 은 바깥 테(천천히 거꾸로 돎) */
export interface Stroke { p: P2[]; a: number; b: number; fill?: boolean; fr?: boolean }
const PI = Math.PI, W = .024;
const ln = (p: P2[], a = W, b = a): Stroke => ({ p, a, b }), fl = (p: P2[], a = 0): Stroke => ({ p, a, b: a, fill: true });
const cir = (r: number, x = 0, y = 0, n = 48, f = 0, t = PI * 2): P2[] => Array.from({ length: n + 1 }, (_, i) => { const a = f + t * i / n; return [x + Math.sin(a) * r, y + Math.cos(a) * r]; });
/** 소용돌이: 가운데 (x, y), 반지름 r 에서 안으로 말려 들어감 */
const curl = (x: number, y: number, r: number, f: number, t: number, k = .82, n = 16): P2[] => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, a = f + t * u, q = r * (1 - k * u); return [x + Math.sin(a) * q, y + Math.cos(a) * q]; });
/** 부드러운 줄(캣멀롬) */
const sm = (p: P2[], n = 6): P2[] => { const o: P2[] = [], g = (i: number) => p[Math.max(0, Math.min(p.length - 1, i))]; for (let i = 0; i < p.length - 1; i++) { const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; for (let j = 0; j < n; j++) { const t = j / n, q = (k: 0 | 1) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3); o.push([q(0), q(1)]); } } o.push(p[p.length - 1]); return o; };
const mv = (s: Stroke, f: (p: P2) => P2): Stroke => ({ ...s, p: s.p.map(f) });
/** 바깥을 보는 조각(y = 가운데서 먼 정도)을 n 번 둘러놓음 */
const rep = (n: number, L: Stroke[], f = 0): Stroke[] => Array.from({ length: n }, (_, i) => { const a = f + i / n * PI * 2, c = Math.cos(a), s = Math.sin(a); return L.map(q => mv(q, ([x, y]) => [x * c + y * s, y * c - x * s])); }).flat();
const mir = (L: Stroke[]) => [...L, ...L.map(q => mv(q, ([x, y]) => [-x, y]))];
const dot = (x: number, y: number, r: number): Stroke => ln([[x, y], [x, y]], r);
/** 양끝이 뾰족한 잎·마름모 */
const kite = (y0: number, y1: number, w: number, m = .4, x = 0): Stroke => fl([[x, y0], [x + w, y0 + (y1 - y0) * m], [x, y1], [x - w, y0 + (y1 - y0) * m]]);
const lens = (y0: number, y1: number, w: number): P2[] => { const o: P2[] = [], n = 8; for (let i = 0; i <= n; i++) o.push([w * Math.sin(PI * i / n) ** .8, y0 + (y1 - y0) * i / n]); for (let i = n - 1; i > 0; i--) o.push([-w * Math.sin(PI * i / n) ** .8, y0 + (y1 - y0) * i / n]); o.push([0, y0]); return o; };
/** 로그 소용돌이 팔: r0 에서 r1 까지 turn 바퀴 */
const arm = (r0: number, r1: number, turn: number, a: number, b: number, f = 0, n = 26): Stroke => ln(Array.from({ length: n + 1 }, (_, i) => { const u = i / n, r = r0 * (r1 / r0) ** u, t = f + turn * PI * 2 * u; return [Math.sin(t) * r, Math.cos(t) * r] as P2; }), a, b);

/** 문양: 이름이 곧 그림. 세트마다 하나 */
export const M = {
  shield: () => [...rep(4, [ln([[-.2, .86], [-.1, .9], [0, .97], [.1, .9], [.2, .86], [.19, .64], [.11, .5], [0, .4], [-.11, .5], [-.19, .64], [-.2, .86]], .026), ln([[0, .86], [0, .52]], .02), ln([[-.1, .73], [.1, .73]], .02)]), ...rep(4, [ln([[0, .36], [0, .84]], .034, .006), ln([[-.08, .44], [.08, .44]], .02)], PI / 4)],
  oath: () => rep(6, [ln(cir(.36, 0, .62, 34), .026), dot(0, .98, .045)]),
  ember: () => [...rep(7, [kite(.5, 1, .085, .34), kite(.44, .62, .035, .5, .2)]), ...rep(7, [ln([[-.13, .4], [-.03, .34], [.05, .42], [.13, .37]], .02, .008)], .2)],
  wave: () => [...rep(5, [ln([...sm([[-.5, .5], [-.36, .53], [-.2, .68], [-.04, .9], [.13, .96]], 6), ...curl(.13, .78, .18, 0, PI * 1.75, .72, 16)], .014, .034), ln(sm([[-.3, .42], [-.12, .5], [.02, .62], [.1, .66]], 6), .01, .022)])],
  frost: () => [...rep(6, [ln([[0, .2], [0, 1]], .03, .022), ...mir([ln([[0, .48], [.13, .62]], .024, .016), ln([[0, .64], [.17, .82]], .026, .014), ln([[0, .82], [.09, .92]], .02, .012)])]), ln(cir(.34, 0, 0, 6), .02)],
  gale: () => [...rep(4, [arm(.3, 1, .3, .075, .006), ln([[.26, .84], [.18, .68], [.27, .66], [.17, .47]], .032, .006)])],
  eclipse: () => [...rep(3, [fl([...cir(.38, 0, .62, 26, PI * .42, PI * 1.33), ...cir(.33, .087, .738, 24, PI * 1.69, -PI * 1.21)]), dot(.12, .78, .07)]), ...rep(3, [kite(.5, .94, .04, .5)], PI / 3)],
  star: () => [...rep(4, [kite(.16, 1.02, .11, .22)]), ...rep(4, [kite(.16, .72, .08, .26)], PI / 4), ...rep(8, [dot(0, .82, .026), ln([[0, .82], [.2, .66]], .009)], PI / 8)],
  rune: () => [ln(cir(.92, 0, 0, 4), .028), ln(cir(.92, 0, 0, 4, PI / 4), .028), ...rep(8, [fl([[0, .72], [.05, .79], [0, .86], [-.05, .79]])]), ...rep(4, mir([ln([[.05, .36], [.05, .52], [.14, .46]], .02)]))],
  hush: () => [...rep(3, [ln(cir(.46, 0, 1.06, 20, PI * .72, PI * .56), .036), ...[-.52, -.26, 0, .26, .52].map(a => ln([[Math.sin(PI + a) * .46, 1.06 + Math.cos(PI + a) * .46], [Math.sin(PI + a * 1.06) * .6, 1.06 + Math.cos(PI + a * 1.06) * .6]], .02, .008))]), ln(cir(1, 0, 0, 60), .016), ...rep(3, [dot(0, .84, .05)], PI / 3)],
  blaze: () => rep(7, [ln(sm([[-.02, .42], [.09, .56], [-.03, .76], [.05, 1.04]], 6), .085, .003), ln(sm([[.17, .46], [.24, .58], [.17, .76]], 5), .036, .003)]),
  dawn: () => rep(3, [ln([[-.44, .54], [.44, .54]], .026, .026), ln(cir(.2, 0, .54, 18, -PI / 2, PI), .028), ...[-1.15, -.58, 0, .58, 1.15].map(a => ln([[Math.sin(a) * .28, .54 + Math.cos(a) * .28], [Math.sin(a) * .46, .54 + Math.cos(a) * .46]], .034, .006)), ln([[-.24, .45], [.24, .45]], .014), ln([[-.12, .38], [.12, .38]], .012)]),
  sun: () => [ln(cir(.5), .03), ...rep(12, [fl([[-.085, .58], [.085, .58], [0, 1]])]), ...rep(12, [ln(sm([[0, .58], [.03, .67], [-.02, .76], [.01, .84]], 4), .022, .006)], PI / 12)],
  halo: () => [...rep(3, [ln(cir(.6, 0, .4, 44), .022), ln(cir(.5, 0, .4, 40), .01)]), ...rep(3, [dot(0, 1, .05), dot(0, .56, .034)])],
  cloud: () => rep(5, [ln(curl(-.16, .66, .17, -PI * .5, PI * 2.1, .8), .028, .012), ln(curl(.06, .8, .2, -PI * .75, PI * 2.2, .82), .03, .012), ln(curl(.25, .64, .13, -PI * .3, PI * 2.1, .8), .024, .01), ln(sm([[-.33, .6], [-.2, .47], [.04, .43], [.3, .49], [.44, .44]], 5), .024, .008)]),
  gate: () => rep(4, [ln([[-.24, .4], [-.24, .74], [-.17, .9], [0, 1], [.17, .9], [.24, .74], [.24, .4], [-.24, .4]], .03), ln([[-.09, .42], [-.09, .9]], .015), ln([[.09, .42], [.09, .9]], .015), ln([[-.22, .56], [.22, .56]], .014), ln([[-.22, .74], [.22, .74]], .014)]),
  crown: () => [ln(cir(.46), .03), ...rep(5, [ln([[-.4, .56], [-.2, .62], [0, .98], [.2, .62], [.4, .56]], .032), dot(0, 1.02, .062), fl([[0, .56], [.055, .66], [0, .78], [-.055, .66]])]), ...rep(5, [dot(0, .72, .036)], PI / 5)],
  roots: () => rep(5, [ln(sm([[0, .22], [.05, .4], [-.03, .56], [.05, .74], [-.02, 1.02]], 5), .05, .006), ln(sm([[-.01, .5], [.16, .6], [.22, .74], [.38, .88]], 5), .036, .005), ln(sm([[.02, .42], [-.17, .52], [-.25, .66], [-.22, .84]], 5), .032, .005), ln(sm([[.2, .68], [.13, .82], [.18, .98]], 4), .02, .004), ln(sm([[-.24, .64], [-.38, .7], [-.44, .8]], 4), .018, .004)]),
  leaf: () => [...rep(8, [ln(lens(.42, .98, .13), .02), ln([[0, .4], [0, .84]], .014, .006)]), ...rep(8, [fl(lens(.36, .54, .045))], PI / 8)],
  wind: () => rep(3, [ln([...sm([[-.92, .1], [-.72, .42], [-.4, .7], [0, .84], [.2, .84]], 6), ...curl(.2, .62, .22, 0, PI * 1.9, .78)], .008, .045), ln([...sm([[-.66, .02], [-.52, .28], [-.28, .48], [-.06, .53]], 6), ...curl(-.06, .39, .14, 0, PI * 1.8, .72)], .006, .036), ln(sm([[-.5, .86], [-.2, 1], [.14, 1.03], [.5, .9]], 6), .028, .004)]),
  vortex: () => [...rep(2, [arm(.2, 1, .95, .02, .07), arm(.24, .92, .8, .008, .022, .5)]), ...rep(10, [ln([[.03, .98], [-.03, 1.12]], .018, .008)])],
  bolt: () => rep(6, [fl([[-.07, .34], [.05, .34], [.02, .55], [.13, .55], [-.04, 1.05], [-.01, .7], [-.12, .7]]), ln([[.12, .58], [.2, .7], [.15, .76], [.24, .9]], .02, .005)]),
  wheel: () => [ln(cir(.84), .034), ln(cir(.7, 0, 0, 44), .012), ln(cir(.26, 0, 0, 24), .026), ...rep(8, [ln([[0, .26], [0, .84]], .018), fl([[0, .4], [.05, .5], [0, .62], [-.05, .5]]), fl([[-.07, .9], [.07, .9], [0, 1.08]])])],
  lamp: () => [...rep(5, [fl([[-.2, .8], [0, .97], [.2, .8]]), ln([[-.13, .8], [-.19, .6], [-.12, .4], [.12, .4], [.19, .6], [.13, .8]], .03), ln([[-.17, .36], [.17, .36]], .022), fl(lens(.45, .76, .075)), dot(0, 1.02, .04)]), ...rep(5, [ln(sm([[-.4, .9], [-.2, .74], [0, .7], [.2, .74], [.4, .9]], 5), .018), dot(0, .62, .035), dot(0, .84, .03)], PI / 5)],
  horn: () => [...rep(3, mir([ln(sm([[.07, .36], [.3, .46], [.42, .68], [.3, .98]], 6), .085, .003)])), ...rep(3, [fl([[-.09, .6], [.09, .6], [0, .84]]), ln([[0, .22], [.04, .34], [-.03, .42], [0, .56]], .02, .01)])],
  // 208 Lv 300~600 세트
  rose: () => [...rep(6, [fl(lens(.3, .62, .15))]), ...rep(6, [ln(lens(.5, 1, .2), .026)], PI / 6), ...rep(3, [ln(sm([[.02, .24], [.1, .14], [-.08, .06]], 5), .03, .01)])],
  shardring: () => [...rep(9, [fl([[-.03, .62], [.09, .5], [.05, 1.02], [-.05, .86]])]), ln(cir(.42, 0, 0, 9), .024), ...rep(9, [ln([[0, .42], [0, .16]], .012, .004)], PI / 9)],
  skullveil: () => [...rep(4, [ln(cir(.24, 0, .66, 26, -PI * .75, PI * 1.5), .034), fl(cir(.055, -.09, .66, 10)), fl(cir(.055, .09, .66, 10)), ln([[-.17, .49], [-.11, .36], [-.05, .47], [0, .34], [.05, .47], [.11, .36], [.17, .49]], .02)]), ...rep(4, [ln(sm([[0, .98], [.08, .84], [-.05, .72], [.02, .58]], 5), .03, .004)], PI / 4)],
  talon: () => rep(3, [...[-.3, 0, .3].map(x => ln(sm([[x * .5, .2], [x * 1.1, .5], [x * 1.25 + .06, .78], [x + .2, 1.02]], 6), .075, .003)), dot(0, .14, .06)]),
  scales: () => [...rep(12, [fl([[-.1, .84], [0, 1], [.1, .84], [0, .74]])]), ...rep(12, [ln([[-.12, .62], [0, .5], [.12, .62]], .026)], PI / 12), ...rep(6, [kite(.1, .44, .06, .5)])],
  plumes: () => [...rep(4, [...[-.62, -.32, 0, .32, .62].map(a => ln(sm([[0, .22], [Math.sin(a) * .34, .22 + Math.cos(a) * .34], [Math.sin(a * 1.25) * .74, .2 + Math.cos(a * 1.25) * .76]], 6), .012, .05)), dot(0, .22, .06)])],
  galaxy: () => [...rep(2, [arm(.16, 1.02, .5, .1, .012), ...[.34, .52, .7, .86].map((r2, i) => dot(Math.sin(1.1 + i * .55) * r2, Math.cos(1.1 + i * .55) * r2, .036 - .004 * i))]), dot(0, 0, .13), ln(cir(.24), .014)],
  clock: () => [ln(cir(.8), .03), ln(cir(.66, 0, 0, 44), .012), ...rep(12, [fl([[-.07, .82], [.07, .82], [.045, .96], [-.045, .96]])]), ...rep(12, [ln([[0, .56], [0, .63]], .02)]), ...rep(4, [fl(lens(.4, .62, .045))]), kite(-.1, .5, .06, .7), fl([[-.08, -.03], [-.36, .1], [-.02, .08]]), dot(0, 0, .07)],   // 245
  wyrm: () => [...[1, -1].flatMap(k => [fl(sm([[k * .2, .3], [k * .46, .52], [k * .5, .82], [k * .34, .98], [k * .66, .84], [k * .7, .5], [k * .44, .2]], 5)), fl([[k * .42, .06], [k * .84, .2], [k * .46, -.1]]), fl([[k * .1, .12], [k * .34, .24], [k * .3, .06]]), fl([[k * .16, -.62], [k * .24, -.62], [k * .18, -.9]]), ln([[k * .1, -.36], [k * .13, -.46]], .03)]), ln(sm([[0, .46], [.24, .36], [.4, .1], [.3, -.16], [.24, -.56], [0, -.66], [-.24, -.56], [-.3, -.16], [-.4, .1], [-.24, .36], [0, .46]], 5), .04), kite(0, .24, .05, .4)],   // 257 용 머리뼈
} satisfies Record<string, () => Stroke[]>;
export type Mark = keyof typeof M;

/** 세트 → [문양, 색]. 색은 갑옷 그림의 문장·보석 빛. 새 세트는 적지 않아도 됨 */
const LOOK: Record<string, [Mark, number]> = {
  guard: ['shield', 0xb9c4d4], silver: ['oath', 0xd4dcec], ashen: ['ember', 0xff8a4a], tide: ['wave', 0x4fd0b8], ignis: ['horn', 0xf0483a], rime: ['frost', 0xa8dcff], storm: ['gale', 0xf2dc6a], void: ['eclipse', 0xa878ff], star: ['star', 0xdce8ff],
  origin: ['rune', 0x3fe0d0], silent: ['hush', 0xa9b6cc], flame: ['blaze', 0xff8438], dawn: ['dawn', 0xffcf8a], sun: ['sun', 0xffcf50], halo: ['halo', 0xfff0c0], noera: ['cloud', 0xc4e2ff], iser: ['gate', 0x3cc8b4], kair: ['crown', 0xf0b848],
  veyr: ['roots', 0x74dc68], orw: ['leaf', 0xb4e86c], eil: ['wind', 0x8cecc8], tes: ['vortex', 0x6aa8ff], urv: ['bolt', 0x58c4ff], arv: ['wheel', 0xffe690], hes: ['lamp', 0xff9668],
  crm: ['rose', 0xff4458], gla: ['shardring', 0x9ceaff], pht: ['skullveil', 0x58ffb8], drd: ['talon', 0xb868ff], drc: ['scales', 0xffc040], phx: ['plumes', 0xff8c38], csm: ['galaxy', 0xd8d0ff], aeo: ['clock', 0x7cffe4], imm: ['wyrm', 0x8affb8],
};
/** 갑옷 문장(armor3d) → 비슷한 문양. 표에 없는 세트가 씀 */
const FROM: Record<string, Mark> = { lace: 'oath', wave: 'wave', stars: 'star', rune: 'rune', flame: 'blaze', sun: 'sun', filigree: 'halo', cloud: 'cloud', gate: 'gate', crown: 'crown', roots: 'roots', wind: 'wind', vine: 'leaf', storm: 'vortex', rain: 'bolt', wheel: 'wheel', ice: 'frost', lamp: 'lamp' };

const seedOf = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h % 2147483646 + 1; };
const rng = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
/** 이름에서 지은 문양: 좌우가 같은 글자 하나를 둘러놓음. 획은 이름에서, 개수와 사이 장식은 몇 번째로 지은 것인지(nth)에서 정해 서로 안 겹침 */
export function seal(id: string, nth = 0): Stroke[] {
  const R = rng(seedOf(id)); for (let i = 0; i < 5; i++) R(); const n = [4, 7, 3, 6, 5][nth % 5], wide = Math.min(.42, 1.7 / n), L: Stroke[] = [], G = (y: number) => y * .15 + .4, pt = (): P2 => [wide * (1 + Math.floor(R() * 3)) / 3, G(Math.floor(R() * 5))];
  L.push(ln([[0, G(0)], [0, G(3 + Math.floor(R() * 2))]], .03)); for (let i = 0; i < 2; i++) { const a: P2 = [0, G(i * 2 + Math.floor(R() * 2))], b = pt(), c: P2 = [b[0], G(Math.floor(R() * 5))], bend = R() < .5; L.push(...mir([ln(bend ? sm([a, b, c], 6) : [a, b, c], .03, R() < .5 ? .008 : .03)])); if (R() < .6) L.push(...mir([dot(c[0], c[1], .05)])); }
  return [...rep(n, L), ...rep(n, [[dot(0, .62, .05), dot(0, .8, .03)], [kite(.34, .94, .06)], [ln(cir(.13, 0, .7, 18), .024)]][(nth + Math.floor(nth / 5)) % 3], PI / n)];
}

export interface SetLook { id: string; k: Mark | 'seal'; c: number; /** 1 은은 ~ 5 화려 */ tier: number; strokes: Stroke[] }
/** 세트가 셀수록 화려하게. 4개 효과의 공격력으로 나눔 */
export const tierOf = (s: Pick<SetDef, 'b4'>) => { const a = s.b4.atk ?? 0; return a < 12 ? 1 : a < 32 ? 2 : a < 56 ? 3 : a < 80 ? 4 : 5; };
/** 너무 어두운 색은 밝혀 씀 */
const bright = (c: number) => { const v = [c >> 16 & 255, c >> 8 & 255, c & 255], m = Math.max(...v, 1), k = Math.max(1, 225 / m); return v.reduce((a, x) => a << 8 | Math.min(255, Math.round(x * k)), 0); };

/** 테: 단계가 오를수록 겹이 늘고, 끊기는 자리·구슬은 세트마다 다름 */
function frame(id: string, tier: number): Stroke[] {
  const R = rng(seedOf(id + '#')); for (let i = 0; i < 5; i++) R(); const o: Stroke[] = [], n = 3 + Math.floor(R() * 6), gap = .25 + R() * .5, kind = Math.floor(R() * 3), ring = (r: number, w: number, m: number, g: number) => { for (let i = 0; i < m; i++) o.push(ln(cir(r, 0, 0, Math.ceil(60 / m), (i + g / 2) / m * PI * 2, (1 - g) / m * PI * 2), w)); };
  if (tier >= 2) ring(1.13, .012, tier === 2 ? n : 1, tier === 2 ? gap : 0);
  if (tier >= 3) ring(1.2, .014, n, gap);
  if (tier >= 4) o.push(...rep(n * 2, kind === 0 ? [dot(0, 1.2, .034)] : kind === 1 ? [fl([[0, 1.15], [.035, 1.2], [0, 1.25], [-.035, 1.2]])] : [ln([[-.03, 1.16], [0, 1.24], [.03, 1.16]], .012)], PI / n / 2));
  if (tier >= 5) o.push(...rep(48, [ln([[0, 1.14], [0, 1.165]], .007)]), ...rep(n, [kite(1.1, 1.3, .045, .5)]));
  return o.map(s => ({ ...s, fr: true }));
}
const memo = new Map<string, SetLook>();
/** 세트의 문양. all 은 시험용(지금 세트에 새 세트를 더해 봄) */
export function setLook(id: string, all: SetDef[] = SETS): SetLook | null {
  const s = all.find(q => q.id === id); if (!s) return null; const old = all === SETS ? memo.get(id) : undefined; if (old) return old;
  const am = ARMORS[s.pieces.find(p => ARMORS[p]) ?? ''], tier = tierOf(s); let k: Mark | 'seal', c: number, nth = 0;
  if (LOOK[id]) [k, c] = LOOK[id];
  else { const used = new Set<string>(Object.values(LOOK).map(q => q[0])), pick = (q: SetDef) => { const w = FROM[ARMORS[q.pieces.find(p => ARMORS[p]) ?? '']?.mark ?? '']; return w && !used.has(w) ? w : 'seal'; }; for (const q of all) { if (q.id === id) break; if (LOOK[q.id]) continue; const w = pick(q); if (w === 'seal') nth++; else used.add(w); } k = pick(s); c = bright(am?.gem ?? am?.crack ?? am?.mc ?? am?.topc ?? 0xd8c8a8); }
  const r: SetLook = { id, k, c, tier, strokes: [...(k === 'seal' ? seal(id, nth) : M[k]()), ...frame(id, tier)] }; if (all === SETS) memo.set(id, r); return r;
}

/** 246 도전 전장 바닥의 큰 문양. 크루서블은 이번 주 짐이 그림을, 은총이 색을 정함(주마다 다른 바닥). '@trial:짐:은총' · '@rush' · '@duel' */
const AR_MARK: Record<string, Mark> = { swift: 'gale', iron: 'scales', fury: 'blaze', burst: 'bolt', rain: 'eclipse', dry: 'skullveil', split: 'shardring', mend: 'roots', horde: 'talon', hour: 'clock', giant: 'horn', kings: 'crown', rush: 'crown', duel: 'star' }, AR_COL: Record<string, number> = { chain: 0xffb040, leech: 0xff5468, spark: 0x7cc8ff, focus: 0xb488ff, might: 0xff7a30, rush: 0xffd060, duel: 0x6cb8ff };
export function arenaLook(id: string): SetLook { const [m, b, g] = id.slice(1).split(':'), k = AR_MARK[b ?? m] ?? 'rune', c = AR_COL[g ?? m] ?? (m === 'season' ? SEASONS[+g - 1]?.col : 0) ?? 0xffb040; return { id, k, c, tier: 4, strokes: [...M[k](), ln(cir(1.12, 0, 0, 72), .022), ln(cir(1.2, 0, 0, 72), .01), ...rep(12, [fl([[-.03, 1.12], [.03, 1.12], [0, 1.3]])])] }; }

/** 판 한 변의 반(문양 반지름 1 기준), 글자처럼 또렷하게 남길 거리 범위 */
export const HALF = 1.42, FAR = .16;
/** 획들까지의 거리를 N×N 그림 둘(문양·테)로. 값 0~255: 255 = 획 속, 128 = 가장자리, 0 = 멀리. 획 둘레만 채워 가벼움 */
export function bake(S: Stroke[], N = 256): Uint8Array {
  const out = new Uint8Array(N * N * 2), D = [new Float32Array(N * N).fill(FAR), new Float32Array(N * N).fill(FAR)], px = HALF * 2 / N, at = (v: number) => (v + HALF) / px - .5, lo = (v: number) => Math.max(0, Math.floor(at(v))), hi = (v: number) => Math.min(N - 1, Math.ceil(at(v)));
  for (const s of S) {
    const d = D[s.fr ? 1 : 0], P = s.p, m = P.length;
    if (s.fill) {
      const X = P.map(p => p[0]), Y = P.map(p => p[1]);
      for (let j = lo(Math.min(...Y) - FAR); j <= hi(Math.max(...Y) + FAR); j++) for (let i = lo(Math.min(...X) - FAR); i <= hi(Math.max(...X) + FAR); i++) {
        const x = (i + .5) * px - HALF, y = (j + .5) * px - HALF; let e = 1e9, inn = false;
        for (let a = 0, b = m - 1; a < m; b = a++) { const ax = X[a], ay = Y[a], bx = X[b] - ax, by = Y[b] - ay, l = bx * bx + by * by, t = l ? Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / l)) : 0; const u = x - ax - bx * t, w = y - ay - by * t; e = Math.min(e, u * u + w * w); if (ay > y !== Y[b] > y && x < bx * (y - ay) / by + ax) inn = !inn; }
        const k = j * N + i, q = Math.sqrt(e), v = inn ? -q : q; if (v < d[k]) d[k] = v;
      }
      continue;
    }
    for (let a = 1; a < m; a++) {
      const [ax, ay] = P[a - 1], bx = P[a][0] - ax, by = P[a][1] - ay, l = bx * bx + by * by, w0 = s.a + (s.b - s.a) * (a - 1) / (m - 1), w1 = s.a + (s.b - s.a) * a / (m - 1), r = FAR + Math.max(w0, w1);
      for (let j = lo(Math.min(ay, ay + by) - r); j <= hi(Math.max(ay, ay + by) + r); j++) for (let i = lo(Math.min(ax, ax + bx) - r); i <= hi(Math.max(ax, ax + bx) + r); i++) {
        const x = (i + .5) * px - HALF - ax, y = (j + .5) * px - HALF - ay, t = l ? Math.max(0, Math.min(1, (x * bx + y * by) / l)) : 0, u = x - bx * t, w = y - by * t, v = Math.sqrt(u * u + w * w) - w0 - (w1 - w0) * t, k = j * N + i; if (v < d[k]) d[k] = v;
      }
    }
  }
  for (let i = 0; i < N * N; i++) for (const c of [0, 1]) out[i * 2 + c] = Math.round(Math.max(0, Math.min(1, .5 - D[c][i] / FAR * .5)) * 255);
  return out;
}
/** 지금 4개를 맞춘 세트(조각은 네 칸뿐이라 많아야 하나) */
export const setOn = (n: Record<string, number>) => { for (const k in n) if (n[k] >= 4) return k; return null; };
