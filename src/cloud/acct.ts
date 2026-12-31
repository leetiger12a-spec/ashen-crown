// 270 가족 계정이 도는 곳: 로그인 확인 → 저장 맞추기 → 시간 재기·제한·접속 기록·우편. 화면은 view.ts, 운영자 화면은 ops.ts
import { Fb, FbErr, type Doc, type FbCfg, type Val, type Wr } from './rest.ts';
import { Clock } from './clock.ts';
import { boostNow, dayId, fixBoost, fixRule, stateOf, warnAt, type Boost, type Rule, type State } from './limit.ts';
import { decide, hash, orphan, readMeta, saveOk, SLOTS, slotKey, swapTo, writeMeta } from './sync.ts';
import { OPB } from './on.ts';

export interface Me { m: string; nick: string; op: boolean; uid: string; rt: string }
export interface Gift { gold: number; items: [string, number][]; gear: { id: string; e: number; g: number }[] }
export interface Mail { id: string; msg: string; gift: Gift; got: number; at: number }
export interface Run { a: number; b: number }
export interface DayRec { d: string; sec: number; runs: Run[]; up: number; dev: string; lv: number; cls: string; z: number }
/** 게임 쪽에서 해 줄 일 */
export interface Host { msg(t: string, c?: string): void; warn(min: number): void; busy(): boolean; save(): void; slot(): number; look(): { lv: number; cls: string; z: number }; give(g: Gift): void; dirty(): void }
export interface View { login(fb: Fb, note: string): Promise<Me>; adopt(nick: string, list: { i: number; lv: number; cls: string; ts: number }[]): Promise<boolean>; pick(slot: number, phone: { lv: number; cls: string; ts: number }, acct: { lv: number; cls: string; ts: number }): Promise<'phone' | 'acct'>; stop(c: Cloud, w: Halt): void; clear(): void; busy(t: string): void }
export type Halt = State['why'] | 'net' | 'other' | 'out';

const ME = 'ac.me', MEM = 'ac.mem', USE = 'ac.use', DEV = 'ac.dev', OFF_MAX = 30 * 60, BEAT = 60, GRACE = 180, KEEP_MAX = 60000;
const ls = localStorage, read = <T>(k: string): T | null => { try { return JSON.parse(ls.getItem(k) || 'null') as T; } catch { return null; } }, write = (k: string, v: unknown) => { try { ls.setItem(k, JSON.stringify(v)); } catch { /* 자리 없음 */ } };
const ms = (v: Val | undefined) => v instanceof Date ? v.getTime() : 0, n = (v: unknown, d = 0) => typeof v === 'number' && Number.isFinite(v) ? v : d, str = (v: unknown, k = 60) => typeof v === 'string' ? v.slice(0, k) : '';
export const cleanName = (s: string) => s.replace(/[<>&"'\\\s]/g, '').slice(0, 8);
export const recOf = (d: Doc): DayRec => ({ d: d.id, sec: n(d.d.sec), up: ms(d.d.up), dev: str(d.d.dev), lv: n(d.d.lv), cls: str(d.d.cls), z: n(d.d.z), runs: Object.values((d.d.r ?? {}) as Record<string, { a: Date; b: Date }>).map(r => ({ a: ms(r?.a), b: ms(r?.b) })).filter(r => r.a && r.b).sort((a, b) => a.a - b.a) });
export const mailFrom = (d: Doc): Mail => ({ id: d.id, msg: str(d.d.msg), got: ms(d.d.got), at: ms(d.d.at), gift: { gold: Math.max(0, Math.floor(n(d.d.gold))), items: Object.entries((d.d.items ?? {}) as Record<string, number>).filter(([, c]) => n(c) > 0).map(([k, c]) => [k, Math.floor(c)]), gear: (Array.isArray(d.d.gear) ? d.d.gear as Record<string, unknown>[] : []).slice(0, 6).map(g => ({ id: str(g?.id), e: Math.max(0, Math.min(15, Math.floor(n(g?.e)))), g: Math.max(0, Math.floor(n(g?.g))) })) } });

export class Cloud {
  fb: Fb; clock: Clock; me: Me; view: View; host!: Host;
  rule: Rule = { lim: null, ex: null, stop: null }; boost: Boost | null = null; mails: Mail[] = []; halted: Halt | null = null; st: State = { ok: true, why: '', left: Infinity, next: -1, day: null };
  /** 오늘 한 초(서버가 아는 것) */ used = 0; private acc = 0; private day = ''; private run = ''; private first = true; private dev: string; private mn = -1; private net: '' | 'off' | 'srv' = ''; private offSec = 0; private grace = 0; private lastT = 0; private lastBeat = 0; private hidAt = 0; private busyBeat: Promise<void> | null = null; private stuck = false; private wasLeft = Infinity; private upT = 0; private live = false;
  constructor(fb: Fb, clock: Clock, me: Me, view: View) { this.fb = fb; this.clock = clock; this.me = me; this.view = view; this.dev = ls.getItem(DEV) || Math.random().toString(36).slice(2, 12); try { ls.setItem(DEV, this.dev); } catch { /* 무시 */ }
    fb.onTime = t => clock.set(t); fb.onSess = s => { if (s.uid === this.me.uid) { this.me.rt = s.rt; write(ME, this.me); } }; const u = read<{ m: string; d: string; acc: number; used: number; off: number }>(USE); if (u && u.m === me.m) { this.day = u.d; this.acc = n(u.acc); this.used = n(u.used); this.offSec = n(u.off); } }
  private p(s: string) { return `members/${this.me.m}${s}`; }
  private keepUse() { write(USE, { m: this.me.m, d: this.day, acc: Math.round(this.acc), used: this.used, off: Math.round(this.offSec) }); }
  get free() { return this.me.op; }
  /** 오늘 한 초(아직 안 보낸 것까지) */ get played() { return this.used + this.acc; }
  private mem(d: Record<string, Val>) { this.rule = this.free ? { lim: null, ex: null, stop: null } : fixRule(d); const b = d.bst as Record<string, Val> | undefined; this.boost = fixBoost(b ? { ...b, from: ms(b.from), to: ms(b.to) } : null); if (typeof d.nick === 'string' && d.nick !== this.me.nick) { this.me.nick = cleanName(d.nick); write(ME, this.me); } write(MEM, { m: this.me.m, rule: this.rule, boost: this.boost }); return n(d.mn); }
  private rec(x: Doc | null) { const s = x ? n(x.d.sec) : 0; this.used = s; }
  private setDay() { const d = dayId(this.clock.now()); if (d !== this.day) { this.day = d; this.used = 0; this.run = ''; this.wasLeft = Infinity; } return d; }

  /** 게임을 열기 전: 계정·제한·저장을 한 번에 받아 맞춤. 'login' 이면 다시 로그인 */
  async open(): Promise<'ok' | string> {
    const D = dayId(this.clock.now()); let r: (Doc | null)[];
    try { r = await this.fb.get([this.p(''), this.p(`/days/${D}`), ...SLOTS.map(i => this.p(`/saves/${i}`))], 7000); if (this.me.op && !r[0]) { await this.fb.commit([{ path: this.p(''), d: { nick: '운영자' }, exists: false }]); } else if (!r[0]) return '운영자가 이 계정을 뺐어요.'; }
    catch (e) { const k = (e as FbErr).kind; if (k === 'auth') return '로그인이 풀렸어요. 다시 로그인해 주세요.'; if (k === 'deny') return '이 계정은 이제 쓸 수 없어요. 운영자에게 물어보세요.'; this.net = k === 'srv' ? 'srv' : 'off'; const c = read<{ m: string; rule: Rule; boost: Boost | null }>(MEM); if (c?.m === this.me.m) { this.rule = fixRule(c.rule); this.boost = fixBoost(c.boost); } this.setDay(); return this.owner(); }
    this.offSec = 0; if (r[0]) this.mem(r[0].d); this.setDay(); if (this.day === D) this.rec(r[1]); else this.used = 0; const w = await this.owner(); if (w !== 'ok') return w; await this.syncAll(r.slice(2)); return 'ok';
  }
  /** 이 폰의 저장이 누구 것인지 맞춤 */
  private async owner(): Promise<'ok'> {
    const M = readMeta(ls); if (M.m === this.me.m) return 'ok'; const o = M.m ? [] : orphan(ls);
    if (o.length && await this.view.adopt(this.me.nick, o.map(x => ({ i: x.i, ...x.info! })))) { writeMeta(ls, { m: this.me.m, s: {} }); return 'ok'; }
    swapTo(ls, M.m, this.me.m); const N = readMeta(ls); writeMeta(ls, { m: this.me.m, s: N.m === this.me.m ? N.s : {} }); return 'ok';
  }
  private sdoc(j: string): Record<string, Val> { const i = saveOk(j)!; return { d: j, lv: i.lv, cls: i.cls, ts: i.ts, dev: this.dev }; }
  private async syncAll(cs: (Doc | null)[], again = true): Promise<void> {
    const M = readMeta(ls), ws: { w: Wr[]; i: number; j: string }[] = [];
    for (const i of SLOTS) { const c = cs[i] ? { d: str(cs[i]!.d.d, 1e6), ut: cs[i]!.ut } : null, l = ls.getItem(slotKey(i)); let a = decide(l, c, M.s[i]);
      if (a === 'none') { delete M.s[i]; continue; } if (a === 'same') { M.s[i] = { ut: c!.ut, h: hash(l!) }; continue; }
      const extra: Wr[] = []; if (a === 'ask') { const L = saveOk(l)!, C = saveOk(c!.d)!, k = await this.view.pick(i, L, C); a = k === 'phone' ? 'up' : 'down'; extra.push({ path: this.p(`/saves/k${i}`), d: this.sdoc(k === 'phone' ? c!.d : l!), now: ['at'] });   // 안 고른 쪽은 계정에 따로 남김. 남기지 못하면 덮지 않음
        if (a === 'down') { try { await this.fb.commit(extra); } catch { continue; } } }
      if (a === 'down') { if (l && l !== c!.d) ls.setItem(slotKey(i) + '-bak', l); ls.setItem(slotKey(i), c!.d); M.s[i] = { ut: c!.ut, h: hash(c!.d) }; writeMeta(ls, M); }
      else ws.push({ i, j: l!, w: [...extra, { path: this.p(`/saves/${i}`), d: this.sdoc(l!), now: ['at'], ...(c ? { ut: c.ut } : { exists: false }) }] });
    }
    writeMeta(ls, M);
    for (const x of ws) try { const u = await this.fb.commit(x.w); M.s[x.i] = { ut: u[u.length - 1], h: hash(x.j) }; writeMeta(ls, M); }
      catch (e) { if ((e as FbErr).kind === 'clash' && again) { return this.syncAll(await this.fb.get(SLOTS.map(i => this.p(`/saves/${i}`))), false); } /* 못 올려도 폰에는 그대로 있음: 하는 동안 다시 올림 */ }
  }
  /** 지금 칸을 계정에 올림 */
  async upload(keep = false): Promise<boolean> {
    if (this.stuck || !this.live) return false; const i = this.host.slot(), j = ls.getItem(slotKey(i)); if (!saveOk(j)) return false; const M = readMeta(ls), b = M.s[i]; if (M.m !== this.me.m) return false; if (b && b.h === hash(j!)) return true; if (keep && j!.length > KEEP_MAX / 2 && new Blob([j!]).size > KEEP_MAX) return false;
    try { const [ut] = await this.fb.commit([{ path: this.p(`/saves/${i}`), d: this.sdoc(j!), now: ['at'], ...(b ? { ut: b.ut } : { exists: false }) }], { keep }); const N = readMeta(ls); N.s[i] = { ut, h: hash(j!) }; writeMeta(ls, N); return true; }
    catch (e) { if ((e as FbErr).kind === 'clash') { const [c] = await this.fb.get([this.p(`/saves/${i}`)]).catch(() => [undefined]); if (c === undefined) return false; const N = readMeta(ls); if (c && c.d.dev === this.dev) { N.s[i] = { ut: c.ut, h: '' }; writeMeta(ls, N); return false; }   // 내가 올렸는데 답을 못 받은 것: 다음 번에 이어서
        if (!c) { delete N.s[i]; writeMeta(ls, N); return false; } this.stuck = true; this.host.msg('계정의 저장이 다른 기기에서 바뀌었다. 다음에 켤 때 고를 수 있다.', '#ffd27a'); } return false; }
  }
  /** 캐릭터를 지움: 계정에서도 지우되 한 벌 남김 */
  async drop(i: number) { const M = readMeta(ls), b = M.s[i]; delete M.s[i]; writeMeta(ls, M); if (!b) return; try { const [c] = await this.fb.get([this.p(`/saves/${i}`)]); if (c) await this.fb.commit([{ path: this.p(`/saves/k${i}`), d: { d: c.d.d, lv: c.d.lv, cls: c.d.cls, ts: c.d.ts, dev: this.dev }, now: ['at'] }, { path: this.p(`/saves/${i}`), del: true, ut: c.ut }]); } catch { /* 다음에 켤 때 계정에서 돌아옴 */ } }
  /** 남겨 둔 저장(고르지 않은 쪽·지운 캐릭터) */
  async spare() { return (await this.fb.get(SLOTS.map(i => this.p(`/saves/k${i}`)))).map((d, i) => ({ i, d: d ? str(d.d.d, 1e6) : '' })).filter(x => saveOk(x.d)); }

  /** 남겨 둔 저장과 지금 저장을 맞바꿈(지금 것이 남겨 둔 자리로 감) */
  async swapSpare(i: number, d: string): Promise<string> {
    if (this.live && !this.halted) this.host.save(); const cur = ls.getItem(slotKey(i)); try { if (saveOk(cur)) await this.fb.commit([{ path: this.p(`/saves/k${i}`), d: this.sdoc(cur!), now: ['at'] }]); else await this.fb.commit([{ path: this.p(`/saves/k${i}`), del: true }]); } catch { return '지금은 바꿀 수 없어요. 잠시 뒤 다시 눌러 주세요.'; }
    this.lock(); if (saveOk(cur)) ls.setItem(slotKey(i) + '-bak', cur!); ls.setItem(slotKey(i), d); location.reload(); return '';
  }
  /** 다시 열기 전까지 게임이 저장하지 못하게(main 이 채움) */ lock: () => void = () => { };
  today() { return dayId(this.clock.now()); }

  /* ---------- 하는 동안 ---------- */
  start(h: Host) {
    this.host = h; this.live = true; this.lastT = performance.now(); this.wasLeft = Infinity; void this.beat(); setInterval(() => this.sec(), 1000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.away(); else { const t = this.clock.now(); if (t - this.hidAt > 180e3) { this.run = ''; } this.lastT = performance.now(); void this.beat(); } }); addEventListener('pagehide', () => this.away()); addEventListener('online', () => { if (!document.hidden) void this.beat(); });
  }
  private away() { if (this.hidAt && this.clock.now() - this.hidAt < 1500) return; this.hidAt = this.clock.now(); this.keepUse(); if (this.halted) return; this.host.save(); void this.beat(true); void this.upload(true); }
  private sec() {
    const t = performance.now(), d = (t - this.lastT) / 1000; this.lastT = t; if (document.hidden) return; this.setDay();
    const b = boostNow(this.boost, this.clock.now()); OPB.x = b?.x ?? 1; OPB.g = b?.g ?? 1;
    if (this.halted) { if (t - this.lastBeat > 30e3) void this.beat(); return; }
    const add = Math.max(0, Math.min(5, d)); this.acc += add; if (this.net === 'off') this.offSec += add; if (Math.floor(this.acc) % 10 === 0) this.keepUse();
    this.st = stateOf(this.rule, this.played, this.clock.now()); const w = this.st.ok ? warnAt(this.wasLeft, this.st.left) : 0; this.wasLeft = this.st.ok ? this.st.left : 0; if (w) this.host.warn(w / 60);
    if (!this.st.ok) { if (this.st.why !== 'stop' && this.host.busy() && this.grace < GRACE) { if (!this.grace) this.host.msg('시간이 다 됐다. 이 싸움만 마치면 멈춘다.', '#ffd27a'); this.grace += add || 1; } else this.halt(this.st.why); return; } this.grace = 0;
    if (this.rule.lim?.on && this.net === 'off' && this.offSec > OFF_MAX) return this.halt('net');
    if (t - this.lastBeat > BEAT * 1000) void this.beat(); if (t - this.upT > 120e3) { this.upT = t; void this.upload(); }
  }
  /** 멈춤: 저장부터 하고 화면을 덮음. 게임은 그 자리에 그대로 있어 다시 열리면 이어짐 */
  halt(w: Halt) { if (this.halted === w) return; const was = this.halted; this.halted = w; if (!was) { this.host.save(); this.keepUse(); if (w !== 'other' && w !== 'out') { void this.beat(true); void this.upload(); } } this.view.stop(this, w); }
  private resume() { if (!this.halted) return; this.halted = null; this.grace = 0; this.run = ''; this.wasLeft = Infinity; this.lastT = performance.now(); this.view.clear(); this.host.msg('다시 이어서 할 수 있다!', '#4fd1a5'); }
  /** 다른 기기에서 하던 것을 이리로 */ takeOver() { this.halted = null; location.reload(); }
  again() { return this.beat(); }
  /** 1분마다: 바뀐 제한·우편을 받고 한 시간을 적음. quick = 화면을 떠날 때(적기만) */
  beat(quick = false): Promise<void> { if (quick) return this.put(true).catch(() => { }); return this.busyBeat ??= this.beat1().finally(() => { this.busyBeat = null; }); }
  private async beat1() {
    this.lastBeat = performance.now();
    try {
      const D = this.setDay(), [m, d] = await this.fb.get([this.p(''), this.p(`/days/${D}`)]); if (!m) { if (!this.me.op) return this.halt('out'); } else { const k = this.mem(m.d); if (k !== this.mn) { this.mn = k; await this.mailbox(); } }
      this.net = ''; this.offSec = 0; if (d && this.run && !this.first && str(d.d.dev) !== this.dev) return this.halt('other'); if (this.halted === 'other' || this.halted === 'out') return; this.rec(d);
      const s = this.st = stateOf(this.rule, this.played, this.clock.now()); if (this.halted) { if (s.ok) this.resume(); else { if (s.why !== this.halted) this.halt(s.why); return; } } if (!document.hidden) await this.put();
    } catch (e) { const k = (e as FbErr).kind; if (k === 'auth' || k === 'deny') return this.halt('out'); this.net = k === 'off' ? 'off' : 'srv'; }
  }
  private async put(keep = false) {
    if (this.halted && !keep) return; const D = this.setDay(), add = Math.floor(this.acc); if (!this.run) { this.run = 'r' + Math.floor(this.clock.now() / 1000).toString(36); this.first = true; } else if (keep && this.first) return;
    const r = this.run, f = this.first, L = this.host.look(); this.acc -= add; this.used += add;
    try { await this.fb.commit([{ path: this.p(`/days/${D}`), d: { cur: r, dev: this.dev, lv: L.lv, cls: L.cls, z: L.z }, mask: ['cur', 'dev', 'lv', 'cls', 'z'], now: ['up', `r.${r}.b`, ...(f ? [`r.${r}.a`] : [])], inc: { sec: add } }], { keep }); if (this.run === r) this.first = false; this.keepUse(); }
    catch (e) { this.acc += add; this.used -= add; this.keepUse(); if ((e as FbErr).kind === 'deny' && f) this.run = ''; throw e; }
  }
  private async mailbox() { const from = 'g' + Math.floor((this.clock.now() - 60 * 864e5) / 1000).toString(36); const was = this.mails.filter(x => !x.got).length; this.mails = (await this.fb.list(this.p('/mail'), { from })).map(mailFrom).reverse(); const k = this.mails.filter(x => !x.got).length; if (k > was) this.host.msg(`우편이 ${k}통 왔다. 「우편」을 눌러 받자.`, '#ffd27a'); this.host.dirty(); }
  get fresh() { return this.mails.filter(x => !x.got).length; }
  /** 우편 받기: 서버에 '받음'을 먼저 남기고(한 번만 됨) 바로 줌. 답을 못 받았으면 정말 남았는지 다시 봄 */
  async claim(id: string): Promise<string> {
    const x = this.mails.find(q => q.id === id); if (!x || x.got) return '이미 받은 우편이다.'; const t0 = this.clock.now(), path = this.p(`/mail/${id}`);
    try { await this.fb.commit([{ path, mask: [], now: ['got'] }]); } catch (e) { const [d] = await this.fb.get([path]).catch(() => [null]); const g = d ? ms(d.d.got) : 0; if (!g) return (e as FbErr).kind === 'off' ? '인터넷이 이어지면 다시 눌러 줘.' : '지금은 받을 수 없다. 잠시 뒤 다시.'; if (g < t0 - 3000) { x.got = g; this.host.dirty(); return '이미 받은 우편이다.'; } }
    x.got = this.clock.now(); this.host.give(x.gift); this.host.save(); this.host.dirty(); void this.upload(); return '';
  }
  async days(m = this.me.m, k = 14): Promise<DayRec[]> { return (await this.fb.list(`members/${m}/days`, { from: dayId(this.clock.now() - (k - 1) * 864e5) })).map(recOf).reverse(); }
  async logout() { if (this.live) { this.host.save(); await this.beat(true); await this.upload(); } this.keepUse(); ls.removeItem(ME); location.reload(); }
}

/** 게임을 열기 전에 부름. 로그인과 저장 맞추기가 끝나야 돌아옴 */
export async function enter(cfg: FbCfg, view: View): Promise<Cloud> {
  const fb = new Fb(cfg), clock = new Clock(ls); fb.onTime = t => clock.set(t); let me = read<Me>(ME), note = '';
  for (; ;) {
    if (!me?.rt) { fb.s = null; fb.onSess = () => { }; me = await view.login(fb, note); write(ME, me); }
    if (!fb.s) fb.adopt(me.uid, me.rt); const c = new Cloud(fb, clock, me, view); view.busy('계정 확인 중'); const r = await c.open(); view.clear();
    if (r !== 'ok') { note = r; me = null; ls.removeItem(ME); continue; }
    c.st = stateOf(c.rule, c.played, clock.now()); if (!c.st.ok && !new URLSearchParams(location.search).has('op')) { c.halted = c.st.why; view.stop(c, c.st.why); await new Promise<void>(ok => { const t = setInterval(() => { void c.peek().then(o => { if (o) { clearInterval(t); view.clear(); ok(); } }); }, 30e3); c.knock = () => void c.peek().then(o => { if (o) { clearInterval(t); view.clear(); ok(); } }); }); c.halted = null; }
    return c;
  }
}
export interface Cloud { knock?: () => void; peek(): Promise<boolean> }
Cloud.prototype.peek = async function (this: Cloud) { try { await this.open(); } catch { return false; } this.st = stateOf(this.rule, this.played, this.clock.now()); return this.st.ok; };
