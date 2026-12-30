// 가족 방 2단계(217): 교환·선물. 두 사람이 [확인] → [교환] 두 번 눌러야 이루어짐.
// [교환]을 누르는 순간 내 물건을 맡김 기록(pend)으로 옮기고 한 번에 저장 → 중간에 끊겨도 물건이 사라지거나 둘이 되지 않고, 다시 만났을 때 서로 기록을 물어 끝냄.
export type TG = { id: string; e: number; g: number; c?: number; t?: number; s?: string };
export type Offer = { gear: TG[]; items: [string, number][]; gold: number };
export type Pend = { tid: string; peer: string; nick: string; give: Offer; get: Offer; at: number };
/** 저장본에 함께 들어감. log: 끝난 교환(d 이루어짐, v 안 됨) */
export type Rec = { me: string; pend: Pend[]; log: [string, 'd' | 'v'][] };
export const newRec = (): Rec => ({ me: '', pend: [], log: [] });
export const GEAR_MAX = 6, ITEM_MAX = 6, RECLAIM = 24 * 3600e3;
export type Bag = { rec(): Rec; can(): boolean; has(o: Mine): boolean; take(o: Mine): void; /** got: 상대 물건(착용 레벨이 붙음), 아니면 내 것이 돌아옴 */ give(o: Offer, got: boolean): void; save(): void; tradable(id: string, k: 'gear' | 'item'): boolean };
/** 내가 올린 것: 장비는 가방의 그 물건 자체(순서가 바뀌어도 맞게) */
export type Mine = { gear: TG[]; items: Map<string, number>; gold: number };
type Msg = Record<string, unknown> & { k: string };
export type Phase = 'none' | 'asking' | 'asked' | 'open';
const int = (v: unknown, lo: number, hi: number) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.floor(v))) : lo;
export const emptyOffer = (): Offer => ({ gear: [], items: [], gold: 0 });
export const isEmpty = (o: Offer) => !o.gear.length && !o.items.length && !o.gold;
export function cleanOffer(v: unknown, ok: Bag['tradable']): Offer | null {
  if (!v || typeof v !== 'object') return null; const o = v as Record<string, unknown>; if (!Array.isArray(o.gear) || !Array.isArray(o.items) || o.gear.length > GEAR_MAX || o.items.length > ITEM_MAX) return null;
  const r = emptyOffer(); r.gold = int(o.gold, 0, 1e12);
  for (const x of o.gear as TG[]) { if (!x || typeof x.id !== 'string' || !ok(x.id, 'gear')) return null; const g: TG = { id: x.id, e: int(x.e, 0, 15), g: int(x.g, 0, 4) }; if (x.c) g.c = int(x.c, 0, 2); if (x.t) g.t = int(x.t, 0, 999); if (x.s === 'l' || x.s === 'm' || x.s === 'h') g.s = x.s; r.gear.push(g); }
  for (const x of o.items) { if (!Array.isArray(x) || typeof x[0] !== 'string' || !ok(x[0], 'item') || r.items.some(i => i[0] === x[0])) return null; const n = int(x[1], 0, 9999); if (!n) return null; r.items.push([x[0], n]); }
  return r;
}
export class Trade {
  ph: Phase = 'none'; peer = 0; nick = ''; mine: Mine = { gear: [], items: new Map(), gold: 0 }; theirs: Offer = emptyOffer();
  /** 확인을 누름 / 상대가 누름 / 마지막 교환까지 누름 */
  lock = false; pLock = false; held = '';
  onChange: () => void = () => { }; onSay: (k: 'ask' | 'open' | 'no' | 'stop' | 'done' | 'late' | 'back' | 'lost' | 'short', nick: string, get?: Offer) => void = () => { };
  private send: (to: number, m: Msg) => void; private bag: Bag; private now: () => number; private key = ''; private base = ''; private rev = 0; private pRev = 0; private pOk = ''; private qT = 0; private first = false; private askT = 0;
  constructor(send: (to: number, m: Msg) => void, bag: Bag, now: () => number = Date.now) { this.send = send; this.bag = bag; this.now = now; }
  private get me() { const r = this.bag.rec(); if (!r.me) { const a = new Uint32Array(3); globalThis.crypto.getRandomValues(a); r.me = [...a].map(n => n.toString(36)).join(''); this.bag.save(); } return r.me; }
  private reset() { this.ph = 'none'; this.peer = 0; this.mine = { gear: [], items: new Map(), gold: 0 }; this.theirs = emptyOffer(); this.lock = this.pLock = false; this.held = this.pOk = this.key = this.base = ''; this.rev = this.pRev = 0; this.first = false; }
  /** 교환 하나의 이름: 두 사람이 본 물건 판 번호까지 넣어, 물건이 바뀌면 다른 교환이 됨 */
  private tid() { const [a, b] = this.first ? [this.rev, this.pRev] : [this.pRev, this.rev]; return `${this.base}:${a}:${b}`; }

  ask(to: number, nick: string): boolean { if (this.ph !== 'none' || !this.bag.can()) return false; this.reset(); this.ph = 'asking'; this.first = true; this.peer = to; this.nick = nick; this.base = Math.floor(Math.random() * 2 ** 48).toString(36); this.askT = this.now(); this.send(to, { k: 'ask', me: this.me, b: this.base }); this.onChange(); return true; }
  accept() { if (this.ph !== 'asked') return; if (!this.bag.can()) { this.stop(); return; } this.ph = 'open'; this.send(this.peer, { k: 'yes', me: this.me }); this.onChange(); }
  /** 그만두기. 마지막까지 눌렀으면 상대가 아직 안 눌렀을 때만 되돌아옴 */
  stop() { if (this.ph === 'none') return; if (this.held) { this.send(this.peer, { k: 'stop', tid: this.held }); return; } const p = this.peer; this.reset(); this.send(p, { k: 'bye' }); this.onChange(); }
  offer(): Offer { return { gear: this.mine.gear.map(x => ({ ...x })), items: [...this.mine.items], gold: this.mine.gold }; }
  /** 올린 물건을 바꿈 */
  edit(f: (m: Mine) => void) { if (this.ph !== 'open' || this.held) return; f(this.mine); this.rev++; this.lock = this.pLock = false; this.pOk = ''; this.send(this.peer, { k: 'of', r: this.rev, o: this.offer() }); this.onChange(); }
  confirm() { if (this.ph !== 'open' || this.lock || isEmpty(this.offer()) && isEmpty(this.theirs)) return; if (!this.bag.has(this.mine)) { this.gone(); return; } this.lock = true; this.send(this.peer, { k: 'lock', a: this.rev, b: this.pRev }); this.onChange(); }
  private gone() { this.onSay('short', this.nick); this.edit(m => { m.gear = []; m.items.clear(); m.gold = 0; }); }
  /** 마지막 교환 */
  finish() {
    if (this.ph !== 'open' || !this.lock || !this.pLock || this.held) return; if (!this.bag.can() || !this.bag.has(this.mine)) { this.gone(); return; }
    const tid = this.tid(), r = this.bag.rec(), p: Pend = { tid, peer: this.key, nick: this.nick, give: this.offer(), get: this.theirs, at: this.now() };
    this.bag.take(this.mine); r.pend.push(p); this.held = tid; const both = this.pOk === tid, to = this.peer; if (both) this.close(tid, 'd'); else this.bag.save(); this.send(to, { k: 'ok', tid }); this.onChange();
  }
  /** 맡긴 교환을 끝냄: 이루어짐(상대 물건을 받음) / 안 됨(내 물건이 돌아옴). 가방과 기록이 한 번에 저장됨 */
  private close(tid: string, how: 'd' | 'v') {
    const r = this.bag.rec(), i = r.pend.findIndex(p => p.tid === tid); if (i < 0) return; const p = r.pend[i], live = this.held === tid; r.pend.splice(i, 1); this.note(tid, how); this.bag.give(how === 'd' ? p.get : p.give, how === 'd'); this.bag.save();
    if (how === 'd') { this.onSay(live ? 'done' : 'late', p.nick, p.get); if (live) this.reset(); } else { this.onSay('back', p.nick, p.give); if (live) { this.held = ''; this.lock = this.pLock = false; } } this.onChange();
  }
  private note(tid: string, how: 'd' | 'v') { const r = this.bag.rec(); if (!r.log.some(l => l[0] === tid)) r.log.push([tid, how]); if (r.log.length > 200) r.log.splice(0, r.log.length - 200); }
  /** 하루가 지나도 다시 못 만난 교환을 스스로 되돌림 */
  reclaim(tid: string) { const p = this.bag.rec().pend.find(x => x.tid === tid); if (p && this.now() - p.at > RECLAIM && this.held !== tid) this.close(tid, 'v'); }

  on(from: number, v: unknown) {
    if (!v || typeof v !== 'object') return; const m = v as Msg, r = this.bag.rec();
    if (m.k === 'q' || m.k === 'stop') {   // 상대가 교환 하나가 어떻게 됐는지 물음
      const tid = String(m.tid).slice(0, 60); if (m.k === 'q' && m.peer !== this.me) return; if (m.k === 'stop' && from !== this.peer && !r.log.some(l => l[0] === tid)) return;
      const l = r.log.find(x => x[0] === tid), pend = r.pend.some(p => p.tid === tid); let s = l ? l[1] : pend ? 'h' : '';
      if (!s) { if (m.k === 'q' && this.ph === 'open' && from === this.peer && tid.startsWith(this.base + ':') && !this.away) return; s = 'v'; this.note(tid, 'v'); this.bag.save(); if (this.ph === 'open' && from === this.peer && tid.startsWith(this.base + ':')) { this.reset(); this.onSay('stop', this.nick); this.onChange(); } }
      this.send(from, { k: 'a', tid, s, me: this.me }); if (pend && m.k === 'q') this.close(tid, 'd'); return;
    }
    if (m.k === 'a') { const p = r.pend.find(x => x.tid === m.tid); if (!p || m.me !== p.peer) return; const live = this.held === p.tid; if (m.s === 'd' || m.s === 'h') this.close(p.tid, 'd'); else if (m.s === 'v') { this.close(p.tid, 'v'); if (live) { this.reset(); this.onChange(); } } return; }
    if (m.k === 'ask') { if (typeof m.me !== 'string' || typeof m.b !== 'string') return; if (this.ph !== 'none' || !this.bag.can()) { this.send(from, { k: 'busy' }); return; } this.reset(); this.ph = 'asked'; this.peer = from; this.key = m.me.slice(0, 40); this.base = m.b.slice(0, 20); this.askT = this.now(); this.nick = this.nameOf(from); this.onSay('ask', this.nick); this.onChange(); return; }
    if (from !== this.peer || this.ph === 'none') { if (m.k === 'yes' || m.k === 'of' || m.k === 'lock') this.send(from, { k: 'bye' }); return; }   // 이쪽은 이미 닫힘
    if (m.k === 'busy' || m.k === 'bye') { if (this.held) { this.send(from, { k: 'q', tid: this.held, peer: this.key }); return; } const ask = this.ph === 'asking'; this.reset(); this.onSay(ask ? 'no' : 'stop', this.nick); this.onChange(); return; }
    if (m.k === 'yes') { if (this.ph !== 'asking' || typeof m.me !== 'string') return; this.key = m.me.slice(0, 40); this.ph = 'open'; this.onSay('open', this.nick); this.onChange(); return; }
    if (this.ph !== 'open') return;
    if (m.k === 'of') {   // 상대가 물건을 바꿈: 두 사람 확인이 모두 풀림. 내가 마지막까지 눌렀어도 상대는 안 눌렀다는 뜻이라 돌아옴
      const o = cleanOffer(m.o, this.bag.tradable), n = int(m.r, 0, 1e9); if (!o || n <= this.pRev) return; if (this.held) this.close(this.held, 'v'); this.theirs = o; this.pRev = n; this.lock = this.pLock = false; this.pOk = ''; this.onChange();
    } else if (m.k === 'lock') { if (m.a === this.pRev && m.b === this.rev) { this.pLock = true; this.onChange(); } }
    else if (m.k === 'ok') { if (m.tid !== this.tid()) return; this.pLock = true; this.pOk = m.tid as string; if (this.held === m.tid) this.close(this.held, 'd'); else this.onChange(); }
  }
  /** main 이 채움: 방의 번호 → 별명, 지금 이어져 있는 번호들 */
  nameOf: (id: number) => string = () => '가족'; ids: () => number[] = () => []; private away = false;
  tick() {
    const t = this.now(), L = this.ids(); this.away = this.ph !== 'none' && !L.includes(this.peer);
    if ((this.ph === 'asking' || this.ph === 'asked') && t - this.askT > 30000) { const p = this.peer; this.reset(); this.send(p, { k: 'bye' }); this.onSay('no', this.nick); this.onChange(); return; }
    if (this.away) { const h = this.held; if (this.ph === 'open' && !h && this.lock && this.pLock) { this.note(this.tid(), 'v'); this.bag.save(); } this.reset(); this.onSay('lost', this.nick); this.onChange(); }   // 끊김: 안 눌렀으면 안 된 교환, 눌렀으면 기록에 남아 다시 만날 때 끝남
    if (t - this.qT > 4000) { this.qT = t; for (const p of this.bag.rec().pend) for (const i of L) this.send(i, { k: 'q', tid: p.tid, peer: p.peer }); }
  }
}
