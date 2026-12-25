// 브라우저 없이 코드 몸·무기를 그려 보는 작은 그리개(205): 정점 색(aC)·재질 종류(aM.z)만 써서 z 버퍼로 칠함. 모양·빛깔·자세를 확인하고 가방 그림을 만드는 데 씀
// 게임의 셰이더(비늘 결·털 결)는 없으므로 실제 화면보다 밋밋함. 마지막 확인은 화면 사진으로
import * as THREE from 'three';
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

export interface Shot { w: number; h: number; ss?: number; /** 보는 쪽(카메라가 있는 방향) */ dir: [number, number, number]; at: [number, number, number]; /** 세로로 담기는 길이(m) */ tall: number; roll?: number; bg?: [number, number, number] | null; key?: [number, number, number] }
const crc = (() => { const T = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; }); return (b: Buffer) => { let c = -1; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }; })();
export function png(px: Uint8Array, w: number, h: number): Buffer { const raw = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) Buffer.from(px.buffer, y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1); const ch = (t: string, d: Buffer) => { const o = Buffer.alloc(12 + d.length); o.writeUInt32BE(d.length, 0); o.write(t, 4); d.copy(o, 8); o.writeUInt32BE(crc(o.subarray(4, 8 + d.length)), 8 + d.length); return o; }, H = Buffer.alloc(13); H.writeUInt32BE(w, 0); H.writeUInt32BE(h, 4); H[8] = 8; H[9] = 6; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', H), ch('IDAT', deflateSync(raw)), ch('IEND', Buffer.alloc(0))]); }
const LITK = new Set([7, 8, 12]);
/** 물체(뼈대 몸이면 지금 자세)를 그림 한 장으로 */
export function peek(objs: THREE.Object3D[], s: Shot): Uint8Array {
  const S = s.ss ?? 2, W = s.w * S, H = s.h * S, Z = new Float32Array(W * H).fill(-1e9), C = new Float32Array(W * H * 3), A = new Uint8Array(W * H), G = new Float32Array(W * H * 3);
  const f = new THREE.Vector3(...s.dir).normalize(), r = new THREE.Vector3(0, 1, 0).cross(f).normalize(), u = f.clone().cross(r), c = new THREE.Vector3(...s.at), k = H / s.tall;
  if (s.roll) { const a = s.roll, r0 = r.clone(), u0 = u.clone(); r.copy(r0).multiplyScalar(Math.cos(a)).addScaledVector(u0, Math.sin(a)); u.copy(u0).multiplyScalar(Math.cos(a)).addScaledVector(r0, -Math.sin(a)); }
  const L1 = new THREE.Vector3(...(s.key ?? [.5, .9, .7])).normalize(), L2 = new THREE.Vector3(-.8, .25, -.6).normalize(), v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const o of objs) { o.updateMatrixWorld(true); o.traverse(q => { const m = q as THREE.Mesh; if (!m.isMesh || !m.visible || m.userData.xr) return; const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, K = g.attributes.aC, M = g.attributes.aM, sk = (m as THREE.SkinnedMesh).isSkinnedMesh ? m as THREE.SkinnedMesh : null, I = g.index?.array, cnt = P.count, sx = new Float32Array(cnt), sy = new Float32Array(cnt), sz = new Float32Array(cnt), nn = new Float32Array(cnt * 3);
    if (sk) sk.skeleton.update(); nm.getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < cnt; i++) { v.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i); if (sk) { const e = v.clone().addScaledVector(n, .01); sk.applyBoneTransform(i, v); sk.applyBoneTransform(i, e); v.applyMatrix4(m.matrixWorld); e.applyMatrix4(m.matrixWorld); n.copy(e.sub(v)).normalize(); } else { v.applyMatrix4(m.matrixWorld); n.applyMatrix3(nm).normalize(); } v.sub(c); sx[i] = W / 2 + v.dot(r) * k; sy[i] = H / 2 - v.dot(u) * k; sz[i] = v.dot(f); nn.set([n.x, n.y, n.z], i * 3); }
    const T = I ? I.length : cnt, mc = (m.material as THREE.MeshStandardMaterial)?.color;
    for (let t = 0; t < T; t += 3) { const a = I ? I[t] : t, b = I ? I[t + 1] : t + 1, d = I ? I[t + 2] : t + 2, x0 = sx[a], y0 = sy[a], x1 = sx[b], y1 = sy[b], x2 = sx[d], y2 = sy[d], ar = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (Math.abs(ar) < 1e-9) continue;
      const kind = M ? Math.round(M.getZ(a)) : 0, fire = kind === 12, lit = LITK.has(kind), xa = Math.max(0, Math.ceil(Math.min(x0, x1, x2) - .5)), xb = Math.min(W - 1, Math.floor(Math.max(x0, x1, x2) - .5)), ya = Math.max(0, Math.ceil(Math.min(y0, y1, y2) - .5)), yb = Math.min(H - 1, Math.floor(Math.max(y0, y1, y2) - .5));
      for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) { const px = x + .5, py = y + .5, w1 = ((px - x0) * (y2 - y0) - (x2 - x0) * (py - y0)) / ar, w2 = ((x1 - x0) * (py - y0) - (px - x0) * (y1 - y0)) / ar, w0 = 1 - w1 - w2; if (w0 < -1e-5 || w1 < -1e-5 || w2 < -1e-5) continue; const z = w0 * sz[a] + w1 * sz[b] + w2 * sz[d], i = y * W + x; if (z <= Z[i]) continue;
        const cl = (j: number) => K ? w0 * K.getComponent(a, j) + w1 * K.getComponent(b, j) + w2 * K.getComponent(d, j) : [mc?.r ?? .5, mc?.g ?? .5, mc?.b ?? .5][j];
        if (fire) { for (let j = 0; j < 3; j++) G[i * 3 + j] = Math.min(1.4, G[i * 3 + j] + cl(j) * .35); if (!A[i]) A[i] = 2; continue; }
        n.set(w0 * nn[a * 3] + w1 * nn[b * 3] + w2 * nn[d * 3], w0 * nn[a * 3 + 1] + w1 * nn[b * 3 + 1] + w2 * nn[d * 3 + 1], w0 * nn[a * 3 + 2] + w1 * nn[b * 3 + 2] + w2 * nn[d * 3 + 2]).normalize(); if (n.dot(f) < 0) n.negate();
        const met = M ? M.getX(a) : 0, ro = M ? M.getY(a) : .7, dif = .26 + .16 * n.y + Math.max(0, n.dot(L1)) * .95 + Math.max(0, n.dot(L2)) * .3, h = L1.clone().add(f).normalize(), sp = Math.max(0, n.dot(h)) ** (4 + 90 * (1 - ro) ** 2) * (.25 + .9 * met) * (1.2 - ro), rim = (1 - Math.max(0, n.dot(f))) ** 3 * .25; Z[i] = z; A[i] = 1; for (let j = 0; j < 3; j++) { const q = cl(j); C[i * 3 + j] = lit ? q * 1.5 : q * dif + (met > .3 ? q * 1.6 : 1) * sp + rim * (.3 + q); } }
    } }); }
  const out = new Uint8Array(s.w * s.h * 4), bg = s.bg === null ? null : s.bg ?? [.12, .13, .16];
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { let R = 0, g = 0, B = 0, al = 0; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const q = (y * S + j) * W + x * S + i, on = A[q] === 1; al += on ? 1 : A[q] ? .5 : 0; const p = (e: number) => (on ? C[q * 3 + e] : bg ? bg[e] ** 2.2 : 0) + G[q * 3 + e]; R += p(0); g += p(1); B += p(2); }
    const nS = S * S, a = bg ? 1 : al / nS, tm = (v0: number) => { const v1 = v0 / nS / (bg ? 1 : Math.max(.02, a)), t = v1 / (1 + .18 * v1); return Math.round(255 * Math.min(1, Math.max(0, t)) ** (1 / 2.2)); }; out.set([tm(R), tm(g), tm(B), Math.round(a * 255)], (y * s.w + x) * 4); }
  return out;
}
/** 여러 장을 한 줄로 이어 저장 */
export function sheet(file: string, L: Uint8Array[], w: number, h: number, cols = L.length) { const rows = Math.ceil(L.length / cols), o = new Uint8Array(w * cols * h * rows * 4); L.forEach((p, i) => { for (let y = 0; y < h; y++) o.set(p.subarray(y * w * 4, (y + 1) * w * 4), ((Math.floor(i / cols) * h + y) * w * cols + (i % cols) * w) * 4); }); writeFileSync(file, png(o, w * cols, h * rows)); }
