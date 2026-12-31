// 288 마을 사람 곁가지 이야기의 진행. 이야기·보상은 data/side.ts, 창은 main.ts sideHtml
import { SIDE, SIDE_BY, SIDE_MAX, SIDE_REW, type SideCh, type SideStory } from '../data/side.ts';
import { bountyReward } from '../data/balance.ts';
import { MD } from '../data/defs.ts';
import { ZN } from '../data/defs.ts';
import { P, gainXp, hooks, hzKnown, save } from './state.ts';

const rec = (s: SideStory) => P.side[s.id] ?? [0, 0, 0] as const;
export const doneOf = (s: SideStory) => rec(s)[0], sideDone = () => SIDE.reduce((a, s) => a + doneOf(s), 0);
/** 그 일을 지금까지 모두 몇 번 했나(시작할 때와의 차이로 셈) */
export function tally(c: SideCh): number { const g = c.g; return g.k === 'zone' ? Object.entries(MD).reduce((a, [k, d]) => a + (d.z === g.z ? P.dex[k] || 0 : 0), 0) : g.k === 'boss' ? P.dex[g.t] || 0 : g.k === 'fish' ? Object.values(P.fish.n).reduce((a, v) => a + v[0], 0) : 0; }
export type SideSt = 'none' | 'wait' | 'new' | 'on' | 'ok' | 'end';
/** 이 사람 이야기의 지금: 다음 장, 상태(wait 아직 못 함 · new 들을 수 있음 · on 하는 중 · ok 받을 수 있음 · end 다 끝남), 한 수, 막힌 까닭 */
export function sideOf(who: string): { s: SideStory; c: SideCh | null; i: number; st: SideSt; n: number; why: string } | null {
  const s = SIDE_BY[who]; if (!s) return null; const [i, on, base] = rec(s), c = s.ch[i] ?? null; if (!c) return { s, c, i, st: 'end', n: 0, why: '' };
  if (on) { const n = c.g.k === 'talk' ? base : Math.min(c.g.c, Math.max(0, tally(c) - base)); return { s, c, i, st: n >= c.g.c ? 'ok' : 'on', n, why: '' }; }
  const a = c.after && SIDE.find(x => x.id === c.after), why = P.lv < c.lv ? `Lv ${c.lv}` : a && doneOf(a) < 3 ? `「${a.title}」 뒤에` : ''; return { s, c, i, st: why ? 'wait' : 'new', n: 0, why };
}
/** 이름 옆 표시: ! 새 이야기 · ? 받을 것 */
export const sideMark = (who: string): '' | '!' | '?' => { const q = sideOf(who); return q?.st === 'new' ? '!' : q?.st === 'ok' || errandFor(who) ? '?' : ''; };
/** 다른 사람 부탁으로 이 사람에게 전할 것이 있음 */
export const errandFor = (who: string): SideStory | null => SIDE.find(s => { const r = rec(s), c = s.ch[r[0]]; return !!r[1] && c?.g.k === 'talk' && c.g.t === who && !r[2]; }) ?? null;
export function sideStart(who: string): boolean { const q = sideOf(who); if (q?.st !== 'new') return false; P.side[q.s.id] = [q.i, 1, tally(q.c!)]; hooks.sfx('quest'); hooks.msg(`이야기 시작: ${q.c!.n}`, '#ffd27a'); hooks.dirty(); save(); return true; }
export function errandDone(who: string): SideStory | null { const s = errandFor(who); if (!s) return null; P.side[s.id] = [rec(s)[0], 1, 1]; hooks.sfx('ok'); hooks.dirty(); save(); return s; }
export const sideReward = (i: number) => { const r = SIDE_REW[i]; return { ...bountyReward(P.lv, r.min), items: r.items }; };
export function sideTake(who: string): boolean {
  const q = sideOf(who); if (q?.st !== 'ok') return false; const r = sideReward(q.i); P.side[q.s.id] = [q.i + 1, 0, 0]; P.gold += r.gold; gainXp(r.xp); for (const [k, n] of Object.entries(r.items)) P.inv[k] = (P.inv[k] || 0) + n;
  hooks.sfx('quest'); hooks.msg(q.i === 2 ? `「${q.s.title}」 이야기를 끝까지 들었다. (${sideDone()} / ${SIDE_MAX})` : `이야기 「${q.c!.n}」 완료`, '#ffd27a'); hooks.dirty(); save(); return true;
}
/** 이야기가 끝난 사람은 끝난 뒤의 말도 함 */
export const sideLater = (who: string) => { const q = sideOf(who); return q?.st === 'end' ? [...q.s.later, ...q.s.later] : []; };
/** 할 일 한 줄 */
export const goalText = (c: SideCh) => c.g.k === 'zone' ? `${ZN[c.g.z]}의 몬스터 처치` : c.g.k === 'boss' ? `${MD[c.g.t].n} 처치` : c.g.k === 'fish' ? '물가에서 물고기 낚기' : `${c.g.t}에게 말 걸기`;
/** 바로 갈 수 있는 사냥터. 0 이면 단추 없음, 음수면 아직 못 가 본 곳 */
export const goalZone = (c: SideCh) => { const z = c.g.k === 'zone' ? c.g.z : c.g.k === 'boss' ? MD[c.g.t].z : 0; return z && !hzKnown(z) ? -z : z; };
