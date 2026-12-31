// 270 두 폰 사이 우편함. 가입 없는 공개 nostr 중계 몇 곳에 '내 마지막 쪽지' 한 장씩만 올려 둠(NIP-78 앱 자료, 같은 자리에 올리면 앞의 것을 갈음).
// 둘이 동시에 켜 있지 않아도 됨: 상대가 켜면 남아 있는 마지막 쪽지를 받고, 켜 있는 동안은 바로 받음. 한 곳이 멈춰도 나머지로 감. 모두 사라져도 다음에 켤 때 다시 올림.
// 밖으로 나가는 것은 모두 잠김: 짝짓기 번호(16자리)에서 느린 셈으로 뽑은 열쇠로 AES-GCM. 자리 이름·올린이는 번호에서 나온 아무 뜻 없는 값이고, 크기는 2KB 단위로 맞춤.
import { hex, keyOf, pubOf, sha, sign } from './sign.ts';
export const RELAYS = ['wss://nos.lol', 'wss://nostr.mom', 'wss://offchain.pub'], KIND = 30078, LIVE = 60 * 86400, PAD = 2048;
type B = Uint8Array<ArrayBuffer>; const te = new TextEncoder(), td = new TextDecoder(), U = (x: ArrayBuffer | ArrayLike<number> | number) => new Uint8Array(x as ArrayBuffer) as B;
export const b64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); }, unb64 = (s: string) => U(Uint8Array.from(atob(s), c => c.charCodeAt(0)));
/** k 잠그는 열쇠, o 운영자 서명 열쇠, c 아이 서명 열쇠(모두 base64) */
export interface Keys { k: string; o: string; c: string }
export type Side = 'o' | 'c';
export const newCode = () => { let s = ''; while (s.length < 16) for (const x of crypto.getRandomValues(new Uint8Array(32))) if (x < 250 && s.length < 16) s += x % 10; return s; };
export const cleanCode = (s: string) => s.replace(/\D/g, ''), showCode = (s: string) => s.replace(/(\d{4})(?=\d)/g, '$1 ');
export async function keysOf(code: string): Promise<Keys> {
  const k = await crypto.subtle.importKey('raw', te.encode(code), 'PBKDF2', false, ['deriveBits']), b = U(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('ashen-crown-pair-1'), iterations: 600000 }, k, 768)); return { k: b64(b.subarray(0, 32)), o: b64(keyOf(b.subarray(32, 64))), c: b64(keyOf(b.subarray(64, 96))) };
}
const pipe = async (d: B, s: GenericTransformStream) => U(await new Response(new Blob([d]).stream().pipeThrough(s as ReadableWritablePair<B, B>)).arrayBuffer()), aes = (k: string) => crypto.subtle.importKey('raw', unb64(k), 'AES-GCM', false, ['encrypt', 'decrypt']);
/** 잠그기: 줄이고 → 길이를 맞추고 → 잠금. 누가 보낸 것인지(o·c)도 함께 묶어, 내 쪽지를 되돌려 보내 속이지 못하게 */
export async function seal(k: Keys, from: Side, v: unknown): Promise<string> {
  const z = await pipe(te.encode(JSON.stringify(v)), new CompressionStream('deflate-raw')), p = U(Math.ceil((z.length + 4) / PAD) * PAD); new DataView(p.buffer).setUint32(0, z.length); p.set(z, 4); const iv = crypto.getRandomValues(U(12)), c = U(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: te.encode('ac270' + from) }, await aes(k.k), p)), o = U(12 + c.length); o.set(iv); o.set(c, 12); return b64(o);
}
export async function unseal(k: Keys, from: Side, s: string): Promise<unknown> { const d = unb64(s), p = U(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12), additionalData: te.encode('ac270' + from) }, await aes(k.k), d.slice(12))), n = new DataView(p.buffer).getUint32(0); return JSON.parse(td.decode(await pipe(p.slice(4, 4 + n), new DecompressionStream('deflate-raw')))); }

export interface Note { t: number; v: Record<string, unknown> }
/** 한 짝의 우편함. me 쪽에서 올리고 상대 쪽 것을 들음 */
export class Box {
  /** 상대의 쪽지(잠금이 풀린 것만). 같은 것이 여러 곳에서 오므로 때가 앞선 것은 거름 */ on: (n: Note) => void = () => { }; onNet: (n: number) => void = () => { };
  private k: Keys; private me: Side; private now: () => number; private urls: string[]; private ws = new Map<string, WebSocket>(); private ok = new Set<string>(); private wait = new Map<string, number>(); private tm = new Set<ReturnType<typeof setTimeout>>(); private off = false; private last = 0; private seen = 0; private mine: string | null = null; private peer: string; private q: Promise<unknown> = Promise.resolve();
  /** 진짜 시각을 아는지. 모를 때 올리면 틀린 날짜의 쪽지가 우편함에 박혀 뒤의 바른 쪽지가 밀려남 → 알 때까지 들고 있음 */ sure: () => boolean = () => true; private held: { v: unknown } | null = null;
  constructor(k: Keys, me: Side, now: () => number, urls = RELAYS) { this.k = k; this.me = me; this.now = now; this.urls = urls; this.peer = pubOf(unb64(me === 'o' ? k.c : k.o)); this.pk = pubOf(unb64(me === 'o' ? k.o : k.c)); }
  get net() { return this.ok.size; }
  open() { this.off = false; for (const u of this.urls) if (!this.ws.has(u)) this.dial(u); }
  close() { this.off = true; for (const t of this.tm) clearTimeout(t); this.tm.clear(); for (const w of this.ws.values()) { w.onclose = null; try { w.close(); } catch { /* 이미 닫힘 */ } } this.ws.clear(); this.ok.clear(); }
  /** 화면이 다시 켜졌을 때: 죽은 줄을 바로 다시 이음 */
  wake() { if (this.off) return; for (const [u, w] of this.ws) if (w.readyState > 1) this.ws.delete(u); this.wait.clear(); this.open(); }
  private dial(u: string) {
    let w: WebSocket; try { w = new WebSocket(u); } catch { return; } this.ws.set(u, w); let old = true; const late = setTimeout(() => { if (w.readyState === 0) w.close(); }, 10000);
    w.onopen = () => { clearTimeout(late); this.wait.delete(u); this.ok.add(u); this.onNet(this.ok.size); w.send(JSON.stringify(['REQ', 'a', { authors: [this.peer, this.pk], kinds: [KIND], '#d': [this.d(this.me === 'o' ? 'c' : 'o')], limit: 4 }])); if (this.mine) w.send(this.mine); };
    w.onmessage = e => { let j: unknown; try { j = JSON.parse(String(e.data)); } catch { return; } if (!Array.isArray(j)) return; if (j[0] === 'EOSE') old = false; else if (j[0] === 'EVENT') { if (j[2]?.pubkey === this.pk) this.own(j[2], old); else void this.take(j[2]); } };
    w.onclose = () => { clearTimeout(late); if (this.ws.get(u) === w) this.ws.delete(u); if (this.ok.delete(u)) this.onNet(this.ok.size); if (this.off) return; const s = Math.min(120e3, (this.wait.get(u) ?? 2000) * 2); this.wait.set(u, s); const t = setTimeout(() => { this.tm.delete(t); if (!this.off && !this.ws.has(u)) this.dial(u); }, s); this.tm.add(t); }; w.onerror = () => { try { w.close(); } catch { /* 무시 */ } };
  }
  /** 자리 이름: 올린이마다 한 장이라 아무 뜻 없는 한 글자 */ private d(_s: Side) { return 'x'; }
  /** 우편함에 남아 있던 내 앞 쪽지: 켤 때마다 시계가 몇 초씩 달라, 그보다 앞선 때로 올리면 버려짐 → 그 뒤로 이어 셈. 이미 올렸으면 한 번 다시(막 이었을 때만: 두 화면이 서로 갈지 않게) */
  private own(e: { created_at?: number; id?: string }, old: boolean) { const at = e.created_at; if (typeof at !== 'number' || at <= this.last || at > this.now() / 1000 + 7 * 86400) return; const had = this.last; this.last = at; if (old && had && this.v !== undefined) void this.put(this.v); }
  private async take(x: unknown) { const e = x as { pubkey?: string; created_at?: number; content?: string }; if (e?.pubkey !== this.peer || typeof e.content !== 'string' || typeof e.created_at !== 'number' || e.created_at <= this.seen) return; try { const v = await unseal(this.k, this.me === 'o' ? 'c' : 'o', e.content); if (e.created_at <= this.seen || !v || typeof v !== 'object') return; this.seen = e.created_at; this.on({ t: e.created_at * 1000, v: v as Record<string, unknown> }); } catch { /* 남이 끼워 넣은 것 */ } }
  /** 내 마지막 쪽지를 갈음. 끊겨 있으면 이어질 때 올라감 */
  put(v: unknown): Promise<unknown> { if (!this.sure()) { this.held = { v }; return Promise.resolve(); } this.held = null; this.v = v; return this.q = this.q.then(async () => { const at = this.last = Math.max(this.last + 1, Math.floor(this.now() / 1000)), sk = unb64(this.me === 'o' ? this.k.o : this.k.c), pubkey = this.pk, tags = [['d', this.d(this.me)], ['expiration', String(at + LIVE)]], content = await seal(this.k, this.me, v), id = await sha(te.encode(JSON.stringify([0, pubkey, at, KIND, tags, content]))); this.mine = JSON.stringify(['EVENT', { id: hex(id), pubkey, created_at: at, kind: KIND, tags, content, sig: await sign(id, sk) }]); for (const [u, w] of this.ws) if (this.ok.has(u) && w.readyState === 1) w.send(this.mine); }).catch(() => { }); }
  /** 시각을 알게 됨: 들고 있던 것을 올림 */ ready() { if (this.held && this.sure()) void this.put(this.held.v); }
  private pk: string; private v: unknown;
}
/* ---------- 운영자 비밀번호 ---------- */
export interface Pw { s: string; h: string }
const ph = async (p: string, s: string) => b64(U(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(s), iterations: 200000 }, await crypto.subtle.importKey('raw', te.encode(p), 'PBKDF2', false, ['deriveBits']), 256)));
export const pwNew = async (p: string): Promise<Pw> => { const s = b64(crypto.getRandomValues(U(16))); return { s, h: await ph(p, s) }; }, pwOk = async (p: string, w: Pw | null) => !!w && await ph(p, w.s) === w.h;
