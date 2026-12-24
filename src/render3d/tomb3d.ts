// 182 봉인의 지하묘지 세우기(3D v148): 봉인문 일곱·봉인돌·상인 수레·방마다 다른 세간. 규칙은 game/tomb.ts, 자리는 world/tomb.ts, 모양은 tombgeo3d.ts. 처음 들어갈 때 한 번만 만듦
import * as THREE from 'three';
import { TOMB, TOMB_ROWS, type TombProp } from '../world/tomb.ts';
import { P } from '../game/state';
import { TM } from '../game/tomb';
import { spikeAt } from '../game/depths';
import { SEALS, sealLit } from '../data/tomb.ts';
import { bandOf } from './bands.ts';
import { tombGeos } from './tombgeo3d.ts';
import { depthGeos } from './depthgeo3d.ts';
import { hallSkin } from './hall3d.ts';
import { seeThru } from './see3d.ts';
import { Near3D } from './near3d.ts';
import type { Fx3D } from './fx3d';
import type { Src } from './light3d';

type Put = { x: number; y: number; ry?: number; s?: number; h?: number };
const PI = Math.PI, ease = (e: number) => e * e * (3 - 2 * e);
/** 비추는 것: 색, 높이, 반지름, 세기, 깜빡임 */
const LIT: Partial<Record<TombProp, [number, number, number, number, number]>> = { candle: [0xffb468, 1.3, 7, 1.05, 1], saint: [0xffbc70, 1.6, 4, .5, 1], braz: [0xff8a3c, 1.7, 8, 1.05, 1], orrery: [0xa8d0ff, 1.7, 8, .9, 0], spire: [0x80ccff, 1.1, 5, .55, 0], icecof: [0x90d4ff, 1.3, 4, .45, 0], altar: [0xffc070, 1.3, 4, .5, 1], roots: [0xb0f080, .4, 3.4, .45, 0], sarc: [0xffb868, 1.1, 3.6, .35, 1] };
/** 빛나는 자리의 빛깔(인스턴스 색) */
const TINT: Partial<Record<TombProp, number>> = { roots: 0x90d860, orrery: 0x9cc8ff, stdb: 0x5c2420 };
export class Tomb3D {
  srcs: Src[] = []; near = new Near3D(24); private sc: THREE.Scene; private made = false; private D = {} as Record<string, THREE.InstancedMesh>; private gateSrc: Src[] = []; private runeSrc: Src; private was: number[] = [];
  private m4 = new THREE.Matrix4(); private e = new THREE.Euler(0, 0, 0, 'YXZ'); private q = new THREE.Quaternion(); private p = new THREE.Vector3(); private s = new THREE.Vector3(); private c = new THREE.Color(); private acc = 0;
  constructor(sc: THREE.Scene) {
    this.sc = sc; const L = (x: number, y: number, h: number, c: number, r: number, a: number, flick: number) => { const s: Src = { x, y, h, c, r, a, night: false, flick }; this.srcs.push(s); return s; };
    for (const p of TOMB.props) { const g = LIT[p.k]; if (g) L(p.x + Math.sin(p.ry) * .5, p.y + Math.cos(p.ry) * .5, g[1], g[0], g[2], g[3], g[4]); }
    this.runeSrc = L(TOMB.stone.x, TOMB.stone.y + TOMB.y0, 2, 0xff9a48, 8, 1, 1); L(TOMB.shop.x - .4, TOMB.shop.y + TOMB.y0 + .7, 1.4, 0xffc078, 5.5, .9, 1); this.gateSrc = TOMB.rooms.map((r, i) => L(r.g.x, r.g.y, 1.5, SEALS[i].c, 4.5, .6, 0));
  }
  setFar(m: number) { this.near.setFar(m); }
  private at(x: number, h: number, y: number, ry = 0, rx = 0, s = 1) { this.q.setFromEuler(this.e.set(rx, ry, 0)); return this.m4.compose(this.p.set(x, h, y), this.q, this.s.setScalar(s)); }
  private make(lite: boolean) {
    this.made = true; const G = { ...depthGeos(), ...tombGeos(lite) } as Record<string, THREE.BufferGeometry>, b = bandOf(TOMB.y0 + 30), solid = hallSkin(), see = seeThru(hallSkin(), .55, true), clear = hallSkin(); clear.transparent = true; clear.opacity = .5; clear.depthWrite = false;
    const TALL = new Set(['frame', 'leaf', 'braz', 'fire', 'saint', 'spire', 'orrery', 'icecof', 'chand', 'stdb', 'books', 'candle', 'cart', 'sealstone', 'niche', 'roots']), mk = (k: string, n: number, col = 0xffffff, g = G[k]) => { const o = new THREE.InstancedMesh(g, k === 'icecofi' ? clear : TALL.has(k) || k.startsWith('lock') ? see : solid, n); for (let i = 0; i < n; i++) { o.setMatrixAt(i, this.at(0, -50, 0, 0, 0, 1e-4)); o.setColorAt(i, this.c.setHex(col)); } o.castShadow = k !== 'icecofi' && k !== 'plate'; o.receiveShadow = true; o.userData.band = b; o.name = 'tomb'; this.sc.add(o); return o; };
    const still = (k: string, L: Put[], col = 0xffffff) => { if (!L.length) return; const o = mk(k, L.length, col); L.forEach((a, i) => o.setMatrixAt(i, this.at(a.x, a.h ?? 0, a.y, a.ry ?? 0, 0, a.s ?? 1))); this.near.add('t' + k, o, L.length); o.count = 0; };
    const by = new Map<TombProp, Put[]>(); for (const p of TOMB.props) { const l = by.get(p.k) ?? []; by.set(p.k, l); l.push(p); } for (const [k, L] of by) { still(k, L, TINT[k]); if (k === 'icecof') still('icecofi', L); if (k === 'braz') { const o = mk('fire', L.length, 0xff9a3c); L.forEach((a, i) => o.setMatrixAt(i, this.at(a.x, 0, a.y))); o.castShadow = false; } }
    still('plate', TOMB.spikes.map(p => ({ x: p.x + .5, y: p.y + .5 }))); still('frame', TOMB.rooms.map(r => ({ x: r.g.x, y: r.g.y, ry: r.ry }))); TOMB.rooms.forEach((_, i) => { const o = this.D['lock' + i] = mk('lock' + i, 1, SEALS[i].c); o.frustumCulled = false; });
    const S = TOMB.stone, C = TOMB.shop, Y = TOMB.y0; still('sealstone', [{ x: S.x, y: S.y + Y }]); still('cart', [{ x: C.x + .2, y: C.y + Y - .1, ry: -.5 }]);
    for (const [k, n] of [['leaf', 14], ['spikes', TOMB.spikes.length]] as const) { this.D[k] = mk(k, n); this.D[k].frustumCulled = false; }
    for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2, o = this.D['rune' + i] = mk('rune' + i, 1); o.setMatrixAt(0, this.at(S.x + Math.sin(a), .62, S.y + Y + Math.cos(a), a, -.42)); o.castShadow = false; }
  }
  update(dt: number, time: number, fx: Fx3D, lite: boolean) {
    if (P.y < TOMB.y0 || P.y >= TOMB.y0 + TOMB_ROWS) return; if (!this.made) this.make(lite); this.near.update(P.x, P.y); const Y = TOMB.y0, lf = this.D.leaf; let n = 0, lit = 0;
    TOMB.rooms.forEach((r, i) => { const k = TM.door[i] ?? 0, a = ease(k) * 1.75, cx = Math.cos(r.ry) * 1.44, cz = -Math.sin(r.ry) * 1.44, in_ = Math.sin(r.ry) * (r.x0 + r.w / 2 - r.g.x) + Math.cos(r.ry) * (r.y0 + r.h / 2 - r.g.y) > 0 ? -1 : 1, shake = k > 0 && k < .25 ? .012 * Math.sin(time * 60) : 0; lf.setMatrixAt(i * 2, this.at(r.g.x - cx + shake, 0, r.g.y - cz, r.ry + a * in_)); lf.setMatrixAt(i * 2 + 1, this.at(r.g.x + cx + shake, 0, r.g.y + cz, r.ry + PI - a * in_));
      const L = this.D['lock' + i], on = k <= .02, w0 = this.was[i] ?? k; L.setMatrixAt(0, on ? this.at(r.g.x, 1.5, r.g.y, r.ry) : this.at(0, -50, 0, 0, 0, 1e-4)); L.instanceMatrix.needsUpdate = true; if (on) { L.setColorAt(0, this.c.setHex(SEALS[i].c).multiplyScalar(.62 + .16 * Math.sin(time * 1.6 + i))); L.instanceColor!.needsUpdate = true; } this.gateSrc[i].a = on ? .55 + .12 * Math.sin(time * 1.6 + i) : .16;
      if (w0 <= .02 && k > .02 && this.was.length) { fx.sh.spray('spark', r.g.x, 1.5, r.g.y, 40, SEALS[i].c, { v: 3.4, up: 1.6, g: 7, life: .9, size: .07 }); fx.sh.spray('smoke', r.g.x, .4, r.g.y, 14, 0x8a8070, { v: 1.2, up: .5, life: 1.4, size: .5, a: .5 }); fx.sh.disk('rune', r.g.x, r.g.y, SEALS[i].c, .4, 2.6, .9); } this.was[i] = k;
      const o = this.D['rune' + i], z = sealLit(P.tomb, i); if (z) lit++; const f = z ? 1.05 + .25 * Math.sin(time * 1.9 + i * .9) : .05 + .1 * P.tomb.st[i] / 40; o.setColorAt(0, this.c.setHex(SEALS[i].c).multiplyScalar(f)); o.instanceColor!.needsUpdate = true; }); lf.instanceMatrix.needsUpdate = true; this.runeSrc.a = .55 + .09 * lit;
    for (const p of TOMB.spikes) { if (Math.abs(p.x - P.x) + Math.abs(p.y - P.y) > 22) continue; const k = spikeAt(p.o, TM.t); if (k > .001) this.D.spikes.setMatrixAt(n++, this.at(p.x + .5, -.62 + .64 * k, p.y + .5)); } this.D.spikes.count = n; this.D.spikes.instanceMatrix.needsUpdate = true;
    // 촛농 연기와 불티, 서리 방의 눈가루
    this.acc += dt; if (this.acc > .16) { this.acc = 0; const L = TOMB.props.filter(p => (p.k === 'candle' || p.k === 'braz' || p.k === 'spire') && Math.abs(p.x - P.x) + Math.abs(p.y - P.y) < 13); const p = L[Math.floor(Math.random() * L.length)]; if (p) { if (p.k === 'spire') fx.sh.spray('spark', p.x, 1.1, p.y, 2, 0xa8e0ff, { v: .3, up: .2, life: 1.6, size: .045 }); else fx.sh.spray(p.k === 'braz' ? 'spark' : 'smoke', p.x, p.k === 'braz' ? 1.6 : 1.35, p.y, 1, p.k === 'braz' ? 0xffa050 : 0x6a6258, { v: .1, up: .6, life: 1.6, size: p.k === 'braz' ? .05 : .16, a: .35 }); } }
    void Y;
  }
}
