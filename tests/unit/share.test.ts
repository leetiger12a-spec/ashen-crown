// 218 함께 사냥: 레벨 맞춤 규칙
import test from 'node:test';
import assert from 'node:assert/strict';
import { MD } from '../../src/data/defs.ts';
import { refOf } from '../../src/data/scale.ts';
test('218 레벨 맞춤: 차이가 작으면 그대로, 크면 내 레벨에 가까운 보통 몬스터를 빌림, 더 센 것을 빌려 손해 보지 않음', () => {
  const L = Object.values(MD).filter(d => !d.boss && d.hi === undefined && d.gd[1] > 0); assert.ok(L.length > 20);
  for (const d of L) for (let lv = 1; lv <= 100; lv += 3) { const k = refOf(d, lv);
    if (d.lv <= lv + 4 && d.lv >= lv - 8) { assert.equal(k, null); continue; } assert.ok(k); const r = MD[k!]; assert.ok(!r.boss && r.hi === undefined);
    if (d.lv > lv + 4) assert.ok(r.lv <= d.lv, `${d.n} ${d.lv} → ${r.n} ${r.lv} (나 ${lv})`); else assert.ok(r.lv >= d.lv, `${d.n} ${d.lv} → ${r.n} ${r.lv} (나 ${lv})`); }
});
import { FAM, famDef, famOk } from '../../src/data/scale.ts';
import { BOSS } from '../../src/data/balance.ts';
test('219 가족 레이드 보스: 어느 보스를 골라도 힘은 내 레벨에만 달림, 레벨이 오르면 약해지지 않음, 모르는 보스는 거절', () => {
  const K = Object.keys(MD).filter(famOk); assert.ok(K.length > 15); assert.ok(!famOk('zarveth')); assert.ok(!famOk('__proto__')); assert.ok(!famOk(3));
  for (let lv = 1; lv <= 260; lv += 7) { const S = K.map(k => { const d = famDef(k, lv, BOSS.atkMul); return [d.hp, Math.round(d.atk * (BOSS.atkMul[k] || 1)), d.def].join(); }); assert.equal(new Set(S).size, 1, `Lv ${lv}`); }
  let hp = 0; for (let lv = 1; lv <= 260; lv++) { const d = famDef('wyrm', lv, BOSS.atkMul); assert.equal(d.lv, lv); if (lv <= 40) assert.ok(d.hp >= hp * .8, `Lv ${lv} ${hp} → ${d.hp}`); hp = d.hp; } assert.ok(FAM.wait >= 5);
});
