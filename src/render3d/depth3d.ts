// 지하던전 구조물(3D v141): 횃대·가시·독 구멍·무너지는 바닥·돌문·금 간 벽·숨은 상자·내려가는 계단과 층마다 다른 세간. 규칙과 시계는 game/depths.ts, 모양은 depthgeo3d.ts
import * as THREE from 'three';
import { DEPTHS, type Floor } from '../world/depths.ts';
import { W, hash } from '../world/map.ts';
import { P } from '../game/state';
import { DP, isLit, spikeAt, gasOn } from '../game/depths';
import { DEPTH } from '../data/balance';
import { bandOf } from './bands.ts';
import { depthGeos, shaft, type DepthGeo } from './depthgeo3d.ts';
import { hallSkin } from './hall3d.ts';
import { seeThru } from './see3d.ts';
import { Near3D } from './near3d.ts';
import type { Src } from './light3d';
import type { Fx3D } from './fx3d';

const FIRE = 0xff9a3c, UP = new THREE.Vector3(0, 1, 0), SEE = 15;
interface Dyn { f: Floor; i: number; fire: THREE.InstancedMesh; pool: THREE.InstancedMesh; spikes: THREE.InstancedMesh; slabs: THREE.InstancedMesh[]; slabAt: { x: number; y: number }[][]; frame: THREE.InstancedMesh; leaves: THREE.InstancedMesh; crack: THREE.InstancedMesh; rubble: THREE.InstancedMesh; lid: THREE.InstancedMesh; gx: number; gy: number; ry: number; door: number; lidK: number; fk: number[]; ver: number; src: Src[] }
export class Depth3D {
  srcs: Src[] = []; near = new Near3D(24);
  private dyn: Dyn[] = []; private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private p = new THREE.Vector3(); private s = new THREE.Vector3(1, 1, 1); private c = new THREE.Color(); private acc = 0; private first = true;
  constructor(sc: THREE.Scene) {
    const G = depthGeos(), solid = hallSkin(), see = seeThru(hallSkin(), .55, true), TALL = new Set(['frame', 'leaf', 'crack', 'cage', 'rack', 'dummy', 'bars', 'braz', 'fire']);
    const mk = (k: DepthGeo | THREE.BufferGeometry, n: number, band: number, tint = 0xffffff) => { const g = typeof k === 'string' ? G[k] : k, o = new THREE.InstancedMesh(g, typeof k === 'string' && TALL.has(k) ? see : solid, Math.max(1, n)); for (let i = 0; i < Math.max(1, n); i++) { o.setMatrixAt(i, this.m4.identity()); o.setColorAt(i, this.c.setHex(tint)); } o.castShadow = o.receiveShadow = true; o.userData.band = band; o.name = 'depth'; sc.add(o); return o; };
    const set = (o: THREE.InstancedMesh, L: { x: number; y: number; ry?: number; s?: number; h?: number }[]) => L.forEach((a, i) => o.setMatrixAt(i, this.at(a.x, a.h ?? 0, a.y, a.ry ?? 0, a.s ?? 1)));
    for (const [i, f] of DEPTHS.entries()) {
      const b = bandOf(f.start.y), still = (k: DepthGeo, L: { x: number; y: number; ry?: number; s?: number }[]) => { if (!L.length) return; const o = mk(k, L.length, b); set(o, L); this.near.add(k, o, L.length); o.count = 0; };
      still('braz', f.braz.map((p, j) => ({ ...p, ry: j * 1.3 }))); still('plate', f.spikes.map(p => ({ x: p.x + .5, y: p.y + .5 }))); still('vent', f.vents.map(p => ({ x: p.x, y: p.y }))); still('chest', [f.chest]);
      const by = new Map<DepthGeo, typeof f.props>(); for (const p of f.props) { const l = by.get(p.k); if (l) l.push(p); else by.set(p.k, [p]); } for (const [k, L] of by) still(k, L.map(p => ({ ...p, s: k === 'bars' ? 1 : .94 + .12 * hash(Math.floor(p.x), Math.floor(p.y), 171) })));
      const w = mk('well', 1, b); set(w, [{ x: f.well[0].x + 1, y: f.well[0].y }]); w.castShadow = false; if (f.pits.length) { const o = mk(shaft(f.pits), 1, b); o.castShadow = false; o.frustumCulled = false; }
      const g = f.gate, gx = g.reduce((a, p) => a + p.x + .5, 0) / g.length, gy = g.reduce((a, p) => a + p.y + .5, 0) / g.length, ry = g.every(p => p.x === g[0].x) ? Math.PI / 2 : 0, sq = f.secret[0];
      const slabAt: Dyn['slabAt'] = [[], [], []]; for (const p of f.pits) slabAt[Math.floor(hash(p.x, p.y, 172) * 3)].push(p);
      const src = f.braz.map(p => ({ x: p.x, y: p.y, h: 1.75, c: 0xff8a3c, r: 9, a: 0, night: false, flick: 1 })); this.srcs.push(...src);
      const d: Dyn = { f, i, fire: mk('fire', f.braz.length, b, FIRE), pool: this.pool(sc, f.braz.length, b), spikes: mk('spikes', f.spikes.length, b), slabs: slabAt.map((L, j) => mk(`slab${j}` as DepthGeo, L.length, b)), slabAt, frame: mk('frame', 1, b), leaves: mk('leaf', 2, b), crack: mk('crack', 1, b), rubble: mk('rubble', 1, b), lid: mk('lid', 1, b), gx, gy, ry, door: 0, lidK: 0, fk: f.braz.map(() => 0), ver: -1, src };
      set(d.frame, [{ x: gx, y: gy, ry }]); set(d.crack, [{ x: sq.x + .5, y: sq.y + .5 }]); d.fire.castShadow = false; for (const o of [d.fire, d.spikes, ...d.slabs, d.leaves, d.lid]) o.frustumCulled = false; this.dyn.push(d);
    }
  }
  private uT = { value: 0 };
  /** 횃대 둘레 바닥에 번지는 불빛(진짜 조명은 가까운 셋뿐이라 멀리서도 켜진 것이 보이게) */
  private pool(sc: THREE.Scene, n: number, band: number) {
    const m = new THREE.ShaderMaterial({ uniforms: { uT: this.uT }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vP; varying float vS; void main() { vP = position.xz; vS = instanceMatrix[3].x; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uT; varying vec2 vP; varying float vS; void main() { float f = max(0., 1. - length(vP)); f *= f; gl_FragColor = vec4(vec3(.2, .095, .035) * f * (.92 + .08 * sin(uT * 9. + vS)), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    const o = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), m, n); for (let i = 0; i < n; i++) o.setMatrixAt(i, this.m4.makeScale(1e-4, 1e-4, 1e-4)); o.frustumCulled = false; o.renderOrder = 2; o.userData.band = band; o.name = 'depthpool'; sc.add(o); return o;
  }
  private at(x: number, y: number, z: number, ry: number, s = 1, rx = 0) { this.q.setFromAxisAngle(UP, ry); if (rx) this.q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), rx)); return this.m4.compose(this.p.set(x, y, z), this.q, this.s.setScalar(s)); }
  setFar(m: number) { this.near.setFar(m); }
  update(dt: number, time: number, fx: Fx3D) {
    this.near.update(P.x, P.y); const d = this.dyn.find(e => P.y >= e.f.y0 && P.y < e.f.y0 + 60); if (!d) return; const { f, i } = d, open = !!(P.depth.open >> i & 1), sec = !!(P.depth.sec >> i & 1), box = !!(P.depth.box >> i & 1), snap = d.ver < 0; d.ver = 1;
    // 횃대 불
    let ch = false; f.braz.forEach((p, j) => { const on = isLit(i, j) ? 1 : 0, k0 = d.fk[j]; d.fk[j] = snap ? on : k0 + (on - k0) * Math.min(1, dt * 2.5); d.src[j].a = d.fk[j] * 1.15; if (snap || Math.abs(k0 - d.fk[j]) > 1e-4) { d.pool.setMatrixAt(j, this.at(p.x, .04, p.y, 0, Math.max(1e-4, d.fk[j] * 5.2))); d.fire.setMatrixAt(j, this.at(p.x, 1.04 * (1 - d.fk[j]), p.y, j, Math.max(1e-4, d.fk[j]))); ch = true; } }); if (ch) d.fire.instanceMatrix.needsUpdate = d.pool.instanceMatrix.needsUpdate = true; this.uT.value = time;
    // 가시: 가까운 것만
    let n = 0; for (const p of f.spikes) { if (Math.abs(p.x - P.x) + Math.abs(p.y - P.y) > SEE * 1.5) continue; const k = spikeAt(p.o); if (k <= .001) continue; d.spikes.setMatrixAt(n++, this.at(p.x + .5, -.62 + .64 * k, p.y + .5, 0)); } d.spikes.count = n; d.spikes.instanceMatrix.needsUpdate = true;
    // 무너지는 바닥
    d.slabAt.forEach((L, v) => { L.forEach((p, j) => { const key = p.y * W + p.x, h = DP.hole.get(key), c = DP.crack.get(key); let y = 0, rx = 0, s = 1, ry = 0; if (h !== undefined) { const t = DEPTH.pit.back - h; y = -5 * t * t; rx = t * 1.4 * (hash(p.x, p.y, 173) - .5); if (y < -1.6) s = 1e-4; } else if (c !== undefined) { y = -.02 * Math.random(); ry = .03 * (Math.random() - .5); } d.slabs[v].setMatrixAt(j, this.at(p.x + .5, y, p.y + .5, ry, s, rx)); }); d.slabs[v].instanceMatrix.needsUpdate = true; });
    // 문
    d.door = snap ? +open : d.door + (+open - d.door) * Math.min(1, dt * 1.6); const e = d.door * d.door * (3 - 2 * d.door) * 1.62, cx = Math.cos(d.ry) * 1.48, cz = -Math.sin(d.ry) * 1.48; d.leaves.setMatrixAt(0, this.at(d.gx - cx, 0, d.gy - cz, d.ry + e)); d.leaves.setMatrixAt(1, this.at(d.gx + cx, 0, d.gy + cz, d.ry + Math.PI - e)); d.leaves.instanceMatrix.needsUpdate = true; d.frame.setColorAt(0, this.c.setHex(open ? 0x70c8ff : P.inv.dkey > 0 ? 0xffd060 : 0xff3a20)); d.frame.instanceColor!.needsUpdate = true;
    // 금 간 벽·상자
    { const q = f.secret[0], sh = !sec && DP.hidT > 0 ? .015 * Math.min(1, DP.hidT) * Math.sin(time * 70) : 0; d.crack.setMatrixAt(0, this.at(q.x + .5 + sh, 0, q.y + .5 + sh * .6, 0, sec ? 1e-4 : 1)); d.rubble.setMatrixAt(0, this.at(q.x + .5, 0, q.y + .5, 0, sec ? 1 : 1e-4)); d.crack.instanceMatrix.needsUpdate = d.rubble.instanceMatrix.needsUpdate = true; }
    d.lidK = snap ? +box : d.lidK + (+box - d.lidK) * Math.min(1, dt * 4); { const c = f.chest; d.lid.setMatrixAt(0, this.at(c.x, .4, c.y, c.ry, 1).multiply(new THREE.Matrix4().makeTranslation(0, 0, -.3)).multiply(new THREE.Matrix4().makeRotationX(-1.9 * d.lidK))); d.lid.instanceMatrix.needsUpdate = true; }
    // 독 안개·불티
    this.acc += dt; if (this.acc < .09) return; this.acc = 0; void this.first;
    for (const v of f.vents) { const r = Math.hypot(v.x - P.x, v.y - P.y); if (r > SEE) continue; const on = gasOn(v.o), pre = gasOn(v.o, DP.t + .7); if (on) { fx.sh.spray('smoke', v.x, .15, v.y, 3, Math.random() < .5 ? 0x4c5c2c : 0x384a28, { v: v.r * .55, up: .7, g: -.1, life: 2.1, size: .6, sp: .5, a: .32 }); if (Math.random() < .5) fx.sh.spray('spark', v.x, .2, v.y, 1, 0xb8e860, { v: .6, up: 1.4, g: .2, life: 1.2, size: .018, sp: .5 }); } else if (pre) fx.sh.spray('smoke', v.x, .1, v.y, 1, 0x7a9c3c, { v: .15, up: .5, g: 0, life: .8, size: .22, sp: .3, a: .4 }); }
    f.braz.forEach((p, j) => { if (d.fk[j] > .5 && Math.hypot(p.x - P.x, p.y - P.y) < SEE && Math.random() < .5) fx.emit(p.x + (Math.random() - .5) * .3, p.y + (Math.random() - .5) * .3, 1.3, { c: Math.random() < .6 ? 0xff9a3a : 0xffd070, spd: 8, up: 46, life: 1.1, size: .07, spark: true }); });
  }
}
