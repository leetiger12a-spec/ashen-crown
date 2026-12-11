// 동작 비교 페이지 도우미(노드 단위 시험에서도 씀): 옮긴 동작 JSON → three 동작, 발이 땅을 미는 속도 재기
import * as THREE from 'three';
export const SAN = THREE.PropertyBinding.sanitizeNodeName;
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
/** tools/art/k3d/retarget.py 출력 → AnimationClip (userData 에 speed·raise·contact) */
export function clipOf(d) {
  const q = new Int16Array(b64(d.q)), p = new Float32Array(b64(d.p)), nb = d.bones.length, tr = [];
  const times = Float32Array.from({ length: d.n }, (_, i) => i / d.fps);
  d.bones.forEach((b, j) => {
    const v = new Float32Array(d.n * 4);
    for (let f = 0; f < d.n; f++) { let s = 0; for (let k = 0; k < 4; k++) { v[f * 4 + k] = q[(f * nb + j) * 4 + k] / 32767; s += v[f * 4 + k] ** 2; } s = Math.sqrt(s); for (let k = 0; k < 4; k++) v[f * 4 + k] /= s; }
    tr.push(new THREE.QuaternionKeyframeTrack(SAN(b) + '.quaternion', times, v));
  });
  tr.push(new THREE.VectorKeyframeTrack(SAN('hips') + '.position', times, p));
  const c = new THREE.AnimationClip(d.name, (d.n - 1) / d.fps, tr); c.userData = d; return c;
}
/** 배율 1 에서 디딘 발(가장 낮은 3cm 안)이 뒤로 밀리는 속도(m/s)와 디딘 시간 비율. 이 속도로 앞으로 가면 발이 미끄러지지 않음 */
export function footSpeed(base, clip, SkeletonUtils) {
  const o = SkeletonUtils.clone(base), mx = new THREE.AnimationMixer(o), a = mx.clipAction(clip).play(), N = 120, dt = clip.duration / N, v = [];
  const feet = ['foot.L', 'foot.R'].map(n => o.getObjectByName(SAN(n))), pos = feet.map(() => []), w = new THREE.Vector3();
  for (let i = 0; i <= N; i++) { a.time = Math.min(i * dt, clip.duration - 1e-4); mx.update(0); o.updateMatrixWorld(true); feet.forEach((f, k) => { f.getWorldPosition(w); pos[k].push([w.y, w.z]); }); }
  let n = 0;
  for (const ps of pos) { const lo = Math.min(...ps.map(p => p[0])); for (let i = 1; i < ps.length - 1; i++) if (ps[i][0] < lo + .03) { v.push(-(ps[i + 1][1] - ps[i - 1][1]) / (2 * dt)); n++; } }
  v.sort((x, y) => x - y); return { speed: v.length ? v[v.length >> 1] : 0, stance: n / (2 * (N - 1)) };
}
const skinOf = o => { let s = null; o.traverse(m => { if (m.isSkinnedMesh && !s) s = m; }); return s; };
const domJoint = (sk, sw, i) => { let b = 0, w = -1; for (let k = 0; k < 4; k++) { const x = sw.getComponent(i, k); if (x > w) { w = x; b = sk.getComponent(i, k); } } return b; };
/** 뼈의 묶을 때 위치(메시 정점과 같은 좌표) */
function bindPos(m, name) {
  const i = m.skeleton.bones.findIndex(b => b.name === SAN(name));
  return new THREE.Vector3().applyMatrix4(new THREE.Matrix4().copy(m.skeleton.boneInverses[i]).invert()).applyMatrix4(m.bindMatrixInverse);
}
/** 칼(오른손에 묶인 정점) 중 손에서 먼 쪽 끝 = 칼끝. 정점 번호 */
function tipIndex(m) {
  const g = m.geometry, P = g.attributes.position, sk = g.attributes.skinIndex, sw = g.attributes.skinWeight, h = m.skeleton.bones.findIndex(b => b.name === SAN('hand.R')), hp = bindPos(m, 'hand.R'), v = new THREE.Vector3();
  const L = []; for (let i = 0; i < P.count; i++) if (domJoint(sk, sw, i) === h) L.push([v.fromBufferAttribute(P, i).distanceTo(hp), i]);
  L.sort((a, b) => a[0] - b[0]); return L[Math.floor(L.length * .95)][1];   // 맨 끝 5% 는 떨어져 나간 점이 섞여 있음
}
/** 닿는 순간 칼끝이 몸(뿌리) 기준 어느 쪽에 있나: face(라디안, 앞=0, 오른쪽+), reach(가로 거리 m), y(높이) */
export function strikeOf(base, clip, contact, SkeletonUtils) {
  const o = SkeletonUtils.clone(base), mx = new THREE.AnimationMixer(o), a = mx.clipAction(clip).play();
  a.time = Math.min(contact * clip.duration, clip.duration - 1e-4); mx.update(0); o.updateMatrixWorld(true);
  const v = o.worldToLocal(tipWorld(o));
  return { face: Math.atan2(v.x, v.z), reach: Math.hypot(v.x, v.z), y: v.y };
}
/** 지금 자세의 칼끝 세계 위치(불꽃 자리). 칼끝 정점 번호는 메시마다 한 번만 찾음 */
export function tipWorld(o, v = new THREE.Vector3()) {
  const m = skinOf(o), g = m.geometry; g.userData.tip ??= tipIndex(m);
  o.updateMatrixWorld(true); m.getVertexPosition(g.userData.tip, v); return m.localToWorld(v);
}
/** 손에서 칼끝까지 길이(키에 대한 비율). 변환한 기사 모델의 칼은 손에서 칼끝이 키의 약 85%(사용자 "검이 너무 길다", 12-11)라 비교 화면에서는 무기마다 이 길이로 줄인다 */
export const BLADE = { dagger: .22, sword: .5, great: .7 };
/** 무기 모양 바꾸기(기사 메시 복제본): 칼날을 BLADE 길이로, dagger 가늘게, great 두껍게 + 방패 접기. 원본은 그대로 */
export function weaponize(o, kind) {
  if (!BLADE[kind]) return o;
  const m = skinOf(o), g = m.geometry.clone(); m.geometry = g;
  const P = g.attributes.position, sk = g.attributes.skinIndex, sw = g.attributes.skinWeight, B = m.skeleton.bones, J = n => B.findIndex(b => b.name === SAN(n));
  const h = J('hand.R'), hp = bindPos(m, 'hand.R'), tip = new THREE.Vector3().fromBufferAttribute(P, tipIndex(m)), ax = tip.clone().sub(hp).normalize();
  const v = new THREE.Vector3(), q = new THREE.Vector3(), wid = { dagger: .8, sword: 1, great: 1.35 }[kind];
  const ys = [];   // 키: 칼(오른손)을 뺀 정점의 높이 폭(떨어져 나간 점은 빼고 1%~99%)
  for (let i = 0; i < P.count; i++) if (domJoint(sk, sw, i) !== h) ys.push(P.getY(i));
  ys.sort((a, b) => a - b); const lo = ys[Math.floor(ys.length * .01)], hi = ys[Math.floor(ys.length * .99)];
  const tt = tip.clone().sub(hp).dot(ax), len = Math.max(.05, (BLADE[kind] * (hi - lo) - .08) / Math.max(.1, tt - .08));
  for (let i = 0; i < P.count; i++) if (domJoint(sk, sw, i) === h) {
    v.fromBufferAttribute(P, i).sub(hp); const t = v.dot(ax); if (t < .08) continue;   // 손잡이·손은 그대로
    q.copy(ax).multiplyScalar(t); v.sub(q).multiplyScalar(wid); v.addScaledVector(ax, .08 + (t - .08) * len).add(hp); P.setXYZ(i, v.x, v.y, v.z);
  }
  if (kind === 'great') {   // 방패: 왼쪽 아래팔에 묶인 정점 중 팔뼈 줄기에서 먼 것 → 줄기로 접어 숨김
    const f = J('farm.L'), a = bindPos(m, 'farm.L'), b = bindPos(m, 'hand.L'), ab = b.clone().sub(a), L2 = ab.lengthSq();
    for (let i = 0; i < P.count; i++) if (domJoint(sk, sw, i) === f) {
      v.fromBufferAttribute(P, i); const t = Math.min(1, Math.max(0, v.clone().sub(a).dot(ab) / L2)); q.copy(a).addScaledVector(ab, t);
      if (v.distanceTo(q) > .13) P.setXYZ(i, q.x, q.y, q.z);
    }
  }
  P.needsUpdate = true; g.computeBoundingSphere(); return o;
}
