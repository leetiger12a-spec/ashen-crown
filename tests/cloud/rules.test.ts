// 270 보안 규칙: 아이 계정·모르는 사람이 할 수 없는 일. 에뮬레이터에서만 돎(tools/emu.sh)
import test, { before } from 'node:test'; import assert from 'node:assert/strict';
import { Fb, FbErr } from '../../src/cloud/rest.ts'; import { dayId } from '../../src/cloud/limit.ts';
import { CFG, OP, google, idUser, wipe } from './emu.ts';
let op: Fb, son: Fb, bro: Fb, odd: Fb, oddG: Fb; const D = dayId(Date.now()), day = (o = -1) => dayId(Date.now() + o * 864e5);
const deny = (p: Promise<unknown>, m = '') => assert.rejects(p, (e: unknown) => e instanceof FbErr && e.kind === 'deny' || assert.fail(`${m}: ${e}`), m);
const beat = (cur: string, sec: number, first: boolean) => ({ path: `members/son/days/${D}`, d: { cur, dev: 'd1', lv: 3, cls: 'knight', z: 1, off: 0 }, mask: ['cur', 'dev', 'lv', 'cls', 'z', 'off'], now: ['up', `r.${cur}.b`, ...(first ? [`r.${cur}.a`] : [])], inc: { sec } });
const save = { d: '{"lv":3}', lv: 3, cls: 'knight', ts: 1, dev: 'd1' };
before(async () => {
  await wipe(); op = await google(OP); son = await idUser('jihoo', 'secret1'); bro = await idUser('jiyul', 'secret2'); odd = await idUser('stranger', 'secret3'); oddG = await google('stranger@example.com');
  await op.commit([{ path: 'members/op', d: { nick: '운영자' } }, { path: 'members/son', d: { nick: '첫째', lim: { on: true } } }, { path: 'members/bro', d: { nick: '둘째' } }, { path: `links/${son.s!.uid}`, d: { m: 'son' } }, { path: `links/${bro.s!.uid}`, d: { m: 'bro' } }, { path: 'members/son/mail/a1', d: { gold: 100, msg: '숙제 잘했어' }, now: ['at'] }]);
});
test('운영자: 모든 가족의 기록·저장·우편을 봄', async () => {
  assert.equal((await op.list('members')).length, 3); await son.commit([beat('r1', 0, true), { path: 'members/son/saves/0', d: save, now: ['at'] }]); const [s, d] = await op.get(['members/son/saves/0', `members/son/days/${D}`]); assert.equal(s!.d.lv, 3); assert.equal(d!.d.cur, 'r1'); assert.equal((await op.list('members/son/mail')).length, 1); assert.equal((await op.list('members/son/days', { from: day(-13) })).length, 1);
});
test('아이: 자기 것만 봄. 제한·혜택·우편을 만들거나 바꾸지 못함', async () => {
  const [m] = await son.get(['members/son']); assert.equal(m!.d.nick, '첫째');
  await deny(son.get(['members/bro']), '형제 정보'); await deny(son.get([`members/bro/days/${D}`]), '형제 기록'); await deny(son.get(['members/bro/saves/0']), '형제 저장'); await deny(son.list('members'), '가족 목록'); await deny(son.list('members/bro/mail'), '형제 우편'); await deny(son.list('links'), '이음 목록'); await deny(son.list('invites'), '초대 목록');
  await deny(son.commit([{ path: 'members/son', d: { lim: null }, mask: ['lim'] }]), '제한 풀기'); await deny(son.commit([{ path: 'members/son', del: true }]), '지우기'); await deny(son.commit([{ path: 'members/son', d: { ex: { min: 500 } }, mask: ['ex'] }]), '더 주기');
  await deny(son.commit([{ path: 'members/son/mail/zz', d: { gold: 9e9 } }]), '우편 만들기'); await deny(son.commit([{ path: 'members/son/mail/a1', d: { gold: 9e9 }, mask: ['gold'] }]), '우편 고치기'); await deny(son.commit([{ path: 'members/son/mail/a1', del: true }]), '우편 지우기');
  await deny(son.commit([{ path: `links/${son.s!.uid}`, d: { m: 'op' } }]), '운영자로 잇기'); await deny(son.commit([{ path: 'members/bro/saves/0', d: save, now: ['at'] }]), '형제 저장 덮기'); await deny(son.commit([{ path: 'invites/abcdefgh', d: { m: 'son' } }]), '초대 만들기');
});
test('우편 받음: 한 번만, 서버 시각으로만', async () => {
  await deny(son.commit([{ path: 'members/son/mail/a1', d: { got: new Date(0) }, mask: ['got'] }]), '가짜 시각'); await deny(bro.commit([{ path: 'members/son/mail/a1', mask: [], now: ['got'] }]), '형제 우편 받기');
  await son.commit([{ path: 'members/son/mail/a1', mask: [], now: ['got'] }]); await deny(son.commit([{ path: 'members/son/mail/a1', mask: [], now: ['got'] }]), '두 번 받기');
});
test('접속 기록: 줄이기·지우기·지난 날 고치기·시각 바꾸기 안 됨', async () => {
  await son.commit([beat('r1', 60, false)]); await son.commit([beat('r2', 60, true)]); const [d] = await son.get([`members/son/days/${D}`]); assert.equal(d!.d.sec, 120); assert.deepEqual(Object.keys(d!.d.r as object).sort(), ['r1', 'r2']);
  await deny(son.commit([{ ...beat('r2', 0, false), d: { cur: 'r2', dev: 'd1', sec: 5 }, mask: ['cur', 'dev', 'sec'], inc: {} }]), '줄이기'); await deny(son.commit([beat('r2', -60, false)]), '빼기'); await deny(son.commit([{ path: `members/son/days/${D}`, del: true }]), '지우기');
  await deny(son.commit([{ path: `members/son/days/${D}`, d: { sec: 200, cur: 'r9', dev: 'd1', r: { r9: { a: new Date(), b: new Date() } } }, now: ['up'] }]), '통째로 갈아 끼우기'); await deny(son.commit([beat('r2', 1, true)]), '켠 때 다시 적기'); await deny(son.commit([{ ...beat('r1', 0, true), path: `members/son/days/${day(-3)}` }]), '사흘 전'); await deny(son.commit([{ ...beat('r1', 0, true), path: `members/son/days/${day(2)}` }]), '모레');
  await deny(son.commit([{ path: `members/son/days/${D}`, d: { r: { r1: { a: new Date(0) } } }, mask: ['r.r1.a'], now: ['up', 'r.r2.b'] }]), '지난 줄 고치기'); await deny(bro.commit([beat('r1', 10, false)]), '형제 기록 고치기');
  await son.commit([{ ...beat('r1', 30, true), path: `members/son/days/${day(-1)}` }]);   // 자정을 넘긴 바로 뒤에 어제 것을 마저 적음
});
test('모르는 사람: 로그인을 만들어도 아무것도 못 보고 못 씀', async () => {
  for (const f of [odd, oddG]) { await deny(f.get(['members/son']), '정보'); await deny(f.list('members'), '목록'); await deny(f.get(['members/op/saves/0']), '저장'); await deny(f.commit([{ path: `members/x`, d: { nick: 'x' } }]), '새 가족'); await deny(f.commit([{ path: `links/${f.s!.uid}`, d: { m: 'son' } }]), '스스로 잇기'); await deny(f.commit([{ path: 'junk/a', d: { a: 1 } }]), '아무 데나 쓰기'); await deny(f.list('fam'), '부르기'); }
  const g = await fetch(`http://127.0.0.1:8080/v1/projects/${CFG.projectId}/databases/(default)/documents/members/son`); assert.equal(g.status, 403);
  const fake = await idUser('fakeop', 'secret4'); await deny(fake.list('members')); const f2 = new Fb(CFG), s = await f2.signUp('op2@example.com', 'secret5'); f2.adopt(s.uid, s.rt); await deny(f2.list('members'));
});
test('운영자 메일을 비밀번호로 먼저 만들어도 운영자가 되지 않음', async () => {
  await wipe(); const f = new Fb(CFG), s = await f.signUp(OP, 'secret6'); f.adopt(s.uid, s.rt); await deny(f.list('members')); await deny(f.commit([{ path: 'members/op', d: { nick: 'x' } }])); op = await google(OP); assert.equal((await op.list('members')).length, 0);
});
test('구글 계정 초대: 번호가 맞을 때 한 번만', async () => {
  await op.commit([{ path: 'members/mom', d: { nick: '엄마' } }, { path: 'members/op', d: { nick: '나' } }, { path: 'invites/abcd2345', d: { m: 'mom', exp: new Date(Date.now() + 864e5) } }, { path: 'invites/oldold22', d: { m: 'mom', exp: new Date(Date.now() - 1000) } }]);
  const mom = await google('mom@example.com'), x = await google('x@example.com'), join = (f: Fb, code: string, m = 'mom') => f.commit([{ path: `links/${f.s!.uid}`, d: { m, code }, exists: false }, { path: `invites/${code}`, del: true }]);
  await deny(join(x, 'zzzzzzzz'), '없는 번호'); await deny(join(x, 'oldold22'), '지난 번호'); await deny(join(x, 'abcd2345', 'op'), '다른 사람으로'); await deny(x.commit([{ path: `links/${x.s!.uid}`, d: { m: 'mom', code: 'abcd2345' } }]), '번호를 안 지우고');
  await join(mom, 'abcd2345'); assert.equal((await mom.get(['members/mom']))[0]!.d.nick, '엄마'); await deny(join(x, 'abcd2345'), '쓴 번호'); await deny(mom.get(['members/op']), '운영자 정보');
  await mom.commit([{ path: 'fam/mom', d: { nick: '엄마', room: '123456' }, now: ['at'] }]); assert.equal((await op.list('fam')).length, 1); await deny(mom.commit([{ path: 'fam/op', d: { nick: 'x', room: '' }, now: ['at'] }]));
});
test('저장: 판이 다르면 덮이지 않음, 이상한 모양·너무 큰 것은 막힘', async () => {
  const mom = await google('mom@example.com'), [ut] = await mom.commit([{ path: 'members/mom/saves/0', d: save, now: ['at'], exists: false }]); await mom.commit([{ path: 'members/mom/saves/0', d: { ...save, lv: 4 }, now: ['at'], ut }]);
  await assert.rejects(mom.commit([{ path: 'members/mom/saves/0', d: { ...save, lv: 5 }, now: ['at'], ut }]), (e: FbErr) => e.kind === 'clash'); assert.equal((await mom.get(['members/mom/saves/0']))[0]!.d.lv, 4);
  await deny(mom.commit([{ path: 'members/mom/saves/9', d: save, now: ['at'] }])); await deny(mom.commit([{ path: 'members/mom/saves/1', d: { ...save, extra: 1 }, now: ['at'] }])); await deny(mom.commit([{ path: 'members/mom/saves/1', d: { ...save, d: 'x'.repeat(800000) }, now: ['at'] }]));
});
