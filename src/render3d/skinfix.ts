// 변환 모델의 뼈 묶음 바로잡기(동작 전체 점검 2026-12-23). 자동 뼈대(rig3d.py)는 가까운 뼈에 묶어서
//  - 흑기사: 늘어뜨린 칼의 끝쪽 절반이 오른발에 묶여 움직일 때 칼이 꺾임 → 칼 줄기 위의 다리 정점을 오른손으로
//  - 마법사: 손 옆 치마가 손에 묶여 손을 들면 치마가 막처럼 딸려 올라감 → 손에서 먼 치마는 엉덩이·허벅지로, 다리에서 뜬 치마는 엉덩이에 섞음
// 받은 직후 한 번만(원본 GLB 는 그대로). 뼈를 다시 심은 몸(userData.clean, tools/art/k3d/relod.ts)은 고칠 것이 없어 건너뜀.
import * as THREE from 'three';

const segDist = (p: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3) => { const ab = b.clone().sub(a), t = Math.min(1, Math.max(0, p.clone().sub(a).dot(ab) / Math.max(1e-6, ab.lengthSq()))); return p.distanceTo(ab.multiplyScalar(t).add(a)); };
function parts(m: THREE.SkinnedMesh) {
  const g = m.geometry, B = m.skeleton.bones.map(b => b.name), inv = new THREE.Matrix4().copy(m.bindMatrix).invert();
  const at = (n: string) => new THREE.Vector3().applyMatrix4(new THREE.Matrix4().copy(m.skeleton.boneInverses[B.indexOf(n)]).invert()).applyMatrix4(inv);
  return { P: g.attributes.position, sk: g.attributes.skinIndex as THREE.BufferAttribute, sw: g.attributes.skinWeight as THREE.BufferAttribute, B, at };
}
/** 뼈별 무게(큰 것 4개, 합 1)로 다시 씀 */
function put(sk: THREE.BufferAttribute, sw: THREE.BufferAttribute, i: number, W: Map<number, number>) {
  const L = [...W].filter(x => x[1] > 1e-4).sort((a, b) => b[1] - a[1]).slice(0, 4), s = L.reduce((a, x) => a + x[1], 0) || 1;
  for (let k = 0; k < 4; k++) { sk.setComponent(i, k, L[k]?.[0] ?? 0); sw.setComponent(i, k, (L[k]?.[1] ?? 0) / s); }
}
const get = (sk: THREE.BufferAttribute, sw: THREE.BufferAttribute, i: number) => { const W = new Map<number, number>(); for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > 0) W.set(sk.getComponent(i, k), (W.get(sk.getComponent(i, k)) ?? 0) + w); } return W; };

/** 세 꼭짓점의 값 차이가 .5 넘는 면(서로 다른 뼈에 묶인 두 덩어리를 잇는 막)을 뺌. ok: 가장 낮은 꼭짓점 높이 조건 */
function cut(m: THREE.SkinnedMesh, val: (i: number) => number, ok: (y: number) => boolean) {
  const ix = m.geometry.index, P = m.geometry.attributes.position; if (!ix) return; const keep: number[] = [];
  for (let i = 0; i < ix.count; i += 3) { const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)], w = t.map(val); if (Math.max(...w) - Math.min(...w) > .5 && ok(Math.min(...t.map(q => P.getY(q))))) continue; keep.push(...t); }
  m.geometry.setIndex(keep);
}
/** 다리에 잘못 묶인 칼 정점을 오른손으로. 반환: 고친 정점 수 */
export function fixBlade(m: THREE.SkinnedMesh): number {
  const { P, sk, sw, B, at } = parts(m), h = B.indexOf('handR'); if (h < 0) return 0;
  const hp = at('handR'), v = new THREE.Vector3(), dom = (i: number) => { let b = 0, w = -1; for (let k = 0; k < 4; k++) if (sw.getComponent(i, k) > w) { w = sw.getComponent(i, k); b = sk.getComponent(i, k); } return b; };
  const leg = new Set(['hips', 'thighR', 'shinR', 'footR', 'thighL', 'shinL', 'footL'].map(b => B.indexOf(b)));
  const seg = ['R', 'L'].flatMap(s => { const f = at('foot' + s), k = at('shin' + s); return [[at('thigh' + s), k], [k, f], [f, f.clone().add(f.clone().sub(k).setLength(.15))]]; }), far = (i: number) => { v.fromBufferAttribute(P, i); return Math.min(...seg.map(([a, b]) => segDist(v, a, b))); };
  // 칼 줄기 방향: 손에서 먼 칼 정점(손에 묶인 것 + 발에서 .35m 넘게 떨어진 오른발 정점)의 평균
  const fr = B.indexOf('footR'), ax = new THREE.Vector3(); let n = 0, c = 0;
  for (let i = 0; i < P.count; i++) { const d = dom(i); if (d !== h && !(d === fr && far(i) > .35)) continue; v.fromBufferAttribute(P, i).sub(hp); if (v.length() > .35) { ax.add(v.normalize()); n++; } }
  if (n < 20) return 0; ax.normalize();
  for (let i = 0; i < P.count; i++) {
    const d = dom(i); if (d !== h && !leg.has(d)) continue; v.fromBufferAttribute(P, i).sub(hp); const t = v.dot(ax), off = v.addScaledVector(ax, -t).length(), f = far(i);
    if (d === h ? t > .12 && off < .16 : t > .15 && off < .13 && f > .14) { put(sk, sw, i, new Map([[h, 1]])); c++; }   // 칼은 통째로 손에(섞인 무게가 있으면 휨)
  }
  const L = [...leg]; cut(m, i => { let w = 0; for (let k = 0; k < 4; k++) if (L.includes(sk.getComponent(i, k))) w += sw.getComponent(i, k); return w > .5 ? 1 : dom(i) === h ? 0 : .5; }, () => true);   // 칼과 다리·천을 잇는 면
  sk.needsUpdate = sw.needsUpdate = true; return c;
}
/** 긴 치마 모델: 손에 딸려 가는 치마를 떼고, 다리에서 뜬 천은 엉덩이에 섞어 덜 찢어지게. 반환: 고친 정점 수 */
export function fixRobe(m: THREE.SkinnedMesh): number {
  const { P, sk, sw, B, at } = parts(m), J = (n: string) => B.indexOf(n), hip = J('hips'), v = new THREE.Vector3(), hy = at('hips').y; if (hip < 0) return 0; let c = 0;
  const arm = ['R', 'L'].map(s => { const w = at('hand' + s), e = at('farm' + s), tip = w.clone().add(w.clone().sub(e).setLength(.17)); return { s, hand: J('hand' + s), farm: J('farm' + s), u: J('uarm' + s), w, e, sh: at('uarm' + s), tip }; });
  const legs = ['R', 'L'].map(s => ({ s, T: at('thigh' + s), K: at('shin' + s), F: at('foot' + s), toe: at('foot' + s).add(new THREE.Vector3(0, -.08, .18)) }));
  const legB = new Set(['thighR', 'shinR', 'footR', 'thighL', 'shinL', 'footL'].map(J));
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i); const W = get(sk, sw, i), n0 = c; let ch = false;
    for (const a of arm) for (const b of [a.hand, a.farm, a.u]) {
      const w = W.get(b); if (!w || v.y > hy + .12) continue;
      if (Math.min(segDist(v, a.w, a.tip), segDist(v, a.e, a.w)) < .055) continue;   // 손·소매
      W.delete(b); const th = J('thigh' + a.s), k = Math.min(1, Math.max(0, (hy - v.y) / .45)) * .4; W.set(hip, (W.get(hip) ?? 0) + w * (1 - k)); W.set(th, (W.get(th) ?? 0) + w * k); ch = true;
    }
    let lw = 0; for (const [b, w] of W) if (legB.has(b)) lw += w;
    if (lw > 0) {
      const d = Math.min(...legs.map(l => Math.min(segDist(v, l.T, l.K), segDist(v, l.K, l.F), segDist(v, l.F, l.toe)))), s = Math.min(1, Math.max(0, (d - .05) / .1)) * .75;
      if (s > 0) { for (const b of legB) { const w = W.get(b); if (w) W.set(b, w * (1 - s)); } W.set(hip, (W.get(hip) ?? 0) + lw * s); ch = true; }
    }
    if (ch) { put(sk, sw, i, W); c = n0 + 1; }
  }
  // 손·소매와 치마가 한 덩어리로 붙은 면은 손을 들면 막이 됨 → 잇는 면을 뺌
  const armB = new Set(arm.flatMap(a => [a.hand, a.farm, a.u]));
  cut(m, i => { let w = 0; for (let k = 0; k < 4; k++) if (armB.has(sk.getComponent(i, k))) w += sw.getComponent(i, k); return w; }, y => y < hy + .15);
  sk.needsUpdate = sw.needsUpdate = true; return c;
}
const FIX: Record<string, (m: THREE.SkinnedMesh) => number> = { dknight: fixBlade, mage: fixRobe };
/** 모델 이름별 바로잡기. 반환: 고친 정점 수(시험용) */
export function skinFix(id: string, root: THREE.Object3D): number {
  const f = FIX[id]; let n = 0; if (f) root.traverse(o => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh && !m.userData.clean && m.geometry.attributes.position.count > 500) n += f(m); }); return n;
}
