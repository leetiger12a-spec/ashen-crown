// 204 몬스터·보스·마을 사람 이름을 외국식으로(사용자 12-25). 옛 이름이 남거나, 같은 이름이 둘이거나, 조사가 어긋나지 않게 지킴
import '../sim/tshook.mjs'; import { test } from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { OLD_NAMES } from '../fixtures/oldnames.ts';
const { MD } = await import('../../src/data/defs.ts'), { DEPTH, FORMS } = await import('../../src/data/balance.ts'), { QUESTS } = await import('../../src/data/content.ts'), { josa } = await import('../../src/data/josa.ts');
const { DEPTHS } = await import('../../src/world/depths.ts'), { folk } = await import('../../src/world/map.ts'), { SG } = await import('../../src/data/siege.ts');
const walk = (d: string): string[] => readdirSync(d).flatMap(f => { const p = `${d}/${f}`; return statSync(p).isDirectory() ? walk(p) : [p]; });
const noCom = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/ .*$/gm, '$1');
const SRC = walk('src').filter(f => f.endsWith('.ts')).map(f => [f, noCom(readFileSync(f, 'utf8'))] as const);
const mobs = Object.values(MD).map((d: any) => d.n), look = Object.values(DEPTH.look).map((d: any) => d.n), lord = Object.values(DEPTH.boss).map((d: any) => d.n), keys = DEPTHS.map((d: any) => d.elite.n), men = Object.values(SG.man).map((d: any) => d.n), town = folk.map((f: any) => f.n);
const ALL: string[] = [...mobs, ...look, ...lord, ...keys, ...men, ...town];

test('204 화면 글에 옛 이름이 없음', () => {
  assert.ok(OLD_NAMES.length > 190 && SRC.length > 60); const left: string[] = [];
  for (const [f, s] of SRC) for (const o of OLD_NAMES) for (let i = s.indexOf(o); i >= 0; i = s.indexOf(o, i + 1)) {
    if (f === 'src/data/balance.ts' && s.slice(i + o.length).startsWith(' 모습')) continue;   // 변신 이름은 따로 정함(FORMS)
    left.push(`${f}: ${s.slice(Math.max(0, i - 12), i + o.length + 8).replace(/\n/g, ' ')}`);
  }
  assert.deepEqual(left, []);
});
test('204 이름이 서로 다르고, 변신 이름과도 겹치지 않고, 이름표에 들어갈 길이', () => {
  assert.deepEqual(ALL.filter((n, i) => ALL.indexOf(n) !== i), []);
  const F = new Set(FORMS.map((f: any) => f.n.replace(/ 모습$/, ''))); assert.deepEqual(ALL.filter(n => F.has(n)), []);
  for (const n of ALL) assert.ok(n.length <= 13 && n.split(' ').length <= 4, `${n} ${n.length}자`);
});
test('204 처치 퀘스트 글은 몬스터 이름을 그대로 부름', () => {
  for (const q of QUESTS) if (q.k === 'kill') assert.ok(q.d.endsWith(`${MD[q.t!].n} 처치`), q.d);
  assert.ok(QUESTS.some((q: any) => q.k === 'talk' && q.d.includes('머천트 휴고')));
});
test('204 이름 뒤의 조사가 받침에 맞음', () => {
  assert.deepEqual([josa('모르반', '이'), josa('아샤라', '이'), josa('블러드 구울', '을'), josa('폴른 가드', '을'), josa('그레이 울프', '은'), josa('휴고', '과')], ['모르반이', '아샤라가', '블러드 구울을', '폴른 가드를', '그레이 울프는', '휴고와']);
  const bad: string[] = [], N = [...ALL, '머천트 휴고', '머천트 네브', '밴딧 캡틴', '키마스터', '하이 프리스트 오르벤', '아이언 로드 하르켄', '마운틴 드래곤 바르고스'];
  for (const [f, s] of SRC) for (const n of N) for (const m of s.matchAll(new RegExp(`${n}(이|가|을|를|은|는|과|와)(?=[ .,!…'\`<])`, 'g'))) {
    const pair = ({ 이: '이', 가: '이', 을: '을', 를: '을', 은: '은', 는: '은', 과: '과', 와: '과' } as const)[m[1] as '이']; if (josa(n, pair) !== m[0]) bad.push(`${f}: ${m[0]}`);
  }
  assert.deepEqual(bad, []);
});
