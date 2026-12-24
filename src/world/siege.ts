// 181 공성전 「로웬 성」 지도: 남쪽 들판(공성 진지) → 성문 → 안뜰(수호탑 셋) → 안문 → 왕좌의 방. 벽과 큰 물건은 모두 shut 로 막고, 모양은 render3d/castle3d.ts
export const SIEGE_ROWS = 60, SIEGE_ZONE = 56;
const G = 0, PA = 1, TR = 3, ST = 4;   // map.ts 의 Tl 과 같은 값
export type CastProp = 'tent' | 'treb' | 'stakes' | 'camp' | 'well' | 'cart' | 'dummy' | 'rack' | 'hay' | 'shed' | 'stdb' | 'armor' | 'column' | 'barrel' | 'wreck' | 'ladder';
export interface CP { k: CastProp; x: number; y: number; ry: number; /** 막는 반지름(0 = 안 막음) */ r: number }
const E = Math.PI / 2, N = Math.PI;
/** 자리는 띠 안 좌표(0~59). CASTLE.y0 을 더하면 지도 자리 */
export const CASTLE = {
  y0: 0, x: 40.5, start: { x: 40.5, y: 54 }, gate: { x: 40.5, y: 37 }, inner: { x: 40.5, y: 16.6 }, throne: { x: 40.5, y: 5.6 }, chest: { x: 45.4, y: 6.4 },
  /** 성벽 바깥 테: 서·동 벽 가운데 줄, 북·남 벽 가운데 줄, 두께 */ w: 19, e: 62, n: 17, s: 37, t: 1,
  hall: { x0: 31, x1: 50, y0: 4, y1: 16 },
  /** 큰 탑 [x, y, 반지름] */ corner: [[19, 37, 2.2], [62, 37, 2.2], [19, 17, 2.2], [62, 17, 2.2]] as [number, number, number][], door: [[36.9, 37.1, 1.9], [44.1, 37.1, 1.9]] as [number, number, number][],
  ward: [{ x: 27.5, y: 28 }, { x: 53.5, y: 28 }, { x: 40.5, y: 21.5 }],
  props: [
    ['tent', 25, 51.5, .5, 1.7], ['tent', 56.5, 52, -.55, 1.7], ['tent', 21.6, 46.4, .9, 1.7], ['treb', 30, 47, N, 1.5], ['treb', 51.6, 46.6, N, 1.5], ['camp', 30, 52, 0, .6], ['camp', 50.8, 52.4, 0, .6], ['rack', 34.4, 54.4, .3, .5], ['barrel', 47.4, 55, 0, .6], ['cart', 60, 46.8, 1.1, 1.1],
    ['stakes', 33.6, 43.4, 0, .5], ['stakes', 30.6, 43.8, .15, .5], ['stakes', 47.4, 43.4, 0, .5], ['stakes', 50.4, 43.9, -.15, .5], ['wreck', 36.2, 46.4, .7, 0], ['wreck', 45.6, 48.6, 2.4, 0], ['ladder', 27.8, 39.4, 0, 0], ['ladder', 54, 39.4, 0, 0],
    ['well', 33.6, 31.4, 0, 1], ['cart', 57.6, 33.2, -.5, 1.1], ['hay', 23.2, 33.6, .3, .9], ['shed', 21.6, 23.6, E, 1.3], ['shed', 59.4, 23.4, -E, 1.3], ['dummy', 47.8, 31.2, .4, .4], ['dummy', 50, 32.4, -.3, .4], ['rack', 45.4, 33.6, 0, .5], ['barrel', 24.4, 20.6, .4, .6], ['barrel', 57, 20.4, 1.6, .6], ['hay', 58.6, 28.4, 1.4, .9],
    ['column', 34.5, 13, 0, .55], ['column', 46.5, 13, 0, .55], ['column', 34.5, 9, 0, .55], ['column', 46.5, 9, 0, .55], ['armor', 32, 11, E, .4], ['armor', 49, 11, -E, .4], ['armor', 32, 7, E, .4], ['armor', 49, 7, -E, .4], ['stdb', 37.2, 5.6, 0, .3], ['stdb', 43.8, 5.6, 0, .3], ['stdb', 37, 14.6, 0, .3], ['stdb', 44, 14.6, 0, .3],
  ].map(([k, x, y, ry, r]) => ({ k, x, y, ry, r }) as CP),
};
export const at = (p: { x: number; y: number }) => ({ x: p.x, y: p.y + CASTLE.y0 });
/** 성문·안문 칸(지도 자리) */
export const gateCells = (k: 'gate' | 'inner') => { const out: { x: number; y: number }[] = []; for (const y of k === 'gate' ? [36, 37] : [16, 17]) for (let x = 39; x <= 41; x++) out.push({ x, y: y + CASTLE.y0 }); return out; };
/** 막힌 칸인지(띠 안 좌표) */
export function castleWall(x: number, y: number): boolean {
  const C = CASTLE, cx = x + .5, cy = y + .5, H = C.hall, door = x >= 39 && x <= 41;
  for (const [a, b, r] of [...C.corner, ...C.door]) if (Math.hypot(cx - a, cy - b) < r) return true;
  if ((y === 36 || y === 37) && x >= 18 && x <= 62 && !door) return true;
  if ((y === 16 || y === 17) && x >= 18 && x <= 62 && !door) return true;
  if ((x === 18 || x === 19 || x === 61 || x === 62) && y >= 16 && y <= 37) return true;
  if (y >= 3 && y < 16 && (x === H.x0 - 1 || x === H.x1) || y === 3 && x >= H.x0 - 1 && x <= H.x1) return true;
  if (Math.abs(cx - C.x) < 1.3 && cy < C.throne.y + .2 && cy > 3) return true;
  return C.props.some(p => p.r && Math.hypot(cx - p.x, cy - p.y) < p.r);
}
/** map.ts 가 한 번 부름 */
export function buildSiege(g: Uint8Array, shut: Uint8Array, W: number, y0: number, hash: (x: number, y: number, s?: number) => number, fbm: (x: number, y: number, s?: number) => number) {
  CASTLE.y0 = y0; const H = CASTLE.hall;
  for (let y = 1; y < SIEGE_ROWS - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = (y + y0) * W + x, inC = y >= 18 && y <= 35 && x >= 20 && x <= 60, inH = y >= 4 && y <= 17 && x >= H.x0 && x < H.x1, road = Math.abs(x + .5 - 40.5 - 1.2 * Math.sin(y * .28)) < 2.1 && y > 37, edge = x < 15 || x > 65 || y > 57 || y < 15 && (x < 27 || x > 53);
    const yard = inC && (Math.abs(x + .5 - 40.5) < 3 || Math.abs(y + .5 - 28) < 2 || fbm(x / 5, y / 5, 620) > .42), wall = castleWall(x, y);
    g[i] = inH || (y === 36 || y === 37 || y === 16 || y === 17) && x >= 39 && x <= 41 ? ST : wall && y < 40 && y > 2 && !inC ? ST : inC ? (yard ? ST : PA) : road ? PA : edge && hash(x, y, 621) < .62 ? TR : fbm(x / 6, y / 6, 622) > .6 && y > 39 ? PA : G;
    if (wall || edge && y > 38 && (x < 14 || x > 66 || y > 57)) shut[i] = 1;
  }
  for (const k of ['gate', 'inner'] as const) for (const c of gateCells(k)) shut[c.y * W + c.x] = 1;
}
