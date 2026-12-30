// 192 마법사 치마 안감: 변환한 몸은 뒤쪽 치마가 가닥가닥 찢어져 있어 뚫린 사이로 땅이 보였음.
// 찢어진 겉감 바로 안쪽에 한 바퀴 이어진 치마를 덧댐. 겉감 둘레를 재서 만들므로 머리를 바꿔 붙인 몸에도 그대로 맞음. three 를 쓰지 않는 계산만(시험·미리보기에서 그대로 씀).
export interface LiningIn { n: number; pos: (i: number, k: 0 | 1 | 2) => number; joint: (i: number, k: number) => number; weight: (i: number, k: number) => number; bones: string[] }
export interface Lining { P: Float32Array; J: Uint16Array; W: Float32Array; I: number[]; ref: number }
/** NA 칸 둘레 × NY 단. y0·y1: 키에 대한 치마 밑단·허리 아래 높이. IN: 겉감에서 안으로 들이는 거리(키 비율), FRONT: 멀쩡한 앞쪽은 더 안으로, BACK: 한 장으로 이어진 뒤쪽(234)도 더 안으로(주름 골보다 깊게), FOLD: 주름 */
export const LINING = { NA: 84, NY: 20, y0: .028, y1: .585, IN: .009, FRONT: .016, BACK: .02, FOLD: .0045, ref: [.115, .3, .1] };
export function robeLining(g: LiningIn): Lining | null {
  const { NA, NY, y0, y1, IN, FRONT, BACK, FOLD } = LINING; let lo = 1e9, hi = -1e9; for (let i = 0; i < g.n; i++) { const y = g.pos(i, 1); if (y < lo) lo = y; if (y > hi) hi = y; }
  const H = hi - lo, nm = g.bones.map(b => b.replace(/[._]/g, '')), leg = nm.map(b => /^(hips|thigh|shin|foot)/.test(b)), hip = nm.indexOf('hips'); if (!(H > 0) || hip < 0) return null;
  const V: { x: number; z: number; y: number; w: [number, number][] }[] = [], top = y1 + .03;
  for (let i = 0; i < g.n; i++) {
    if (g.n > 3e4 && i % 3) continue; const y = (g.pos(i, 1) - lo) / H; if (y > top) continue;   // 촘촘한 몸은 셋에 하나만 재도 모양이 같음
    let s = 0; const w: [number, number][] = [];
    for (let k = 0; k < 4; k++) { const q = g.weight(i, k), b = g.joint(i, k); if (q > 0 && leg[b]) { s += q; w.push([b, q]); } }
    if (s > .6) V.push({ x: g.pos(i, 0) / H, y, z: g.pos(i, 2) / H, w });   // 손·소매·주머니는 뺌
  }
  if (V.length < 500) return null;
  // 단마다 가운데(앞뒤·좌우 끝의 중간, 끝 2%는 버림)
  const mid = (L: number[]) => { L.sort((a, b) => a - b); return (L[Math.floor(L.length * .02)] + L[Math.floor(L.length * .98)]) / 2; }, R: number[][] = [], C: [number, number][] = [], NB = nm.length, BW = new Float32Array(NY * NA * NB), dy = (y1 - y0) / (NY - 1), rows: typeof V[] = Array.from({ length: NY }, () => []);
  for (const v of V) for (let r = Math.max(0, Math.ceil((v.y - y0 - .022) / dy)); r < NY && y0 + r * dy - v.y < .022; r++) rows[r].push(v);
  for (let r = 0; r < NY; r++) {
    const L = rows[r]; if (L.length < 20) return null;
    const cx = mid(L.map(v => v.x)), cz = mid(L.map(v => v.z)), bin: number[][] = Array.from({ length: NA }, () => []); C.push([cx, cz]);
    for (const v of L) { const a = Math.atan2(v.x - cx, v.z - cz) / (2 * Math.PI) * NA, q = Math.hypot(v.x - cx, v.z - cz); for (let d = -2; d <= 2; d++) { const b = ((Math.round(a) + d) % NA + NA) % NA; bin[b].push(q); const o = (r * NA + b) * NB; for (const [j, w] of v.w) BW[o + j] += w * (d ? .5 : 1); } }
    R.push(bin.map(b => { b.sort((p, q) => p - q); return b.length > 3 ? b[Math.floor(b.length * .45)] : NaN; }));
  }
  // 빈 칸은 옆에서 채우고, 둘레·높이로 다듬음(찢어진 가닥이 들쭉날쭉해도 매끈하게)
  for (const row of R) for (let a = 0; a < NA; a++) if (Number.isNaN(row[a])) { let p = 1, q = 1; while (p < NA && Number.isNaN(row[(a - p + NA) % NA])) p++; while (q < NA && Number.isNaN(row[(a + q) % NA])) q++; const u = row[(a - p + NA) % NA], v = row[(a + q) % NA]; row[a] = -((u < 0 ? -u : u) * q + (v < 0 ? -v : v) * p) / (p + q); }
  for (const row of R) for (let a = 0; a < NA; a++) row[a] = Math.abs(row[a]);
  for (let t = 0; t < 3; t++) { const S = R.map(r => [...r]); for (let r = 0; r < NY; r++) for (let a = 0; a < NA; a++) { const u = S[Math.max(0, r - 1)][a], d = S[Math.min(NY - 1, r + 1)][a]; R[r][a] = (S[r][a] * 2 + S[r][(a + 1) % NA] + S[r][(a + NA - 1) % NA] + (u + d) * .5) / 5; } }
  const n = NA * NY, P = new Float32Array(n * 3), J = new Uint16Array(n * 4), W = new Float32Array(n * 4), I: number[] = [];
  for (let r = 0; r < NY; r++) for (let a = 0; a < NA; a++) {
    const i = r * NA + a, th = a / NA * 2 * Math.PI, q = Math.max(.02, R[r][a] - IN - FRONT * Math.max(0, Math.cos(th)) - BACK * Math.min(1, Math.max(0, .2 - Math.cos(th)) * 2) + FOLD * Math.sin(th * 14 + 1) * (1 - r / NY)); P[i * 3] = (C[r][0] + Math.sin(th) * q) * H; P[i * 3 + 1] = lo + (y0 + (y1 - y0) * r / (NY - 1)) * H; P[i * 3 + 2] = (C[r][1] + Math.cos(th) * q) * H;
    const m = new Array<number>(NB).fill(0); for (let dr = -1; dr <= 1; dr++) for (let da = -2; da <= 2; da++) { const o = (Math.min(NY - 1, Math.max(0, r + dr)) * NA + (a + da + NA) % NA) * NB; for (let j = 0; j < NB; j++) m[j] += BW[o + j]; }
    if (!m.some(w => w > 0)) m[hip] = 1; const L = m.map((w, j) => [j, w] as [number, number]).filter(x => x[1] > 0).sort((x, y) => y[1] - x[1]).slice(0, 4), s = L.reduce((x, y) => x + y[1], 0); L.forEach(([j, w], k) => { J[i * 4 + k] = j; W[i * 4 + k] = w / s; });
    if (r < NY - 1) { const b = r * NA + (a + 1) % NA; I.push(i, b, i + NA, b, b + NA, i + NA); }
  }
  // 빛깔을 빌릴 자리: 옆 앞자락의 짙은 겉감에서 가장 가까운 정점
  let ref = 0, best = 1e9; for (let i = 0; i < g.n; i++) { const d = Math.hypot(g.pos(i, 0) / H - LINING.ref[0], (g.pos(i, 1) - lo) / H - LINING.ref[1], g.pos(i, 2) / H - LINING.ref[2]); if (d < best) { best = d; ref = i; } }
  return { P, J, W, I, ref };
}
