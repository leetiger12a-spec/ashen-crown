// 270 가족 계정: 시간 제한 셈·저장 맞추기·시계·연결 값 읽기(서버 없이). 보안 규칙은 tests/cloud
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { addExtra, boostNow, dayId, fixBoost, fixRule, minOf, stateOf, warnAt, type Rule } from '../../src/cloud/limit.ts';
import { decide, hash, orphan, readMeta, slotKey, swapTo, writeMeta } from '../../src/cloud/sync.ts';
import { Clock } from '../../src/cloud/clock.ts'; import { dec, enc, mailOf, okId, type Val } from '../../src/cloud/rest.ts'; import { readConfig } from '../../tools/fbconfig.ts';
const at = (s: string) => Date.parse(s + '+09:00'), R = (o: Partial<Rule> = {}): Rule => ({ lim: { on: true, wd: { min: 60, from: 480, to: 1200 }, we: { min: 120, from: 540, to: 1260 } }, ex: null, stop: null, ...o });
const mem = () => { const m: Record<string, string> = {}; return { m, getItem: (k: string) => m[k] ?? null, setItem: (k: string, v: string) => { m[k] = v; }, removeItem: (k: string) => { delete m[k]; } }; };
test('한국 날짜·시각, 자정', () => { assert.equal(dayId(at('2026-12-31T23:59:59')), '20261231'); assert.equal(dayId(at('2027-01-01T00:00:00')), '20270101'); assert.equal(minOf(at('2027-01-01T08:30:00')), 510); });
test('제한: 하루 시간·시간대·평일과 주말', () => {
  const th = at('2026-12-31T10:00:00'), sa = at('2027-01-02T10:00:00'); assert.equal(stateOf(R(), 0, th).left, 3600); assert.equal(stateOf(R(), 0, sa).left, 7200); assert.equal(stateOf(R(), 3600, th).why, 'used'); assert.equal(stateOf(R(), 3600, sa).ok, true);
  const e = stateOf(R(), 0, at('2026-12-31T07:00:00')); assert.deepEqual([e.why, e.next], ['early', 480]); assert.equal(stateOf(R(), 0, at('2026-12-31T20:00:00')).why, 'late'); assert.equal(stateOf(R(), 0, at('2026-12-31T19:50:00')).left, 600);
  assert.equal(stateOf({ lim: null, ex: null, stop: null }, 1e6, th).left, Infinity); assert.equal(stateOf(R({ lim: { ...R().lim!, on: false } }), 1e6, th).ok, true);
});
test('바로 멈추기: 오늘만 / 풀 때까지', () => { const t = at('2026-12-31T10:00:00'); assert.equal(stateOf(R({ stop: { d: '20261231' } }), 0, t).why, 'stop'); assert.equal(stateOf(R({ stop: { d: '20261231' } }), 0, t + 864e5).ok, true); assert.equal(stateOf({ lim: null, ex: null, stop: { d: '*' } }, 0, t + 9e9).why, 'stop'); });
test('오늘만 더: 다 쓴 뒤, 시간대가 끝난 뒤, 두 번 주기, 다음 날엔 없음', () => {
  const t = at('2026-12-31T15:00:00'), a = { ...R(), ex: addExtra(R(), 30, t) }; assert.equal(stateOf(a, 3600, t).left, 1800); const b = { ...a, ex: addExtra(a, 30, t) }; assert.equal(stateOf(b, 3600, t).left, 3600);
  const n = at('2026-12-31T20:10:00'), c = { ...R(), ex: addExtra(R(), 30, n) }; assert.equal(stateOf(c, 0, n).left, 1800); assert.equal(stateOf(c, 3600, n).left, 1800); assert.equal(stateOf(c, 0, n + 31 * 60e3).ok, false); assert.equal(stateOf(a, 3600, t + 864e5).why, 'used');
  const m = at('2026-12-31T07:00:00'), d = { ...R(), ex: addExtra(R(), 20, m) }; assert.equal(stateOf(d, 0, m).left, 1200);
});
test('미리 알리기: 10·5·1분 전에 한 번씩', () => { assert.equal(warnAt(Infinity, 3600), 0); assert.equal(warnAt(601, 600), 600); assert.equal(warnAt(600, 599), 0); assert.equal(warnAt(301, 300), 300); assert.equal(warnAt(3600, 50), 60); });
test('이상한 값이 와도 멈추지 않음', () => { for (const v of [null, 3, 'x', {}, { lim: 5 }, { lim: {} }, { lim: { on: true, wd: { min: 'a', from: -5, to: 9e9 } }, ex: { d: 3 }, stop: 1 }]) { const r = fixRule(v); assert.ok(stateOf(r, 0, Date.now())); } assert.equal(fixBoost({ x: 99, g: 'a', to: 5 })!.x, 5); assert.equal(boostNow({ x: 2, g: 2, from: 10, to: 20 }, 20), null); assert.ok(boostNow({ x: 2, g: 2, from: 10, to: 20 }, 10)); });
test('저장 맞추기: 둘 다 바뀌었을 때만 물음', () => {
  const s = (lv: number) => JSON.stringify({ lv, cls: 'mage', ts: lv }), b = { ut: 'A', h: hash(s(5)) }; assert.equal(decide(null, null, undefined), 'none'); assert.equal(decide(s(5), null, undefined), 'up'); assert.equal(decide(null, { d: s(5), ut: 'A' }, undefined), 'down'); assert.equal(decide(s(5), { d: s(5), ut: 'B' }, undefined), 'same');
  assert.equal(decide(s(6), { d: s(5), ut: 'A' }, b), 'up'); assert.equal(decide(s(5), { d: s(7), ut: 'B' }, b), 'down'); assert.equal(decide(s(6), { d: s(7), ut: 'B' }, b), 'ask'); assert.equal(decide(s(612), { d: s(3), ut: 'A' }, undefined), 'ask'); assert.equal(decide('깨짐', { d: s(3), ut: 'A' }, undefined), 'down'); assert.equal(decide(s(612), { d: '{}', ut: 'A' }, undefined), 'up');
});
test('다른 가족이 같은 폰에서 로그인: 서로의 저장이 섞이거나 사라지지 않음', () => {
  const l = mem(); l.setItem(slotKey(0), '{"lv":612}'); l.setItem(slotKey(1), '{"lv":9}'); l.setItem('stick', 'other'); assert.equal(orphan(l).length, 2); writeMeta(l, { m: 'op', s: { 0: { ut: 'A', h: 'x' } } });
  swapTo(l, 'op', 'son'); assert.equal(l.getItem(slotKey(0)), null); assert.equal(readMeta(l).m, ''); l.setItem(slotKey(0), '{"lv":3}'); writeMeta(l, { m: 'son', s: {} }); swapTo(l, 'son', 'op'); assert.equal(l.getItem(slotKey(0)), '{"lv":612}'); assert.equal(l.getItem(slotKey(1)), '{"lv":9}'); assert.equal(readMeta(l).s[0].ut, 'A'); swapTo(l, 'op', 'son'); assert.equal(l.getItem(slotKey(0)), '{"lv":3}'); assert.equal(l.getItem(slotKey(1)), null); assert.equal(l.getItem('stick'), 'other');
});
test('자리가 모자라 옮기지 못하면 지금 저장은 그대로', () => { const l = mem(); l.setItem(slotKey(0), '{"lv":612}'); l.setItem(slotKey(2), '{"lv":5}'); const o = { ...l, setItem: (k: string, v: string) => { if (k.includes('-s2')) throw new Error('full'); l.setItem(k, v); } }; assert.throws(() => swapTo(o, '', 'son')); assert.equal(l.getItem(slotKey(0)), '{"lv":612}'); assert.equal(l.getItem(slotKey(2)), '{"lv":5}'); });
test('시계: 폰 시계를 바꿔도 서버 시각을 따라감, 인터넷 없이 켜도 뒤로는 못 감', () => {
  const l = mem(); let p = 0, d = 1e12; const c = new Clock(l, () => p, () => d); c.set(2e12); p = 5000; d = 5e12; assert.equal(c.now(), 2e12 + 5000); p = 40000; c.now(); const k = new Clock(l, () => 0, () => 1); assert.ok(k.now() >= 2e12); const q = new Clock(mem(), () => 0, () => 7); assert.equal(q.now(), 7);
});
test('값 바꾸기와 아이디', async () => {
  const v: Val = { a: 1, b: 1.5, c: 'ㄱ', d: true, e: null, f: [1, 'x', { g: 2 }], t: new Date(5000) }; assert.deepEqual(dec(enc(v)), v); assert.ok(okId('jihoo')); for (const x of ['ab', '1abc', 'Jihoo', 'a b c', 'toolongidname']) assert.ok(!okId(x), x);
  assert.equal(await mailOf('jihoo', 'pw1234'), await mailOf('jihoo', 'pw1234')); assert.match(await mailOf('jihoo', 'pw1234'), /^jihoo\.[0-9a-f]@id\.ashen-crown\.invalid$/); assert.ok(new Set(await Promise.all([...Array(20)].map((_, i) => mailOf('jihoo', 'pw' + i)))).size > 4);
});
test('연결 값 읽기: 화면에서 복사한 글 그대로, 아니면 로그인 끔', () => {
  const t = '// Your web app\'s Firebase configuration\nconst firebaseConfig = {\n  apiKey: "AIzaSyFAKE-fake_fake0000000000000000000",\n  authDomain: "ashen-crown-1a2b.firebaseapp.com",\n  projectId: "ashen-crown-1a2b",\n  storageBucket: "x",\n  appId: "1:2:web:3"\n};'; assert.deepEqual(readConfig(t), { apiKey: 'AIzaSyFAKE-fake_fake0000000000000000000', authDomain: 'ashen-crown-1a2b.firebaseapp.com', projectId: 'ashen-crown-1a2b' });
  assert.ok(readConfig(t.replace(/(\w+):/g, '"$1":'))); for (const x of [undefined, '', '다 했어', 'apiKey: "short", projectId: "abcd"']) assert.equal(readConfig(x), null);
});
test('잠금 규칙: 운영자 자리는 하나, 저장소에 메일이 없음', () => { const r = readFileSync('public/setup/firestore.rules', 'utf8'); assert.equal(r.split('OPERATOR_EMAIL').length, 2); assert.ok(!/[\w.]+@[\w.]+\.\w+/.test(r)); });
