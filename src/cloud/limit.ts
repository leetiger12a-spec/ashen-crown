// 270 시간 제한 셈. 화면·서버를 모름. 날짜·시각은 모두 한국 시각이고, 받은 시각은 서버 시각을 따라감(clock.ts)
export interface Day { min: number | null; from: number; to: number }   // min 하루 몇 분(null = 제한 없음), from~to 되는 시간대(0시부터 몇 분째)
export interface Lim { on: boolean; wd: Day; we: Day }
/** 오늘만 더: d 날짜, min 더 주는 분, at 준 때, end 이때까지는 시간대 밖이어도 됨 */
export interface Extra { d: string; min: number; at: number; end: number }
/** 바로 멈추기: d = '*' 풀 때까지, 날짜면 그날만 */
export interface Stop { d: string }
export interface Rule { lim: Lim | null; ex: Extra | null; stop: Stop | null }
export type Why = '' | 'stop' | 'used' | 'early' | 'late';
export interface State { ok: boolean; why: Why; /** 남은 초(제한 없으면 Infinity) */ left: number; /** 오늘 다시 되는 때(분) 또는 -1 */ next: number; day: Day | null }

export const KST = 9 * 3600e3;
const u = (ms: number) => new Date(ms + KST), z = (n: number) => String(n).padStart(2, '0');
export const dayId = (ms: number) => { const d = u(ms); return `${d.getUTCFullYear()}${z(d.getUTCMonth() + 1)}${z(d.getUTCDate())}`; };
export const minOf = (ms: number) => { const d = u(ms); return d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60; };
export const isWe = (ms: number) => { const w = u(ms).getUTCDay(); return w === 0 || w === 6; };
export const hm = (m: number) => `${z(Math.floor(m / 60) % 24)}:${z(Math.floor(m) % 60)}`;
export const NONE: Day = { min: null, from: 0, to: 1440 };

/** used 오늘 한 초 */
export function stateOf(r: Rule, used: number, now: number): State {
  const id = dayId(now), t = minOf(now), day = r.lim?.on ? isWe(now) ? r.lim.we : r.lim.wd : null, ex = r.ex?.d === id ? r.ex : null, no = (why: Why, next = -1): State => ({ ok: false, why, left: 0, next, day });
  if (r.stop && (r.stop.d === '*' || r.stop.d === id)) return no('stop');
  if (!day) return { ok: true, why: '', left: Infinity, next: -1, day: null };
  const byMin = day.min === null ? Infinity : (day.min + (ex?.min ?? 0)) * 60 - used, inEx = !!ex && t >= ex.at && t < ex.end, inDay = t >= day.from && t < day.to;
  if (byMin <= 0) return no('used'); if (!inDay && !inEx) return t < day.from ? no('early', day.from) : no('late');
  const end = Math.max(inDay ? day.to : 0, inEx ? ex!.end : 0, 0), full = end >= 1440 ? Infinity : (end - t) * 60; return { ok: true, why: '', left: Math.min(byMin, full), next: -1, day };
}
/** 오늘만 더 주기: 시간대가 끝났거나 곧 끝나면 그만큼 시간대도 늘림 */
export function addExtra(r: Rule, min: number, now: number): Extra {
  const id = dayId(now), t = minOf(now), o = r.ex?.d === id ? r.ex : null, d = r.lim ? isWe(now) ? r.lim.we : r.lim.wd : NONE, base = Math.max(t, o?.end ?? 0, t < d.from ? 0 : d.to);
  return { d: id, min: (o?.min ?? 0) + min, at: Math.floor(Math.min(t, o?.at ?? t)), end: Math.min(1440, Math.ceil(base + min)) };
}
/** 미리 알리는 때(초): 끝나기 10·5·1분 전 */
export const WARN = [600, 300, 60];
/** 앞에서 본 남은 초 → 지금 남은 초 사이에 지난 알림 가운데 가장 급한 것 */
export const warnAt = (was: number, left: number) => WARN.filter(w => was > w && left <= w).pop() ?? 0;

/* ---------- 받은 값 거르기 ---------- */
const num = (v: unknown, lo: number, hi: number, d: number) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
const fixDay = (v: unknown): Day => { const o = (v ?? {}) as Partial<Day>, from = num(o.from, 0, 1439, 0); return { min: typeof o.min === 'number' ? num(o.min, 0, 1440, 60) : null, from, to: Math.max(from + 1, num(o.to, 1, 1440, 1440)) }; };
export function fixRule(v: unknown): Rule {
  const o = (v ?? {}) as Record<string, any>; return { lim: o.lim && typeof o.lim === 'object' ? { on: o.lim.on === true, wd: fixDay(o.lim.wd), we: fixDay(o.lim.we) } : null,
    ex: typeof o.ex?.d === 'string' ? { d: o.ex.d, min: num(o.ex.min, 0, 1440, 0), at: num(o.ex.at, 0, 1440, 0), end: num(o.ex.end, 0, 1440, 0) } : null, stop: typeof o.stop?.d === 'string' ? { d: o.stop.d } : null };
}
/** 혜택: 경험치·골드 배수와 기간(ms) */
export interface Boost { x: number; g: number; from: number; to: number }
export const fixBoost = (v: unknown): Boost | null => { const o = v as Partial<Boost> | null; return o && typeof o.to === 'number' ? { x: num(o.x, 1, 5, 1), g: num(o.g, 1, 5, 1), from: num(o.from, 0, 1e14, 0), to: o.to } : null; };
export const boostNow = (b: Boost | null, now: number) => b && now >= b.from && now < b.to ? b : null;
