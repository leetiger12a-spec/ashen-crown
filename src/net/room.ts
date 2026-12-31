// 가족 방 1단계(216): 만나기·서로 보기·인사. 방장에게 모두 이어지는 별 모양. 게임 저장은 각자 폰에 그대로이고, 여기로는 겉모습·자리·인사만 오감.
// 받은 것은 모두 남의 기기에서 온 값이라 clean* 으로 모양·범위를 고친 뒤에만 씀. 화면에는 글자로만 넣음(HTML 아님).
import { titleAt } from '../data/titles.ts';
import { isSex, type Sex } from '../data/looks.ts';
export type Gear = { id: string; e: number; g: number; s?: string };
export type Who = { nick: string; cls: string; lv: number; pow: number; wep: Gear | null; arm: Gear | null; /** 투구를 벗은 모습 */ bare?: boolean; /** 231 남녀 모습(예전 판은 안 보냄 → 처음 모습) */ sex?: Sex; /** 261 게임 판 번호, 몬스터 표의 표시(다르면 함께 사냥만 쉼) */ b?: number; ms?: string; /** 294 머리 위 칭호(없으면 안 보냄) */ ttl?: number };
/** 자리: 게임 칸 좌표, 걷는 중, 쓰러짐, 휘두른 횟수(0~255), 바라보는 각(라디안), 혼자 하는 도전 중 */
export type Pos = { x: number; y: number; mv: boolean; dead: boolean; sw: number; a: number; solo: boolean; /** 248 탄 스티드: 0 없음, 1~ 순서 */ rd?: number };
export type Mate = { id: number; who: Who; pos: Pos | null; seen: number; em: string; emT: number };
/** 어디까지 됐나: go 하는 중, ok 됨, no 안 됨 */
export type Go = '' | 'go' | 'ok' | 'no';
/** 261 이음 단계(화면 사진만으로 막힌 곳을 알 수 있게): 안내 서버, 방 찾기, 직접, 중계, 수락, 판. ice: 나/상대가 알려 준 주소 수 */
export type Diag = { srv: Go; room: Go; dir: Go; rel: Go; ok: Go; ver: Go; ice: string };
export type Step = (d: Partial<Diag>) => void;
export const noDiag = (): Diag => ({ srv: '', room: '', dir: '', rel: '', ok: '', ver: '', ice: '' });
export interface Link { /** d 직접, r 중계 */ via?: 'd' | 'r'; send(o: unknown): void; close(): void; onMsg: (o: unknown) => void; onClose: () => void }
/** 이어 주는 길(peer.ts). 시험에서는 가짜 */
export interface Net { host(code: string, onLink: (l: Link) => void, step: Step): Promise<() => void>; join(code: string, step: Step): Promise<{ link: Link; stop: () => void }> }
export type NetErr = 'taken' | 'none' | 'far' | 'server' | 'old' | /** 새 판이 올라와 길 파일을 못 받음 */ 'stale';
export type St = 'off' | 'opening' | 'host' | 'joining' | 'wait' | 'in' | 'lost';
export const MAX = 4, VER = 1, EMOTES = ['안녕!', '고마워!', '도와줘!', '따라와!', '잠깐만!', '최고!', '미안해!', '밥 먹자!'];
const HZ = 125, AWAY = 6000, DROP = 180e3, RETRY = 5000, GIVEUP = 120e3;

const num = (v: unknown, lo: number, hi: number, d = lo) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
/** 별명: 보이지 않는 글자·줄바꿈을 빼고 8자 */
export const cleanNick = (v: unknown) => (typeof v === 'string' ? [...v.replace(/[\p{C}\p{Zl}\p{Zp}<>&"'`]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 8).join('') : '') || '가족';
export type Known = { cls: (c: string) => boolean; item: (id: string) => boolean };
export function cleanWho(o: unknown, k: Known): Who | null {
  if (!o || typeof o !== 'object') return null; const w = o as Record<string, unknown>; if (typeof w.cls !== 'string' || !k.cls(w.cls)) return null;
  const g = (v: unknown): Gear | null => { const x = v as Gear | null; return x && typeof x === 'object' && typeof x.id === 'string' && k.item(x.id) ? { id: x.id, e: Math.round(num(x.e, 0, 99)), g: Math.round(num(x.g, 0, 9)), ...(x.s === 'l' || x.s === 'm' || x.s === 'h' ? { s: x.s } : {}) } : null; };
  return { nick: cleanNick(w.nick), cls: w.cls, lv: Math.round(num(w.lv, 1, 999)), pow: Math.round(num(w.pow, 0, 1e12)), wep: g(w.wep), arm: g(w.arm), ...(w.bare === true ? { bare: true } : {}), ...(isSex(w.sex) ? { sex: w.sex } : {}), ...(typeof w.b === 'number' ? { b: Math.round(num(w.b, 0, 1e6)) } : {}), ...(typeof w.ms === 'string' && /^[a-z0-9]{1,12}$/.test(w.ms) ? { ms: w.ms } : {}), ...(titleAt(w.ttl) >= 0 ? { ttl: w.ttl as number } : {}) };
}
export const packPos = (p: Pos) => [Math.round(p.x * 100) / 100, Math.round(p.y * 100) / 100, (p.mv ? 1 : 0) | (p.dead ? 2 : 0) | (p.solo ? 4 : 0) | ((p.rd ?? 0) & 7) << 3, p.sw & 255, Math.round(p.a * 100) / 100];
export function cleanPos(v: unknown): Pos | null {
  if (!Array.isArray(v) || v.length !== 5 || !v.every(n => typeof n === 'number' && Number.isFinite(n))) return null; const [x, y, f, sw, a] = v as number[];
  return { x: num(x, 0, 4000), y: num(y, 0, 4000), mv: !!(f & 1), dead: !!(f & 2), solo: !!(f & 4), sw: sw & 255, a: num(a, -7, 7, 0), ...(f >> 3 & 7 ? { rd: f >> 3 & 7 } : {}) };
}
export const newCode = (r: () => number = Math.random) => String(1e7 + Math.floor(r() * 9e7));
export const showCode = (c: string) => c.slice(0, 4) + ' ' + c.slice(4);
const newKey = () => { const a = new Uint32Array(4); globalThis.crypto.getRandomValues(a); return [...a].map(n => n.toString(36)).join(''); };

type In = { l: Link; id: number; key: string; who: Who; ok: boolean; t: number };
export type Ask = { id: number; who: Who };
export type Me = { who(): Who; pos(): Pos };
export class Room {
  /** 예전 방식의 버전 표시와 방 안의 내 번호 */ ver: string | number = VER; id = 1; /** 261 주고받는 규칙의 판. 이것만 같으면 게임 판이 달라도 들어옴 */ proto = 0; /** 화면에 보이는 게임 판(v…) */ build: () => number = () => 0; diag = noDiag();
  st: St = 'off'; code = ''; why = ''; mates: Mate[] = []; asks: Ask[] = [];
  onChange: () => void = () => { }; onSay: (kind: 'in' | 'out' | 'ask' | 'em' | 'lost' | 'back' | 'end' | 'no' | 'ver', nick: string, text?: string) => void = () => { };
  /** 217 한 사람에게만 가는 말(교환) */ onTo: (from: number, m: unknown) => void = () => { };
  private net: Net; private me: Me; private k: Known; private now: () => number;
  private stop: (() => void) | null = null; private ins: In[] = []; /** 받아 준 기기 → 번호(끊겼다 와도 같은 사람) */ private okKeys = new Map<string, number>(); private noKeys = new Set<string>(); private link: Link | null = null; private key = newKey(); private nid = 1;
  private sentT = 0; private whoS = ''; private whoT = 0; private lostT = 0; private tryT = 0; private gen = 0; private emAt = 0;
  constructor(net: Net, me: Me, k: Known, now: () => number = Date.now) { this.net = net; this.me = me; this.k = k; this.now = now; }
  get on() { return this.st === 'host' || this.st === 'in' || this.st === 'lost'; }
  get host() { return this.st === 'host'; }

  private step(g: number): Step { return d => { if (g === this.gen) { Object.assign(this.diag, d); this.onChange(); } }; }
  /** 이 가족과 이어진 길 */
  via(id: number) { return (this.host ? this.ins.find(i => i.id === id)?.l : this.link)?.via; }
  private oldMsg(b: unknown, who: string) { const me = this.build(), v = typeof b === 'number' ? b : 0; return v < me ? `${who}의 게임이 예전 판${v ? `(v${v})` : ''}. ${who}에서 새로고침` : v > me ? `이 폰의 게임이 예전 판(v${me}). 이 폰에서 새로고침` : '게임 판이 다름. 두 폰 모두 새로고침'; }

  async open() {
    this.leave(); const g = this.gen; this.st = 'opening'; this.id = 1; this.why = ''; this.diag = noDiag(); this.onChange();
    for (let i = 0; i < 4; i++) {
      const c = newCode();
      try {
        const stop = await this.net.host(c, l => { if (g === this.gen) this.accept(l); else l.close(); }, this.step(g)); if (g !== this.gen) { stop(); return; }
        this.stop = stop; this.code = c; this.st = 'host'; this.onChange(); return;
      } catch (e) { if (g !== this.gen) return; if (e !== 'taken' || i === 3) { this.fail(e as NetErr); return; } }
    }
  }
  async join(code: string) { this.leave(); this.code = code; this.st = 'joining'; this.why = ''; this.diag = noDiag(); this.onChange(); await this.dial(); }
  private async dial() {
    const g = this.gen, back = this.st === 'lost';
    try {
      const { link, stop } = await this.net.join(this.code, this.step(g)); if (g !== this.gen) { stop(); return; }
      this.link = link; this.stop = stop; link.onMsg = o => { if (this.link === link) this.fromHost(o); }; link.onClose = () => { if (this.link === link) this.cut(); };
      if (!back) { this.st = 'wait'; this.diag.ok = 'go'; this.onChange(); } link.send({ t: 'hi', v: this.ver, pv: this.proto, b: this.build(), key: this.key, who: this.me.who() });
    } catch (e) { if (g !== this.gen) return; if (back) { this.tryT = this.now(); return; } this.fail(e as NetErr); }
  }
  private fail(k: NetErr) { this.leave(); this.why = k === 'none' ? '그 번호의 방이 없음' : k === 'far' ? '방은 찾았지만 두 폰이 이어지지 않음' : k === 'old' ? '이 브라우저는 안 됨. 크롬으로 열기' : k === 'stale' ? '새 판이 올라와 있음. 이 폰에서 새로고침' : '가족 방 서버에 닿지 않음. 인터넷을 확인'; this.onChange(); }
  leave() {
    this.gen++; const l = this.link, ins = this.ins; this.link = null; this.ins = [];
    if (l) { try { l.send({ t: 'bye' }); } catch { /* 이미 끊김 */ } } for (const i of ins) try { i.l.send({ t: 'end' }); } catch { /* 이미 끊김 */ }
    const stop = this.stop; this.stop = null; if (l || ins.length) setTimeout(() => { l?.close(); for (const i of ins) i.l.close(); stop?.(); }, 200); else stop?.();   // 마지막 말이 나갈 틈
    this.mates = []; this.asks = []; this.okKeys.clear(); this.noKeys.clear(); this.st = 'off'; this.code = ''; this.why = ''; this.nid = 1; this.whoS = ''; this.onChange();
  }

  /* 방장 */
  private accept(l: Link) {
    const it: In = { l, id: 0, key: '', who: null as never, ok: false, t: this.now() }; let n = 0;
    l.onClose = () => { this.drop(it, false); };
    l.onMsg = o => {
      it.t = this.now(); if (!o || typeof o !== 'object') return; const m = o as Record<string, unknown>;
      if (!it.id) {
        if (m.t !== 'hi' || ++n > 1) { l.close(); return; } if (m.v !== this.ver && !(this.proto && m.pv === this.proto)) { l.send({ t: 'no', why: 'ver', b: this.build() }); const nick = cleanNick((m.who as Record<string, unknown> | null)?.nick); this.why = this.oldMsg(m.b, `${nick} 폰`); this.onSay('ver', nick, this.why); this.onChange(); return; }
        const who = cleanWho(m.who, this.k), key = typeof m.key === 'string' ? m.key.slice(0, 40) : ''; if (!who || !key || this.noKeys.has(key)) { l.send({ t: 'no', why: 'no' }); return; }
        const was = this.ins.find(i => i.key === key); if (was) { this.ins = this.ins.filter(i => i !== was); was.l.onClose = () => { }; was.l.close(); this.asks = this.asks.filter(a => a.id !== was.id); }
        const id = this.okKeys.get(key) ?? was?.id ?? ++this.nid; if (new Set([...this.mates.map(m => m.id), ...this.ins.map(i => i.id)].filter(i => i !== id)).size >= MAX - 1) { l.send({ t: 'no', why: 'full' }); return; }
        it.id = id; it.key = key; it.who = who; this.ins.push(it);
        if (this.okKeys.has(key)) this.enter(it, true); else { this.asks.push({ id: it.id, who }); this.onSay('ask', who.nick); this.onChange(); } return;
      }
      if (!it.ok) { if (m.t === 'bye') this.drop(it, true); return; }
      if (m.t === 'st') { const p = cleanPos(m.s); if (p) { this.move(it.id, p); this.tell({ t: 'st', id: it.id, s: packPos(p) }, it); } }
      else if (m.t === 'who') { const w = cleanWho(m.who, this.k); if (w) { it.who = w; this.look(it.id, w); this.tell({ t: 'who', id: it.id, who: w }, it); } }
      else if (m.t === 'em') { const e = EMOTES[m.n as number]; if (e) { this.said(it.id, e); this.tell({ t: 'em', id: it.id, n: m.n }, it); } }
      else if (m.t === 'to') { if (m.to === 1) this.onTo(it.id, m.m); else this.ins.find(i => i.ok && i.id === m.to && i !== it)?.l.send({ t: 'to', from: it.id, m: m.m }); }
      else if (m.t === 'bye') this.drop(it, true);
    };
  }
  /** 들어오려는 가족에게 답하기 */
  answer(id: number, yes: boolean) {
    const it = this.ins.find(i => i.id === id && !i.ok); this.asks = this.asks.filter(a => a.id !== id); if (!it) { this.onChange(); return; }
    if (yes) { this.okKeys.set(it.key, it.id); this.enter(it, false); } else { this.noKeys.add(it.key); this.ins = this.ins.filter(i => i !== it); it.l.onClose = () => { }; it.l.send({ t: 'no', why: 'no' }); setTimeout(() => it.l.close(), 300); this.onChange(); }
  }
  /** 방장이 내보내기 */
  kick(id: number) { const it = this.ins.find(i => i.id === id && i.ok); if (!it) return; this.okKeys.delete(it.key); this.noKeys.add(it.key); it.l.send({ t: 'no', why: 'out' }); this.drop(it, true); }
  private enter(it: In, back: boolean) {
    it.ok = true; this.why = ''; it.l.send({ t: 'ok', id: it.id, all: [{ id: 1, who: this.me.who() }, ...this.mates.filter(m => m.id !== it.id).map(m => ({ id: m.id, who: m.who }))] });
    if (this.mates.some(m => m.id === it.id)) this.look(it.id, it.who); else { this.mates.push(this.mate(it.id, it.who)); this.onSay('in', it.who.nick); } if (!back) this.sentT = 0; this.tell({ t: 'in', id: it.id, who: it.who }, it); this.onChange();
  }
  /** bye: 스스로 나갔거나 내보냄. 그냥 끊기면 다시 올 수 있게 DROP 까지 남겨 둠 */
  private drop(it: In, bye: boolean) {
    if (!this.ins.includes(it)) return; this.ins = this.ins.filter(i => i !== it); this.asks = this.asks.filter(a => a.id !== it.id); it.l.onClose = () => { }; setTimeout(() => it.l.close(), 300);
    if (it.ok && bye) this.gone(it.id, true); this.onChange();
  }
  private gone(id: number, tell: boolean) { const m = this.mates.find(x => x.id === id); if (!m) return; this.mates = this.mates.filter(x => x !== m); this.onSay('out', m.who.nick); if (tell) this.tell({ t: 'out', id }); this.onChange(); }
  private tell(o: unknown, but?: In) { for (const i of this.ins) if (i.ok && i !== but) i.l.send(o); }

  /* 손님 */
  private fromHost(o: unknown) {
    if (!o || typeof o !== 'object') return; const m = o as Record<string, unknown>, id = num(m.id, 0, 1e6, 0); this.lostT = this.now();
    if (m.t === 'no') { const w = m.why, was = this.on; this.leave(); this.diag.ok = w === 'ver' ? '' : 'no'; this.diag.ver = w === 'ver' ? 'no' : ''; this.why = w === 'full' ? `방이 가득 참(${MAX}명)` : w === 'ver' ? this.oldMsg(m.b, '방장 폰') : w === 'out' ? '방장이 내보냄' : '방장이 받지 않음'; if (was) this.onSay('end', ''); else this.onSay('no', ''); this.onChange(); return; }
    if (m.t === 'end') { this.leave(); this.why = '방장이 방을 닫음'; this.onSay('end', ''); this.onChange(); return; }
    if (m.t === 'ok' && Array.isArray(m.all)) {
      const back = this.st === 'lost', L: Mate[] = []; for (const a of m.all.slice(0, MAX - 1) as { id?: unknown; who?: unknown }[]) { const w = cleanWho(a?.who, this.k), i = num(a?.id, 1, 1e6, 0); if (w && i && !L.some(x => x.id === i)) { const old = this.mates.find(x => x.id === i); L.push(old ? Object.assign(old, { who: w }) : this.mate(i, w)); } }
      this.mates = L; this.id = num(m.id, 2, 1e6, 2); this.st = 'in'; this.diag.ok = 'ok'; this.whoS = ''; this.onSay(back ? 'back' : 'in', L[0]?.who.nick ?? ''); this.onChange(); return;
    }
    if (this.st !== 'in') return;
    if (m.t === 'st') { const p = cleanPos(m.s); if (p) this.move(id, p); }
    else if (m.t === 'who') { const w = cleanWho(m.who, this.k); if (w) this.look(id, w); }
    else if (m.t === 'in') { const w = cleanWho(m.who, this.k); if (w && !this.mates.some(x => x.id === id) && this.mates.length < MAX - 1) { this.mates.push(this.mate(id, w)); this.onSay('in', w.nick); this.onChange(); } else if (w) this.look(id, w); }
    else if (m.t === 'to') { const f = num(m.from, 1, 1e6, 0); if (this.mates.some(x => x.id === f)) this.onTo(f, m.m); }
    else if (m.t === 'out') this.gone(id, false);
    else if (m.t === 'em') { const e = EMOTES[m.n as number]; if (e) this.said(id, e); }
  }
  private cut() {
    if (this.st === 'joining' || this.st === 'wait') { this.fail('far'); return; } const stop = this.stop; this.stop = null; this.link = null; stop?.();
    if (this.st !== 'lost') { this.st = 'lost'; this.lostT = this.now(); this.onSay('lost', ''); } this.tryT = this.now(); this.onChange();
  }

  /* 함께 */
  private mate(id: number, who: Who): Mate { return { id, who, pos: null, seen: this.now(), em: '', emT: 0 }; }
  private move(id: number, p: Pos) { const m = this.mates.find(x => x.id === id); if (m) { m.pos = p; m.seen = this.now(); } }
  private look(id: number, w: Who) { const m = this.mates.find(x => x.id === id); if (m) { m.who = w; this.onChange(); } }
  private said(id: number, e: string) { const m = this.mates.find(x => x.id === id), t = this.now(); if (!m || t - m.emT < 500) return; m.em = e; m.emT = t; this.onSay('em', m.who.nick, e); }
  /** 화면을 벗어났는지(신호가 잠시 끊김) */
  away(m: Mate) { return this.now() - m.seen > AWAY; }
  sendTo(id: number, m: unknown) { if (this.host) this.ins.find(i => i.ok && i.id === id)?.l.send({ t: 'to', from: 1, m }); else if (this.st === 'in') this.link?.send({ t: 'to', to: id, m }); }
  /** 지금 말이 닿는 가족 번호 */
  linked(): number[] { return this.host ? this.ins.filter(i => i.ok).map(i => i.id) : this.st === 'in' ? this.mates.map(m => m.id) : []; }
  emote(n: number): boolean { const t = this.now(); if (!this.on || !EMOTES[n] || t - this.emAt < 900) return false; this.emAt = t; if (this.host) this.tell({ t: 'em', id: 1, n }); else this.link?.send({ t: 'em', n }); return true; }
  /** 자주 부름 */
  tick() {
    const t = this.now(); if (!this.on) return;
    if (this.st === 'lost') { if (t - this.lostT > GIVEUP) { this.leave(); this.why = '연결이 끊김'; this.onSay('end', ''); this.onChange(); } else if (!this.link && t - this.tryT > RETRY) { this.tryT = Infinity; void this.dial(); } return; }
    if (this.host) for (const m of [...this.mates]) if (t - m.seen > DROP) { const it = this.ins.find(i => i.id === m.id); if (it) this.drop(it, true); else this.gone(m.id, true); }
    if (t - this.sentT >= HZ) { this.sentT = t; const s = packPos(this.me.pos()); if (this.host) this.tell({ t: 'st', id: 1, s }); else this.link?.send({ t: 'st', s }); }
    if (t - this.whoT > 1000) { this.whoT = t; const w = this.me.who(), k = JSON.stringify(w); if (k !== this.whoS) { const first = !this.whoS; this.whoS = k; if (!first || !this.host) { if (this.host) this.tell({ t: 'who', id: 1, who: w }); else this.link?.send({ t: 'who', who: w }); } } }
  }
}
