// 186 땅에서 솟는 가시(엘프 가시 덫의 나무 가시, 마법사 서리 고리의 얼음 기둥): 실제 입체를 한 덩어리로 그림(한 번에 최대 96개, 없으면 그리지 않음)
import * as THREE from 'three';
interface One { x: number; y: number; a: number; h: number; r: number; lean: number; t: number; life: number; tw: number }
const N = 48;
/** 휘어 오르는 가시 하나(높이 1, 밑 반지름 1): 끝으로 갈수록 가늘고 x 쪽으로 굽음. ice 면 각진 여섯모 기둥 */
export function spikeGeo(ice: boolean): THREE.BufferGeometry {
  const R = ice ? 6 : 9, L = ice ? 3 : 9, p: number[] = [], c: number[] = [], ix: number[] = [];
  for (let j = 0; j <= L; j++) { const u = j / L, w = ice ? (j === L ? 0 : j === L - 1 ? .78 : 1 - u * .2) : Math.pow(1 - u, .8) * (1 + .1 * Math.sin(u * 22)), h = ice ? [0, .3, .68, 1][j] : u, b = ice ? 0 : u * u * .9;
    for (let i = 0; i < R; i++) { const a = i / R * Math.PI * 2, k = w * (ice ? 1 + .22 * ((i * 7) % 3 - 1) : 1 + .12 * Math.sin(a * 3 + u * 5)); p.push(Math.cos(a) * k + b * 5.5, h, Math.sin(a) * k); const s = ice ? .45 + .55 * u : (.5 + .5 * u) * (.82 + .18 * Math.sin(a * 5 + u * 3)); c.push(s, s, s); } }
  for (let j = 0; j < L; j++) for (let i = 0; i < R; i++) { const a = j * R + i, b = j * R + (i + 1) % R; ix.push(a, a + R, b, b, a + R, b + R); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); if (ice) g = g.toNonIndexed(); g.computeVertexNormals(); return g;
}
class Kind {
  L: One[] = []; m: THREE.InstancedMesh; private o = new THREE.Object3D();
  constructor(sc: THREE.Object3D, ice: boolean) {
    const mat = ice ? new THREE.MeshStandardMaterial({ color: 0x9fdcff, vertexColors: true, roughness: .12, metalness: .1, emissive: 0x2a7cb0, emissiveIntensity: .55, transparent: true, opacity: .86 }) : new THREE.MeshStandardMaterial({ color: 0xa08048, vertexColors: true, roughness: .78 });
    this.m = new THREE.InstancedMesh(spikeGeo(ice), mat, N); this.m.frustumCulled = false; this.m.count = 0; this.m.visible = false; this.m.castShadow = !ice; sc.add(this.m);
  }
  tick(dt: number) {
    if (!this.L.length) { if (this.m.visible) { this.m.visible = false; this.m.count = 0; } return; }
    this.L = this.L.filter(q => (q.t += dt) < q.life); const o = this.o;
    this.L.forEach((q, i) => { const up = q.t < 0 ? 0 : Math.min(1, q.t / .11), dn = Math.min(1, (q.life - q.t) / .3), k = up * (1 + .12 * Math.max(0, 1 - Math.abs(q.t - .14) / .08)) * dn; o.position.set(q.x, -.06, q.y); o.rotation.set(0, -q.a, 0); o.rotateZ(q.lean); o.rotateY(q.tw); o.scale.set(q.r * (.35 + .65 * k), Math.max(.001, q.h * k), q.r * (.35 + .65 * k)); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); });
    this.m.count = this.L.length; this.m.visible = this.L.length > 0; this.m.instanceMatrix.needsUpdate = true;
  }
}
export class Spikes {
  private k: (Kind | null)[] = [null, null];
  private sc: THREE.Object3D;
  constructor(sc: THREE.Object3D) { this.sc = sc; }
  get live() { return this.k.reduce((n, q) => n + (q?.L.length ?? 0), 0); }
  /** 스킬에 맞는 가시를 심음 */
  out(id: string, x: number, y: number, r: number, low = 1) {
    const ice = id === 'nova', i = +ice, K = this.k[i] ??= new Kind(this.sc, ice), put = (q: One) => { if (K.L.length < N) K.L.push(q); }, rows = ice ? [[8, .5, .7, .1], [16, .9, 1.2, .2]] : [[11, .95, 1.2, .1], [6, .58, .75, .16]];
    for (const [n0, q, h, w] of rows) { const n = Math.round(n0 * Math.max(.8, low)), o = Math.random(); for (let j = 0; j < n; j++) { const a = (j + o) / n * Math.PI * 2 + (Math.random() - .5) * .16, d = r * q * (.94 + Math.random() * .1), H = h * (.78 + Math.random() * .4);
      put({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, a: ice ? a : a + Math.PI, h: H, r: ice ? .1 + H * .07 : .1 + H * .03, lean: ice ? -.18 - Math.random() * .16 : .1, t: -w - Math.random() * .05, life: ice ? 1.5 : 2.3, tw: ice ? Math.random() * 6 : 0 });
      if (ice && j % 2 === 0) put({ x: x + Math.cos(a + .07) * d * .96, y: y + Math.sin(a + .07) * d * .96, a, h: H * .55, r: .1, lean: -.5, t: -w - .04, life: 1.4, tw: 2 }); } }
  }
  update(dt: number) { for (const q of this.k) q?.tick(dt); }
}
