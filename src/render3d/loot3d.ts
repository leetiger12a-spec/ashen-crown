// 바닥 전리품(195): 떨어지는 움직임, 놓이는 자세, 등급 바닥 빛과 빛기둥. 모양은 lootgeo3d.
// 같은 모양끼리 한 번에 그림(InstancedMesh) → 많이 떨어져도 그리는 횟수는 개수가 아니라 종류 수만큼. 바닥 빛과 빛기둥도 각각 한 번.
import * as THREE from 'three';
import { GRADE } from '../data/content.ts';
import { IT } from '../data/defs.ts';
import { lootGeo, lootKey, poseOf, skinOf, tintOf, type Pose } from './lootgeo3d.ts';
import { ask, canWork, fill } from './geowork.ts';
import { hallSkin } from './hall3d.ts';
import { knightSkin } from './knight3d.ts';
import { chain } from './see3d.ts';
import type { Fx3D } from './fx3d.ts';

export interface Drop { x: number; y: number; id?: string; g?: number; gold?: number; t: number; uid: number }
/** 빛기둥이 서는 가장 낮은 등급(3 영웅). 사냥터 몬스터는 장비를 처치마다 1% 안팎으로만 떨구므로 한 화면에 여러 개가 서는 것은 보스를 잡았을 때뿐(195 설계서 표) */
export const PILLAR_G = 3;
/** 등급마다: 바닥 빛 세기, 빛기둥 높이·너비(m)·세기 */
export const SHINE: { glow: number; h: number; w: number; a: number }[] = [{ glow: 0, h: 0, w: 0, a: 0 }, { glow: .42, h: 0, w: 0, a: 0 }, { glow: .7, h: 0, w: 0, a: 0 }, { glow: .8, h: 2.7, w: .56, a: 1.75 }, { glow: 1, h: 3.8, w: .8, a: 2.2 }];
/** 빛의 색: 글자용 등급 색(GRADE.c)은 옅어서 낮 풀밭에서 희게 보임 → 영웅·전설은 진하게 */
const GLOWC: (string | undefined)[] = [undefined, undefined, '#3c94ff', '#a03cff', '#ff8418'];
/** 떨어지는 시간(초), 튀는 시간, 떠오르는 시간 */
export const FALL = { t: .42, hop: .18, rise: .55 };
const sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); }, PI = Math.PI;
/** 떨어진 지 age 초일 때 바닥에서 뜬 높이(m)와 남은 회전(0~1) */
export function fallAt(age: number): { h: number; spin: number } {
  if (age >= FALL.t + FALL.hop) return { h: 0, spin: 0 }; const u = Math.max(0, age) / FALL.t;
  if (u < 1) return { h: .7 * (1 - u) + 1.9 * u * (1 - u), spin: (1 - u) ** 1.4 }; const v = (age - FALL.t) / FALL.hop; return { h: .34 * v * (1 - v), spin: 0 };
}
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const TURN = new THREE.Quaternion().setFromAxisAngle(Z, PI), LEAN = new THREE.Quaternion().setFromAxisAngle(X, -.3);
const h01 = (n: number, k: number) => { const s = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };

const NZ = `float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }`;
const glowMat = (vs: string, fs: string, u: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'attribute vec3 aT; attribute vec4 aI; varying vec3 vT; varying vec4 vI; varying vec2 vU;\n' + vs, fragmentShader: 'uniform float uT; uniform float uO; varying vec3 vT; varying vec4 vI; varying vec2 vU;\n' + NZ + fs, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
/** 바닥: 물건 밑의 그늘 + 등급 빛 고리. aI = 빛 세기, 그늘, 씨앗, 등급 */
const DISC_V = 'void main() { vT = aT; vI = aI; vU = position.xz; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }';
const DISC_F = `
void main() { float r = length(vU); if (r >= 1.) discard; if (vI.x <= 0.) { gl_FragColor = vec4(0., 0., 0., vI.y * (1. - smoothstep(.1, 1., r)) * .6); return; }   // 일반 등급·소모품은 그늘만
  float an = atan(vU.y, vU.x), g = vI.w, soft = pow(1. - r, 1.7), rg = smoothstep(.1, .0, abs(r - .78)) * smoothstep(1.5, 2., g);
  float ray = pow(.5 + .5 * cos(an * 7. + uT * .7 + vI.z), 5.) * smoothstep(1., .35, r) * smoothstep(3.5, 4., g), a = vI.x * (soft * 1.05 + rg * .2 + ray * .14) * (.88 + .12 * sin(uT * 2.2 + vI.z));
  float sh = vI.y * (1. - smoothstep(.0, .5, r)) * .6; gl_FragColor = vec4(mix(vT, vec3(1.), soft * soft * .25), 1.);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, min(1., sh * (1. - min(1., a)) + a * uO)); }`;
/** 빛기둥: 늘 카메라를 보는 세로 판(물건 바로 뒤에 서서 물건을 가리지 않음). aI = 너비, 높이, 자란 정도, 씨앗. aT.a 없음 → 세기는 색에 곱함 */
const PIL_V = 'uniform float uN; void main() { vT = aT; vI = aI; vU = vec2(position.x * 2., position.y); vec3 b = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz, d = cameraPosition - b, R = normalize(vec3(d.z, 0., -d.x)); b.xz -= normalize(d.xz) * .28; gl_Position = projectionMatrix * viewMatrix * vec4(b + R * position.x * aI.x + vec3(0., position.y * aI.y, 0.), 1.); }';
const PIL_F = `
void main() { float y = vU.y, x = vU.x / mix(1., .62, y), s = vI.w, ed = 1. - smoothstep(.72, 1., abs(x)); if (ed <= 0.) discard; float st = n2(vec2(x * 4.5 + s, y * vI.y * 1.1 - uT * 1.25)) * .6 + n2(vec2(x * 11. + s * 3., y * vI.y * 2.6 - uT * 2.3)) * .4;
  float core = exp(-x * x * 26.), body = exp(-x * x * 4.2) * ed, fall = pow(1. - y, 1.35) * smoothstep(0., .02, y), up = smoothstep(y - .06, y + .1, vI.z * 1.1), a = (body * (.26 + .6 * st * st) + core * .5) * fall * up;
  a += smoothstep(.10, .0, abs(vI.z - y)) * body * (1. - vI.z) * 1.2; float br = max(vT.r, max(vT.g, vT.b)); a *= br; gl_FragColor = vec4(mix(vT / br, vec3(1.), core * fall * .45), 1.);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, min(1., a) * uO); }`;

/** 절약·가볍게 화질의 재질: 무늬 계산 없이 색과 빛만. hall 은 세간(색 color·종류 aK), 아니면 장비(색 aC·종류 aM) */
function plain(hall: boolean): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ vertexColors: hall, side: hall ? THREE.FrontSide : THREE.DoubleSide });
  chain(m, 'loot' + hall, s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLc; varying vec3 vLe;' + (hall ? 'attribute vec2 aK;' : 'attribute vec3 aC; attribute vec4 aM;')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (hall ? `  { vec3 th = vec3(1.);
  #ifdef USE_INSTANCING_COLOR
  th = instanceColor.rgb;
  #endif
  bool gl = aK.y > 2.5 && aK.y < 3.5; vLc = gl ? th * .35 : color.rgb * (aK.y > 6.5 && aK.y < 7.5 ? .7 : .85); vLe = gl ? th * color.rgb * 1.1 : vec3(0.); }` : '  vLc = aC * (aM.x > .3 ? 1.15 : .9); vLe = aM.z > 7.5 ? aC * .5 : aM.z > 6.5 ? vec3(1., .3, .05) * .8 : vec3(0.);'));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLc; varying vec3 vLe;').replace('#include <color_fragment>', 'diffuseColor.rgb = vLc;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vLe;');
  }); return m;
}
/** 빛 판 묶음(자리마다 색 aT 와 값 aI) */
class Sheets {
  im: THREE.InstancedMesh; private t: THREE.InstancedBufferAttribute; private i: THREE.InstancedBufferAttribute; n = 0; private cap: number;
  constructor(sc: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, cap: number, order: number) {
    this.cap = cap; this.t = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3).setUsage(THREE.DynamicDrawUsage); this.i = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aT', this.t); g.setAttribute('aI', this.i);
    this.im = new THREE.InstancedMesh(g, m, cap); this.im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.im.frustumCulled = false; this.im.renderOrder = order; this.im.count = 0; this.im.visible = false; sc.add(this.im);
  }
  put(m: THREE.Matrix4, c: THREE.Color, k: number, a: number, b: number, d: number, e: number) { if (this.n >= this.cap) return; this.im.setMatrixAt(this.n, m); this.t.setXYZ(this.n, c.r * k, c.g * k, c.b * k); this.i.setXYZW(this.n, a, b, d, e); this.n++; }
  end() { this.im.count = this.n; this.im.visible = this.n > 0; if (this.n) { this.im.instanceMatrix.needsUpdate = this.t.needsUpdate = this.i.needsUpdate = true; } this.n = 0; }
}
interface Batch { g: THREE.BufferGeometry; im: THREE.InstancedMesh | null; ok: boolean; n: number; idle: number; pose: Pose; /** 기대는 각 */ lean: number; size: THREE.Vector3 }
interface Rec { b: Batch; key: string; /** 떨어지기 시작한 때(모양이 다 지어질 때까지 null) */ at: number | null; q: THREE.Quaternion; ax: THREE.Vector3; y0: number; hit: boolean; c: number; tint: THREE.Color; glow: THREE.Color }
const HOLD = 60;   // 안 쓰는 모양을 버리기까지(초)
const BASE = ['gold:0', 'swd:sword'];   // 늘 쥐고 있는 둘(재질 미리 준비, warm3d 가 봄)

export class Loot3D {
  /** 보이는 전리품(uid) */ at = new Map<number, Rec>();
  /** 짓는 중인 모양 수 · 모양마다 짓는 데 걸린 시간(ms, 촬영 도구가 봄) */ busy = 0; took: Record<string, number> = {};
  private B = new Map<string, Batch>(); private hall = hallSkin(); private steel: THREE.MeshStandardMaterial; private lowMat: [THREE.Material, THREE.Material] | null = null; private disc: Sheets; private pil: Sheets; private uO = { value: .6 };
  private m = new THREE.Matrix4(); private p = new THREE.Vector3(); private s = new THREE.Vector3(); private q = new THREE.Quaternion(); private q2 = new THREE.Quaternion(); private sc: THREE.Object3D;
  constructor(sc: THREE.Object3D, uT: { value: number }) {
    this.sc = sc; this.steel = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }); knightSkin(this.steel, uT, true); const u = { uT, uO: this.uO };
    this.disc = new Sheets(sc, new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), glowMat(DISC_V, DISC_F, u), 96, 1); this.disc.im.name = 'lootglow';
    this.pil = new Sheets(sc, new THREE.PlaneGeometry(1, 1, 1, 1).translate(0, .5, 0), glowMat(PIL_V, PIL_F, u), 32, 8); this.pil.im.name = 'lootpillar'; for (const k of BASE) this.batch(k);
  }
  private batch(key: string): Batch {
    let b = this.B.get(key); if (b) return b; b = { g: new THREE.BufferGeometry(), im: null, ok: false, n: 0, idle: 0, pose: poseOf(key), lean: /^(plt|lite)/.test(key) ? .42 : /^(pot|robe)/.test(key) ? .1 : key.startsWith('ring') ? .35 : .9, size: new THREE.Vector3() }; this.B.set(key, b); const o = b, t0 = performance.now();
    const done = () => { if (this.B.get(key) !== o) { o.g.dispose(); return; } o.g.computeBoundingBox(); o.g.boundingBox!.getSize(o.size); o.ok = true; this.took[key] = +(performance.now() - t0).toFixed(1); this.grow(o, key, 4); };
    const now = () => { o.g.dispose(); o.g = lootGeo(key, this.low); done(); };
    if (canWork()) { this.busy++; ask({ k: 'loot', key, low: this.low }).then(p => { fill(o.g, p); done(); }).catch(e => { console.warn('전리품 모양을 바로 지음', key, e); now(); }).finally(() => { this.busy--; }); } else now(); return b;
  }
  private grow(b: Batch, key: string, cap: number) {
    const old = b.im, hall = skinOf(key) === 'hall', im = b.im = new THREE.InstancedMesh(b.g, this.low ? (this.lowMat ??= [plain(true), plain(false)])[hall ? 0 : 1] : hall ? this.hall : this.steel, cap); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.name = 'loot'; im.count = 0; im.visible = false; im.boundingSphere = new THREE.Sphere();
    if (hall) { const c = new THREE.Color(1, 1, 1); for (let i = 0; i < cap; i++) im.setColorAt(i, c); }
    if (old) { im.instanceMatrix.array.set(old.instanceMatrix.array); if (old.instanceColor) im.instanceColor!.array.set(old.instanceColor.array); im.boundingSphere.copy(old.boundingSphere!); old.removeFromParent(); old.dispose(); } this.sc.add(im);
  }
  /** 놓인 자세: 화면(카메라는 +x+z 쪽)에서 넓은 면이 보이게, 조금씩 다르게 */
  private rest(b: Batch, uid: number, q: THREE.Quaternion): number {
    const r = h01(uid, 1) - .5, s = b.size; switch (b.pose) {
      case 'lie': q.setFromAxisAngle(Y, -PI / 4 + r * 1.2).multiply(this.q2.setFromAxisAngle(X, -PI / 2 + .13)); return s.z * .5 + s.y * .055;
      case 'stand': q.setFromAxisAngle(Y, PI / 4 + r * .9).multiply(this.q2.setFromAxisAngle(X, -b.lean)); return .01 + s.z * .5 * Math.sin(b.lean);
      case 'lean': { const a = b.lean; q.setFromAxisAngle(Y, PI / 4 + r * .8).multiply(this.q2.setFromAxisAngle(X, -a)); return s.y * .5 * Math.cos(a) + s.z * .5 * Math.sin(a) + .005; }
      default: q.setFromAxisAngle(Y, r * 6); return 0;
    }
  }
  /** 화질이 절약 아래로 바뀌거나 돌아오면 모양을 다시 지음 */
  private low = false;
  setLow(low: boolean) { if (low === this.low) return; this.low = low; for (const b of this.B.values()) { b.im?.removeFromParent(); b.im?.dispose(); b.g.dispose(); } this.B.clear(); this.at.clear(); for (const k of BASE) this.batch(k); }
  /** list 게임의 바닥 전리품, near 이 거리(칸) 안만. night 0 낮 ~ 1 밤 */
  update(dt: number, time: number, list: readonly Drop[], px: number, py: number, near: number, cls: string, night: number, fx: Pick<Fx3D, 'emit' | 'ring'>) {
    this.uO.value = .62 - .45 * night; const seen = new Set<number>(); let pillars = 0; for (const l of list) if (l.id && (l.g ?? 0) >= PILLAR_G) pillars++; const dim = pillars > 4 ? Math.max(.55, 4 / pillars) : 1;   // 보스가 여럿 떨구면 조금씩 옅게
    for (const b of this.B.values()) b.n = 0;
    for (const l of list) {
      if (Math.abs(l.x - px) > near || Math.abs(l.y - py) > near) continue; seen.add(l.uid); let r = this.at.get(l.uid); const it = l.id ? IT[l.id] : null, gear = !!it && it.k !== 'use', g = gear ? Math.min(SHINE.length - 1, l.g ?? 0) : 0;
      if (!r) {
        const key = lootKey(l, cls), b = this.batch(key), a = h01(l.uid, 2) * PI * 2, tc = tintOf(l, key); r = { b, key, at: l.t > 1.2 ? -1e3 : null, q: new THREE.Quaternion(), ax: new THREE.Vector3(Math.cos(a), .25, Math.sin(a)).normalize(), y0: -1, hit: l.t > 1.2, c: new THREE.Color(gear ? GLOWC[g] ?? GRADE[g].c : it?.col ?? '#ffffff').getHex(), tint: new THREE.Color(tc), glow: new THREE.Color(gear ? GLOWC[g] ?? GRADE[g].c : '#ffffff') };
        this.at.set(l.uid, r); if (!r.hit) fx.emit(l.x, l.y, .3, { n: 6, c: 0xfff0b0, spd: 30, up: 40, life: .5, size: .15, spark: true });
      }
      const b = r.b; b.idle = 0; if (!b.ok) continue; if (r.y0 < 0) r.y0 = this.rest(b, l.uid, r.q); r.at ??= time;
      const age = time - r.at, f = fallAt(age), spin = b.pose === 'spin', S = SHINE[g], fl = g >= PILLAR_G ? sm((age - FALL.t - FALL.hop) / FALL.rise) : 0, bob = Math.sin(time * 2.2 + l.uid) * .035; let y: number, k = 1;
      if (spin) { this.q.setFromAxisAngle(Y, time * 2 + l.uid); y = .25 + f.h + Math.sin(time * 4 + l.uid) * .03; k = 1.7; }   // 유물·영혼석: 예전처럼 떠서 돎
      else {
        this.q.copy(r.q); y = r.y0; if (fl) {   // 영웅·전설: 빛기둥 안에 떠서 좌우로 천천히 돎. 칼은 끝이 아래
          const w = PI / 4 + Math.sin(time * .95 + l.uid) * .8, up = r.key.startsWith('swd'); this.q2.setFromAxisAngle(Y, w); if (up) this.q2.multiply(TURN); else if (b.pose === 'stand') this.q2.multiply(LEAN); this.q.slerp(this.q2, fl); y += ((b.pose === 'stand' ? .3 : b.size.y * .5 + .3) + bob - r.y0) * fl; k = 1 + .14 * fl; }
        if (f.spin) { this.q2.setFromAxisAngle(r.ax, f.spin * PI * 2 * (b.pose === 'lie' ? 1.5 : 1)); this.q.premultiply(this.q2); } y += f.h;
      }
      if (b.im && b.n >= b.im.instanceMatrix.count) this.grow(b, r.key, b.im.instanceMatrix.count * 2); const im = b.im!; this.p.set(l.x, y, l.y);
      if (b.n) { const s = im.boundingSphere!, d = s.center.distanceTo(this.p); s.radius = Math.max(s.radius, d + 1.2); } else { im.boundingSphere!.center.copy(this.p); im.boundingSphere!.radius = 1.2; }
      im.setMatrixAt(b.n, this.m.compose(this.p, this.q, this.s.setScalar(k))); if (im.instanceColor) im.setColorAt(b.n, r.tint); b.n++;
      if (!r.hit && age >= FALL.t) { r.hit = true; if (g >= PILLAR_G) { fx.ring(l.x, l.y, r.c, .15, g > 3 ? 1.3 : .95, .5, .7); fx.emit(l.x, l.y, .15, { n: g > 3 ? 22 : 14, c: r.c, spd: 34, up: 60, life: .8, size: .14, spark: true }); } else fx.emit(l.x, l.y, .05, { n: 4, c: 0xb8a888, spd: 16, up: 10, life: .35, size: .14 }); }
      // 바닥 그늘과 등급 빛
      const land = Math.min(1, Math.max(0, age / FALL.t)), wide = spin ? .3 : Math.max(.24, b.pose === 'lie' ? .5 : Math.max(b.size.x, b.size.z) * .95), R = S.glow ? Math.max(wide * 1.3, .44 + .05 * g) : wide * .8;
      this.disc.put(this.m.compose(this.p.set(l.x, .035, l.y), this.q.identity(), this.s.set(R, 1, R)), r.glow, 1, S.glow * land, (.35 + .65 * land) * (b.pose === 'lie' && !fl ? .7 : 1) * (1 - .35 * fl), l.uid % 7, g);
      if (g >= PILLAR_G && age > FALL.t) this.pil.put(this.m, r.glow, S.a * dim, S.w, S.h, Math.min(1, (age - FALL.t) / .5), l.uid % 13);
      // 알갱이(예전과 같은 빛깔·빈도)
      if (spin && Math.random() < dt * 5) fx.emit(l.x + (Math.random() - .5) * .4, l.y + (Math.random() - .5) * .4, .25, { c: r.c, spd: 5, up: 26, life: .9, size: .07, spark: true });
      if (gear && Math.random() < dt * (1 + g * 3)) fx.emit(l.x + (Math.random() - .5) * .35, l.y + (Math.random() - .5) * .35, .2, { c: r.c, spd: 6, up: 20 + g * 12, life: .8, size: g ? .09 + g * .02 : .05, spark: true });
    }
    for (const id of this.at.keys()) if (!seen.has(id)) this.at.delete(id);
    for (const [key, b] of this.B) { const im = b.im; if (im) { im.count = b.n; im.visible = b.n > 0; if (b.n) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; } } if (!b.n && b.ok && !BASE.includes(key) && (b.idle += dt) > HOLD) { im?.removeFromParent(); im?.dispose(); b.g.dispose(); this.B.delete(key); } }
    this.disc.end(); this.pil.end();
  }
}
