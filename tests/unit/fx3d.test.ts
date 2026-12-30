// 실시간 3D 효과·낮밤: 게임 효과 종류마다 3D 에서 무언가 보이고(알갱이·고리), 3초 안에 다 사라지는지. 투사체 표시. 낮밤 단계.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Fx3D, FX_KINDS } from '../../src/render3d/fx3d.ts';
import { dayPhase } from '../../src/render3d/daynight.ts';

const sample: Record<string, object> = {
  num: { s: '12', c: '#fff' }, hit: { c: '#ffffff', big: true }, die: { c: '#88aa66' }, enchant: { ok: true }, soul: { v: 'g', how: 'grow' }, merc: { v: 'kazel', how: 'sk', tx: 11, ty: 11 }, slash: { dir: 1 }, vargos: { v: 'crack', dir: 1 }, siege: { v: 'gate', tx: 11, ty: 11 },
  area: { r: 2.5, st: 'meteor' }, warn: { r: 2, t: .8, c: '#ff4040' }, zap: { c: '#c8a0ff' }, skill: { id: 'judge', tx: 11, ty: 11 }, fskill: { id: 'cosmic', r: 4, t: .5 }, trait: { id: 'sweep', tx: 11, ty: 11, r: 2.3 },
};

test('효과 종류마다 3D 에서 보이고 3초 안에 사라짐', () => {
  for (const k of FX_KINDS) {
    if (k === 'num' || k === 'flash') continue;   // 숫자는 글자층, flash 는 화면 전체(main.ts)
    const fx = new Fx3D(new THREE.Scene());
    fx.handle({ k, x: 10, y: 10, ...sample[k] } as never);
    let seen = 0; for (let i = 0; i < 12; i++) { fx.update(1 / 60, []); const a = fx.active(); seen = Math.max(seen, a.parts + a.rings + a.shapes); }
    assert.ok(seen > 0, `${k}: 아무것도 안 보임`);
    for (let i = 0; i < 180; i++) fx.update(1 / 60, []);
    const a = fx.active(); assert.equal(a.parts + a.rings + a.later + a.shapes, 0, `${k}: 3초 뒤에도 남음`);
  }
});

test('area(화살비·운석) 은 시간차로 터짐', () => {
  for (const st of ['rain', 'meteor']) {
    const fx = new Fx3D(new THREE.Scene()); fx.handle({ k: 'area', x: 0, y: 0, r: 2, st } as never);
    fx.update(.01, []); assert.ok(fx.active().later > 0, st);
  }
});

test('투사체는 화면에 보이고 없어지면 숨음', () => {
  const fx = new Fx3D(new THREE.Scene());
  fx.update(1 / 60, [{ x: 1, y: 1, z: 40, t: 0, pk: 'fire' }, { x: 2, y: 2, z: 34, vx: 1, vy: 0, t: 0, pk: 'arrow' }, { x: 3, y: 3, z: 40, vx: 0, vy: 1, t: 0, enemy: true }]);
  assert.equal(fx.active().proj, 3);
  fx.update(1 / 60, []); assert.equal(fx.active().proj, 0);
});

test('낮밤: 2D 와 같은 240초 주기(낮 0, 한밤 1)', () => {
  assert.equal(dayPhase(60).night, 0);
  assert.equal(dayPhase(180).night, 1);
  assert.equal(dayPhase(240 + 60).night, 0);
  const dusk = dayPhase(240 * .59).night; assert.ok(dusk > 0 && dusk < 1);
});

test('게임이 넣는 효과 종류는 모두 3D 가 알고, 3D 화면이 대기열을 비움', async () => {
  const { readFileSync } = await import('node:fs');
  const st = readFileSync(new URL('../../src/game/state.ts', import.meta.url), 'utf8');
  const kinds = new Set([...st.matchAll(/fx\.push\(\{ k: '(\w+)'/g)].map(m => m[1]));
  assert.ok(kinds.size >= 10, `효과 종류 ${kinds.size}`);
  for (const k of kinds) assert.ok((FX_KINDS as readonly string[]).includes(k), `3D 가 모르는 효과: ${k}`);
  const sc = readFileSync(new URL('../../src/render3d/scene3d.ts', import.meta.url), 'utf8');
  const up = sc.slice(sc.indexOf('  update(dt: number)'), sc.indexOf('  update(dt: number)') + 600);
  assert.match(up, /for \(const f of fx\) this\.handleFx\(f\); fx\.length = 0;/, 'scene3d update 에서 fx 대기열 처리');
});

test('효과 모양: 돌려 쓰는 칸을 넘겨도 안전하고, 낮은 화질은 조각이 적음, 다 사라지면 안 그림', async () => {
  const { Shapes } = await import('../../src/render3d/fxshape3d.ts');
  const n = (k: number) => { const s = new Shapes(new THREE.Scene()); s.k = k; s.spray('spark', 0, 1, 0, 40, 0xffffff, { life: 1 }); return s.live(); }; assert.ok(n(.5) < n(1) * .6 + 1);
  const sc = new THREE.Scene(), s = new Shapes(sc); for (let i = 0; i < 100; i++) s.spray('fire', 0, 1, 0, 14, 0xff7a2a, { life: .5 }); s.update(.01); assert.ok(s.live() <= 420); assert.equal(sc.children.filter(o => o.visible).length, 1);
  s.update(2); assert.equal(s.live(), 0); assert.ok(sc.children.every(o => !o.visible));
});
