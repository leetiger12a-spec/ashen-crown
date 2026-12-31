// 282 옷장: 센 장비를 끼고도 마음에 드는 모습으로 보이게. 한 번이라도 가졌던 무기·갑옷의 모습을 모아 두고 고름(보이는 것만, 능력치·강화·세트는 낀 장비 그대로)
import { IT } from '../data/defs.ts';
import { COLS } from '../data/content.ts';
import { baseId, canShape, SHAPES, wepLook } from '../data/heft.ts';
import { titleAt, titleOk } from '../data/titles.ts';
import type { LookRec } from '../data/look.ts';
import { P, hooks, save, type Gear } from './state.ts';

const kindOf = (id: string) => IT[id]?.k, okCls = (id: string, cls: string) => !IT[id]?.cls || IT[id].cls === cls;
export function closetSeen(id: string) { const k = kindOf(id); if ((k === 'wep' || k === 'arm') && !P.look.got.includes(id)) P.look.got.push(id); }
/** 저장을 읽은 뒤: 낀 것·가방·컬렉션에 넣은 것까지 모두 가졌던 것으로 */
export function closetSync() { for (const g of [P.wep, P.arm, ...P.gear]) if (g) closetSeen(g.id); for (const c of P.col) { const [i, j] = c.split(':').map(Number), r = COLS[i]?.req[j]; if (r) closetSeen(r[0]); } }
export function fixLook(v?: Partial<LookRec> | null): LookRec { const got = Array.isArray(v?.got) ? [...new Set(v!.got.filter(x => typeof x === 'string' && (kindOf(x) === 'wep' || kindOf(x) === 'arm')))] : [], pick = (x: unknown, k: string) => typeof x === 'string' && kindOf(baseId(x) ?? '') === k && got.includes(baseId(x)!) ? x : ''; return { wep: pick(v?.wep, 'wep'), arm: pick(v?.arm, 'arm'), got, ttl: titleAt(v?.ttl) >= 0 ? v!.ttl! : 0 }; }
/** 294 지금 머리 위에 보이는 칭호(얻은 것만). 0 = 없음 */ export const titleOn = () => titleOk(P.look.ttl, P.ach.length);
/** 칭호 달기. 같은 것을 다시 고르면 뗌 */ export function titlePick(c: number): boolean { if (!titleOk(c, P.ach.length)) return false; P.look.ttl = P.look.ttl === c ? 0 : c; save(); hooks.dirty(); return true; }
/** 그 직업이 고를 수 있는 모습. 값이 낮은 것부터 */
export const closetList = (k: 'wep' | 'arm', cls: string = P.cls) => P.look.got.filter(id => kindOf(id) === k && okCls(id, cls)).sort((a, b) => IT[a].price - IT[b].price);
export const closetAll = (k: 'wep' | 'arm', cls: string = P.cls) => Object.keys(IT).filter(id => kindOf(id) === k && okCls(id, cls)).length;
/** 고르기. 같은 것을 다시 고르면 낀 장비 그대로. 활·지팡이는 모양(~l·m·h)을 붙인 이름표도 받음 */
export function closetPick(look: string): boolean { const id = baseId(look) ?? '', k = kindOf(id); if (k !== 'wep' && k !== 'arm' || !P.look.got.includes(id) || !okCls(id, P.cls)) return false; const sh = look.split('~')[1]; if (sh && !(canShape(id) && (SHAPES as readonly string[]).includes(sh))) return false; P.look[k] = P.look[k] === look ? '' : look; save(); hooks.dirty(); return true; }
export function closetOff(k: 'wep' | 'arm') { P.look[k] = ''; save(); hooks.dirty(); }
/** 낀 장비 g 에 모습 look 을 입힘. 없거나 직업이 다르면 낀 그대로 */
export function dressAs(g: Gear | null, look: string, cls: string): Gear | null { if (!g || !look) return g; const [id, s] = look.split('~'); if (!IT[id] || !okCls(id, cls)) return g; const { s: _s, ...r } = g; return { ...r, id, ...(s ? { s: s as Gear['s'] } : {}) }; }
const memo = { wep: { g: null as Gear | null, k: '', r: null as Gear | null }, arm: { g: null as Gear | null, k: '', r: null as Gear | null } };
function view(k: 'wep' | 'arm') { const g = P[k], m = memo[k], key = g ? `${P.look[k]}|${P.cls}|${wepLook(g)}|${g.e}|${g.g}|${g.c ?? ''}` : ''; if (m.g !== g || m.k !== key) { m.g = g; m.k = key; m.r = dressAs(g, P.look[k], P.cls); } return m.r; }
/** 화면에 보이는 무기·갑옷. 장면은 P.wep·P.arm 대신 이것을 씀 */
export const LK = { get wep() { return view('wep'); }, get arm() { return view('arm'); } };
