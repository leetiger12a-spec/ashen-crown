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
