// 248 스티드에 앉은 자세: 동작이 다 놓인 뒤 다리만 돌려 안장을 감싸게 하고, 허리를 안장 높이로 올림. 뼈 축이 몸마다 달라 방향으로 맞춤
import * as THREE from 'three';
const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), Q = new THREE.Quaternion(), P = new THREE.Quaternion(), W = new THREE.Quaternion(), I = new THREE.Quaternion(), H = new THREE.Quaternion();
/** 허벅지와 정강이가 향할 곳(사람 기준: x 바깥, y 위, z 앞) */
export const SIT = { thigh: [.62, -.5, .6], shin: [.02, -1, -.2] } as const;
const aim = (o: THREE.Object3D, kid: THREE.Object3D, d: THREE.Vector3, w: number) => {
  o.getWorldPosition(A); kid.getWorldPosition(B); B.sub(A).normalize(); Q.setFromUnitVectors(B, d); if (w < 1) Q.slerp(I.identity(), 1 - w); o.getWorldQuaternion(W); o.parent!.getWorldQuaternion(P); o.quaternion.copy(P.invert().multiply(Q.multiply(W))); o.updateMatrixWorld(true);
};
/** 앉히기. sad 안장 뼈, w 0 선 자세 ~ 1 앉은 자세 */
export function sitOn(rider: THREE.Object3D, sad: THREE.Object3D, w: number): void {
  const hips = rider.getObjectByName('hips'); if (!hips) return; rider.updateMatrixWorld(true); rider.getWorldQuaternion(W); const yaw = W.clone();
  // 허리를 세움: 칼 든 자세는 몸을 깊이 숙이므로 그대로 앉히면 말 목에 엎드림. 얼굴은 보던 곳을 그대로 봄
  const sp = rider.getObjectByName('spine'), ch = rider.getObjectByName('chest'), hd = rider.getObjectByName('head');
  if (sp && ch && hd) { hd.getWorldQuaternion(H); aim(hips, sp, D.set(0, 1, .02).normalize().applyQuaternion(yaw), w); aim(sp, ch, D.set(0, 1, .06).normalize().applyQuaternion(yaw), w); aim(ch, hd, D.set(0, 1, .16).normalize().applyQuaternion(yaw), w); hd.parent!.getWorldQuaternion(P); hd.quaternion.slerp(P.invert().multiply(H), w); hd.updateMatrixWorld(true); }
  for (const [s, k] of [['L', 1], ['R', -1]] as const) { const t = rider.getObjectByName('thigh' + s), n = rider.getObjectByName('shin' + s), f = rider.getObjectByName('foot' + s); if (!t || !n || !f) continue; for (const [o, c, v] of [[t, n, SIT.thigh], [n, f, SIT.shin]] as const) aim(o, c, D.set(v[0] * k, v[1], v[2]).normalize().applyQuaternion(yaw), w); }
  hips.getWorldPosition(A); sad.getWorldPosition(B); rider.position.y += (B.y + .1 * rider.scale.y - A.y) * w; rider.position.x += (B.x - A.x) * w; rider.position.z += (B.z - A.z) * w; rider.updateMatrixWorld(true);
}
