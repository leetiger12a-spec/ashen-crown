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

// ── 궁수(12-11 Mixamo 활 묶음): 기사 뼈 동작을 다른 모델에 입히기 + 왼손 활 ──
/** src/render3d/mx3d.ts retarget 과 같은 계산: 뼈마다 쉬는 자세 차이를 보정, 엉덩이 위치는 엉덩이 높이 비율 */
export function retarget(c, src, dst) {
  src.updateMatrixWorld(true); dst.updateMatrixWorld(true);
  const W = (o, n) => o.getObjectByName(n)?.getWorldQuaternion(new THREE.Quaternion()), C = {}, par = {};
  for (const t of c.tracks) { const n = t.name.split('.')[0]; if (C[n]) continue; const a = W(src, n), b = W(dst, n); if (!a || !b) continue; C[n] = a.invert().multiply(b); par[n] = dst.getObjectByName(n).parent?.name; }
  const hy = o => o.getObjectByName(SAN('hips')).getWorldPosition(new THREE.Vector3()).y, k = hy(dst) / Math.max(1e-3, hy(src));
  const q = new THREE.Quaternion(), tr = c.tracks.map(t => {
    const n = t.name.split('.')[0], v = Float32Array.from(t.values);
    if (t.name.endsWith('.quaternion') && C[n]) { const cp = C[par[n]] ? C[par[n]].clone().invert() : new THREE.Quaternion(); for (let i = 0; i < v.length; i += 4) { q.fromArray(v, i); q.premultiply(cp).multiply(C[n]).toArray(v, i); } }
    else if (t.name.endsWith('.position')) for (let i = 0; i < v.length; i++) v[i] *= k;
    const T = t.clone(); T.values = v; return T;
  });
  const out = new THREE.AnimationClip(c.name, c.duration, tr); out.userData = { ...c.userData, speed: c.userData.speed && c.userData.speed * k }; return out;
}
const bigSkin = o => { let s = null; o.traverse(m => { if (m.isSkinnedMesh && (!s || m.geometry.attributes.position.count > s.geometry.attributes.position.count)) s = m; }); return s; };
/** 궁수 모델의 오른손에 묶인 활(손에서 .12 m 넘는 정점)과 팔에 묶인 활 줄기를 접어 숨김(mx3d.ts emptyHandGeo 와 같은 방법) */
export function emptyHand(o) {
  const m = bigSkin(o), g = m.geometry.clone(); m.geometry = g;
  const P = g.attributes.position, sk = g.attributes.skinIndex, sw = g.attributes.skinWeight, B = m.skeleton.bones, J = n => B.findIndex(b => b.name === SAN(n));
  const h = J('hand.R'), hp = bindPos(m, 'hand.R'), v = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) if (domJoint(sk, sw, i) === h && v.fromBufferAttribute(P, i).distanceTo(hp) > .12) P.setXYZ(i, hp.x, hp.y, hp.z);
  for (const [bn, a, b] of [['uarm.R', 'uarm.R', 'farm.R'], ['farm.R', 'farm.R', 'hand.R']]) {
    const j = J(bn), pa = bindPos(m, a), ab = bindPos(m, b).sub(pa), L2 = ab.lengthSq();
    for (let i = 0; i < P.count; i++) if (domJoint(sk, sw, i) === j) { v.fromBufferAttribute(P, i); const t = Math.min(1, Math.max(0, v.clone().sub(pa).dot(ab) / L2)); q.copy(pa).addScaledVector(ab, t); if (v.distanceTo(q) > .15) P.setXYZ(i, q.x, q.y, q.z); }
  }
  P.needsUpdate = true; g.computeBoundingSphere(); return o;
}
/** 다 당긴 순간(t 초)의 두 손: 화살 방향(오른손→왼손), 활 줄기(위쪽을 화살 방향에 수직으로) */
export function drawPose(base, clip, t, SkeletonUtils) {
  const o = SkeletonUtils.clone(base), mx = new THREE.AnimationMixer(o), a = mx.clipAction(clip).play(); a.time = t; mx.update(0); o.updateMatrixWorld(true);
  const P = n => o.getObjectByName(SAN(n)).getWorldPosition(new THREE.Vector3()), L = P('hand.L'), R = P('hand.R'), arrow = L.clone().sub(R), span = arrow.length(); arrow.normalize();
  const up = new THREE.Vector3(0, 1, 0), axis = up.clone().addScaledVector(arrow, -up.dot(arrow)).normalize();
  return { o, L, R, arrow, axis, span, head: P('head'), chest: P('chest') };
}
/** 왼손 활(줄기 호 + 시위). 다 당긴 자세에서 줄기가 위아래로 서고 시위가 오른손 쪽에 오도록 왼손뼈 좌표로 맞춤.
 *  pull(o, on): 매 칸 시위 가운데를 오른손(on) 또는 제자리로 */
export function bowRig(base, clip, t, H, SkeletonUtils) {
  const d = drawPose(base, clip, t, SkeletonUtils), hb = d.o.getObjectByName(SAN('hand.L')), iq = hb.getWorldQuaternion(new THREE.Quaternion()).invert();
  const ax = d.axis.clone().applyQuaternion(iq), bk = d.arrow.clone().negate().applyQuaternion(iq);   // 손뼈 좌표: 줄기 방향, 시위 쪽(뒤)
  const len = .78 * H, bend = .1 * len, s = hb.getWorldScale(new THREE.Vector3()).x || 1, pts = [];
  for (let i = 0; i <= 16; i++) { const u = i / 16 * 2 - 1; pts.push(ax.clone().multiplyScalar(u * len / 2).addScaledVector(bk, (u * u) * bend - bend * .35)); }   // 끝이 시위 쪽으로 휜 호, 손은 줄기 가운데 조금 앞
  const g = new THREE.Group(); g.scale.setScalar(1 / s);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .016, 5), new THREE.MeshStandardMaterial({ color: 0x5a3a1e, roughness: .7 })));
  const top = pts[0], bot = pts[16], sg = new THREE.BufferGeometry().setFromPoints([top, top.clone().lerp(bot, .5), bot]);
  const str = new THREE.Line(sg, new THREE.LineBasicMaterial({ color: 0xe8e2d4 })); g.add(str); hb.updateMatrixWorld(true);
  const mid = top.clone().lerp(bot, .5), w = new THREE.Vector3();
  return {
    g, tips: [top, bot],
    pull(o, on) {   // on: 오른손 세계 위치를 시위 가운데로
      const P = sg.attributes.position;
      if (on) { o.getObjectByName(SAN('hand.R')).getWorldPosition(w); g.worldToLocal(w); P.setXYZ(1, w.x, w.y, w.z); } else P.setXYZ(1, mid.x, mid.y, mid.z);
      P.needsUpdate = true;
    },
  };
}
