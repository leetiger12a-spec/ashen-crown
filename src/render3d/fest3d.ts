// 281 계절 축제의 마을 장식을 장면에 세움(축제 때, 마을 가까이에서만 받아 만듦): 큰 장식·줄 장식·불빛·불꽃놀이·날리는 꽃잎, 동료 모자. 모양은 festgeo3d.ts
import * as THREE from 'three';
import { festCenter, festLines, petHat, type FestGeo } from './festgeo3d';
import { hallSkin } from './hall3d';
import { seeThru } from './see3d';
import type { FestId } from '../data/fest';
import type { Emit } from './fx3d';

type Fx = { emit(x: number, y: number, h: number, o: Emit): void; after(s: number, f: () => void): void };
const leafMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide });
/** 색: 불꽃놀이 */
const FIRE = [0xffd060, 0xff6a5a, 0x7ad0ff, 0x9aff9a, 0xff9ae0, 0xfff0c0];
const LIGHT: Record<FestId, number> = { star: 0xffd890, bloom: 0xffb8d8, fire: 0xff9a50, crop: 0xffa040 };
export class FestTown {
  g = new THREE.Group(); id: FestId | '' = ''; private shot = 2; private air = 0; private kit = seeThru(hallSkin()); private leaf = seeThru(leafMat());
  /** 불빛 자리: scene 이 빛 목록에 넣음 */
  src = { x: 0, y: 0, h: 2.2, c: 0xffd890, r: 7, a: 0, night: true, flick: 0 };
  constructor(sc: THREE.Object3D, private at: { x: number; y: number }, private tc: { x: number; y: number }, private ts: number) { this.g.name = 'fest'; sc.add(this.g); this.src.x = at.x; this.src.y = at.y + .6; }
  private put(q: FestGeo, x: number, y: number, ry = 0) { for (const [geo, mat, sh] of [[q.kit, this.kit, true], [q.leaf, this.leaf, true]] as const) { const m = new THREE.Mesh(geo, mat); m.position.set(x * this.ts, 0, y * this.ts); m.rotation.y = ry; m.castShadow = sh; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); this.g.add(m); } }
  private clear() { for (const m of [...this.g.children] as THREE.Mesh[]) { m.geometry.dispose(); this.g.remove(m); } }
  /** near 마을 가까이, night 밤(0~1) */
  update(dt: number, id: FestId | '', near: boolean, night: number, fx: Fx, low: boolean) {
    if (near && id !== this.id) { this.clear(); this.id = id; if (id) { this.put(festCenter(id), this.at.x, this.at.y, Math.PI / 4); const l = festLines(id); this.put(l, this.tc.x + .5, this.tc.y + .5); this.src.c = LIGHT[id]; } }
    const on = near && !!id; this.g.visible = on; this.src.a = on ? .9 : 0; if (!on || !dt) return; const { x, y } = this.at, r = Math.random;
    if ((this.air -= dt) <= 0) { this.air = low ? .5 : .22;
      if (id === 'star') fx.emit(x + (r() - .5) * 11, y + 3 + (r() - .5) * 11, 4.2, { c: 0xffffff, spd: 14, up: -26, life: 3.4, size: .1, spread: 10 });
      else if (id === 'bloom') fx.emit(x + (r() - .5) * 5, y + (r() - .5) * 5, 2.6, { c: r() < .5 ? 0xffb0d0 : 0xffe4ee, spd: 26, up: -24, life: 3, size: .14, spread: 8 });
      else if (id === 'fire') fx.emit(x + (r() - .5) * 9, y + 3 + (r() - .5) * 9, .4 + r() * 1.4, { c: 0xe8ff70, spd: 12, up: 8, life: 2.6, size: .13, spark: true });
      else fx.emit(x + (r() - .5) * 8, y + 2 + (r() - .5) * 8, 2.8, { c: [0xd8702a, 0xc8a030, 0xa84020][Math.floor(r() * 3)], spd: 24, up: -28, life: 2.8, size: .14, spread: 10 }); }
    if ((id === 'star' || id === 'fire') && (this.shot -= dt) <= 0) { this.shot = (night > .4 ? 2.6 : 7) + r() * 2; this.firework(fx, x - 2 + (r() - .5) * 7, y - 2 + (r() - .5) * 5, low); }
  }
  /** 꼬리를 끌고 올라가 둥글게 터짐 */
  firework(fx: Fx, x: number, y: number, low = false) {
    const c = FIRE[Math.floor(Math.random() * FIRE.length)], c2 = FIRE[Math.floor(Math.random() * FIRE.length)], H = 4.6 + Math.random() * 1.2, n = low ? 5 : 9; for (let i = 0; i < 9; i++) fx.after(i * .06, () => fx.emit(x, y, 1 + (H - 1) * (i / 8) ** .8, { n: 2, c: 0xffe0a0, spd: 6, up: -10, life: .5, size: .13, spark: true }));
    fx.after(.58, () => { for (const [u, s] of [[150, 40], [95, 110], [30, 150], [-40, 145], [-100, 95]] as const) fx.emit(x, y, H, { n, c: u % 2 ? c2 : c, spd: s, up: u, life: 1.3, size: .26, g: -46, spark: true }); fx.emit(x, y, H, { n: 4, c: 0xffffff, spd: 20, up: 10, life: .3, size: .8, spark: true }); });
    fx.after(1.25, () => fx.emit(x, y, H + .1, { n: n * 2, c: 0xffffff, spd: 120, up: 20, life: .5, size: .1, g: -60, spark: true }));
  }
}
/** 동료 머리에 씌우는 모자. 몸마다 자리·크기가 다름: [앞뒤, 위, 크기, 숙임] (머리뼈 기준 m) */
const HEAD: Record<string, [number, number, number, number]> = { wolf: [.02, .17, .105, .1], drakeling: [.02, .16, .1, .1], runeowl: [0, .2, .15, 0], irontort: [.05, .12, .1, .1] };
export function hatOn(o: THREE.Object3D, body: string, id: FestId | '') {
  const hd = o.getObjectByName('head'); if (!hd) return; const old = hd.getObjectByName('festhat'); if ((old?.userData.id ?? '') === id) return; if (old) { hd.remove(old); old.traverse(m => (m as THREE.Mesh).geometry?.dispose()); } if (!id) return;
  const [z, y, k, rx] = HEAD[body] ?? HEAD.wolf, g = new THREE.Group(), q = petHat(id); g.name = 'festhat'; g.userData.id = id; for (const [geo, mat] of [[q.kit, hallSkin()], [q.leaf, leafMat()]] as const) { if (!geo.index?.count) continue; const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); }
  hd.updateWorldMatrix(true, false); g.position.set(0, y, z); g.rotation.x = rx; g.scale.setScalar(k); hd.add(g);
}
