// 261 중계 길: 폰끼리 직접 못 이을 때 가입 없는 공개 MQTT 서버를 거쳐 주고받음. 서버와 남은 알아볼 수 없게 폰에서 폰까지 잠금.
// 잠그는 법: 방 번호로 만든 열쇠(PBKDF2)로 인사를 감싸 서로의 일회용 공개 열쇠(ECDH P-256)를 주고받고, 거기서 나온 열쇠(HKDF → AES-GCM)로 모든 말을 잠금.
// 순서: 말마다 번호가 하나씩 오름. 빠지거나 뒤바뀌면 뒤의 말을 잠시 두고 빠진 번호를 다시 달라고 함. 10초 안에 못 채우면 길을 닫고 다시 이음(교환이 어긋나지 않게).
import type { Link, NetErr } from './room.ts';
import { mqtt, type Mqtt } from './mqtt.ts';
export const RELAYS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
type B = Uint8Array<ArrayBuffer>;
const U = (n: number | ArrayBuffer | ArrayLike<number>) => new Uint8Array(n as ArrayBuffer) as B, te = new TextEncoder(), td = new TextDecoder(), sub = () => globalThis.crypto.subtle, rnd = (n: number) => { const a = U(n); globalThis.crypto.getRandomValues(a); return a; };
const cat = (...a: Uint8Array[]) => { const o = U(a.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; }, hex = (b: Uint8Array) => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
const aes = (raw: B) => sub().importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
type Room0 = { topic: string; key: CryptoKey; salt: B };
/** 방 번호 → 만날 자리 이름과 인사 열쇠. 일부러 느린 셈이라 자리 이름에서 번호를 거꾸로 찾기 어려움 */
export async function roomOf(code: string): Promise<Room0> { const k = await sub().importKey('raw', te.encode(code), 'PBKDF2', false, ['deriveBits']), b = U(await sub().deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('ashen-crown-room-1'), iterations: 150000 }, k, 640)); return { topic: 'ac1/' + hex(b.subarray(0, 16)), key: await aes(b.slice(16, 48)), salt: b.slice(48) }; }
const seal = async (k: CryptoKey, d: B, aad: B) => { const iv = rnd(12); return cat(iv, U(await sub().encrypt({ name: 'AES-GCM', iv, additionalData: aad }, k, d))); };
const unseal = async (k: CryptoKey, d: B, aad: B) => U(await sub().decrypt({ name: 'AES-GCM', iv: d.slice(0, 12), additionalData: aad }, k, d.slice(12)));
const pair = () => sub().generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']) as Promise<CryptoKeyPair>, rawPub = async (k: CryptoKeyPair) => U(await sub().exportKey('raw', k.publicKey));
/** 두 방향의 열쇠: [손님→방장, 방장→손님] */
async function keys(mine: CryptoKeyPair, theirs: B, g: B, h: B, salt: B) { const pk = await sub().importKey('raw', theirs, { name: 'ECDH', namedCurve: 'P-256' }, false, []), z = await sub().importKey('raw', await sub().deriveBits({ name: 'ECDH', public: pk }, mine.privateKey, 256), 'HKDF', false, ['deriveBits']), b = U(await sub().deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info: cat(g, h) }, z, 512)); return [await aes(b.slice(0, 32)), await aes(b.slice(32))] as const; }
const ivOf = (n: number) => { const v = U(12); new DataView(v.buffer).setUint32(8, n); return v; };
const FLUSH = 60, BEAT = 2000, MISS = 10, SID = 6, KEEP = 400, GAP = 10000;
export type Lane = Link & { take(d: B): void; dead(): void; over(): boolean };
/** 잠근 길 하나. out: 잠근 조각을 내보냄. 받은 조각은 take 로 */
export function lane(tx: CryptoKey, rx: CryptoKey, out: (d: B) => void): Lane {
  let q: unknown[] = [], t: ReturnType<typeof setTimeout> | undefined, at = 0, n = 0, got = 0, shut = false, miss = 0, gapAt = 0, askAt = 0, wr: Promise<unknown> = Promise.resolve(), rd: Promise<unknown> = Promise.resolve();
  /** 보낸 조각(다시 보낼 것), 먼저 온 뒷 조각 */
  const sent = new Map<number, B>(), early = new Map<number, unknown[]>();
  const flush = () => { clearTimeout(t); t = undefined; if (!q.length) return; const o = te.encode(JSON.stringify(q)), i = ++n; q = []; at = Date.now(); wr = wr.then(async () => { const c = U(await sub().encrypt({ name: 'AES-GCM', iv: ivOf(i) }, tx, o)), h = U(4); new DataView(h.buffer).setUint32(0, i); const f = cat(h, c); sent.set(i, f); sent.delete(i - KEEP); out(f); }).catch(() => { }); };
  const push = (o: unknown) => { if (shut) return; q.push(o); if (Date.now() - at >= FLUSH) flush(); else t ??= setTimeout(flush, FLUSH); };
  const end = () => { if (shut) return; shut = true; clearInterval(beat); clearTimeout(t); l.onClose(); };
  /** 살아 있는지: 화면이 꺼져 셈이 느려진 폰을 끊지 않게, 시간이 아니라 내가 물은 횟수로 셈. 대답은 받는 즉시 */
  const beat = setInterval(() => { if (++miss > MISS || gapAt && Date.now() - gapAt > GAP) end(); else push('p'); }, BEAT);
  const l: Lane = {
    via: 'r', onMsg: () => { }, onClose: () => { }, send: push, dead: end, over: () => shut,
    close: () => { if (shut) return; push('x'); flush(); shut = true; clearInterval(beat); },
    take: d => { rd = rd.then(async () => {
      if (shut || d.length < 20) return; const i = new DataView(d.buffer, d.byteOffset).getUint32(0); if (i <= got || i > got + KEEP || early.has(i)) return;
      let a: unknown; try { a = JSON.parse(td.decode(await sub().decrypt({ name: 'AES-GCM', iv: ivOf(i) }, rx, d.slice(4)))); } catch { return; /* 남이 끼워 넣은 것 */ } if (!Array.isArray(a)) return; miss = 0; early.set(i, a);
      for (let m: unknown[] | undefined; (m = early.get(got + 1));) { early.delete(++got); for (const o of m) { if (shut) return; if (typeof o !== 'string') l.onMsg(o); else if (o === 'p') push('q'); else if (o === 'x') end(); } }
      // 다시 보내 달라는 말은 순서를 기다리지 않고 바로 들음(양쪽이 서로 기다리지 않게)
      for (const o of a) if (typeof o === 'string' && o[0] === 'n') for (let k = +o.slice(1), e = k + 20; k < e; k++) { const f = sent.get(k); if (f) out(f); }
      if (!early.size) gapAt = 0; else { const t = Date.now(); gapAt ||= t; if (t - askAt > 400) { askAt = t; push('n' + (got + 1)); } }
    }); },
  };
  return l;
}
/** 서버 여럿을 한 길처럼: 모두에 같은 조각을 보내고 먼저 온 것을 씀(번호로 겹침을 거름). 하나가 느리거나 끊겨도 티가 안 남. 끊긴 서버는 저절로 다시 이음 */
function hub(urls: string[], topic: string, on: { up(n: number): void; /** 처음 한 바퀴에 아무 데도 못 닿음 */ none(): void; msg(d: Uint8Array): void }) {
  const live = new Set<Mqtt>(), all = new Set<Mqtt>(), tms = new Set<ReturnType<typeof setTimeout>>(); let off = false, bad = 0, any = false;
  for (const url of urls) { let wait = 2000, first = true; const go = () => { const m = mqtt(url, topic, { up: () => { any = true; first = false; wait = 2000; live.add(m); on.up(live.size); }, msg: (_t, d) => on.msg(d), down: () => { all.delete(m); if (live.delete(m)) on.up(live.size); if (off) return; if (first) { first = false; if (++bad === urls.length && !any) on.none(); } const t = setTimeout(() => { tms.delete(t); go(); }, wait); tms.add(t); wait = Math.min(30000, wait * 2); } }); all.add(m); }; go(); }
  return { pub: (t: string, d: Uint8Array) => { for (const m of live) m.pub(t, d); }, close: () => { off = true; for (const t of tms) clearTimeout(t); for (const m of [...all]) m.close(); } };
}
/** 방장: 자리를 지키고 손님의 인사를 기다림. up: 이어진 서버 수가 바뀔 때 */
export async function hostRelay(code: string, urls: string[], onLink: (l: Link) => void, up: (n: number) => void): Promise<() => void> {
  /** 손님의 인사 하나. told: 첫 말이 와서 방에 알림(직접 길로 간 손님은 끝내 말이 없음) */
  type Ses = { ans: B | null; l: Lane | null; told: boolean; at: number };
  const R = await roomOf(code), S = new Map<string, Ses>(), prune = () => { for (const [i, x] of S) if (x.l?.over() || !x.told && Date.now() - x.at > 60000) { x.l?.dead(); S.delete(i); } };
  const greet = async (sid: string, body: B) => {
    prune(); if (S.size >= 24) return; const n: Ses = { ans: null, l: null, told: false, at: Date.now() }, to = `${R.topic}/${sid}`; S.set(sid, n);
    try { const g = await unseal(R.key, body, te.encode(sid)), me = await pair(), h = await rawPub(me), [rk, tk] = await keys(me, g, g, h, R.salt); n.l = lane(tk, rk, c => H.pub(to, cat(U([3]), c))); n.ans = await seal(R.key, h, cat(te.encode(sid), g)); H.pub(to, cat(U([2]), n.ans)); } catch { S.delete(sid); }
  };
  const H = hub(urls, R.topic + '/h', { up, none: () => up(0), msg: d => { const sid = hex(d.subarray(1, 1 + SID)), s = S.get(sid), body = U(d.slice(1 + SID)); if (d[0] === 1) { if (!s) void greet(sid, body); else if (s.ans) H.pub(`${R.topic}/${sid}`, cat(U([2]), s.ans)); } else if (d[0] === 3 && s?.l) { if (!s.told) { s.told = true; onLink(s.l); } s.l.take(body); } } });
  return () => { for (const s of S.values()) s.l?.close(); setTimeout(() => H.close(), 300); };
}
/** 손님: 2초마다 인사를 보내고 대답을 기다림. 'server' 서버에 못 닿음, 'none' 닿았는데 방장이 없음 */
export function joinRelay(code: string, urls: string[], wait = 9000): { done: Promise<{ link: Link; stop: () => void }>; stop: () => void } {
  let off = false, stop = () => { off = true; };
  const done = (async () => {
    const R = await roomOf(code), me = await pair(), g = await rawPub(me), id = rnd(SID), sid = hex(id), hi = cat(U([1]), id, await seal(R.key, g, te.encode(sid))); if (off || !urls.length) throw 'server' satisfies NetErr;
    return await new Promise<{ link: Link; stop: () => void }>((ok, no) => {
      let l: Lane | null = null, busy = false, none: ReturnType<typeof setTimeout> | undefined, any = false; const fail = (k: NetErr) => { if (l || off) return; stop(); no(k); };
      const H = hub(urls, `${R.topic}/${sid}`, {
        up: n => { if (n && !any) { any = true; none = setTimeout(() => fail('none'), wait); } if (n && !l) H.pub(R.topic + '/h', hi); }, none: () => fail('server'),
        msg: d => { const body = U(d.slice(1)); if (d[0] === 3) { l?.take(body); return; } if (d[0] !== 2 || busy || l) return; busy = true; void (async () => {
          try { const h = await unseal(R.key, body, cat(te.encode(sid), g)); if (h.length !== 65) throw 0; const [tk, rk] = await keys(me, h, g, h, R.salt); if (off) return; clearTimeout(none); clearTimeout(slow); clearInterval(again);
            const w = l = lane(tk, rk, c => H.pub(R.topic + '/h', cat(U([3]), id, c))); ok({ link: w, stop: () => { w.close(); setTimeout(() => H.close(), 300); } }); } catch { busy = false; } })(); },
      }), again = setInterval(() => H.pub(R.topic + '/h', hi), 2000), slow = setTimeout(() => { if (!any) fail('server'); }, 10000);
      stop = () => { off = true; clearTimeout(none); clearTimeout(slow); clearInterval(again); H.close(); };
    });
  })();
  return { done, stop: () => stop() };
}
