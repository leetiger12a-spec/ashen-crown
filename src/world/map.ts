// 월드 생성: 80x80 타일, 지역 5곳, 장식 오브젝트, 길찾기
export const W = 80, H = 80;
export const TC = { x: 15, y: 40 }; // 마을 중심(분수)

export const hash = (x: number, y: number, s = 0) => {
  let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
export const noise = (x: number, y: number, s = 0) => {
  const xi = Math.floor(x), yi = Math.floor(y), f = (t: number) => t * t * (3 - 2 * t);
  const U = f(x - xi), V = f(y - yi);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * U + (c - a) * V + (a - b - c + d) * U * V;
};
export const fbm = (x: number, y: number, s = 0) => noise(x, y, s) * .55 + noise(x * 2.1, y * 2.1, s + 1) * .3 + noise(x * 4.3, y * 4.3, s + 2) * .15;

export const Tl = { G: 0, PA: 1, WA: 2, TR: 3, ST: 4, WL: 5, DK: 6, AS: 7, FO: 8, RK: 9, HS: 10 } as const;
const BLK = [0, 0, 1, 1, 0, 1, 0, 0, 1, 1, 1];

export const map = new Uint8Array(W * H);
export const zoneAt = (x: number, y: number) => {
  const d = Math.hypot(x - TC.x, y - TC.y);
  return d < 7.2 ? 0 : d < 24 ? 1 : d < 42 ? 2 : d < 58 ? 3 : 4;
};
export const tile = (x: number, y: number) => map[y * W + x];
export const blocked = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= H || BLK[map[y * W + x]] === 1;
export const solidAt = (x: number, y: number) => blocked(Math.floor(x), Math.floor(y));
export const zoneOf = (x: number, y: number) => zoneAt(Math.floor(x), Math.floor(y));

export interface Deco { kind: string; x: number; y: number; v: number }
export const decos: Deco[] = [];   // 이동 가능한 장식(풀, 꽃, 뼈 등)
export const houses: { x: number; y: number; v: number }[] = [];
export const lamps: { x: number; y: number }[] = [];

(function generate() {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const z = zoneAt(x, y), n = noise(x / 5, y / 5, 1), w = noise(x / 9, y / 9, 2);
    let t: number;
    if (z === 0) t = Tl.ST;
    else if (z === 1) t = n > .76 ? Tl.TR : w < .2 ? Tl.WA : Tl.G;
    else if (z === 2) t = n > .64 ? Tl.TR : w < .16 ? Tl.WA : Tl.DK;
    else if (z === 3) t = n > .74 && hash(x, y, 4) < .55 ? Tl.WL : hash(x, y, 3) < .55 ? Tl.ST : Tl.G;
    else t = n > .8 && hash(x, y, 5) < .7 ? Tl.RK : Tl.AS;
    if (x === 0 || y === 0 || x === W - 1 || y === H - 1) t = z === 4 ? Tl.RK : Tl.TR;
    const dx = x - TC.x, dy = y - TC.y, d = Math.hypot(dx, dy);
    if (d >= 6.2 && d < 7.2 && Math.abs(dx) > 1 && Math.abs(dy) > 1) t = Tl.WL;
    map[y * W + x] = t;
  }
  const carve = (x: number, y: number) => { if (x > 0 && y > 0 && x < W - 1 && y < H - 1 && zoneAt(x, y) > 0) map[y * W + x] = Tl.PA; };
  for (let x = TC.x; x < W - 3; x++) { carve(x, 40); carve(x, 41); }
  for (let y = 3; y < H - 3; y++) { carve(50, y); carve(51, y); }
  for (let x = 50; x < W - 3; x++) { carve(x, 8); carve(x, 9); carve(x, 72); carve(x, 73); }
  for (let y = TC.y - 22; y <= TC.y + 22; y++) { carve(TC.x, y); carve(TC.x + 1, y); }
  map[TC.y * W + TC.x] = Tl.FO;
  for (let y = 70; y < 77; y++) for (let x = 70; x < 77; x++) map[y * W + x] = Tl.AS;
  // 마을 집 2x2 (앵커 = 남쪽 모서리 타일)
  const H4: [number, number][] = [[-4, -4], [3, -4], [3, 3], [-4, 3]];
  H4.forEach(([ox, oy], i) => {
    const x = TC.x + ox, y = TC.y + oy;
    for (let yy = 0; yy < 2; yy++) for (let xx = 0; xx < 2; xx++) map[(y + yy) * W + x + xx] = Tl.HS;
    houses.push({ x, y, v: i });
  });
  lamps.push({ x: TC.x - 2, y: TC.y - 2 }, { x: TC.x + 2, y: TC.y - 2 }, { x: TC.x - 2, y: TC.y + 2 }, { x: TC.x + 2, y: TC.y + 2 },
    { x: TC.x + 7, y: TC.y - 1 }, { x: TC.x + 7, y: TC.y + 2 });
  // 장식
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const t = map[y * W + x], z = zoneAt(x, y), h = hash(x, y, 11);
    if (blocked(x, y) || t === Tl.PA || z === 0) continue;
    const ox = x + .2 + hash(x, y, 12) * .6, oy = y + .2 + hash(x, y, 13) * .6;
    if (z === 1) { if (h < .22) decos.push({ kind: 'grass', x: ox, y: oy, v: h * 9 }); else if (h < .3) decos.push({ kind: 'flower', x: ox, y: oy, v: h * 40 }); else if (h < .34) decos.push({ kind: 'bush', x: ox, y: oy, v: h }); }
    else if (z === 2) { if (h < .2) decos.push({ kind: 'fern', x: ox, y: oy, v: h * 9 }); else if (h < .26) decos.push({ kind: 'mush', x: ox, y: oy, v: h * 40 }); }
    else if (z === 3) { if (h < .03) decos.push({ kind: 'bones', x: ox, y: oy, v: h * 20 }); else if (h < .16) decos.push({ kind: 'rubble', x: ox, y: oy, v: h * 9 }); else if (h < .24 && t === Tl.G) decos.push({ kind: 'grass', x: ox, y: oy, v: h * 9 }); }
    else { if (h < .06) decos.push({ kind: 'vent', x: ox, y: oy, v: h * 20 }); else if (h < .14) decos.push({ kind: 'deadtree', x: ox, y: oy, v: h * 9 }); else if (h < .2) decos.push({ kind: 'rubble', x: ox, y: oy, v: h * 9 }); }
  }
})();

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
export function findPath(sx: number, sy: number, gx: number, gy: number): { x: number; y: number }[] | null {
  if (blocked(gx, gy)) return null;
  const s = sy * W + sx, goal = gy * W + gx, prev = new Int32Array(W * H).fill(-1), q = [s];
  prev[s] = s; let h = 0;
  while (h < q.length) {
    const c = q[h++]; if (c === goal) break;
    const x = c % W, y = (c / W) | 0;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (blocked(nx, ny) || (dx && dy && (blocked(x + dx, y) || blocked(x, y + dy)))) continue;
      const ni = ny * W + nx; if (prev[ni] >= 0) continue; prev[ni] = c; q.push(ni);
    }
  }
  if (prev[goal] < 0) return null;
  const out: { x: number; y: number }[] = []; let c = goal;
  while (c !== s) { out.push({ x: (c % W) + .5, y: ((c / W) | 0) + .5 }); c = prev[c]; }
  return out.reverse();
}
export function spawnPos(z: number) {
  for (let i = 0; i < 800; i++) {
    const x = 1 + Math.floor(Math.random() * (W - 2)), y = 1 + Math.floor(Math.random() * (H - 2));
    if (zoneAt(x, y) === z && !blocked(x, y) && map[y * W + x] !== Tl.PA) return { x: x + .5, y: y + .5 };
  }
  return { x: 73.5, y: 73.5 };
}
