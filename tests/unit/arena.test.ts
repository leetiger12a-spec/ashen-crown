// 04 반복 콘텐츠: 첨탑·균열 공식과 도전 전장 지도
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TOWER, RIFT, towerLv, towerGold, towerScroll, riftReward, riftPar, huntXpMin, huntGoldMin } from '../../src/data/balance.ts';
import { ARENA, G3, G4, W, zoneAt, worldOf, blocked, findPath, torches } from '../../src/world/map.ts';

test('첨탑: 층 레벨 1층 4 · 10층 16 · 20층 28 · 30층 41, 보상 = 사냥 2분어치 골드', () => {
  assert.deepEqual([1, 10, 20, 30].map(towerLv), [4, 16, 28, 41]);
  for (const f of [1, 15, 30]) assert.equal(towerGold(f), Math.round(huntGoldMin(towerLv(f)) * 2));
  const sc = Array.from({ length: TOWER.floors }, (_, i) => towerScroll(i + 1)).filter(Boolean);
  assert.deepEqual(sc, ['sw', 'sa', 'sw', 'sa', 'sw', 'sa', 'bsw', 'bsa', 'bsw', 'bsa', 'bsa', 'bsw', 'bsa', 'bsw', 'bsa', 'bsw', 'bsa', 'bsw', 'bsa', 'bsw', 'bsa', 'bsw', 'bsa', 'bsw', 'bsa', 'bsw'], '5층마다 무기·갑옷 번갈아, 35층부터 축복(18), 51층부터는 10층마다(70)');
  assert.equal(towerLv(150), 191, '150층 = 적 Lv 191 (92)');
  assert.equal(TOWER.floors, 210); assert.deepEqual([151, 160, 170, 180].map(towerLv), [193, 211, 231, 251], '151층부터는 층마다 2레벨, 180층 = 23장 끝(200)'); assert.deepEqual([181, 190, 200, 210].map(towerLv), [264, 381, 511, 641], '181층부터는 층마다 13레벨(244)');
  for (let f = 2; f <= TOWER.floors; f++) assert.ok(towerLv(f) > towerLv(f - 1), `${f}층`);
});

test('균열: 처치 비율만큼 보상, 기준 이상이면 사냥 5분어치에서 멈춤', () => {
  const full = riftReward(30, riftPar(30)), half = riftReward(30, riftPar(30) / 2), over = riftReward(30, riftPar(30) * 3);
  assert.equal(full.xp, Math.round(huntXpMin(30) * RIFT.rewMin)); assert.equal(full.gold, Math.round(huntGoldMin(30) * RIFT.rewMin));
  assert.deepEqual(over, full); assert.ok(Math.abs(half.xp - full.xp / 2) <= 1);
  assert.deepEqual(riftReward(30, 0), { xp: 0, gold: 0 });
  // 하루 최대(2회) = 사냥 10분어치
  assert.equal(RIFT.perDay * RIFT.rewMin, 10);
});

test('도전 전장: 구역 8·세계 3, 입장 지점에서 방 전체로 갈 수 있고 횃불 4개', () => {
  assert.equal(G4, 200); assert.equal(zoneAt(ARENA.x, ARENA.y), 8); assert.equal(worldOf(ARENA.y), 3); assert.equal(worldOf(G3 - 1), 2);
  const ex = Math.floor(ARENA.x), ey = Math.floor(ARENA.y + ARENA.ry - 1.6);
  let open = 0, reach = 0;
  for (let y = G3; y < G4; y++) for (let x = 0; x < W; x++) if (!blocked(x, y)) { open++; if (findPath(ex, ey, x, y)) reach++; }
  assert.ok(open >= 150 && open <= 260, `열린 칸 ${open}`);
  assert.equal(reach, open, '모든 칸이 이어짐');
  assert.equal(torches.filter(t => t.y >= G3 && t.y < G4).length, 4);
});

test('균열 기준 처치 수: 시뮬 평균의 80% 이하', () => {
  // 4차 시뮬(공격 ×0.6, 동시 4) 직업 평균 처치: Lv16 28.8 · Lv28 20 · Lv40 16.5
  for (const [lv, avg] of [[16, 28.8], [28, 20], [40, 16.5]]) assert.ok(riftPar(lv) <= avg * .8, `Lv${lv} ${riftPar(lv)}`);
  assert.ok(riftPar(60) >= 10);
});

test('68 봉화 보스: 12·20·22시부터 60분 열림, 시각 키는 날짜+시, 닫혀 있으면 다음 시각', async () => {
  const { BEACON, beaconAt } = await import('../../src/data/balance.ts');
  const at = (h: number, m: number) => beaconAt(new Date(2026, 11, 17, h, m));
  assert.deepEqual(BEACON.hours, [12, 20, 22]);
  assert.deepEqual(at(12, 0), { open: true, key: '2026-12-17-12', left: 60, next: 20 });
  assert.equal(at(12, 59).left, 1); assert.equal(at(13, 0).open, false); assert.equal(at(13, 0).next, 20);
  assert.equal(at(20, 30).key, '2026-12-17-20'); assert.equal(at(22, 45).key, '2026-12-17-22');
  assert.deepEqual(at(23, 10), { open: false, key: '', left: 0, next: 12 }, '마지막 봉화 뒤엔 다음 날 12시');
  assert.equal(at(9, 0).next, 12);
  // 하드 모드(+5·×2.2·360초)보다 가볍고 레이드(+6·×3·600초)보다 짧은 판
  assert.ok(BEACON.hp < 2.2 && BEACON.time <= 300 && BEACON.lv < 6);
});

test('69 황혼 사냥터: 하루 30분, 처치 보상 2배 — 균열 하루 최대(사냥 10분어치)보다 크고 하루 사냥의 일부', async () => {
  const { DUSK, RIFT } = await import('../../src/data/balance.ts');
  assert.equal(DUSK.min, 30); assert.equal(DUSK.xp, 2); assert.equal(DUSK.gold, 2);
  assert.ok(DUSK.alive > RIFT.alive, '균열(4마리)보다 넓게 사냥');
});

test('71 스타라이트 스크롤: 성공하면 +1 50% · +2 35% · +3 15%, 제작·레이드 상점에 있음', async () => {
  const { ENCH, starRoll, SALV, RSHOP } = await import('../../src/data/balance.ts');
  assert.deepEqual([0, .49, .5, .84, .85, .999].map(r => starRoll(r)), [1, 1, 2, 2, 3, 3]);
  assert.ok(Math.abs(ENCH.star.reduce((a, b) => a + b, 0) - 1) < 1e-9);
  assert.ok(SALV.craft.gsw.dust > SALV.craft.bsw.dust && SALV.craft.gsa.gold > SALV.craft.bsa.gold, '축복보다 비쌈');
  assert.ok(RSHOP.some(r => r.id === 'gsw') && RSHOP.some(r => r.id === 'gsa'));
});

test('72·77·83·91·99 마법인형: 레벨 순서 · 5단계 효과 · 단계마다 값이 오름', async () => {
  const { DOLLS, DOLL, dollCost, dollBonus } = await import('../../src/data/balance.ts');
  assert.deepEqual(DOLLS.map(d => d.lv), [20, 45, 70, 110, 140, 165, 180, 195, 205, 215, 225, 235, 245]);
  assert.deepEqual(dollBonus('ember', DOLL.max), { atk: .1, def: 0, hp: 0 });
  assert.deepEqual(dollBonus('', 3), { atk: 0, def: 0, hp: 0 }); assert.deepEqual(dollBonus('frost', 0), { atk: 0, def: 0, hp: 0 });
  for (let i = 0; i < DOLLS.length; i++) for (let l = 1; l < DOLL.max; l++) assert.ok(dollCost(i, l) > dollCost(i, l - 1));
  assert.ok(dollCost(3, 0) > dollCost(0, 4), '높은 인형이 더 비쌈');
});

test('73 변신: 모습 10종 레벨 순서 · 몬스터가 있음 · 배율 범위', async () => {
  const { FORMS, FORM, formOf } = await import('../../src/data/balance.ts');
  const { MD } = await import('../../src/data/defs.ts');
  assert.deepEqual(FORMS.map(f => f.lv), [15, 30, 55, 85, 117, 140, 165, 180, 195, 205, 215, 225, 235, 245, 300, 350, 400, 450, 500, 550, 600]); assert.equal(FORM.time, 1800);
  for (const f of FORMS) { assert.ok(MD[f.mon] && !MD[f.mon].boss, f.mon); for (const k of ['mv', 'as', 'atk', 'def', 'hp'] as const) assert.ok(f[k] >= .9 && f[k] <= (f.lv >= 300 ? k === 'mv' ? 1.5 : k === 'as' ? 1.4 : 1.3 : k === 'mv' ? 1.35 : 1.25), `${f.id}.${k}`); }   // 201 상한: 높은 변신일수록 혜택이 커지게 올리며 이동 1.2→1.35, 나머지 1.2→1.25
  for (let i = 1; i < FORMS.length; i++) for (const k of ['mv', 'as', 'atk', 'def', 'hp'] as const) assert.ok(FORMS[i][k] >= FORMS[i - 1][k], `${FORMS[i].id}.${k} 앞 변신보다 낮음`);
  const { josa } = await import('../../src/data/josa.ts'), names = FORMS.map(f => f.n); assert.equal(new Set(names).size, 21); for (const n of names) assert.ok(n.length <= 10 && !/모습|기사$/.test(n) && !Object.values(MD).some(m => m.n.includes(n) || n.includes(m.n)), n);   // 201 이름: 서로 다르고 몬스터·보스 이름과 안 겹침
  assert.deepEqual(['아스트랄 레인저', '섀도우 팽', '아크엔젤'].map(n => josa(n, '으로')), ['아스트랄 레인저로', '섀도우 팽으로', '아크엔젤로']); assert.deepEqual([josa('썬더 워로드', '은'), josa('프로스트 타이탄', '은')], ['썬더 워로드는', '프로스트 타이탄은']);
  assert.equal(formOf('giant')?.mon, 'yeti'); assert.equal(formOf('x'), undefined);
});

test('227 직업별 변신: 21종을 한 직업에만 · 네 직업이 같은 레벨에 같은 힘(예전 표와 같음) · 지난 모습은 약함', async () => {
  const { FORMS, FORM_SET, formsFor } = await import('../../src/data/balance.ts'), { CLS } = await import('../../src/data/content.ts'), K = ['mv', 'as', 'atk', 'def', 'hp'] as const;
  assert.deepEqual(Object.keys(FORM_SET).sort(), Object.keys(CLS).sort()); assert.deepEqual(Object.values(FORM_SET).flat().map(x => x[1]).sort(), FORMS.map(f => f.id).sort());
  for (const [c, L] of Object.entries(FORM_SET)) { assert.equal(L[0][0], 15); assert.equal(L.at(-1)![0], 600); for (let i = 1; i < L.length; i++) assert.ok(L[i][0] > L[i - 1][0]);
    for (let lv = 15; lv <= 650; lv++) { const F = formsFor(c, lv), my = F.filter(f => f.lv <= lv), top = my.at(-1)!, old = FORMS.filter(f => f.lv <= lv).at(-1)!; for (const k of K) { assert.equal(top[k], old[k], `${c} ${lv} ${k}`); for (let i = 1; i < F.length; i++) assert.ok(F[i][k] >= F[i - 1][k], `${c} ${lv} ${F[i].id}.${k}`); } } }
});

test('80 지역 배경 효과음: 구역마다 하나 · 종류는 6가지 · 마을은 마을 소리 · 물·불 구역', async () => {
  const { AMB, AMB_NAMES, ambOf } = await import('../../src/audio/amb.ts');
  const { ZN } = await import('../../src/data/defs.ts');
  assert.equal(AMB.length, ZN.length, '구역 수와 같음');
  for (const c of AMB) assert.ok(AMB_NAMES[c], c);
  assert.equal(ambOf(0), 't'); assert.equal(ambOf(6), 'w'); assert.equal(ambOf(4), 'F'); assert.equal(ambOf(5), 'c'); assert.equal(ambOf(99), 'W');
});
