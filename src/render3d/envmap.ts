// 실시간 3D 배경 조각 자리 계산(시험에서 바로 부를 수 있게 지도만 불러옴): 다리·마을 성문·울타리·던전 계단 자리.
// 게임 지도(막힘·길찾기)는 그대로. 여기 값은 그림 자리만 정함.
import { map, W, Tl, noise, zoneAt, TC, GH, portals, blocked } from '../world/map.ts';

const at = (x: number, y: number) => (x >= 0 && y >= 0 && x < W && y < map.length / W ? map[y * W + x] : Tl.VD);

/** 길을 깎기 전에 물이던 칸인지(지상만). 길(PA)이 물을 지나간 자리 = 다리 자리 */
export function origWater(x: number, y: number) {
  if (y < 0 || y >= GH || x < 0 || x >= W) return false;
  const z = zoneAt(x, y), w = noise(x / 9, y / 9, 2), n = noise(x / 5, y / 5, 1);
  return z === 1 ? !(n > .76) && w < .2 : z === 2 ? !(n > .64) && w < .16 : false;
}

export interface Bridge { x0: number; y0: number; x1: number; y1: number; horiz: boolean }   // 덮는 칸 범위(끝 포함), horiz: 동서로 건넘

/** 다리: 물 위를 지나는 길 칸 덩어리 → 길 폭 전체 + 양쪽 둑 1칸까지 */
export function bridges(): Bridge[] {
  const seen = new Set<number>(), out: Bridge[] = [];
  for (let y = 0; y < GH; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (seen.has(i) || map[i] !== Tl.PA || !origWater(x, y)) continue;
    let x0 = x, x1 = x, y0 = y, y1 = y; const st = [i]; seen.add(i);
    while (st.length) { const j = st.pop()!, cx = j % W, cy = (j - cx) / W; x0 = Math.min(x0, cx); x1 = Math.max(x1, cx); y0 = Math.min(y0, cy); y1 = Math.max(y1, cy);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (cy + dy) * W + cx + dx; if (!seen.has(k) && at(cx + dx, cy + dy) === Tl.PA && origWater(cx + dx, cy + dy)) { seen.add(k); st.push(k); } } }
    const horiz = x1 - x0 >= y1 - y0;
    if (horiz) { while (at(x0, y0 - 1) === Tl.PA && y1 - y0 < 1) y0--; while (at(x0, y1 + 1) === Tl.PA && y1 - y0 < 1) y1++; x0--; x1++; }
    else { while (at(x0 - 1, y0) === Tl.PA && x1 - x0 < 1) x0--; while (at(x1 + 1, y0) === Tl.PA && x1 - x0 < 1) x1++; y0--; y1++; }
    if ((horiz ? x1 - x0 : y1 - y0) >= 3) out.push({ x0, y0, x1, y1, horiz });
  }
  return out;
}

/** 마을 성문 4곳(성벽 고리의 동서남북 틈): 가운데 위치와 틈 방향(nx,ny = 마을 밖을 향함) */
export function gates() {
  return [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([nx, ny]) => ({ x: TC.x + .5 + nx * 6.6, y: TC.y + .5 + ny * 6.6, nx, ny }));
}

/** 울타리: 지상 들판(마을 둘레 구역)에서 길 가까이의 걸을 수 있는 칸과 막힌 칸(나무·물·바위) 사이 경계. 충돌과 어긋나지 않게 막힌 쪽 경계에만 */
export function fenceEdges() {
  const out: { x: number; y: number; vert: boolean }[] = [];   // 경계 가운데 점, vert: 남북으로 놓인 울타리
  const nearRoad = (x: number, y: number) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (at(x + dx, y + dy) === Tl.PA) return true; return false; };
  const solid = (t: number) => t === Tl.TR || t === Tl.WA || t === Tl.RK;
  for (let y = 1; y < GH - 1; y++) for (let x = 1; x < W - 1; x++) {
    const t = at(x, y); if (zoneAt(x, y) !== 1 || blocked(x, y) || t === Tl.PA || !nearRoad(x, y)) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!solid(at(x + dx, y + dy)) || origWater(x, y)) continue;
      const h = noise((x * 2 + dx) / 3, (y * 2 + dy) / 3, 61); if (h < .42) continue;   // 띄엄띄엄(부서진 곳)
      out.push({ x: x + .5 + dx * .45, y: y + .5 + dy * .45, vert: dx !== 0 });
    }
  }
  return out;
}

/** 던전 계단: 지하 쪽 포털(GH 아래, 늘 어두운 곳) 옆 벽에 기대 올라가는 계단. dir = 계단이 올라가는 방향.
 *  v135: 카메라를 등지는 남·동쪽 벽과 홀로 선 기둥에는 세우지 않음(계단 뒷면이 이동 문을 가리던 것) */
export function stairs() {
  const out: { x: number; y: number; dx: number; dy: number }[] = [];
  for (const p of portals) {
    if (p.y < GH || p.stair === 'down') continue;
    const px = Math.floor(p.x), py = Math.floor(p.y); let best: number[] | null = null, bd = 9;
    for (const [dx, dy] of [[0, -1], [-1, 0]]) {   // 카메라 반대인 북·서 벽 중 가까운 쪽
      for (let k = 1; k < 6; k++) { const t = at(px + dx * k, py + dy * k); if (t === Tl.DW || t === Tl.VD) { const lone = [-1, 1].every(o => { const q = at(px + dx * k + dy * o, py + dy * k + dx * o); return q !== Tl.DW && q !== Tl.VD; }); if (k < bd && !lone) { bd = k; best = [dx, dy]; } break; } }
    }
    if (best) out.push({ x: px + .5 + best[0] * (bd - 1), y: py + .5 + best[1] * (bd - 1), dx: best[0], dy: best[1] });
  }
  return out;
}

const SOLID = (x: number, y: number) => { if (x < 0 || y < 0 || x >= W) return y < GH; if (y >= GH) return false; const t = map[y * W + x]; return t === Tl.TR || t === Tl.RK; };
const allSolid = (gx: number, gy: number, r: number) => { for (let y = gy - r; y < gy + r; y++) for (let x = gx - r; x < gx + r; x++) if (!SOLID(x, y)) return false; return true; };
/** 절벽·언덕 높이(지상 꼭짓점 gx,gy). 걸을 수 있는 칸에 닿은 꼭짓점은 늘 0(유닛 발·클릭 그대로), 숲·바위 덩어리 안쪽일수록 솟고 지도 밖은 산등성이 */
export function cliffH(gx: number, gy: number) {
  if (gy > GH - 1) return 0;
  const out = Math.max(-gx, gx - W, -gy, 0);
  if (out > 0) return 1.6 + out * .9 + noise(gx / 4, gy / 4, 121) * 2.2;
  const r = allSolid(gx, gy, 3) ? 3 : allSolid(gx, gy, 2) ? 2 : allSolid(gx, gy, 1) ? 1 : 0;
  if (!r) return 0;
  let rock = false; for (const [x, y] of [[gx - 1, gy - 1], [gx, gy - 1], [gx - 1, gy], [gx, gy]]) if (x >= 0 && y >= 0 && x < W && map[y * W + x] === Tl.RK) rock = true;
  const n = noise(gx / 3, gy / 3, rock ? 122 : 123), amp = rock ? 1.4 + n * 2.4 : .5 + n * 1.1;
  return amp * [0, .4, .75, 1][r] + (gx <= 0 || gx >= W || gy <= 0 ? 1.6 : 0);
}
/** 절벽 그물의 그 자리 높이(칸을 b–c 대각선으로 나눈 세모 두 장, cliff3d 와 같게) */
export function cliffAt(x: number, y: number) { const gx = Math.floor(x), gy = Math.floor(y), u = x - gx, v = y - gy, a = cliffH(gx, gy), b = cliffH(gx + 1, gy), c = cliffH(gx, gy + 1), d = cliffH(gx + 1, gy + 1); return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v); }
/** 바위 자리: 가파른 칸이면 허공에 뜬 것처럼 보여 비탈 아래쪽 가장자리로 내려 앉힘 */
export function rockSpot(x: number, y: number) {
  const a = cliffH(x, y), b = cliffH(x + 1, y), c = cliffH(x, y + 1), d = cliffH(x + 1, y + 1), gx = (b + d - a - c) / 2, gy = (c + d - a - b) / 2, s = Math.hypot(gx, gy), k = s > .35 ? .4 / s : 0, px = x + .5 - gx * k, py = y + .5 - gy * k;
  const e = .06, sx = (cliffAt(px + e, py) - cliffAt(px - e, py)) / (2 * e), sy = (cliffAt(px, py + e) - cliffAt(px, py - e)) / (2 * e);
  return { x: px, y: py, h: Math.max(0, cliffAt(px, py)) - (k ? .08 : 0), sx, sy };   // sx·sy: 그 자리 기울기(바위를 비탈에 맞춰 눕힘)
}
/** 칸 가운데 높이(나무·바위 세울 때) */
export const tileH = (x: number, y: number) => (cliffH(x, y) + cliffH(x + 1, y) + cliffH(x, y + 1) + cliffH(x + 1, y + 1)) / 4;
