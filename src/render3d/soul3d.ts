// 영혼석 모양과 무기 손 곁에 떠 도는 돌(178). 빛깔마다 실루엣이 다름: 잿불 = 뒤틀린 불꽃 결정, 깊은 물 = 물방울, 질풍 = 휜 칼깃
// 겉모습 3단계: 껍질 붙은 원석 → 쇠 발톱에 물린 돌 → 금 테와 새끼 결정이 도는 돌. 강화 빛과 따로(칼은 건드리지 않음)
import * as THREE from 'three';
import { Kit } from './hallgeo3d.ts';
import { V, rnd, ring } from './depthgeo3d.ts';
import { one } from './depthlook.ts';
import { SOUL, soulStage, type SoulK } from '../data/soul.ts';
const T2 = Math.PI * 2, C = (h: number, k = 1) => new THREE.Color(h).multiplyScalar(k), GLOW = 3, IRON = 2, STONE = 0;
/** 깎은 면이 선 보석: 옆모습 pr[반지름, 높이], n 각, 비틀림 tw, 납작함 fl, 휨 bend. 면마다 밝기를 달리하고 모서리를 밝힘 */
export function gem(m: Kit, pr: [number, number][], n: number, tw = 0, fl = 1, bend = 0, k = 1) {
  const at = (j: number, i: number) => { const [r, y] = pr[j], a = i / n * T2 + tw * y / .3 + (j % 2 ? Math.PI / n : 0), b = bend * (y / .3) ** 2; return V(Math.cos(a) * r + b, y, Math.sin(a) * r * fl); }, mid = (j: number) => V(bend * (pr[j][1] / .3) ** 2, pr[j][1], 0);
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, o: THREE.Vector3, s: number) => { const N = b.clone().sub(a).cross(c.clone().sub(a)); if (N.lengthSq() < 1e-12) return; N.normalize(); const g = a.clone().add(b).add(c).divideScalar(3); let q = [a, b, c]; if (N.dot(g.clone().sub(o)) < 0) { N.negate(); q = [a, c, b]; } const L = .5 + .5 * N.dot(V(-.45, .8, .4)), e = q.map(p => p.clone().lerp(g, .1)); const col = (z: number) => C(0xffffff, z); const w = q.map(p => m.vert(p, N, col(k * (.55 + .5 * L)), 0, 0)), u = e.map(p => m.vert(p, N, col(k * s * (.05 + .85 * L ** 3)), 0, 0)); m.I.push(u[0], u[1], u[2]); for (let i = 0; i < 3; i++) { const h = (i + 1) % 3; m.I.push(w[i], w[h], u[h], w[i], u[h], u[i]); } };
  m.as(GLOW, 0, () => { for (let j = 0; j < pr.length - 1; j++) for (let i = 0; i < n; i++) { const o = mid(j).add(mid(j + 1)).multiplyScalar(.5), s = .75 + .5 * rnd(i + j * 7, n), a = at(j, i), b = at(j, i + 1), c = at(j + 1, i), d = at(j + 1, i + 1); if (j % 2) { tri(a, b, d, o, s); tri(a, d, c, o, s * 1.12); } else { tri(a, b, c, o, s); tri(b, d, c, o, s * 1.12); } } });
}
const SHAPE: Record<SoulK, (m: Kit, s?: number) => void> = {
  r: (m, s = 1) => gem(m, [[.001, -.13 * s], [.055 * s, -.07 * s], [.085 * s, .02 * s], [.062 * s, .1 * s], [.03 * s, .18 * s], [.001, .25 * s]], 5, .9, .9),
  b: (m, s = 1) => gem(m, [[.001, -.13 * s], [.05 * s, -.115 * s], [.088 * s, -.06 * s], [.096 * s, .0], [.074 * s, .07 * s], [.036 * s, .14 * s], [.001, .22 * s]], 9),
  g: (m, s = 1) => gem(m, [[.001, -.17 * s], [.05 * s, -.08 * s], [.074 * s, .02 * s], [.055 * s, .12 * s], [.001, .25 * s]], 6, .15, .42, .07 * s),
};
/** 떠 있는 돌 한 벌(원점 = 돌 가운데). st 1~3 */
export function soulGeo(k: SoulK, st: number) {
  const m = new Kit(); SHAPE[k](m, st === 1 ? .82 : 1);
  if (st === 1) for (let i = 0; i < 9; i++) { const a = i * 2.399, y = -.115 + .1 * rnd(i, 1), r = .052 + .022 * rnd(i, 2), s0 = m.P.length / 3; m.as(STONE, 0, () => m.skin((b, v) => { const t = v * Math.PI, q = 1 + .22 * Math.sin(b * 2 + i) + .14 * Math.cos(b * 3 + t * 2); return V(Math.cos(b) * Math.sin(t) * .036 * q, Math.cos(t) * .03 * q, Math.sin(b) * Math.sin(t) * .034 * q); }, 9, 6, (_b, v) => C(0x54484c, 1.2 - .5 * v), 0)); m.moveFrom(s0, new THREE.Matrix4().compose(V(Math.cos(a) * r, y, Math.sin(a) * r), new THREE.Quaternion().setFromEuler(new THREE.Euler(i, i * 2, i)), V(1, .8, 1))); }
  else { const F = st === 3 ? C(0xd8a848, 1.1) : C(0x645c58, 1.15), n = st === 3 ? 5 : 4, fl = k === 'g' ? .5 : 1, R = k === 'b' ? .108 : .1; m.lathe(IRON, V(0, -.2, 0), [[0, 0], [.012, .006], [.024, .026], [.018, .04], [.034, .052], [.05, .06], [.05, .072], [0, .074]], 14, () => F);
    for (let i = 0; i < n; i++) { const a = i / n * T2 + .3, d = (r: number, y: number) => V(Math.cos(a) * r + (k === 'g' ? .07 * (Math.max(0, y) / .3) ** 2 : 0), y, Math.sin(a) * r * fl); m.pipe(IRON, [d(.035, -.14), d(R * .9, -.09), d(R, 0), d(R * .82, .07), d(R * (st === 3 ? .95 : .6), st === 3 ? .115 : .1)], u => .0105 * (1 - .75 * u), F, 14, 7); if (st === 3) m.blob(IRON, d(R * .96, .122), V(.009, .009, .009), C(0xf0d080, 1.2), 8, 6); }
    if (st === 3) { ring(m, IRON, V(0, -.03, 0), R * 1.06, .008, F, 'y', 40, fl); for (let i = 0; i < 10; i++) { const a = i / 10 * T2; m.blob(IRON, V(Math.cos(a) * R * 1.09, -.03, Math.sin(a) * R * 1.09 * fl), V(.008, .011, .008), C(0xf0d080, 1.15), 7, 5); } } }
  return m.done();
}
/** 도는 새끼 결정 하나 */
export const chipGeo = (k: SoulK) => { const m = new Kit(); SHAPE[k](m, .27); return m.done(); };
export const soulGeos = () => { const o: Record<string, THREE.BufferGeometry> = {}; for (const k of ['r', 'b', 'g'] as const) for (const s of [1, 2, 3]) o[`soul${k}${s}`] = soulGeo(k, s); return o; };
/** 무기 손 바깥에 떠서 따라다니는 돌 */
export class SoulStone {
  g = new THREE.Group(); private key = ''; private body?: THREE.InstancedMesh; private chips: THREE.InstancedMesh[] = []; private at = new THREE.Vector3(); private to = new THREE.Vector3(); private acc = 0; private born = false; private geo = new Map<string, THREE.BufferGeometry>();
  private emit: (x: number, y: number, h: number, c: number, k: SoulK) => void;
  constructor(emit: (x: number, y: number, h: number, c: number, k: SoulK) => void) { this.emit = emit; this.g.visible = false; }
  private of(key: string, f: () => THREE.BufferGeometry) { let g = this.geo.get(key); if (!g) this.geo.set(key, g = f()); return g; }
  update(dt: number, t: number, me: THREE.Object3D | undefined, k: SoulK | '', lv: number, show: boolean, low: boolean) {
    const on = !!k && lv > 0 && show && !!me; this.g.visible = on; if (!on || !me || !k) { this.born = false; return; }
    const st = soulStage(lv), key = k + st + (lv >= 6 ? (lv >= 10 ? 3 : lv >= 8 ? 2 : 1) : 0);
    if (key !== this.key) { this.key = key; this.g.clear(); this.body = one(this.of('b' + k + st, () => soulGeo(k, st)), SOUL[k].c); this.g.add(this.body); this.chips = []; for (let i = 0, n = +key[2]; i < n; i++) { const c = one(this.of('c' + k, () => chipGeo(k)), SOUL[k].c); this.chips.push(c); this.g.add(c); } }
    // 자리: 무기 손 쪽 어깨 바깥. 몸을 따라 조금 늦게 옴
    const ry = me.rotation.y, s = me.scale.x || 1, ox = -.62, oz = -.18; this.to.set(me.position.x + (Math.cos(ry) * ox + Math.sin(ry) * oz) * s, me.position.y + (1.52 + .05 * Math.sin(t * 1.9)) * s, me.position.z + (-Math.sin(ry) * ox + Math.cos(ry) * oz) * s);
    if (!this.born || this.at.distanceTo(this.to) > 3) { this.at.copy(this.to); this.born = true; } else this.at.lerp(this.to, 1 - Math.exp(-dt * 9)); this.g.position.copy(this.at); this.g.scale.setScalar(.95 + .045 * lv);
    this.body!.rotation.y = t * .9; this.body!.rotation.z = .1 * Math.sin(t * 1.3); this.chips.forEach((c, i) => { const a = t * 2.1 + i / this.chips.length * T2, r = .2; c.position.set(Math.cos(a) * r, .03 + .05 * Math.sin(a * 1.5 + i), Math.sin(a) * r); c.rotation.set(t * 1.2, a, .4); });
    if (low) return; this.acc += dt * (1.6 + lv * .75); while (this.acc > 1) { this.acc--; this.emit(this.at.x + (Math.random() - .5) * .14, this.at.z + (Math.random() - .5) * .14, this.at.y - .06, SOUL[k].c, k); }
  }
}
