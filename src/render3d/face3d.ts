// 투구 벗기(222): 투구 대신 얹는 얼굴. 허깅페이스로 만든 머리를 다시 구운 것(tools/art/k3d/face, public/lab/3d/head/<직업>.glb).
// 머리뼈에 붙는 뼈 없는 메시라 동작은 그대로 따라 움직이고, 갑옷의 목가리개 안으로 목이 들어감.
import * as THREE from 'three';
import { a3d } from './assets3d.ts';
import { FACES } from '../data/faces.ts';
type Ld = { loadAsync(u: string): Promise<{ scene: THREE.Object3D }> };
const got = new Map<string, THREE.Mesh | 'loading' | null>();
/** 준비된 얼굴이면 true. 아직이면 받기 시작하고 false(그동안은 투구를 쓴 채) */
export function faceReady(cls: string, ldr: Ld): boolean {
  if (!FACES[cls]) return false; const g = got.get(cls); if (g !== undefined) return !!g && g !== 'loading'; got.set(cls, 'loading');
  ldr.loadAsync(a3d(`lab/3d/head/${cls}.glb`)).then(r => { let m: THREE.Mesh | null = null; r.scene.updateMatrixWorld(true); r.scene.traverse(o => { if ((o as THREE.Mesh).isMesh) m = o as THREE.Mesh; }); if (m) (m as THREE.Mesh).geometry.userData.keep = true; got.set(cls, m); }, e => { console.warn('얼굴 못 받음', cls, e); got.set(cls, null); setTimeout(() => got.delete(cls), 20000); }); return false;
}
/** 얼굴을 씌우거나(cls) 뗌(null). 새로 붙인 메시를 돌려줌 */
export function putFace(o: THREE.Object3D, cls: string | null): THREE.Mesh | null {
  const hd = o.getObjectByName('head'); if (!hd) return null; const was = hd.getObjectByName('face'); if (was) { was.removeFromParent(); ((was as THREE.Group).children[0] as THREE.Mesh | undefined)?.traverse(n => ((n as THREE.Mesh).material as THREE.Material).dispose()); }
  const g = cls ? got.get(cls) : null; if (!cls || !g || g === 'loading') return null; const F = FACES[cls], q = new THREE.Group(); q.name = 'face'; q.scale.setScalar(F.s); q.position.set(0, F.y, F.z);
  const mt = (g.material as THREE.MeshStandardMaterial).clone(), m = new THREE.Mesh(g.geometry, mt); mt.side = THREE.FrontSide; mt.roughness = .85; mt.envMapIntensity = .6; mt.color.setRGB(.98, .84, .74); m.matrixAutoUpdate = false; m.matrix.copy(g.matrixWorld); m.castShadow = true; q.add(m); hd.add(q); return m;
}
