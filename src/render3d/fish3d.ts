// 286 낚시의 그림: 휘는 낚싯대·줄·찌·물속 그림자·낚은 물고기. 진행은 game/fish.ts, 물고기 모양은 fishgeo3d.ts. 처음 낚시할 때 받음
import * as THREE from 'three';
import { FS } from '../game/fish';
import { RARE_C } from '../data/fish';
import { fishGeo } from './fishgeo3d';
import { hallSkin } from './hall3d';
import { WATER_Y } from './water3d';
import type { Emit } from './fx3d';

type Fx = { emit(x: number, y: number, h: number, o: Emit): void }; const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), SEG = 14, SIDE = 6;
export class FishShow {
  g = new THREE.Group(); private rod: THREE.Mesh; private reel: THREE.Mesh; private line: THREE.Line; private bob = new THREE.Group(); private shade: THREE.Mesh; private fish: THREE.Group | null = null; private fid = ''; private kit = hallSkin(); private leaf = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, side: THREE.DoubleSide, transparent: true, opacity: .94 });
  private ang = 1.5; private bend = 0; private t = 0; private last = ''; private from = V(); private geos = new Map<string, ReturnType<typeof fishGeo>>();
  constructor(sc: THREE.Object3D, private ts: number) {
    const n = (SEG + 1) * SIDE, geo = new THREE.BufferGeometry(), I: number[] = [], C: number[] = []; geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    for (let i = 0; i <= SEG; i++) for (let j = 0; j < SIDE; j++) { const u = i / SEG, c = new THREE.Color(u < .14 ? 0x3a2416 : i % 4 === 0 ? 0xd8b060 : u < .5 ? 0x8a5a2c : 0xb08040); C.push(c.r, c.g, c.b); if (i < SEG) { const a = i * SIDE + j, b = i * SIDE + (j + 1) % SIDE; I.push(a, b, a + SIDE, b, b + SIDE, a + SIDE); } } geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setIndex(I);
    this.rod = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45 })); this.rod.frustumCulled = false; this.rod.castShadow = true;
    this.reel = new THREE.Mesh(new THREE.TorusGeometry(.045, .02, 8, 16), new THREE.MeshStandardMaterial({ color: 0xc89a48, metalness: .7, roughness: .35 }));
    this.line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(17 * 3), 3)), new THREE.LineBasicMaterial({ color: 0xf4f0e4, transparent: true, opacity: .75 })); this.line.frustumCulled = false;
    const red = new THREE.Mesh(new THREE.SphereGeometry(.075, 14, 10), new THREE.MeshStandardMaterial({ color: 0xe03a28, roughness: .35 })), wh = new THREE.Mesh(new THREE.SphereGeometry(.077, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .35 })), st = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .14, 6), new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0x6a4a10 })); st.position.y = .13; this.bob.add(red, wh, st);
    this.shade = new THREE.Mesh(new THREE.CircleGeometry(.5, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x04161c, transparent: true, opacity: 0, depthWrite: false })); this.shade.scale.set(1, 1, .34); this.g.add(this.rod, this.reel, this.line, this.bob, this.shade); this.g.visible = false; sc.add(this.g);
  }
  /** hand 손 자리(세계), yaw 주인공이 보는 쪽 */
  update(dt: number, hand: THREE.Vector3, yaw: number, fx: Fx, rain = false) {
    const S = FS; this.g.visible = !!S.ph; if (!S.ph) { this.last = ''; this.drop(); return; } this.t += dt; const t = this.t, fresh = S.ph !== this.last; if (fresh) { this.last = S.ph; } const ts = this.ts, bx = S.x * ts, bz = S.y * ts;
    // 낚싯대 각(0 앞, PI/2 위)과 휨
    const castK = S.ph === 'cast' ? 1 - Math.max(0, S.t) / .9 : 1, aim = S.ph === 'cast' ? castK < .45 ? 1.2 + 1.5 * Math.sin(castK / .45 * Math.PI / 2) : 2.7 - 2.15 * Math.min(1, (castK - .45) / .22) : S.ph === 'reel' ? .95 + .14 * Math.sin(t * 5) + .25 * S.prog : S.ph === 'show' ? 1.25 : S.ph === 'bite' ? .42 : .6 + .025 * Math.sin(t * 1.5); this.ang += (aim - this.ang) * Math.min(1, dt * (S.ph === 'cast' ? 22 : 9));
    const pull = S.ph === 'reel' ? .75 + .2 * Math.sin(t * 13) + .35 * (S.fish?.df ?? 0) : S.ph === 'bite' ? .4 : S.ph === 'cast' && castK > .4 && castK < .7 ? -.5 : .1; this.bend += (pull - this.bend) * Math.min(1, dt * 12);
    const L = 2.35, f = V(Math.sin(yaw), 0, Math.cos(yaw)), base = hand.clone(), P = (u: number) => { const a = this.ang - this.bend * u * u * .95, x = Math.cos(a) * L * u, y = Math.sin(a) * L * u; return base.clone().addScaledVector(f, x - .12 * (1 - u)).add(V(0, y - .06 * (1 - u), 0)); }, p = this.rod.geometry.attributes.position as THREE.BufferAttribute, nn = this.rod.geometry.attributes.normal as THREE.BufferAttribute, side = V(f.z, 0, -f.x);
    for (let i = 0; i <= SEG; i++) { const u = i / SEG, c = P(u), d = P(Math.min(1, u + .02)).sub(P(Math.max(0, u - .02))).normalize(), up = side.clone().cross(d).normalize(), r = u < .14 ? .026 : .019 * (1 - .78 * u); for (let j = 0; j < SIDE; j++) { const a = j / SIDE * Math.PI * 2, n = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)), k = i * SIDE + j; p.setXYZ(k, c.x + n.x * r, c.y + n.y * r, c.z + n.z * r); nn.setXYZ(k, n.x, n.y, n.z); } } p.needsUpdate = nn.needsUpdate = true;
    const rl = P(.17); this.reel.position.copy(rl).add(V(0, -.05, 0)); this.reel.rotation.set(S.ph === 'reel' ? t * 14 : 0, yaw, Math.PI / 2); const tip = P(1);
    // 찌: 던질 때는 포물선, 기다릴 때는 까딱, 입질에는 쑥
    let b = V(bx, WATER_Y + .03 + .018 * Math.sin(t * 2.2), bz); if (S.ph === 'cast') { if (castK < .55) b = tip.clone().add(V(0, -.35, 0)); else { const k = (castK - .55) / .45; if (fresh) this.from.copy(tip); b = tip.clone().lerp(V(bx, .03, bz), k).add(V(0, 1.5 * Math.sin(k * Math.PI), 0)); } }
    else if (S.ph === 'wait' && S.nib > 0 && Math.abs(S.t - S.nib) < .35) { b.y -= .05 * Math.abs(Math.sin(t * 16)); if (Math.random() < dt * 8) this.ring(fx, S.x, S.y, .5); } else if (S.ph === 'bite') { b.y -= .13 + .05 * Math.sin(t * 24); if (Math.random() < dt * 26) this.splash(fx, S.x, S.y, .7); }
    else if (S.ph === 'reel') { const w = (S.f - .5) * 1.7, k = .82 * S.prog; b.set(bx + side.x * w + (hand.x - bx) * k * .45, -.05, bz + side.z * w + (hand.z - bz) * k * .45); if (Math.random() < dt * (10 + 24 * Math.abs(S.fv))) this.splash(fx, b.x / ts, b.z / ts, .6 + (S.fish?.df ?? 0) * .7); }
    this.bob.visible = S.ph !== 'show' && S.ph !== 'reel'; this.bob.position.copy(b); this.bob.rotation.set(.2 * Math.sin(t * 1.7), 0, .2 * Math.cos(t * 1.3));
    const sh = this.shade.material as THREE.MeshBasicMaterial, sw = S.ph === 'reel' ? .5 : S.ph === 'bite' ? .42 : S.ph === 'wait' ? .3 * Math.max(0, 1 - S.t / 1.8) : 0; sh.opacity += (sw - sh.opacity) * Math.min(1, dt * 6); const sz = .5 + 1.3 * Math.min(1, (S.fish?.cm ?? [20, 60])[1] / 320); this.shade.position.set(b.x + (S.ph === 'wait' ? Math.sin(t * .9) * .5 * S.t : 0), WATER_Y + .012, b.z); this.shade.scale.set(sz, 1, sz * .32); this.shade.rotation.y = S.ph === 'reel' ? t * 1.2 + S.fv * 2 : t * .5;
    const end = S.ph === 'show' ? tip.clone().add(V(0, -.5, 0)) : b, q = this.line.geometry.attributes.position as THREE.BufferAttribute, sag = S.ph === 'reel' || S.ph === 'bite' ? .02 : S.ph === 'cast' ? .1 : .35; for (let i = 0; i <= 16; i++) { const u = i / 16, c = tip.clone().lerp(end, u); q.setXYZ(i, c.x, c.y - sag * Math.sin(u * Math.PI) * (1 - .5 * u), c.z); } q.needsUpdate = true;
    // 낚은 물고기: 튀어 올라 앞에 들어 보임
    if (S.ph === 'show' && S.fish) { if (this.fid !== S.fish.id || !this.fish) { this.drop(); this.fid = S.fish.id; const g = this.geos.get(S.fish.id) ?? fishGeo(S.fish.id); this.geos.set(S.fish.id, g); const o = this.fish = new THREE.Group(); for (const [geo, mt] of [[g.kit, this.kit], [g.leaf, this.leaf]] as const) { if (!geo.index?.count) continue; const m = new THREE.Mesh(geo, mt); m.castShadow = true; o.add(m); } this.g.add(o); this.last = 'show'; for (let i = 0; i < 14; i++) this.splash(fx, S.x, S.y, 1.2); }
      const all = S.fish.r >= 3 ? 4 : S.auto ? 1.4 : 2.4, k = Math.min(1, (all - S.t) / .45), e = 1 - (1 - k) ** 3, len = Math.min(1.75, .5 + S.cm / 260), o = this.fish!, to = hand.clone().addScaledVector(f, .55).setY(hand.y + 1.05 + len * .1); o.position.set(bx, 0, bz).lerp(to, e); o.position.y += Math.sin(e * Math.PI) * .9; o.scale.setScalar(len * (.6 + .4 * e)); o.rotation.set(.1 * Math.sin(t * 9) * (1 - .6 * e), Math.PI / 4 + .55 * Math.sin(t * 1.1), .1 * Math.sin(t * 7));
      if (S.fish.r >= 2 && Math.random() < dt * (6 + 10 * S.fish.r)) fx.emit(o.position.x / ts + (Math.random() - .5) * len, o.position.z / ts + (Math.random() - .5) * .6, o.position.y - .3 + Math.random() * .7, { c: new THREE.Color(RARE_C[S.fish.r]).getHex(), spd: 14, up: 34, life: 1.1, size: .15, spark: true }); } else this.drop();
    void rain;
  }
  private drop() { if (!this.fish) return; this.fish.removeFromParent(); this.fish = null; this.fid = ''; }
  private splash(fx: Fx, x: number, y: number, k: number) { fx.emit(x, y, .06, { n: 2, c: 0xdff4ff, spd: 34 * k, up: 78 * k, g: 210, life: .5, size: .1 * k }); }
  private ring(fx: Fx, x: number, y: number, k: number) { fx.emit(x, y, .04, { n: 3, c: 0xc8e8f4, spd: 26 * k, up: 4, life: .5, size: .07 }); }
}
