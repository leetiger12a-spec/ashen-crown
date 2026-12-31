// 261 시험용 작은 중계 서버: MQTT 3.1.1 가운데 게임이 쓰는 만큼만, 웹소켓으로. 라이브러리 없음
import { createServer, type Server } from 'node:http';
import { createHash } from 'node:crypto';
import type { Duplex } from 'node:stream';
import type { AddressInfo } from 'node:net';
import { Cutter, packet, pubPacket, readPub } from '../../src/net/mqtt.ts';
export type Broker = { port: number; /** 지나간 말 전부(남이 엿본 것) */ seen: { topic: string; data: Uint8Array }[]; /** true 면 그 말을 잃어버림 */ lose: (topic: string, data: Uint8Array) => boolean; /** 이어진 것을 모두 끊음 */ cut(): void; inject(topic: string, data: Uint8Array): void; close(): void };
export function broker(port = 0): Promise<Broker> {
  const subs = new Map<Duplex, string[]>(), srv: Server = createServer((_q, r) => { r.statusCode = 426; r.end(); });
  const frame = (s: Duplex, d: Uint8Array) => { if (s.destroyed) return; const n = d.length, h = n < 126 ? Buffer.from([0x82, n]) : n < 65536 ? Buffer.from([0x82, 126, n >> 8, n & 255]) : (() => { const b = Buffer.alloc(10); b[0] = 0x82; b[1] = 127; b.writeUInt32BE(n, 6); return b; })(); s.write(Buffer.concat([h, d])); };
  const B: Broker = { port: 0, seen: [], lose: () => false, cut: () => { for (const s of subs.keys()) s.destroy(); subs.clear(); }, inject: (t, d) => { let i = 1; for (const [s, l] of subs) if (l.includes(t)) frame(s, pubPacket(t, i++, d)); }, close: () => { B.cut(); srv.close(); } };
  srv.on('upgrade', (q, s: Duplex) => {
    s.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Protocol: mqtt\r\nSec-WebSocket-Accept: ${createHash('sha1').update(q.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`);
    let buf = Buffer.alloc(0); const cut = new Cutter(); subs.set(s, []); s.on('error', () => { }); s.on('close', () => subs.delete(s));
    s.on('data', d => { buf = Buffer.concat([buf, d]); for (;;) {
      if (buf.length < 6) return; let n = buf[1] & 127, i = 2; if (n === 126) { n = buf.readUInt16BE(2); i = 4; } else if (n === 127) { if (buf.length < 14) return; n = buf.readUInt32BE(6); i = 10; } if (buf.length < i + 4 + n) return;
      const op = buf[0] & 15, k = buf.subarray(i, i + 4), b = Uint8Array.from(buf.subarray(i + 4, i + 4 + n), (x, j) => x ^ k[j & 3]); buf = buf.subarray(i + 4 + n); if (op === 8) { s.destroy(); return; }
      for (const { head, body } of cut.push(b)) { const t = head >> 4;
        if (t === 1) frame(s, packet(0x20, [0, 0])); else if (t === 8) { const l = body[2] << 8 | body[3]; subs.get(s)?.push(new TextDecoder().decode(body.subarray(4, 4 + l))); frame(s, packet(0x90, [body[0], body[1], 1])); }
        else if (t === 12) frame(s, packet(0xd0, [])); else if (t === 3) { const m = readPub(head, body); frame(s, packet(0x40, [m.id >> 8, m.id & 255])); B.seen.push(m); if (!B.lose(m.topic, m.data)) B.inject(m.topic, m.data); } else if (t === 14) s.destroy(); }
    } });
  });
  return new Promise(ok => srv.listen(port, '127.0.0.1', () => { B.port = (srv.address() as AddressInfo).port; ok(B); }));
}
