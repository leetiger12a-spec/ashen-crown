// 270 운영자 폰: 짝지은 아이마다 정한 것(제한·혜택·우편)을 이 폰에 적어 두고 우편함에 올림. 아이 폰이 받았는지·기록은 아이 쪽지로 앎. 화면은 ops.ts
import { Box, keysOf, newCode, pwNew, pwOk, type Keys, type Pw } from './box.ts';
import { Clock } from './clock.ts';
import { fixBoost, fixRule, type Boost, type Rule } from './limit.ts';
import { cleanName, fixDays, fixMails, type Days, type Mail, type Now } from './kid.ts';
import { OPK } from './on.ts';

export interface OpMail extends Mail { /** 취소함(아이 폰에 전해지기 전에 받았으면 got 이 이김) */ x?: 1 }
export interface OpKid { id: string; nick: string; code: string; k: Keys; v: number; rule: Rule; boost: Boost | null; mails: OpMail[]; days: Days; st: (Now & { t: number }) | null; ack: number; paired: boolean; bye: boolean }
export interface OpRec { pw: Pw | null; fg: number; kids: OpKid[] }
const n = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? v : 0;
export const readOp = (ls: Pick<Storage, 'getItem'>): OpRec | null => { try { const o = JSON.parse(ls.getItem(OPK) || 'null'); if (!o || !Array.isArray(o.kids)) return null; return { pw: o.pw?.s ? o.pw : null, fg: n(o.fg), kids: (o.kids as Record<string, any>[]).filter(x => x?.k?.k && x.id).map(x => ({ id: String(x.id), nick: cleanName(String(x.nick ?? '')) || '아이', code: String(x.code ?? ''), k: x.k, v: n(x.v), rule: fixRule(x.rule), boost: fixBoost(x.boost), mails: fixMails(x.mails).map((m, i) => ({ ...m, ...(x.mails[i]?.x ? { x: 1 as const } : {}) })), days: fixDays(x.days), st: x.st && typeof x.st === 'object' ? { t: n(x.st.t), lv: n(x.st.lv), cls: String(x.st.cls ?? '').slice(0, 12), z: n(x.st.z), on: x.st.on === true } : null, ack: n(x.ack), paired: x.paired === true, bye: x.bye === true })) }; } catch { return null; } };
/** 아이에게 보내는 쪽지 */
export const orderOf = (x: OpKid, pw: Pw | null, q: number) => x.bye ? { v: x.v, bye: 1, q } : { v: x.v, q, n: x.nick, r: x.rule, b: x.boost, p: pw, m: x.mails.filter(m => !m.got && !m.x).slice(-40) };
/** 아이의 쪽지를 받아 적음. 날마다 기록은 더 긴 쪽을 남겨 옛 쪽지가 와도 줄지 않음 */
export function takeStatus(x: OpKid, t: number, v: Record<string, unknown>): void {
  if (x.st && t < x.st.t) return; const c = (v.c ?? {}) as Partial<Now>; x.paired = true; x.code = ''; x.ack = Math.max(x.ack, n(v.a)); if (v.c) x.st = { t, lv: n(c.lv) || x.st?.lv || 0, cls: String(c.cls || x.st?.cls || '').slice(0, 12), z: n(c.z), on: c.on === true };
  for (const [k, d] of Object.entries(fixDays(v.d))) if (!x.days[k] || d.s >= x.days[k].s) x.days[k] = d; for (const k of Object.keys(x.days).sort().slice(0, -60)) delete x.days[k];
  const g = new Map((Array.isArray(v.g) ? v.g as [string, number][] : []).filter(Array.isArray)); for (const m of x.mails) if (!m.got && g.has(m.id)) { m.got = n(g.get(m.id)) || t; delete m.x; }
}
const GAP = 500;
export class Op {
  rec: OpRec; clock: Clock; onChange: () => void = () => { }; private ls: Storage; private box = new Map<string, Box>(); private tm = new Map<string, ReturnType<typeof setTimeout>>(); private urls?: string[]; private q = 0;
  constructor(ls: Storage, clock: Clock, urls?: string[]) { this.ls = ls; this.clock = clock; this.urls = urls; this.rec = readOp(ls) ?? { pw: null, fg: 0, kids: [] }; }
  save() { try { this.ls.setItem(OPK, JSON.stringify(this.rec)); } catch { /* 자리 없음 */ } }
  /** 우편함에 이음. watch: 화면을 보는 중이라고 알려 아이 폰이 자주 보내게 함 */
  open(watch: boolean) { if (watch) this.q = this.clock.now(); for (const x of this.rec.kids) this.link(x); }
  private link(x: OpKid) { let b = this.box.get(x.id); if (!b) { b = new Box(x.k, 'o', () => this.clock.now(), this.urls); b.sure = () => this.clock.ok; b.on = m0 => { const m = { ...m0, t: Math.min(m0.t, this.clock.now()) }; if (m.v.u === 1) { takeStatus(x, m.t, m.v); if (x.bye || x.paired) { this.drop(x); } this.onChange(); return; } takeStatus(x, m.t, m.v); this.save(); this.onChange(); }; b.onNet = () => this.onChange(); this.box.set(x.id, b); b.open(); } else b.wake(); this.send(x, 0); }
  /** 운영자를 그만둠(짝이 없을 때만) */ quit() { if (this.rec.kids.length) return; this.close(); try { this.ls.removeItem(OPK); } catch { /* 무시 */ } }
  close() { for (const t of this.tm.values()) clearTimeout(t); this.tm.clear(); for (const b of this.box.values()) b.close(); this.box.clear(); }
  net(x: OpKid) { return this.box.get(x.id)?.net ?? 0; }
  watch() { if (!this.clock.ok) void this.time(); this.q = this.clock.now(); for (const x of this.rec.kids) this.send(x, 0); }
  private send(x: OpKid, ms = GAP) { clearTimeout(this.tm.get(x.id)); this.tm.set(x.id, setTimeout(() => { void this.box.get(x.id)?.put(orderOf(x, this.rec.pw, this.q)); }, ms)); }
  /** 무엇을 바꿨을 때: 적고 보냄. 번호가 오르므로 아이 폰은 앞선 쪽지를 버림 */
  put(x: OpKid) { x.v = Math.max(x.v + 1, Math.floor(this.clock.now() / 1000)); this.save(); if (!this.box.has(x.id)) this.link(x); this.send(x); }
  async add(nick: string): Promise<OpKid> { const code = newCode(), x: OpKid = { id: 'k' + code.slice(0, 6) + Date.now().toString(36), nick, code, k: await keysOf(code), v: 0, rule: { lim: null, ex: null, stop: null }, boost: null, mails: [], days: {}, st: null, ack: 0, paired: false, bye: false }; this.rec.kids.push(x); this.put(x); return x; }
  drop(x: OpKid) { this.rec.kids = this.rec.kids.filter(q => q !== x); this.save(); const b = this.box.get(x.id); this.box.delete(x.id); setTimeout(() => b?.close(), 1500); }
  async setPw(p: string) { this.rec.pw = await pwNew(p); this.rec.fg = 0; for (const x of this.rec.kids) this.put(x); this.save(); }
  check(p: string) { return pwOk(p, this.rec.pw); }
  /** 진짜 시각(게임을 내려 주는 서버) */
  async time() { try { const r = await fetch('./manifest.webmanifest?t=' + Math.random().toString(36).slice(2), { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(6000) }), d = Date.parse(r.headers.get('date') ?? ''); if (d > 1.6e12) { this.clock.set(d + 500); for (const b of this.box.values()) b.ready(); } } catch { /* 인터넷 없음 */ } }
}
/** 부장님이 게임을 켰을 때 잠깐: 우편함이 비워졌어도 정한 것이 다시 올라가고, 아이 기록을 받아 둠 */
export async function resync(ls: Storage, urls?: string[]) { const o = new Op(ls, new Clock(ls), urls); if (!o.rec.kids.length) return; await o.time(); o.open(false); setTimeout(() => { o.save(); o.close(); }, 20000); }
