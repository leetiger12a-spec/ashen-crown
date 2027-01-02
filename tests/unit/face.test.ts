// 222 투구 벗기
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, statSync } from 'node:fs';
import { FACES, hasFace } from '../../src/data/faces.ts'; import { ARMORS, armorGeo } from '../../src/render3d/armor3d.ts'; import { KBONES } from '../../src/render3d/knight3d.ts'; import { cleanWho } from '../../src/net/room.ts';
test('222 얼굴 모델이 있고 가벼움', () => { for (const c in FACES) { const f = `public/lab/3d/head/${c}.glb`; assert.ok(existsSync(f), f); assert.ok(statSync(f).size < 260e3, f); } assert.ok(hasFace('knight') && hasFace('lord') && hasFace('knight_f')); assert.ok(FACES.lord.band! > .2 && FACES.knight.band === undefined && FACES.knight_f.band === undefined); assert.ok(!hasFace('mage')); });
test('222 투구를 벗으면 어느 갑옷이든 머리 자리가 비고, 쓰면 그대로', () => {
  const hd = KBONES.findIndex(b => b[0] === 'head'); const top = (id: string, bare: boolean) => { const g = armorGeo(id, false, bare), P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight; let y = 0; for (let i = 0; i < P.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (I.getComponent(i, k) === hd) w += W.getComponent(i, k); if (w > .5) y = Math.max(y, P.getY(i)); } return y; };
  for (const id of ['none', ...Object.keys(ARMORS)]) { assert.ok(top(id, false) > 2.05, id); assert.ok(top(id, true) < 1.95, `${id} ${top(id, true)}`); }
});
test('222 가족에게 보내는 모습: 참일 때만 투구 벗음', () => { const k = { cls: () => true, item: () => true }, w = (bare: unknown) => cleanWho({ nick: '아빠', cls: 'knight', lv: 1, pow: 1, wep: null, arm: null, bare }, k as never)!.bare === true; assert.equal(w(true), true); assert.equal(w('x'), false); assert.equal(w(undefined), false); });
