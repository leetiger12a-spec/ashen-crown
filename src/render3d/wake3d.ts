// 287 고레벨 보스의 둘째 모습을 장면에 붙임: 몸(뼈)에 붙는 조각과 둘레를 도는 조각, 바닥 문양. 모양은 wakegeo3d.ts. 처음 그 보스 가까이에서만 받아 만듦
import * as THREE from 'three';
import { WAKE, type WakePart } from './wakegeo3d';
import { hallSkin } from './hall3d';
import type { Shapes } from './fxshape3d';

const GEO = new Map<string, WakePart[]>(); let mat: THREE.Material | undefined;
/** 돋아나는 모양(0~1): 살짝 넘쳤다가 제 크기로 */
export const growK = (t: number) => t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
export class WakeFx {
  readonly g = new THREE.Group(); private L: { h: THREE.Group; m: THREE.Mesh; p: WakePart }[] = []; private k = 0; private ring = 0;
  constructor(o: THREE.Object3D, readonly mid: string) {
    if (!GEO.has(mid)) GEO.set(mid, WAKE[mid]()); mat ??= hallSkin(); this.g.name = 'wake'; o.add(this.g); let sk: THREE.Skeleton | undefined; o.traverse(n => { const s = n as THREE.SkinnedMesh; if (s.isSkinnedMesh && !sk) sk = s.skeleton; });
    for (const p of GEO.get(mid)!) {
      const h = new THREE.Group(), m = new THREE.Mesh(p.geo, mat), i = p.bone ? sk?.bones.findIndex(b => b.name === p.bone) ?? -1 : -1; m.castShadow = false; m.scale.setScalar(.001); h.position.set(...p.at); h.rotation.x = p.tilt ?? 0; h.add(m);
      if (i >= 0) { const b = new THREE.Group(); b.matrixAutoUpdate = false; b.matrix.copy(sk!.boneInverses[i]); b.name = 'wake'; b.add(h); sk!.bones[i].add(b); } else this.g.add(h);   // 뼈의 처음 자리를 되돌려, at 을 몸 기준 그대로 씀
      this.L.push({ h, m, p });
    }
    this.show(false);
  }
  private show(v: boolean) { for (const q of this.L) q.h.visible = v; }
  /** on 둘째 모습인가, dead 쓰러지는 중(사그라듦) */
  update(dt: number, time: number, on: boolean, dead = false) {
    this.k = Math.max(0, Math.min(1, this.k + (on && !dead ? dt / 1.3 : -dt / (dead ? 1.4 : .3)))); const v = this.k > .001; this.show(v); if (!v) return;
    this.L.forEach(({ h, m, p }, i) => { m.scale.setScalar(Math.max(.001, growK(Math.min(1, this.k * 1.5 - i * .5 / this.L.length)))); if (p.axis) m.rotation[p.axis] = time * (p.v ?? 0); if (p.bob) h.position.y = p.at[1] + Math.sin(time * 1.4 + i) * p.bob; });
  }
  /** 바닥 문양과 튀는 빛(2초마다) */
  ground(dt: number, S: Shapes, c: number, x: number, y: number, r: number) { if ((this.ring -= dt) > 0) return; this.ring = 2; S.disk('rune', x, y, c, r * .96, r, 2.3, .85, .045); }
}
export const wakes = (mid: string) => mid in WAKE;
