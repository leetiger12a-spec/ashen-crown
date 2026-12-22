import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { clipOf, SKILL_ACT, skillPlan, MX_FILES } from '../../src/render3d/mx3d.ts'; import { SK } from '../../src/data/content.ts'; import { ATK } from '../../src/render/dir.ts';
const C = (n: string) => clipOf(JSON.parse(readFileSync(`public/lab/3d/motion/clips/${n}.json`, 'utf8')));
test('스킬 동작: 기사·군주·엘프 스킬마다 연결, 닿는 때가 게임 판정과 맞음(12-23)', () => {
  for (const s of SK.filter(s => s.cls !== 'mage')) {
    const a = SKILL_ACT[s.id]; assert.ok(a, s.id); assert.ok(MX_FILES.includes(a.c), a.c); const c = C(a.c), ct = (c.userData as { contact?: number }).contact, p = skillPlan(a, c.duration, ct);
    assert.ok(p.at < c.duration && p.hold > .3 && p.hold < 1.2, s.id); const reach = (p.hit * c.duration - p.at) / p.ts; assert.ok(Math.abs(reach - (a.lead ?? .16)) < .02, `${s.id} 닿기 ${reach}`);
    if (s.kind === 'melee' || s.kind === 'dash') assert.ok(Math.abs(reach - ATK.HIT) < .02, s.id);
  }
  for (const c of ['knight', 'lord'] as const) { const L = SK.filter(s => s.cls === c).map(s => SKILL_ACT[s.id].c); assert.equal(new Set(L).size, L.length, c); }
});
test('시전 동작은 스킬이 실제로 나갔을 때만(12-23)', () => { const s = readFileSync('src/game/state.ts', 'utf8'), f = s.slice(s.indexOf('export function useSkill')), i = f.indexOf('P.castT = CAST_T'); assert.ok(i > f.lastIndexOf("return no('대상이 너무 멀다.')", i) && i > 0 && f.indexOf("return no('대상이 없다.')") < i); });
