// 181 로웬 성 세우기(3D v147): 벽·탑·성문·수호탑·옥좌·공성 진지. 규칙은 game/siege.ts, 자리는 world/siege.ts, 모양은 castlegeo3d.ts. 처음 들어갈 때 한 번만 만듦
import * as THREE from 'three';
import { CASTLE, type CastProp } from '../world/siege.ts';
import { P, hazards } from '../game/state';
import { SS } from '../game/siege';
import { SG } from '../data/siege.ts';
import { DYES } from '../data/band.ts';
import { hash } from '../world/map.ts';
import { bandOf } from './bands.ts';
import { castleGeos } from './castlegeo3d.ts';
import { depthGeos } from './depthgeo3d.ts';
import { hallSkin } from './hall3d.ts';
import { folkSkin } from './folkbody3d.ts';
import { flagGeo } from './merc3d.ts';
import { seeThru } from './see3d.ts';
import { Near3D } from './near3d.ts';
import { arrowGeo, type Fx3D } from './fx3d';
import type { Src } from './light3d';

type Put = { x: number; y: number; ry?: number; h?: number; sx?: number; sz?: number; c?: number };
const BLUE = 0x2c4068, WARD = 0x8fd0ff, PI = Math.PI, T = (e: number) => e * e * (3 - 2 * e);
/** 벽 마디 자리(띠 안 좌표) */
function walls() {
  const C = CASTLE, H = C.hall, S: Put[] = [], half: Put[] = [];
  for (let x = 20; x <= 36; x += 2) S.push({ x, y: C.s, ry: 0 }); for (let x = 45; x <= 61; x += 2) S.push({ x, y: C.s, ry: 0 });
  for (let i = 0; i < 10; i++) for (const x of [37.4 - i * 2, 43.6 + i * 2]) if (x > 18.6 && x < 62.4) S.push({ x, y: C.n, ry: x > H.x0 && x < H.x1 ? 0 : PI });
  for (let y = 18; y <= 36; y += 2) { S.push({ x: C.w, y, ry: -PI / 2 }); S.push({ x: C.e, y, ry: PI / 2 }); }
  for (let y = 5; y <= 15; y += 2) { half.push({ x: H.x0 - .5, y, ry: -PI / 2, sz: .5 }); half.push({ x: H.x1 + .5, y, ry: PI / 2, sz: .5 }); }
  for (let i = 0; i < 11; i++) half.push({ x: 30 + (i + .5) * 21 / 11, y: 3.5, ry: PI, sx: 21 / 22, sz: .5 });
  return { S, half };
}
export class Castle3D {
  srcs: Src[] = []; near = new Near3D(26); private sc: THREE.Scene; private uT: { value: number }; private made = false; private lite = false;
  private D = {} as Record<string, THREE.InstancedMesh>; private tint: [THREE.InstancedMesh, number][] = []; private m4 = new THREE.Matrix4(); private e = new THREE.Euler(0, 0, 0, 'YXZ'); private q = new THREE.Quaternion(); private p = new THREE.Vector3(); private s = new THREE.Vector3(); private c = new THREE.Color();
  private gk = 0; private ik = 0; private treb = [9, 9]; private lastTreb = 0; private aim = [0, 0]; private stuck: { x: number; y: number; t: number; a: number }[] = []; private seen = new Set<object>(); private flag?: THREE.Mesh; private fk = ''; private fy = 0; private col = 0; private spark = 0; private wsrc: Src[] = []; private cry = [0, 0, 0];
  constructor(sc: THREE.Scene, uT: { value: number }) {
    this.sc = sc; this.uT = uT; const Y = CASTLE.y0, L = (x: number, y: number, h: number, c: number, r: number, a: number, flick = 1) => { const s = { x, y: y + Y, h, c, r, a, night: false, flick }; this.srcs.push(s); return s; };
    for (const p of CASTLE.props) if (p.k === 'camp') L(p.x, p.y, .6, 0xff8a3c, 6.5, 1); else if (p.k === 'shed') L(p.x + Math.sign(40.5 - p.x) * .3, p.y, 1.1, 0xff7a2c, 4.5, .6);
    for (const k of [-1, 1]) { L(40.5 + k * 1.32, 6.4, 1.8, 0xff9a48, 8, 1); L(40.5 + k * 1.5, 38.5, 2.8, 0xff9a48, 6, .8); L(40.5 + k * 1.5, 18.1, 2.8, 0xff9a48, 6, .8); }
    this.wsrc = CASTLE.ward.map(w => L(w.x, w.y + .6, 3.2, WARD, 7, .9, 0));
  }
  setFar(m: number) { this.near.setFar(m === 24 ? 26 : m); }
  private at(x: number, h: number, y: number, ry = 0, rx = 0, sx = 1, sy = 1, sz = sx) { this.q.setFromEuler(this.e.set(rx, ry, 0)); return this.m4.compose(this.p.set(x, h, y), this.q, this.s.set(sx, sy, sz)); }
  private make() {
    this.made = true; const G = castleGeos(this.lite), DG = depthGeos(), Y = CASTLE.y0, b = bandOf(Y + 30), solid = hallSkin(), see = seeThru(hallSkin(), .55, true), low = new Set(['stakes', 'camp', 'cart', 'barrel', 'hay', 'wreck', 'carpet', 'wreckage', 'wardX', 'mount', 'crystal', 'ward']);
    const mk = (k: string, g: THREE.BufferGeometry, n: number, tinted = false) => { const o = new THREE.InstancedMesh(g, low.has(k) ? solid : see, n); for (let i = 0; i < n; i++) { o.setMatrixAt(i, this.at(0, 0, 0, 0, 0, 1e-4, 1e-4)); o.setColorAt(i, this.c.setHex(0xffffff)); } o.castShadow = k !== 'carpet'; o.receiveShadow = true; o.userData.band = b; o.name = 'castle'; this.sc.add(o); if (tinted) this.tint.push([o, 1]); return o; };
    const still = (k: string, g: THREE.BufferGeometry, L: Put[], tinted = false) => { if (!L.length) return; const o = mk(k, g, L.length, false); L.forEach((a, i) => { o.setMatrixAt(i, this.at(a.x, a.h ?? 0, a.y + Y, a.ry ?? 0, 0, a.sx ?? 1, 1, a.sz ?? 1)); o.setColorAt(i, this.c.setHex(a.c ?? (tinted ? BLUE : 0xffffff))); }); this.near.add(k, o, L.length); if (tinted) this.tint.push([o, 0]); o.count = 0; };
    const { S, half } = walls(), slit = (p: Put) => hash(Math.floor(p.x * 2), Math.floor(p.y * 2), 181) < .42; still('wall', G.wall, S.filter(p => !slit(p))); still('slit', G.slit, S.filter(slit)); still('hwall', G.wall, half);
    const tw = CASTLE.corner.map(([x, y], i) => ({ x, y, ry: i * 1.3 })), dt = CASTLE.door.map(([x, y], i) => ({ x, y, ry: i * .8 })), fl = (L: Put[]) => L.map(p => ({ ...p, ry: .35 })); still('tower', G.tower, tw); still('dtower', G.dtower, dt); still('pennon', G.pennon, fl(tw), true); still('dpennon', G.dpennon, fl(dt), true);
    still('arch', G.arch, [{ x: 40.5, y: 37 }, { x: 40.5, y: CASTLE.n }]); still('seat', G.seat, [{ x: 40.5, y: CASTLE.throne.y - .5 }]); still('carpet', G.carpet, [{ x: 40.5, y: 6.7 }]);
    still('hang', G.hang, [5, 9, 13].flatMap(y => [{ x: 31.02, y, ry: PI / 2 }, { x: 49.98, y, ry: -PI / 2 }]).concat([{ x: 34.6, y: 4.02, ry: 0 }, { x: 46.4, y: 4.02, ry: 0 }, { x: 33.4, y: 18.1, ry: 0 }, { x: 47.6, y: 18.1, ry: 0 }, { x: 32, y: 38.12, ry: 0 }, { x: 49, y: 38.12, ry: 0 }]), true);
    for (let v = 0; v < 3; v++) still('rafter', G['rafter' + v], Array.from({ length: 12 }, (_, i) => i).filter(i => i % 3 === v).map(i => ({ x: i < 6 ? 31 : 50, y: 5 + (i % 6) * 2 + .3, h: 3.05, ry: i < 6 ? PI / 2 : -PI / 2 })));
    const by = new Map<CastProp, Put[]>(); for (const p of CASTLE.props) { const l = by.get(p.k) ?? []; by.set(p.k, l); l.push(p.k === 'treb' ? { x: p.x, y: p.y, ry: p.ry + PI } : p.k === 'ladder' ? { x: p.x, y: p.y - .5, ry: 0 } : { x: p.x, y: p.y, ry: p.ry }); }
    for (const [k, L] of by) still(k, (G as Record<string, THREE.BufferGeometry>)[k] ?? (DG as Record<string, THREE.BufferGeometry>)[k], L, k === 'stdb');
    const d = (n: string, k: string, c: number) => { const o = this.D[n] = mk(k, (G as Record<string, THREE.BufferGeometry>)[k], c); o.frustumCulled = false; }; d('gate0', 'gate0', 2); d('gate1', 'gate1', 2); d('gate2', 'gate2', 2); d('inner', 'gate0', 2); d('wreckage', 'wreckage', 1); d('ward', 'ward', 3); d('crystal', 'crystal', 3); d('wardX', 'wardX', 3); d('arm', 'trebArm', 2); d('mount', 'mount', 1);
    { const o = this.D.stone = mk('wreckage', new THREE.IcosahedronGeometry(.24, 2), 2); const g = o.geometry, n = g.attributes.position.count, src = G.wreckage; for (const [k, a] of Object.entries(src.attributes)) if (!g.attributes[k]) { const A = new Float32Array(n * a.itemSize); if (k === 'aC' || k === 'color') A.fill(.45); g.setAttribute(k, new THREE.BufferAttribute(A, a.itemSize)); } o.frustumCulled = false; }
    const am = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: THREE.DoubleSide }), ar = this.D.arrow = new THREE.InstancedMesh(arrowGeo(), am, 160); ar.frustumCulled = false; ar.count = 0; ar.userData.band = b; ar.castShadow = true; this.sc.add(ar);
    const tr = CASTLE.props.filter(p => p.k === 'treb'); this.aim = tr.map(p => p.ry + PI);
  }
  /** 자리 하나를 옮기고 올림 */
  private set(n: string, i: number, m: THREE.Matrix4) { const o = this.D[n]; o.setMatrixAt(i, m); o.instanceMatrix.needsUpdate = true; }
  private off(n: string, i: number) { this.set(n, i, this.at(0, -50, 0, 0, 0, 1e-4, 1e-4)); }
  update(dt: number, time: number, fx: Fx3D, lite: boolean) {
    if (P.y < CASTLE.y0 || P.y >= CASTLE.y0 + 60) { if (this.flag) this.flag.visible = false; return; } if (!this.made) { this.lite = lite; this.make(); }
    const Y = CASTLE.y0; this.near.update(P.x, P.y);
    // 깃발 빛깔: 성이 내 것이면 내 깃발 빛깔
    const mine = SS.def || SS.held || SS.win, col = mine ? DYES[P.band.dye][1] : BLUE; if (col !== this.col) { this.col = col; this.c.setHex(col); for (const s of this.near.sets) if (s.col && this.tint.some(t => t[0] === s.im)) { for (let i = 0; i < s.at.length; i++) this.c.toArray(s.col, i * 3); (s.im.instanceColor!.array as Float32Array).set(s.col); s.im.instanceColor!.needsUpdate = true; } }
    // 성문: 온전 → 금 감 → 부서짐. 지키는 주에는 활짝 열림
    { const g = SS.gate, broke = SS.open.gate && !SS.def, hurt = !!g && g.hp < g.mhp * .6; this.gk += ((SS.open.gate ? 1 : 0) - this.gk) * Math.min(1, dt * (broke ? 9 : 2)); const a = 1.75 * this.gk, k = broke ? 'gate2' : hurt ? 'gate1' : 'gate0', j = g && g.hit > 0 ? .025 * Math.sin(time * 90) : 0; for (const n of ['gate0', 'gate1', 'gate2']) if (n !== k) { this.off(n, 0); this.off(n, 1); } this.set(k, 0, this.at(40.5 - 1.55, 0, 37 + Y + .05 + j, a)); this.set(k, 1, this.at(40.5 + 1.55, 0, 37 + Y + .05 - j, PI - a * .8)); if (broke) this.set('wreckage', 0, this.at(40.5, 0, 36.2 + Y, .3)); else this.off('wreckage', 0); }
    { this.ik += ((SS.open.inner ? 1 : 0) - this.ik) * Math.min(1, dt * 1.6); const a = 1.7 * T(Math.min(1, this.ik)); this.set('inner', 0, this.at(40.5 - 1.55, 0, CASTLE.n + Y + .05, a)); this.set('inner', 1, this.at(40.5 + 1.55, 0, CASTLE.n + Y + .05, PI - a)); }
    // 수호탑 셋
    CASTLE.ward.forEach((w, i) => { const m = SS.ward[i], dead = SS.def || !m, y = w.y + Y, on = dead ? 0 : SS.ph === 0 ? .55 : 1; if (dead) { this.off('ward', i); this.off('crystal', i); this.set('wardX', i, this.at(w.x, 0, y, i * 2.1)); } else { const f = m.hp / m.mhp, j = m.hit > 0 ? .02 * Math.sin(time * 80) : 0, ch = m.atkA > 0 ? 1 - m.atkA / SG.wardWarn : 0; this.cry[i] += dt * (.7 + 9 * ch); this.set('ward', i, this.at(w.x + j, 0, y)); this.off('wardX', i); this.set('crystal', i, this.at(w.x + j, 3.36 + .05 * Math.sin(time * 1.6 + i), y, this.cry[i], 0, 1 + .15 * ch, 1 + .15 * ch)); this.c.setHex(WARD).lerp(this.c2.setHex(0xff8a50), .75 * (1 - f)).multiplyScalar(on * (1.1 + 1.6 * ch + .12 * Math.sin(time * (2 + 12 * (1 - f)) + i))); for (const n of ['ward', 'crystal']) { this.D[n].setColorAt(i, this.c); this.D[n].instanceColor!.needsUpdate = true; } if (Math.random() < dt * 5 * on) fx.sh.spray('spark', w.x, 3.3, y, 1, WARD, { v: .3, up: .3, g: -.05, life: 1.4, size: .022, sp: .25 }); } this.wsrc[i].a = on * .9; });
    // 투석기: 지렛대가 넘어가며 돌을 던짐
    { const tr = CASTLE.props.filter(p => p.k === 'treb'); if (SS.on && SS.ph === 0 && !SS.def && SS.treb > this.lastTreb + 2 && this.lastTreb < .5) this.treb[Math.floor(SS.t / SG.treb.every) % 2] = 0; this.lastTreb = SS.treb;
      tr.forEach((p, i) => { const t = this.treb[i] += dt, a = t < .34 ? .76 - 2.75 * (t / .34) ** 2 : t < 1.6 ? -1.99 + .22 * Math.exp(-(t - .34) * 3) * Math.sin((t - .34) * 11) : -1.99 + 2.75 * T(Math.min(1, (t - 1.6) / 3.6)); this.set('arm', i, this.at(p.x, 2.32, p.y + Y, this.aim[i], a));
        const u = (t - .2) / (SG.treb.fly - .2); if (u > 0 && u < 1) { const x = p.x + (40.5 + (i ? .7 : -.7) - p.x) * u, y = p.y - .4 + (37.6 - p.y + .4) * u, h = 4.9 + (2 - 4.9) * u + 5.2 * u * (1 - u) * 1.5; this.set('stone', i, this.at(x, h, y + Y, t * 5, t * 7)); if (Math.random() < dt * 40) fx.sh.spray('smoke', x, h, y + Y, 1, 0x8a7a64, { v: .2, up: .1, life: .7, size: .22, a: .5 }); } else this.off('stone', i); }); }
    // 성벽 화살비: 알린 자리에 비스듬히 떨어져 꽂혔다가 사라짐
    { let n = 0; const A = this.D.arrow, put = (x: number, h: number, y: number, a: number, k = 1) => { if (n < 160) A.setMatrixAt(n++, this.at(x, h, y, a, 1.12, k)); }, live = new Set<object>(); for (const z of hazards) if (z.mk === 'svolley') { live.add(z); for (let i = 0; i < 6; i++) { const e = z.t - .03 * i, b = i * 2.4, q = z.r * .75 * Math.sqrt((i + .5) / 6), x = z.x + Math.cos(b) * q, y = z.y + Math.sin(b) * q; if (e < .42) put(x + .3 * e * 9 * .4, .3 + Math.max(0, e) * 17, y - Math.max(0, e) * 8, .3 * Math.cos(i)); if (e <= .03 && !this.seen.has(z)) this.stuck.push({ x, y, t: 3.2 + .5 * Math.random(), a: .3 * Math.cos(i) }); } if (z.t <= .06) this.seen.add(z); } for (const o of this.seen) if (!live.has(o)) this.seen.delete(o); this.stuck = this.stuck.filter(s => (s.t -= dt) > 0); for (const s of this.stuck) put(s.x, .24, s.y, s.a, Math.min(1, s.t * 2)); A.count = n; A.instanceMatrix.needsUpdate = true; }
    // 내 깃발: 지키는 주에는 안뜰 돌 단 위에, 차지하는 주에는 왕좌 곁에 차오르며 섬
    if (SS.def) this.set('mount', 0, this.at(40.5, 0, 28 + Y, .2)); else this.off('mount', 0); const show = SS.def ? 1 : SS.win ? 1 : SS.ph === 3 ? SS.claim / SG.claim : 0, fk = P.band.em + ':' + P.band.dye;
    if (show > .01 && (!this.flag || this.fk !== fk)) { this.flag?.geometry.dispose(); this.flag?.removeFromParent(); const m = new THREE.MeshStandardMaterial(); folkSkin(m, this.uT); m.emissive.set(DYES[P.band.dye][1]).multiplyScalar(.14); this.flag = new THREE.Mesh(flagGeo(P.band.em, P.band.dye), m); this.flag.castShadow = true; this.fk = fk; this.sc.add(this.flag); }
    if (this.flag) { this.flag.visible = show > .01; this.fy += (show - this.fy) * Math.min(1, dt * 4); const hit = SS.def && SS.flag < SG.def.flag * .5 ? .05 * Math.sin(time * 5) : 0; this.flag.position.set(SS.def ? 40.5 : 42.1, SS.def ? .3 : -3.1 * (1 - this.fy), (SS.def ? 28 : 8.4) + Y); this.flag.rotation.set(0, SS.def ? .2 : .45, hit); this.flag.scale.setScalar(SS.def ? 1.35 : 1.15); }
    // 불티와 연기
    if ((this.spark -= dt) <= 0) { this.spark = .1; for (const s of this.srcs) { if (s.flick === 0 || Math.hypot(s.x - P.x, s.y - P.y) > 15) continue; if (Math.random() < .5) fx.emit(s.x + (Math.random() - .5) * .3, s.y + (Math.random() - .5) * .3, s.h, { c: Math.random() < .6 ? 0xff9a3a : 0xffd070, spd: 8, up: 46, life: 1.1, size: .07, spark: true }); if (Math.random() < .12) fx.sh.spray('smoke', s.x, s.h + .5, s.y, 1, 0x3c3632, { v: .2, up: .8, g: -.05, life: 2.4, size: .4, a: .3 }); } }
  }
  private c2 = new THREE.Color();
}
