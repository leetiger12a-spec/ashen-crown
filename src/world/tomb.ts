// 182 일곱 봉인의 지하묘지 지도: 남쪽 계단 → 봉인의 원형 방(상인·봉인돌) → 둘레 여섯 방, 북쪽 깊은 곳에 대사제의 방. 방마다 봉인된 문이 막음. 모양은 render3d/tomb3d.ts
export const TOMB_ROWS = 60, TOMB_ZONE = 57;
const VD = 11, DF = 12, DW = 13;   // map.ts 의 Tl 과 같은 값
export interface TPt { x: number; y: number }
export type TombProp = 'niche' | 'candle' | 'urn' | 'saint' | 'sarc' | 'coffin' | 'grave' | 'bonepile' | 'altar' | 'icecof' | 'spire' | 'drift' | 'roots' | 'books' | 'orrery' | 'braz' | 'chand' | 'stdb' | 'pew';
export interface Chamber { x0: number; y0: number; w: number; h: number; /** 문: 막는 칸들과 가운데 */ gate: TPt[]; g: TPt; /** 문이 서는 방향(0 = 남북으로 지나감, PI/2 = 동서로 지나감) */ ry: number; mobs: (TPt & { k: 'tguard' | 'tpriest' | 'twight' })[] }
const E = Math.PI / 2, N = Math.PI;
/** 방 안 좌표는 띠 안(0~59). TOMB.y0 을 더하면 지도 자리 */
export const TOMB = {
  y0: 0, start: { x: 40.5, y: 51.5 }, up: { x: 40.5, y: 54.6 }, hub: { x: 40.5, y: 30.5, r: 9.4 }, stone: { x: 40.5, y: 29.5 }, shop: { x: 45.6, y: 34.6 }, boss: { x: 40.5, y: 9.2 },
  spikes: [] as (TPt & { o: number })[], hubMobs: [['tguard', 36, 47], ['twight', 44, 46], ['twight', 37.4, 49.6], ['tpriest', 43.6, 49.8]] as const,
  rooms: [] as Chamber[],
  props: [] as (TPt & { k: TombProp; ry: number; r: number })[],
};
export const tat = (p: TPt) => ({ x: p.x, y: p.y + TOMB.y0 });
/** 여섯 방 [x0,y0,w,h] 와 문 [가운데 x, y, 문이 가로막는 쪽] */
const ROOMS: [number, number, number, number, number, number, 'v' | 'h'][] = [
  [6, 41, 17, 13, 24, 47, 'v'], [4, 23, 16, 14, 21, 30, 'v'], [6, 5, 18, 13, 25, 13, 'v'], [57, 5, 18, 13, 55, 13, 'v'], [61, 23, 15, 14, 59, 30, 'v'], [58, 41, 17, 13, 56, 47, 'v'], [31, 3, 19, 14, 40, 18, 'h'],
];
const MOBS: ['tguard' | 'tpriest' | 'twight', number, number][][] = [
  [['tguard', 9, 44], ['twight', 13, 50], ['twight', 19, 44], ['tpriest', 16, 47], ['tguard', 20, 51], ['twight', 9, 51]], [['tguard', 7, 26], ['tpriest', 12, 30], ['twight', 16, 26], ['twight', 7, 34], ['tguard', 16, 34], ['twight', 11, 25]],
  [['twight', 9, 8], ['tguard', 14, 14], ['tpriest', 20, 8], ['twight', 21, 15], ['tguard', 9, 15], ['twight', 15, 8]], [['twight', 60, 8], ['tguard', 66, 14], ['tpriest', 72, 8], ['twight', 72, 15], ['tguard', 60, 15], ['twight', 66, 8]],
  [['tpriest', 64, 26], ['tpriest', 73, 34], ['twight', 65, 30], ['tguard', 73, 26], ['twight', 64, 34], ['twight', 70, 25]], [['tguard', 61, 44], ['tpriest', 66, 44], ['twight', 72, 44], ['twight', 61, 51], ['tguard', 72, 51], ['twight', 67, 51]],
  [['tguard', 33, 13], ['tguard', 47, 13], ['twight', 32, 7], ['twight', 48, 7]],
];
export function buildTomb(g: Uint8Array, shut: Uint8Array, peril: Uint8Array, W: number, y0: number) {
  TOMB.y0 = y0; TOMB.rooms = []; TOMB.props = []; TOMB.spikes = []; g.fill(VD, y0 * W, (y0 + TOMB_ROWS) * W);
  const set = (x: number, y: number, t = DF) => { if (x > 1 && x < W - 2 && y > 1 && y < TOMB_ROWS - 1) g[(y + y0) * W + x] = t; }, get = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= TOMB_ROWS ? VD : g[(y + y0) * W + x], room = (x: number, y: number, w: number, h: number) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j); };
  const { hub } = TOMB; for (let y = 0; y < TOMB_ROWS; y++) for (let x = 0; x < W; x++) if (Math.hypot(x + .5 - hub.x, y + .5 - hub.y) < hub.r) set(x, y);
  room(33, 43, 15, 13); room(39, 39, 3, 5); room(39, 17, 3, 6);   // 들머리 방과 남북 길
  for (const [x, y, w, h] of ROOMS) room(x, y, w, h);
  room(20, 29, 12, 3); room(49, 29, 12, 3); room(22, 46, 12, 3); room(47, 46, 12, 3); room(23, 12, 6, 3); room(26, 12, 3, 14); room(52, 12, 6, 3); room(52, 12, 3, 14); room(26, 23, 8, 3); room(47, 23, 8, 3);
  for (const [x, y, w, h] of ROOMS.slice(0, 6)) for (const [i, j] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]]) set(x + i, y + j, VD);   // 모서리를 깎은 여덟 모 방
  for (const [x, y] of [[33, 6], [47, 6], [33, 11], [47, 11]]) set(x, y, DW);
  for (const [x, y] of [[35, 45], [45, 45], [35, 53], [45, 53]]) set(x, y, DW);
  for (let y = 0; y < TOMB_ROWS; y++) for (let x = 0; x < W; x++) { if (get(x, y) !== VD) continue; let near = false; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (get(x + a, y + b) === DF) near = true; if (near) g[(y + y0) * W + x] = DW; }
  ROOMS.forEach(([x, y, w, h, gx, gy, o], i) => { const gate: TPt[] = []; for (let k = -1; k <= 1; k++) { const p = o === 'v' ? { x: gx, y: gy + k + y0 } : { x: gx + k, y: gy + y0 }; gate.push(p); shut[p.y * W + p.x] = 1; } TOMB.rooms.push({ x0: x, y0: y + y0, w, h, gate, g: { x: gx + .5, y: gy + .5 + y0 }, ry: o === 'v' ? E : 0, mobs: MOBS[i].map(([k, a, b]) => ({ k, x: a + .5, y: b + .5 + y0 })) }); });
  const sp = (x: number, y: number, w: number, h: number, off = 0) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (get(i, j) === DF) { TOMB.spikes.push({ x: i, y: j + y0, o: off }); peril[(j + y0) * W + i] = 1; } };
  sp(27, 29, 1, 3); sp(25, 29, 1, 3, 1.6); sp(53, 29, 1, 3); sp(55, 29, 1, 3, 1.6); sp(28, 46, 1, 3, .8); sp(52, 46, 1, 3, .8); sp(26, 18, 3, 1); sp(26, 20, 3, 1, 1.6); sp(52, 18, 3, 1); sp(52, 20, 3, 1, 1.6);
  const put = (k: TombProp, x: number, y: number, ry = 0, r = 0) => { TOMB.props.push({ k, x, y: y + y0, ry, r }); if (r > 0) for (let b = Math.floor(y - r); b <= y + r; b++) for (let a = Math.floor(x - r); a <= x + r; a++) if (Math.hypot(a + .5 - x, b + .5 - y) < r) shut[(b + y0) * W + a] = 1; };
  // 원형 방: 둘레에 촛대와 성인상, 가운데 봉인돌, 동남쪽에 상인 수레
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * N * 2; put(i % 2 ? 'saint' : 'candle', hub.x + Math.sin(a) * 8.2, hub.y + Math.cos(a) * 8.2, a + N, i % 2 ? .55 : 0); }
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (Math.hypot(a, b) < 1.2) shut[(Math.floor(TOMB.stone.y) + b + y0) * W + Math.floor(TOMB.stone.x) + a] = 1; for (const a of [0, 1]) shut[(Math.floor(TOMB.shop.y) + y0) * W + Math.floor(TOMB.shop.x) + a] = 1;
  // 들머리
  for (const x of [36.5, 44.5]) { put('candle', x, 43.6); put('niche', x + (x < 40 ? 2 : -2), 43, 0); } put('coffin', 34.2, 49.6, E, .5); put('coffin', 46.8, 49.6, -E, .5); put('urn', 34, 54.8, .4); put('urn', 47, 54.6, 1.8); put('bonepile', 46.6, 51.8, 1);
  // 북벽 벽감 + 방마다 다른 세간
  ROOMS.forEach(([x, y, w, h], i) => {
    const cx = x + w / 2, cy = y + h / 2; if (i < 6) for (const k of [.24, .5, .76]) put('niche', x + w * k, y, 0);
    for (const [a, b] of [[1.6, 1.3], [w - 1.6, 1.3]]) put('candle', x + a, y + b);
    if (i === 0) { put('braz', cx, cy + .5, 0, .6); for (const [a, b] of [[4, 4], [w - 4, 4], [4, h - 3.4], [w - 4, h - 3.4]]) put('coffin', x + a, y + b, 0, .5); put('urn', x + 1.4, y + h - 2.4); put('urn', x + w - 1.6, y + 6, 2); put('bonepile', x + 7, y + h - 1.6, .5); }
    if (i === 1) { put('altar', x + 2.6, cy, E, .7); for (const a of [6.5, 9.5, 12.5]) for (const b of [4.6, h - 4.6]) put('pew', x + a, y + b, E, .4); put('saint', x + 1.2, y + 3.2, E); put('saint', x + 1.2, y + h - 3.2, E); put('stdb', x + 4, y + 1.2); put('stdb', x + w - 4, y + 1.2); }
    if (i === 2) { for (const a of [4.4, 9, 13.6]) put('icecof', x + a, y + .3); put('spire', x + 2, y + h - 2.4, .4, .5); put('spire', x + w - 2.4, y + h - 2, 2, .5); put('spire', cx + 1, cy + 1, 1, .6); put('drift', x + 5, y + h - 1.6, .2); put('drift', x + 12.6, y + h - 1.7, 1.2); put('drift', x + 3, cy, 2); }
    if (i === 3) { put('roots', x + 4.6, y, 0); put('roots', x + w - 4.6, y, 0); put('roots', x + w, cy, -E); for (const [a, b] of [[4, 6], [8.4, 8.6], [13.4, 6]]) put('grave', x + a, y + b, .1 * a, .4); put('bonepile', cx + 1.4, y + 3.4, 1.4); put('urn', x + 2, y + h - 2.6); put('bonepile', x + 12, y + h - 2, 2); }
    if (i === 4) { for (const a of [3.4, 7.5, 11.6]) put('books', x + a, y + .55, 0); put('books', x + w - .6, y + 5, -E); put('books', x + w - .6, y + 9, -E); put('altar', cx, cy, 0, .7); put('chand', x + 3, cy - 1, 0); put('chand', x + w - 4, y + h - 3, 1); put('urn', x + 1.6, y + h - 2.4); }
    if (i === 5) { put('orrery', cx, cy, 0, 1.1); for (const [a, b] of [[3, 4], [w - 3, 4], [3, h - 3], [w - 3, h - 3]]) put('sarc', x + a, y + b, 0, .6); put('saint', x + 5.4, y + .8); put('saint', x + w - 5.4, y + .8); }
    if (i === 6) { put('altar', cx, y + 1.6, 0, .7); put('niche', x + 4, y); put('niche', x + w - 4, y); for (const a of [7, w - 7]) put('saint', x + a, y + .9, 0, .5); for (const b of [5, 10]) { put('sarc', x + 1.8, y + b, E, .5); put('sarc', x + w - 1.8, y + b, -E, .5); } put('stdb', cx - 2.6, y + .8); put('stdb', cx + 2.6, y + .8); for (const a of [-6.4, 6.4]) put('candle', cx + a, y + h - 1.6); }
  });
}
