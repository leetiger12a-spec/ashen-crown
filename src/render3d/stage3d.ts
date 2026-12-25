// 첫 화면 무대(205, 사용자 12-25 "초기화면들 좀 멋있게"): 캐릭터 선택·직업 선택에서 게임 속 3D 캐릭터가 서는 둥근 돌무대.
// 뒤는 불러오기 화면과 같은 그림 켜(하늘·왕관 일식·성, title_layers.py)를 깊이 다르게 세워 카메라가 움직이면 어긋나 보임. 직업마다 빛깔·바닥 문양·소품·알갱이가 다름.
// 캐릭터는 scene3d 가 입히고 움직임(showStage). 여기는 무대만. 게임 세상과 다른 장면이라 여는 동안 들판은 그리지 않음
import * as THREE from 'three';
import { ashlar, pillarGeo } from './wall3d.ts';
import { oakGeo, pineGeo } from './treegeo3d.ts';
import { decoSkin } from './deco3d.ts';
import { leafSkin } from './tree3d.ts';

export type StageCls = 'knight' | 'archer' | 'mage' | 'lord';
export interface Theme { /** 배경을 물들일 빛깔과 정도 */ tint: number; mix: number; /** 뒤에서 비추는 빛 */ rim: number; /** 바닥 문양·빛 */ glow: number; /** 알갱이: 0 잉걸·불티 위로, 1 잎·반딧불, 2 얼음 가루, 3 금가루 */ mote: 0 | 1 | 2 | 3; mc: [number, number]; /** 문양: [겹별 꼭짓점 수, 건너뛰는 수] */ star: [number, number]; /** 몸을 튼 정도 */ yaw: number; /** 카메라 높이·거리 배율 */ cam: [number, number] }
export const THEME: Record<StageCls, Theme> = {
  knight: { tint: 0x6f9cff, mix: .78, rim: 0x86b4ff, glow: 0x7fb2ff, mote: 3, mc: [0xbcd6ff, 0xffffff], star: [4, 1], yaw: -.42, cam: [.8, 1.02] },
  archer: { tint: 0x6fd08a, mix: .8, rim: 0xb6ffb0, glow: 0x8cf0a0, mote: 1, mc: [0xa8e070, 0xf2ffb0], star: [6, 1], yaw: -1, cam: [1.05, 1] },
  mage: { tint: 0xa07cff, mix: .8, rim: 0x90dcff, glow: 0x9fd8ff, mote: 2, mc: [0xbfe8ff, 0xd8c0ff], star: [7, 3], yaw: -.22, cam: [.95, 1.06] },
  lord: { tint: 0xff7038, mix: .3, rim: 0xffa860, glow: 0xffb45a, mote: 0, mc: [0xff8a3a, 0xffd890], star: [5, 2], yaw: .34, cam: [.7, 1.04] },
};
const art = (n: 'sky' | 'sun' | 'castle' | 'fog') => ({ sky: new URL('../assets/title/sky.webp', import.meta.url), sun: new URL('../assets/title/sun.webp', import.meta.url), castle: new URL('../assets/title/castle.webp', import.meta.url), fog: new URL('../assets/title/fog.webp', import.meta.url) })[n].href;

/** 둥글게 놓인 돌판 한 바퀴: 판마다 조금씩 다른 높이·밝기, 모서리를 깎음. r0 0 이면 가운데 둥근 판 */
export function ringSlabs(r0: number, r1: number, n: number, y: number, h: number, seed: number, P: number[], C: number[]) {
  const rnd = (i: number) => { const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return x - Math.floor(x); }, gap = .009, bv = .02;
  for (let i = 0; i < n; i++) {
    const a0 = (i + .5 * (seed % 2)) / n * Math.PI * 2, a1 = a0 + Math.PI * 2 / n, k = .72 + .5 * rnd(i), yy = y - .012 * rnd(i + 50), S = Math.max(3, Math.ceil(46 / n)), at = (r: number, a: number, q: number): [number, number, number] => [Math.sin(a) * r, q, Math.cos(a) * r];
    const edge = (inr: number, out: number, q: number) => { const L: [number, number, number][] = [], g = n === 1 ? 0 : 1; for (let j = 0; j <= S; j++) { const t = j / S, w = g * out / r1; L.push(at(r1 - out, a0 + w + (a1 - a0 - 2 * w) * t, q)); } if (r0 > 0) for (let j = S; j >= 0; j--) { const t = j / S, w = g * inr / r0; L.push(at(r0 + inr, a0 + w + (a1 - a0 - 2 * w) * t, q)); } return L; };
    const T = edge(gap + bv, gap + bv, yy), M = edge(gap, gap, yy - bv), B = edge(gap, gap, yy - h), put = (...v: [number, number, number][]) => { for (const p of v) { P.push(...p); C.push(k, k, k); } };
    if (r0 > 0) for (let j = 0; j < S; j++) { const m = T.length - 1; put(T[j], T[j + 1], T[m - j], T[j + 1], T[m - j - 1], T[m - j]); } else for (let j = 0; j < S; j++) put([0, yy, 0], T[j], T[j + 1]);
    const E = T.length; for (let j = 0; j < E - (n === 1 ? 1 : 0); j++) { const b = (j + 1) % E; put(M[j], M[b], T[j], M[b], T[b], T[j]); put(B[j], B[b], M[j], B[b], M[b], M[j]); }
  }
}
function daisGeo() {
  const P: number[] = [], C: number[] = []; ringSlabs(0, .66, 1, 0, .1, 1, P, C); ringSlabs(.66, 1.2, 8, 0, .1, 2, P, C); ringSlabs(1.2, 1.78, 14, 0, .16, 3, P, C); ringSlabs(1.8, 2.3, 18, -.15, .16, 4, P, C); ringSlabs(2.32, 2.9, 20, -.3, .16, 5, P, C); ringSlabs(2.9, 3.8, 22, -.44, .2, 6, P, C); ringSlabs(3.8, 5.0, 26, -.46, .2, 7, P, C); ringSlabs(5.0, 6.6, 30, -.48, .2, 8, P, C);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
}
const RUNE_F = `uniform float uT, uIn, uN, uK, uA; uniform vec3 uC; varying vec2 vP;
float ln(float d, float w) { return smoothstep(w, w * .25, abs(d)) + .32 * exp(-abs(d) * 34.); }
float star(vec2 p, float R, float n, float k, float rot) { float a = atan(p.x, p.y) + rot, s = 6.2831853 / n, d = 1e3; for (int i = 0; i < 9; i++) { if (float(i) >= n) break; float a0 = float(i) * s, a1 = a0 + s * k; vec2 A = vec2(sin(a0 - rot), cos(a0 - rot)) * R, B = vec2(sin(a1 - rot), cos(a1 - rot)) * R, e = B - A, w = p - A; d = min(d, length(w - e * clamp(dot(w, e) / dot(e, e), 0., 1.))); } return d; }
void main() { float r = length(vP), a = atan(vP.x, vP.y), I = 0.;
  I += ln(r - 1.62, .012) + ln(r - 1.5, .006) + ln(r - .52, .008) + .8 * ln(r - 1.06, .006);
  I += ln(star(vP, 1.5, uN, uK, uT * .05), .01); I += .8 * ln(star(vP, 1.06, uN, max(1., uK - 1.), -uT * .08), .007);
  float t = (a + uT * .05) / 6.2831853 * 48., f = fract(t) - .5; I += smoothstep(.16, .05, abs(f)) * smoothstep(.045, .03, abs(r - 1.56)) * (.35 + .65 * step(.5, fract(sin(floor(t) * 12.9) * 437.5)));
  I += exp(-r * 2.6) * .35; float g = smoothstep(uIn * 1.9, uIn * 1.9 - .35, r) + 1.6 * exp(-pow((r - uIn * 1.9) * 7., 2.)) * (1. - uIn);
  gl_FragColor = vec4(uC * I * g * uA * (.8 + .2 * sin(uT * 1.6 - r * 3.)), 1.); }`;
const MOTE_V = `attribute vec4 aS; uniform float uT, uKind, uPx; varying float vA; varying float vS; varying float vR; void main() { float l = fract(aS.w + uT * (uKind < .5 ? .11 : uKind < 1.5 ? .055 : uKind < 2.5 ? .05 : .06) * (.6 + aS.x)); vec3 p; float a = aS.y * 6.2832, r = .7 + 4.2 * sqrt(aS.z);
  p.x = sin(a) * r + .45 * sin(uT * .5 + aS.x * 40.) ; p.z = cos(a) * r * .75 - .6 + .3 * cos(uT * .4 + aS.y * 50.); p.y = uKind < .5 || uKind > 2.5 ? -.4 + 3.9 * l : 3.6 - 4. * l; if (uKind > .5 && uKind < 1.5) p.x += .5 * sin(l * 9. + aS.x * 20.);
  vA = smoothstep(0., .12, l) * smoothstep(1., .7, l) * (.55 + .45 * sin(uT * (2. + 3. * aS.x) + aS.w * 60.)); vS = aS.x; vR = uT * (1. + aS.x * 2.) + aS.w * 30.; vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = uPx * (uKind > .5 && uKind < 1.5 ? .075 : .042) * (.5 + 1.1 * aS.z) / -q.z; }`;
const MOTE_F = `uniform vec3 uA0, uA1; uniform float uKind, uO; varying float vA; varying float vS; varying float vR; void main() { vec2 p = gl_PointCoord * 2. - 1.; float a; if (uKind > .5 && uKind < 1.5 && vS < .55) { float c = cos(vR), s = sin(vR); p = vec2(c * p.x - s * p.y, (s * p.x + c * p.y) / max(.25, abs(cos(vR * .7)))); a = smoothstep(.1, -.05, abs(p.x) - .42 * (1. - p.y * p.y)) * .8; } else a = pow(max(0., 1. - length(p)), 1.8) * 1.5; gl_FragColor = vec4(mix(uA0, uA1, vS) * a * vA * uO, 1.); }`;
const PLANE_V = 'uniform vec2 uUv; varying vec2 vU; void main() { vU = uv * vec2(uUv.y, 1.) + vec2(uUv.x, 0.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
/** 그림 켜: 게임 밝기 계산을 거치지 않고 그린 색 그대로. uTint 쪽으로 물들임(밝기는 지킴) */
const PLANE_F = `uniform sampler2D tM; uniform vec3 uTint; uniform float uMix, uO, uAdd; varying vec2 vU; void main() { vec4 c = texture2D(tM, vU); float l = dot(c.rgb, vec3(.3, .5, .2)); vec3 t = uTint * l * 1.9 + l * l * .5; c.rgb = mix(c.rgb, t, uMix); float a = c.a * uO; if (a < .003) discard; gl_FragColor = vec4(c.rgb * a, uAdd > .5 ? 0. : a); }`;

/** 직업 문장이 든 깃발 그림(코드로 그림): 기사 방패, 군주 왕관 */
function crestTex(bg: string, edge: string, crown: boolean) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 320; const g = c.getContext('2d')!, L = g.createLinearGradient(0, 0, 0, 320); L.addColorStop(0, bg); L.addColorStop(1, '#0a0608'); g.fillStyle = L; g.fillRect(0, 0, 128, 320); g.strokeStyle = edge; g.lineWidth = 5; g.strokeRect(9, -10, 110, 330); g.lineWidth = 1.5; g.strokeRect(16, -10, 96, 330); g.fillStyle = edge;
  g.beginPath(); if (crown) { g.moveTo(30, 150); g.lineTo(24, 92); g.lineTo(46, 118); g.lineTo(64, 74); g.lineTo(82, 118); g.lineTo(104, 92); g.lineTo(98, 150); g.closePath(); g.fill(); g.fillRect(30, 156, 68, 9); } else { g.moveTo(64, 70); g.lineTo(104, 84); g.quadraticCurveTo(104, 142, 64, 172); g.quadraticCurveTo(24, 142, 24, 84); g.closePath(); g.fill(); g.fillStyle = bg; g.fillRect(59, 84, 10, 72); g.fillRect(36, 104, 56, 10); }
  g.fillStyle = edge; for (const y of [200, 216, 232]) { g.beginPath(); g.moveTo(64, y); g.lineTo(76, y + 10); g.lineTo(64, y + 20); g.lineTo(52, y + 10); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

export class Stage3D {
  readonly sc = new THREE.Scene(); readonly cam = new THREE.PerspectiveCamera(24, 2, .1, 120);
  /** 그림이 다 들어왔는지 */ ready = false; private left = 4;
  private key = new THREE.DirectionalLight(0xfff0dc, 2.6); private rim = new THREE.DirectionalLight(0xffffff, 4); private hemi = new THREE.HemisphereLight(0xbfc8ff, 0x2a1c18, .9);
  private planes: { m: THREE.Mesh; u: Record<string, { value: unknown }>; d: number }[] = []; private tint = new THREE.Color(1, .6, .4); private tintT = new THREE.Color(); private mix = 0; private mixT = 0;
  private rune: Record<string, THREE.IUniform>; private mote: Record<string, THREE.IUniform>; private flash = 0; private props: Record<StageCls, THREE.Group>; private spin: THREE.Object3D[] = []; private cloth: THREE.Mesh[] = [];
  private th: Theme = THEME.knight; private cls: StageCls | '' = ''; private t = 0; private intro = 0; private cy = .8; private cd = 1; /** 끌어서 돌린 정도 */ turn = 0; private turnN = 0; yaw = 0; private shift = 0;

  constructor(private lite: boolean, private still: boolean, swordAt: (id: string) => THREE.Object3D) {
    const sc = this.sc; sc.background = new THREE.Color(0x07060a); sc.fog = new THREE.Fog(0x120b14, 7, 17);
    const ld = new THREE.TextureLoader(), done = () => { if (--this.left <= 0) this.ready = true; };
    const plane = (n: 'sky' | 'sun' | 'castle' | 'fog', w: number, h: number, x: number, y: number, z: number, o: { add?: boolean; op?: number; uw?: number; ord?: number; mix?: number } = {}) => {
      const t = ld.load(art(n), done, undefined, done); t.wrapS = n === 'fog' ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
      const u = { tM: { value: t }, uTint: { value: this.tint }, uMix: { value: 0 }, uO: { value: o.op ?? 1 }, uAdd: { value: o.add ? 1 : 0 }, uUv: { value: new THREE.Vector2(0, o.uw ?? 1) } };
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ uniforms: u, vertexShader: PLANE_V, fragmentShader: PLANE_F, transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); m.position.set(x, y, z); m.renderOrder = o.ord ?? -10; m.frustumCulled = false; sc.add(m); this.planes.push({ m, u, d: o.mix ?? 1 }); return m;
    };
    plane('sky', 66, 37, 0, 7.5, -44, { ord: -20 }); plane('sun', 15, 15, 0, 7.4, -40, { ord: -19, mix: .55 }); plane('castle', 40, 15.5, 0, 1.6, -30, { ord: -18 });
    const f = plane('fog', 26, 4.2, 0, .5, -7.5, { op: .5, uw: 1.4, ord: -5 }); f.name = 'fogB'; const f2 = f.clone(); f2.material = (f.material as THREE.ShaderMaterial).clone(); { const u = (f2.material as THREE.ShaderMaterial).uniforms; u.uTint = { value: this.tint }; u.tM.value = (f.material as THREE.ShaderMaterial).uniforms.tM.value; u.uO.value = .26; (u.uUv.value as THREE.Vector2).set(.4, .8); f2.position.set(0, -.12, 2.3); f2.scale.set(.5, .34, 1); f2.renderOrder = 20; sc.add(f2); this.planes.push({ m: f2, u, d: 1 }); }
    // 빛: 앞 위에서 비추고, 뒤(해)에서 가장자리를 물들임
    this.key.position.set(2.6, 5, 5); this.rim.position.set(-2.4, 4.2, -6); sc.add(this.key, this.key.target, this.rim, this.rim.target, this.hemi); this.key.target.position.set(0, .9, 0); this.rim.target.position.set(0, 1, 0);
    if (!lite) { this.key.castShadow = true; this.key.shadow.mapSize.set(1024, 1024); Object.assign(this.key.shadow.camera, { left: -3, right: 3, top: 3.2, bottom: -2.4, near: 1, far: 14 }); this.key.shadow.bias = -.0008; this.key.shadow.normalBias = .02; }
    const stone = ashlar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82 }), 0); stone.color.setRGB(.62, .57, .6); const dais = new THREE.Mesh(daisGeo(), stone); dais.receiveShadow = true; sc.add(dais);
    const pil = ashlar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }), .1); pil.color.setRGB(.62, .57, .6);
    for (const [x, z, s, h, w, sd] of [[-2.75, -2.5, 1.12, 2.7, 1, 2], [2.8, -2.7, 1.12, 2.7, 1, 5], [-4.3, -4.6, 1.1, 1.8, 0, 8], [4.4, -4.8, 1.1, 1.35, 0, 11], [-3.6, .1, .9, .9, 0, 14]] as const) { const p = new THREE.Mesh(pillarGeo(h, !!w, sd), pil); p.position.set(x, -.46, z); p.scale.set(s, s * 1.12, s); p.rotation.y = sd; sc.add(p); }
    this.rune = { uT: { value: 0 }, uIn: { value: 1 }, uN: { value: 4 }, uK: { value: 1 }, uA: { value: .6 }, uC: { value: new THREE.Color() } };
    const rg = new THREE.Mesh(new THREE.CircleGeometry(1.76, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: this.rune, vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: RUNE_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); rg.position.y = .012; rg.renderOrder = 1; sc.add(rg);
    const N = lite ? 40 : 130, a = new Float32Array(N * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3)); pg.setAttribute('aS', new THREE.BufferAttribute(a, 4));
    this.mote = { uT: this.rune.uT, uKind: { value: 0 }, uPx: { value: 800 }, uA0: { value: new THREE.Color() }, uA1: { value: new THREE.Color() }, uO: { value: 1 } }; const pt = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: this.mote, vertexShader: MOTE_V, fragmentShader: MOTE_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); pt.frustumCulled = false; pt.renderOrder = 21; pt.visible = !still; sc.add(pt);
    this.props = this.build(swordAt); for (const g of Object.values(this.props)) { g.visible = false; sc.add(g); }
  }
  /** 직업마다 다른 소품 */
  private build(swordAt: (id: string) => THREE.Object3D): Record<StageCls, THREE.Group> {
    const G = { knight: new THREE.Group(), archer: new THREE.Group(), mage: new THREE.Group(), lord: new THREE.Group() }, wood = new THREE.MeshStandardMaterial({ color: 0x2c1f18, roughness: .8 }), gold = new THREE.MeshStandardMaterial({ color: 0xc89848, metalness: .75, roughness: .36 });
    const banner = (g: THREE.Group, x: number, z: number, t: THREE.Texture, ry: number) => { const b = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(.03, .035, 3.5, 8).translate(0, 1.75, 0), wood), bar = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, 1, 8).rotateZ(Math.PI / 2).translate(0, 3.2, .16), gold), tip = new THREE.Mesh(new THREE.ConeGeometry(.055, .24, 8).translate(0, 3.6, 0), gold), geo = new THREE.PlaneGeometry(.84, 2.1, 6, 14).translate(0, -1.05, 0), pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) if (pos.getY(i) < -2.05) pos.setY(i, -2.1 + .26 * Math.abs(pos.getX(i)) / .42 - .02);   // 아래를 제비꼬리로
      const c = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: .9 })); c.position.set(0, 3.2, .17); c.userData.b = (pos.array as Float32Array).slice(); this.cloth.push(c); b.add(pole, bar, tip, c); b.position.set(x, -.46, z); b.rotation.y = ry; g.add(b); };
    { const t = crestTex('#1c3f8c', '#d4dcec', false); banner(G.knight, -1.95, -2.1, t, .22); banner(G.knight, 1.95, -2.2, t, -.22); for (const [x, z, ry, rz] of [[-1.72, -.95, .5, .1], [-2.35, -.2, 1.2, -.13], [1.75, -1.05, -.3, -.09], [2.4, -.35, .9, .15]]) { const s = swordAt('great'), w = new THREE.Group(); w.add(s); w.position.set(x, -.06, z); w.rotation.set(0, ry, rz); G.knight.add(w); } }
    { const t = crestTex('#7c1418', '#f0c060', true); banner(G.lord, -1.75, -2.2, t, .2); banner(G.lord, 1.75, -2.3, t, -.2);
      // 왕좌: 뾰족한 등받이와 금 테
      const th = new THREE.Group(), dk = new THREE.MeshStandardMaterial({ color: 0x241a20, roughness: .6, metalness: .2 }), red = new THREE.MeshStandardMaterial({ color: 0x6c1016, roughness: .85 }), back = new THREE.Shape(); back.moveTo(-.62, 0); back.lineTo(-.62, 2.05); back.lineTo(-.4, 2.3); back.lineTo(-.3, 2.12); back.lineTo(0, 2.85); back.lineTo(.3, 2.12); back.lineTo(.4, 2.3); back.lineTo(.62, 2.05); back.lineTo(.62, 0); const pad = new THREE.Shape(); pad.moveTo(-.4, .7); pad.lineTo(-.4, 1.85); pad.lineTo(0, 2.42); pad.lineTo(.4, 1.85); pad.lineTo(.4, .7);
      const trim = new THREE.Mesh(new THREE.ExtrudeGeometry(back, { depth: .1, bevelEnabled: false }), gold), pt = new THREE.Mesh(new THREE.ExtrudeGeometry(pad, { depth: .03, bevelEnabled: false }).translate(0, -1.4, 0).scale(1.12, 1.06, 1).translate(0, 1.4, .19), gold); trim.scale.set(1.09, 1.035, 1); trim.position.z = .02; th.add(trim, pt);
      th.add(new THREE.Mesh(new THREE.ExtrudeGeometry(back, { depth: .16, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }), dk), new THREE.Mesh(new THREE.ExtrudeGeometry(pad, { depth: .05, bevelEnabled: false }).translate(0, 0, .2), red), new THREE.Mesh(box(1.24, .55, .95, 0, .28, .5), dk), new THREE.Mesh(box(.86, .1, .8, 0, .6, .52), red));
      for (const k of [-1, 1]) th.add(new THREE.Mesh(box(.16, .4, .9, k * .54, .78, .5), dk), new THREE.Mesh(box(.2, .05, .96, k * .54, 1, .5), gold), new THREE.Mesh(new THREE.OctahedronGeometry(.1).translate(k * .4, 2.42, .08), gold)); th.position.set(0, -.3, -2.5); G.lord.add(th);
      G.lord.add(new THREE.Mesh(new THREE.PlaneGeometry(.95, 2.86).rotateX(-Math.PI / 2).translate(0, .008, .33), red)); }
    { const mat = decoSkin(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 })); leafSkin(mat); mat.color.setRGB(1.1, 1.25, .95); for (const [k, x, z, s, sd] of [[0, -4.1, -2.6, 1.5, 3], [0, 4.0, -2.8, 1.55, 11], [1, 3.6, -7.4, 2.1, 27], [1, -3.3, -7.8, 2, 11], [1, -6.2, -6.4, 2.4, 3], [1, 6.4, -6.2, 2.5, 11]] as const) { const m = new THREE.Mesh(k ? pineGeo(sd, !this.lite) : oakGeo(sd, !this.lite), mat); m.position.set(x, -.46, z); m.scale.setScalar(s); m.rotation.y = sd; G.archer.add(m); } }
    { const ice = new THREE.MeshStandardMaterial({ color: 0x9fd8ff, emissive: 0x2c5cb8, roughness: .12, metalness: .1, flatShading: true, transparent: true, opacity: .92 }), orb = new THREE.Group(); for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8 - .5) * 3.7, s = .055 + .05 * ((i * 7) % 5) / 4, c = new THREE.Mesh(new THREE.OctahedronGeometry(1), ice); c.scale.set(s, s * 3.1, s); c.position.set(Math.sin(a) * 1.55, 1.35 + .7 * Math.sin(i * 2.3), Math.cos(a) * 1.55); c.rotation.z = .25 * Math.sin(i * 5); c.userData.y = c.position.y; orb.add(c); } orb.name = 'orb'; G.mage.add(orb); this.spin.push(orb);
      for (const [x, z, s] of [[-2.2, -1.5, 1.3], [-1.75, -1.9, .8], [2.25, -1.7, 1.45], [1.8, -2.05, .7], [2.75, -1.2, .7], [-2.7, -1.0, .6]]) for (let j = 0; j < 3; j++) { const c = new THREE.Mesh(new THREE.ConeGeometry(.17 * s, 1.35 * s * (1 - j * .28), 5), ice); c.position.set(x + (j ? (j - 1.5) * .34 * s : 0), -.2 + .5 * s * (1 - j * .28), z + j * .1); c.rotation.set(.12 * j, x + j, (j ? (1.5 - j) * .55 : 0)); G.mage.add(c); } }
    return G;
  }
  /** 이 직업의 무대로. 같은 직업이면 그대로 */
  show(cls: StageCls) {
    if (cls === this.cls) return; const first = !this.cls; this.cls = cls; const T = this.th = THEME[cls]; this.tintT.setHex(T.tint, THREE.LinearSRGBColorSpace); this.mixT = T.mix; for (const [k, g] of Object.entries(this.props)) g.visible = k === cls;
    this.rim.color.setHex(T.rim); (this.rune.uC.value as THREE.Color).setHex(T.glow); this.rune.uN.value = T.star[0]; this.rune.uK.value = T.star[1]; this.mote.uKind.value = T.mote; (this.mote.uA0.value as THREE.Color).setHex(T.mc[0]); (this.mote.uA1.value as THREE.Color).setHex(T.mc[1]);
    if (first) { this.tint.copy(this.tintT); this.mix = this.mixT; } this.intro = 0; this.turn = this.turnN = 0; this.yaw = T.yaw;
  }
  /** 칼질·주문이 닿는 순간 번쩍 */ burst() { this.flash = 1; }
  /** 매 칸. w·h 화면, side 는 캐릭터를 옆으로 옮길 만큼(화면 너비 비율, + 오른쪽) */
  update(dt: number, w: number, h: number, side: number, px: number) {
    this.t += dt; this.intro = Math.min(1, this.intro + dt / (this.still ? .01 : 1.15)); const T = this.th, e = 1 - (1 - this.intro) ** 3, k = Math.min(1, dt * 4), t = this.still ? 0 : this.t; this.flash = Math.max(0, this.flash - dt * 2.4); this.tint.lerp(this.tintT, k); this.mix += (this.mixT - this.mix) * k;
    for (const p of this.planes) (p.u.uMix as { value: number }).value = this.mix * p.d; this.planes[3].u.uUv.value = (this.planes[3].u.uUv.value as THREE.Vector2).setX(t * .012); (this.planes[4].u.uUv.value as THREE.Vector2).setX(.4 - t * .02); { const s = this.planes[1].m; s.scale.setScalar(1 + .012 * Math.sin(t * .9) + .05 * this.flash); }
    this.rune.uT.value = t; this.rune.uIn.value = e; this.rune.uA.value = .95 + .9 * this.flash + .5 * (1 - e); this.rim.intensity = 4 + 5 * this.flash + 3 * (1 - e); this.mote.uPx.value = h * px * 2.35;
    for (const o of this.spin) { if (!this.props.mage.visible) break; o.rotation.y = .32 * Math.sin(t * .27); for (const [i, c] of o.children.entries()) c.position.y = (c.userData.y as number) + .07 * Math.sin(t * 1.1 + i * 1.7); }
    if (!this.lite || this.t < .3) for (const c of this.cloth) { if (!c.parent?.parent?.visible) continue; const P = (c.geometry.attributes.position as THREE.BufferAttribute), b = c.userData.b as Float32Array; for (let i = 0; i < P.count; i++) { const x = b[i * 3], y = b[i * 3 + 1]; P.setZ(i, .1 * (-y / 2.1) * Math.sin(t * 1.5 + y * 2.4 + x * 1.8 + c.parent!.position.x) + .03 * Math.sin(t * 2.7 + x * 6)); } P.needsUpdate = true; c.geometry.computeVertexNormals(); }
    this.turnN += (this.turn - this.turnN) * Math.min(1, dt * 10); this.yaw = T.yaw + this.turnN + (1 - e) * -.9 * Math.sign(T.yaw);
    // 카메라: 낮은 자리에서 올려다봄. 직업이 바뀌면 바짝 붙었다 물러남
    this.cy += (T.cam[0] - this.cy) * k; this.cd += (T.cam[1] - this.cd) * k; const d = 6.35 * this.cd * (.8 + .2 * e), sw = Math.sin(t * .22) * .07, C = this.cam; C.position.set(Math.sin(sw) * d, this.cy + .03 * Math.sin(t * .5) + (1 - e) * .35, Math.cos(sw) * d); C.aspect = w / h; C.lookAt(0, .97 + (1 - e) * .25, 0); this.shift += (side - this.shift) * (this.intro >= 1 || !this.shift ? 1 : k); if (Math.abs(this.shift) > .001) C.setViewOffset(w, h, -this.shift * w, 0, w, h); else C.clearViewOffset(); C.updateProjectionMatrix();
  }
}
