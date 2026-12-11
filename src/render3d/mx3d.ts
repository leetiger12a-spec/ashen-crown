// 주인공 기사 새 동작(사용자 2026-12-11 "넣기"): Mixamo 사람 동작을 기사 뼈에 옮긴 것(15-motion 설계서 2장, tools/art/k3d/mixamo).
// 장검(한손)·단검 = 칼·방패 묶음, 대검(양손) = 대검 묶음. 칼질은 고른 것(장검 2번 mx_atk_1h_a, 대검 4번 mx_atk_2h_c).
// 동작 JSON 은 public/lab/3d/motion/clips/ (retarget.py 출력), 읽는 법은 lab/3d/motion/lab.js clipOf 와 같다.
// 칼 길이: 변환한 기사 모델의 칼은 손에서 칼끝이 키의 약 85%라 무기마다 BLADE(키 비율)로 줄인다(lab.js weaponize 와 같은 방법).
import * as THREE from 'three';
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
/** 동작 묶음별 파일 이름(대기·걷기·칼질·맞음·쓰러짐) */
export const MX_SET = {
  '1h': { idle: 'mx_idle_1h', walk: 'mx_walk_1h', atk: 'mx_atk_1h_a', hit: 'mx_hit_1h', die: 'mx_die_1h' },
  '2h': { idle: 'mx_idle_2h', walk: 'mx_walk_2h', atk: 'mx_atk_2h_c', hit: 'mx_hit_2h', die: 'mx_die_2h' },
} as const;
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
/** 묶음 동작 모두 받기. 하나라도 못 받으면 예외(부르는 쪽이 예전 동작으로 둠) */
export async function loadMx(base: string, ver: string | number): Promise<Record<string, THREE.AnimationClip>> {
  const out: Record<string, THREE.AnimationClip> = {};
  await Promise.all(MX_FILES.map(async n => { const r = await fetch(`${base}${n}.json?v=${ver}`); if (!r.ok) throw new Error(n); out[n] = clipOf(await r.json()); }));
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
