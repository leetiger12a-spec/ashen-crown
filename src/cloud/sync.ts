// 270 저장 맞추기. 폰(localStorage)의 캐릭터 세 칸과 계정의 세 칸을 견줌. 덮어쓰기 전에 진 쪽을 반드시 남김.
export const KEY0 = 'ashen-crown-iso-v1', slotKey = (i: number) => i ? `${KEY0}-s${i}` : KEY0, SLOTS = [0, 1, 2] as const;
type LS = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
/** 이 폰의 저장이 누구 것인지(m), 칸마다 마지막으로 맞춘 판(ut)과 그때 저장의 표시(h) */
export interface Meta { m: string; s: Record<string, { ut: string; h: string }> }
const META = 'ac.sync';
export const readMeta = (ls: LS): Meta => { try { const o = JSON.parse(ls.getItem(META) || 'null'); if (o && typeof o.m === 'string') return { m: o.m, s: o.s ?? {} }; } catch { /* 새로 */ } return { m: '', s: {} }; };
export const writeMeta = (ls: LS, x: Meta) => ls.setItem(META, JSON.stringify(x));
export const hash = (s: string) => { let a = 2166136261, b = 5381; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b, 33) ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36) + s.length.toString(36); };
export const saveOk = (j: string | null): { lv: number; cls: string; ts: number } | null => { try { const o = JSON.parse(j || 'null'); return o && Number.isInteger(o.lv) && o.lv > 0 ? { lv: o.lv, cls: typeof o.cls === 'string' ? o.cls : 'knight', ts: typeof o.ts === 'number' ? o.ts : 0 } : null; } catch { return null; } };

export type Act = 'none' | 'same' | 'up' | 'down' | 'ask';
/** 한 칸: 폰의 저장 l, 계정의 저장 c(판 ut), 마지막으로 맞춘 것 b */
export function decide(l: string | null, c: { d: string; ut: string } | null, b: { ut: string; h: string } | undefined): Act {
  const L = saveOk(l), C = c && saveOk(c.d); if (!L && !C) return 'none'; if (!C) return 'up'; if (!L) return 'down'; if (l === c!.d) return 'same';
  if (b && b.ut === c!.ut) return 'up'; if (b && b.h === hash(l!)) return 'down'; return 'ask';   // 폰만 바뀜 · 계정만 바뀜 · 둘 다 바뀜
}
/** 다른 가족이 쓰던 폰: 지금 칸을 그 가족 이름으로 치워 두고, 이 가족 것이 있으면 꺼냄. 지우는 것은 옮겨 적은 뒤에만 */
export function swapTo(ls: LS, from: string, to: string) {
  if (from === to) return; const ks = [...SLOTS.flatMap(i => [slotKey(i), slotKey(i) + '-bak']), 'ashen-crown-slot', META], box = (m: string, k: string) => `ac.own.${m || '_'}.${k}`;
  for (const k of ks) { const v = ls.getItem(k); if (v !== null) ls.setItem(box(from, k), v); else ls.removeItem(box(from, k)); }   // 먼저 모두 적음(자리가 모자라면 여기서 멈추고 지금 칸은 그대로)
  for (const k of ks) { const v = ls.getItem(box(to, k)); if (v !== null) ls.setItem(k, v); else ls.removeItem(k); }
}
/** 폰에 남은 주인 없는(로그인 전부터 있던) 저장 */
export const orphan = (ls: LS) => SLOTS.map(i => ({ i, info: saveOk(ls.getItem(slotKey(i))) })).filter(x => x.info);
