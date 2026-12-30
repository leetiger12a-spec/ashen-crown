// 235 사람 같은 기사 변신: 사람 동작을 옮겨 고친 뒤에도 두 손이 무기를 쥐고 발이 땅에 닿으며, 셋이 서 있는 자세의 윤곽이 서로 다름
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { fleshPut } from '../../src/render3d/flesh3d.ts';
import { BODIES, FORM_BODY, FORM_TRY, isHuman, bodyBase, finishClip, formModel } from '../../src/render3d/formbody3d.ts';
import { MOB_SETS, type MobSet } from '../../src/render3d/mob3d.ts';
import { CODED } from '../../src/render3d/models3d.ts';
import { clipOf, retarget } from '../../src/render3d/mx3d.ts';
import { plant } from '../../src/render3d/golem3d.ts';
import { GRIP } from '../../src/render3d/knight3d.ts';
import { HJ } from '../../src/render3d/human3d.ts';
import { baseOf, armsOf, handSword } from '../../src/render3d/humanarm3d.ts';
import { upright } from '../../src/render3d/upright.ts';
(globalThis as { ProgressEvent?: unknown }).ProgressEvent ??= class extends Event { constructor(t: string, o: object) { super(t); Object.assign(this, o); } };
const SIL = [['iron', 'warden', 'argent2', 'champ', 'obsidh2'], ['squire', 'marsh', 'prince', 'regent', 'eternal'], ['scout', 'sylvan', 'strider', 'tempst', 'silvhi', 'celest'], ['apprenf', 'runesf', 'arcanf', 'bloodmf', 'astrarf'], ['ironf', 'wardenf', 'argentf2', 'champf', 'obsidhf2'], ['squiref', 'marshf', 'princef', 'regentf', 'eternalf'], ['scoutf', 'sylvanf', 'striderf', 'tempstf', 'silvhif', 'celestf']] as const, IDS = [...SIL.flat(), 'warden2', 'champ2', 'iron2', 'argent', 'obsidh', 'squire2', 'marsh2', 'prince2', 'regent2', 'eternal2', 'ironf2', 'wardenf2', 'champf2', 'argentf', 'obsidhf', 'squiref2', 'marshf2', 'princef2', 'regentf2', 'eternalf2'] as const, ACTS = ['idle', 'walk', 'run', 'atk', 'die'] as const;
for (const id of new Set(IDS.map(i => baseOf(i)))) fleshPut(id, true, readFileSync(`src/assets/forms/${id}_l.bin`));
const b = readFileSync('public/lab/3d/rig.glb'), KN = (await new Promise<{ scene: THREE.Group }>((ok, no) => new GLTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, '', g => ok(g as never), no))).scene; upright(KN);
const C = Object.fromEntries(IDS.map(id => { const base = bodyBase(id), L = MOB_SETS[CODED[id] as MobSet]; return [id, Object.fromEntries(ACTS.map(k => [k, plant(base, finishClip(id, k, retarget(clipOf(JSON.parse(readFileSync(`public/lab/3d/motion/clips/${L[k]}.json`, 'utf8'))), KN, base)), k === 'die')]))]; })) as Record<string, Record<string, THREE.AnimationClip>>;
const at = (id: typeof IDS[number], k: string, f: number) => { const o = bodyBase(id), m = new THREE.AnimationMixer(o); m.clipAction(C[id][k]).play(); m.setTime(Math.min(.9999, f) * C[id][k].duration); o.updateMatrixWorld(true); return o; };
test('변신 21종이 모두 사람 몸이고, 촬영용 바꿔 끼우기는 게임에서 비어 있음', () => { assert.deepEqual(Object.keys(FORM_TRY), []); assert.equal(Object.values(FORM_BODY).filter(b => isHuman(b)).length, 21); });
test('동작 값이 온전하고 서기·걷기·달리기는 처음과 끝이 이어짐', () => { for (const id of IDS) for (const k of ACTS) { const c = C[id][k]; assert.ok(c.duration > .5, `${id} ${k}`); for (const t of c.tracks) { assert.ok(Array.from(t.values).every(Number.isFinite), `${id} ${k} ${t.name}`); if (k !== 'atk' && k !== 'die' && t.name.endsWith('quaternion')) { const n = t.values.length; let d = 0; for (let i = 0; i < 4; i++) d += t.values[i] * t.values[n - 4 + i]; assert.ok(Math.abs(d) > .999, `${id} ${k} ${t.name} ${d}`); } } } });
test('발이 땅에: 서기·걷기·공격 내내 낮은 발이 땅에서 3cm 안', () => { for (const id of IDS) for (const k of ['idle', 'walk', 'atk']) for (const f of [0, .2, .4, .6, .8]) { const o = at(id, k, f), y = Math.min(...['L', 'R'].flatMap(s => [[0, -.075], [0, id.startsWith('iron') || id.startsWith('squire') || id.endsWith('f') ? .19 : .228]].map(([x, z]) => o.getObjectByName('foot' + s)!.localToWorld(new THREE.Vector3(x, -.11, z).multiplyScalar(/f2?$/.test(id) ? .955 : 1)).y))); assert.ok(Math.abs(y) < .03, `${id} ${k} ${f} ${y.toFixed(3)}`); } });
test('두 손으로 쥐는 무기: 공격 내내 왼손이 자루에서 6cm 안, 서 있는 하이로드의 칼끝은 땅에', () => {
  const pm = (s: string) => HJ['hand' + s].clone().sub(HJ['farm' + s]).normalize().multiplyScalar(.064);
  for (const [id, g] of [['argent2', -.46], ['obsidh2', -.19], ['iron2', -.19]] as const) { let bad = 0, n = 0; for (let f = 0; f <= 1; f += .05) { const o = at(id, 'atk', f), R = o.getObjectByName('handR')!, L = o.getObjectByName('handL')!.localToWorld(pm('L')), p = R.localToWorld(pm('R').addScaledVector(GRIP.R, g)); n++; if (L.distanceTo(p) > .06) bad++; } assert.ok(bad / n < .15, `${id} 놓친 칸 ${bad}/${n}`); }
  const tip = at('obsidh2', 'idle', .3).getObjectByName('handR')!.localToWorld(pm('R').addScaledVector(GRIP.R, 1.195)); assert.ok(Math.abs(tip.y) < .05, `칼끝 ${tip.y.toFixed(3)}`);
});
test('낀 무기를 손에: 종류마다 길이가 다르고, 손바닥에서 자루 방향으로 뻗음', () => {
  const len = (id: string) => { const g = handSword(id), P = g.attributes.position, y = GRIP.R.clone().normalize(), p = HJ.handR.clone().add(HJ.handR.clone().sub(HJ.farmR).normalize().multiplyScalar(.064)); let m = 0; for (let i = 0; i < P.count; i++) m = Math.max(m, new THREE.Vector3().fromBufferAttribute(P, i).sub(p).dot(y)); return m; };
  assert.ok(len('dagger') < .55 && len('sword') > .9 && len('great') > len('sword') + .2);
  assert.ok(armsOf('iron', 'sword', true).own && armsOf('iron', 'sword', true).sword); assert.ok(armsOf('argent2', 'great', true).own && !armsOf('argent2', 'great', true).sword); assert.ok(!armsOf('argent', 'sword', true).own);
});
test('낀 무기에 따라 자세가 바뀜: 두 손 무기만 두 손 몸', () => { FORM_TRY.dknight = 'iron'; try { assert.equal(formModel('dknight', undefined, 'x', 'sword'), 'iron'); assert.equal(formModel('dknight', undefined, 'x', 'great'), 'iron2'); assert.equal(formModel('dknight', undefined, 'x', 'csmb'), 'iron2'); } finally { delete FORM_TRY.dknight; } });
test('선 자세의 윤곽: 같은 직업의 앞 또는 옆 그림자가 겹치는 정도 80% 아래(같은 사람 몸이라 팔다리·긴 망토가 겹침. 방패·칼은 빼고 몸만)', () => {
  const N = 60, sil = (id: typeof IDS[number], ax: number) => { const o = at(id, 'idle', .1), s = new Set<number>(), k = BODIES[id].k; let m!: THREE.SkinnedMesh; o.traverse(n => { if ((n as THREE.SkinnedMesh).isSkinnedMesh) m = n as THREE.SkinnedMesh; }); const P = m.geometry.attributes.position, I = m.geometry.index!, Q = Array.from({ length: P.count }, (_, i) => m.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(m.matrixWorld)); for (let i = 0; i < I.count; i += 3) for (let a = 0; a < 5; a++) for (let c = 0; c < 5 - a; c++) { const u = a / 4, v = c / 4, w = 1 - u - v; if (w < -1e-6) continue; const g = (j: number) => u * Q[I.getX(i)].getComponent(j) + v * Q[I.getX(i + 1)].getComponent(j) + w * Q[I.getX(i + 2)].getComponent(j); s.add(Math.floor((g(ax) * k / 4 + .5) * N) * 100 + Math.floor(g(1) * k / 4 * N)); } return s; };
  const bad: string[] = []; for (const L of SIL) { const S = L.map(i => [sil(i, 0), sil(i, 2)]); for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) { const q = [0, 1].map(v => { const A = S[i][v], B = S[j][v], both = [...A].filter(x => B.has(x)).length; return both / (A.size + B.size - both); }); if (process.env.SHOW) console.log(L[i], L[j], q.map(x => x.toFixed(2)).join(' ')); if (Math.min(...q) >= .8) bad.push(`${L[i]} ${L[j]} ${q.map(x => x.toFixed(2))}`); } } assert.deepEqual(bad, []);
});
