// 175 지하던전 「가라앉은 왕들의 길」: 층마다 지도 60줄(G24부터). 방·굴 모양과 문·함정·횃대·상자 자리를 여기서 모두 정함.
// 새 층은 FLOORS 에 하나를 더하고 H(map.ts)·지역 이름표를 늘리면 됨. 놀이 규칙은 game/depths.ts, 3D 모양은 render3d/depth3d.ts.
export const DEPTH_ROWS = 60, DEPTH_ZONE = 49;   // 1층 = 구역 49, 2층 = 50 …
const VD = 11, DF = 12, DW = 13, WA = 2, HS = 10;   // map.ts 의 Tl 과 같은 값(서로 부르는 고리를 만들지 않으려고 숫자로)

export type PropKind = 'rack' | 'cot' | 'bars' | 'cage' | 'grave' | 'coffin' | 'dummy' | 'bonepile' | 'mush' | 'shelf' | 'spore' | 'husk' | 'stalag' | 'icecof' | 'spire' | 'fall' | 'icestat' | 'drift'
  | 'anvil' | 'forge' | 'crucible' | 'lavafall' | 'ingot' | 'mould' | 'coal' | 'hoist' | 'throne' | 'kstat' | 'sarc' | 'stdb' | 'hoard' | 'armor' | 'fallen' | 'altar' | 'chand';
export interface Pt { x: number; y: number }
export interface Floor {
  n: number; name: string; zone: number; /** 첫 줄 */ y0: number;
  /** 들어와서 서는 자리 */ start: Pt; /** 올라가는 계단·내려가는 계단 */ up: Pt; down: Pt;
  braz: Pt[]; /** 가시 칸(o: 박자 늦춤 초) */ spikes: (Pt & { o: number })[]; vents: (Pt & { r: number; o: number })[]; /** 무너지는 바닥 칸 */ pits: Pt[];
  /** 내려가는 계단 구멍 칸(북쪽 벽에 붙음). 맨 아래층은 비어 있고 down 은 지상으로 나가는 문 */ well: Pt[];
  /** 잠긴 문이 막는 칸 */ gate: Pt[]; /** 금 간 벽 칸 */ secret: Pt[]; chest: Pt & { ry: number };
  mobs: (Pt & { k: string })[]; elite: Pt & { k: string; n: string }; /** 층 보스(없는 층도 있음) */ boss?: Pt;
  /** 다가가면 터지는 것(4층 부푼 버섯·5층 고드름·6층 용암 틈·7층 왕의 문장). 세기와 때는 balance DEPTH.trig */ trig: Pt[];
  props: (Pt & { k: PropKind; ry: number })[];
}
type Grid = Uint8Array;
/** 층을 그리는 붓. 좌표는 층 안에서 (0~79, 0~59) */
class Pen {
  private g: Grid; private W: number; private y0: number; private hash: (x: number, y: number, s?: number) => number; private noise: (x: number, y: number, s?: number) => number;
  constructor(g: Grid, W: number, y0: number, hash: Pen['hash'], noise: Pen['noise']) { this.g = g; this.W = W; this.y0 = y0; this.hash = hash; this.noise = noise; }
  get(x: number, y: number) { return x < 0 || y < 0 || x >= this.W || y >= DEPTH_ROWS ? VD : this.g[(y + this.y0) * this.W + x]; }
  set(x: number, y: number, t: number) { if (x > 1 && x < this.W - 2 && y > 1 && y < DEPTH_ROWS - 2) this.g[(y + this.y0) * this.W + x] = t; }
  /** 울퉁불퉁한 굴방 */
  cave(cx: number, cy: number, rx: number, ry: number, s = 1) { for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++) for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) { const a = Math.atan2(y - cy, x - cx), k = 1 + (this.noise(Math.cos(a) * 1.6 + 5 + s, Math.sin(a) * 1.6 + 5, 400 + s) - .5) * .55; if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < k) this.set(x, y, DF); } }
  room(x: number, y: number, w: number, h: number, t = DF) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, t); }
  /** 굽이진 굴: 점을 차례로 이음, w 칸 너비 */
  tun(L: [number, number][], w = 3, wob = 1.4, s = 1) {
    for (let i = 0; i < L.length - 1; i++) { const [ax, ay] = L[i], [bx, by] = L[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay) * 2), nx = -(by - ay) / (n / 2), ny = (bx - ax) / (n / 2);
      for (let k = 0; k <= n; k++) { const u = k / n, o = Math.sin(u * Math.PI) * (this.noise(u * 3 + i * 7 + s * 11, s * 3.7, 401) - .5) * 2 * wob * 2, cx = ax + (bx - ax) * u + nx * o, cy = ay + (by - ay) * u + ny * o; for (let j = 0; j < w; j++) for (let q = 0; q < w; q++) this.set(Math.round(cx - (w - 1) / 2 + q), Math.round(cy - (w - 1) / 2 + j), DF); } } }
  /** 곧은 복도(가로 먼저, 세로 나중) */
  hall(ax: number, ay: number, bx: number, by: number, w = 3) { const o = Math.floor(w / 2); for (let x = Math.min(ax, bx) - o; x <= Math.max(ax, bx) + o; x++) for (let j = 0; j < w; j++) this.set(x, ay - o + j, DF); for (let y = Math.min(ay, by) - o; y <= Math.max(ay, by) + o; y++) for (let j = 0; j < w; j++) this.set(bx - o + j, y, DF); }
  /** 네모 안의 바닥 칸들 */
  tiles(x: number, y: number, w: number, h: number): Pt[] { const o: Pt[] = []; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (this.get(i, j) === DF) o.push({ x: i, y: j }); return o; }
  walls() { for (let y = 0; y < DEPTH_ROWS; y++) for (let x = 0; x < this.W; x++) { if (this.get(x, y) !== VD) continue; let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const t = this.get(x + dx, y + dy); if (t === DF || t === WA || t === HS) near = true; } if (near) this.g[(y + this.y0) * this.W + x] = DW; } }
  h(x: number, y: number, s: number) { return this.hash(x, y, s); }
}
type Spec = Omit<Floor, 'n' | 'zone' | 'y0' | 'trig'> & { trig?: Pt[] };
const pr = (L: [PropKind, number, number, number][]) => L.map(([k, x, y, ry]) => ({ k, x, y, ry })), mb = (L: [string, number, number][]) => L.map(([k, x, y]) => ({ k, x: x + .5, y: y + .5 })), pt = (L: [number, number][]) => L.map(([x, y]) => ({ x: x + .5, y: y + .5 }));
const N = 0, WEST = Math.PI / 2;   // 벽 방향: 등을 북벽에 / 서벽에
const spike = (L: Pt[], o = 0) => L.map(p => ({ ...p, o }));
/** 1층 묘지 굴: 흙을 파낸 굽이진 굴과 석관 방 */
function floor1(p: Pen): Spec {
  p.cave(10, 10, 6, 5, 1); p.cave(28, 9, 8, 5, 2); p.cave(47, 13, 6, 5, 3); p.cave(67, 10, 7, 5, 4); p.cave(68, 30, 6, 6, 5); p.cave(48, 31, 9, 6, 6); p.cave(27, 29, 7, 5, 7); p.cave(10, 33, 5, 6, 8); p.cave(12, 50, 6, 5, 9); p.cave(32, 48, 8, 6, 10); p.cave(54, 49, 5, 4, 11); p.cave(70, 49, 6, 5, 12); p.cave(38, 20, 3, 2.6, 13);
  p.tun([[10, 10], [20, 12], [28, 9]], 3, 1.2, 1); p.tun([[28, 9], [38, 8], [47, 13]], 3, 1.2, 2); p.tun([[47, 13], [57, 15], [67, 10]], 3, 1.6, 3); p.tun([[67, 10], [71, 20], [68, 30]], 3, 1.4, 4); p.tun([[68, 30], [59, 28], [48, 31]], 3, 1.2, 5); p.tun([[48, 31], [38, 33], [27, 29]], 3, 1.4, 6);
  p.tun([[27, 29], [18, 27], [10, 33]], 3, 1.2, 7); p.tun([[10, 33], [7, 42], [12, 50]], 3, 1.0, 8); p.tun([[12, 50], [22, 53], [32, 48]], 3, 1.4, 9); p.tun([[32, 48], [43, 46], [54, 49]], 3, 1.4, 10); p.tun([[28, 9], [25, 19], [27, 29]], 3, 1.4, 11); p.tun([[48, 31], [52, 41], [54, 49]], 3, .6, 12); p.tun([[54, 49], [70, 49]], 3, 0, 13); p.tun([[38, 20], [34, 22]], 1, 0, 14); p.room(33, 25, 2, 1); p.set(34, 24, DF); p.set(33, 24, VD); p.set(34, 23, DF); p.set(34, 22, DF); p.room(70, 44, 4, 4);
  return {
    name: '묘지 굴', start: { x: 10.5, y: 11.5 }, up: { x: 8.5, y: 8.5 }, down: { x: 72, y: 47.3 }, well: p.tiles(71, 44, 2, 2),
    braz: [{ x: 12.5, y: 9.5 }, { x: 68.5, y: 12.5 }, { x: 28.5, y: 31.5 }, { x: 51.5, y: 50.5 }],
    spikes: [...spike(p.tiles(37, 6, 2, 6)), ...spike(p.tiles(56, 12, 1, 7)), ...spike(p.tiles(58, 12, 1, 7), 1.6), ...spike(p.tiles(17, 24, 2, 7)), ...spike(p.tiles(22, 49, 1, 8)), ...spike(p.tiles(24, 48, 1, 9), 1.6)],
    vents: [{ x: 9, y: 36, r: 1.8, o: 0 }, { x: 13, y: 48, r: 1.8, o: 2 }, { x: 66, y: 28, r: 1.8, o: 1 }, { x: 70, y: 33, r: 1.8, o: 4 }],
    pits: p.tiles(49, 38, 7, 4), gate: p.tiles(62, 46, 1, 7), secret: [{ x: 34, y: 24 }], chest: { x: 38.5, y: 18.6, ry: N },
    mobs: [['ghoul', 27, 7], ['rat', 31, 10], ['ashwg', 24, 9], ['rat', 45, 12], ['ghoul', 49, 15], ['ashwg', 47, 10], ['ghoul', 65, 8], ['rat', 69, 11], ['ghoul', 67, 30], ['ghoul', 70, 27], ['ashwg', 65, 32], ['skel', 46, 29], ['skel', 51, 32], ['ghoul', 43, 33], ['ashwg', 49, 34], ['rat', 26, 27], ['rat', 29, 28], ['ghoul', 10, 31], ['ghoul', 9, 34], ['ashwg', 12, 49], ['ghoul', 11, 52], ['skel', 28, 46], ['skel', 36, 50], ['rat', 53, 47], ['ashwg', 56, 50]].map(([k, x, y]) => ({ k: k as string, x: +x + .5, y: +y + .5 })),
    elite: { k: 'ghoul', n: '열쇠지기 무덤 주인', x: 32.5, y: 47.5 },
    props: [['coffin', 25, 5.7, N], ['coffin', 29, 5.2, N], ['grave', 32.5, 6.2, .1], ['grave', 44.5, 9.9, -.1], ['grave', 47, 9, .05], ['grave', 49.5, 9.6, .12], ['coffin', 44.5, 26.4, N], ['coffin', 50, 26.2, N], ['bonepile', 48.5, 31.5, .4], ['bonepile', 54, 33.5, 2], ['grave', 65.5, 25.8, 0], ['grave', 69, 25.2, .1], ['bonepile', 8, 29.4, 1], ['grave', 9, 46.6, -.1], ['grave', 12, 46, .06], ['grave', 15, 46.8, .1], ['coffin', 29.5, 43.5, N], ['coffin', 34, 43.2, N], ['bonepile', 37.5, 47, 3], ['bonepile', 39.8, 21.5, 1.5], ['grave', 69, 6.4, 0], ['coffin', 25.5, 25.7, N]].map(([k, x, y, ry]) => ({ k: k as PropKind, x: +x, y: +y, ry: +ry })),
  };
}
/** 2층 해골 병영: 곧은 복도와 네모난 방, 가운데 기둥 선 연병장 */
function floor2(p: Pen): Spec {
  p.room(5, 5, 11, 9); p.room(22, 4, 14, 10); p.room(43, 4, 14, 10); p.room(64, 5, 11, 10); p.room(27, 20, 26, 15); p.room(5, 20, 13, 9); p.room(5, 34, 13, 9); p.room(62, 22, 12, 11); p.room(61, 42, 14, 12); p.room(29, 43, 13, 9); p.room(6, 49, 12, 8); p.room(47, 38, 9, 7); p.room(47, 50, 7, 6);
  p.hall(15, 9, 22, 9); p.hall(36, 9, 43, 9); p.hall(57, 9, 64, 9); p.hall(69, 14, 69, 22); p.hall(29, 14, 29, 20); p.hall(50, 14, 50, 20); p.hall(18, 24, 27, 24); p.hall(53, 27, 62, 27); p.hall(11, 28, 11, 34); p.hall(68, 33, 68, 42); p.hall(35, 34, 35, 43); p.hall(18, 38, 23, 38); p.hall(23, 38, 23, 47); p.hall(23, 47, 29, 47); p.hall(50, 34, 50, 38); p.hall(42, 47, 61, 47); p.hall(18, 52, 35, 52);
  for (const y of [23, 27, 31]) for (const x of [32, 36, 43, 47]) p.set(x, y, DW);   // 연병장 기둥 열두 개
  p.set(50, 49, DF);
  return {
    name: '해골 병영', start: { x: 9.5, y: 9.5 }, up: { x: 7.5, y: 7.5 }, down: { x: 10, y: 52.3 }, well: p.tiles(9, 49, 2, 2),
    braz: [{ x: 12.5, y: 7.5 }, { x: 72.5, y: 7.5 }, { x: 40.5, y: 21.5 }, { x: 38.5, y: 45.5 }],
    spikes: [...spike(p.tiles(38, 7, 1, 5)), ...spike(p.tiles(40, 7, 1, 5), 1.6), ...spike(p.tiles(59, 7, 2, 5)), ...spike(p.tiles(67, 17, 5, 1)), ...spike(p.tiles(67, 19, 5, 1), 1.6), ...spike(p.tiles(21, 22, 2, 5)), ...spike(p.tiles(56, 25, 1, 5)), ...spike(p.tiles(58, 25, 1, 5), 1.6), ...spike(p.tiles(33, 38, 5, 2))],
    vents: [{ x: 11.5, y: 31, r: 1.6, o: 0 }, { x: 50.5, y: 41, r: 1.9, o: 2 }],
    pits: p.tiles(67, 36, 3, 3), gate: p.tiles(25, 50, 1, 5), secret: [{ x: 50, y: 49 }], chest: { x: 48.6, y: 50.7, ry: N },
    mobs: [['skel', 25, 7], ['skel', 32, 10], ['ashwg', 28, 8], ['skel', 46, 7], ['skel', 53, 10], ['wraith', 50, 8], ['dknight', 68, 9], ['skel', 72, 12], ['skel', 34, 25], ['skel', 40, 25], ['skel', 45, 25], ['skel', 34, 29], ['skel', 40, 30], ['skel', 45, 29], ['dknight', 40, 33], ['rat', 8, 23], ['rat', 14, 26], ['skel', 11, 24], ['wraith', 9, 38], ['skel', 14, 40], ['dknight', 65, 26], ['skel', 70, 30], ['rat', 52, 41], ['wraith', 32, 47], ['dknight', 38, 49]].map(([k, x, y]) => ({ k: k as string, x: +x + .5, y: +y + .5 })),
    elite: { k: 'dknight', n: '열쇠지기 백골 대장', x: 68.5, y: 47.5 },
    props: [['rack', 24, 4.05, N], ['rack', 27.5, 4.05, N], ['rack', 33, 4.05, N], ['rack', 22.05, 11.8, WEST], ['cot', 45, 5.3, N], ['cot', 47.5, 5.3, N], ['cot', 52.5, 5.3, N], ['cot', 55, 5.3, N], ['cot', 6.5, 21.3, N], ['cot', 9, 21.3, N], ['cot', 13.5, 21.3, N], ['cot', 16, 21.3, N], ['cot', 6.5, 35.3, N], ['cot', 9, 35.3, N], ['cot', 14.5, 35.3, N], ['dummy', 38.5, 27.4, .3], ['dummy', 41.6, 27.4, -.2], ['dummy', 34.5, 33.2, .1], ['rack', 64, 22.05, N], ['rack', 71.5, 22.05, N], ['rack', 62.05, 30, WEST], ['rack', 63.5, 42.05, N], ['rack', 73, 42.05, N], ['bonepile', 73, 51.5, 1], ['bonepile', 54.2, 43.2, 2], ['rack', 31, 43.05, N], ['cot', 40.5, 44.3, N], ["bonepile", 52.4, 54, .5]].map(([k, x, y, ry]) => ({ k: k as PropKind, x: +x, y: +y, ry: +ry })),
  };
}
/** 3층 물 찬 감옥: 두 줄 긴 복도에 늘어선 감방, 가운데 물에 잠긴 큰 방 */
function floor3(p: Pen): Spec {
  p.room(4, 4, 12, 8); p.room(24, 4, 14, 8); p.room(50, 4, 14, 8); p.room(5, 17, 69, 4); p.room(5, 38, 69, 4); p.room(5, 24, 13, 11); p.room(62, 24, 13, 11); p.room(24, 24, 32, 11); p.room(33, 49, 16, 8); p.room(60, 47, 9, 5);
  p.hall(8, 11, 8, 18); p.hall(16, 7, 24, 7); p.hall(38, 7, 50, 7); p.hall(57, 11, 57, 18); p.hall(11, 20, 11, 25); p.hall(68, 20, 68, 25); p.hall(11, 34, 11, 39); p.hall(68, 34, 68, 39); p.hall(39, 20, 39, 25); p.hall(39, 34, 39, 39); p.hall(41, 41, 41, 49); p.hall(18, 29, 24, 29); p.hall(56, 29, 62, 29);
  // 감방: 위 복도 북쪽, 아래 복도 남쪽. 문 자리는 한 칸
  const cells: number[] = [], low: number[] = []; for (const x of [13, 19, 25, 31, 37, 43, 49, 62, 68]) { p.room(x, 13, 4, 3); p.set(x + 1, 16, DF); cells.push(x); } for (const x of [6, 12, 18, 24, 30, 47, 53, 61, 68]) { p.room(x, 43, 4, 3); p.set(x + 1, 42, DF); low.push(x); }
  p.set(62, 46, DF);   // 숨은 방으로 난 틈(61번 감방 뒷벽)
  for (const [x, y, w, h] of [[26, 26, 10, 3], [43, 26, 11, 3], [26, 31, 10, 3], [43, 31, 11, 3], [20, 18, 12, 1], [43, 18, 11, 1], [18, 39, 14, 1], [48, 39, 12, 1], [7, 31, 3, 3], [64, 31, 3, 3]]) p.room(x, y, w, h, WA);
  return {
    name: '물 찬 감옥', start: { x: 8.5, y: 8.5 }, up: { x: 6.5, y: 6.5 }, down: { x: 36, y: 52.3 }, well: p.tiles(35, 49, 2, 2),
    braz: [{ x: 12.5, y: 6.5 }, { x: 57.5, y: 5.5 }, { x: 39.5, y: 29.5 }, { x: 41.5, y: 40.5 }],
    spikes: [...spike(p.tiles(43, 5, 1, 5)), ...spike(p.tiles(45, 5, 1, 5), 1.6), ...spike(p.tiles(35, 17, 1, 4)), ...spike(p.tiles(58, 27, 2, 5)), ...spike(p.tiles(20, 27, 1, 5)), ...spike(p.tiles(22, 27, 1, 5), 1.6), ...spike(p.tiles(34, 38, 1, 4)), ...spike(p.tiles(45, 38, 1, 4), 1.6)],
    vents: [{ x: 15, y: 19.5, r: 1.8, o: 0 }, { x: 60, y: 19.5, r: 1.8, o: 3 }, { x: 14, y: 40.5, r: 1.8, o: 1.5 }, { x: 64, y: 40.5, r: 1.8, o: 4.5 }],
    pits: [], gate: p.tiles(39, 45, 5, 1), secret: [{ x: 62, y: 46 }], chest: { x: 64.5, y: 47.7, ry: N },
    mobs: [['drown', 28, 7], ['drown', 34, 9], ['leech', 54, 7], ['drown', 60, 9], ['jelly', 24, 20], ['drown', 30, 17], ['leech', 48, 20], ['jelly', 52, 17], ['wraith', 38, 19], ['drown', 9, 27], ['leech', 14, 29], ['priest', 11, 32], ['drown', 38, 26], ['drown', 41, 32], ['jelly', 30, 29], ['jelly', 49, 30], ['priest', 39, 27], ['drown', 16, 41], ['leech', 26, 38], ['jelly', 50, 41], ['drown', 56, 38], ['wraith', 40, 43], ['skel', 21, 14], ['skel', 51, 14], ['skel', 32, 44], ['skel', 55, 44]].map(([k, x, y]) => ({ k: k as string, x: +x + .5, y: +y + .5 })),
    elite: { k: 'drown', n: '열쇠지기 익사한 간수장', x: 69.5, y: 28.5 }, boss: { x: 43.5, y: 53.5 },
    props: [...cells.map(x => ({ k: 'bars' as PropKind, x: x + 1.5, y: 16.5, ry: 0 })), ...low.map(x => ({ k: 'bars' as PropKind, x: x + 1.5, y: 42.5, ry: 0 })), ...[['cage', 66, 25.2, .3], ['cage', 72, 26, -.2], ['cage', 27, 5, .5], ['cage', 53, 5, 1], ['cage', 8, 25.6, .2], ['bonepile', 15, 14, 1], ['bonepile', 45, 14.2, 2], ['bonepile', 14.5, 45, 3], ['bonepile', 70.4, 44.8, 1], ['cot', 27.4, 14, N], ['cot', 64.6, 14, N], ['cot', 21, 44, N], ['cot', 49.6, 44, N], ['rack', 35, 4.05, N], ['rack', 61, 4.05, N], ['rack', 73, 24.05, N], ['bonepile', 66, 50.2, 2]].map(([k, x, y, ry]) => ({ k: k as PropKind, x: +x, y: +y, ry: +ry }))],
  };
}
/** 4층 독버섯 굴: 젖은 흙굴에 사람 키만 한 버섯 숲. 부푼 버섯은 다가가면 터짐 */
function floor4(p: Pen): Spec {
  p.cave(40, 9, 7, 5, 21); p.cave(20, 11, 8, 5, 22); p.cave(8, 26, 5, 6, 23); p.cave(23, 31, 9, 6, 24); p.cave(10, 48, 6, 5, 25); p.cave(28, 49, 7, 5, 26); p.cave(47, 30, 8, 7, 27); p.cave(62, 11, 8, 6, 28); p.cave(70, 29, 5, 6, 29); p.cave(70, 49, 6, 5, 30); p.cave(44, 50, 3.4, 2.8, 31);
  p.tun([[40, 9], [30, 13], [20, 11]], 3, 1.2, 21); p.tun([[20, 11], [10, 16], [8, 26]], 3, 1.2, 22); p.tun([[8, 26], [15, 30], [23, 31]], 3, 1, 23); p.tun([[23, 31], [35, 28], [47, 30]], 3, 1.4, 24); p.tun([[8, 26], [6, 38], [10, 48]], 3, 1.2, 25); p.tun([[10, 48], [19, 51], [28, 49]], 3, 1, 26); p.tun([[28, 49], [30, 40], [23, 31]], 3, 1.4, 27);
  p.tun([[40, 9], [51, 7], [62, 11]], 3, 1.2, 28); p.tun([[62, 11], [68, 20], [70, 29]], 3, 1.2, 29); p.tun([[70, 29], [62, 33], [47, 30]], 3, 1, 30); p.tun([[47, 30], [54, 41], [56, 49]], 3, .8, 31); p.tun([[56, 49], [70, 49]], 3, 0, 32); p.room(70, 44, 4, 4); p.room(35, 50, 7, 1);
  p.room(20, 32, 5, 3, WA); p.room(21, 31, 3, 1, WA); p.room(44, 33, 4, 2, WA);
  return {
    name: '독버섯 굴', start: { x: 40.5, y: 10.5 }, up: { x: 38.5, y: 7.5 }, down: { x: 72, y: 47.3 }, well: p.tiles(71, 44, 2, 2),
    braz: pt([[42, 8], [10, 24], [51, 28], [58, 48]]),
    spikes: [...spike(p.tiles(29, 9, 1, 8)), ...spike(p.tiles(31, 9, 1, 8), 1.6), ...spike(p.tiles(52, 4, 2, 7)), ...spike(p.tiles(18, 48, 1, 6)), ...spike(p.tiles(20, 48, 1, 6), 1.6)],
    vents: [{ x: 18, y: 9, r: 1.9, o: 0 }, { x: 24, y: 28, r: 1.9, o: 2 }, { x: 63, y: 9, r: 1.9, o: 1 }, { x: 28, y: 47, r: 1.9, o: 3 }, { x: 45, y: 27, r: 1.9, o: 4.5 }],
    trig: pt([[14, 13], [9, 20], [15, 29], [31, 30], [34, 27], [39, 30], [6, 36], [29, 41], [45, 6], [57, 9], [67, 18], [69, 24], [63, 32], [54, 31], [52, 38], [24, 50]]),
    pits: p.tiles(66, 14, 3, 2), gate: p.tiles(62, 46, 1, 7), secret: [{ x: 38, y: 50 }], chest: { x: 45, y: 48.7, ry: N },
    mobs: mb([['ghoul', 24, 10], ['ashwg', 17, 13], ['jelly', 22, 13], ['ghoul', 15, 10], ['leech', 8, 28], ['ghoul', 6, 24], ['ashwg', 11, 29], ['jelly', 19, 29], ['leech', 26, 33], ['barkg', 28, 29], ['ghoul', 22, 28], ['ashwg', 17, 34], ['ghoul', 9, 46], ['leech', 12, 50], ['ghoul', 26, 51], ['obsid', 31, 47], ['jelly', 29, 52], ['leech', 58, 12], ['ghoul', 65, 9], ['ashwg', 61, 8], ['barkg', 64, 13], ['obsid', 69, 31], ['ghoul', 72, 27], ['jelly', 43, 27], ['ghoul', 50, 33]]),
    elite: { k: 'barkg', n: '열쇠지기 포자 어미', x: 47.5, y: 30.5 },
    props: pr([['mush', 44.5, 6.6, .3], ['mush', 35.4, 11, 2], ['spore', 41, 12.6, 1], ['mush', 21, 7.8, 0], ['shelf', 23.4, 7, N], ['shelf', 37, 6, N], ['shelf', 43.4, 5, N], ['shelf', 62.4, 6, N], ['shelf', 66, 6, N], ['shelf', 24.4, 26, N], ['mush', 14.6, 9, 1.4], ['stalag', 25.6, 14, .4], ['spore', 19, 15, 2], ['husk', 24, 7.4, N], ['mush', 5.2, 29.4, 2.4], ['spore', 11.6, 25, .6], ['mush', 5, 23.4, 1], ['mush', 27.6, 26.6, .8], ['mush', 16.4, 27.4, 2.6], ['mush', 26.4, 35.6, 4], ['spore', 19.4, 35.8, 3], ['stalag', 30, 33.6, 1.5], ['spore', 25.6, 31.4, 5], ['husk', 21, 26.6, N], ['mush', 7, 51, .5], ['spore', 13.4, 46.4, 1.2], ['stalag', 8.2, 44.8, 2], ['mush', 25, 45.6, 1.8], ['mush', 32.6, 51.4, 3], ['husk', 28.4, 45.4, N], ['spore', 23.6, 52, .2],
      ['mush', 42.6, 25.6, .4], ['mush', 52.4, 35, 1.9], ['mush', 41.4, 34.4, 3.3], ['mush', 49.4, 24.8, 5], ['spore', 45.4, 36.2, .9], ['spore', 53.6, 27, 2.2], ['husk', 46, 24.4, N], ['stalag', 40.4, 29, 0], ['mush', 58.6, 7.6, 1], ['mush', 67.4, 8.4, 2.8], ['mush', 59, 15.4, 4.4], ['spore', 63.4, 16, 1], ['stalag', 56.4, 11.6, 2.5], ['husk', 63.6, 6.2, N], ['mush', 73, 31.6, .6], ['mush', 66.6, 26.4, 2], ['spore', 72, 24.6, 3], ['mush', 66.4, 52, 1.1], ['mush', 74, 51.4, 2.3], ['spore', 69.4, 52.6, 0], ['bonepile', 74.2, 48.4, 1], ['spore', 42.6, 51.6, 1]]),
  };
}
/** 5층 얼음 무덤: 얼음 관이 늘어선 긴 전당과 얼어붙은 왕비의 방 */
function floor5(p: Pen): Spec {
  p.room(5, 5, 12, 10); p.room(24, 4, 31, 9); p.room(62, 5, 12, 11); p.room(62, 24, 12, 11); p.room(27, 19, 26, 17); p.room(5, 22, 13, 11); p.room(5, 43, 15, 11); p.room(26, 43, 28, 13); p.room(63, 43, 9, 7);
  p.hall(17, 9, 24, 9); p.hall(55, 9, 62, 9); p.hall(68, 16, 68, 24); p.hall(53, 28, 62, 28); p.hall(18, 27, 27, 27); p.hall(11, 15, 11, 22); p.hall(11, 33, 11, 43); p.hall(40, 13, 40, 19); p.hall(40, 36, 40, 43);
  for (const [x, y] of [[27, 19], [52, 19], [27, 35], [52, 35]]) for (const [a, b] of [[0, 0], [1, 0], [0, 1]]) p.set(x + (x < 40 ? a : -a), y + (y < 25 ? b : -b), VD);   // 여덟 모 큰 방
  for (const y of [23, 31]) for (const x of [32, 47]) p.set(x, y, DW); for (const x of [31, 48]) for (const y of [47, 52]) p.set(x, y, DW); p.set(67, 35, DF); p.room(67, 36, 1, 7);
  return {
    name: '얼음 무덤', start: { x: 9.5, y: 10.5 }, up: { x: 7.5, y: 8.5 }, down: { x: 52, y: 46.3 }, well: p.tiles(51, 43, 2, 2),
    braz: pt([[13, 8], [71, 7], [36, 27], [37, 45]]),
    spikes: [...spike(p.tiles(20, 8, 1, 3)), ...spike(p.tiles(57, 8, 1, 3)), ...spike(p.tiles(59, 8, 1, 3), 1.6), ...spike(p.tiles(67, 19, 3, 1)), ...spike(p.tiles(67, 21, 3, 1), 1.6), ...spike(p.tiles(10, 37, 3, 1)), ...spike(p.tiles(10, 39, 3, 1), 1.6), ...spike(p.tiles(22, 26, 1, 3))],
    vents: [], trig: pt([[29, 8], [35, 9], [40, 7], [46, 9], [51, 8], [11, 18], [65, 11], [70, 13], [56, 28], [59, 28], [33, 27], [40, 23], [45, 29], [39, 33], [24, 27], [14, 27], [8, 29], [11, 35], [9, 47], [15, 50], [67, 30]]),
    pits: [], gate: p.tiles(39, 39, 3, 1), secret: [{ x: 67, y: 39 }], chest: { x: 67.5, y: 48.2, ry: N },
    mobs: mb([['skel', 28, 10], ['frost', 33, 7], ['skel', 38, 10], ['rimek', 43, 7], ['skel', 48, 10], ['frost', 53, 7], ['yeti', 67, 9], ['frwolf', 71, 12], ['frwolf', 65, 13], ['rimek', 66, 27], ['witch', 71, 31], ['skel', 30, 26], ['frost', 36, 31], ['rimek', 43, 31], ['witch', 49, 27], ['frwolf', 35, 21], ['skel', 45, 21], ['yeti', 10, 27], ['skel', 15, 24], ['frwolf', 7, 30], ['witch', 15, 31], ['rimek', 9, 49], ['skel', 15, 46], ['frost', 12, 52], ['frwolf', 17, 51]]),
    elite: { k: 'rimek', n: '열쇠지기 서리 묘지기', x: 69.5, y: 28.5 }, boss: { x: 40.5, y: 50.5 },
    props: pr([['fall', 9.5, 5, N], ['icestat', 14.5, 5.4, N], ['spire', 6, 13.6, 1], ...[26.5, 30.5, 34.5, 45.5, 49.5, 53].map((x): [PropKind, number, number, number] => ['icecof', x, 4.3, N]), ['fall', 38, 4, N], ['fall', 42, 4, N], ['spire', 25, 12, .4], ['drift', 33, 12.2, .3], ['drift', 47.6, 12.3, 1.2], ['spire', 54, 12, 2],
      ['icestat', 64.5, 5.4, N], ['fall', 68, 5, N], ['spire', 73, 14.6, 1], ['drift', 63.4, 14.6, 2], ['fall', 65, 24, N], ['icecof', 72, 24.3, N], ['spire', 63.2, 33.4, .5], ['drift', 72.4, 33.6, 1], ['icestat', 32, 19.4, N], ['icecof', 35.4, 19.3, N], ['icecof', 45.6, 19.3, N], ['icestat', 49, 19.4, N], ['spire', 29, 33.4, .2], ['spire', 50.6, 33.2, 2.2], ['drift', 35, 34.4, .6], ['drift', 46.6, 34.3, 2], ['spire', 40.5, 27.6, 1.2], ['icecof', 7, 22.3, N], ['fall', 10.5, 22, N], ['icecof', 15.6, 22.3, N], ['drift', 6.4, 31.6, 1],
      ['spire', 16.6, 31.8, 0], ['icecof', 7, 43.3, N], ['icestat', 15.5, 43.4, N], ['fall', 18, 43, N], ['spire', 6.2, 52.4, 2], ['drift', 18, 52.6, .8], ['icestat', 33, 43.4, N], ['fall', 29, 43, N], ['icecof', 44.4, 43.3, N], ['fall', 47.5, 43, N], ['spire', 27.2, 54.4, .4], ['spire', 52.6, 54.2, 1.4], ['drift', 35, 54.6, .2], ['drift', 46, 54.6, 2.4], ['drift', 64.4, 48.4, 0], ['spire', 71, 44, 1]]),
  };
}
/** 6층 용암 제련소: 가운데 큰 화로 방을 용암 못 넷이 둘러쌈. 아래 가운데서 들어와 양쪽 날개로 돌아 올라감 */
function floor6(p: Pen): Spec {
  p.room(34, 46, 13, 10); p.room(5, 44, 17, 11); p.room(4, 22, 15, 14); p.room(4, 4, 16, 11); p.room(58, 44, 17, 11); p.room(60, 23, 14, 13); p.room(60, 4, 15, 12); p.room(27, 20, 26, 17); p.room(29, 4, 22, 9); p.room(22, 9, 5, 5); p.set(21, 11, DF); p.set(20, 11, DF);
  p.hall(22, 50, 34, 50); p.hall(47, 50, 58, 50); p.hall(11, 36, 11, 44); p.hall(11, 15, 11, 22); p.hall(67, 36, 67, 44); p.hall(67, 16, 67, 23); p.hall(19, 28, 27, 28); p.hall(53, 28, 60, 28); p.hall(40, 13, 40, 20);
  for (const [x, y] of [[29, 22], [45, 22], [29, 31], [45, 31]]) { p.room(x, y, 6, 4, HS); p.set(x + (x < 40 ? 6 : -1), y + (y < 27 ? 1 : 2), HS); }
  p.room(8, 48, 4, 3, HS); p.room(68, 47, 4, 3, HS); p.room(9, 27, 5, 3, HS); p.room(12, 28, 3, 3, HS); p.room(66, 28, 4, 3, HS); p.room(8, 8, 3, 3, HS); p.room(66, 8, 4, 2, HS);
  return {
    name: '용암 제련소', start: { x: 40.5, y: 52.5 }, up: { x: 37.5, y: 48.5 }, down: { x: 46, y: 7.3 }, well: p.tiles(45, 4, 2, 2),
    braz: pt([[43, 48], [16, 24], [63, 33], [37, 34]]),
    spikes: [...spike(p.tiles(26, 49, 1, 3)), ...spike(p.tiles(29, 49, 1, 3), 1.6), ...spike(p.tiles(52, 49, 1, 3)), ...spike(p.tiles(55, 49, 1, 3), 1.6), ...spike(p.tiles(10, 17, 3, 1)), ...spike(p.tiles(10, 19, 3, 1), 1.6), ...spike(p.tiles(22, 27, 1, 3)), ...spike(p.tiles(24, 27, 1, 3), 1.6), ...spike(p.tiles(56, 27, 1, 3), .8), ...spike(p.tiles(66, 19, 3, 1)), ...spike(p.tiles(66, 21, 3, 1), 1.6)],
    vents: [], trig: pt([[17, 47], [14, 52], [7, 45], [62, 46], [65, 52], [73, 45], [6, 25], [16, 33], [7, 33], [14, 6], [6, 12], [17, 12], [62, 25], [71, 26], [71, 33], [62, 13], [71, 13], [63, 6], [37, 25], [43, 25], [40, 32], [32, 28], [48, 29], [32, 9], [39, 6]]),
    pits: p.tiles(66, 40, 3, 2), gate: p.tiles(39, 16, 3, 1), secret: [{ x: 20, y: 11 }], chest: { x: 24.5, y: 10.2, ry: N },
    mobs: mb([['imp', 15, 46], ['obsid', 18, 52], ['imp', 6, 52], ['priest', 13, 45], ['dknight', 61, 48], ['imp', 64, 45], ['obsid', 73, 52], ['imp', 66, 53], ['golem', 7, 31], ['imp', 16, 30], ['dknight', 6, 24], ['priest', 14, 24], ['obsid', 13, 13], ['imp', 16, 8], ['golem', 6, 6], ['dknight', 62, 27], ['priest', 72, 24], ['imp', 71, 30], ['obsid', 63, 31], ['golem', 72, 7], ['imp', 63, 11], ['obsid', 68, 13], ['dknight', 36, 23], ['dknight', 45, 28], ['priest', 41, 35], ['imp', 35, 28], ['golem', 33, 7], ['priest', 41, 9]]),
    elite: { k: 'golem', n: '열쇠지기 쇳물 거상', x: 40.5, y: 28.5 },
    props: pr([['anvil', 44.6, 54, .5], ['coal', 35.4, 54.6, 1], ['forge', 40.5, 46, N], ['lavafall', 10, 44, N], ['ingot', 6.2, 47, .6], ['forge', 15.5, 44, N], ['crucible', 13.6, 49.6, .4], ['mould', 18.6, 49, WEST], ['coal', 6.4, 53.6, 2], ['hoist', 20.4, 46, -.6], ['lavafall', 70, 44, N], ['forge', 64.5, 44, N], ['anvil', 62.6, 50.6, 1.2], ['ingot', 73.4, 49, 0], ['mould', 65, 48, .1], ['coal', 59.4, 53.4, .4],
      ['forge', 7.5, 22, N], ['crucible', 6.2, 29, 0], ['anvil', 9.6, 25.4, .8], ['hoist', 16.8, 26.2, 1], ['ingot', 11, 34, 2], ['coal', 17.6, 34.4, 1.6], ['rack', 14.5, 22, N], ['lavafall', 9.5, 4, N], ['forge', 15.5, 4, N], ['mould', 13.6, 10.6, .2], ['crucible', 5.6, 9.6, 1], ['coal', 18.4, 5.6, 0], ['ingot', 7, 13.4, .3],
      ['forge', 65, 23, N], ['lavafall', 69.5, 23, N], ['anvil', 63.8, 28.6, .3], ['hoist', 72.4, 28, 2.6], ['ingot', 72.6, 34.4, 1], ['coal', 61.4, 34.6, 2], ['lavafall', 67.8, 4, N], ['forge', 62.5, 4, N], ['crucible', 72.6, 10, 2], ['mould', 64.4, 11, WEST], ['coal', 73.6, 14.4, 1], ['anvil', 61.8, 9, .2],
      ['lavafall', 32, 20, N], ['lavafall', 48, 20, N], ['crucible', 36.6, 27.4, .3], ['crucible', 44.4, 31, 2], ['anvil', 38, 31.6, .9], ['ingot', 43.6, 24.2, .2], ['hoist', 28.2, 27.4, .8], ['hoist', 51.6, 30, 3.6], ['forge', 36.5, 20, N], ['forge', 44.5, 20, N], ['coal', 35.8, 35.6, .8], ['rack', 32.5, 4, N], ['forge', 36.5, 4, N], ['ingot', 30.6, 11, .5], ['anvil', 36, 8.4, 1], ['mould', 48.6, 10.6, 0], ['rack', 42, 4, N]]),
  };
}
/** 7층 왕의 방: 가운데 줄을 따라 현관 → 열주 회랑 → 옥좌의 방. 양옆은 순장된 이들의 방과 보물 방 */
function floor7(p: Pen): Spec {
  p.room(33, 48, 15, 8); p.room(31, 31, 19, 13); p.room(5, 40, 18, 13); p.room(5, 20, 17, 14); p.room(58, 40, 17, 13); p.room(58, 20, 17, 14); p.room(25, 4, 31, 19); p.room(8, 10, 7, 6); p.room(11, 16, 1, 4);
  p.hall(40, 44, 40, 48, 5); p.hall(23, 50, 33, 50); p.hall(48, 50, 58, 50); p.hall(23, 41, 31, 41); p.hall(50, 41, 58, 41); p.hall(13, 34, 13, 40); p.hall(66, 34, 66, 40); p.hall(40, 23, 40, 31);
  for (const x of [34, 46]) for (const y of [34, 37, 40]) p.set(x, y, DW); for (const x of [29, 33, 47, 51]) for (const y of [9, 13, 17]) p.set(x, y, DW); for (const [x, y] of [[9, 44], [18, 44], [9, 49], [18, 49], [62, 44], [70, 44], [62, 49], [70, 49]]) p.set(x, y, DW);
  return {
    name: '왕의 방', start: { x: 40.5, y: 53.5 }, up: { x: 36.5, y: 50.5 }, down: { x: 53.5, y: 20.5 }, well: [],
    braz: pt([[44, 50], [20, 23], [60, 31], [37, 32]]),
    spikes: [...spike(p.tiles(27, 49, 1, 3)), ...spike(p.tiles(30, 49, 1, 3), 1.6), ...spike(p.tiles(51, 49, 1, 3)), ...spike(p.tiles(54, 49, 1, 3), 1.6), ...spike(p.tiles(25, 40, 1, 3)), ...spike(p.tiles(28, 40, 1, 3), 1.6), ...spike(p.tiles(53, 40, 1, 3)), ...spike(p.tiles(56, 40, 1, 3), 1.6), ...spike(p.tiles(12, 36, 3, 1)), ...spike(p.tiles(12, 38, 3, 1), 1.6), ...spike(p.tiles(65, 36, 3, 1), .6)],
    vents: [], trig: pt([[40, 46], [37, 41], [43, 41], [40, 38], [37, 35], [43, 35], [13, 46], [7, 51], [20, 47], [13, 42], [8, 30], [13, 28], [18, 31], [8, 23], [66, 46], [73, 51], [60, 47], [66, 42], [63, 24], [71, 30], [66, 31], [73, 23], [36, 20], [44, 20], [31, 11], [49, 11]]),
    pits: [], gate: p.tiles(39, 27, 3, 1), secret: [{ x: 11, y: 18 }], chest: { x: 11.5, y: 11.2, ry: N },
    mobs: mb([['skel', 36, 33], ['dknight', 44, 38], ['wraith', 37, 38], ['priest', 41, 33], ['dknight', 36, 42], ['skel', 11, 43], ['skel', 15, 43], ['wraith', 13, 48], ['priest', 7, 46], ['skel', 20, 51], ['witch', 16, 51], ['dknight', 8, 26], ['dknight', 18, 26], ['wraith', 13, 31], ['witch', 13, 23], ['skel', 65, 43], ['skel', 68, 47], ['priest', 73, 45], ['wraith', 60, 51], ['dknight', 65, 51], ['witch', 72, 48], ['dknight', 62, 27], ['dknight', 71, 26], ['wraith', 73, 32], ['priest', 63, 22]]),
    elite: { k: 'dknight', n: '열쇠지기 왕실 집행관', x: 66.5, y: 27.5 }, boss: { x: 40.5, y: 12.5 },
    props: pr([['kstat', 35, 48.6, N], ['kstat', 46, 48.6, N], ['stdb', 34, 54.4, .3], ['stdb', 46.6, 54.6, -.3], ['armor', 32.4, 31.6, N], ['armor', 48.6, 31.6, N], ['kstat', 36.2, 31.6, N], ['kstat', 44.8, 31.6, N], ['chand', 40.5, 35.6, .4], ['stdb', 32, 38.4, WEST], ['stdb', 48.8, 38.4, -WEST], ['fallen', 42.6, 41.2, .5],
      ['sarc', 7.4, 42, N], ['sarc', 13.6, 41, N], ['sarc', 20, 42, N], ['sarc', 13.5, 50.6, N], ['altar', 6.6, 48.6, WEST], ['stdb', 21.6, 44.6, 0], ['bonepile', 16, 47, 1], ['chand', 10.6, 51.4, 2],
      ['hoard', 8, 21.8, .2], ['hoard', 15.4, 22, 1.4], ['hoard', 6.8, 27.8, 2.2], ['armor', 12, 20.6, N], ['armor', 18.4, 20.6, N], ['hoard', 19.6, 29, 3], ['altar', 13.4, 26, 0], ['fallen', 8.4, 32.4, 2.4], ['kstat', 5.8, 24, WEST],
      ['sarc', 60.4, 42, N], ['sarc', 66.4, 41.4, N], ['sarc', 72.4, 42, N], ['altar', 66.5, 50.6, 0], ['stdb', 59, 45, 0], ['stdb', 74, 46.6, 0], ['fallen', 71, 51.6, 1], ['bonepile', 64, 46.4, 2],
      ['armor', 60.6, 20.6, N], ['kstat', 66.5, 20.8, N], ['armor', 72.4, 20.6, N], ['hoard', 73, 27.6, 1], ['altar', 60, 25.6, WEST], ['chand', 69, 31.4, 1], ['stdb', 59, 32.6, .2], ['stdb', 74, 21.8, 0],
      ['throne', 40.5, 4, N], ['kstat', 35.6, 4.8, N], ['kstat', 45.4, 4.8, N], ['hoard', 37, 7.4, .5], ['hoard', 44.4, 7, 2], ['stdb', 31, 4.8, N], ['stdb', 50, 4.8, N], ['armor', 27, 4.6, N], ['armor', 54, 4.6, N], ['fallen', 28.4, 20.6, 1.1], ['chand', 48.4, 19.4, 0], ['altar', 26, 12.6, WEST], ['kstat', 25.8, 9, WEST], ['kstat', 25.8, 16.4, WEST], ['kstat', 55.2, 9, -WEST], ['kstat', 55.2, 16.4, -WEST], ['bonepile', 33.6, 20.4, 1]]),
  };
}
const FLOORS = [floor1, floor2, floor3, floor4, floor5, floor6, floor7];
export const DEPTHS: Floor[] = [];
/** 지금 닫혀서 못 지나가는 칸(잠긴 문·금 간 벽). 1 = 막힘 */
export let shut = new Uint8Array(0);
/** 길찾기가 피하는 칸: 1 가시, 2 무너지는 바닥 */
export let peril = new Uint8Array(0);
/** 바닥 그림을 비우는 칸(무너지는 바닥·내려가는 계단) */
export let hole = new Uint8Array(0);
/** map.ts 가 한 번 부름: y0 줄부터 층들을 그림 */
export function buildDepths(g: Grid, W: number, y0: number, hash: (x: number, y: number, s?: number) => number, noise: (x: number, y: number, s?: number) => number) {
  shut = new Uint8Array(g.length); peril = new Uint8Array(g.length); hole = new Uint8Array(g.length); DEPTHS.length = 0;
  FLOORS.forEach((f, i) => {
    const Y = y0 + i * DEPTH_ROWS; g.fill(VD, Y * W, (Y + DEPTH_ROWS) * W);
    const s = f(new Pen(g, W, Y, hash, noise)), mv = <T extends Pt>(p: T): T => ({ ...p, y: p.y + Y });
    new Pen(g, W, Y, hash, noise).walls();
    const F: Floor = { n: i + 1, zone: DEPTH_ZONE + i, y0: Y, name: s.name, start: mv(s.start), up: mv(s.up), down: mv(s.down), braz: s.braz.map(mv), spikes: s.spikes.map(mv), vents: s.vents.map(mv), pits: s.pits.map(mv), well: s.well.map(mv), gate: s.gate.map(mv), secret: s.secret.map(mv), chest: mv(s.chest), mobs: s.mobs.map(mv), elite: mv(s.elite), boss: s.boss && mv(s.boss), trig: (s.trig ?? []).map(mv), props: s.props.map(mv) };
    for (const p of F.spikes) peril[p.y * W + p.x] = 1; for (const p of F.pits) peril[p.y * W + p.x] = 2; for (const p of F.well) { shut[p.y * W + p.x] = 1; if (p.y === F.well[0].y) for (const d of [-1, 0, 1]) g[(p.y - 1) * W + p.x + d] = DW; } for (const p of F.braz) shut[Math.floor(p.y) * W + Math.floor(p.x)] = 1; for (const p of [...F.well, ...F.pits]) hole[p.y * W + p.x] = 1; for (const p of [...F.gate, ...F.secret]) shut[p.y * W + p.x] = 1;
    DEPTHS.push(F);
  });
}
