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
interface Dyn { trig: THREE.InstancedMesh | null; mark: THREE.InstancedMesh | null; f: Floor; i: number; fire: THREE.InstancedMesh; pool: THREE.InstancedMesh; spikes: THREE.InstancedMesh; slabs: THREE.InstancedMesh[]; slabAt: { x: number; y: number }[][]; frame: THREE.InstancedMesh; leaves: THREE.InstancedMesh; crack: THREE.InstancedMesh; rubble: THREE.InstancedMesh; lid: THREE.InstancedMesh; gx: number; gy: number; ry: number; door: number; lidK: number; fk: number[]; ver: number; src: Src[] }
/** 크기를 바꾸지 않는 것(벽·문틀에 맞춰 짬) */
const FIX = new Set(['bars', 'fall', 'shelf', 'icecof', 'icestat', 'husk', 'forge', 'lavafall', 'throne', 'sarc', 'kstat']);
/** 스스로 빛나는 구조물: 색, 높이, 반지름, 세기 */
const GLOWS: Record<string, [number, number, number, number]> = { mush: [0xc8f060, 1.3, 5.5, .62], spore: [0x78f0c0, .5, 3.4, .42], spire: [0x80ccff, 1.1, 5, .5], icecof: [0x90d4ff, 1.3, 4, .42], forge: [0xff7a2c, .9, 5.5, .7], lavafall: [0xff6a20, .9, 5, .6], crucible: [0xff8a38, 1.1, 4, .45], mould: [0xff7a30, .7, 3, .3], altar: [0xffc070, 1.3, 3.6, .4], throne: [0xc890ff, 1.8, 7, .4], sarc: [0xffb868, 1.1, 3.6, .35] };
/** 비치는 얼음(관의 겉) */
const MARK: Partial<Record<string, DepthGeo>> = { icicle: 'icemark', gush: 'fissure', blades: 'seal' };
const iceClear = () => { const m = hallSkin(); m.transparent = true; m.opacity = .5; m.depthWrite = false; return m; };
export class Depth3D {
  srcs: Src[] = []; near = new Near3D(24);
  private dyn: Dyn[] = []; private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private p = new THREE.Vector3(); private s = new THREE.Vector3(1, 1, 1); private c = new THREE.Color(); private acc = 0; private first = true;
  constructor(sc: THREE.Scene) {
    const G = depthGeos(), solid = hallSkin(), see = seeThru(hallSkin(), .55, true), TALL = new Set(['frame', 'leaf', 'crack', 'cage', 'rack', 'dummy', 'bars', 'braz', 'fire', 'mush', 'stalag', 'icecof', 'spire', 'icestat', 'icicle', 'forge', 'crucible', 'hoist', 'throne', 'kstat', 'stdb', 'armor', 'gush', 'blades']), clear = iceClear();
    const mk = (k: DepthGeo | THREE.BufferGeometry, n: number, band: number, tint = 0xffffff) => { const g = typeof k === 'string' ? G[k] : k, o = new THREE.InstancedMesh(g, typeof k === 'string' && k === 'icecofi' ? clear : typeof k === 'string' && TALL.has(k) ? see : solid, Math.max(1, n)); for (let i = 0; i < Math.max(1, n); i++) { o.setMatrixAt(i, this.m4.identity()); o.setColorAt(i, this.c.setHex(tint)); } o.castShadow = k !== 'icecofi' && k !== 'icemark'; o.receiveShadow = true; if (k === 'icecofi') o.renderOrder = 3; o.userData.band = band; o.name = 'depth'; sc.add(o); return o; };
    const set = (o: THREE.InstancedMesh, L: { x: number; y: number; ry?: number; s?: number; h?: number }[]) => L.forEach((a, i) => o.setMatrixAt(i, this.at(a.x, a.h ?? 0, a.y, a.ry ?? 0, a.s ?? 1)));
    for (const [i, f] of DEPTHS.entries()) {
      const b = bandOf(f.start.y), still = (k: DepthGeo, L: { x: number; y: number; ry?: number; s?: number }[]) => { if (!L.length) return; const o = mk(k, L.length, b); set(o, L); this.near.add(k, o, L.length); o.count = 0; };
      still('braz', f.braz.map((p, j) => ({ ...p, ry: j * 1.3 }))); still('plate', f.spikes.map(p => ({ x: p.x + .5, y: p.y + .5 }))); still('vent', f.vents.map(p => ({ x: p.x, y: p.y }))); still('chest', [f.chest]);
      const by = new Map<DepthGeo, typeof f.props>(); for (const p of f.props) { const l = by.get(p.k); if (l) l.push(p); else by.set(p.k, [p]); } for (const [k, L] of by) { const M = L.map(p => ({ ...p, s: FIX.has(k) ? 1 : k === 'mush' ? .78 + .4 * hash(Math.floor(p.x), Math.floor(p.y), 171) : .94 + .12 * hash(Math.floor(p.x), Math.floor(p.y), 171) })); still(k, M); if (k === 'icecof') still('icecofi', M); }
      if (f.well.length) { const w = mk('well', 1, b); set(w, [{ x: f.well[0].x + 1, y: f.well[0].y }]); w.castShadow = false; } if (f.pits.length) { const o = mk(shaft(f.pits), 1, b); o.castShadow = false; o.frustumCulled = false; }
      const g = f.gate, gx = g.reduce((a, p) => a + p.x + .5, 0) / g.length, gy = g.reduce((a, p) => a + p.y + .5, 0) / g.length, ry = g.every(p => p.x === g[0].x) ? Math.PI / 2 : 0, sq = f.secret[0];
      const slabAt: Dyn['slabAt'] = [[], [], []]; for (const p of f.pits) slabAt[Math.floor(hash(p.x, p.y, 172) * 3)].push(p);
      const src = f.braz.map(p => ({ x: p.x, y: p.y, h: 1.75, c: 0xff8a3c, r: 9, a: 0, night: false, flick: 1 })); this.srcs.push(...src);
      // 스스로 빛나는 것: 버섯은 노란 풀빛, 얼음 수정은 푸른빛
      for (const p of f.props) { const g = GLOWS[p.k]; if (g) this.srcs.push({ x: p.x, y: p.y + (p.k === 'icecof' ? .9 : .5), h: g[1], c: g[0], r: g[2], a: g[3], night: false, flick: 0 }); }
      const tk = DEPTH.trig[i]?.k;
      const d: Dyn = { f, i, fire: mk('fire', f.braz.length, b, FIRE), pool: this.pool(sc, f.braz.length, b), spikes: mk('spikes', f.spikes.length, b), slabs: slabAt.map((L, j) => mk(`slab${j}` as DepthGeo, L.length, b)), slabAt, frame: mk('frame', 1, b), leaves: mk('leaf', 2, b), crack: mk('crack', 1, b), trig: tk ? mk(tk, f.trig.length, b) : null, mark: tk && MARK[tk] ? mk(MARK[tk]!, f.trig.length, b) : null, rubble: mk('rubble', 1, b), lid: mk('lid', 1, b), gx, gy, ry, door: 0, lidK: 0, fk: f.braz.map(() => 0), ver: -1, src };
      set(d.frame, [{ x: gx, y: gy, ry }]); set(d.crack, [{ x: sq.x + .5, y: sq.y + .5 }]); d.fire.castShadow = false; if (d.mark) d.mark.frustumCulled = false; if (d.trig) d.trig.frustumCulled = false; for (const o of [d.fire, d.spikes, ...d.slabs, d.leaves, d.lid]) o.frustumCulled = false; this.dyn.push(d);
    }
  }
  private uT = { value: 0 }; private mote = 0;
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
    // 다가가면 터지는 것: 부푼 버섯(부풀다 터지고 다시 자람)·고드름(금이 가고 떨어져 박힘)
    if (d.trig) { const G = DEPTH.trig[i], im = d.trig, puff = G.k === 'puff'; f.trig.forEach((p, j) => { const t = DP.trig.get(j), r0 = .92 + .3 * hash(Math.floor(p.x), Math.floor(p.y), 174), ry = hash(Math.floor(p.x), Math.floor(p.y), 175) * 6;
        if (puff) { let s = r0 * (1 + .035 * Math.sin(time * 1.7 + j * 2)); if (t !== undefined) s = t < G.wait ? r0 * (1 + .55 * (t / G.wait) ** 2 + .05 * Math.sin(t * 50)) : r0 * Math.max(.16, Math.min(1, .16 + .84 * (t - G.wait - 3) / (G.back - G.wait - 3))); im.setMatrixAt(j, this.at(p.x, 0, p.y, ry, s)); }
        else if (G.k === 'gush') { const e = t === undefined ? -1 : t - G.wait, h = e < 0 ? 0 : e < G.on ? Math.min(1, e / .12) * (.86 + .14 * Math.sin(time * 21 + j)) : Math.max(0, 1 - (e - G.on) / .35); im.setMatrixAt(j, this.at(p.x, -.02, p.y, ry + time * 1.5, h > .01 ? r0 * h : 1e-4)); const c = t === undefined ? .5 + .12 * Math.sin(time * 1.3 + j * 2) : e < 0 ? .6 + .9 * (t / G.wait) : Math.max(.3, 1.4 - e * .4); d.mark!.setMatrixAt(j, this.at(p.x, 0, p.y, ry, r0)); d.mark!.setColorAt(j, this.c.setRGB(c, c, c)); d.mark!.instanceColor!.needsUpdate = true; }
        else if (G.k === 'blades') { const e = t === undefined ? -1 : t - G.wait, y = e < 0 ? -1.4 : e < .08 ? -1.4 + 1.4 * e / .08 : e < 1.3 ? 0 : -1.4 * Math.min(1, (e - 1.3) / .6); im.setMatrixAt(j, this.at(p.x, y, p.y, ry, y <= -1.39 ? 1e-4 : 1)); const c = t === undefined ? .8 : e < 0 ? .8 + 1.8 * (t / G.wait) : Math.max(.8, 2.6 - e); d.mark!.setMatrixAt(j, this.at(p.x, 0, p.y, 0, 1)); d.mark!.setColorAt(j, this.c.setRGB(c, c, c)); d.mark!.instanceColor!.needsUpdate = true; }
        else { const D = .24, e = t === undefined ? -1 : t - (G.wait - D), gone = t === undefined ? 1 : Math.max(0, (t - 5) / 2.5), y = e < 0 ? 0 : 7 * (1 - Math.min(1, e / D)) ** 1 - 1.1 * Math.min(1, gone); im.setMatrixAt(j, this.at(p.x, y - .06, p.y, ry, e < 0 || gone >= 1 ? 1e-4 : r0)); d.mark!.setMatrixAt(j, this.at(p.x, 0, p.y, ry, t === undefined ? .55 : Math.min(1.15, .55 + .8 * t / G.wait))); } });
      im.instanceMatrix.needsUpdate = true; if (d.mark) d.mark.instanceMatrix.needsUpdate = true; }
    // 문
    d.door = snap ? +open : d.door + (+open - d.door) * Math.min(1, dt * 1.6); const e = d.door * d.door * (3 - 2 * d.door) * 1.62, cx = Math.cos(d.ry) * 1.48, cz = -Math.sin(d.ry) * 1.48; d.leaves.setMatrixAt(0, this.at(d.gx - cx, 0, d.gy - cz, d.ry + e)); d.leaves.setMatrixAt(1, this.at(d.gx + cx, 0, d.gy + cz, d.ry + Math.PI - e)); d.leaves.instanceMatrix.needsUpdate = true; d.frame.setColorAt(0, this.c.setHex(open ? 0x70c8ff : P.inv.dkey > 0 ? 0xffd060 : 0xff3a20)); d.frame.instanceColor!.needsUpdate = true;
    // 금 간 벽·상자
    { const q = f.secret[0], sh = !sec && DP.hidT > 0 ? .015 * Math.min(1, DP.hidT) * Math.sin(time * 70) : 0; d.crack.setMatrixAt(0, this.at(q.x + .5 + sh, 0, q.y + .5 + sh * .6, 0, sec ? 1e-4 : 1)); d.rubble.setMatrixAt(0, this.at(q.x + .5, 0, q.y + .5, 0, sec ? 1 : 1e-4)); d.crack.instanceMatrix.needsUpdate = d.rubble.instanceMatrix.needsUpdate = true; }
    d.lidK = snap ? +box : d.lidK + (+box - d.lidK) * Math.min(1, dt * 4); { const c = f.chest; d.lid.setMatrixAt(0, this.at(c.x, .4, c.y, c.ry, 1).multiply(new THREE.Matrix4().makeTranslation(0, 0, -.3)).multiply(new THREE.Matrix4().makeRotationX(-1.9 * d.lidK))); d.lid.instanceMatrix.needsUpdate = true; }
    // 독 안개·불티
    this.mote -= dt; if (this.mote <= 0 && i >= 3) { this.mote = .14; const a = Math.random() * 6.28, r = 2 + Math.random() * 9, x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r; if (i === 3) fx.sh.spray('spark', x, .3 + Math.random() * 1.4, y, 1, Math.random() < .7 ? 0xd8f060 : 0x70f0c0, { v: .25, up: .25, g: -.03, life: 3.2, size: .02, sp: .3, a: .8 }); else if (i === 5) fx.sh.spray('spark', x, .2, y, 1, Math.random() < .6 ? 0xff7a28 : 0xffb050, { v: .4, up: 1.3, g: -.12, life: 2.8, size: .024, sp: .4, a: .95 }); else if (i === 6) fx.sh.spray('spark', x, .3 + Math.random() * 1.8, y, 1, 0xe8d0a0, { v: .18, up: .08, g: 0, life: 4, size: .014, sp: .4, a: .5 }); else fx.sh.spray('smoke', x, .12, y, 1, 0xb8d8ea, { v: .5, up: .06, g: 0, life: 3, size: .7, sp: .4, a: .16 }); }
    this.acc += dt; if (this.acc < .09) return; this.acc = 0; void this.first;
    for (const v of f.vents) { const r = Math.hypot(v.x - P.x, v.y - P.y); if (r > SEE) continue; const on = gasOn(v.o), pre = gasOn(v.o, DP.t + .7); if (on) { fx.sh.spray('smoke', v.x, .15, v.y, 3, Math.random() < .5 ? 0x4c5c2c : 0x384a28, { v: v.r * .55, up: .7, g: -.1, life: 2.1, size: .6, sp: .5, a: .32 }); if (Math.random() < .5) fx.sh.spray('spark', v.x, .2, v.y, 1, 0xb8e860, { v: .6, up: 1.4, g: .2, life: 1.2, size: .018, sp: .5 }); } else if (pre) fx.sh.spray('smoke', v.x, .1, v.y, 1, 0x7a9c3c, { v: .15, up: .5, g: 0, life: .8, size: .22, sp: .3, a: .4 }); }
    f.braz.forEach((p, j) => { if (d.fk[j] > .5 && Math.hypot(p.x - P.x, p.y - P.y) < SEE && Math.random() < .5) fx.emit(p.x + (Math.random() - .5) * .3, p.y + (Math.random() - .5) * .3, 1.3, { c: Math.random() < .6 ? 0xff9a3a : 0xffd070, spd: 8, up: 46, life: 1.1, size: .07, spark: true }); });
  }
}
