// 실시간 3D 효과(2단계): 불꽃 알갱이·고리·투사체. 2D Scene.handleFx 의 종류를 같은 느낌으로 옮김.
// 2D 수치(화면 픽셀)를 그대로 받아 PX(1/32 m)로 바꿔 씀 → 2D 와 효과 조정 값을 맞추기 쉬움.
import { siegeFx, siegeHit } from './siegefx3d.ts';
import { SMK } from '../data/siege.ts';
import { vargosFx, vargosHit } from './vargosfx3d.ts';
import { VMK } from '../data/vargos.ts';
import { formSkillOut } from './formskill3d.ts';
import { traitOut } from './trait3d.ts';
import { mercFx } from './mercfx3d.ts';
import { SOUL } from '../data/soul.ts';
import * as THREE from 'three'; import { Spikes } from './spikes3d.ts';
import { Shapes } from './fxshape3d.ts'; import { morphOut, type Beat, type How, type MorphLook } from './morph3d.ts'; import { enchOut, type WepAt } from './enchfx3d.ts';
import { AURA } from './bossfx3d.ts'; import { MD } from '../data/defs.ts'; import { matOf } from '../audio/kind.ts'; import { mobOut } from './mobdie3d.ts'; import { CRIT } from './critstop.ts'; import { streakOut } from './streakfx3d.ts'; import { ST, flameOf } from '../game/streak.ts'; import { petOut, ailOut, chainTo, fieldOut, skillOut } from './skillfx3d.ts'; import { warnIn, warnOut } from './bosswarn3d.ts';
import type { Fx, Proj } from '../game/state';

export const PX = 1 / 32;   // 2D 화면 1픽셀 ≈ 3D 1/32 m(2D 기사 키 약 60px ≈ 1.86m)
const N = 2400;   // 알갱이 최대 개수(돌려 씀)
const RINGS = 24;

export interface Emit { n?: number; c: number; spd?: number; up?: number; life?: number; g?: number; size?: number; grow?: number; spark?: boolean; spread?: number }
const hex = (s: string) => new THREE.Color(s).getHex();

/** 2D handleFx 와 같은 종류 목록(시험에서 빠짐없이 다루는지 확인) */
export const FX_KINDS = ['field', 'ail', 'num', 'flash', 'hit', 'boom', 'die', 'lvl', 'enchant', 'slash', 'spin', 'heal', 'quest', 'zap', 'area', 'warn', 'warp', 'form', 'skill', 'crumble', 'kindle', 'gate', 'chest', 'burst', 'soul', 'merc', 'vargos', 'siege', 'trait', 'fskill', 'trial', 'pet', 'ride', 'starfall'] as const;

const VS = `
attribute float sz; attribute float al; attribute float sp; varying vec3 vC; varying float vA; varying float vS; uniform float scale;
void main() { vC = color; vA = al; vS = sp; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = sz * scale / -mv.z; gl_Position = projectionMatrix * mv; }`;
const FS = `
varying vec3 vC; varying float vA; varying float vS;
void main() { float d = length(gl_PointCoord - .5) * 2.0; if (d > 1.0) discard; float a = vS > .5 ? pow(1.0 - d, 2.5) * 1.6 : (1.0 - d * d); gl_FragColor = vec4(vC * (1.0 + vS * .6), a * vA); }`;

export const MUZZLE_T = .18;   // 투사체 그림이 무기 끝에서 게임 위치로 옮겨 가는 시간(초)
export class Fx3D {
  /** 땅에서 솟는 입체 가시(186) */ spk: Spikes;
  shake = 0; /** 모양 있는 효과(궤적·충격파·빛기둥·불꽃·조각) */ sh: Shapes;
  private pos = new Float32Array(N * 3); private col = new Float32Array(N * 3); private sz = new Float32Array(N); private al = new Float32Array(N); private sp = new Float32Array(N);
  private vel = new Float32Array(N * 3); private life = new Float32Array(N); private max = new Float32Array(N); private g = new Float32Array(N); private grow = new Float32Array(N); private s0 = new Float32Array(N);
  private next = 0; private geo = new THREE.BufferGeometry(); private mat: THREE.ShaderMaterial; private pts: THREE.Points;
  private rings: { m: THREE.Mesh; t: number; max: number; s0: number; s1: number; a: number }[] = [];
  private later: { t: number; f: () => void }[] = [];
  private pm: THREE.Mesh[] = []; private c = new THREE.Color(); private seenP = new WeakSet<Proj>();   // 67 처음 본 투사체: 손끝 섬광
  private ball = new THREE.SphereGeometry(1, 20, 14);

  private sc: THREE.Scene;
  constructor(sc: THREE.Scene) {
    this.sc = sc; this.sh = new Shapes(sc); this.spk = new Spikes(sc);
    const a = (b: Float32Array, n: number) => new THREE.BufferAttribute(b, n).setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('position', a(this.pos, 3)); this.geo.setAttribute('color', a(this.col, 3)); this.geo.setAttribute('sz', a(this.sz, 1)); this.geo.setAttribute('al', a(this.al, 1)); this.geo.setAttribute('sp', a(this.sp, 1));
    this.geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    this.mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { scale: { value: 400 } }, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.pts = new THREE.Points(this.geo, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 10; sc.add(this.pts);
    const rg = new THREE.RingGeometry(.86, 1, 48).rotateX(-Math.PI / 2);
    for (let i = 0; i < RINGS; i++) {
      const m = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      m.visible = false; m.renderOrder = 9; sc.add(m); this.rings.push({ m, t: 0, max: 0, s0: 0, s1: 0, a: 0 });
    }
  }
  /** 화면 높이(px)·시야각 → 알갱이 크기 비율 */
  resize(h: number, fovDeg: number) { this.mat.uniforms.scale.value = h / (2 * Math.tan(fovDeg * Math.PI / 360)); }

  /** x,y = 지도 칸, h = 땅 위 높이(m). 속도·높이는 2D 픽셀 값 */
  emit(x: number, y: number, h: number, o: Emit) {
    const n = o.n ?? 1, sd = (o.spread ?? 0) * PX;
    for (let k = 0; k < n; k++) {
      const i = this.next; this.next = (this.next + 1) % N;
      const a = Math.random() * Math.PI * 2, s = (o.spd ?? 30) * (.4 + Math.random() * .6) * PX;
      this.pos[i * 3] = x + (Math.random() - .5) * sd; this.pos[i * 3 + 1] = h; this.pos[i * 3 + 2] = y + (Math.random() - .5) * sd;
      this.vel[i * 3] = Math.cos(a) * s; this.vel[i * 3 + 1] = (o.up ?? 20) * (.5 + Math.random() * .7) * PX; this.vel[i * 3 + 2] = Math.sin(a) * s;
      this.c.setHex(o.c); this.col[i * 3] = this.c.r; this.col[i * 3 + 1] = this.c.g; this.col[i * 3 + 2] = this.c.b;
      this.life[i] = 0; this.max[i] = (o.life ?? .8) * (.6 + Math.random() * .6); this.g[i] = (o.g ?? 0) * PX; this.grow[i] = o.grow ?? 0;
      this.s0[i] = (o.size ?? .25) * (.6 + Math.random() * .7) * (o.spark ? .55 : 1); this.sp[i] = o.spark ? 1 : 0; this.al[i] = 1; this.sz[i] = this.s0[i];
    }
  }
  /** 땅에 퍼지는 고리. s = 반지름(m), max = 초, a = 밝기 */
  ring(x: number, y: number, c: number, s0: number, s1: number, max: number, a: number, h = .04) {
    const r = this.rings.find(q => !q.m.visible) ?? this.rings.reduce((p, q) => (q.t / q.max > p.t / p.max ? q : p));
    (r.m.material as THREE.MeshBasicMaterial).color.setHex(c); r.m.position.set(x, h, y); r.m.visible = true; Object.assign(r, { t: 0, max, s0, s1, a });
  }
  after(sec: number, f: () => void) { this.later.push({ t: sec, f }); }
  /** 부활 빛기둥: 금빛 고리 + 위로 오르는 빛 알갱이 */
  rise(x: number, y: number) {
    this.sh.pillar(x, y, 0xffd880, .75, 4, 1.4); this.sh.disk('rune', x, y, 0xffe08a, 0, 1.7, 1.4, .9); this.ring(x, y, 0xffe08a, .2, 1.6, .8, .9);
    for (let i = 0; i < 6; i++) this.after(i * .12, () => this.emit(x, y, .1, { n: 16, c: i % 2 ? 0xfff2c4 : 0xffd060, spd: 20, up: 200, life: 1.1, size: .28, spread: 18, g: -30 }));
  }

  /** 쥔 무기의 자리(194 강화 연출). 없으면 몸 둘레에서 */ weapon: () => WepAt | null = () => null; /** 연출 줄이기 */ low = false;
  /** 주인공 자리(칼자국 방향을 정함) */
  hero: () => { x: number; y: number } | null = () => null;
  private toward(x: number, y: number): [number, number] { const h = this.hero(); if (!h) return [Math.PI / 4, 1]; const dx = x - h.x, dy = y - h.y, d = Math.hypot(dx, dy); return d < .05 ? [Math.PI / 4, 1] : [Math.atan2(dy, dx), d]; }
  /** 폭발: 섬광 → 불덩이 → 연기, 땅에는 충격파와 그을음, 돌 조각이 튐. r = 반지름(m) */
  private blast(x: number, y: number, r: number, c: number) {
    const S = this.sh; S.spray('flash', x, .8, y, 1, 0xffc070, { life: .24, size: r * 1.5 }); S.spray('fire', x, .45, y, 14, c, { v: r * 1.9, up: 1.7, life: .62, size: r * .42, sp: r * .25 }); S.spray('fire', x, .7, y, 5, 0xffa040, { v: r * .5, up: 3, life: .7, size: r * .5, sp: r * .15 });
    S.spray('smoke', x, .7, y, 8, 0x3c3632, { v: r * .8, up: 1.7, life: 1.5, size: r * .5, sp: r * .3, wait: .2, a: .8 }); S.spray('spark', x, .6, y, 26, 0xffc070, { v: r * 4, up: 4.4, g: 9.8, life: .75, size: .026 }); S.spray('rock', x, .2, y, 9, 0x6a5c50, { v: r * 2, up: 4.2, g: 9.8, life: 1.3, size: .085 }); S.disk('shock', x, y, 0xffa860, .2, r * 1.35, .45, 1); S.disk('scorch', x, y, 0xff6a20, 0, r * .95, 2.1, 1, .035);
  }
  handle(f: Fx) {
    if (f.k === 'num' || f.k === 'flash') return;
    const { x, y } = f, S = this.sh;
    if ((f.k === 'boom' || f.k === 'zap') && f.mk && f.r && AURA[f.mk]) { warnOut(S, f.mk, hex(f.c ?? '#ff7a2a'), x, y, f.r); this.shake = Math.max(this.shake, f.r > 2 ? 9 : 4); return; }   // 보스 공격이 터짐
    if (f.k === 'boom' && f.mk && SMK.has(f.mk)) { this.shake = Math.max(this.shake, siegeHit(S, f.mk, x, y, f.r ?? 1)); return; }   // 181 공성전
    if (f.k === 'boom' && f.mk && VMK.has(f.mk)) { this.shake = Math.max(this.shake, vargosHit(S, f.mk, x, y, f.r ?? 1.5)); return; }   // 180 바르고스
    switch (f.k) {
      case 'siege': this.shake = Math.max(this.shake, siegeFx(S, f)); break;
      case 'vargos': this.shake = Math.max(this.shake, vargosFx(S, f)); break;
      case 'hit': {   // 맞은 자리 섬광 + 불티, 크게 맞으면 짧은 베임 자국
        const c = hex(f.c), cr = f.c === CRIT; if (f.big) this.shake = Math.max(this.shake, cr ? 6 : 3); const [yaw] = this.toward(x, y);
        S.spray('flash', x, 1.05, y, 1, c, { life: cr ? .26 : .18, size: cr ? 1.1 : f.big ? .75 : .5 }); S.spray('spark', x, 1.05, y, cr ? 18 : f.big ? 11 : 6, c, { v: 4.6, up: 2.6, g: 9, life: .38, size: .022 });
        if (f.big) S.arc(x - Math.cos(yaw) * .5, 1.05, y - Math.sin(yaw) * .5, .85, yaw, (Math.random() - .5) * 2.2, 1.5 * (Math.random() < .5 ? -1 : 1), .2, c, cr ? .9 : .55, .22); if (cr) S.disk('shock', x, y, c, .1, 1.1, .3, .8); break; }
      case 'boom': this.blast(x, y, 1.5, 0xff7a2a); this.shake = Math.max(this.shake, 4); break;
      case 'die': if (ST.n && !this.low) { const d = (MD as Record<string, { sz: number } | undefined>)[f.mk ?? ''], boss = !!(f.mk && AURA[f.mk]); streakOut(S, boss ? 0 : flameOf(ST.n), ST.up, x, y, Math.max(.7, Math.min(1.6, (d?.sz ?? 22) / 22)), this.hero()); }   // 197 연속 처치
        if (f.mk && AURA[f.mk]) break;   /* 보스는 bossfx3d 가 맡음 */ { const d = (MD as Record<string, { sz: number } | undefined>)[f.mk ?? '']; mobOut(S, matOf(f.mk ?? ''), hex(f.c), x, y, Math.max(.55, Math.min(2, (d?.sz ?? 22) / 22))); } break;
      case 'lvl': if (f.c) {   // 75 강화 스킬(방패 막기·함성·수호): 발밑 마법진 + 스킬 빛깔 기둥
          const c = hex(f.c); S.disk('rune', x, y, c, 0, 1.7, 1.1, 1); S.pillar(x, y, c, .75, 3, 1); S.disk('shock', x, y, c, .2, 2.2, .5, .8); S.spray('spark', x, .3, y, 14, c, { v: .9, up: 3.4, g: 1.5, life: .9, size: .02, sp: .7 }); break;
        } S.disk('rune', x, y, 0x5fffc8, 0, 2.2, 1.6, 1); S.pillar(x, y, 0x5fffc8, .9, 4.6, 1.5); S.pillar(x, y, 0xfff2c4, .5, 5.4, 1.3, .8, .1); S.disk('shock', x, y, 0xbfffe8, .2, 3, .7, 1); S.spray('spark', x, .2, y, 40, 0xbfffe8, { v: 1.4, up: 5, g: 2, life: 1.3, size: .024, sp: .9, wait: .35 }); break;
      case 'enchant': { if (f.r) { this.shake = Math.max(this.shake, enchOut(S, f, f.slot === 'arm' ? null : this.weapon(), this.low, (c, s0, s1, t, a) => this.ring(x, y, c, s0, s1, t, a))); break; } const c = f.ok ? 0x7fd0ff : 0xff5a4a; if (f.ok) { S.pillar(x, y, c, .6, 3, 1); S.disk('rune', x, y, c, 0, 1.5, 1.1, .9); S.spray('spark', x, .8, y, 30, c, { v: 1.6, up: 3.2, g: 1, life: 1, size: .022, sp: .4 }); } else { S.spray('flash', x, 1.1, y, 1, c, { life: .3, size: 1.2 }); S.spray('spark', x, 1.1, y, 34, c, { v: 5, up: 2.5, g: 9, life: .6, size: .026 }); S.spray('smoke', x, 1, y, 6, 0x5a4a48, { v: .9, up: 1.1, life: 1, size: .5 }); } break; }
      case 'slash': {   // 휘두른 칼날 궤적(스킬 일격은 스킬 빛깔로 크게 두 번)
        const c = f.c ? hex(f.c) : 0xffe6a0, k = f.c ? 1.35 : 1, [yaw, d] = this.toward(x, y), b = Math.min(d, 1.05), cx = x - Math.cos(yaw) * b, cy = y - Math.sin(yaw) * b, sg = f.dir % 2 ? -1 : 1;
        S.arc(cx, 1.05, cy, 1.45 * k, yaw, .62 * sg, 3 * sg, .36, c, 1, .5); S.arc(cx, 1.05, cy, 1.3 * k, yaw, .62 * sg, 2.7 * sg, .3, 0xffffff, .35, .22); S.spray('flash', x, 1.05, y, 1, c, { life: .22, size: 1.1 * k }); S.spray('spark', x, 1.05, y, 16, c, { v: 5.5, up: 2.4, g: 9, life: .42, size: .024 });
        if (f.c) { S.arc(cx, 1.05, cy, 1.55 * k, yaw, -.8 * sg, -3.1 * sg, .4, c, 1, .55, .09); S.disk('shock', x, y, c, .1, 1.8, .42, .9, .05, .06); S.spray('smoke', x, .1, y, 7, 0x8a8074, { v: 2.2, up: .3, life: .7, size: .4, a: .6 }); }
        this.shake = Math.max(this.shake, f.c ? 7 : 5); break;
      }
      case 'spin': {   // 75 범위 스킬: 한 바퀴 도는 칼날 두 줄 + 충격파(크기 = 실제 범위) + 흙먼지
        const c = f.c ? hex(f.c) : 0x9fe8ff, r = f.r || 2.2, a0 = Math.random() * 6.28; S.arc(x, .95, y, r * .98, a0, .10, 5.4, .5, c, 1, .46); S.arc(x, 1.2, y, r * .8, a0 + 2.8, -.16, 5, .46, c, .8, .3, .05);
        S.disk('shock', x, y, c, .3, r * 1.12, .5, 1, .05, .05); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; S.shoot('smoke', [x + Math.cos(a) * r * .7, .12, y + Math.sin(a) * r * .7], [Math.cos(a) * 2, .5, Math.sin(a) * 2], .75, 0x8a8074, .4, 0, .08, .55); } S.spray('spark', x, .7, y, 26, c, { v: r * 2.6, up: 1.6, g: 5, life: .5, size: .024, sp: r * .5 });
        if (r >= 2.8) { S.disk('shock', x, y, c, r * .4, r * 1.3, .55, .8, .06, .14); S.disk('scorch', x, y, c, 0, r * .8, 1.6, .7, .035, .08); }
        this.shake = Math.max(this.shake, 6); break; }
      case 'heal': { const c = f.c ? hex(f.c) : 0x7fffb0; S.disk('rune', x, y, c, 0, 1.3, 1, .8); S.pillar(x, y, c, .62, 2.7, 1, .9); for (let i = 0; i < 3; i++) this.after(i * .1, () => this.emit(x, y, .1, { n: 10, c, spd: 26, up: 110, life: 1, size: .2, spread: 34, g: -20, spark: true })); break; }
      case 'quest': S.disk('rune', x, y, 0xffd27a, 0, 2, 1.5, .9); S.disk('shock', x, y, 0xffd27a, .3, 3.2, .8, 1); S.pillar(x, y, 0xffc860, .8, 5, 1.4); S.spray('spark', x, .2, y, 36, 0xffe6b0, { v: 1.2, up: 5.6, g: 2.4, life: 1.3, size: .024, sp: .7, wait: .3 }); break;
      case 'zap': {   // 67 마법 맞음: 얼음은 조각이 튀어 땅에 떨어지고 서리가 깔림, 마력 탄은 번쩍이며 감기는 빛
        const ice = f.c === '#9fe8ff', c = f.c === '#c8a0ff' ? 0x9a5cff : hex(f.c); S.spray('flash', x, 1, y, 1, c, { life: .28, size: 1.15 }); S.disk('shock', x, y, c, .1, 1.1, .4, .8);
        if (ice) { S.spray('ice', x, 1, y, 11, 0x9fdcff, { v: 3, up: 2.6, g: 9.8, life: 1.1, size: .085, sp: .15 }); S.spray('smoke', x, .7, y, 6, 0xcfeaff, { v: 1.1, up: .3, life: .8, size: .45, a: .6 }); S.spray('spark', x, 1, y, 10, 0xe8f8ff, { v: 4, up: 1.5, g: 8, life: .4, size: .018 }); }
        else { const a0 = Math.random() * 6.28; for (let i = 0; i < 3; i++) S.arc(x, 1, y, .62 - i * .1, a0 + i * 2.1, 1 - i, 4.4, .34, c, .9, .3, i * .03); S.spray('spark', x, 1, y, 16, c, { v: 3.6, up: 3, g: 3, life: .5, size: .022 }); } break;
      }
      case 'area':
        if (f.st === 'meteor') {   // 하늘에서 떨어지는 달군 바위 → 0.55초 뒤 폭발
          S.disk('warn', x, y, 0xff5a1a, 0, f.r, .56, .8); const o = [x - 4.2, 9, y - 4.2], v = [4.2 / .55, -8.8 / .55, 4.2 / .55]; S.shoot('hot', o, v, .8, 0x6a4a3a, .52); S.disk('ring', x, y, 0xff7a2a, f.r, .3, .55, .5);
          for (let i = 0; i < 30; i++) { const t = i / 30 * .55; S.shoot('fire', [o[0] + v[0] * t + (Math.random() - .5) * .3, o[1] + v[1] * t, o[2] + v[2] * t + (Math.random() - .5) * .3], [v[0] * .06, 1, v[2] * .06], .4, i % 3 ? 0xff7a2a : 0xffb050, .62, 0, t); if (i % 3 === 0) S.shoot('smoke', [o[0] + v[0] * t, o[1] + v[1] * t, o[2] + v[2] * t], [0, .6, 0], .9, 0x4a423e, .5, 0, t + .1, .7); }
          this.after(.55, () => { this.blast(x, y, f.r * 1.15, 0xff6a20); this.shake = Math.max(this.shake, 10); });
        } else {   // 화살비: 비스듬히 꽂히는 빛 화살, 닿은 자리마다 먼지
          S.disk('rune', x, y, 0xc8ff90, 0, f.r, .8, .7); const n = Math.round(34 * S.k); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, rr = Math.sqrt(Math.random()) * f.r, X = x + Math.cos(a) * rr, Y = y + Math.sin(a) * rr, w = i / n * .38; S.shoot('spark', [X - 1.3, 6.6, Y - .5], [1.3 / .26, -6.6 / .26, .5 / .26], .262, 0xe8ffc0, .035, 0, w); if (i % 2) S.shoot('smoke', [X, .1, Y], [0, .5, 0], .6, 0x9a907c, .32, 0, w + .26, .55); S.spray('spark', X, .1, Y, 2, 0xd8ffb0, { v: 2, up: 2.4, g: 9, life: .3, size: .016, wait: w + .26 }); }
          this.after(.28, () => S.disk('shock', x, y, 0xd8ffb0, .4, f.r * 1.1, .5, .7));
        }
        break;
      case 'skill': if (f.id === 'trap' || f.id === 'nova') this.spk.out(f.id, f.id === 'trap' ? f.tx : x, f.id === 'trap' ? f.ty : y, f.r ?? 2, S.k); if (f.id === 'chain') chainTo(S, x, y, f.tx, f.ty); else skillOut(S, f.id, x, y, f.tx, f.ty, f.r ?? 1); break;
      case 'field': fieldOut(S, f.id, x, y, f.r); break;
      case 'ail': ailOut(S, f.w, x, y, hex(f.c), f.h); break;
      case 'warn': warnIn(S, f.mk ?? '', hex(f.c), x, y, f.r, f.t); break;
      // 지하던전(v141): 바닥·벽이 무너짐, 횃대에 불이 붙음, 돌문이 갈리며 열림, 상자가 열림
      case 'crumble': S.disk('scorch', x, y, 0x2a2420, .5, .8, .9, .5); S.spray('rock', x, .4, y, 16, 0x8c7c6a, { v: 2.1, up: 3.2, g: 9, life: .9, size: .07, sp: .5 }); S.spray('smoke', x, .3, y, 9, 0x9a8c78, { v: 1.1, up: .8, g: 0, life: 1.4, size: .6, sp: .6, a: .6 }); this.shake = Math.max(this.shake, f.fall ? 9 : 4); break;
      case 'burst': if (f.v === 'puff') { S.disk('shock', x, y, 0xc8e060, .3, f.r * 1.1, .5, .8); S.spray('rock', x, .4, y, 14, 0x9c7434, { v: 2.4, up: 3, g: 9, life: .8, size: .055, sp: .25 }); S.spray('spark', x, .5, y, 34, 0xd8f060, { v: 2.2, up: 2.6, g: 1.2, life: 1.9, size: .026, sp: .4 }); for (let i = 0; i < 5; i++) S.spray('smoke', x, .3, y, 7, i % 2 ? 0x6c7c2c : 0x8c8c38, { v: f.r * .62, up: .55, g: -.04, life: 2.6, size: .85, sp: .7, a: .5, wait: i * .42 }); }
        else if (f.v === 'gush') { S.disk('shock', x, y, 0xff6a20, .3, f.r * 1.3, .45, .9); S.disk('scorch', x, y, 0x2a0c04, f.r * .8, f.r, 4, .8); for (let i = 0; i < 4; i++) S.spray('spark', x, .2, y, 26, i % 2 ? 0xffb040 : 0xff5a18, { v: 1.7, up: 7.5 - i, g: 9.5, life: 1.3, size: .06, sp: .35, wait: i * .32 }); S.spray('rock', x, .3, y, 16, 0x2c1c16, { v: 2.8, up: 4.4, g: 9.5, life: 1.1, size: .08, sp: .25 }); S.spray('smoke', x, .4, y, 9, 0x3c2c28, { v: .8, up: 1.6, g: -.1, life: 2.4, size: .8, sp: .5, a: .4, wait: .3 }); this.shake = Math.max(this.shake, 6); }
        else if (f.v === 'blades') { S.disk('rune', x, y, 0xc090ff, f.r * .9, f.r * 1.1, .9, .9); S.disk('shock', x, y, 0xe0c8ff, .2, f.r * 1.35, .35, .9); S.spray('rock', x, .1, y, 10, 0x4c4658, { v: 2.2, up: 2.6, g: 9.5, life: .8, size: .055, sp: .3 }); S.spray('spark', x, .3, y, 22, 0xd8b8ff, { v: 1.4, up: 3.4, g: 2.5, life: 1, size: .03, sp: .4 }); this.shake = Math.max(this.shake, 5); }
        else { S.disk('shock', x, y, 0xc0e8ff, .2, f.r * 1.3, .4, .9); S.spray('ice', x, .3, y, 22, 0xc8ecff, { v: 2.6, up: 3.4, g: 9.5, life: 1, size: .12, sp: .3 }); S.spray('smoke', x, .2, y, 9, 0xd4ecf8, { v: 1.5, up: .5, g: 0, life: 1.3, size: .6, sp: .4, a: .45 }); this.shake = Math.max(this.shake, 5); } break;
      case 'merc': mercFx(S, f); break;
      case 'fskill': { const sh = formSkillOut(S, f.id, x, y, f.r, f.t, this.low, (t, g) => this.after(t, g)); this.after(f.t, () => { this.shake = Math.max(this.shake, this.low ? 0 : sh); }); break; }   // 241
      case 'trait': this.shake = Math.max(this.shake, traitOut(S, f, this.low)); break;   // 238 무기 특기
      case 'soul': { const c = SOUL[f.v].c; if (f.how === 'hit') { if (f.v === 'r') { S.spray('spark', x, 1, y, 16, c, { v: 3.4, up: 2.4, g: 8, life: .5, size: .03, sp: .15 }); S.disk('shock', x, y, c, .1, .9, .25, .5); } else if (f.v === 'b') S.spray('spark', x, .3, y, 9, 0x70b0ff, { v: .5, up: 2.2, g: -.5, life: .9, size: .026, sp: .35 }); else S.spray('spark', x, .9, y, 9, c, { v: 3.8, up: .5, g: 1, life: .35, size: .026, sp: .2 }); }
        else if (f.how === 'fail') { S.spray('smoke', x, 1.1, y, 8, 0x5c5460, { v: .8, up: .9, g: 0, life: 1.4, size: .45, sp: .3, a: .5 }); S.spray('spark', x, 1.3, y, 18, c, { v: 2.2, up: 1.2, g: 7, life: .7, size: .02, sp: .2 }); }
        else { const up = f.how === 'grow'; S.disk('rune', x, y, c, .1, up ? 1.7 : 1.1, 1.3, .9); if (up) { S.pillar(x, y, c, .5, 3, 1.1, .8); S.disk('ring', x, y, c, .3, 2.4, .7, .7); } for (let i = 0; i < (up ? 3 : 1); i++) S.spray('spark', x, .2, y, 18, c, { v: 1, up: 3.2, g: .5, life: 1.2, size: .026, sp: .6, wait: i * .22 }); } break; }
      case 'kindle': S.spray('fire', x, 1.2, y, 14, 0xff8a3a, { v: .9, up: 2.4, g: -.5, life: .7, size: .34, sp: .3 }); S.spray('spark', x, 1.3, y, 26, 0xffc060, { v: 1.7, up: 3.6, g: 3, life: 1.2, size: .022, sp: .3 }); S.disk('ring', x, y, 0xff9a4a, .3, 3.2, .8, .8); break;
      case 'gate': for (let i = 0; i < 3; i++) this.after(i * .3, () => S.spray('smoke', x, .15, y, 6, 0x9a8c78, { v: 1.3, up: .5, g: 0, life: 1.3, size: .5, sp: 1.3, a: .55 })); S.disk('rune', x, y, 0x70c8ff, .2, 1.7, 1.2, .8); S.spray('spark', x, 2.2, y, 18, 0x9ad8ff, { v: 1.4, up: .8, g: 4, life: .9, size: .02, sp: .3 }); this.shake = Math.max(this.shake, 5); break;
      case 'chest': S.pillar(x, y, 0xffd070, .5, 2.2, 1.1, .8); S.spray('spark', x, .6, y, 30, 0xffe090, { v: 1.2, up: 3.4, g: 4, life: 1.1, size: .022, sp: .35 }); break;
      case 'form': { const d = (MD as Record<string, { col: string } | undefined>)[f.mon], c = hex(d?.col ?? '#e0a0ff'); this.morph(f.how === 'out' ? 'shed' : 'burst', f.how, x, y, { glow: c, hide: c, sub: c, mat: matOf(f.mon ?? ''), h: 1.8, r: .45 }); break; }   // 3D 화면은 scene3d 가 몸을 보고 박자마다 morph 를 부름
      case 'ride': { const c = hex(f.c); S.disk(f.on ? 'ring' : 'shock', x, y, c, .3, f.on ? 1.7 : 1.3, .45, .8, 0, .1); S.spray('smoke', x, .15, y, this.low ? 5 : 11, 0x9a8c78, { v: 1.9, up: .5, life: .7, size: .42, a: .5 }); if (f.on) S.spray('spark', x, .9, y, this.low ? 6 : 14, c, { v: 1.8, up: 1.6, g: 2, life: .6, size: .024 }); break; }   // 248 스티드를 부르고 돌려보냄
      case 'pet': petOut(S, f.id, x, y, f.tx, f.ty); break;   // 255
      case 'trial': chainTo(S, f.fx, f.fy, x, y); break;   // 246 크루서블의 번개
      case 'starfall': { const T = f.t, C = 0xffe6a0, W = 0xfffbe8; S.disk('warn', x, y, 0xffd880, 0, 1.6, T, .7);   // 258 밤하늘을 가르며 떨어지는 별: 꼬리 → 부딪힘
        for (let j = 0; j < 26; j++) { const u = j / 26, q = 1 - u; S.shoot('fire', [x - 7 * q, .3 + 15 * q, y - 5 * q], [0, .5, 0], .7, j % 3 ? C : W, 1.05 - .3 * q, 0, u * T); if (j % 2) S.shoot('spark', [x - 7 * q, .3 + 15 * q, y - 5 * q], [Math.cos(j * 2.4) * 1.4, 1, Math.sin(j * 2.4) * 1.4], .9, W, .06, 1, u * T); }
        S.disk('shock', x, y, W, .2, 3.4, .6, 1, .07, T); S.disk('shock', x, y, C, .1, 2.2, .8, 1, .08, T + .1); S.pillar(x, y, C, 1.1, 9, .9, 1, T); S.spray('rock', x, .1, y, 14, 0x3a3444, { v: 3.6, up: 5.6, g: 10, life: 1, size: .16, wait: T }); S.spray('spark', x, .4, y, 26, C, { v: 5, up: 5, g: 7, life: 1, size: .06, wait: T }); S.disk('scorch', x, y, 0xffb040, 0, 1.7, 3, 1, .03, T); break; }
      case 'warp': S.pillar(x, y, 0x9fd0ff, .7, 3.6, 1); S.disk('rune', x, y, 0xbfe4ff, 0, 1.5, 1.1, 1); for (let i = 0; i < 3; i++) S.arc(x, .4 + i * .6, y, .85 - i * .12, i * 2, .1, 5.6, .6, 0xbfe4ff, .7, .3, i * .08); S.spray('spark', x, .2, y, 22, 0xdff0ff, { v: .8, up: 4.2, g: 1, life: .9, size: .02, sp: .6 }); break;
    }
  }

  /** 199 변신 연출 한 박자 */
  morph(beat: Beat, how: How, x: number, y: number, L: MorphLook) { if (beat) this.shake = Math.max(this.shake, morphOut(this.sh, beat, how, x, y, L, this.low, (c, s0, s1, t, a) => this.ring(x, y, c, s0, s1, t, a))); }

  /** 살아 있는 알갱이·고리·남은 예약 수(시험용) */
  active() { let n = 0; for (let i = 0; i < N; i++) if (this.al[i] > 0) n++; return { parts: n, rings: this.rings.filter(r => r.m.visible).length, later: this.later.length, proj: this.pm.filter(m => m.visible).length, shapes: this.sh.live() }; }

  update(dt: number, proj: readonly Proj[]) { this.spk.update(dt);
    this.sh.update(dt);
    for (let i = this.later.length - 1; i >= 0; i--) { const l = this.later[i]; l.t -= dt; if (l.t <= 0) { this.later.splice(i, 1); l.f(); } }
    for (let i = 0; i < N; i++) {
      if (this.al[i] <= 0) continue;
      const L = (this.life[i] += dt), k = L / this.max[i];
      if (k >= 1) { this.al[i] = 0; this.sz[i] = 0; continue; }
      const j = i * 3; this.vel[j + 1] -= this.g[i] * dt;
      this.pos[j] += this.vel[j] * dt; this.pos[j + 1] = Math.max(.02, this.pos[j + 1] + this.vel[j + 1] * dt); this.pos[j + 2] += this.vel[j + 2] * dt;
      this.al[i] = k < .15 ? 1 : 1 - (k - .15) / .85; this.sz[i] = this.s0[i] * (1 + this.grow[i] * k);
    }
    for (const n of ['position', 'color', 'sz', 'al', 'sp']) (this.geo.getAttribute(n) as THREE.BufferAttribute).needsUpdate = true;
    for (const r of this.rings) {
      if (!r.m.visible) continue; r.t += dt; const k = r.t / r.max;
      if (k >= 1) { r.m.visible = false; continue; }
      r.m.scale.setScalar(Math.max(.01, r.s0 + (r.s1 - r.s0) * (1 - (1 - k) * (1 - k)))); (r.m.material as THREE.MeshBasicMaterial).opacity = r.a * (1 - k);
    }
    this.updProj(proj);
  }

  /** 주인공 투사체가 나가는 곳(지팡이 수정·활). 없으면 게임 위치 그대로 */
  muzzle: () => THREE.Vector3 | null = () => null;
  private mz = new WeakMap<Proj, THREE.Vector3>();
  /** 투사체: 불덩이·마법은 빛나는 공 + 꼬리 알갱이, 화살·얼음은 진행 방향 막대 */
  private updProj(proj: readonly Proj[]) {
    while (this.pm.length < proj.length) { const m = new THREE.Mesh(this.ball, ORB); m.renderOrder = 11; this.sc.add(m); this.pm.push(m); }
    const S = this.sh, now = S.t;
    this.pm.forEach((m, i) => {
      const p = proj[i]; m.visible = !!p && !p.chain; if (!p || p.chain) return;
      const pk = p.enemy ? (p.pk === 'bolt' || p.pk === 'frost' ? p.pk : 'enemy') : p.pk || 'fire', C = { enemy: 0xff4a1a, fire: 0xff8a2a, arrow: 0xfff6d0, bolt: 0xa878ff, frost: 0x9fe8ff }[pk];
      if (!p.enemy && !this.mz.has(p) && p.t < .1) { const z = this.muzzle(); if (z) this.mz.set(p, z.clone()); }
      m.position.set(p.x, p.z * PX, p.y); { const z = this.mz.get(p); if (z && p.t < MUZZLE_T) m.position.lerpVectors(z, m.position, p.t / MUZZLE_T); }   // 수정·활에서 나와 잠깐 사이에 게임 위치로(판정은 그대로)
      const X = m.position.x, h = m.position.y, Y = m.position.z, L = this.lastP.get(p), g = L ? now - L.t : 1;
      if (!this.seenP.has(p)) { this.seenP.add(p); if (!p.enemy && pk !== 'arrow') { S.spray('flash', X, h, Y, 1, C, { life: .2, size: .7 }); S.spray('spark', X, h, Y, 7, C, { v: 2.6, up: 1.4, g: 3, life: .3, size: .016 }); } }   // 67 시전 섬광
      const tx = p.m ? p.m.x : p.x + (p.vx || 0), ty = p.m ? p.m.y : p.y + (p.vy || 0), d = Math.hypot(tx - X, ty - Y) || 1, ux = (tx - X) / d, uy = (ty - Y) / d;
      if (pk === 'arrow') { m.geometry = arrowGeo(); m.material = ARROW; m.scale.setScalar(p.k ?? 1); m.lookAt(tx, h, ty); }
      else if (pk === 'frost') { m.geometry = iceGeo(); m.material = ICE; m.scale.setScalar(1); m.lookAt(tx, h, ty); m.rotateZ(now * 7 + i); }
      else { m.geometry = this.ball; m.material = pk === 'bolt' ? ORB : FIRE; m.scale.setScalar((pk === 'enemy' ? .2 : pk === 'bolt' ? .16 * (p.k ?? 1) : .17) * (1 + Math.sin(now * 25 + i) * .1)); m.rotation.set(now * 3, now * 5, 0); }   // 67 마력 탄 크게 + 맥박
      if (g < .016) return; this.lastP.set(p, { t: now, x: X, h, y: Y });   // 꼬리: 지난 자리와 지금 자리 사이를 채움
      const px = L?.x ?? X, py = L?.y ?? Y, ph = L?.h ?? h, n = Math.min(4, Math.max(1, Math.ceil(Math.hypot(X - px, Y - py) / .16)));
      for (let j = 0; j < n; j++) { const q = j / n, x = X + (px - X) * q, y = Y + (py - Y) * q, z = h + (ph - h) * q, r = () => (Math.random() - .5);
        if (pk === 'arrow') { if (j % 2 === 0) S.shoot('spark', [x, z, y], [ux * 6, 0, uy * 6], .2, p.c ? hex(p.c) : 0xfff0d0, p.c ? .05 : .018 * (p.k ?? 1), 0, 0, p.c ? 1 : .5); if (p.c && j % 2) S.shoot('spark', [x, z, y], [ux * 2 + r() * 2, r() * 2, uy * 2 + r() * 2], .35, hex(p.c), .014, 2); }   // 75 스킬 화살: 빛깔 꼬리
        else if (pk === 'frost') { S.shoot('smoke', [x, z, y], [r() * .4, .1, r() * .4], .45, 0xcfeaff, .2, 0, 0, .45); if (j === 0) S.shoot('spark', [x, z, y], [r() * 2, .6, r() * 2], .4, 0xe8f8ff, .012, 4); }   // 67 얼음 조각 꼬리
        else if (pk === 'bolt') { const a = now * 22 + j * .6; S.shoot('spark', [x - uy * Math.cos(a) * .17, z + Math.sin(a) * .17, y + ux * Math.cos(a) * .17], [ux * 1.5, 0, uy * 1.5], .34, j % 2 ? 0xc8a8ff : 0x7a40ff, .022, 0, 0, .8); if (j === 0) S.shoot('spark', [x, z, y], [ux * 3, 0, uy * 3], .24, 0x8a50ff, .06 * (p.k ?? 1), 0, 0, .55); }
        else { S.shoot('fire', [x + r() * .06, z, y + r() * .06], [r() * .5, .7, r() * .5], .36, C, pk === 'enemy' ? .34 : .27); if (j === 0) S.shoot('spark', [x, z, y], [r() * 2, 1, r() * 2], .4, 0xffc070, .012, 4); } }
    });
  }
  private lastP = new WeakMap<Proj, { t: number; x: number; h: number; y: number }>();
}
/** 투사체 재질·모양: 속이 희고 가장자리가 빛깔인 구슬, 살대·촉·깃이 있는 화살, 깎인 얼음 */
const orb = (c: number, op: number) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(c) } }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: 'varying float f; varying vec3 q; void main() { vec4 v = modelViewMatrix * vec4(position, 1.); f = max(0., dot(normalize(normalMatrix * normal), normalize(-v.xyz))); q = position; gl_Position = projectionMatrix * v; }',
  fragmentShader: `uniform vec3 c; varying float f; varying vec3 q; void main() { float w = .5 + .5 * sin(q.x * 7. + sin(q.y * 6.) * 2. + q.z * 5.); gl_FragColor = vec4(mix(c, vec3(1.), smoothstep(.72, 1.1, f + .16 * w)), 1.);\n#include <colorspace_fragment>\nfloat a = smoothstep(.05, .85, f); gl_FragColor = vec4(gl_FragColor.rgb * a, a * ${op.toFixed(2)}); }` });
const ORB = orb(0x7c3cff, .7), FIRE = orb(0xff5a10, .8);
const ARROW = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: THREE.DoubleSide, emissive: 0x201810 }), ICE = new THREE.MeshStandardMaterial({ color: 0xa8e0ff, roughness: .12, flatShading: true, emissive: 0x2a6a98, transparent: true, opacity: .92 });
let aG: THREE.BufferGeometry | null = null, iG: THREE.BufferGeometry | null = null;
function parts(L: [THREE.BufferGeometry, number][]) { const P: number[] = [], N: number[] = [], K: number[] = [], c = new THREE.Color(); for (const [g0, h] of L) { const g = g0.index ? g0.toNonIndexed() : g0; c.setHex(h); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) K.push(c.r, c.g, c.b); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return o; }
export function arrowGeo() {   // 앞 = +z, 길이 0.78 m
  if (aG) return aG; const L: [THREE.BufferGeometry, number][] = [[new THREE.CylinderGeometry(.009, .009, .7, 7).rotateX(Math.PI / 2), 0x8a6238], [new THREE.ConeGeometry(.026, .1, 4).scale(1, 1, .45).rotateX(Math.PI / 2).translate(0, 0, .39), 0xb8bcc4], [new THREE.CylinderGeometry(.012, .012, .05, 7).rotateX(Math.PI / 2).translate(0, 0, .32), 0x5a4a38], [new THREE.CylinderGeometry(.013, .013, .03, 7).rotateX(Math.PI / 2).translate(0, 0, -.345), 0x3a2a20]];
  for (let i = 0; i < 3; i++) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, .008, -.17, 0, .05, -.24, 0, .055, -.34, 0, .008, -.17, 0, .055, -.34, 0, .008, -.31], 3)); g.computeVertexNormals(); L.push([g.rotateZ(i * 2.094), i ? 0xd8d0c0 : 0xa03a2a]); }
  return aG = parts(L);
}
export function iceGeo() { if (iG) return iG; const L: [THREE.BufferGeometry, number][] = [[new THREE.ConeGeometry(.06, .42, 6).rotateX(Math.PI / 2).translate(0, 0, .16), 0xffffff], [new THREE.ConeGeometry(.06, .2, 6).rotateX(-Math.PI / 2).translate(0, 0, -.15), 0xffffff]]; for (let i = 0; i < 3; i++) L.push([new THREE.ConeGeometry(.024, .2, 5).rotateX(Math.PI / 2).translate(0, .05, -.02).rotateZ(i * 2.1 + .4), 0xffffff]); return iG = parts(L); }

// 게임에 효과 종류가 늘면 여기서 형 검사가 깨져 3D 쪽도 같이 고치게 함
type Missing = Exclude<Fx['k'], typeof FX_KINDS[number]>;
const _allFx: [Missing] extends [never] ? true : never = true; void _allFx;
