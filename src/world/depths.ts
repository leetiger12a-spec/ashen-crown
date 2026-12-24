// 175 지하던전 「가라앉은 왕들의 길」: 층마다 지도 60줄(G24부터). 방·굴 모양과 문·함정·횃대·상자 자리를 여기서 모두 정함.
// 새 층은 FLOORS 에 하나를 더하고 H(map.ts)·지역 이름표를 늘리면 됨. 놀이 규칙은 game/depths.ts, 3D 모양은 render3d/depth3d.ts.
export const DEPTH_ROWS = 60, DEPTH_ZONE = 49;   // 1층 = 구역 49, 2층 = 50 …
const VD = 11, DF = 12, DW = 13, WA = 2;   // map.ts 의 Tl 과 같은 값(서로 부르는 고리를 만들지 않으려고 숫자로)

export type PropKind = 'rack' | 'cot' | 'bars' | 'cage' | 'grave' | 'coffin' | 'dummy' | 'bonepile';
export interface Pt { x: number; y: number }
export interface Floor {
  n: number; name: string; zone: number; /** 첫 줄 */ y0: number;
  /** 들어와서 서는 자리 */ start: Pt; /** 올라가는 계단·내려가는 계단 */ up: Pt; down: Pt;
  braz: Pt[]; /** 가시 칸(o: 박자 늦춤 초) */ spikes: (Pt & { o: number })[]; vents: (Pt & { r: number; o: number })[]; /** 무너지는 바닥 칸 */ pits: Pt[];
  /** 내려가는 계단 구멍 칸(북쪽 벽에 붙음) */ well: Pt[];
  /** 잠긴 문이 막는 칸 */ gate: Pt[]; /** 금 간 벽 칸 */ secret: Pt[]; chest: Pt & { ry: number };
  mobs: (Pt & { k: string })[]; elite: Pt & { k: string; n: string };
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
  walls() { for (let y = 0; y < DEPTH_ROWS; y++) for (let x = 0; x < this.W; x++) { if (this.get(x, y) !== VD) continue; let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const t = this.get(x + dx, y + dy); if (t === DF || t === WA) near = true; } if (near) this.g[(y + this.y0) * this.W + x] = DW; } }
  h(x: number, y: number, s: number) { return this.hash(x, y, s); }
}
type Spec = Omit<Floor, 'n' | 'zone' | 'y0'>;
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
    elite: { k: 'drown', n: '열쇠지기 익사한 간수장', x: 69.5, y: 28.5 },
    props: [...cells.map(x => ({ k: 'bars' as PropKind, x: x + 1.5, y: 16.5, ry: 0 })), ...low.map(x => ({ k: 'bars' as PropKind, x: x + 1.5, y: 42.5, ry: 0 })), ...[['cage', 66, 25.2, .3], ['cage', 72, 26, -.2], ['cage', 27, 5, .5], ['cage', 53, 5, 1], ['cage', 8, 25.6, .2], ['bonepile', 15, 14, 1], ['bonepile', 45, 14.2, 2], ['bonepile', 14.5, 45, 3], ['bonepile', 70.4, 44.8, 1], ['cot', 27.4, 14, N], ['cot', 64.6, 14, N], ['cot', 21, 44, N], ['cot', 49.6, 44, N], ['rack', 35, 4.05, N], ['rack', 61, 4.05, N], ['rack', 73, 24.05, N], ['bonepile', 66, 50.2, 2]].map(([k, x, y, ry]) => ({ k: k as PropKind, x: +x, y: +y, ry: +ry }))],
  };
}
const FLOORS = [floor1, floor2, floor3];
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
    const F: Floor = { n: i + 1, zone: DEPTH_ZONE + i, y0: Y, name: s.name, start: mv(s.start), up: mv(s.up), down: mv(s.down), braz: s.braz.map(mv), spikes: s.spikes.map(mv), vents: s.vents.map(mv), pits: s.pits.map(mv), well: s.well.map(mv), gate: s.gate.map(mv), secret: s.secret.map(mv), chest: mv(s.chest), mobs: s.mobs.map(mv), elite: mv(s.elite), props: s.props.map(mv) };
    for (const p of F.spikes) peril[p.y * W + p.x] = 1; for (const p of F.pits) peril[p.y * W + p.x] = 2; for (const p of F.well) { shut[p.y * W + p.x] = 1; if (p.y === F.well[0].y) for (const d of [-1, 0, 1]) g[(p.y - 1) * W + p.x + d] = DW; } for (const p of F.braz) shut[Math.floor(p.y) * W + Math.floor(p.x)] = 1; for (const p of [...F.well, ...F.pits]) hole[p.y * W + p.x] = 1; for (const p of [...F.gate, ...F.secret]) shut[p.y * W + p.x] = 1;
    DEPTHS.push(F);
  });
}
