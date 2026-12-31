// 치마 재기(295): 마을 사람의 동작마다 치마·긴 옷 위로 나온 다리·속옷 점을 셈.  node tests/sim/skirt.ts [사람] [동작]
import './tshook.mjs';
import { rigScene, mxClip } from './rig.ts';
const THREE = await import('three'), { FOLKS, FBONES, folkGeo, folkBase } = await import('../../src/render3d/folkbody3d.ts'), { retarget } = await import('../../src/render3d/mx3d.ts');
const LEG = 0xff0000, BIT = 0x0000ff, TOP = 0x00ff00, who = process.argv[2] ? process.argv[2].split(',') : ['woman', 'woman2', 'scholar'], one = process.argv[3], rig = rigScene();
const ACTS = ['mx_npc_look', 'mx_npc_talk', 'mx_npc_sit', 'mx_npc_think', 'mx_fem_idle', 'mx_farm_hold_idle', 'mx_farm_plant', 'mx_fem_walk', 'mx_loc_walk'], N = 256;
const o0 = (x: number, y: number) => y * N + x;
for (const k of who) {
  const f = FOLKS[k]; f.leg = LEG; f.top = TOP; if (f.skirt) f.skirt[0] = BIT; const g = folkGeo(k), P = g.attributes.position, C = g.attributes.aC, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, I = g.index!, kind = new Uint8Array(P.count);
  // 다리 1, 치마 2, 윗옷(허리 아래) 3, 나머지 0
  for (let i = 0; i < P.count; i++) { const r = C.getX(i), v = C.getY(i), b = C.getZ(i); kind[i] = r > .15 && v < .02 && b < .02 && P.getY(i) < 1.0 ? 1 : b > .15 && r < .02 && v < .02 ? 2 : v > .15 && r < .02 && b < .02 && P.getY(i) < 1.03 && Math.abs(P.getX(i)) < .19 ? 3 : 0; }
  if (one === 'kinds') { console.log(k, [0, 1, 2, 3].map(q => kind.filter(x => x === q).length)); continue; }
  for (const a of ACTS.filter(a => !one || a === one)) {
    const root = folkBase(k), mx = new THREE.AnimationMixer(root), clip = retarget(mxClip(a), rig, root); mx.clipAction(clip).play(); let leg = 0, top = 0, pleat = 0; const inv = FBONES.map(() => new THREE.Matrix4()), bones = FBONES.map(b => root.getObjectByName(b[0])!); root.updateMatrixWorld(true); bones.forEach((b, i) => inv[i].copy(b.matrixWorld).invert());
    const Q = new Float32Array(P.count * 3), v = new THREE.Vector3(), t = new THREE.Vector3();
    for (let s = 0; s < 6; s++) { mx.setTime(clip.duration * (s + .5) / 6); root.updateMatrixWorld(true); const M = bones.map((b, i) => b.matrixWorld.clone().multiply(inv[i]));
      for (let i = 0; i < P.count; i++) { t.set(0, 0, 0); for (let j = 0; j < 4; j++) { const w = SW.getComponent(i, j); if (w) t.addScaledVector(v.fromBufferAttribute(P, i).applyMatrix4(M[SI.getComponent(i, j)]), w); } t.toArray(Q, i * 3); }
      const h = M[0], hx = h.elements[12], hz = h.elements[14]; void h;
      for (let d = 0; d < 8; d++) { const an = d / 8 * Math.PI * 2, cs = Math.cos(an), sn = Math.sin(an), Z = new Float32Array(N * N).fill(-9), K = new Uint8Array(N * N), Y = new Uint8Array(N * N);
        for (let q = 0; q < I.count; q += 3) { const T = [0, 1, 2].map(z => { const i = I.getX(q + z), x = Q[i * 3] - hx, y = Q[i * 3 + 1], z2 = Q[i * 3 + 2] - hz; return [(x * cs - z2 * sn + .75) / 1.5 * N, (y + .05) / 1.5 * N, x * sn + z2 * cs]; }), [A, B, D] = T, ar = (B[0] - A[0]) * (D[1] - A[1]) - (D[0] - A[0]) * (B[1] - A[1]); if (Math.abs(ar) < 1e-6) continue; const kd = kind[I.getX(q)];
          for (let y = Math.max(0, Math.ceil(Math.min(A[1], B[1], D[1]))); y <= Math.min(N - 1, Math.max(A[1], B[1], D[1])); y++) for (let x = Math.max(0, Math.ceil(Math.min(A[0], B[0], D[0]))); x <= Math.min(N - 1, Math.max(A[0], B[0], D[0])); x++) { const u = ((x - A[0]) * (D[1] - A[1]) - (D[0] - A[0]) * (y - A[1])) / ar, w = ((B[0] - A[0]) * (y - A[1]) - (x - A[0]) * (B[1] - A[1])) / ar; if (u < 0 || w < 0 || u + w > 1) continue; if (kd === 2 && ar > 0) Y[o0(x, y)]++; const z = A[2] + (B[2] - A[2]) * u + (D[2] - A[2]) * w, o = y * N + x; if (z > Z[o]) { Z[o] = z; K[o] = kd; } } }
        for (let i = 0; i < N * N; i++) if (Y[i] > 1) pleat++;
        // 그 세로줄에서 치마보다 위에 있는 다리·속옷만 셈(치마 아래로 보이는 발목은 빼고)
        for (let x = 0; x < N; x++) { let low = -1; for (let y = 0; y < N; y++) if (K[y * N + x] === 2) { low = y; break; } if (low < 0) continue; for (let y = low; y < N; y++) { const c = K[y * N + x]; if (c === 1) leg++; if (c === 3) top++; } } } }
    console.log(k.padEnd(8), a.padEnd(18), '다리', String(leg).padStart(6), ' 윗옷', String(top).padStart(6), ' 접힘', String(pleat).padStart(6));
  }
}
