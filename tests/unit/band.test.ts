// 179 용병단: 표·저장본·몸(깨진 점 없음)·깃발·효과
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { MERCS, BAND, DYES, EMBLEMS, fixBand, newBand, mercGrow } from '../../src/data/band.ts';
import { MERC_BODY, mercGeo, flagGeo } from '../../src/render3d/merc3d.ts';
import { mercFx } from '../../src/render3d/mercfx3d.ts';
import { Fx3D } from '../../src/render3d/fx3d.ts';

test('179 단원 여섯: 이야기 다섯 쪽, 처음 셋은 바로 합류, 몸이 모두 있음', () => {
  assert.equal(MERCS.length, 6); assert.equal(MERCS.filter(m => m.win === 0).length, 3);
  for (const m of MERCS) { assert.equal(m.story.length, BAND.max, m.id); assert.ok(MERC_BODY[m.id], m.id); }
  assert.equal(BAND.seal.length, BAND.max - 1); assert.equal(BAND.gold.length, BAND.max - 1);
});
test('179 셋을 데려가도 주인보다 세지 않음: 초당 피해 합이 주인 공격력의 60% 아래(1등급), 5등급은 100% 아래', () => {
  const dps = MERCS.map(m => m.dmg / m.cd).sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0);
  assert.ok(dps < .6, String(dps)); assert.ok(dps * mercGrow(BAND.max) < 1);
});
test('179 저장본 바로잡기: 없는 사람·아직 합류 안 한 사람·범위 밖 값', () => {
  assert.deepEqual(fixBand(null), newBand());
  const b = fixBand({ g: { ien: 99, x: 3 } as never, p: ['ien', 'ien', 'nir', 'ghost', 'aris'] as never, seal: -4, win: 3, em: 77, dye: -1 });
  assert.equal(b.g.ien, BAND.max); assert.equal('x' in b.g, false); assert.deepEqual(b.p, ['ien', 'aris']); assert.equal(b.seal, 0); assert.equal(b.em, EMBLEMS.length - 1); assert.equal(b.dye, 0);
});
test('179 몸과 깃발: 깨진 점 없음, 뼈 묶음 합 1, 세모 수 한도', () => {
  const ok = (g: THREE.BufferGeometry, n: string, max: number) => { for (const v of g.attributes.position.array) if (!Number.isFinite(v)) assert.fail(n + ' NaN'); assert.ok(g.index!.count / 3 < max, `${n} ${g.index!.count / 3}`); };
  for (const m of MERCS) { const g = mercGeo(m.id, 1), w = g.attributes.skinWeight; ok(g, m.id, 60000); for (let i = 0; i < w.count; i++) { const s = w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i); if (Math.abs(s - 1) > .02) assert.fail(`${m.id} 뼈 묶음 ${s}`); } }
  for (let e = 0; e < EMBLEMS.length; e++) ok(flagGeo(e, e % DYES.length), '깃발 ' + e, 20000);
});
test('179 공격·기술 효과: 여섯 모두 보이고 4초 안에 사라짐', () => {
  void mercFx; for (const m of MERCS) for (const how of ['atk', 'sk'] as const) {
    const fx = new Fx3D(new THREE.Scene()); fx.handle({ k: 'merc', x: 4, y: 4, tx: 6, ty: 5, v: m.id, how, r: 2 }); let seen = 0;
    for (let i = 0; i < 40; i++) { fx.update(1 / 60, []); const a = fx.active(); seen = Math.max(seen, a.parts + a.rings + a.shapes); } assert.ok(seen > 0, m.id + how);
    for (let i = 0; i < 240; i++) fx.update(1 / 60, []); const a = fx.active(); assert.equal(a.parts + a.rings + a.later + a.shapes, 0, m.id + how);
  }
});
