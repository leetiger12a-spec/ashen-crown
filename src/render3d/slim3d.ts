// 가벼운 화질(3D v154, 189): 화면에 오르는 집·성벽·나무·풀의 삼각형을 기기에서 바로 줄임. 꼭짓점은 그대로 두고 잇는 순서(index)만 새로 만들어
// 뼈대·색·재질이 모두 그대로 맞음. 줄이는 셈은 별도 스레드에서 한 번에 하나씩(296: 화면을 그리는 줄에서 하던 때는 A17 이 마을·달리기에서 최대 0.62초 멈춤).
import * as THREE from 'three';
import { ask, canWork } from './geowork.ts';
// @ts-expect-error three 에 이 파일의 형 선언이 없음
import { MeshoptSimplifier as MS } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';

/** 뼈대 있는 몸(몬스터·사람)은 lowdraw 가 보이는 크기에 맞춰 고르므로 여기서는 건드리지 않음. 집·성벽: 틈이 벌어지지 않게 err 를 m 로 정하고 덜 줄임. 풀: 수백 포기라 한 포기를 절반 아래로 */
export type SlimKind = 'solid' | 'tuft';
export const SLIM = { solid: { min: 300, keep: .3, floor: 200, max: 60000, err: .025 }, tuft: { min: 24, keep: .4, floor: 12, max: 300, err: .06 } };
export const slimTarget = (tri: number, k: SlimKind = 'solid') => tri < SLIM[k].min ? tri : Math.min(tri, SLIM[k].max, Math.max(SLIM[k].floor, Math.round(tri * SLIM[k].keep)));
const kindOf = (m: THREE.Mesh): SlimKind => (m as THREE.InstancedMesh).isInstancedMesh && (m as THREE.InstancedMesh).instanceMatrix.count > 200 && triOf(m.geometry) < 300 ? 'tuft' : 'solid';
const F32 = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => { if (!(a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute && a.itemSize === 3 && a.array instanceof Float32Array) return a.array.slice(0, a.count * 3); const o = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { o[i * 3] = a.getX(i); o[i * 3 + 1] = a.getY(i); o[i * 3 + 2] = a.getZ(i); } return o; };
/** 실제로 그리는 면만(뒤에 붙은 그림자용 면 목록은 뺌) */
const triOf = (g: THREE.BufferGeometry) => Math.min(g.index?.count ?? g.attributes.position?.count ?? 0, g.drawRange.count) / 3;
export const slimReady: Promise<void> = MS.ready;
/** 셈에 넣을 배열만 베껴 냄(원래 모형은 그대로) */
function slimIn(g: THREE.BufferGeometry) {
  const p = g.attributes.position, n = g.attributes.normal; if (!p) return null;
  const idx = g.index ? Uint32Array.from((g.index.array as Uint32Array).subarray(0, triOf(g) * 3)) : Uint32Array.from({ length: p.count - p.count % 3 }, (_, i) => i);
  return { idx, pos: F32(p), nor: n ? F32(n) : new Float32Array(p.count * 3) };
}
export function slimRun(idx: Uint32Array, pos: Float32Array, nor: Float32Array, target: number, k: SlimKind): Uint32Array | null {
  const [out] = MS.simplifyWithAttributes(idx, pos, 3, nor, 3, [.35, .35, .35], null, target * 3, SLIM[k].err, k === 'solid' ? ['Permissive', 'ErrorAbsolute'] : ['Permissive', 'Prune']);
  return out.length >= 3 && out.length < idx.length ? out as Uint32Array : null;
}
export function slimIndex(g: THREE.BufferGeometry, target: number, k: SlimKind = 'solid'): Uint32Array | null { const a = slimIn(g); return a && slimRun(a.idx, a.pos, a.nor, target, k); }
type Src = { slimOf?: THREE.BufferGeometry };
export class Slim3D {
  on = false; private done = new WeakMap<THREE.BufferGeometry, { n: number; pa: unknown; g: THREE.BufferGeometry | null }>(); private t = 0; private wait: [THREE.BufferGeometry, SlimKind][] = []; private ok = false; /** 스레드에 맡긴 것이 있음 */ private busy = false; /** 막 줄인 것이 있어 바로 끼워야 함 */ private fresh = false;
  constructor() { void slimReady.then(() => { this.ok = true; }); }
  /** 매 화면: 0.4초마다 새로 나온 모형을 찾고, 한 화면에 하나씩 줄임 */
  tick(sc: THREE.Object3D, dt: number) {
    if (!this.on || !this.ok) return;
    this.t -= dt; if (this.busy) return; if (this.t <= 0 || this.fresh) this.scan(sc);
    const g = this.wait.pop(); if (g) this.make(...g);
  }
  /** 다 줄인 것은 화면에 끼우고, 새로 나온 것은 차례에 넣음 */
  private scan(sc: THREE.Object3D) {
    this.t = .4; this.fresh = false; this.wait.length = 0; const seen = new Set<THREE.BufferGeometry>();
    sc.traverseVisible(o => {
      const m = o as THREE.Mesh; if (!m.isMesh || (m as THREE.SkinnedMesh).isSkinnedMesh || m.userData.rows || m.geometry.userData.keep || m.geometry.drawRange.start || Array.isArray(m.material) || m.geometry.groups.length > 1 || m.geometry.morphAttributes.position) return; const g0 = m.geometry; if ((g0.userData as Src).slimOf || triOf(g0) < SLIM[kindOf(m)].min) return;
      const d = this.done.get(g0); if (d && d.n === triOf(g0) && d.pa === g0.attributes.position) { if (d.g) m.geometry = d.g; return; }
      if (!seen.has(g0)) { seen.add(g0); this.wait.push([g0, kindOf(m)]); }
    });
  }
  private make(g: THREE.BufferGeometry, k: SlimKind) {
    const n = triOf(g), pa = g.attributes.position, to = slimTarget(n, k);
    const put = (ix: Uint32Array | null) => { let s: THREE.BufferGeometry | null = null; if (ix) { s = new THREE.BufferGeometry(); for (const k in g.attributes) s.setAttribute(k, g.attributes[k]); s.setIndex(new THREE.BufferAttribute(ix, 1)); s.boundingBox = g.boundingBox; s.boundingSphere = g.boundingSphere; s.userData = { ...g.userData, slimOf: g }; } this.done.set(g, { n, pa, g: s }); this.fresh = true; };
    const here = () => { try { put(slimIndex(g, to, k)); } catch { put(null); } };   // 줄이지 못하면 그대로
    if (!canWork()) { here(); return; }
    const a = slimIn(g); if (!a) { put(null); return; }
    this.busy = true; ask({ k: 'slim', ...a, target: to, kind: k }, [a.idx.buffer, a.pos.buffer, a.nor.buffer] as ArrayBuffer[])
      .then(p => { if (g.attributes.position === pa && triOf(g) === n) put(p.ix as Uint32Array | null); }, () => { if (canWork()) put(null); })   // 스레드가 죽었으면 다음 차례에 여기서 바로
      .finally(() => { this.busy = false; });
  }
  /** 다른 화질로 바꾸면 원래 모형으로 */
  off(sc: THREE.Object3D) { this.on = false; this.wait.length = 0; sc.traverse(o => { const m = o as THREE.Mesh, g = m.isMesh ? (m.geometry.userData as Src).slimOf : undefined; if (g) m.geometry = g; }); }
}
