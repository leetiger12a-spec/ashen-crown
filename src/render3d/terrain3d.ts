// 실시간 3D 땅(2단계): 지도 한 장을 꼭짓점 공유 격자로 만들고, 칸마다 바닥 그림(풀·모래길·흙·물)을 섞어 칠함.
// 꼭짓점이 이웃 칸 4개의 평균을 가지므로 칸 경계가 부드럽게 번짐(네모 타일 티가 안 남). 물은 살짝 낮고 무늬가 흐름.
import * as THREE from 'three';
import { map, W, H, Tl } from '../world/map';
import { WET } from './weather3d.ts';
import { vertexMix } from './terrainmix.ts';
import { SNOW, SNOWFIELD } from './zonelook.ts';
import { rowMarks } from './bands.ts';

const GT = import.meta.glob('../assets/ground/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/** 반복 줄 없애기(3D v32): 같은 그림을 돌리고 키운 두 번째 좌표로 한 번 더 읽어, 7m 쯤마다 바뀌는 잡음으로 섞음.
 *  같은 그림끼리 섞어 평균 색·밝기가 그대로라 아래 계수(×1.9, ÷.32 등)를 바꾸지 않음. 풀은 30m 쯤 크기로 밝기 얼룩(±8%) */
export const ANTI_TILE = `
float hnz(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnz(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hnz(i), hnz(i + vec2(1., 0.)), f.x), mix(hnz(i + vec2(0., 1.)), hnz(i + vec2(1., 1.)), f.x), f.y); }
vec3 aTile(sampler2D t, vec2 q) { vec2 r = mat2(.788, .616, -.616, .788) * q * 1.31 + vec2(.37, .71); return mix(texture2D(t, q).rgb, texture2D(t, r).rgb, smoothstep(.3, .7, vnz(q * .55))); }`;

/** 돌바닥(그림 없는 칸: 마을 광장·폐허 바닥, 3D v59): 크기가 조금씩 다른 판석 + 줄눈 + 해 쪽 모서리 밝게 + 돌마다 밝기·얼룩·이끼. 평균 밝기는 1 쯤이라 칸 색 그대로 */
export const PAVE = `
vec3 pave(vec2 p) {
  vec2 q = p * vec2(1.15, 1.5); float row = floor(q.y); q.x += row * .5 + (hnz(vec2(row, 3.)) - .5) * .5; vec2 id = vec2(floor(q.x), row), f = fract(q);
  float cut = .5 + (hnz(id + 7.) - .5) * .3; if (hnz(id + 19.) > .55) { if (f.x > cut) { f.x = (f.x - cut) / (1. - cut); id.x += .5; } else f.x /= cut; }
  f += (vnz(p * 7.) - .5) * .05; vec2 e = min(f, 1. - f), aw = fwidth(p) * 1.5; float w = .035 + max(aw.x, aw.y), j = smoothstep(w * .35, w * 1.5, min(e.x, e.y));
  float t = hnz(id + 31.), g = vnz(p * 5.) * .55 + vnz(p * 17.) * .45, lit = (1. - smoothstep(0., .16, f.y)) * .10 - (1. - smoothstep(0., .16, 1. - f.y)) * .10;
  vec3 c = vec3(.80 + t * .32) * (.80 + g * .40) * mix(vec3(1.05, 1., .93), vec3(.94, .99, 1.06), hnz(id + 53.)) * (1. + lit);
  float worn = smoothstep(.45, .75, vnz(p * .35 + 9.)), moss = (1. - j) * smoothstep(.5, .75, vnz(p * .6 + 40.));
  return mix(mix(vec3(.46), vec3(.36, .46, .24), moss), c, mix(j, 1., worn * .35));
}`;

/** 빗방울이 웅덩이에 만드는 동그란 물결(칸마다 하나씩, 두 겹) */
const RIPPLE = `
#define SKYC vec3(.34, .40, .48)
vec2 ripples(vec2 p, float t) { vec2 g = vec2(0.); for (int l = 0; l < 2; l++) { vec2 q = p * (l == 0 ? 2.6 : 3.7) + float(l) * 5.3, i = floor(q), f = fract(q); float s = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453), c = t * 1.3 + s * 9., n = floor(c), u = fract(c); vec2 o = .3 + .4 * vec2(fract(s * 71. + n * .37), fract(s * 37. + n * .61)), d = f - o; float r = length(d) + 1e-4; g += step(.45, fract(s * 13. + n * .29)) * d / r * sin((r - u * .42) * 60.) * smoothstep(.10, .0, abs(r - u * .42)) * (1. - u) * smoothstep(.5, .3, r); } return g; }
`;
export async function buildTerrain(sc: THREE.Scene) {
  const NV = (W + 1) * (H + 1), pos = new Float32Array(NV * 3), col = new Float32Array(NV * 3), spl = new Float32Array(NV * 4);
  for (let gy = 0; gy <= H; gy++) for (let gx = 0; gx <= W; gx++) {
    const i = gy * (W + 1) + gx, { w, col: c, h } = vertexMix(gx, gy);
    pos.set([gx, h, gy], i * 3); col.set([c.r, c.g, c.b], i * 3); spl.set([w[0], w[1], w[2], w[3]], i * 4);
  }
  const idx: number[] = [], rm = rowMarks();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!x) rm.mark(y, idx.length);
    if (map[y * W + x] === Tl.VD) continue;
    const a = y * (W + 1) + x, b = a + 1, c = a + W + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('splat', new THREE.BufferAttribute(spl, 4));
  g.setIndex(idx); g.computeVertexNormals();
  const tl = new THREE.TextureLoader(), load = async (k: string) => {
    const u = GT[`../assets/ground/${k}.webp`]; const t = u ? await tl.loadAsync(u).catch(() => null) : null;
    const tx = t ?? new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; tx.needsUpdate = true; return tx;
  };
  const [tG, tS, tD, tW] = await Promise.all(['grass', 'sand', 'dirt', 'water'].map(load));
  const U = { tG: { value: tG }, tS: { value: tS }, tD: { value: tD }, tW: { value: tW }, uT: { value: 0 }, uSnow: SNOW, uWet: WET, skyK: { value: 1 } };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 splat; varying vec4 vSp; varying vec2 vWp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSp = splat; vWp = position.xz;');
    // 회색 그림(모래·흙)은 평균 밝기로 나눠 무늬만 쓰고 색은 칸 색으로, 풀은 그림 색 그대로 + 칸 색으로 어둡기만
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tG; uniform sampler2D tS; uniform sampler2D tD; uniform sampler2D tW; uniform float uT; uniform float uSnow; uniform float uWet; uniform float skyK; varying vec4 vSp; varying vec2 vWp; float pud, wetK; vec2 rg;\n' + ANTI_TILE + PAVE + RIPPLE)
      .replace('#include <map_fragment>', `
        vec2 q = vWp * .25;
        vec3 gG = aTile(tG, q) * 1.9 * (.92 + .16 * vnz(q * .15 + vec2(5.3, 1.7)));
        vec3 gS = aTile(tS, q * .8) / .32;
        vec3 gD = aTile(tD, q * .7) / .28;
        vec3 gW = (texture2D(tW, q * .6 + vec2(uT * .02, uT * .013)).rgb + texture2D(tW, q * .45 - vec2(uT * .015, -uT * .01)).rgb) / vec3(.52, .58, .8);
        float rest = max(0., 1. - vSp.x - vSp.y - vSp.z - vSp.w);
        diffuseColor.rgb *= gG * vSp.x + gS * vSp.y + gD * vSp.z + gW * vSp.w + (rest > .01 ? pave(vWp) * rest : vec3(0.));`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${SNOWFIELD('vWp', '(1. - vSp.w)')}
        // 젖은 땅: 돌·흙은 짙어지고 낮은 자리엔 물이 고임(풀밭엔 조금)
        wetK = uWet * (1. - vSp.w); pud = 0.; rg = vec2(0.); if (wetK > .01) { float hard = clamp(rest + vSp.y * .7 + vSp.z * .9, 0., 1.), lo = vnz(vWp * .42 + 3.7) * .62 + vnz(vWp * 1.3 + 9.1) * .28 + vnz(vWp * 4.1) * .10; pud = smoothstep(.58, .62, lo + (wetK - 1.) * .3) * smoothstep(.55, .9, hard);
          diffuseColor.rgb *= mix(1., mix(.84, .55, hard), wetK); diffuseColor.rgb *= 1. - .55 * pud; diffuseColor.rgb *= 1. - .22 * smoothstep(.50, .59, lo + (wetK - 1.) * .3) * hard; if (pud > .01) rg = ripples(vWp, uT) * .26; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .2, vSp.w); roughnessFactor = mix(mix(roughnessFactor, .62, wetK), .1, pud);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (pud > .01) normal = normalize(normal + (viewMatrix * vec4(-rg.x, 0., -rg.y, 0.)).xyz * pud);')
      .replace('#include <opaque_fragment>', 'if (pud > .01) { vec3 V = normalize(vViewPosition), rf = inverseTransformDirection(reflect(-V, normal), viewMatrix); float fr = .28 + .6 * pow(1. - max(dot(normal, V), 0.), 3.); vec3 sky = SKYC * (.40 + .62 * smoothstep(.15, .9, vnz(rf.xz / max(rf.y, .2) * 2.2 + vWp * .55 + uT * .03))) * skyK; outgoingLight = mix(outgoingLight, sky, pud * fr); }\n#include <opaque_fragment>');
  };
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.frustumCulled = false; m.userData.rows = rm.done(idx.length); sc.add(m);
  return { mesh: m, tex: { tG: U.tG, tS: U.tS, tD: U.tD }, tick: (t: number, day = 1) => { U.uT.value = t; U.skyK.value = .25 + .75 * day; } };
}
