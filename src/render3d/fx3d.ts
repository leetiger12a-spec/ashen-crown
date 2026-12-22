// 실시간 3D 효과(2단계): 불꽃 알갱이·고리·투사체. 2D Scene.handleFx 의 종류를 같은 느낌으로 옮김.
// 2D 수치(화면 픽셀)를 그대로 받아 PX(1/32 m)로 바꿔 씀 → 2D 와 효과 조정 값을 맞추기 쉬움.
import * as THREE from 'three';
import type { Fx, Proj } from '../game/state';

export const PX = 1 / 32;   // 2D 화면 1픽셀 ≈ 3D 1/32 m(2D 기사 키 약 60px ≈ 1.86m)
const N = 2400;   // 알갱이 최대 개수(돌려 씀)
const RINGS = 24;

export interface Emit { n?: number; c: number; spd?: number; up?: number; life?: number; g?: number; size?: number; grow?: number; spark?: boolean; spread?: number }
const hex = (s: string) => new THREE.Color(s).getHex();

/** 2D handleFx 와 같은 종류 목록(시험에서 빠짐없이 다루는지 확인) */
export const FX_KINDS = ['num', 'flash', 'hit', 'boom', 'die', 'lvl', 'enchant', 'slash', 'spin', 'heal', 'quest', 'zap', 'area', 'warn', 'warp'] as const;

const VS = `
attribute float sz; attribute float al; attribute float sp; varying vec3 vC; varying float vA; varying float vS; uniform float scale;
void main() { vC = color; vA = al; vS = sp; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = sz * scale / -mv.z; gl_Position = projectionMatrix * mv; }`;
const FS = `
varying vec3 vC; varying float vA; varying float vS;
void main() { float d = length(gl_PointCoord - .5) * 2.0; if (d > 1.0) discard; float a = vS > .5 ? pow(1.0 - d, 2.5) * 1.6 : (1.0 - d * d); gl_FragColor = vec4(vC * (1.0 + vS * .6), a * vA); }`;

export const MUZZLE_T = .18;   // 투사체 그림이 무기 끝에서 게임 위치로 옮겨 가는 시간(초)
export class Fx3D {
  shake = 0;
  private pos = new Float32Array(N * 3); private col = new Float32Array(N * 3); private sz = new Float32Array(N); private al = new Float32Array(N); private sp = new Float32Array(N);
  private vel = new Float32Array(N * 3); private life = new Float32Array(N); private max = new Float32Array(N); private g = new Float32Array(N); private grow = new Float32Array(N); private s0 = new Float32Array(N);
  private next = 0; private geo = new THREE.BufferGeometry(); private mat: THREE.ShaderMaterial; private pts: THREE.Points;
  private rings: { m: THREE.Mesh; t: number; max: number; s0: number; s1: number; a: number }[] = [];
  private later: { t: number; f: () => void }[] = [];
  private pm: THREE.Mesh[] = []; private c = new THREE.Color(); private seenP = new WeakSet<Proj>();   // 67 처음 본 투사체: 손끝 섬광
  private ball = new THREE.SphereGeometry(1, 10, 8); private stick = new THREE.BoxGeometry(.035, .035, .6);

  private sc: THREE.Scene;
  constructor(sc: THREE.Scene) {
    this.sc = sc;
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
  private after(sec: number, f: () => void) { this.later.push({ t: sec, f }); }
  /** 부활 빛기둥: 금빛 고리 + 위로 오르는 빛 알갱이 */
  rise(x: number, y: number) {
    this.ring(x, y, 0xffe08a, .2, 1.6, .8, .9);
    for (let i = 0; i < 6; i++) this.after(i * .12, () => this.emit(x, y, .1, { n: 16, c: i % 2 ? 0xfff2c4 : 0xffd060, spd: 20, up: 200, life: 1.1, size: .28, spread: 18, g: -30 }));
  }

  handle(f: Fx) {
    if (f.k === 'num' || f.k === 'flash') return;
    const { x, y } = f;
    switch (f.k) {
      case 'hit': if (f.big) this.shake = Math.max(this.shake, f.c === '#ffd24a' ? 6 : 3); this.emit(x, y, 1.0, { n: f.big ? 14 : 8, c: hex(f.c), spd: 120, up: 60, life: .35, g: 200, size: .18, spark: true }); break;
      case 'boom': this.emit(x, y, .8, { n: 30, c: 0xff7a2a, spd: 150, up: 80, life: .6, g: 60, size: .5, grow: 1.2 }); this.emit(x, y, .8, { n: 14, c: 0xffe08a, spd: 220, up: 120, life: .45, g: 300, size: .16, spark: true }); this.ring(x, y, 0xff9a50, .2, 1.6, .4, .8); this.shake = Math.max(this.shake, 4); break;
      case 'die': this.emit(x, y, .5, { n: 26, c: hex(f.c), spd: 90, up: 50, life: .8, g: 120, size: .3 }); this.emit(x, y, .7, { n: 10, c: 0xdfefff, spd: 10, up: 70, life: 1.4, size: .22, spread: 20 }); break;
      case 'lvl': if (f.c) {   // 75 강화 스킬(방패 막기·함성·수호): 스킬 빛깔 기둥 + 발밑 고리 두 겹
          const c = hex(f.c); this.ring(x, y, c, .3, 1.8, .7, 1); this.after(.15, () => this.ring(x, y, 0xffffff, .2, 1.3, .45, .7));
          for (let i = 0; i < 3; i++) this.after(i * .1, () => this.emit(x, y, .1, { n: 16, c: i % 2 ? 0xffffff : c, spd: 18, up: 150, life: .9, size: .24, spread: 14, g: -20, spark: true }));
          break;
        } for (let i = 0; i < 4; i++) this.after(i * .12, () => this.emit(x, y, .1, { n: 26, c: 0x5fffc8, spd: 70, up: 160, life: 1.1, size: .3, spread: 30 })); this.emit(x, y, .1, { n: 40, c: 0xffffff, spd: 200, up: 10, life: .6, size: .2, spark: true }); this.ring(x, y, 0x5fffc8, .3, 2.4, .8, 1); break;
      case 'enchant': this.emit(x, y, 1.0, { n: 50, c: f.ok ? 0x7fd0ff : 0xff5a4a, spd: f.ok ? 60 : 200, up: f.ok ? 100 : 40, life: 1, g: f.ok ? -20 : 100, size: .26, spark: true, spread: 20 }); break;
      case 'slash': {   // 몸 앞 대각선 칼날 궤적 + 섬광
        const c = f.c ? hex(f.c) : 0xffe6a0, k = f.c ? 1.5 : 1;   // 75 스킬 일격: 스킬 빛깔, 궤적 1.5배 + 두 번째 고리
        for (let i = 0; i < 18 * k; i++) { const t = i / (18 * k - 1) - .5; this.emit(x + t * 1.2 * k, y - t * 1.2 * k * (f.dir % 2 ? -1 : 1), .9 + t * .8 * k, { c: i % 3 ? c : 0xffffff, spd: 20, up: 6, life: .3, size: .22 * k, spark: true }); }
        this.ring(x, y, f.c ? c : 0xffd27a, .2, 1.1 * k, .35, .9); if (f.c) this.after(.08, () => this.ring(x, y, 0xffffff, .1, .8, .25, .7));
        this.shake = Math.max(this.shake, f.c ? 7 : 5); break;
      }
      case 'spin':
      { const c = f.c ? hex(f.c) : 0x9fe8ff, r = f.r || 2.2;   // 75 범위 스킬: 스킬 빛깔, 고리 크기 = 실제 범위
        this.ring(x, y, c, .3, r * 1.18, .45, 1); this.ring(x, y, 0xffffff, .2, r * .9, .3, .6);
        for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; this.emit(x + Math.cos(a) * r * .82, y + Math.sin(a) * r * .82, .6, { c: i % 2 ? c : 0xffffff, spd: 40, up: 30, life: .45, size: .2, spark: true }); }
        if (r >= 2.8) this.after(.12, () => { this.ring(x, y, c, r * .5, r * 1.3, .5, .8); this.emit(x, y, .2, { n: 24, c, spd: 160, up: 60, life: .5, g: 160, size: .26, spark: true }); }); }
        this.shake = Math.max(this.shake, 6); break;
      case 'heal':
        this.ring(x, y, f.c ? hex(f.c) : 0x7fffb0, .2, 1.4, .6, .9);
        for (let i = 0; i < 4; i++) this.after(i * .1, () => this.emit(x, y, .1, { n: 14, c: f.c ? hex(f.c) : 0x7fffb0, spd: 30, up: 120, life: 1, size: .26, spread: 34, g: -20 })); break;
      case 'quest':
        this.ring(x, y, 0xffd27a, .3, 3, .9, 1);
        for (let i = 0; i < 6; i++) this.after(i * .09, () => this.emit(x, y, .1, { n: 20, c: i % 2 ? 0xffd27a : 0xffffff, spd: 24, up: 220, life: 1.2, size: .24, spread: 20, spark: true })); break;
      case 'zap': {   // 67 마법 맞음: 얼음은 조각이 흩어져 떨어지고, 마력 탄은 빛가루가 솟음 + 고리 두 겹
        const c = hex(f.c), ice = f.c === '#9fe8ff';
        this.emit(x, y, .9, { n: 18, c, spd: 120, up: ice ? 30 : 60, life: .5, g: ice ? 260 : 60, size: .22, spark: true });
        this.emit(x, y, .9, { n: 8, c: 0xffffff, spd: 40, up: ice ? 10 : 90, life: .4, size: .3, grow: -.6 });
        this.ring(x, y, c, .15, .9, .35, .9); this.ring(x, y, 0xffffff, .1, .5, .22, .7); break;
      }
      case 'area':
        if (f.st === 'meteor') {   // 하늘에서 떨어지는 불덩이 → 0.55초 뒤 폭발
          this.ring(x, y, 0xff6a2a, f.r * .9, f.r * .9, .55, .9);
          for (let i = 0; i < 10; i++) this.after(i * .05, () => this.emit(x - 1.5 + i * .15, y - 1.5 + i * .15, 7 - i * .7, { n: 6, c: i % 2 ? 0xffd27a : 0xff6a2a, spd: 20, up: 0, life: .35, size: .6 - i * .03 }));
          this.after(.55, () => { this.emit(x, y, .2, { n: 50, c: 0xff7a2a, spd: 260, up: 120, life: .7, g: 200, size: .4, spark: true }); this.ring(x, y, 0xffb070, .3, f.r * 1.3, .5, 1); this.shake = Math.max(this.shake, 10); });
        } else {   // 화살비: 위에서 떨어지는 빛줄기
          this.ring(x, y, 0xd8ffb0, f.r * .9, f.r * .9, .45, .7);
          for (let i = 0; i < 26; i++) this.after(i * .014, () => { const a = Math.random() * Math.PI * 2, rr = Math.random() * f.r; this.emit(x + Math.cos(a) * rr, y + Math.sin(a) * rr, 4, { c: 0xf0ffd0, spd: 4, up: -360, life: .32, size: .18, spark: true }); });
          this.after(.35, () => this.emit(x, y, .1, { n: 24, c: 0xd8ffb0, spd: 120, up: 30, life: .4, g: 120, size: .16, spark: true }));
        }
        break;
      case 'warn': { const c = hex(f.c); this.ring(x, y, c, f.r * .9, f.r * .9, f.t, .55); this.ring(x, y, c, .05, f.r * .9, f.t, .8); break; }
      case 'warp': this.emit(x, y, .1, { n: 40, c: 0xbfe4ff, spd: 30, up: 180, life: .9, size: .28, spread: 26 }); this.ring(x, y, 0xbfe4ff, .3, 1.4, .6, .9); break;
    }
  }

  /** 살아 있는 알갱이·고리·남은 예약 수(시험용) */
  active() { let n = 0; for (let i = 0; i < N; i++) if (this.al[i] > 0) n++; return { parts: n, rings: this.rings.filter(r => r.m.visible).length, later: this.later.length, proj: this.pm.filter(m => m.visible).length }; }

  update(dt: number, proj: readonly Proj[]) {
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
    while (this.pm.length < proj.length) {
      const m = new THREE.Mesh(this.ball, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      m.renderOrder = 11; this.sc.add(m); this.pm.push(m);
    }
    this.pm.forEach((m, i) => {
      const p = proj[i]; m.visible = !!p; if (!p) return;
      const pk = p.enemy ? (p.pk === 'bolt' || p.pk === 'frost' ? p.pk : 'enemy') : p.pk || 'fire';
      const C = { enemy: 0xff5a2a, fire: 0xffa040, arrow: 0xfff6d0, bolt: 0xc8a0ff, frost: 0x9fe8ff }[pk];
      if (!p.enemy && !this.mz.has(p) && p.t < .1) { const z = this.muzzle(); if (z) this.mz.set(p, z.clone()); }
      m.position.set(p.x, p.z * PX, p.y); { const z = this.mz.get(p); if (z && p.t < MUZZLE_T) m.position.lerpVectors(z, m.position, p.t / MUZZLE_T); }   // 수정·활에서 나와 잠깐 사이에 게임 위치로(판정은 그대로)
      const X = m.position.x, h = m.position.y, Y = m.position.z; (m.material as THREE.MeshBasicMaterial).color.setHex(C);
      if (!p.enemy && pk !== 'arrow' && !this.seenP.has(p)) { this.seenP.add(p); this.emit(X, Y, h, { n: 10, c: C, spd: 70, up: 30, life: .3, size: .24, spark: true }); this.ring(X, Y, C, .1, .5, .25, .7, h); }   // 67 시전 섬광
      if (pk === 'arrow' || pk === 'frost') {
        m.geometry = this.stick; m.scale.setScalar(pk === 'arrow' ? 1 : 1.4);
        const tx = p.m ? p.m.x : p.x + (p.vx || 0), ty = p.m ? p.m.y : p.y + (p.vy || 0); m.lookAt(tx, h, ty);
        if (pk === 'arrow' && p.c) { const c = hex(p.c); (m.material as THREE.MeshBasicMaterial).color.setHex(c); m.scale.setScalar(1.3); this.emit(X, Y, h, { n: 2, c, spd: 10, up: 4, life: .35, size: .2, grow: -.5, spark: true }); }   // 75 스킬 화살: 빛깔 꼬리
        if (pk === 'frost') this.emit(X, Y, h, { n: 2, c: 0xbff4ff, spd: 14, up: 4, life: .4, g: 40, size: .16, spark: true });   // 67 얼음 조각 꼬리
      } else {
        m.geometry = this.ball; m.scale.setScalar((pk === 'enemy' ? .2 : pk === 'bolt' ? .15 : .16) * (1 + Math.sin(performance.now() / 40 + i) * .15));   // 67 마력 탄 크게 + 맥박
        this.emit(X, Y, h, { n: 2, c: pk === 'enemy' ? 0xff4a1a : pk === 'bolt' ? 0xa070ff : 0xff8a2a, spd: 20, up: 10, life: .35, size: pk === 'enemy' ? .4 : .26, grow: -.5 });
        if (pk === 'bolt') this.emit(X, Y, h, { c: 0xf0e0ff, spd: 30, up: 20, life: .25, size: .12, spark: true });   // 67 반짝이 꼬리
      }
    });
  }
}
// 게임에 효과 종류가 늘면 여기서 형 검사가 깨져 3D 쪽도 같이 고치게 함
type Missing = Exclude<Fx['k'], typeof FX_KINDS[number]>;
const _allFx: [Missing] extends [never] ? true : never = true; void _allFx;
