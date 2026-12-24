// 재질 미리 준비(3D v138): 처음 가는 지역에서 재질 프로그램 열댓 개가 한 장면에 몰려 만들어지며 멈칫하던 것을, 싸우지 않는 동안 하나씩 미리 만들어 둠.
// 그림은 바뀌지 않음. 만드는 일은 그래픽 장치가 뒤에서 하고(compileAsync), 끝나면 다음 것으로 넘어감.
import * as THREE from 'three';

export const WARM = { gap: .2, look: 12, layer: 7, ms: 4, again: [3, 6, 12, 25, 60] };   // 하나 만들고 쉬는 시간(초), 이미 만들어진 것은 한 번에 몇 개까지 훑는지, 다 만든 뒤 늦게 받은 모델이 있는지 다시 훑는 때(초). layer 그려 볼 때만 쓰는 층, ms 한 장면에서 그려 보는 데 쓰는 시간
/** 같은 재질이라도 프로그램이 갈리는 조건: 뼈·묶음·색·그림자 받기 */
export const kindOf = (o: THREE.Mesh) => [(o as THREE.SkinnedMesh).isSkinnedMesh, (o as THREE.InstancedMesh).isInstancedMesh, !!(o as THREE.InstancedMesh).instanceColor, o.receiveShadow, !!o.geometry?.attributes.uv, o.geometry?.attributes.color?.itemSize ?? 0].map(Number).join('');
/** 장면에 있는 그릴 것(숨은 지역 것까지) 가운데 재질과 조건이 서로 다른 것 하나씩 */
export function kinds(sc: THREE.Object3D, seen = new Map<THREE.Material, Set<string>>()): THREE.Mesh[] {
  const out: THREE.Mesh[] = []; sc.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh || Array.isArray(m.material) || !m.geometry) return; const k = kindOf(m), s = seen.get(m.material) ?? new Set(); if (s.has(k)) return; s.add(k); seen.set(m.material, s); out.push(m); }); return out;
}
type Rend = Pick<THREE.WebGLRenderer, 'compileAsync' | 'render'> & { info: { programs: unknown[] | null } };
/** 그 물체만 세모 하나로 실제로 그려 봄. 프로그램을 만들기만 하면 장치가 첫 그리기까지 일을 미뤄 멈칫함이 그대로였음(재 봄: 1.6~2.6초 → 0.4초, 소프트웨어 그리기).
 *  본 그림 바로 앞에 부르므로 화면에는 안 남음(본 그림이 지우고 그림). 층(layer) 하나를 따로 써서 다른 것은 안 그림 */
export function touch(o: THREE.Object3D, r: Pick<Rend, 'render'>, cam: THREE.Camera, sc: THREE.Scene) {
  const m = o as THREE.InstancedMesh, g = m.geometry, own = !o.parent; if (own) sc.add(o); else { let a: THREE.Object3D | null = o; while (a.parent) a = a.parent; if (a !== sc) return; }   // 그새 빠진 물체
  const up: [THREE.Object3D, boolean][] = []; for (let a: THREE.Object3D | null = o; a; a = a.parent) { up.push([a, a.visible]); a.visible = true; }
  const was = { n: m.count, cull: o.frustumCulled, lay: o.layers.mask, cam: cam.layers.mask, s: g.drawRange.start, c: g.drawRange.count }; o.frustumCulled = false; o.layers.set(WARM.layer); cam.layers.set(WARM.layer); if (m.isInstancedMesh) m.count = 1; g.setDrawRange(0, 3);
  try { r.render(sc, cam); } finally { g.setDrawRange(was.s, was.c); if (m.isInstancedMesh) m.count = was.n; o.frustumCulled = was.cull; o.layers.mask = was.lay; cam.layers.mask = was.cam; for (const [a, v] of up) a.visible = v; if (own) sc.remove(o); }
}
export class Warm {
  private q: THREE.Object3D[] | null = null; private t = 0; private busy = false; /** 재질을 버리지 않게 쥐고 있음(버리면 프로그램도 사라짐) */ private keep: THREE.Object3D[] = []; /** 프로그램은 만들었고 그려 볼 차례 */ private ready: THREE.Object3D[] = [];
  private seen = new Map<THREE.Material, Set<string>>(); private n = 0; private mobs: () => THREE.Object3D[];
  constructor(mobs: () => THREE.Object3D[]) { this.mobs = mobs; }
  get kept() { return this.keep.length; }
  get done() { return !!this.q && !this.q.length && !this.busy && !this.ready.length; }
  /** 그림자를 켜고 끄면 프로그램이 달라지므로 처음부터 */
  reset() { this.q = null; this.ready = []; this.seen = new Map(); this.n = 0; }
  /** 본 그림 바로 앞에서 부름 */
  tick(dt: number, quiet: boolean, r: Rend, cam: THREE.Camera, sc: THREE.Scene, now = () => performance.now()) {
    if (this.busy || !quiet || (this.t -= dt) > 0) return;
    if (this.ready.length) { const t0 = now(); do { const o = this.ready.shift()!; try { touch(o, r, cam, sc); } catch (e) { console.warn('재질 준비 건너뜀', o.name, e); } } while (this.ready.length && now() - t0 < WARM.ms); this.t = this.ready.length ? WARM.gap / 4 : WARM.gap; return; }
    this.t = WARM.gap; if (!this.q) { sc.traverse(o => { if ((o as THREE.Light).isLight) o.layers.enable(WARM.layer); }); this.q = [...kinds(sc, this.seen), ...this.mobs()]; this.keep = [...this.q]; }
    else if (!this.q.length) { this.t = WARM.again[Math.min(this.n++, WARM.again.length - 1)]; this.q = kinds(sc, this.seen); return; }
    const n = r.info.programs?.length ?? 0, L: THREE.Object3D[] = [], P: Promise<unknown>[] = []; for (let i = 0; i < WARM.look && this.q.length; i++) { const o = this.q.shift()!; P.push(r.compileAsync(o, cam, sc).catch(() => {})); if ((r.info.programs?.length ?? 0) > n) { L.push(o); break; } }   // 새 프로그램을 만든 것만 그려 봄(다 그리면 온 지역 자료 50~80MB 가 그래픽 메모리에 올라감)
    if (P.length) { this.busy = true; void Promise.all(P).then(() => { this.busy = false; this.ready.push(...L); this.t = Math.min(this.t, WARM.gap / 4); }); }
  }
}
