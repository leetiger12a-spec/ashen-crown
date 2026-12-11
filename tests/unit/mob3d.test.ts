import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { MD } from '../../src/data/defs.ts';
import { MOB_LOOK, lookOf, partOf } from '../../src/render3d/mob3d.ts';

test('몬스터 임시 겉모습: 모든 몬스터가 제 모습을 갖고, 서로 많이 다름', () => {
  for (const k of Object.keys(MD)) assert.ok(MOB_LOOK[k] || (MD[k].sh && MOB_LOOK[MD[k].sh!]), `${k} 겉모습 없음`);
  const sig = new Set(Object.keys(MD).map(k => { const L = lookOf(k, MD[k]); return [L.w, L.wide, L.tall, L.lean, (L.parts ?? []).join()].join('|'); }));
  assert.ok(sig.size >= 16, `서로 다른 모습 ${sig.size}가지`);
  for (const L of Object.values(MOB_LOOK)) {
    assert.ok(L.wide >= .7 && L.wide <= 1.6 && L.tall >= .4 && L.tall <= 1.2, '몸 비율 범위');
    assert.ok(L.lean >= 0 && L.lean <= .8 && L.k >= 0 && L.k <= 1, '숙임·색 범위');
  }
  assert.equal(lookOf('없는종').w, 'sword', '표에 없으면 흑기사 그대로');
});
test('몬스터 조각: 뼈 이름과 물체를 돌려줌', () => {
  for (const p of ['horns', 'ears', 'hood', 'crown', 'hump', 'spikes', 'wings', 'tail'] as const) {
    const [b, o] = partOf(p, new THREE.Color(1, 1, 1));
    assert.ok(['head', 'chest', 'hips'].includes(b)); assert.ok(o.children.length > 0, p);
  }
});
