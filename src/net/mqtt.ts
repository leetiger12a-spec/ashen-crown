// 252 중계 길의 바닥: 공개 MQTT 서버와 웹소켓으로 말하는 데 필요한 만큼만(3.1.1, QoS 1). 라이브러리 없이 3KB
const enc = new TextEncoder(), dec = new TextDecoder();
const str = (s: string) => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
export function packet(head: number, body: ArrayLike<number>): Uint8Array<ArrayBuffer> { const len: number[] = []; let n = body.length; do { len.push(n % 128 | (n > 127 ? 128 : 0)); n = Math.floor(n / 128); } while (n); const o = new Uint8Array(1 + len.length + body.length); o[0] = head; o.set(len, 1); o.set(body, 1 + len.length); return o; }
export function pubPacket(topic: string, id: number, data: Uint8Array) { const t = str(topic), b = new Uint8Array(t.length + 2 + data.length); b.set(t); b[t.length] = id >> 8; b[t.length + 1] = id & 255; b.set(data, t.length + 2); return packet(0x32, b); }
/** 받은 조각을 모아 온전한 말 단위로 자름(웹소켓 조각과 MQTT 말의 경계는 다를 수 있음) */
export class Cutter {
  private buf = new Uint8Array(0);
  push(d: Uint8Array): { head: number; body: Uint8Array }[] {
    const b = new Uint8Array(this.buf.length + d.length); b.set(this.buf); b.set(d, this.buf.length); const out: { head: number; body: Uint8Array }[] = []; let i = 0;
    for (;;) { let n = 0, k = 1, m = 1, more = true; while (more) { if (i + k >= b.length || k > 4) { more = false; m = 0; break; } const c = b[i + k++]; n += (c & 127) * m; m *= 128; if (!(c & 128)) break; } if (!m || i + k + n > b.length) break; out.push({ head: b[i], body: b.slice(i + k, i + k + n) }); i += k + n; }
    this.buf = b.slice(i); if (this.buf.length > 1 << 20) this.buf = new Uint8Array(0); return out;
  }
}
export const readPub = (head: number, body: Uint8Array) => { const n = body[0] << 8 | body[1], q = head >> 1 & 3; return { topic: dec.decode(body.subarray(2, 2 + n)), id: q ? body[2 + n] << 8 | body[3 + n] : 0, data: body.slice(2 + n + (q ? 2 : 0)) }; };
export type Mqtt = { pub(topic: string, data: Uint8Array): void; close(): void };
/** 서버 하나에 이어 topic 을 들음. up: 듣기까지 됨, down: 끊김(한 번만) */
export function mqtt(url: string, topic: string, on: { up(): void; down(): void; msg(topic: string, data: Uint8Array): void }): Mqtt {
  let shut = false, id = 1, ready = false, ping: ReturnType<typeof setInterval> | undefined; const cut = new Cutter(), ws = new WebSocket(url, 'mqtt'); ws.binaryType = 'arraybuffer';
  const put = (b: Uint8Array<ArrayBuffer>) => { if (ws.readyState === 1) ws.send(b); }, end = (tell: boolean) => { if (shut) return; shut = true; clearInterval(ping); clearTimeout(late); try { ws.close(); } catch { /* 이미 닫힘 */ } if (tell) on.down(); }, late = setTimeout(() => { if (!ready) end(true); }, 9000);
  ws.onopen = () => { const a = new Uint32Array(2); globalThis.crypto.getRandomValues(a); put(packet(0x10, [...str('MQTT'), 4, 2, 0, 180, ...str('ac' + [...a].map(n => n.toString(36)).join(''))])); };
  ws.onclose = () => end(true); ws.onerror = () => end(true);
  ws.onmessage = e => { for (const { head, body } of cut.push(new Uint8Array(e.data as ArrayBuffer))) { const t = head >> 4;
    if (t === 2) { if (body[1]) { end(true); return; } put(packet(0x82, [0, 1, ...str(topic), 1])); ping = setInterval(() => put(packet(0xc0, [])), 25000); }
    else if (t === 9) { if (body[2] > 2) { end(true); return; } ready = true; clearTimeout(late); on.up(); }
    else if (t === 3) { const m = readPub(head, body); if (m.id) put(packet(0x40, [m.id >> 8, m.id & 255])); on.msg(m.topic, m.data); } } };
  return { pub: (t, d) => { id = id % 65535 + 1; put(pubPacket(t, id, d)); }, close: () => { if (!shut) put(packet(0xe0, [])); end(false); } };
}
