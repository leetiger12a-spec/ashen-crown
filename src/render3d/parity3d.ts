// 실시간 3D 를 2D 와 맞추는 작은 규칙들(시험에서 바로 부를 수 있게 three 도 안 불러옴):
// 지역 공기 알갱이, 화질 단계, 순간이동 판정.
import type { Emit } from './fx3d';

/** 지역마다 화면 주변에 떠다니는 알갱이(2D ambient 와 같은 지역·빈도). rate = 초당 개수, h = 높이 범위(m) */
export interface EnvP { rate: number; h: [number, number]; cs: number[]; o: Omit<Emit, 'c'> }
export function envOf(zone: number, night: number): EnvP[] {
  const z = Math.max(0, zone), out: EnvP[] = [];
  if (z <= 1) out.push({ rate: 4, h: [1, 2.2], cs: [0xfff3c0], o: { spd: 20, up: 4, life: 3, size: .1 } });   // 꽃가루
  if (z === 2 && night > .3) out.push({ rate: 8, h: [.3, 1.6], cs: [0xd8ff7a], o: { spd: 14, up: 6, life: 3, size: .14, spark: true } });   // 반딧불
  if (z === 3) out.push({ rate: 6, h: [.1, .4], cs: [0x9fb6ff], o: { spd: 8, up: 18, life: 3, size: .2 } });   // 물안개 빛
  if (z === 4) out.push({ rate: 30, h: [0, .2], cs: [0xff7a2a, 0xffc04a], o: { spd: 12, up: 50, life: 2.2, size: .12, g: -6, spark: true } });   // 재·불티
  if (z === 5) out.push({ rate: 10, h: [.3, 1.5], cs: [0xb8a0ff], o: { spd: 6, up: 5, life: 3.5, size: .12 } });   // 지하 빛먼지
  return out;
}

/** 화질 단계: 0 높음(지금 그대로), 1 보통, 2 절약(약한 폰: 30 FPS·그림자 끔). 기기마다 따로(저장본과 무관) */
export const Q3D_KEY = 'ac3d.q';
export const PERF_KEY = 'ac3d.perf';   // 79 게임 안 성능 표시 켜기·끄기
export const Q3D_NAMES = ['높음', '보통', '절약', '가볍게', '가장 빠르게'] as const;
export interface QSet { ratio: number; shadow: boolean; fpsCap: number; fx: number }
/** 가볍게(189): 그림의 점 수를 정해 두고 해상도를 맞춤 */
export const LIGHT_PX = 520000;
export const lightRatio = (w: number, h: number) => Math.min(1, Math.max(.45, Math.sqrt(LIGHT_PX / Math.max(1, w * h))));
/** 가장 빠르게(192): 가볍게와 같고 3D 해상도만 절반(글자·단추는 그대로). 직접 골랐을 때만 쓰고 자동으로는 내려가지 않음 */
export const FAST_Q = 4, fastRatio = (q: number) => q >= FAST_Q ? .5 : 1;
/** 약한 그래픽 장치(태블릿·보급형 폰)는 처음부터 가볍게 */
export const weakGpu = (n: string) => /Adreno[^0-9]*(3|4|5)\d\d\b|Adreno[^0-9]*6[01]\d\b|Mali-T|Mali-G(31|51|52|57|68)\b|PowerVR|VideoCore/i.test(n);
/** 자동 화질이 지난번에 내려간 단계(다음에 들어올 때 거기서 시작) */
export const AUTO_KEY = 'ac3d.auto';
/** 약한 기기에 예전 화질(높음·보통·절약)이 골라져 있으면 한 번만 자동으로 되돌림(190: 고른 채로는 그래픽 장치가 꺼짐). 그 뒤에 다시 고르면 그대로 둠 */
export const weakOnce = (ls: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>, gpu: string) => { if (!weakGpu(gpu) || ls.getItem('ac3d.weak')) return false; ls.setItem('ac3d.weak', '1'); if (ls.getItem(Q3D_KEY) === null || Number(ls.getItem(Q3D_KEY)) >= 3) return false; ls.removeItem(Q3D_KEY); return true; };
/** 본 화면을 만들기 전에 장치 이름만 알아봄(계단 현상 줄이기를 켤지는 만들 때만 정할 수 있음) */
export function gpuName(): string { try { const gl = document.createElement('canvas').getContext('webgl2'); if (!gl) return ''; const ex = gl.getExtension('WEBGL_debug_renderer_info'), n = String(gl.getParameter(ex ? ex.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); gl.getExtension('WEBGL_lose_context')?.loseContext(); return n; } catch { return ''; } }
export function qualityOf(q: number, dpr: number): QSet {
  if (q >= 3) return { ratio: .8, shadow: false, fpsCap: 30, fx: .3 };
  if (q >= 2) return { ratio: 1, shadow: false, fpsCap: 30, fx: .5 };
  if (q === 1) return { ratio: Math.min(1.5, dpr), shadow: true, fpsCap: 0, fx: .75 };
  return { ratio: Math.min(2, dpr), shadow: true, fpsCap: 0, fx: 1 };
}
/** 설정에서 화질을 고른 적이 없으면 자동 */
export const isAutoQ = (ls: { getItem(k: string): string | null } | undefined) => { try { return ls?.getItem(Q3D_KEY) == null; } catch { return true; } };
export const readQ = (ls: { getItem(k: string): string | null } | undefined) => { const v = Number(ls?.getItem(Q3D_KEY) ?? 0); return v >= 0 && v <= FAST_Q ? Math.floor(v) : 0; };

/** 프레임 제한: 지난 그림 뒤 충분히 지났나(브라우저 프레임 간격 오차 2ms 허용) */
export const frameDue = (now: number, lastDraw: number, cap: number) => !cap || now - lastDraw >= 1000 / cap - 2;

/** 카메라가 따라가기엔 너무 멀리 옮겼나(순간이동·귀환·사망 부활) → 바로 옮기고 화면 잠깐 어둡게 */
export const isJump = (dx: number, dz: number) => dx * dx + dz * dz > 8 * 8;

/** 몬스터 몸빛(2D 빛 층과 같은 종류·빛깔). 없으면 null. r = 닿는 거리(m) */
export function monGlow(key: string, boss: boolean): { c: number; r: number; a: number } | null {
  if (key !== 'wyrm' && key !== 'imp' && key !== 'wraith' && key !== 'lich') return null;
  return { c: key === 'wraith' ? 0x8fa8ff : key === 'lich' ? 0xb080ff : 0xff6a2a, r: boss ? 7 : 3, a: boss ? .9 : .6 };
}
/** 불 몬스터는 불티를 흘림(초당 개수, 2D 와 같음) */
export const FIRE_MON = new Set(['imp', 'wyrm', 'ignar', 'pyre']);
export const emberRate = (key: string, boss: boolean) => FIRE_MON.has(key) ? (boss ? 14 : 3) : 0;
/** 맞은 순간 눌림(2D: 옆으로 12% 늘고 위로 10% 줄었다 돌아옴). [가로, 세로] 배율 */
export function squashOf(hit: number, dead: boolean): [number, number] {
  if (dead || hit <= 0) return [1, 1];
  const k = Math.min(1, hit / .14) ** 2; return [1 + .12 * k, 1 - .1 * k];
}
/** 04 첨탑 정예가 성났을 때 붉은 빛깔(2D 와 같은 값) */
export const RAGE_TINT = 0xffa890;

/** 칼이 닿는 순간: 내려치기 동작(rig3d.py atk 열쇠 자세)의 62~75% 사이 → 65% (게임 판정 ATK.HIT/ATK.T 와 같음) */
export const ATK_CONTACT = .65;
/** 칼 든 오른손이 몸 가운데서 옆으로 떨어진 거리(m, 키 1.86m 기준, knight.measure.json 손 위치) */
export const SWORD_X = .45;
/** 칼날이 대상 한가운데로 내려오게 돌릴 방향. 모델 앞 +z, 오른손은 -x 쪽에서 앞으로 내려침 → 그만큼 더 돌림 */
export function aimYaw(dx: number, dz: number, side: number): number | null {
  const d = Math.hypot(dx, dz); if (d < 1e-4) return null;
  return Math.atan2(dx, dz) + Math.asin(Math.max(-.9, Math.min(.9, side / d)));
}
/** 칼질 재생 계획: 칼 닿기 전(ts1)은 게임 판정 순간(hitIn 초 뒤)에 닿게, 닿은 뒤(ts2)는 다음 공격까지(total 초) 천천히 마무리.
 *  들어 올리는 앞부분은 maxSkip(동작 길이 비율)까지만 건너뛰고, 그래도 늦으면 그때만 빨리 튼다. */
export interface Swing { start: number; ts1: number; ts2: number }
export function swingPlan(clipLen: number, hitIn: number, total: number, maxSkip: number, contact = ATK_CONTACT): Swing {
  const c = clipLen * contact, h = Math.max(.05, hitIn);
  const ts1 = Math.max(1, (c - clipLen * maxSkip) / h), start = Math.max(0, c - h * ts1);
  const ts2 = Math.min(1.5, Math.max(.5, (clipLen - c) / Math.max(.05, total - h)));
  return { start, ts1, ts2 };
}
/** 공격 때 앞으로 내딛기(2D 와 같음): 칼이 닿는 순간 가장 앞, 0~1. p = 동작 진행(0~1) */
export const lungeOf = (p: number) => p <= 0 || p >= 1 ? 0 : p < ATK_CONTACT ? p / ATK_CONTACT : (1 - p) / (1 - ATK_CONTACT);
export const LUNGE_M = .15;   // 가장 앞일 때 내딛는 거리(m)
/** 무기 강화 빛(2D 11장): 손뼈에 묶인 정점들(손뼈 기준 좌표 xyz 이어붙임)에서 칼날 축 찾기.
 *  손뼈 길이의 1.5배보다 먼 점들 = 칼날 → 가장 길게 퍼진 방향(주성분)이 축. a = 손 쪽 끝, b = 칼끝, r = 굵기.
 *  칼날 점이 minN 개보다 적거나 길쭉하지 않으면(칼이 손에 안 묶인 모델) null */
export function bladeAxis(p: ArrayLike<number>, boneLen: number, minN = 60): { a: [number, number, number]; b: [number, number, number]; r: number } | null {
  const far = boneLen * 1.5, q: number[][] = [], c = [0, 0, 0];
  for (let i = 0; i < p.length; i += 3) if (Math.hypot(p[i], p[i + 1], p[i + 2]) >= far) { q.push([p[i], p[i + 1], p[i + 2]]); c[0] += p[i]; c[1] += p[i + 1]; c[2] += p[i + 2]; }
  if (q.length < minN) return null;
  for (let k = 0; k < 3; k++) c[k] /= q.length;
  const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const v of q) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i][j] += (v[i] - c[i]) * (v[j] - c[j]);
  let u = [1, 1, 1], lam = 0;
  for (let it = 0; it < 60; it++) { const n = C.map(r => r[0] * u[0] + r[1] * u[1] + r[2] * u[2]); lam = Math.hypot(n[0], n[1], n[2]); if (lam < 1e-12) return null; u = n.map(x => x / lam); }
  if (lam < .6 * (C[0][0] + C[1][1] + C[2][2])) return null;   // 길쭉하지 않음(방패·덩어리)
  const ts: number[] = [], rs: number[] = [];
  for (const v of q) { const d = [v[0] - c[0], v[1] - c[1], v[2] - c[2]], t = d[0] * u[0] + d[1] * u[1] + d[2] * u[2]; ts.push(t); rs.push(Math.hypot(d[0] - u[0] * t, d[1] - u[1] * t, d[2] - u[2] * t)); }
  ts.sort((x, y) => x - y); rs.sort((x, y) => x - y);
  const t0 = ts[Math.floor(ts.length * .02)], t1 = ts[Math.ceil(ts.length * .98) - 1];
  let a: [number, number, number] = [c[0] + u[0] * t0, c[1] + u[1] * t0, c[2] + u[2] * t0], b: [number, number, number] = [c[0] + u[0] * t1, c[1] + u[1] * t1, c[2] + u[2] * t1];
  if (Math.hypot(...a) > Math.hypot(...b)) [a, b] = [b, a];
  return { a, b, r: Math.max(rs[Math.floor(rs.length * .75)] * 1.3, (t1 - t0) * .015) };
}
/** 칼을 줄인 몸(weaponGeo)에서는 위 주성분이 칼날 대신 손잡이 언저리를 잡아 굵고 엉뚱한 판이 됨(v36~v39 "칼에 흰 판").
 *  그래서 축·굵기는 원래 칼(ax)에서 그대로 쓰고, 칼끝만 지금 칼 점들(p, 손뼈 기준)의 축 방향 98% 거리로 당김 */
export function bladeTrim(ax: { a: [number, number, number]; b: [number, number, number]; r: number }, p: ArrayLike<number>): { a: [number, number, number]; b: [number, number, number]; r: number } {
  const [ax0, ay0, az0] = ax.a, d = [ax.b[0] - ax0, ax.b[1] - ay0, ax.b[2] - az0], L = Math.hypot(d[0], d[1], d[2]); if (L < 1e-6) return ax;
  const u = d.map(x => x / L), ts: number[] = [];
  for (let i = 0; i < p.length; i += 3) { const t = (p[i] - ax0) * u[0] + (p[i + 1] - ay0) * u[1] + (p[i + 2] - az0) * u[2]; if (t > 0) ts.push(t); }
  if (ts.length < 10) return ax;
  ts.sort((x, y) => x - y); const t1 = Math.min(L, ts[Math.ceil(ts.length * .98) - 1]);
  return { a: ax.a, b: [ax0 + u[0] * t1, ay0 + u[1] * t1, az0 + u[2] * t1], r: ax.r };
}
/** 가림(2D 18-4 반투명의 3D 판): 나무·집·벽 뒤에 들어간 몸은 가려진 부분만 실루엣으로 보임.
 *  주인공은 늘, 몬스터는 range 칸 안에서 가까운 n 마리만(휴대폰 그리기 부담). ds = 몬스터 거리(죽은 것은 Infinity) → 보일 번호 */
export const XRAY = { n: 6, nLow: 0, hero: 0x9fd8ff, mon: 0xff5a38, in: .1, rim: .62 };   // in 속 진하기, rim 윤곽 진하기(통째로 칠하면 살구색 덩어리로 보임)
export function xrayPick(ds: number[], range: number, n: number): Set<number> {
  return new Set(ds.map((d, i) => [d, i]).filter(([d]) => d <= range).sort((a, b) => a[0] - b[0]).slice(0, n).map(([, i]) => i));
}
