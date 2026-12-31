// 270 아이 폰: 운영자가 정한 시간 제한·혜택·우편을 이 폰에 적어 두고 지킴(인터넷이 없어도). 접속 기록을 쌓아 운영자 폰으로 보냄. 화면은 view.ts
import { Box, pwOk, type Keys, type Note, type Pw } from './box.ts';
import { Clock } from './clock.ts';
import { boostNow, dayId, fixBoost, fixRule, minOf, stateOf, warnAt, type Boost, type Rule, type State } from './limit.ts';
import { KID, OPB } from './on.ts';

export interface Gift { gold: number; items: [string, number][]; gear: { id: string; e: number; g: number }[] }
export interface Mail { id: string; msg: string; gift: Gift; at: number; got: number }
/** 하루: 한 초와 켠 때~끈 때(0시부터 몇 분째) */
export interface Day { s: number; r: [number, number][] }
export type Days = Record<string, Day>;
export interface Now { lv: number; cls: string; z: number; on: boolean }
export interface KidRec { k: Keys; v: number; nick: string; rule: Rule; boost: Boost | null; mails: Mail[]; got: [string, number][]; pw: Pw | null; days: Days; at: number }
export interface Host { msg(t: string, c?: string): void; warn(min: number): void; busy(): boolean; save(): void; look(): { lv: number; cls: string; z: number }; give(g: Gift): void; dirty(): void }
export type Halt = State['why'] | 'net';
export interface View { stop(k: Kid, w: Halt): void; clear(): void }

const n = (v: unknown, d = 0) => typeof v === 'number' && Number.isFinite(v) ? v : d, str = (v: unknown, k = 60) => typeof v === 'string' ? v.slice(0, k) : '';
export const cleanName = (s: string) => s.replace(/[<>&"'\\\s]/g, '').slice(0, 8);
export const fixGift = (v: unknown): Gift => { const o = (v ?? {}) as Record<string, unknown>; return { gold: Math.min(1e12, Math.max(0, Math.floor(n(o.gold)))), items: (Array.isArray(o.items) ? o.items as unknown[][] : []).slice(0, 12).filter(x => Array.isArray(x) && typeof x[0] === 'string' && n(x[1]) > 0).map(x => [String(x[0]).slice(0, 24), Math.min(9999, Math.floor(n(x[1])))]), gear: (Array.isArray(o.gear) ? o.gear as Record<string, unknown>[] : []).slice(0, 6).filter(x => typeof x?.id === 'string').map(x => ({ id: str(x.id, 24), e: Math.max(0, Math.min(15, Math.floor(n(x.e)))), g: Math.max(0, Math.min(4, Math.floor(n(x.g)))) })) }; };
export const fixMails = (v: unknown): Mail[] => (Array.isArray(v) ? v as Record<string, unknown>[] : []).slice(0, 60).filter(x => typeof x?.id === 'string').map(x => ({ id: str(x.id, 24), msg: str(x.msg, 40), gift: fixGift(x.gift), at: n(x.at), got: n(x.got) }));
export const fixDays = (v: unknown): Days => Object.fromEntries(Object.entries((v ?? {}) as Record<string, Day>).filter(([k, d]) => /^\d{8}$/.test(k) && d && typeof d === 'object').slice(-60).map(([k, d]) => [k, { s: Math.max(0, Math.min(90000, n(d.s))), r: (Array.isArray(d.r) ? d.r : []).slice(-80).filter(x => Array.isArray(x)).map(x => [Math.max(0, Math.min(1440, Math.floor(n(x[0])))), Math.max(0, Math.min(1440, Math.floor(n(x[1]))))] as [number, number]) }]));
export const readKid = (ls: Pick<Storage, 'getItem'>): KidRec | null => { try { const o = JSON.parse(ls.getItem(KID) || 'null'); return o?.k?.k ? { k: o.k, v: n(o.v), nick: cleanName(str(o.nick)) || '모험가', rule: fixRule(o.rule), boost: fixBoost(o.boost), mails: fixMails(o.mails), got: (Array.isArray(o.got) ? o.got : []).filter((x: unknown) => Array.isArray(x)).slice(-300), pw: o.pw?.s && o.pw?.h ? { s: str(o.pw.s, 99), h: str(o.pw.h, 99) } : null, days: fixDays(o.days), at: n(o.at) } : null; } catch { return null; } };
/** 운영자가 보낸 쪽지를 적용. 번호가 앞선 것(되돌려 보내기)은 버림. 이미 받은 우편은 다시 나타나지 않음 */
export function applyOrder(K: KidRec, v: Record<string, unknown>): 'old' | 'ok' | 'bye' { if (n(v.v) <= K.v) return 'old'; K.v = n(v.v); if (v.bye === 1) return 'bye'; const o = (v.r ?? {}) as unknown; K.rule = fixRule(o); K.boost = fixBoost(v.b); K.nick = cleanName(str(v.n)) || K.nick; const p = v.p as Pw | undefined; if (p?.s && p.h) K.pw = { s: str(p.s, 99), h: str(p.h, 99) }; const g = new Set(K.got.map(x => x[0])); K.mails = fixMails(v.m).filter(x => !g.has(x.id)); return 'ok'; }
/** 다음 날로 넘어갔거나 처음이면 새 줄, 3분 안에 돌아왔으면 하던 줄을 이음 */
export function tickDay(D: Days, now: number, add: number, fresh: boolean): Day { const id = dayId(now), m = Math.floor(minOf(now)), d = D[id] ??= { s: 0, r: [] }, l = d.r[d.r.length - 1]; d.s += add; if (!l || fresh && m - l[1] > 3) { d.r.push([m, m]); if (d.r.length > 80) d.r.shift(); } else l[1] = Math.max(l[1], m); for (const k of Object.keys(D).sort().slice(0, -30)) delete D[k]; return d; }

const GRACE = 180, SLOW = 300e3, FAST = 30e3;
export class Kid {
  rec: KidRec; clock: Clock; box: Box; view: View; host: Host | null = null; halted: Halt | null = null; st: State = { ok: true, why: '', left: Infinity, next: -1, day: null };
  private ls: Storage; private lastT = 0; private fresh = true; private grace = 0; private was = Infinity; private sent = 0; private kept = 0; private watch = 0; private gone = false; onChange: () => void = () => { }; private open1: (() => void) | null = null;
  constructor(rec: KidRec, view: View, ls: Storage, clock: Clock, urls?: string[]) { this.rec = rec; this.view = view; this.ls = ls; this.clock = clock; this.box = new Box(rec.k, 'c', () => clock.now(), urls); this.box.sure = () => clock.ok; this.box.on = x => this.order(x); this.eval(); }
  private keep() { if (this.gone) return; this.kept = performance.now(); try { this.ls.setItem(KID, JSON.stringify(this.rec)); } catch { /* 자리 없음 */ } }
  /** 오늘 한 초 */ get played() { return this.rec.days[dayId(this.clock.now())]?.s ?? 0; }
  get mails() { return this.rec.mails; } today() { return dayId(this.clock.now()); }
  /** 시계를 아직 못 맞췄는데 폰 날짜가 넘어갔으면 새날 시간을 주지 않음(날짜를 앞당겨 다시 받는 것을 막음) */
  private eval(): Halt | null { const now = this.clock.now(), k = Object.keys(this.rec.days).sort().pop(); this.st = stateOf(this.rec.rule, this.played, now); if (!this.st.ok) return this.st.why; return !this.clock.ok && this.rec.rule.lim?.on && k && dayId(now) > k ? 'net' : null; }
  private order({ v }: Note) { const a = Number(v.q); if (a > this.clock.now() - 200e3) this.watch = this.clock.now(); const was = new Set(this.rec.mails.map(x => x.id)), r = applyOrder(this.rec, v); if (r === 'bye') return void this.unpair(); if (r === 'ok') { this.keep(); const k = this.rec.mails.filter(x => !was.has(x.id)).length; if (k && this.host) this.host.msg(`우편이 ${k}통 왔다. 「우편」을 눌러 받자.`, '#ffd27a'); this.host?.dirty(); this.onChange(); this.check(); } if (r === 'ok' || performance.now() - this.sent > FAST) this.tell(); }
  /** 운영자 폰으로: 마지막 상태 한 장. 날마다 기록은 14일치를 늘 함께 보내 중간에 못 전한 날도 채워짐 */
  tell(on = !!this.host && !this.halted && !document.hidden) { if (this.gone) return; this.sent = performance.now(); const L = this.host?.look() ?? this.look0(); void this.box.put({ a: this.rec.v, g: this.rec.got.slice(-60), d: Object.fromEntries(Object.entries(this.rec.days).sort((a, b) => a[0] < b[0] ? -1 : 1).slice(-14).map(([k, d]) => [k, { s: Math.round(d.s), r: d.r }])), c: { ...L, on } }); }
  look0: () => { lv: number; cls: string; z: number } = () => ({ lv: 0, cls: '', z: 0 });
  /** 게임을 열어도 될 때까지. 되면 바로 돌아옴 */
  async gate(): Promise<void> { this.box.open(); void this.time(); setInterval(() => this.sec(), 1000); document.addEventListener('visibilitychange', () => { if (document.hidden) { this.keep(); this.host?.save(); this.tell(false); } else { this.lastT = performance.now(); this.fresh = true; void this.time(); this.box.wake(); if (!this.halted) this.tell(); } }); addEventListener('pagehide', () => { this.keep(); this.tell(false); }); addEventListener('online', () => { void this.time(); this.box.wake(); });
    const w = this.eval(); if (!w) return; if (w === 'net') { await this.time(); if (!this.eval()) return; } this.halted = this.eval(); this.view.stop(this, this.halted!); this.tell(false); await new Promise<void>(ok => { this.open1 = ok; }); }
  start(h: Host) { this.host = h; this.lastT = performance.now(); this.fresh = true; this.was = Infinity; if (this.mails.length) h.msg(`받을 우편이 ${this.mails.length}통 있다.`, '#ffd27a'); tickDay(this.rec.days, this.clock.now(), 0, true); this.keep(); this.tell(true); }
  private timeAt = -1e9;
  /** 진짜 시각: 게임을 내려 주는 서버의 답에 적힌 시각(폰 시계와 상관없음) */
  async time(): Promise<boolean> { if (performance.now() - this.timeAt < 5000) return this.clock.ok; this.timeAt = performance.now(); try { const a = performance.now(), r = await fetch('./manifest.webmanifest?t=' + Math.random().toString(36).slice(2), { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(6000) }), d = Date.parse(r.headers.get('date') ?? ''); if (d > 1.6e12) { this.clock.set(d + 500 + (performance.now() - a) / 2); this.box.ready(); this.check(); return true; } } catch { /* 인터넷 없음 */ } return false; }
  private sec() {
    const t = performance.now(), d = (t - this.lastT) / 1000; this.lastT = t; if (document.hidden || this.gone) return; if (t - this.timeAt > (this.clock.ok ? 600e3 : 20e3)) void this.time();
    const b = boostNow(this.rec.boost, this.clock.now()); OPB.x = b?.x ?? 1; OPB.g = b?.g ?? 1; if (this.halted || !this.host) { this.check(); return; }
    tickDay(this.rec.days, this.clock.now(), Math.max(0, Math.min(5, d)), this.fresh); this.fresh = false; if (t - this.kept > 10e3) this.keep(); this.check(d); if (this.halted) return; const w = warnAt(this.was, this.st.left); this.was = this.st.left; if (w) this.host.warn(w / 60);
    if (t - this.sent > (this.clock.now() - this.watch < 200e3 ? FAST : SLOW)) this.tell();
  }
  private check(d = 0) {
    const w = this.eval(); if (this.halted) { if (!w) this.resume(); else if (w !== this.halted) { this.halted = w; this.view.stop(this, w); } return; } if (!w || !this.host) { this.grace = 0; return; }
    if (w !== 'stop' && this.host.busy() && this.grace < GRACE) { if (!this.grace) this.host.msg('시간이 다 됐다. 이 싸움만 마치면 저장하고 멈춘다.', '#ffd27a'); this.grace += d || .01; return; }
    this.halted = w; this.grace = 0; this.host.save(); this.keep(); this.tell(false); this.view.stop(this, w);   // 저장부터 하고 덮음. 게임은 그 자리에 멈춰 있어 다시 열리면 이어짐
  }
  private resume() { this.halted = null; this.grace = 0; this.was = Infinity; this.lastT = performance.now(); this.fresh = true; this.view.clear(); if (this.open1) { const f = this.open1; this.open1 = null; f(); } else { this.host?.msg('다시 이어서 할 수 있다!', '#4fd1a5'); this.tell(true); } }
  /** 멈춤 화면의 「다시 확인」 */ async again() { this.box.wake(); await this.time(); this.check(); if (this.halted) this.tell(false); }
  /** 우편 받기: '받음'과 물건이 같은 순간에 이 폰에 적힘(사이에 끊길 틈이 없음) */
  claim(id: string): string { const i = this.rec.mails.findIndex(x => x.id === id); if (i < 0 || this.rec.got.some(x => x[0] === id)) return '이미 받은 우편이다.'; if (!this.host || this.halted) return '게임을 하는 중에 받을 수 있다.'; const [x] = this.rec.mails.splice(i, 1); this.rec.got.push([id, Math.floor(this.clock.now())]); this.rec.got = this.rec.got.slice(-300); this.keep(); this.host.give(x.gift); this.host.save(); this.host.dirty(); this.tell(); return ''; }
  async free(pw: string): Promise<boolean> { if (!await pwOk(pw, this.rec.pw)) return false; this.unpair(); return true; }
  private unpair() { void this.box.put({ a: this.rec.v, g: this.rec.got.slice(-60), d: this.rec.days, u: 1 }).then(() => setTimeout(() => this.box.close(), this.box.net ? 6000 : 60000)); this.gone = true; try { this.ls.removeItem(KID); } catch { /* 무시 */ } OPB.x = OPB.g = 1; if (this.halted) { this.halted = null; this.view.clear(); this.open1?.(); } this.host?.msg('운영자와의 짝짓기가 풀렸다.', '#a99fae'); this.host?.dirty(); this.onGone(); }
  onGone: () => void = () => { }; get off() { return this.gone; }
}
/** 번호를 넣어 운영자의 첫 쪽지를 기다림 */
export async function meet(k: Keys, clock: Clock, urls?: string[], ms = 25000): Promise<{ v: Record<string, unknown> } | 'net' | 'none'> { const b = new Box(k, 'c', () => clock.now(), urls); return new Promise(ok => { const end = (r: { v: Record<string, unknown> } | 'net' | 'none') => { clearTimeout(t); b.close(); ok(r); }, t = setTimeout(() => end(b.net ? 'none' : 'net'), ms); b.on = x => { if (x.v.bye !== 1) end({ v: x.v }); }; b.open(); }); }
export const newKid = (k: Keys, v: Record<string, unknown>, now: number): KidRec => { const r: KidRec = { k, v: 0, nick: '모험가', rule: { lim: null, ex: null, stop: null }, boost: null, mails: [], got: [], pw: null, days: {}, at: now }; applyOrder(r, v); return r; };
