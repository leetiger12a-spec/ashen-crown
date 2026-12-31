import test from 'node:test';
import assert from 'node:assert/strict';
import { PETS } from '../../src/data/pets.ts'; import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { MD } from '../../src/data/defs.ts';
import { HI_FLESH, fleshPut, unpack, type HiFlesh } from '../../src/render3d/flesh3d.ts';
import { BODIES, bodyBase, bodyGeo } from '../../src/render3d/formbody3d.ts';
import { CODED, mobModel } from '../../src/render3d/models3d.ts';
import { hiStamp } from '../../tools/art/k3d/hiforms.ts';
// 208 고레벨 사냥터 몬스터 여섯·보스 셋의 몸
const ids = Object.keys(HI_FLESH) as HiFlesh[], file = (id: string, l: boolean) => `src/assets/hi/${id}_${l ? 'l' : 'h'}.bin`;
const steeds = ids.filter(i => i.startsWith('horse')), pets = PETS.map(p => p.body as HiFlesh).filter(i => ids.includes(i)), roam = ['lootmimic', 'peddler', 'fallstar'] as HiFlesh[], mobs = ids.filter(i => !steeds.includes(i) && !pets.includes(i) && !roam.includes(i));   // 248 탈것 넷, 255 동료 셋, 258 들판의 셋은 사냥터 몬스터가 아님
for (const id of ids) for (const l of [true, false]) fleshPut(id, l, readFileSync(file(id, l)));
test('몸 코드를 고쳤으면 다시 구웠음(node tools/art/k3d/hiforms.ts)', () => assert.equal(readFileSync('src/assets/hi/stamp.txt', 'utf8').trim(), hiStamp()));
test('고레벨 몬스터 열일곱(208 아홉, 243 넷, 256 넷)은 저마다 새 몸(다른 종의 몸을 빌리지 않음)', () => {
  const L = Object.entries(MD).filter(([, d]) => d.hi !== undefined), mids = L.map(([k, d]) => mobModel(k, d, '없음')); assert.equal(L.length, 17); assert.deepEqual([...mids].sort(), [...mobs].sort()); for (const id of ids) assert.ok(id in CODED, `${id}: CODED 에 없으면 화면은 예비 몸으로 그림`);
  for (const [k, d] of Object.entries(MD)) if (d.hi === undefined) assert.ok(!(ids as string[]).includes(mobModel(k, d, '없음')), k);
});
test('파일 크기와 면 수', () => { for (const id of ids) for (const l of [true, false]) { assert.ok(existsSync(file(id, l))); const b = readFileSync(file(id, l)), n = unpack(b).index!.count / 3; assert.ok(n < (l ? 40000 : 140000), `${id} ${n}면`); assert.ok(b.length < (l ? 220 : 700) * 1024, `${id} ${b.length}`); } });
test('겉모습이 서로 다름: 색을 빼고 그림자만 견줌', () => {
  const N = 40, sil = (id: HiFlesh, ax: number) => { const P = bodyGeo(id, false).attributes.position.array, s = new Set<number>(); for (let i = 0; i < P.length; i += 3) { const x = Math.floor((P[i + ax] + 2.5) / 5 * N), y = Math.floor(P[i + 1] / 3.6 * N); if (x >= 0 && x < N && y >= 0 && y < N) s.add(y * N + x); } return s; };
  const S = mobs.map(id => [sil(id, 0), sil(id, 2)]); for (let a = 0; a < mobs.length; a++) for (let b = 0; b < a; b++) { const io = [0, 1].map(k => { const A = S[a][k], B = S[b][k]; let n = 0; for (const v of A) if (B.has(v)) n++; return n / (A.size + B.size - n); }); assert.ok(Math.min(...io) < .6, `${mobs[a]}·${mobs[b]} ${io.map(v => v.toFixed(2))}`); }
});
test('동작: 값이 온전하고, 쉬기·걷기·달리기는 끝과 처음이 이어지며, 맞는 순간이 동작 안에 있음', () => {
  for (const id of ids) { const R = BODIES[id].own!(); for (const [k, c] of Object.entries(R)) { for (const t of c.tracks) { assert.ok(Array.from(t.values).every(Number.isFinite), `${id} ${k} ${t.name}`); if ((k !== 'idle' && k !== 'walk' && k !== 'run') || /^(mno|zvc|oe[123]|agr|ags)\./.test(t.name)) continue; /* 똑같은 살이 되풀이되는 고리는 한 살만큼만 돎 */ const s = t.getValueSize(), n = t.values.length, d = Math.hypot(...Array.from({ length: s }, (_, i) => t.values[i] - t.values[n - s + i])), e = Math.hypot(...Array.from({ length: s }, (_, i) => t.values[i] + t.values[n - s + i])); assert.ok(Math.min(d, s === 4 ? e : 9) < .02, `${id} ${k} ${t.name} ${d}`); }
      if (k === 'atk') assert.ok(c.userData.raise < c.userData.contact && c.userData.contact < .7, id); } }
});
test('땅을 딛는 몸은 걸을 때 발이 땅에 붙어 있음', () => {
  for (const [id, feet] of [['mantid', ['mt3L', 'mt6R']], ['centaur', ['footL', 'cn3R']], ['hydra', ['hycL', 'hyfR']], ['scarab', ['gsc0L', 'gsc2R']], ['colossus', ['footL', 'footR']], ['raptor', ['breL', 'breR']], ['dragontooth', ['footL', 'footR']], ['dracolich', ['dreL', 'dreR']]] as [HiFlesh, string[]][]) { const o = bodyBase(id), mx = new THREE.AnimationMixer(o), c = BODIES[id].own!().walk, a = mx.clipAction(c); a.play(); const y0 = feet.map(n => BODIES[id].B.find(b => b[0] === n)![3]); for (const [i, n] of feet.entries()) { let lo = 9; for (let k = 0; k < 24; k++) { a.time = c.duration * k / 24; mx.update(0); o.updateMatrixWorld(true); lo = Math.min(lo, new THREE.Vector3().setFromMatrixPosition(o.getObjectByName(n)!.matrixWorld).y); } assert.ok(Math.abs(lo - y0[i]) < .04, `${id} ${n} ${lo.toFixed(3)} / ${y0[i]}`); } }
});
test('보스 셋의 포효는 제 몸의 뼈로 만든 동작', () => { for (const [k, d] of Object.entries(MD)) if (d.hi !== undefined && d.boss) { const id = mobModel(k, d, '') as HiFlesh, c = BODIES[id].roar!(), names = new Set(BODIES[id].B.map(b => b[0])); assert.ok(c.duration >= 1.5 && c.duration <= 2.5); for (const t of c.tracks) assert.ok(names.has(t.name.split('.')[0]), t.name); } });
test('255 동료 셋의 겉모습도 서로 다르고(그림자만 견줌), 몬스터에 섞이지 않음', () => {
  assert.equal(pets.length, 3); const N = 40, sil = (id: HiFlesh, ax: number) => { const P = bodyGeo(id, false).attributes.position.array, s = new Set<number>(); let m = 0; for (let i = 1; i < P.length; i += 3) m = Math.max(m, P[i]); for (let i = 0; i < P.length; i += 3) { const x = Math.floor((P[i + ax] / m / 3 + .5) * N), y = Math.floor(P[i + 1] / m * N); s.add(y * N + x); } return s; };
  for (let a = 0; a < 3; a++) for (let b = 0; b < a; b++) { const io = [0, 2].map(ax => { const A = sil(pets[a], ax), B = sil(pets[b], ax); let n = 0; for (const v of A) if (B.has(v)) n++; return n / (A.size + B.size - n); }); assert.ok(Math.min(...io) < .6, `${pets[a]}·${pets[b]} ${io}`); }
});
