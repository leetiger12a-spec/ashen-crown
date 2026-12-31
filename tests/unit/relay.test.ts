import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { broker } from '../fixtures/broker.ts';
import { Cutter, packet } from '../../src/net/mqtt.ts';
import { hostRelay, joinRelay } from '../../src/net/relay.ts';
import { Room, type Link, type Net, type Pos, type Who } from '../../src/net/room.ts';
const B = await broker(), B2 = await broker(), url = (b: { port: number }) => `ws://127.0.0.1:${b.port}/mqtt`; after(() => { B.close(); B2.close(); setTimeout(() => process.exit(), 200).unref(); });
const nap = (ms: number) => new Promise(r => setTimeout(r, ms)), until = async (f: () => unknown, ms = 8000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw Error('기다림 끝: ' + f); await nap(20); } };
test('261 말 자르기: 조각이 어떻게 나뉘어 와도 같은 말이 나옴', () => {
  const big = packet(0x32, new Uint8Array(20000).fill(7)), all = [...packet(0xd0, []), ...big, ...packet(0x40, [0, 9])], n: number[] = [];
  for (const step of [1, 2, 3, 1000, 30000]) { const c = new Cutter(), out = []; for (let i = 0; i < all.length; i += step) out.push(...c.push(Uint8Array.from(all.slice(i, i + step)))); assert.deepEqual(out.map(o => [o.head, o.body.length]), [[0xd0, 0], [0x32, 20000], [0x40, 2]]); n.push(out.length); }
});
test('261 중계: 순서대로 빠짐없이 가고, 지나는 서버에는 내용이 안 보이며, 끼워 넣은 말은 버림', async () => {
  const got: unknown[] = [], back: unknown[] = []; let hl: Link | null = null, shut = false; B.seen.length = 0;
  const stop = await hostRelay('12345678', [url(B)], l => { hl = l; l.onMsg = m => got.push(m); l.onClose = () => { shut = true; }; }, () => { }), { link, stop: bye } = await joinRelay('12345678', [url(B)]).done; assert.equal(link.via, 'r'); link.onMsg = m => back.push(m);
  await nap(100); assert.equal(hl, null, '첫 말이 오기 전에는 방에 알리지 않음'); for (let i = 0; i < 300; i++) link.send({ i, s: '비밀-아빠' }); await until(() => got.length === 300); assert.deepEqual(got.map(g => (g as { i: number }).i), [...Array(300).keys()]);
  const big = 'ㄱ'.repeat(30000); hl!.send({ big }); await until(() => back.length); assert.equal((back[0] as { big: string }).big.length, 30000);
  const all = Buffer.concat(B.seen.map(m => Buffer.concat([Buffer.from(m.topic), m.data]))); for (const w of ['비밀', '12345678', '"i"']) assert.ok(!all.includes(Buffer.from(w)), '보이면 안 됨: ' + w);
  const f = B.seen.filter(m => m.data[0] === 3 && m.topic.endsWith('/h')).at(-1)!, bad = Uint8Array.from(f.data); bad[bad.length - 1] ^= 1; bad[10]++; const n = got.length; B.inject(f.topic, bad); B.inject(f.topic, f.data); await nap(100); assert.equal(got.length, n, '바꾼 말·되풀이한 말은 안 씀'); link.send({ i: 'ok' }); await until(() => got.length === n + 1);
  link.close(); await until(() => shut); bye(); stop();
});
test('261 중계: 없는 번호는 none, 닿지 못하면 server, 한 서버가 죽어 있어도 다른 서버로', async () => {
  await assert.rejects(joinRelay('11111111', [url(B)], 700).done, e => e === 'none'); await assert.rejects(joinRelay('11111111', ['ws://127.0.0.1:9/mqtt'], 700).done, e => e === 'server');
  let end = false, n = 0; const stop = await hostRelay('22222222', ['ws://127.0.0.1:9/mqtt', url(B2)], l => { l.onMsg = () => { n++; }; l.onClose = () => { end = true; }; }, () => { }), j = await joinRelay('22222222', ['ws://127.0.0.1:9/mqtt', url(B2)]).done;
  j.link.send({ a: 1 }); await until(() => n === 1); assert.equal(end, false); j.stop(); await until(() => end); stop();
});
test('261 중계: 말이 빠지거나 뒤바뀌어도 차례대로 하나씩만, 끝내 안 오면 길을 닫음', async () => {
  let h: Link | null = null, end = false; const got: number[] = [], back: number[] = [], stop = await hostRelay('33333333', [url(B2)], l => { h = l; l.onMsg = m => got.push((m as { i: number }).i); l.onClose = () => { end = true; }; }, () => { }), j = await joinRelay('33333333', [url(B2)]).done; j.link.onMsg = m => back.push((m as { i: number }).i);
  let c = 0; const late: [string, Uint8Array][] = []; B2.lose = (t, d) => { if (d[0] !== 3) return false; c++; if (c % 7 === 0) return true; if (c % 5 === 0) { late.push([t, d]); setTimeout(() => B2.inject(...late.shift()!), 130); return true; } return false; };
  for (let i = 0; i < 60; i++) { j.link.send({ i }); if (h) (h as Link).send({ i }); else await until(() => h); await nap(25); } await until(() => got.length === 60, 12000); assert.deepEqual(got, [...Array(60).keys()]); await until(() => back.at(-1) === 59, 12000); assert.deepEqual(back, back.map((_, i) => back[0] + i), '빠짐·겹침 없음'); assert.equal(end, false);
  let on = false; B2.lose = (t, d) => d[0] === 3 && t.endsWith('/h') && (on ||= true) && d[10] % 2 === 0; await until(() => end, 35000).finally(() => { B2.lose = () => false; }); j.stop(); stop();
});
test('261 중계: 서버 둘을 함께 쓰므로 하나가 말을 다 잃거나 끊겨도 바로 이어지고 겹치지 않음', async () => {
  const got: number[] = []; let end = false; const both = [url(B), url(B2)], stop = await hostRelay('44444444', both, l => { l.onMsg = m => got.push((m as { i: number }).i); l.onClose = () => { end = true; }; }, () => { }), j = await joinRelay('44444444', both).done; await nap(200);
  for (let i = 0; i < 30; i++) { if (i === 10) B.lose = () => true; if (i === 20) { B.lose = () => false; B2.cut(); } j.link.send({ i }); await nap(70); if (i === 15) assert.ok(got.includes(14), '한쪽이 말을 잃어도 늦지 않음'); } await until(() => got.length === 30, 4000); assert.deepEqual(got, [...Array(30).keys()]); assert.equal(end, false); j.stop(); stop();
});
const K = { cls: () => true, item: () => true };
const net = (b: { port: number }): Net => ({ host: (c, f, step) => hostRelay(c, [url(b)], f, n => step({ rel: n ? 'ok' : 'no' })), join: c => joinRelay(c, [url(b)], 1500).done });
const mk = (nick: string, b = B) => { const say: string[] = [], who = { nick, cls: 'mage', lv: 5, pow: 10, wep: null, arm: null } as Who, pos: Pos = { x: 5, y: 6, mv: false, dead: false, sw: 0, a: 0, solo: false }, r = new Room(net(b), { who: () => who, pos: () => pos }, K); r.onSay = (k, n) => { say.push(k + ':' + n); }; r.proto = 5; const t = setInterval(() => r.tick(), 30); t.unref(); return { r, pos, say, off: () => { clearInterval(t); r.leave(); } }; };
test('261 중계만으로 네 명: 수락·자리·한 사람에게 하는 말·끊겼다 다시 이어짐', async () => {
  const [A, B1, C, D] = ['아빠', '엄마', '아들', '딸'].map(n => mk(n)); await A.r.open(); const L = [B1, C, D]; await Promise.all(L.map(x => x.r.join(A.r.code))); await until(() => A.r.asks.length === 3); assert.ok(L.every(x => x.r.st === 'wait')); for (const a of [...A.r.asks]) A.r.answer(a.id, true);
  await until(() => [A, ...L].every(x => x.r.mates.length === 3)); C.pos.x = 77; await until(() => [A, B1, D].every(x => x.r.mates.some(m => m.who.nick === '아들' && m.pos?.x === 77))); assert.equal(A.r.via(A.r.mates[0].id), 'r');
  let heard = ''; D.r.onTo = (f, m) => { heard = `${f}:${(m as { q: number }).q}`; }; C.r.sendTo(D.r.id, { q: 9 }); await until(() => heard); assert.equal(heard, `${C.r.id}:9`);
  const id = C.r.id; B.cut(); C.pos.x = 80; await until(() => D.r.mates.some(m => m.pos?.x === 80), 12000); assert.ok(L.every(x => x.r.st === 'in'), '서버가 잠깐 끊겨도 방은 그대로'); for (const x of L) (x.r as unknown as { link: { dead(): void } }).link.dead(); assert.ok(L.every(x => x.r.st === 'lost')); await until(() => L.every(x => x.r.st === 'in'), 20000); assert.equal(C.r.id, id, '다시 와도 같은 번호'); assert.equal(A.r.asks.length, 0, '다시 묻지 않음'); assert.equal(A.r.mates.length, 3); C.pos.x = 88; await until(() => D.r.mates.some(m => m.pos?.x === 88));
  A.off(); await until(() => L.every(x => x.r.st === 'off')); assert.match(D.r.why, /방장이 방을 닫음/); for (const x of L) x.off();
});
test('261 판이 달라도 규칙이 같으면 들어가고, 규칙이 다르면 어느 폰을 새로고침할지 두 폰에 보임', async () => {
  const A = mk('아빠'), S = mk('아들'); A.r.ver = '5-1'; S.r.ver = '5-2'; A.r.build = () => 212; S.r.build = () => 213; await A.r.open(); await S.r.join(A.r.code); await until(() => A.r.asks.length === 1); S.r.leave(); await until(() => !A.r.asks.length);
  S.r.proto = 6; await S.r.join(A.r.code); await until(() => S.r.st === 'off'); assert.match(S.r.why, /방장 폰의 게임이 예전 판\(v212\)/); assert.match(A.r.why, /이 폰의 게임이 예전 판\(v212\)/); assert.equal(S.r.diag.ver, 'no'); assert.ok(A.say.includes('ver:아들')); A.off(); S.off();
});
