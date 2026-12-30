// 192 직업 촬영에서 찾아 고친 것: 군주 겉모습, 마법사 치마 안감, 엘프 달리기, 방패 스킬, 빠진 스킬 동작
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import * as THREE from 'three';
import { ARMORS, armorGeo, armorShield, ROYAL, royalOf, armorOf } from '../../src/render3d/armor3d.ts'; import { robeLining, LINING } from '../../src/render3d/robe3d.ts';
import { clipOf, SKILL_ACT, SHIELD_ACT, skillPlan, MX_FILES, idleLife, idleUndo, runUp, headUp, headDown, HEAD_DOWN } from '../../src/render3d/mx3d.ts'; import { SK } from '../../src/data/content.ts'; import { isHead } from '../../src/render3d/tint3d.ts';

test('192 군주: 어느 갑옷이든 기사와 다른 몸(금관·진홍 천), 갑옷 빛깔은 그대로', () => {
  for (const id of Object.keys(ARMORS)) {
    const k = royalOf(armorOf(id)); assert.equal(k.cape, ROYAL); assert.equal(k.c, ARMORS[id].c); assert.equal(k.mark, ARMORS[id].mark);
    const a = armorGeo(id === 'none' ? null : id), b = armorGeo(id === 'none' ? null : id, true); assert.notEqual(a, b, id); const more = (b.index!.count - a.index!.count) / 3; assert.ok(more < 1600, `${id} 금관이 더한 면 ${more}`);   // 장면 전체 약 68만 면 가운데
    b.computeBoundingBox(); assert.ok(b.boundingBox!.max.y > 2.2 && b.boundingBox!.max.y < 2.5, `${id} 키 ${b.boundingBox!.max.y}`); assert.ok((b.attributes.position.array as Float32Array).every(Number.isFinite));
  }
  assert.notEqual(armorShield('plate'), armorShield('plate', true));
});
function glb(f: string) {
  const b = readFileSync(f), l = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + l).toString()), B = b.subarray(28 + l), T: Record<number, [number, (o: number) => number, number]> = { 5126: [4, o => B.readFloatLE(o), 1], 5123: [2, o => B.readUInt16LE(o), 65535], 5121: [1, o => B[o], 255] };
  const at = j.meshes[0].primitives[0].attributes, get = (n: string, k: number) => { const a = j.accessors[at[n]], v = j.bufferViews[a.bufferView], [z, f2, d] = T[a.componentType], st = v.byteStride ?? z * k, o = (v.byteOffset ?? 0) + (a.byteOffset ?? 0); return (i: number, c: number) => f2(o + i * st + c * z) / (a.normalized ? d : 1); };
  return { n: j.accessors[at.POSITION].count as number, pos: get('POSITION', 3), joint: get('JOINTS_0', 4), weight: get('WEIGHTS_0', 4), bones: j.skins[0].joints.map((i: number) => j.nodes[i].name) as string[] };
}
test('192 마법사 치마 안감: 한 바퀴 이어지고, 겉감 안쪽에 있고, 다리뼈를 따라감', () => {
  for (const q of ['lo', 'mid']) {
    const g = glb(`public/lab/3d/mage_${q}.glb`), L = robeLining(g)!; assert.ok(L, q); const { NA, NY } = LINING, n = NA * NY; assert.equal(L.P.length, n * 3); assert.equal(L.I.length, NA * (NY - 1) * 6); assert.ok(L.P.every(Number.isFinite));
    for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < 4; k++) { const w = L.W[i * 4 + k]; s += w; if (w > 0) assert.match(g.bones[L.J[i * 4 + k]], /^(hips|thigh|shin|foot)/); } assert.ok(Math.abs(s - 1) < 1e-4); }
    // 이웃한 점이 멀리 튀지 않음(찢어진 가닥을 따라 들쭉날쭉하지 않음)
    for (let r = 0; r < NY; r++) for (let a = 0; a < NA; a++) { const i = r * NA + a, b = r * NA + (a + 1) % NA; assert.ok(Math.hypot(L.P[i * 3] - L.P[b * 3], L.P[i * 3 + 2] - L.P[b * 3 + 2]) < .11, `${q} ${r} ${a}`); }
  }
});
test('192 마법사 스킬 14개 모두 동작이 있고, 방패 스킬 셋은 접어 둔 방패를 꺼냄', () => {
  for (const s of SK) { const a = SKILL_ACT[s.id]; assert.ok(a, s.id); assert.ok(MX_FILES.includes(a.c)); }
  for (const id of ['swift', 'blink', 'mshield']) { const c = clipOf(JSON.parse(readFileSync(`public/lab/3d/motion/clips/${SKILL_ACT[id].c}.json`, 'utf8'))), p = skillPlan(SKILL_ACT[id], c.duration, (c.userData as { contact?: number }).contact); assert.ok(p.at < c.duration && p.hold > .3 && p.hold < 1.2, id); }
  assert.deepEqual([...SHIELD_ACT].filter(i => SK.some(s => s.id === i && s.cls === 'knight')).length, 3);
});
test('192 엘프 달리기: 고개와 가슴을 세우고, 되돌리면 쌓이지 않음', () => {
  const o = new THREE.Group(), B = ['hips', 'spine', 'chest', 'head'].map(n => { const b = new THREE.Bone(); b.name = n; b.position.y = .3; return b; }); B.reduce((p, b) => { p.add(b); return b; }, o as THREE.Object3D);
  B[1].quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), .8); const q0 = B.map(b => b.quaternion.clone()), z = () => { o.updateMatrixWorld(true); return B[3].getWorldPosition(new THREE.Vector3()).z; }, bent = z();
  for (let i = 0; i < 100; i++) { idleUndo(o); if (i) B.forEach((b, k) => assert.ok(b.quaternion.angleTo(q0[k]) < 1e-3)); idleLife(o, i * .1, .5); runUp(o, 1); } assert.ok(z() < bent - .08, `앞으로 숙임 ${bent} → ${z()}`);
  idleUndo(o); B.forEach((b, k) => assert.ok(b.quaternion.angleTo(q0[k]) < 1e-3));
});
test('211 마법사 스킬: 숙인 고개를 세우고, 이미 든 고개는 그대로, 되돌리면 쌓이지 않음', () => {
  for (const turned of [0, 1.2]) for (const [spine, head] of [[.2, .1], [.5, .6], [.9, .8], [-.3, 0]]) {
    const o = new THREE.Group(); o.rotation.y = turned; const B = ['hips', 'spine', 'chest', 'head'].map(n => { const b = new THREE.Bone(); b.name = n; b.position.y = .3; return b; }); B.reduce((p, b) => { p.add(b); return b; }, o as THREE.Object3D);
    headDown(o);   // 처음(묶은) 자세를 기억
    B[1].rotation.x = spine; B[3].rotation.x = head; const q0 = B.map(b => b.quaternion.clone()), was = headDown(o); assert.ok(Math.abs(was - spine - head) < 1e-3 || was > 1.4 - 1e-3, `${was}`);
    for (let i = 0; i < 50; i++) { idleUndo(o); headUp(o, 1); }
    if (was <= HEAD_DOWN) B.forEach((b, k) => assert.ok(b.quaternion.angleTo(q0[k]) < 1e-3)); else assert.ok(Math.abs(headDown(o) - HEAD_DOWN) < .02, `${was} → ${headDown(o)}`);
    idleUndo(o); B.forEach((b, k) => assert.ok(b.quaternion.angleTo(q0[k]) < 1e-3));
  }
});
test('230 마법사 새 얼굴: 머리가 따로 된 메시로 같은 뼈대에 붙고, 갑옷 색·강화 빛에서 빠지며, 용량이 상한 안', () => {
  const b = readFileSync('public/lab/3d/mage_lo.glb'), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()), body = j.nodes.find((n: any) => n.name === 'geometry_0'), hd = j.nodes.find((n: any) => n.name === 'head_0');
  assert.ok(hd, 'head_0'); assert.equal(hd.skin, body.skin); assert.ok(b.length < 4.8e6, `용량 ${b.length}`);
  const p = j.meshes[hd.mesh].primitives[0], q = j.meshes[body.mesh].primitives[0], A = j.accessors, P = A[p.attributes.POSITION]; assert.ok(A[p.indices].count / 3 < 8500); assert.ok(P.count > 500); assert.notEqual(p.material, q.material);
  assert.ok(P.min[1] > 1.4 && P.max[1] < A[q.attributes.POSITION].max[1], '얼굴과 머리카락은 두건 꼭대기보다 낮음'); assert.ok(!isHead({ name: 'geometry_0' } as any) && isHead({ name: 'head_0' } as any));
});
test('250 엘프 새 얼굴: 얼굴·넘긴 머리·꽁지머리가 따로 된 메시로 같은 뼈대에 붙고, 몸 면이 줄고, 갑옷 색·강화 빛에서 빠짐', () => {
  const b = readFileSync('public/lab/3d/archer_lo.glb'), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()), body = j.nodes.find((n: any) => n.name === 'geometry_0'), hd = j.nodes.find((n: any) => n.name === 'head_0');
  assert.ok(hd, 'head_0'); assert.equal(hd.skin, body.skin); assert.ok(b.length < 4.2e6, `용량 ${b.length}`);
  const p = j.meshes[hd.mesh].primitives[0], q = j.meshes[body.mesh].primitives[0], A = j.accessors, P = A[p.attributes.POSITION]; assert.ok(A[p.indices].count / 3 < 12000, `머리 면 ${A[p.indices].count / 3}`); assert.ok(A[q.indices].count / 3 + A[p.indices].count / 3 < 45000, '몸+머리 면이 예전 몸(4.5만) 안');
  assert.notEqual(p.material, q.material); assert.equal(j.materials[p.material].name, 'head'); assert.ok(P.min[1] > 1.35 && P.max[1] < 1.9, `머리 높이 ${P.min[1]}~${P.max[1]}`);
});
test('234 마법사 치마 뒤: 찢긴 가닥 대신 이어진 천 한 장이고, 가장자리가 겉 한 바퀴뿐(구멍 없음)', () => {
  const b = readFileSync('public/lab/3d/mage_lo.glb'), L = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + L).toString()), q = j.meshes[0].primitives[0], A = j.accessors[q.indices], v = j.bufferViews[A.bufferView], o = 28 + L + v.byteOffset + (A.byteOffset || 0), big = A.componentType === 5125;
  const I = Array.from({ length: A.count }, (_, i) => big ? b.readUInt32LE(o + i * 4) : b.readUInt16LE(o + i * 2)), n = 112 * 26 * 2, T = I.slice(-n * 3), E = new Map<string, number>(); assert.ok(A.count / 3 < 30000, `면 ${A.count / 3}`);
  for (let i = 0; i < T.length; i += 3) for (const [a, c] of [[0, 1], [1, 2], [2, 0]]) { const x = T[i + a], y = T[i + c], k = x < y ? `${x},${y}` : `${y},${x}`; E.set(k, (E.get(k) || 0) + 1); }
  assert.equal(new Set(T).size, 113 * 27); assert.equal([...E.values()].filter(c => c === 1).length, 2 * (112 + 26), '겉 둘레만 열려 있음');
});
