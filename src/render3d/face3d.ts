// 투구 벗기(222): 투구 대신 얹는 얼굴. 허깅페이스로 만든 머리를 다시 구운 것(tools/art/k3d/face, public/lab/3d/head/<직업>.glb).
// 머리뼈에 붙는 뼈 없는 메시라 동작은 그대로 따라 움직이고, 갑옷의 목가리개 안으로 목이 들어감.
import * as THREE from 'three'; import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { a3d } from './assets3d.ts';
import { FACES } from '../data/faces.ts';
type Ld = { loadAsync(u: string): Promise<{ scene: THREE.Object3D }> };
const got = new Map<string, THREE.Mesh | 'loading' | null>();
/** 준비된 얼굴이면 true. 아직이면 받기 시작하고 false(그동안은 투구를 쓴 채) */
export function faceReady(cls: string, ldr: Ld): boolean {
  if (!FACES[cls]) return false; const g = got.get(cls); if (g !== undefined) return !!g && g !== 'loading'; got.set(cls, 'loading');
  ldr.loadAsync(a3d(`lab/3d/head/${cls}.glb`)).then(r => { let m: THREE.Mesh | null = null; r.scene.updateMatrixWorld(true); r.scene.traverse(o => { if ((o as THREE.Mesh).isMesh) m = o as THREE.Mesh; }); if (m) (m as THREE.Mesh).geometry.userData.keep = true; got.set(cls, m); }, e => { console.warn('얼굴 못 받음', cls, e); got.set(cls, null); setTimeout(() => got.delete(cls), 20000); }); return false;
}
const BAND = new Map<string, THREE.BufferGeometry>();
/** 이마의 얇은 금관(229): 머리 둘레를 재서 딱 맞게 두름. 위아래 테를 도드라지게, 앞은 세 잎과 붉은 보석 */
function band(g: THREE.Mesh, y0: number): THREE.BufferGeometry {
  const N = 72, R = new Float32Array(N), P = g.geometry.attributes.position, p = new THREE.Vector3(), cz = -.05, T = Math.PI * 2; for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(g.matrixWorld); if (Math.abs(p.y - y0) > .035) continue; const a = Math.round((Math.atan2(p.x, p.z - cz) / T + 1) * N) % N, r = Math.hypot(p.x, p.z - cz); for (let k = -2; k <= 2; k++) R[(a + k + N) % N] = Math.max(R[(a + k + N) % N], r); }
  const Q = Array.from(R, (_, i) => { let s = 0; for (let k = -3; k <= 3; k++) s += R[(i + k + N) % N]; return s / 7; }), rad = (a: number) => { const u = ((a / T) % 1 + 1) % 1 * N, i = Math.floor(u); return Q[i % N] + (Q[(i + 1) % N] - Q[i % N]) * (u - i); }, at = (a: number, y: number, o: number) => { const r = rad(a) + o; return new THREE.Vector3(Math.sin(a) * r, y0 + y + .012 * Math.cos(a), cz + Math.cos(a) * r); };
  const L: THREE.BufferGeometry[] = [], add = (b: THREE.BufferGeometry, c: number) => { const n = b.index ? b.toNonIndexed() : b, k = new THREE.Color(c), A = new Float32Array(n.attributes.position.count * 3); for (let i = 0; i < A.length; i += 3) k.toArray(A, i); n.setAttribute('color', new THREE.BufferAttribute(A, 3)); n.deleteAttribute('uv'); L.push(n); };
  const ring = [[-.019, -.012], [-.021, .006], [-.016, .011], [-.011, .006], [.011, .006], [.016, .011], [.021, .006], [.019, -.012]], M = 96, V: number[] = [], I: number[] = []; for (let i = 0; i <= M; i++) for (const [y, o] of ring) V.push(...at(i / M * T, y, o).toArray()); for (let i = 0; i < M; i++) for (let j = 0; j < 7; j++) { const a = i * 8 + j, b = a + 8; I.push(a, b, a + 1, b, b + 1, a + 1); } const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); bg.setIndex(I); bg.computeVertexNormals(); bg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(V.length / 3 * 2), 2)); add(bg, 0xd9a03a);
  for (const [a, h] of [[0, .062], [-.2, .04], [.2, .04]]) { const c = new THREE.CatmullRomCurve3([at(a, .012, .006), at(a * 1.12, .012 + h * .55, .012), at(a * 1.05, .012 + h, .012)]), t = new THREE.TubeGeometry(c, 8, .011, 6); { const P = t.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { const u = Math.floor(i / 7) / 8, m = c.getPointAt(u); v.fromBufferAttribute(P, i).sub(m).multiplyScalar(1.15 * Math.sin(Math.PI * (.22 + .76 * u))).add(m); P.setXYZ(i, v.x, v.y, v.z); } t.computeVertexNormals(); } add(t, 0xe2ac44); }
  for (const [a, r] of [[0, .017], [-.42, .009], [.42, .009]]) { const s = new THREE.SphereGeometry(r, 12, 9); s.scale(1, 1.15, .7); s.rotateY(a); const c = at(a, 0, .009); s.translate(c.x, c.y, c.z); add(s, a ? 0xe8c878 : 0xa01020); }
  const o = mergeGeometries(L)!; o.userData.keep = true; return o;
}
/** 얼굴을 씌우거나(cls) 뗌(null). 새로 붙인 메시를 돌려줌 */
export function putFace(o: THREE.Object3D, cls: string | null): THREE.Mesh | null {
  const hd = o.getObjectByName('head'); if (!hd) return null; const was = hd.getObjectByName('face'); if (was) { was.removeFromParent(); ((was as THREE.Group).children[0] as THREE.Mesh | undefined)?.traverse(n => ((n as THREE.Mesh).material as THREE.Material).dispose()); }
  const g = cls ? got.get(cls) : null; if (!cls || !g || g === 'loading') return null; const F = FACES[cls], q = new THREE.Group(); q.name = 'face'; q.scale.setScalar(F.s); q.position.set(0, F.y, F.z);
  const mt = (g.material as THREE.MeshStandardMaterial).clone(), m = new THREE.Mesh(g.geometry, mt); mt.side = THREE.FrontSide; mt.roughness = .85; mt.envMapIntensity = .6; mt.color.setRGB(.98, .84, .74); m.matrixAutoUpdate = false; m.matrix.copy(g.matrixWorld); m.castShadow = true; if (F.band != null) { let c = BAND.get(cls!); if (!c) BAND.set(cls!, c = band(g, F.band)); const r = new THREE.Mesh(c, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .5, roughness: .34, envMapIntensity: 1.6 })); r.name = 'band'; r.matrixAutoUpdate = false; r.matrix.copy(g.matrixWorld).invert(); r.castShadow = true; m.add(r); } q.add(m); hd.add(q); return m;
}
