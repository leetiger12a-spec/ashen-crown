// 주인공 기사 새 동작(사용자 2026-12-11 "넣기"): Mixamo 사람 동작을 기사 뼈에 옮긴 것(15-motion 설계서 2장, tools/art/k3d/mixamo).
// 장검(한손)·단검 = 칼·방패 묶음, 대검(양손) = 대검 묶음. 칼질은 고른 것(장검 2번 mx_atk_1h_a, 대검 4번 mx_atk_2h_c).
// 동작 JSON 은 public/lab/3d/motion/clips/ (retarget.py 출력), 읽는 법은 lab/3d/motion/lab.js clipOf 와 같다.
// 칼 길이: 변환한 기사 모델의 칼은 손에서 칼끝이 키의 약 85%라 무기마다 BLADE(키 비율)로 줄인다(lab.js weaponize 와 같은 방법).
import * as THREE from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { WEP } from '../data/heft.ts';

export type BladeKind = 'dagger' | 'sword' | 'great';
/** 손에서 칼끝까지 길이(키에 대한 비율). 비교 화면(lab.js BLADE)과 같은 값 */
export const BLADE: Record<BladeKind, number> = { dagger: .22, sword: .5, great: .7 };
/** 칼날 굵기 배율 */
const WIDTH: Record<BladeKind, number> = { dagger: .8, sword: 1, great: 1.35 };

/** 무기 id → 칼 모양. 양손 무기는 대검, 단검은 단검, 나머지(맨손 포함)는 장검 */
export function bladeKind(id?: string): BladeKind {
  if (id === 'dagger') return 'dagger';
  return WEP[id || 'none']?.grip === 2 ? 'great' : 'sword';
}
/** 칼 모양 → 동작 묶음(1h 칼·방패, 2h 대검) */
export const setOf = (k: BladeKind) => k === 'great' ? '2h' : '1h';
/** 기사 아닌 주인공 모델이 쥘 수 있는 칼(사용자 12-11: 궁수는 단검·장검 2개만). 그 밖의 무기(활 등)는 마지막 것으로 */
export const HERO_BLADES: Record<string, BladeKind[]> = { archer: ['dagger', 'sword'] };
export function heroBlade(hero: string, id?: string): BladeKind {
  const k = bladeKind(id), L = HERO_BLADES[hero]; return !L || L.includes(k) ? k : L[L.length - 1];
}
/** 동작 묶음별 파일 이름(대기·걷기·칼질·맞음·쓰러짐) */
export const MX_SET = {
  '1h': { idle: 'mx_idle_1h', walk: 'mx_walk_1h', atk: 'mx_atk_1h_a', hit: 'mx_hit_1h', die: 'mx_die_1h' },
  '2h': { idle: 'mx_idle_2h', walk: 'mx_walk_2h', atk: 'mx_atk_2h_c', hit: 'mx_hit_2h', die: 'mx_die_2h' },
  bow: { idle: 'mx_bow_idle', walk: 'mx_bow_run', atk: 'mx_bow_atk', hit: 'mx_bow_hit', die: 'mx_bow_die' },   // 궁수 활(Mixamo Pro Longbow, 15 설계서 7장): 쏘기 들기 .59·놓기 .71. 이동은 달리기(게임 3.5m/초에 걷기는 3.3배속이라 종종걸음, 동작 점검 12-23)
  mag: { idle: 'mx_mag_idle', walk: 'mx_mag_run', atk: 'mx_mag_atk1_1', hit: 'mx_mag_hit', die: 'mx_mag_die' },   // 마법사: 검·방패 동작을 빌려 쓰던 것(12-12~12-23)을 마법 동작으로. 주문은 모델의 cast
} as const;
/** 활 쏘는 주인공 모델(직업 기본 공격이 화살). 이 모델은 활 묶음으로 움직이고 왼손에 활을 쥠 */
export const HERO_BOW: Record<string, true> = { archer: true };
/** 모델이 든 것(마법사 지팡이)을 접지 않고 그대로 쥐는 직업: 칼을 따로 쥐여 주지 않음(12-12 마법사 GLB) */
export const HERO_OWN: Record<string, true> = { mage: true };
export const MX_FILES = [...new Set(Object.values(MX_SET).flatMap(s => Object.values(s)))];

/** 옮긴 동작 JSON(retarget.py) 한 개 */
export interface MxData { name: string; fps: number; n: number; loop: boolean; bones: string[]; q: string; p: string; speed?: number; raise?: number; contact?: number }

const SAN = THREE.PropertyBinding.sanitizeNodeName;
const b64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
/** JSON → three 동작. userData 에 speed(걷기 발 속도 m/초)·raise·contact(칼질 표지) */
export function clipOf(d: MxData): THREE.AnimationClip {
  const q = new Int16Array(b64(d.q)), p = new Float32Array(b64(d.p)), nb = d.bones.length, tr: THREE.KeyframeTrack[] = [];
  const times = Float32Array.from({ length: d.n }, (_, i) => i / d.fps);
  d.bones.forEach((b, j) => {
    const v = new Float32Array(d.n * 4);
    for (let f = 0; f < d.n; f++) {
      let s = 0; for (let k = 0; k < 4; k++) { v[f * 4 + k] = q[(f * nb + j) * 4 + k] / 32767; s += v[f * 4 + k] ** 2; }
      s = Math.sqrt(s) || 1; for (let k = 0; k < 4; k++) v[f * 4 + k] /= s;
    }
    tr.push(new THREE.QuaternionKeyframeTrack(SAN(b) + '.quaternion', times as unknown as number[], v as unknown as number[]));
  });
  tr.push(new THREE.VectorKeyframeTrack(SAN('hips') + '.position', times as unknown as number[], p as unknown as number[]));
  const c = new THREE.AnimationClip(d.name, (d.n - 1) / d.fps, tr); c.userData = { speed: d.speed, raise: d.raise, contact: d.contact }; return c;
}
/** 다른 모델(같은 16뼈 이름, 궁수 등)에 기사용 동작 옮기기: 뼈의 쉴 때 방향이 모델마다 달라(비틀림 25~57°) 그대로 쓰면 팔다리가 꼬임.
 *  뼈마다 C = (기사 쉴 때 세계 회전)⁻¹·(대상 쉴 때 세계 회전) 로 q' = C(부모)⁻¹·q·C(뼈). 엉덩이 위치는 엉덩이 높이 비로 줄임 */
export function retarget(c: THREE.AnimationClip, src: THREE.Object3D, dst: THREE.Object3D): THREE.AnimationClip {
  src.updateMatrixWorld(true); dst.updateMatrixWorld(true);
  const W = (o: THREE.Object3D, n: string) => o.getObjectByName(n)?.getWorldQuaternion(new THREE.Quaternion());
  const C: Record<string, THREE.Quaternion> = {}, par: Record<string, string | undefined> = {};
  for (const t of c.tracks) { const n = t.name.split('.')[0]; if (C[n]) continue; const a = W(src, n), b = W(dst, n); if (!a || !b) continue; C[n] = a.invert().multiply(b); par[n] = dst.getObjectByName(n)!.parent?.name; }
  const hy = (o: THREE.Object3D) => o.getObjectByName(SAN('hips'))!.getWorldPosition(new THREE.Vector3()).y, k = hy(dst) / Math.max(1e-3, hy(src));
  const q = new THREE.Quaternion(), tr = c.tracks.map(t => {
    const n = t.name.split('.')[0], v = Float32Array.from(t.values);
    if (t.name.endsWith('.quaternion') && C[n]) { const cp = C[par[n] ?? ''] ? C[par[n]!].clone().invert() : new THREE.Quaternion(); for (let i = 0; i < v.length; i += 4) { q.fromArray(v, i); q.premultiply(cp).multiply(C[n]).toArray(v, i); } }
    else if (t.name.endsWith('.position')) for (let i = 0; i < v.length; i++) v[i] *= k;
    const T = t.clone(); T.values = v; return T;
  });
  if (!/_die|^die/.test(c.name)) ground(dst, tr);
  const out = new THREE.AnimationClip(c.name, c.duration, tr); out.userData = { ...c.userData, speed: (c.userData.speed as number | undefined) && (c.userData.speed as number) * k }; return out;
}
/** 다리 길이 비율이 달라 발이 땅에 묻히는 만큼(동작 동안 가장 낮은 발) 엉덩이를 올림. 쓰러짐은 빼고, 이상한 값(25cm 넘음)은 그대로 */
function ground(dst: THREE.Object3D, tr: THREE.KeyframeTrack[]) {
  const feet = ['footL', 'footR'], pt = tr.find(t => t.name === 'hips.position'), hp = dst.getObjectByName('hips'); if (!pt || !hp?.parent || !feet.every(n => dst.getObjectByName(n))) return;
  const v = new THREE.Vector3(), low = (o: THREE.Object3D) => Math.min(...feet.map(n => o.getObjectByName(n)!.getWorldPosition(v).y)), rest = low(dst), o = SkeletonUtils.clone(dst), mx = new THREE.AnimationMixer(o), cl = new THREE.AnimationClip('g', -1, tr), a = mx.clipAction(cl).play();
  let m = 9; for (let i = 0; i <= 24; i++) { a.time = Math.min(cl.duration * i / 24, cl.duration - 1e-4); mx.update(0); o.updateMatrixWorld(true); m = Math.min(m, low(o)); }
  const d = rest - m; if (d < .01 || d > .25) return;
  const q = hp.parent.getWorldQuaternion(new THREE.Quaternion()).invert(), s = hp.parent.getWorldScale(new THREE.Vector3()), up = new THREE.Vector3(0, d, 0).applyQuaternion(q).divide(s);
  for (let i = 0; i < pt.values.length; i += 3) { pt.values[i] += up.x; pt.values[i + 1] += up.y; pt.values[i + 2] += up.z; }
}
/** 묶음 동작 모두 받기. 하나라도 못 받으면 예외(부르는 쪽이 예전 동작으로 둠) */
export async function loadMx(base: string, ver: string | number, names: readonly string[] = MX_FILES): Promise<Record<string, THREE.AnimationClip>> {
  const out: Record<string, THREE.AnimationClip> = {};
  await Promise.all(names.map(async n => { const r = await fetch(`${base}${n}.json?v=${ver}`); if (!r.ok) throw new Error(n); out[n] = clipOf(await r.json()); }));
  return out;
}

const domJoint = (sk: THREE.BufferAttribute, sw: THREE.BufferAttribute, i: number) => { let b = 0, w = -1; for (let k = 0; k < 4; k++) { const x = sw.getComponent(i, k); if (x > w) { w = x; b = sk.getComponent(i, k); } } return b; };
/** 뼈의 묶을 때 위치(메시 정점과 같은 좌표). bindMatrixInverse 는 'attached' 묶음에서 그릴 때마다 지금 세계 위치의 역으로 바뀌므로
 *  (주인공이 맵 원점에서 멀면 수백 m 어긋나 칼이 길게 늘어났음, 3D v19) 묶을 때 그대로인 bindMatrix 를 뒤집어 씀 */
function bindPos(m: THREE.SkinnedMesh, name: string) {
  const i = m.skeleton.bones.findIndex(b => b.name === SAN(name));
  return new THREE.Vector3().applyMatrix4(new THREE.Matrix4().copy(m.skeleton.boneInverses[i]).invert()).applyMatrix4(new THREE.Matrix4().copy(m.bindMatrix).invert());
}
/** 칼끝 정점 번호: 오른손에 묶인 정점 중 손에서 먼 쪽(맨 끝 5% 는 떨어져 나간 점이라 뺌) */
export function tipIndex(m: THREE.SkinnedMesh): number {
  const g = m.geometry, P = g.attributes.position, sk = g.attributes.skinIndex as THREE.BufferAttribute, sw = g.attributes.skinWeight as THREE.BufferAttribute;
  const h = m.skeleton.bones.findIndex(b => b.name === SAN('hand.R')), hp = bindPos(m, 'hand.R'), v = new THREE.Vector3(), L: [number, number][] = [];
  for (let i = 0; i < P.count; i++) if (domJoint(sk, sw, i) === h) L.push([v.fromBufferAttribute(P, i).distanceTo(hp), i]);
  L.sort((a, b) => a[0] - b[0]); return L[Math.floor(L.length * .95)]?.[1] ?? 0;
}
/** 칼 모양 바꾼 몸 메시 모양(원본 m.geometry 는 그대로). 칼날 길이 BLADE, 단검 가늘게·대검 두껍게, 대검은 방패를 아래팔로 접어 숨김 */
export function weaponGeo(m: THREE.SkinnedMesh, kind: BladeKind): THREE.BufferGeometry {
  const g = m.geometry.clone(), P = g.attributes.position, sk = g.attributes.skinIndex as THREE.BufferAttribute, sw = g.attributes.skinWeight as THREE.BufferAttribute, B = m.skeleton.bones, J = (n: string) => B.findIndex(b => b.name === SAN(n));
  const h = J('hand.R'); if (h < 0) return g;
  const hp = bindPos(m, 'hand.R'), tip = new THREE.Vector3().fromBufferAttribute(P, tipIndex(m)), ax = tip.clone().sub(hp).normalize();
  const v = new THREE.Vector3(), q = new THREE.Vector3(), wid = WIDTH[kind], ys: number[] = [];
  for (let i = 0; i < P.count; i++) if (domJoint(sk, sw, i) !== h) ys.push(P.getY(i));   // 키: 칼을 뺀 정점의 높이 폭(1%~99%)
  ys.sort((a, b) => a - b); const lo = ys[Math.floor(ys.length * .01)], hi = ys[Math.floor(ys.length * .99)];
  const tt = tip.clone().sub(hp).dot(ax), len = Math.min(1, Math.max(.05, (BLADE[kind] * (hi - lo) - .08) / Math.max(.1, tt - .08)));   // 줄이기만(늘이지 않음)
  for (let i = 0; i < P.count; i++) if (domJoint(sk, sw, i) === h) {
    v.fromBufferAttribute(P, i).sub(hp); const t = v.dot(ax); if (t < .08) continue;   // 손잡이·손은 그대로
    q.copy(ax).multiplyScalar(t); v.sub(q).multiplyScalar(wid); v.addScaledVector(ax, .08 + (t - .08) * len).add(hp); P.setXYZ(i, v.x, v.y, v.z);
  }
  if (kind === 'great') {   // 방패: 왼쪽 아래팔에 묶인 정점 중 팔뼈 줄기에서 먼 것 → 줄기로 접음
    const f = J('farm.L'), a = bindPos(m, 'farm.L'), b = bindPos(m, 'hand.L'), ab = b.clone().sub(a), L2 = ab.lengthSq();
    if (f >= 0 && L2 > 0) for (let i = 0; i < P.count; i++) if (domJoint(sk, sw, i) === f) {
      v.fromBufferAttribute(P, i); const t = Math.min(1, Math.max(0, v.clone().sub(a).dot(ab) / L2)); q.copy(a).addScaledVector(ab, t);
      if (v.distanceTo(q) > .13) P.setXYZ(i, q.x, q.y, q.z);
    }
  }
  P.needsUpdate = true; g.computeBoundingSphere(); g.userData = {}; return g;
}
/** 칼 길이 재기(시험용): 손에서 칼끝까지 ÷ 칼 뺀 키 */
export function bladeRatio(m: THREE.SkinnedMesh): number {
  const g = m.geometry, P = g.attributes.position, sk = g.attributes.skinIndex as THREE.BufferAttribute, sw = g.attributes.skinWeight as THREE.BufferAttribute, h = m.skeleton.bones.findIndex(b => b.name === SAN('hand.R'));
  const ys: number[] = []; for (let i = 0; i < P.count; i++) if (domJoint(sk, sw, i) !== h) ys.push(P.getY(i));
  ys.sort((a, b) => a - b); const H = ys[Math.floor(ys.length * .99)] - ys[Math.floor(ys.length * .01)];
  return new THREE.Vector3().fromBufferAttribute(P, tipIndex(m)).distanceTo(bindPos(m, 'hand.R')) / H;
}

/** 오른손에 든 것(궁수의 활 등)을 손·팔로 접어 숨긴 몸 모양. 손 둘레 .12 m 안(손가락)은 그대로 */
export function emptyHandGeo(m: THREE.SkinnedMesh): THREE.BufferGeometry {
  const g = m.geometry.clone(), P = g.attributes.position, sk = g.attributes.skinIndex as THREE.BufferAttribute, sw = g.attributes.skinWeight as THREE.BufferAttribute;
  const h = m.skeleton.bones.findIndex(b => b.name === SAN('hand.R')); if (h < 0) return g;
  const hp = bindPos(m, 'hand.R'), v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) if (domJoint(sk, sw, i) === h && v.fromBufferAttribute(P, i).distanceTo(hp) > .12) P.setXYZ(i, hp.x, hp.y, hp.z);
  // 팔에 묶인 활 줄기: 위팔·아래팔 정점 중 팔뼈 줄기에서 .15 m 넘게 떨어진 것 → 줄기로 접음(방패 접기와 같은 방법)
  const q = new THREE.Vector3();
  for (const [bn, a, b] of [['uarm.R', 'uarm.R', 'farm.R'], ['farm.R', 'farm.R', 'hand.R']] as const) {
    const j = m.skeleton.bones.findIndex(x => x.name === SAN(bn)); if (j < 0) continue;
    const pa = bindPos(m, a), ab = bindPos(m, b).sub(pa), L2 = ab.lengthSq(); if (!L2) continue;
    for (let i = 0; i < P.count; i++) if (domJoint(sk, sw, i) === j) { v.fromBufferAttribute(P, i); const t = Math.min(1, Math.max(0, v.clone().sub(pa).dot(ab) / L2)); q.copy(pa).addScaledVector(ab, t); if (v.distanceTo(q) > .15) P.setXYZ(i, q.x, q.y, q.z); }
  }
  P.needsUpdate = true; g.computeBoundingSphere(); g.userData = {}; return g;
}
const bigSkin = (o: THREE.Object3D) => { let s: THREE.SkinnedMesh | null = null; o.traverse(n => { const m = n as THREE.SkinnedMesh; if (m.isSkinnedMesh && !m.userData.xr && (!s || m.geometry.attributes.position.count > s.geometry.attributes.position.count)) s = m; }); return s as THREE.SkinnedMesh | null; };
/** 강화 빛 재질(가산 혼합, 색·밝기는 매 칸 scene3d 가 glowOf 로 정함) */
export const glowMat = () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
/** 쥔 칼날·활 줄기 기본 색. 무기 색(defs.ts col)을 이만큼 섞음(2D 무기 색 단계) */
export const BLADE_STEEL = 0xd0d4dc, BOW_WOOD = 0x5a3a1e, WEP_MIX = { blade: .6, bow: .45 };
/** 기사 아닌 모델 손에 쥐여 줄 칼(따로 만든 칼날+코등이). 기사 칼과 같은 방향(기사 쉴 때 손→칼끝)을 대상 손뼈 좌표로 옮김.
 *  동작은 retarget 으로 손 회전이 기사와 같으니 칼도 기사처럼 움직임. o 는 대상 손뼈에 붙이고, tip 은 o 안의 칼끝 */
export function heldBlade(src: THREE.Object3D, dst: THREE.Object3D, kind: BladeKind) {
  src.updateMatrixWorld(true); dst.updateMatrixWorld(true);
  const k = bigSkin(src)!, hk = src.getObjectByName(SAN('hand.R'))!.getWorldPosition(new THREE.Vector3());
  const d = k.getVertexPosition(tipIndex(k), new THREE.Vector3()).applyMatrix4(k.matrixWorld).sub(hk).normalize();
  const hb = dst.getObjectByName(SAN('hand.R'))!, s = hb.getWorldScale(new THREE.Vector3()).x || 1;
  const l = d.applyQuaternion(hb.getWorldQuaternion(new THREE.Quaternion()).invert()), H = new THREE.Box3().setFromObject(dst).getSize(new THREE.Vector3()).y;
  const L = BLADE[kind] * H, w = WIDTH[kind];
  const blade = new THREE.CylinderGeometry(.004, .04 * w, L, 4); blade.scale(1, 1, .3); blade.translate(0, .08 + L / 2, 0);
  const guard = new THREE.BoxGeometry(.13 * w, .022, .03); guard.translate(0, .075, 0);
  const grip = new THREE.CylinderGeometry(.014, .014, .14, 6); grip.translate(0, .01, 0);
  const o = new THREE.Group();
  o.add(new THREE.Mesh(blade, new THREE.MeshStandardMaterial({ color: BLADE_STEEL, metalness: .85, roughness: .3 })));
  o.add(new THREE.Mesh(guard, new THREE.MeshStandardMaterial({ color: 0x8a6a3a, metalness: .6, roughness: .5 })));
  o.add(new THREE.Mesh(grip, new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: .8 })));
  const bm = (o.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial;
  const gl = new THREE.Mesh(new THREE.CylinderGeometry(.012 * w, .06 * w, L, 8, 1, true), glowMat()); gl.position.y = .08 + L / 2; gl.visible = false; gl.renderOrder = 2; o.add(gl);   // 강화 빛(기사 칼 빛과 같은 가산 원통)
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), l); o.scale.setScalar(1 / s);
  return { o, tip: new THREE.Vector3(0, .08 + L, 0), gl, bm };
}

/** 다 당긴 순간(t 초)의 두 손: 화살 방향(오른손→왼손), 활 줄기(위쪽을 화살 방향에 수직으로). 비교 화면 lab.js drawPose 와 같음 */
export function drawPose(base: THREE.Object3D, clip: THREE.AnimationClip, t: number) {
  const o = SkeletonUtils.clone(base), mx = new THREE.AnimationMixer(o), a = mx.clipAction(clip).play(); a.time = t; mx.update(0); o.updateMatrixWorld(true);
  const P = (n: string) => o.getObjectByName(SAN(n))!.getWorldPosition(new THREE.Vector3()), L = P('hand.L'), R = P('hand.R'), arrow = L.clone().sub(R); arrow.normalize();
  const up = new THREE.Vector3(0, 1, 0), axis = up.clone().addScaledVector(arrow, -up.dot(arrow)).normalize();
  return { o, arrow, axis };
}
/** 왼손 활(줄기 호 + 시위). 다 당긴 자세에서 줄기가 서고 시위가 오른손 쪽에 오도록 왼손뼈 좌표로 맞춤(lab.js bowRig 와 같음).
 *  g 는 왼손뼈에 붙이고, pull(o, on) 은 매 칸 시위 가운데를 오른손(on) 또는 제자리로. face 는 다 당겼을 때 화살이 몸 앞에서 비껴 나가는 각(라디안, 오른쪽 +) */
export function bowRig(base: THREE.Object3D, clip: THREE.AnimationClip, t: number) {
  const d = drawPose(base, clip, t), hb = d.o.getObjectByName(SAN('hand.L'))!, iq = hb.getWorldQuaternion(new THREE.Quaternion()).invert();
  const ax = d.axis.clone().applyQuaternion(iq), bk = d.arrow.clone().negate().applyQuaternion(iq);
  const H = new THREE.Box3().setFromObject(base).getSize(new THREE.Vector3()).y, len = .78 * H, bend = .1 * len, s = hb.getWorldScale(new THREE.Vector3()).x || 1, pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i++) { const u = i / 16 * 2 - 1; pts.push(ax.clone().multiplyScalar(u * len / 2).addScaledVector(bk, u * u * bend - bend * .35)); }
  const g = new THREE.Group(); g.scale.setScalar(1 / s);
  const curve = new THREE.CatmullRomCurve3(pts), wm = new THREE.MeshStandardMaterial({ color: BOW_WOOD, roughness: .7 });
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, .016, 5), wm));
  const top = pts[0], bot = pts[16], mid = top.clone().lerp(bot, .5), sg = new THREE.BufferGeometry().setFromPoints([top, mid.clone(), bot]);
  g.add(new THREE.Line(sg, new THREE.LineBasicMaterial({ color: 0xe8e2d4 })));
  const gl = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, .045, 6), glowMat()); gl.visible = false; gl.renderOrder = 2; g.add(gl);   // 강화 빛: 활 줄기를 감싼 가산 관
  const w = new THREE.Vector3();
  return {
    g, gl, wm, face: Math.atan2(d.arrow.x, d.arrow.z), mid,
    pull(o: THREE.Object3D, on: boolean) {
      const P = sg.attributes.position as THREE.BufferAttribute;
      if (on) { o.getObjectByName(SAN('hand.R'))!.getWorldPosition(w); g.worldToLocal(w); P.setXYZ(1, w.x, w.y, w.z); } else P.setXYZ(1, mid.x, mid.y, mid.z);
      P.needsUpdate = true;
    },
  };
}
/** 활 쏘기 시간표: 게임은 쏘기 시작 tc 초 뒤 화살이 나감(state.ts 궁수 .12초), 다음 쏘기까지 tot 초.
 *  활을 든 자세(raise)에서 시작해 tc 에 놓기(contact), 남은 시간에 마무리. 반환: 동작 진행(0~1) */
export function bowPhase(t: number, tc: number, tot: number, raise: number, contact: number): number {
  if (t < tc) return raise + t / Math.max(1e-3, tc) * (contact - raise);
  return Math.min(1, contact + (t - tc) / Math.max(1e-3, tot - tc) * (1 - contact));
}
