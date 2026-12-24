// 실시간 3D 물면(배경 3, v126 새로): 물 칸 위에 따로 얹는 반투명 물면 1장. 물가 선은 칸 모양이 아니라 부드러운 거리 그림(shoreField)에 잡음을 섞어 정하고,
// 얕은 곳은 자갈 바닥이 비치며 깊을수록 짙은 청록. 잔물결이 하늘(구름)을 비추고, 얕은 물에는 빛 그물, 물가에는 드나드는 옅은 거품, 비가 오면 빗방울 물결. 그리기 1번.
import * as THREE from 'three';
import { LITE_GL } from './lite3d.ts';
import { map, W, H, Tl } from '../world/map.ts';
import { origWater } from './envmap.ts';
import { RAIN, RIPPLE } from './weather3d.ts';

export const WATER_Y = .012;   // 물면 높이: 땅(0) 바로 위. 어디까지 물인지는 거리 그림이 정함(물 칸 땅은 -0.1)

/** 물 칸(다리 밑 포함)까지의 칸 거리(땅 0, 물 1~3) — 물가 거품·깊이 색 */
export function waterDepth() {
  const wet = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && (map[y * W + x] === Tl.WA || origWater(x, y));
  const d = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (wet(x, y)) d[y * W + x] = 3;
  for (let k = 1; k <= 2; k++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (d[y * W + x] <= k) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const xx = x + dx, yy = y + dy, n = xx >= 0 && yy >= 0 && xx < W && yy < H ? d[yy * W + xx] : 0;
      if (n === k - 1) { d[y * W + x] = k; break; }
    }
  }
  return { d, wet };
}

/** 한 칸을 몇 점으로 나눠 물가 거리를 재는지 */
const SN = 2;
/** 물 칸 가운데의 가장 얕은 물가 거리(잡음 폭 .385 보다 크게) */
export const THIN = .55;
/** 물가까지 거리(칸, 물 안이 +) 그림. R: 거리(-2~+4 를 0~255 로, 모서리가 둥글게 문지름), G: 돌 턱이 있는 물가(잡음 없이 곧게) */
export function shoreField() {
  const { wet } = waterDepth(), w = W * SN, h = H * SN, n = w * h, inn = new Float32Array(n), out = new Float32Array(n), kb = new Float32Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const tx = x / SN | 0, ty = y / SN | 0, k = wet(tx, ty), t = map[ty * W + tx]; inn[y * w + x] = k ? 99 : 0; out[y * w + x] = k ? 0 : 99; kb[y * w + x] = !k && (t === Tl.DF || t === Tl.ST) ? 1 : 0; }
  const D = Math.SQRT2; for (const a of [inn, out]) {   // 두 번 훑어 거리 재기
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; let v = a[i]; if (!v) continue; if (x) v = Math.min(v, a[i - 1] + 1); if (y) { v = Math.min(v, a[i - w] + 1); if (x) v = Math.min(v, a[i - w - 1] + D); if (x < w - 1) v = Math.min(v, a[i - w + 1] + D); } a[i] = v; }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; let v = a[i]; if (!v) continue; if (x < w - 1) v = Math.min(v, a[i + 1] + 1); if (y < h - 1) { v = Math.min(v, a[i + w] + 1); if (x) v = Math.min(v, a[i + w - 1] + D); if (x < w - 1) v = Math.min(v, a[i + w + 1] + D); } a[i] = v; }
  }
  let f: Float32Array = new Float32Array(n); for (let i = 0; i < n; i++) f[i] = Math.max(-2, Math.min(4, (inn[i] ? inn[i] - .5 : .5 - out[i]) / SN));
  const blur = (a: Float32Array, r: number) => { for (const s of [1, w]) { const b = new Float32Array(n); for (let i = 0; i < n; i++) { let v = 0; for (let k = -r; k <= r; k++) v += a[Math.max(0, Math.min(n - 1, i + k * s))]; b[i] = v / (2 * r + 1); } a = b; } return a; };
  f = blur(blur(f, 1), 1);
  // 한두 칸짜리 좁은 물은 문지르고 나면 물이 사라져 길만 막히던 것(v134): 칸마다 가운데는 꼭 물이 보이게 들어 올림
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!wet(x, y)) continue; const s4 = [0, 1, w, w + 1].map(o => y * SN * w + x * SN + o), m = Math.max(...s4.map(i => f[i])); if (m < THIN) for (const i of s4) f[i] += THIN - m; }
  const k2 = blur(kb, 2), px = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { px[i * 4] = Math.round((f[i] + 2) / 6 * 255); px[i * 4 + 1] = Math.min(255, Math.round(k2[i] * 4 * 255)); px[i * 4 + 3] = 255; }
  return { px, w, h, at: (x: number, y: number) => f[Math.floor(y * SN) * w + Math.floor(x * SN)] };
}
/** 땅(terrain3d)과 물이 같이 읽는 물가 그림 */
export const SHORE: { value: THREE.Texture | null } = { value: null };
export function shoreTex() { if (SHORE.value) return SHORE.value; const { px, w, h } = shoreField(), t = new THREE.DataTexture(px, w, h); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return SHORE.value = t; }
/** 셰이더: 물가까지 거리(칸). 돌 턱이 아니면 큰·작은 잡음으로 선을 흐트러뜨림. nz 는 0~1 잡음 함수 이름 */
export const shoreGL = (nz: string) => `
uniform sampler2D tShore;
float shoreAt(vec2 p) { vec2 t = texture2D(tShore, p / vec2(${W}., ${H}.)).rg; return t.r * 6. - 2. + mix((${nz}(p * 1.1 + 13.) - .5) * .55 + (${nz}(p * 3.7 + 5.) - .5) * .22, .45, clamp(t.g, 0., 1.)); }`;

export class Water3D {
  private U = { uT: { value: 0 }, uSky: { value: new THREE.Color(0x8fb0d8) }, uDay: { value: 1 }, uRain: RAIN, tShore: { value: null as THREE.Texture | null } };
  private mesh: THREE.Mesh | null = null;

  constructor(sc: THREE.Scene, q: 'lo' | 'mid') {
    const { wet } = waterDepth(), pos: number[] = [], idx: number[] = []; this.U.tShore.value = shoreTex();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let near = false; for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) if (wet(x + dx, y + dy)) { near = true; break; }
      if (!near || !wet(x, y) && ([Tl.DF, Tl.ST, Tl.WL, Tl.HS, Tl.DW] as number[]).includes(map[y * W + x])) continue;   // 물 칸 + 둘레 1칸. 돌바닥 물가는 돌 턱(wall3d kerb)에서 끊음
      const b = pos.length / 3; for (const [vx, vy] of [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]]) pos.push(vx, WATER_Y, vy);
      idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
    if (!idx.length) return;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .16, metalness: 0, transparent: true, depthWrite: false });
    const oct = q === 'mid' ? 4 : 3;
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWx;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWx = position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        #ifdef LOWQ
        #define WOCT 2
        #else
        #define WOCT ${oct}
        #endif
        uniform float uT; uniform vec3 uSky; uniform float uDay; uniform float uRain; varying vec2 vWx; float sh, dp; vec3 nW;
        float wh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        #ifdef LITE
        ${LITE_GL.n2('wn')}
        #else
        float wn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(wh(i), wh(i + vec2(1, 0)), f.x), mix(wh(i + vec2(0, 1)), wh(i + vec2(1, 1)), f.x), f.y); }
        #endif
        float wave(vec2 p){ float h = 0., a = .5; vec2 dir = vec2(.8, .6);
          for (int i = 0; i < WOCT; i++) { h += wn(p + dir * uT * (.35 + float(i) * .2)) * a; p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; dir = dir.yx * vec2(-1., 1.); }
          return h; }
        ${shoreGL('wn')}
        ${RIPPLE}
        float net(vec2 p) { float v = 0.; for (int i = 0; i < 2; i++) { vec2 q = p * (i == 0 ? 1. : 1.37) + float(i) * 7.; q += .35 * vec2(wn(q * .9 + uT * .35), wn(q * .9 + 31. - uT * .3)); v += pow(1. - abs(wn(q) * 2. - 1.), 9.); } return v * v * .5; }`)
        .replace('#include <map_fragment>', `
          sh = shoreAt(vWx) + .035 * sin(uT * 1.1 + wn(vWx * .8) * 9.); if (sh < 0.) discard; dp = 1. - exp(-sh * 1.05);
          diffuseColor.rgb = mix(vec3(.085, .150, .115), vec3(.010, .052, .066), smoothstep(.1, .85, dp)); diffuseColor.a = smoothstep(0., .10, sh) * mix(.16, .93, dp);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { 
            #ifdef LOWQ
            vec2 p = vWx * 2.9;
            #else
            vec2 p = vWx * 1.7;
            #endif
            float e = .06, h0 = wave(p), k = .07 + .13 * dp; vec2 d = vec2(wave(p + vec2(e, 0.)) - h0, wave(p + vec2(0., e)) - h0) / e * k; if (uRain > .02) d += ripples(vWx, uT) * .22 * uRain;
            nW = normalize(vec3(-d.x, 1., -d.y)); normal = normalize((viewMatrix * vec4(nW, 0.)).xyz); }`)
        .replace('#include <opaque_fragment>', `
          { vec3 V = normalize(vViewPosition), rf = inverseTransformDirection(reflect(-V, normal), viewMatrix); float fr = .10 + .75 * pow(1. - clamp(dot(V, normal), 0., 1.), 3.);
            vec2 sp = rf.xz / max(rf.y, .15) * 1.5 + vWx * .16 + uT * .012; float cl = smoothstep(.42, .78, wn(sp) * .62 + wn(sp * 2.3 + 4.) * .38);
            vec3 sky = mix(uSky * vec3(.42, .58, .85), uSky * 1.35 + .05 * uDay, cl); outgoingLight = mix(outgoingLight, sky, fr); diffuseColor.a = min(1., diffuseColor.a + fr * .5 * smoothstep(0., .2, sh));
            #ifndef LOWQ
            float ca = net(vWx * 3.1) * smoothstep(.04, .3, sh) * smoothstep(1.5, .3, sh) * uDay * (1. - uRain * .7); outgoingLight += vec3(.20, .24, .17) * ca;
            #endif
            float br = wn(vWx * 2.6 + vec2(uT * .10, -uT * .07)) * .6 + wn(vWx * 7. - uT * .12) * .4, l1 = smoothstep(.13, .03, sh) * smoothstep(.34, .60, br), l2 = smoothstep(.07, .0, abs(sh - .34 - .10 * sin(uT * .6 + wn(vWx * .5) * 6.))) * smoothstep(.52, .72, br) * .5, fo = max(l1, l2);
            outgoingLight = mix(outgoingLight, (uSky * .55 + .22) * mix(.35, 1., uDay), fo * .8); diffuseColor.a = max(diffuseColor.a, fo * .75 * smoothstep(0., .03, sh)); }
          #include <opaque_fragment>`);
    };
    this.mesh = new THREE.Mesh(g, mat); this.mesh.renderOrder = 2; this.mesh.receiveShadow = true; sc.add(this.mesh);
  }

  /** 가볍게(190): 잔물결 겹과 물 밑 빛무늬를 줄임 */
  low(on: boolean) { const m = this.mesh?.material as THREE.MeshStandardMaterial | undefined; if (!m || on === !!m.defines?.LOWQ) return; m.defines = { ...m.defines }; if (on) m.defines.LOWQ = 1; else delete m.defines.LOWQ; m.needsUpdate = true; }
  /** sky: 반사에 쓸 하늘색(보통 안개·지평선색) */
  update(t: number, sky: THREE.Color, nightK: number) { this.U.uT.value = t; this.U.uDay.value = 1 - nightK * .85; this.U.uSky.value.copy(sky).multiplyScalar(1 - nightK * .5); }
}
