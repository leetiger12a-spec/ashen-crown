// 204 몬스터·보스·마을 사람 이름을 외국식으로(사용자 12-25). 옛 이름이 남거나, 같은 이름이 둘이거나, 조사가 어긋나지 않게 지킴
import '../sim/tshook.mjs'; import { test } from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { OLD_NAMES, OLD_PLACES, OLD_ITEMS } from '../fixtures/oldnames.ts';
const { MD, IT, ZN } = await import('../../src/data/defs.ts'), { DEPTH, FORMS, DOLLS } = await import('../../src/data/balance.ts'), { QUESTS, SETS, COLS, CLS, bossWepName, bossArmName } = await import('../../src/data/content.ts'), { josa } = await import('../../src/data/josa.ts');
const { DEPTHS } = await import('../../src/world/depths.ts'), { folk, portals } = await import('../../src/world/map.ts'), { SG } = await import('../../src/data/siege.ts');
const walk = (d: string): string[] => readdirSync(d).flatMap(f => { const p = `${d}/${f}`; return statSync(p).isDirectory() ? walk(p) : [p]; });
const noCom = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/ .*$/gm, '$1');
const SRC = walk('src').filter(f => f.endsWith('.ts')).map(f => [f, noCom(readFileSync(f, 'utf8'))] as const);
const mobs = Object.values(MD).map((d: any) => d.n), look = Object.values(DEPTH.look).map((d: any) => d.n), lord = Object.values(DEPTH.boss).map((d: any) => d.n), keys = DEPTHS.map((d: any) => d.elite.n), men = Object.values(SG.man).map((d: any) => d.n), town = folk.map((f: any) => f.n);
const ALL: string[] = [...mobs, ...look, ...lord, ...keys, ...men, ...town];

test('204 화면 글에 옛 이름이 없음', () => {
  assert.ok(OLD_NAMES.length > 190 && SRC.length > 60); const left: string[] = [];
  for (const [f, s] of SRC) for (const o of [...OLD_NAMES, ...OLD_PLACES, ...OLD_ITEMS]) for (let i = s.indexOf(o); i >= 0; i = s.indexOf(o, i + 1)) {
    left.push(`${f}: ${s.slice(Math.max(0, i - 12), i + o.length + 8).replace(/\n/g, ' ')}`);
  }
  assert.deepEqual(left, []);
});
test('204 이름이 서로 다르고, 변신 이름과도 겹치지 않고, 이름표에 들어갈 길이', () => {
  assert.deepEqual(ALL.filter((n, i) => ALL.indexOf(n) !== i), []);
  const F = new Set(FORMS.map((f: any) => f.n)); assert.deepEqual(ALL.filter(n => F.has(n)), []);
  for (const n of ALL) assert.ok(n.length <= 13 && n.split(' ').length <= 4, `${n} ${n.length}자`);
});
test('204 처치 퀘스트 글은 몬스터 이름을 그대로 부름', () => {
  for (const q of QUESTS) if (q.k === 'kill') assert.ok(q.d.endsWith(`${MD[q.t!].n} 처치`), q.d);
  assert.ok(QUESTS.some((q: any) => q.k === 'talk' && q.d.includes('머천트 휴고')));
});
test('204 이름 뒤의 조사가 받침에 맞음', () => {
  assert.deepEqual([josa('모르반', '이'), josa('아샤라', '이'), josa('블러드 구울', '을'), josa('폴른 가드', '을'), josa('그레이 울프', '은'), josa('휴고', '과')], ['모르반이', '아샤라가', '블러드 구울을', '폴른 가드를', '그레이 울프는', '휴고와']);
  const bad: string[] = [], N = [...ALL, '머천트 휴고', '머천트 네브', '밴딧 캡틴', '키마스터', '하이 프리스트 오르벤', '아이언 로드 하르켄', '마운틴 드래곤 바르고스', ...ZN, '엠버 타워', '엠버 리프트', '더스크 필드', '선큰 킹스 로드', '가디언 타워', '리틀 엠버 울프', '엠버 울프', ...Object.values(IT).filter(d => d.k === 'use').map(d => d.n), '포션', '스크롤', '스피릿 스톤', '샤드', '애쉬 더스트', '배너 씰', '토큰', '스타라이트'];
  for (const [f, s] of SRC) for (const n of N) for (const m of s.matchAll(new RegExp(`${n}(이|가|을|를|은|는|과|와)(?=[ .,!…'\`<])`, 'g'))) {
    const pair = ({ 이: '이', 가: '이', 을: '을', 를: '을', 은: '은', 는: '은', 과: '과', 와: '과' } as const)[m[1] as '이']; if (josa(n, pair) !== m[0]) bad.push(`${f}: ${m[0]}`);
  }
  assert.deepEqual(bad, []);
});
test('204 지역 이름이 서로 다르고, 이동 문은 닿는 지역의 이름을 부름', () => {
  assert.equal(new Set(ZN).size, ZN.length); for (const n of ZN) assert.ok(n.length <= 9, `${n} ${n.length}자`);
  const to = portals.filter(p => /로$/.test(p.n) && !/^지[상하]/.test(p.n)); assert.ok(to.length >= 40);
  for (const p of to) assert.ok(ZN.some(z => josa(z, '으로') === p.n), p.n);
  for (const q of QUESTS) for (const m of q.d.matchAll(/포털 "([^"]+)"/g)) assert.ok(portals.some(p => p.n === m[1]), m[1]);
});
test('204 장비는 끝말이 종류, 앞말이 세트: 세트 이름과 짝이 맞고 보스 무기는 보스 이름으로 시작', () => {
  const G = Object.entries(IT).filter(([, d]) => d.k !== 'use'), names = G.map(([, d]) => d.n), END = { wep: /(대거|소드)$/, arm: /아머$/, ring: /링$/, neck: /펜던트$/ } as Record<string, RegExp>;
  assert.equal(new Set(names).size, names.length); for (const [k, d] of G) { assert.match(d.n, END[d.k], k); assert.ok(d.n.length <= 12, `${d.n} ${d.n.length}자`); }
  assert.equal(new Set(SETS.map(s => s.n)).size, SETS.length);
  for (const s of SETS) { const n = s.pieces.filter(p => IT[p].n.includes(s.n)).length; assert.ok(n >= 3 || s.id === 'guard', `${s.n} ${n}`); }
  assert.equal(new Set(COLS.map(c => c.n)).size, COLS.length); assert.equal(new Set(DOLLS.map(d => d.n)).size, DOLLS.length); for (const d of DOLLS) assert.match(d.n, / 퍼펫$/);
  for (const [c, w, a] of [['knight', '소드', '아머'], ['archer', '보우', '튜닉'], ['mage', '스태프', '로브'], ['lord', '소드', '아머']] as const) {
    assert.equal(bossWepName(IT.hesb.n, c), `헤스린 선셋 ${w}`); assert.equal(bossArmName(IT.hesa.n, c), `선셋 ${a}`);
    for (const n of CLS[c].wep) assert.match(n, c === 'archer' ? /보우$/ : c === 'mage' ? /스태프$/ : /(대거|소드)$/); for (const n of CLS[c].arm) assert.ok(n.endsWith(a), n);
  }
});
test('233 물약은 포션, 주문서는 스크롤로 끝나고, 이름이 서로 다르고 가방 칸에 들어갈 길이. 옛 저장의 칸 이름(id)은 그대로', () => {
  const U = Object.entries(IT).filter(([, d]) => d.k === 'use'), n = U.map(([, d]) => d.n); assert.equal(new Set(n).size, n.length); for (const x of n) assert.ok(x.length <= 12, `${x} ${x.length}자`);
  for (const k of ['red', 'blue', 'haste', 'haste2', 'fury', 'dew', 'blood', 'calm']) assert.match(IT[k].n, / 포션$/, k); for (const k of ['ret', 'poly', 'sw', 'sa', 'bsw', 'bsa', 'gsw', 'gsa']) assert.match(IT[k].n, / 스크롤$/, k);
  for (const k of ['sw', 'bsw', 'gsw']) assert.ok(IT[k].n.includes('웨폰'), k); for (const k of ['sa', 'bsa', 'gsa']) assert.ok(IT[k].n.includes('아머'), k);
  assert.deepEqual(U.map(([k]) => k).sort(), ['bsa', 'bsw', 'blood', 'blue', 'calm', 'dew', 'dkey', 'fury', 'gsa', 'gsw', 'haste', 'haste2', 'ocoin', 'poly', 'rcoin', 'rcrown', 'rcuff', 'red', 'ret', 'rmedal', 'rsigil', 'rslag', 'rspore', 'sa', 'sshard', 'sw', 'tpt', 'vscale'].sort());
});
