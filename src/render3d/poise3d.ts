// 여자 기사·군주의 서 있는 자세(231): 남자와 같은 대기 동작에서 벌리고 굽힌 다리만 모아 곧게 섬. 발바닥 각도와 땅에 닿는 높이는 그대로, 윗몸은 손대지 않음.
import * as THREE from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';

/** k: 다리를 묶을 때 자세(곧게 섬) 쪽으로 되돌리는 정도 */
export function poise(c: THREE.AnimationClip, base: THREE.Object3D, k = .62): THREE.AnimationClip {
  const o = clone(base), B = (n: string) => o.getObjectByName(n), LEG = ['thighL', 'shinL', 'thighR', 'shinR'], feet = ['footL', 'footR'], hips = B('hips'), ht = c.tracks.find(t => t.name === 'hips.position'), qt = c.tracks.find(t => t.name === 'thighL.quaternion');
  if (!hips?.parent || !ht || !qt || ![...LEG, ...feet].every(B)) return c;
  const rest = LEG.map(n => B(n)!.quaternion.clone()), mx = new THREE.AnimationMixer(o); mx.clipAction(c).play();
  const T = Array.from(ht.times.length > qt.times.length ? ht.times : qt.times), out: Record<string, number[]> = Object.fromEntries([...LEG, ...feet].map(n => [n, []])), H: number[] = [], v = new THREE.Vector3(), low = () => Math.min(...feet.map(n => B(n)!.getWorldPosition(v).y)), up = new THREE.Vector3(), q = new THREE.Quaternion();
  for (const t of T) {
    mx.setTime(Math.min(t, c.duration - 1e-4)); o.updateMatrixWorld(true); const y = low(), fq = feet.map(n => B(n)!.getWorldQuaternion(new THREE.Quaternion()));
    LEG.forEach((n, i) => { const b = B(n)!; b.quaternion.slerp(rest[i], k); out[n].push(...b.quaternion.toArray()); }); o.updateMatrixWorld(true);
    feet.forEach((n, i) => { const b = B(n)!; b.quaternion.copy(b.parent!.getWorldQuaternion(q).invert().multiply(fq[i])); out[n].push(...b.quaternion.toArray()); });
    up.set(0, y - low(), 0).applyQuaternion(hips.parent.getWorldQuaternion(q).invert()).divide(hips.parent.getWorldScale(v)); H.push(...hips.position.clone().add(up).toArray());
  }
  const mine = new Set(['hips.position', ...Object.keys(out).map(n => `${n}.quaternion`)]), r = new THREE.AnimationClip(c.name, c.duration, [...c.tracks.filter(t => !mine.has(t.name)), new THREE.VectorKeyframeTrack('hips.position', T, H), ...Object.entries(out).map(([n, a]) => new THREE.QuaternionKeyframeTrack(`${n}.quaternion`, T, a))]);
  r.userData = { ...c.userData }; return r;
}
