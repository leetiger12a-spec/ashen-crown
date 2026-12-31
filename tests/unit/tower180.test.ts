// 200 첨탑 180층: 수호자, 되풀이 보상, 150층까지 오른 예전 저장본 이어짐
import '../sim/tshook.mjs'; import { test } from 'node:test'; import assert from 'node:assert/strict';
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), A: any = await import('../../src/game/arena.ts');
const { TOWER, TOWER_TOP, TOWER_TOP2, TOWER_TOP3, towerGold } = await import('../../src/data/balance.ts'), { MD } = await import('../../src/data/defs.ts');
let sd = 7; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
G.initProgress(); S.hooks.shop = () => { };
const KEY = 'ashen-crown-iso-v1', P = S.P;
const seed = (tower: object) => { if (A.AR.mode) A.leave(); localStorage.setItem(KEY, JSON.stringify({ cls: 'knight', lv: 250, xp: 0, hp: 9999, mp: 9999, gold: 0, wep: { id: 'arvb', e: 8, g: 2 }, arm: { id: 'hesa', e: 6, g: 2 }, inv: { red: 50, blue: 50, tpt: 9 }, gear: [], q: { i: 99, c: 0 }, kills: 0, x: 50.5, y: 20.5, tower })); S.load(); P.hp = S.maxHp(); };
/** to 층을 넘을 때까지(적 체력 1) */
const climb = (from: number | undefined, to: number) => { assert.ok(A.enterTower(from)); P.auto = true; for (let t = 0; t < 400 && A.AR.mode && (A.AR.floor < to || (A.AR.floor === to && A.AR.next <= 0)); t += .05) { for (const m of S.mons) if (m.inst && !m.dead) m.hp = 1; P.hp = S.maxHp(); S.update(.05); } if (A.AR.mode) A.leave(); };

test('200 수호자: 160 에일 · 170 우르바 · 180 헤스린, 150층까지의 수호자는 그대로', () => {
  assert.deepEqual([160, 170, 180].map(A.towerBoss), ['eil', 'urva', 'hesrin']);
  const v = A.towerBossDef(150), h = A.towerBossDef(180); assert.equal(A.towerBoss(150), 'veyra'); assert.equal(v.hp, Math.round(MD.veyra.hp * 191 / 190 * TOWER.bossHp)); assert.equal(v.atk, Math.round(MD.veyra.atk * 191 / 190));
  assert.equal(h.lv, 251); assert.ok(h.hp > MD.hesrin.hp * 1.7 && h.atk > MD.hesrin.atk * 1.2, `${h.hp} ${h.atk}`);
});
// 12-25 사용자 "10%로 줄이기": 150층까지의 수호자도 같은 규칙
test('200 되풀이: 어느 층이든 수호자를 다시 잡으면 경험치·골드가 10%, 첫 돌파는 그대로', () => {
  for (let f = 10; f <= 180; f += 10) { const a = A.towerBossDef(f), b = A.towerBossDef(f, true); assert.equal(b.hp, a.hp); assert.equal(b.atk, a.atk); assert.ok(Math.abs(b.xp / a.xp - .1) < .01 && Math.abs(b.gd[1] / a.gd[1] - .1) < .01, `${f}층`); }
  assert.equal(A.towerBossDef(150).xp, Math.round(MD.veyra.xp * 191 / 190), '첫 돌파는 전부');
  seed({ best: 150 }); A.enterTower(150); const v = S.mons.find((m: any) => m.inst && !m.dead); assert.equal(v.d.xp, A.towerBossDef(150, true).xp, '부적으로 들어간 층'); A.leave();
  seed({ best: 149 }); A.enterTower(); assert.equal(S.mons.find((m: any) => m.inst && !m.dead).d.xp, A.towerBossDef(150).xp, '처음 오른 층');
});
test('200 예전 저장본(150층, 날짜·기록 있음): 기록이 남고 151층부터 이어서 180층까지, 180층 보상 한 번', () => {
  seed({ best: 150, top: '2026-12-18', rec: 85 }); assert.equal(A.towerNext(), 151);
  climb(undefined, 180); assert.equal(P.tower.best, 180); assert.equal(P.tower.top, '2026-12-18'); assert.equal(P.tower.rec, 85); assert.ok(P.tower.top2 && P.tower.rec2! > 0);
  let g = TOWER_TOP2.gold; for (let f = 151; f <= 180; f++) g += towerGold(f); assert.ok(P.gold >= g, `골드 ${P.gold} ≥ ${g}`); assert.equal(P.inv.bsw, TOWER_TOP2.bsw + 1); assert.equal(P.inv.bsa, TOWER_TOP2.bsa + 2); assert.equal(P.inv.tpt, 9 + 6);
  assert.equal(A.towerNext(), 181, '244 부터는 181층으로 이어짐'); const s = P.inv.bsw; climb(180, 180); assert.equal(P.inv.bsw, s, '두 번째는 주문서 없음');
  S.save(); S.load(); assert.equal(P.tower.best, 180); assert.ok(P.tower.top2);
});
test('200 예전 저장본(150층, 날짜 없음): 부적으로 150층을 다시 오르면 150층 보상을 한 번 받고 151층으로 이어짐', () => {
  seed({ best: 150 }); climb(150, 150); assert.ok(P.tower.top && P.tower.rec > 0); assert.ok(P.gold >= TOWER_TOP.gold); assert.equal(P.inv.bsw, TOWER_TOP.bsw); assert.ok(!P.tower.top2); assert.equal(A.towerNext(), 151);
});
test('244 181~210층: 고레벨 사냥터 식구가 층 레벨로 나오고 내 레벨에 흔들리지 않음, 수호자 셋, 층마다 세짐', () => {
  assert.deepEqual([190, 200, 210].map(A.towerBoss), ['zarveth', 'ordion', 'chronov']); const at = (lv: number) => { P.lv = lv; S.hiSync(); return [190, 200, 210].map(f => { const d = A.towerBossDef(f); return [d.lv, d.hp, d.atk, d.def, d.xp]; }); }; assert.deepEqual(at(300), at(640));
  const b = at(500); assert.ok(b[0][1] < b[1][1] && b[1][1] < b[2][1] && b[0][2] < b[1][2] && b[1][2] < b[2][2]); assert.ok(A.towerBossDef(190).hp > A.towerBossDef(180).hp);
  seed({ best: 180 }); let was = 0; for (const f of [181, 187, 194, 199, 206, 209]) { P.tower.best = f - 1; A.enterTower(); const L = S.mons.filter((m: any) => m.inst && !m.dead); assert.equal(L.length, 4); assert.ok(L.every((m: any) => MD[m.key].hi !== undefined && m.d.lv === A.AR.lv), `${f}`); const h = L.reduce((a: number, m: any) => a + m.d.hp * m.d.def, 0); assert.ok(h > was, `${f}층`); was = h; A.leave(); }
});
test('244 180층까지 오른 저장본(날짜·기록 있음): 181층부터 이어 210층까지, 정상 보상 한 번, 예전 기록은 그대로', () => {
  seed({ best: 180, top: '2026-12-18', rec: 85, top2: '2026-12-26', rec2: 44 }); assert.equal(A.towerNext(), 181); P.lv = 640; /* 낮은 레벨이면 200층 위의 한 방에 쓰러질 때가 있음 */ climb(undefined, 210); assert.equal(P.tower.best, 210); assert.deepEqual([P.tower.top, P.tower.rec, P.tower.top2, P.tower.rec2], ['2026-12-18', 85, '2026-12-26', 44]); assert.ok(P.tower.top3 && P.tower.rec3! > 0);
  let g = TOWER_TOP3.gold; for (let f = 181; f <= 210; f++) g += towerGold(f); assert.ok(P.gold >= g, `${P.gold} ≥ ${g}`); assert.equal(P.inv.bsw + P.inv.bsa, TOWER_TOP3.bsw + TOWER_TOP3.bsa + 3); assert.equal(A.enterTower(), false, '더 오를 층이 없음'); const s = P.inv.bsw; climb(210, 210); assert.equal(P.inv.bsw, s, '두 번째는 주문서 없음'); S.save(); S.load(); assert.ok(P.tower.top3);
});
