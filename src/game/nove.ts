// 289 첫걸음의 진행. 새로 시작한 캐릭터만 P.nv 를 가짐(옛 저장에는 없으므로 아무것도 달라지지 않음)
import { NOVE, NV, type NvGoal } from '../data/nove.ts';
import { bountyReward } from '../data/balance.ts';
import { IT } from '../data/defs.ts';
import { GRADE } from '../data/content.ts';
import { gearValue, SLOTS } from '../data/stats.ts';
import { P, addGear, equip, fx, gainXp, hooks, later, save, tooLow } from './state.ts';
import { sideDone } from './side.ts';

export interface NoveSave { d: string[]; /** 미션 보상을 받아 봄 */ m?: number }
export function startNove() { P.nv = { d: [] }; seen = 0; hooks.dirty(); save(); }
const has = (g: NvGoal) => !!P.nv?.d.includes(g.id);
export const nvN = (g: NvGoal): number => Math.min(g.c, g.k === 'kill' ? P.kills : g.k === 'ench' ? +(P.maxE > 0) : g.k === 'side' ? sideDone() : g.k === 'fish' ? Object.keys(P.fish.n).length : g.k === 'col' ? P.col.length : g.k === 'mis' ? P.nv?.m ?? 0 : +!!P.form);
export const nvDone = () => P.nv?.d.length ?? 0;
/** 지금 보이는 목표. 다 채웠거나 옛 캐릭터면 빈 줄 */
export const nvList = (): NvGoal[] => P.nv ? NOVE.filter(g => !has(g) && P.lv >= g.lv) : [];
/** 화면 왼쪽 한 줄: 직접 해 보는 것을 먼저, 없으면 잡는 것 */
export const nvNow = (): NvGoal | null => { if (P.lv >= NV.hud) return null; const L = nvList(); return L.find(g => g.k === 'kill') ?? L[0] ?? null; };
export const nvTry = (): NvGoal | null => P.lv >= NV.hud ? null : nvList().find(g => g.k !== 'kill') ?? null;
export function nvReward(g: NvGoal) { const r = bountyReward(P.lv, g.min); return { ...r, t: [`경험치 ${r.xp.toLocaleString()}`, `${r.gold.toLocaleString()} 골드`, ...Object.entries(g.items ?? {}).map(([k, n]) => `${IT[k].n} ×${n}`), ...g.gear ? [`[${GRADE[g.gear.g].n}] ${IT[g.gear.id].n}`] : []].join(' · ') }; }
let seen = 0, busy = false;
/** 더 좋은 장비를 새로 얻었으면 입음(자동 사냥 중, NV.wear 전). 처음 하는 사람이 가방을 몰라 처음 옷으로 쓰러지던 것 */
function wear() {
  const n = P.gear.length; if (n <= seen || !P.auto || P.lv >= NV.wear) { seen = n; return; }
  for (const s of SLOTS) { let b = -1, v = P[s] ? gearValue(P[s]!) : -1; P.gear.forEach((x, i) => { if (IT[x.id].k === s && !tooLow(x) && gearValue(x) > v) { v = gearValue(x); b = i; } }); if (b >= 0) equip(b); } seen = P.gear.length;
}
/** 사건이 있을 때마다(잡음·강화·이야기·낚시·등록·미션·변신) 봄. 한 번에 하나씩 */
export function nvCheck() {
  if (!P.nv || busy) return; wear(); const g = nvList().find(x => nvN(x) >= x.c); if (!g) return;
  const r = nvReward(g); busy = true; P.nv.d.push(g.id); P.gold += r.gold; for (const [k, n] of Object.entries(g.items ?? {})) P.inv[k] = (P.inv[k] || 0) + n; if (g.gear) addGear(g.gear.id, g.gear.g);
  hooks.msg(`첫걸음 ${nvDone()}/${NOVE.length}: ${g.n} · ${r.t}`, '#9fe8ff'); hooks.sfx('quest'); fx.push({ k: 'quest', x: P.x, y: P.y }); fx.push({ k: 'num', x: P.x, y: P.y, s: '첫걸음 완료', c: '#9fe8ff', big: true }); gainXp(r.xp); busy = false; save(); hooks.dirty(); later(1.2, nvCheck);
}
