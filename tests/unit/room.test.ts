import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanNick, cleanPos, cleanWho, MAX, newCode, packPos, Room, type Link, type Net, type Pos, type Who } from '../../src/net/room.ts';
const K = { cls: (c: string) => c === 'mage' || c === 'knight', item: (i: string) => i === 'sword' };
const pair = (): [Link, Link] => { let open = true; const q: (() => void)[] = []; const mk = (): Link => ({ send() { }, close() { }, onMsg() { }, onClose() { } }), a = mk(), b = mk(); const go = (to: Link) => (o: unknown) => { if (open) { const s = JSON.stringify(o); queueMicrotask(() => to.onMsg(JSON.parse(s))); } }; a.send = go(b); b.send = go(a); a.close = b.close = () => { if (open) { open = false; a.onClose(); b.onClose(); } }; void q; return [a, b]; };
function world() {
  const w = { t: 1e6, hosts: new Map<string, (l: Link) => void>(), links: [] as Link[], block: false };
  const net: Net = { host: async (c, f) => { w.hosts.set(c, f); return () => { w.hosts.delete(c); }; }, join: async c => { const f = w.hosts.get(c); if (!f || w.block) throw 'none'; const [a, b] = pair(); w.links.push(b); f(a); return { link: b, stop: () => b.close() }; } };
  const mk = (nick: string, cls = 'mage') => { const s = { who: { nick, cls, lv: 5, pow: 10, wep: { id: 'sword', e: 1, g: 2 }, arm: null } as Who, pos: { x: 5, y: 6, mv: false, dead: false, sw: 0, a: 0, solo: false } as Pos, say: [] as string[] }, r = new Room(net, { who: () => s.who, pos: () => s.pos }, K, () => w.t); r.onSay = (k, n, t) => { s.say.push([k, n, t].filter(Boolean).join(':')); }; return { r, s }; };
  return { w, mk };
}
const flush = async () => { for (let i = 0; i < 12; i++) await new Promise(r => setImmediate(r)); };
test('216 받은 값 고치기: 별명 8자·꺾쇠 없음, 모르는 직업은 버림, 이상한 좌표는 버림', () => {
  assert.equal(cleanNick('<b>아빠</b>\n'), 'b아빠/b'); assert.equal(cleanNick('가나다라마바사아자차'), '가나다라마바사아'); assert.equal(cleanNick({}), '가족'); assert.equal(cleanNick('\u202e \u200b'), '가족');
  assert.equal(cleanWho({ cls: 'x' }, K), null); assert.equal(cleanWho(null, K), null); assert.deepEqual(cleanWho({ cls: 'mage', nick: 3, lv: 1e9, pow: NaN, wep: { id: '__proto__' }, arm: { id: 'sword', e: -4, g: 'a' } }, K), { nick: '가족', cls: 'mage', lv: 999, pow: 0, wep: null, arm: { id: 'sword', e: 0, g: 0 } });
  assert.equal(cleanPos([1, 2, 3]), null); assert.equal(cleanPos([1, null, 0, 0, 0]), null); const p = { x: 3.25, y: 9, mv: true, dead: false, sw: 7, a: 1.5, solo: true }; assert.deepEqual(cleanPos(packPos(p)), p); assert.equal(cleanPos([-5, 1e9, 0, 0, 99])!.y, 4000);
  for (let i = 0; i < 50; i++) assert.match(newCode(), /^[1-9]\d{7}$/);
});
test('216 방: 수락해야 들어오고, 서로 보이고, 인사·장비 바꿈·나감이 셋 모두에게 전해짐', async () => {
  const { w, mk } = world(), A = mk('아빠'), B = mk('아들', 'knight'), C = mk('엄마'); await A.r.open(); assert.equal(A.r.st, 'host');
  await B.r.join(A.r.code); await flush(); assert.equal(B.r.st, 'wait'); assert.equal(A.r.asks.length, 1); assert.equal(A.r.mates.length, 0); w.t += 200; B.r.tick(); A.r.tick(); await flush(); assert.equal(B.r.mates.length, 0, '수락 전에는 아무것도 안 보임');
  A.r.answer(A.r.asks[0].id, true); await flush(); assert.equal(B.r.st, 'in'); assert.equal(B.r.mates[0].who.nick, '아빠'); assert.equal(A.r.mates[0].who.cls, 'knight');
  await C.r.join(A.r.code); await flush(); A.r.answer(A.r.asks[0].id, true); await flush(); assert.deepEqual(C.r.mates.map(m => m.who.nick), ['아빠', '아들']); assert.deepEqual(B.r.mates.map(m => m.who.nick), ['아빠', '엄마']);
  C.s.pos.x = 77; w.t += 1200; for (const x of [A, B, C]) x.r.tick(); await flush(); assert.equal(B.r.mates[1].pos!.x, 77); assert.equal(A.r.mates[1].pos!.x, 77); assert.equal(C.r.mates[1].pos!.x, 5);
  assert.ok(B.r.emote(0)); assert.ok(!B.r.emote(1), '도배 막음'); await flush(); assert.ok(C.s.say.includes('em:아들:안녕!')); assert.ok(A.s.say.includes('em:아들:안녕!'));
  B.s.who = { ...B.s.who, wep: null, lv: 6 }; w.t += 1200; B.r.tick(); await flush(); assert.equal(C.r.mates[1].who.lv, 6); assert.equal(C.r.mates[1].who.wep, null);
  B.r.leave(); await flush(); assert.deepEqual(C.r.mates.map(m => m.who.nick), ['아빠', '엄마'].slice(0, 1)); assert.equal(A.r.mates.length, 1);
  A.r.leave(); await flush(); assert.equal(C.r.st, 'off'); assert.match(C.r.why, /방장이 방을 닫음/);
});
test('216 끊김: 저절로 다시 들어오고(다시 묻지 않음), 거절·내보낸 사람은 못 들어오며, 가득 차면 막음', async () => {
  const { w, mk } = world(), A = mk('아빠'), B = mk('아들'); await A.r.open(); await B.r.join(A.r.code); await flush(); A.r.answer(A.r.asks[0].id, true); await flush();
  w.links[0].close(); await flush(); assert.equal(B.r.st, 'lost'); assert.equal(A.r.mates.length, 1, '잠깐 끊긴 가족은 남겨 둠'); w.t += 6000; B.r.tick(); await flush(); assert.equal(B.r.st, 'in'); assert.equal(A.r.asks.length, 0); assert.equal(A.r.mates.length, 1); assert.equal(B.r.mates.length, 1);
  w.links[1].close(); await flush(); w.block = true; for (let i = 0; i < 30; i++) { w.t += 6000; B.r.tick(); await flush(); } assert.equal(B.r.st, 'off'); w.t += 60e3; A.r.tick(); assert.equal(A.r.mates.length, 0); w.block = false;
  await B.r.join(A.r.code); await flush(); A.r.answer(A.r.asks.length ? A.r.asks[0].id : -1, true); await flush(); assert.equal(B.r.st, 'in'); A.r.kick(A.r.mates[0].id); await flush(); assert.equal(B.r.st, 'off'); assert.match(B.r.why, /내보냄/); await B.r.join(A.r.code); await flush(); assert.equal(B.r.st, 'off'); assert.equal(A.r.asks.length, 0);
  const X = [mk('1'), mk('2'), mk('3'), mk('4')]; for (const x of X) { await x.r.join(A.r.code); await flush(); } assert.equal(A.r.asks.length, MAX - 1); assert.match(X[3].r.why, /가득/); A.r.answer(A.r.asks[0].id, false); await flush(); assert.equal(X[0].r.st, 'off'); assert.equal(A.r.asks.length, 2);
  await B.r.join('12345678'); assert.match(B.r.why, /방이 없음/);
});
test('216 엉뚱한 말: 인사 없이 온 연결은 끊고, 수락 전에 보낸 자리는 안 씀', async () => {
  const { w, mk } = world(), A = mk('아빠'); await A.r.open(); const f = w.hosts.get(A.r.code)!, [a, b] = pair(); let shut = false; b.onClose = () => { shut = true; }; f(a); b.send({ t: 'st', s: [1, 1, 0, 0, 0] }); await flush(); assert.ok(shut);
  const [c, d] = pair(); f(c); for (const o of [null, 5, 'x']) d.send(o); d.send({ t: 'hi', v: 1, key: 'k', who: { cls: 'mage' } }); d.send({ t: 'em', n: 0 }); d.send({ t: 'st', s: [1, 1, 0, 0, 0] }); await flush(); assert.equal(A.r.asks.length, 1); assert.equal(A.r.mates.length, 0); assert.ok(!A.s.say.some(s => s.startsWith('em')));
});
test('218 방 번호: 들어가면 받은 번호, 나와서 내가 방을 열면 다시 1 · 판이 다르면 못 들어옴', async () => {
  const { mk } = world(), A = mk('아빠'), B = mk('아들'); await A.r.open(); await B.r.join(A.r.code); await flush(); A.r.answer(A.r.asks[0].id, true); await flush(); assert.equal(A.r.id, 1); assert.equal(B.r.id, A.r.mates[0].id); assert.ok(B.r.id > 1);
  B.r.leave(); await flush(); await B.r.open(); assert.equal(B.r.id, 1); A.r.leave(); A.r.ver = 'x'; await A.r.join(B.r.code); await flush(); assert.equal(B.r.asks.length, 0); assert.notEqual(A.r.st, 'wait');
});
