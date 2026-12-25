// 변신 전용 몸(200): 구운 파일이 코드와 같은 판, 면 수·용량 한도, 몬스터 몸은 그대로, 서로 다른 윤곽, 동작에 빈 값 없음
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, statSync } from 'node:fs';
import * as THREE from 'three';
import '../../src/render3d/wing3d.ts'; import '../../src/render3d/sprite3d.ts'; import '../../src/render3d/scorp3d.ts'; import '../../src/render3d/wyrm3d.ts'; import '../../src/render3d/vargos3d.ts';   // 뼈 이름이 겹치면 여기서 멈춤
import { formStamp } from '../../tools/art/k3d/forms.ts';
import { FORM_FLESH, fleshPut, unpack, type FormFlesh } from '../../src/render3d/flesh3d.ts';
import { BODIES, FORM_BODY, formModel } from '../../src/render3d/formbody3d.ts';
import { mobModel } from '../../src/render3d/models3d.ts';
import { FORMS } from '../../src/data/balance.ts'; import { MD } from '../../src/data/defs.ts';
const ids = Object.keys(FORM_FLESH) as FormFlesh[], file = (id: string, l: boolean) => `src/assets/forms/${id}_${l ? 'l' : 'h'}.bin`;
for (const id of ids) for (const l of [true, false]) fleshPut(id, l, readFileSync(file(id, l)));
test('몸 코드를 고쳤으면 다시 구웠음(node tools/art/k3d/forms.ts)', () => assert.equal(readFileSync('src/assets/forms/stamp.txt', 'utf8').trim(), formStamp()));
test('면 수·용량 한도, 값이 온전함', () => { for (const id of ids) for (const l of [true, false]) { const g = unpack(readFileSync(file(id, l))), n = g.index!.count / 3, sz = statSync(file(id, l)).size; assert.ok(l ? n < 50000 && sz < 26e4 : n < 200000 && sz < 9e5, `${id} ${l} 면 ${n} 용량 ${sz}`); for (const k of Object.keys(g.attributes)) assert.ok(Array.from(g.attributes[k].array).every(Number.isFinite), `${id} ${k}`); } });
test('전용 몸은 변신에만: 같은 이름의 몬스터는 예전 몸', () => { const M = MD as unknown as Record<string, { sh?: string }>; for (const [k, b] of Object.entries(FORM_BODY)) { assert.ok(FORMS.some(f => f.mon === k), k); assert.equal(formModel(k, M[k], 'x'), b); assert.equal(mobModel(k, M[k], 'x'), 'dknight2'); } assert.equal(new Set(Object.values(FORM_BODY)).size, Object.keys(FORM_BODY).length); });
test('윤곽이 서로 다름: 앞에서 본 그림자가 겹치는 정도 65% 아래(예전 기사 아홉은 거의 100%)', () => {
  const N = 48, sil = (id: FormFlesh) => { const g = BODIES[id].geo(false), P = g.attributes.position, I = g.index!.array, s = new Set<number>(), k = BODIES[id].k; for (let i = 0; i < I.length; i += 3) for (let a = 0; a < 5; a++) { const u = a / 5, v = (a * .37) % (1 - u + 1e-6), w = 1 - u - v, x = u * P.getX(I[i]) + v * P.getX(I[i + 1]) + w * P.getX(I[i + 2]), y = u * P.getY(I[i]) + v * P.getY(I[i + 1]) + w * P.getY(I[i + 2]); s.add(Math.floor((x * k / 4.4 + .5) * N) * 100 + Math.floor(y * k / 4.4 * N)); } return s; };
  const S = ids.map(sil); for (let i = 0; i < S.length; i++) for (let j = 0; j < i; j++) { const both = [...S[i]].filter(x => S[j].has(x)).length, q = both / (S[i].size + S[j].size - both); assert.ok(q < .65, `${ids[i]} ${ids[j]} ${q.toFixed(2)}`); }
});
test('코드로 만든 동작: 값이 온전하고 시작과 끝이 이어짐', () => { for (const id of ids) { const R = BODIES[id].own?.(); if (R) for (const [k, c] of Object.entries(R)) for (const t of c.tracks) { assert.ok(Array.from(t.values).every(Number.isFinite), `${k} ${t.name}`); if (k !== 'die' && !t.name.startsWith('shalo')) { const n = t.values.length, z = n / t.times.length; for (let i = 0; i < z; i++) assert.ok(Math.abs(t.values[i] - t.values[n - z + i]) < .02, `${id} ${k} ${t.name}`); } } const m = BODIES[id].move; if (m) for (const k of ['idle', 'walk', 'run', 'atk']) { const a = m(k)(0), b = m(k)(1); for (const n of BODIES[id].bones!) for (let i = 0; i < 3; i++) assert.ok(Math.abs((a[n]?.[i] ?? 0) - (b[n]?.[i] ?? 0)) < .03, `${id} ${k} ${n}`); } } void THREE; });
