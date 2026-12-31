// 290 살아 움직이는 마을: 마을 사람의 하루. 낮밤 시각(ph 0~1, 240초)마다 자리와 하는 일이 정해져 있고, 때가 되면 걸어감. 그림은 scene3d·village3d.
// 자리는 folk[].x·y 를 그대로 옮기므로 이름표·말 걸기·이야기 창이 모두 지금 자리를 따라감. 저장하지 않음(시각만 보면 정해짐)
import { TC, W, H, blocked, findPath, folk } from './map.ts';

export type Act = 'home' | 'talk' | 'look' | 'think' | 'sit' | 'chat' | 'hammer' | 'pick' | 'plant' | 'warm' | 'nod' | 'box' | 'idle';
/** at 이 시각부터 · x·y 마을 가운데에서의 자리 · to 바라보는 곳 · carry 여기까지 상자를 들고 감 · box 그 상자를 내려놓는 받침(0 짐 더미, 1 가판대 앞) */
export interface Stop { at: number; x: number; y: number; to: [number, number]; act: Act; carry?: true; box?: 0 | 1 }
/** 새로 놓인 것(가운데에서): 모루, 긴 의자 둘, 텃밭 */
export const ANVIL = { x: 5.5, y: -.45, ry: .15 }, CRATES = { x: -7.35, y: 1.55 }, BENCH = [{ x: 3.6, y: -1.3, ry: Math.atan2(-3.1, 1.8) }, { x: -1.3, y: 3.3, ry: Math.atan2(1.8, -2.8) }] as const, PLOT = { x: -7.6, y: -5.6, w: 2.4, h: 1.5 };
/** 상자 받침 둘(가운데에서)과 그 앞에 서는 자리. 받침 윗면 높이 .5 */
export const BOXES = [{ x: -6.73, y: 1.63, sx: -6.15, sy: 1.63 }, { x: -3.49, y: -.65, sx: -3.2, sy: -.15 }] as const;
const box = (at: number, i: 0 | 1, carry?: true): Stop => ({ at, x: BOXES[i].sx, y: BOXES[i].sy, to: [BOXES[i].x, BOXES[i].y], act: 'box', box: i, carry });
/** 밤에 불 쬐는 화로(townProps) */
const FN = [-1.6, 5.5] as const, FE = [3.6, 5.5] as const, FW = [-1.6, -5] as const;
export const DAY: Record<string, Stop[]> = {
  '블랙스미스 브론': [{ at: .93, x: 5.5, y: -1.2, to: [5.5, -.45], act: 'hammer' }, { at: .3, x: 4.6, y: .45, to: [3.5, 1.2], act: 'chat' }, { at: .4, x: 5.5, y: -1.2, to: [5.5, -.45], act: 'hammer' }, { at: .6, x: 2.65, y: 5.7, to: [...FE], act: 'warm' }],
  '스토어키퍼 오스윈': [{ at: .93, x: -5.5, y: .5, to: [0, .5], act: 'home' }, box(.03, 1), box(.08, 0, true), box(.16, 1, true), box(.23, 0, true), box(.3, 1, true), { at: .38, x: -2.9, y: .2, to: [-2, -1], act: 'chat' }, { at: .48, x: -5.5, y: .5, to: [0, .5], act: 'home' }, { at: .62, x: -.7, y: 4.8, to: [...FN], act: 'warm' }],
  '가드 카일': [{ at: .9, x: -1, y: 9, to: [-1, 14], act: 'home' }, { at: .1, x: .4, y: 4.6, to: [0, 0], act: 'look' }, { at: .16, x: -1.6, y: 2.6, to: [0, 0], act: 'look' }, { at: .22, x: .9, y: -5.6, to: [1, -9], act: 'look' }, { at: .3, x: 2.6, y: 2.6, to: [1, 4], act: 'look' }, { at: .36, x: -1, y: 9, to: [-1, 14], act: 'home' }],
  '가드 도윈': [{ at: .88, x: 2.5, y: 9, to: [2.5, 14], act: 'home' }, { at: .56, x: 1.4, y: 4.4, to: [1, 0], act: 'look' }, { at: .64, x: 6.4, y: .9, to: [10, .9], act: 'look' }, { at: .72, x: .9, y: -5.6, to: [1, -9], act: 'look' }, { at: .8, x: -5.8, y: 1.4, to: [-10, 1], act: 'look' }],
  '드워프 둠릭': [{ at: .92, x: 3.5, y: 1.5, to: [.5, .5], act: 'home' }, { at: .12, x: 4.5, y: -.3, to: [5.5, -.45], act: 'look' }, { at: .3, x: 3.7, y: 1.2, to: [4.6, .45], act: 'chat' }, { at: .4, x: 2.6, y: 3.6, to: [.5, .5], act: 'think' }, { at: .6, x: 2.15, y: 5.0, to: [...FE], act: 'warm' }],
  '셀린': [{ at: .93, x: 4.3, y: 1.5, to: [5, 2.4], act: 'look' }, { at: .18, x: -.9, y: 2.3, to: [.3, 2.5], act: 'chat' }, { at: .32, x: -.2, y: 3.9, to: [.6, 4.4], act: 'home' }, { at: .44, x: .9, y: 3.05, to: [.7, 3.8], act: 'look' }, { at: .6, x: -.5, y: 5.65, to: [...FN], act: 'warm' }],
  '파머 한나': [{ at: .92, x: -7.0, y: -4.35, to: [-7.0, -5.2], act: 'plant' }, { at: .1, x: -7.9, y: -4.35, to: [-7.9, -5.2], act: 'plant' }, { at: .22, x: -7.45, y: -4.35, to: [-7.45, -5.2], act: 'plant' }, { at: .32, x: -4.1, y: .15, to: [-3.8, -1], act: 'chat' }, { at: .46, x: -7.2, y: -4.35, to: [-7.2, -5.2], act: 'plant' }, { at: .62, x: .1, y: -5.0, to: [...FW], act: 'warm' }],
  '빌리저 페이': [{ at: .93, x: 1.5, y: -6, to: [1, -1], act: 'home' }, { at: .18, x: .35, y: 2.6, to: [-.9, 2.3], act: 'chat' }, { at: .32, x: 1.5, y: -3.4, to: [2.6, -3.1], act: 'chat' }, { at: .47, x: BENCH[1].x, y: BENCH[1].y, to: [.5, .5], act: 'sit' }, { at: .62, x: -.75, y: -5.6, to: [...FW], act: 'warm' }],
  '스콜라 에벤': [{ at: .92, x: 8, y: .5, to: [2, .5], act: 'home' }, { at: .08, x: BENCH[0].x, y: BENCH[0].y, to: [.5, .5], act: 'sit' }, { at: .32, x: 2.6, y: -3.1, to: [1.5, -3.4], act: 'chat' }, { at: .46, x: BENCH[0].x, y: BENCH[0].y, to: [.5, .5], act: 'sit' }, { at: .62, x: .05, y: -6.2, to: [...FW], act: 'warm' }],
};
/** 그 시각의 할 일. 표의 첫 줄은 전날 밤부터 이어질 수 있음 */
export function stopAt(L: Stop[], ph: number): Stop { let b: Stop | null = null, w: Stop = L[0]; for (const s of L) { if (s.at <= ph && (!b || s.at > b.at)) b = s; if (s.at > w.at) w = s; } return b ?? w; }
/** 걸을 때 돌아갈 칸: 분수 둘레, 가판대, 꽃밭, 모루, 긴 의자, 축제 장식 */
let av: Uint8Array | null = null;
export function avoidMap(): Uint8Array {
  if (av) return av; av = new Uint8Array(W * H); const put = (x: number, y: number) => { av![(TC.y + y) * W + TC.x + x] = 1; };
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) put(x, y); for (const [x, y] of [[-5, -2], [-4, -2], [-3, -2], [4, 2], [5, 2], [5, -1], [3, -2], [-2, 3], [-1, -4], [-2, -4], [-8, 1], [-9, -6], [-8, -6], [-7, -6], [-4, -1], [-9, -7], [-8, -7], [-7, -7], [-2, 5], [3, 5], [-2, -5], [3, -5]]) put(x, y); return av;
}
type Pt = { x: number; y: number };
const clear = (a: Pt, b: Pt) => { const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(d / .2), A = avoidMap(); for (let i = 1; i < n; i++) for (const [ox, oy] of [[-.24, -.24], [.24, -.24], [-.24, .24], [.24, .24]]) { const x = Math.floor(a.x + (b.x - a.x) * i / n + ox), y = Math.floor(a.y + (b.y - a.y) * i / n + oy); if (blocked(x, y) || A[y * W + x]) return false; } return true; };
/** 걸어갈 길: 칸 길을 찾은 뒤 곧게 폄. 없으면 null */
export function walkPath(a: Pt, b: Pt): Pt[] | null {
  if (Math.hypot(a.x - b.x, a.y - b.y) < .05) return []; if (clear(a, b)) return [b];
  const L = findPath(Math.floor(a.x), Math.floor(a.y), Math.floor(b.x), Math.floor(b.y), avoidMap()); if (!L) return null; L[L.length ? L.length - 1 : 0] = { ...b }; const out: Pt[] = []; let c = a, i = 0;
  while (i < L.length) { let j = L.length - 1; while (j > i && !clear(c, L[j])) j--; out.push(L[j]); c = L[j]; i = j + 1; } return out;
}
/** 시각에 상자가 놓여 있는 받침 */
export const boxAt = (L: Stop[], ph: number) => { const B = L.filter(s => s.box !== undefined); return B.length ? stopAt(B, ph).box! : 0; };
export const V_WALK = 1.75, V_HOLD = { r: 1.7, t: 7, say: 9 };
/** 한 사람의 지금 */
export interface Vil { i: number; n: string; day: Stop[]; stop: Stop; path: Pt[]; yaw: number; walk: boolean; act: Act; carry: boolean; /** 멈춰 주인공을 보는 초, 지나쳐 다시 셀 때까지 */ hold: number; tired: number; /** 손에 든 것을 내려놓는 중이라 못 떠남 · 떠날 때가 됨 · 다음 자리 · 자리를 건너뜀(그림이 새로 맞춤) */ busy: boolean; leave: boolean; next: Stop; jump: boolean }
export class Village {
  L: Vil[] = []; private last = -1;
  private pin(v: Vil, s: Stop) { const d = folk[v.i]; v.stop = s; v.path = []; v.walk = false; v.act = s.act; v.carry = false; v.busy = v.leave = false; v.next = s; v.jump = true; d.x = TC.x + s.x; d.y = TC.y + s.y; v.yaw = this.look(d, s); }
  private look(d: Pt, s: Stop) { return Math.atan2(TC.x + s.to[0] - d.x, TC.y + s.to[1] - d.y); }
  /** 처음이거나 오래 안 봤으면(마을 밖에 있었음) 그 시각의 자리에 바로 있음 */
  reset(ph: number) { if (!this.L.length) folk.forEach((f, i) => { const day = DAY[f.n]; if (day) this.L.push({ i, n: f.n, day, stop: day[0], path: [], yaw: 0, walk: false, act: 'home', carry: false, hold: 0, tired: 0, busy: false, leave: false, next: day[0], jump: true }); }); for (const v of this.L) this.pin(v, stopAt(v.day, ph)); }
  /** say 지금 말하고 있는(창이 열린) 사람 이름 */
  step(dt: number, t: number, ph: number, p: Pt, say = '') {
    if (this.last < 0 || Math.abs(t - this.last) > 6) this.reset(ph); this.last = t;
    for (const v of this.L) {
      const d = folk[v.i], near = Math.hypot(p.x - d.x, p.y - d.y) < V_HOLD.r; if (v.n === say) v.hold = Math.max(v.hold, 1);
      // 가던 길에 주인공이 곁에 있으면 잠깐 멈춰 보고, 그래도 있으면 제 갈 길을 감
      if (v.walk && near && v.tired <= 0) { v.hold = Math.max(v.hold, .4); if ((v.tired -= dt) < -V_HOLD.t) v.tired = 12; } else if (v.tired > 0) v.tired -= dt; else if (!near) v.tired = 0;
      if (v.hold > 0) { v.hold -= dt; continue; }
      const s = stopAt(v.day, ph); if (s !== v.stop && v.busy) { v.leave = true; v.next = s; v.yaw = this.look(d, v.stop); continue; } v.leave = false; if (s !== v.stop) { const q = walkPath(d, { x: TC.x + s.x, y: TC.y + s.y }); v.carry = !!s.carry; v.stop = s; if (!q) { this.pin(v, s); continue; } v.path = q; v.walk = q.length > 0; if (!v.walk) v.act = s.act; }
      if (!v.walk) { v.act = v.stop.act; v.yaw = this.look(d, v.stop); continue; }
      let go = V_WALK * (v.carry ? .8 : 1) * dt; while (go > 0 && v.path.length) { const q = v.path[0], dx = q.x - d.x, dy = q.y - d.y, r = Math.hypot(dx, dy); if (r > .01) v.yaw = Math.atan2(dx, dy); if (r <= go) { d.x = q.x; d.y = q.y; go -= r; v.path.shift(); } else { d.x += dx / r * go; d.y += dy / r * go; go = 0; } }
      if (!v.path.length) { v.walk = false; v.carry = false; v.act = v.stop.act; }
    }
  }
  /** 말을 걸면 그 자리에 서서 들음 */
  talk(i: number) { const v = this.L.find(q => q.i === i); if (v) v.hold = V_HOLD.say; }
}

/** 술래잡기하는 아이 둘: 낮에는 분수 둘레를 돌고, 가끔 멈춰 웃고, 술래가 바뀜. 밤에는 집에 들어가 안 보임 */
export const KID_DOOR = { x: -1.95, y: 5.35 }, KID_HOME = [.6, .92] as const;
export interface Kid { x: number; y: number; yaw: number; v: number; act: 'run' | 'walk' | 'laugh'; show: boolean }
export class Kids {
  K: [Kid, Kid] = [0, 1].map(() => ({ x: TC.x, y: TC.y, yaw: 0, v: 0, act: 'run', show: false })) as [Kid, Kid]; a = 0; dir = 1; t = 9; rest = false; private r = [2.2, 2.2]; private out = 0;
  step(dt: number, ph: number, p: Pt) {
    const home = ph > KID_HOME[0] && ph < KID_HOME[1], cx = TC.x + .5, cy = TC.y + .5; this.out += ((home ? 0 : 1) - this.out) * Math.min(1, dt * 100); if (home && !this.K[0].show && !this.K[1].show) return;
    if ((this.t -= dt) <= 0) { this.rest = !this.rest; this.t = this.rest ? 4.5 : 9 + 6 * Math.abs(Math.sin(this.a * 7)); if (!this.rest) this.dir *= -1; }
    const w = this.rest ? 0 : 1.12 + .22 * Math.sin(this.a * 2.3); this.a += this.dir * w * dt;
    this.K.forEach((k, i) => {
      if (home) { const tx = TC.x + KID_DOOR.x + i * .3, ty = TC.y + KID_DOOR.y, d = Math.hypot(tx - k.x, ty - k.y); if (d < .15) { k.show = false; return; } this.go(k, tx, ty, 2, dt); return; }
      const gap = this.rest ? .42 : .74 + .2 * Math.sin(this.a * 1.7), a = this.a + (i ? this.dir * -gap : 0), base = 2.15 + .22 * Math.sin(a * 3 + i * 2), hx = cx + Math.cos(a) * base, hy = cy + Math.sin(a) * base, near = Math.hypot(p.x - hx, p.y - hy); this.r[i] += (base + 1.05 * Math.exp(-near * near * 1.1) - this.r[i]) * Math.min(1, dt * 6);
      const x = cx + Math.cos(a) * this.r[i], y = cy + Math.sin(a) * this.r[i]; if (!k.show) { k.show = true; k.x = x; k.y = y; }
      this.go(k, x, y, 4, dt); if (this.rest && k.v < .3) { k.act = 'laugh'; const o = this.K[1 - i]; k.yaw = Math.atan2(o.x - k.x, o.y - k.y); }
    });
  }
  private go(k: Kid, x: number, y: number, max: number, dt: number) { const dx = x - k.x, dy = y - k.y, d = Math.hypot(dx, dy), m = Math.min(d, max * dt); if (d > .001) { k.x += dx / d * m; k.y += dy / d * m; if (m > .004) k.yaw = Math.atan2(dx, dy); } const v = dt > 0 ? m / dt : 0; k.v += (v - k.v) * Math.min(1, dt * 8); k.act = k.v > 1.3 ? 'run' : 'walk'; }
}
