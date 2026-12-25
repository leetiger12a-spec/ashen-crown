// 실시간 3D 땅(2단계): 지도 한 장을 꼭짓점 공유 격자로 만들고, 칸마다 바닥 그림(풀·모래길·흙·물)을 섞어 칠함.
// 꼭짓점이 이웃 칸 4개의 평균을 가지므로 칸 경계가 부드럽게 번짐(네모 타일 티가 안 남). 물은 살짝 낮고 무늬가 흐름.
import { hole } from '../world/depths';
import * as THREE from 'three';
import { map, W, H, Tl, G28 } from '../world/map';
import { RIPPLE, WET } from './weather3d.ts';
import { shoreGL, shoreTex } from './water3d.ts';
import { vertexMix } from './terrainmix.ts';
import { SNOW, SNOWFIELD } from './zonelook.ts';
import { rowMarks } from './bands.ts';
import { GroundBake } from './bake3d.ts';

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

export async function buildTerrain(sc: THREE.Scene) {
  const NV = (W + 1) * (H + 1), pos = new Float32Array(NV * 3), col = new Float32Array(NV * 3), spl = new Float32Array(NV * 4), gcl = new Float32Array(NV * 3), pcl = new Float32Array(NV * 3);
  for (let gy = 0; gy <= H; gy++) for (let gx = 0; gx <= W; gx++) {
    const i = gy * (W + 1) + gx, { w, col: c, gr, pv, h } = vertexMix(gx, gy);
    pos.set([gx, h, gy], i * 3); col.set([c.r, c.g, c.b], i * 3); gcl.set([gr.r, gr.g, gr.b], i * 3); pcl.set([pv.r, pv.g, pv.b], i * 3); spl.set([w[0], w[1], w[2], w[3]], i * 4);
  }
  const idx: number[] = [], rm = rowMarks();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!x) rm.mark(y, idx.length);
    if (map[y * W + x] === Tl.VD || hole[y * W + x] || y >= G28) continue;   // 208 고레벨 사냥터의 바닥은 hiland3d
    const a = y * (W + 1) + x, b = a + 1, c = a + W + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('splat', new THREE.BufferAttribute(spl, 4)); g.setAttribute('gcol', new THREE.BufferAttribute(gcl, 3)); g.setAttribute('pcol', new THREE.BufferAttribute(pcl, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const tl = new THREE.TextureLoader(), load = async (k: string) => {
    const u = GT[`../assets/ground/${k}.webp`]; const t = u ? await tl.loadAsync(u).catch(() => null) : null;
    const tx = t ?? new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; tx.needsUpdate = true; return tx;
  };
  const [tG, tS, tD] = await Promise.all(['grass3d', 'sand3d', 'dirt3d'].map(load));
  const U = { tG: { value: tG }, tS: { value: tS }, tD: { value: tD }, uT: { value: 0 }, uSnow: SNOW, uWet: WET, tShore: { value: shoreTex() }, skyK: { value: 1 } };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 });
  const dress = (s: THREE.WebGLProgramParametersWithUniforms) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 splat; attribute vec3 gcol; attribute vec3 pcol; varying vec3 vGc; varying vec3 vPc; varying vec4 vSp; varying vec2 vWp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSp = splat; vGc = gcol; vPc = pcol; vWp = position.xz;');
    // 회색 그림(모래·흙)은 평균 밝기로 나눠 무늬만 쓰고 색은 칸 색으로, 풀은 그림 색 그대로 + 칸 색으로 어둡기만
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tG; uniform sampler2D tS; uniform sampler2D tD; uniform float uT; uniform float uSnow; uniform float uWet; uniform float skyK; varying vec3 vGc; varying vec3 vPc; varying vec4 vSp; varying vec2 vWp; float pud, wetK; vec2 rg;\n' + ANTI_TILE + PAVE + RIPPLE + shoreGL('vnz'))
      .replace('#include <map_fragment>', `
        vec2 q = vWp * .25;
        vec3 gG = aTile(tG, q) * 1.9 * (.92 + .16 * vnz(q * .15 + vec2(5.3, 1.7)));
        vec3 gS = aTile(tS, q * .8) / .32;
        vec3 gD = aTile(tD, q * .7) / .28;
        float rest = max(0., 1. - vSp.x - vSp.y - vSp.z - vSp.w);
        // 경계(v132): 비율에 바닥마다의 높낮이(풀 결·돌 줄눈·흙 알갱이)를 더해 높은 쪽이 이김 → 풀이 돌 틈으로 파고들고 흙이 돌 위로 번짐
        float soil = max(0., vSp.y + vSp.z + vSp.w); vec3 pv = rest > .004 ? pave(vWp) : vec3(1.), so = soil > .004 ? (gS * vSp.y + gD * (vSp.z + vSp.w)) / soil : vec3(1.); float nb = (vnz(vWp * 1.9 + 3.) * .5 + vnz(vWp * 5.3) * .3 + vnz(vWp * 15.) * .2 - .5) * 2.;
        vec3 wt = vec3(vSp.x, rest, soil), hh = wt + min(vec3(1.), wt * 6.) * vec3(nb * .34 + (gG.g / .17 - 1.) * .10, (pv.g - .8) * .55, -nb * .14 + (so.g - 1.) * .30); float top = max(hh.x, max(hh.y, hh.z)) - .16; vec3 bw = max(hh - top, 0.) * step(.004, wt); bw /= bw.x + bw.y + bw.z;
        vec3 cG = gG * vGc / max(vSp.x, .004), cP = pv * vPc / max(rest, .004), cS = so * max(vec3(0.), vColor.rgb - vGc - vPc) / max(soil, .004); float lip = smoothstep(-.34, 0., hh.x - max(hh.y, hh.z)) * (1. - bw.x) * step(.004, vSp.x); cP *= 1. - .32 * lip; cS *= 1. - .26 * lip;   // 풀 그늘
        diffuseColor.rgb *= cG * bw.x + cP * bw.y + cS * bw.z;`)
      .replace('#include <color_fragment>', `
        ${SNOWFIELD('vWp', '(1. - vSp.w)')}
        // 물가(v126): 물 밑은 자갈·진흙 바닥, 물가 둘레는 젖어 짙은 띠. 물면(water3d)과 같은 거리 그림을 읽음
        float sh = shoreAt(vWp) - .82 * clamp(texture2D(tShore, vWp / vec2(${W}., ${H}.)).g, 0., 1.), bedK = smoothstep(-.42, -.02, sh); if (bedK > 0.) { vec2 pq = vWp * 3.4 + .7 * vec2(vnz(vWp * 1.7), vnz(vWp * 1.7 + 20.)); vec2 ip = floor(pq), fp = fract(pq); float md = 9., id = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), o = .5 + .36 * (vec2(hnz(ip + g), hnz(ip + g + 47.)) * 2. - 1.); float l = length((g + o - fp) * vec2(1., 1.25)); if (l < md) { md = l; id = hnz(ip + g + 91.); } }
          float rr = .26 + .24 * fract(id * 13.), peb = smoothstep(rr, rr - .05, md) * step(.22, id), rim = smoothstep(rr + .10, rr, md) * (1. - peb) * step(.22, id); vec3 bed = mix(vec3(.105, .082, .055) * (.7 + .5 * gD.r), mix(mix(vec3(.13, .125, .12), vec3(.20, .165, .125), fract(id * 7.)), vec3(.22, .215, .205), step(.8, fract(id * 29.))) * (.55 + .65 * smoothstep(rr, .0, md)) * (.8 + .4 * vnz(vWp * 31.)), peb) * (1. - .4 * rim) * mix(1., .55, smoothstep(0., 1.2, sh)); diffuseColor.rgb = mix(diffuseColor.rgb * mix(1., .72, smoothstep(0., .5, bedK)), bed, smoothstep(.35, .95, bedK)); }
        // 젖은 땅: 돌·흙은 짙어지고 낮은 자리엔 물이 고임(풀밭엔 조금)
        wetK = uWet * (1. - vSp.w); pud = 0.; rg = vec2(0.); if (wetK > .01) { float hard = clamp(rest + vSp.y * .7 + vSp.z * .9, 0., 1.), lo = vnz(vWp * .42 + 3.7) * .62 + vnz(vWp * 1.3 + 9.1) * .28 + vnz(vWp * 4.1) * .10; pud = smoothstep(.58, mix(.70, .62, rest), lo + (wetK - 1.) * .3) * smoothstep(.55, .9, hard);
          diffuseColor.rgb *= mix(1., mix(.84, .55, hard), wetK); diffuseColor.rgb *= 1. - .55 * pud; diffuseColor.rgb *= 1. - .22 * smoothstep(.50, .59, lo + (wetK - 1.) * .3) * hard; if (pud > .01) rg = ripples(vWp, uT) * .26; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, .62, wetK), .1, pud);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (pud > .01) normal = normalize(normal + (viewMatrix * vec4(-rg.x, 0., -rg.y, 0.)).xyz * pud);')
      .replace('#include <opaque_fragment>', 'if (pud > .01) { outgoingLight += (totalSpecular / (1. + 5.5 * totalSpecular) - totalSpecular) * smoothstep(0., .12, pud); vec3 V = normalize(vViewPosition), rf = inverseTransformDirection(reflect(-V, normal), viewMatrix); float fr = .28 + .6 * pow(1. - max(dot(normal, V), 0.), 3.); vec3 sky = SKYC * (.40 + .62 * smoothstep(.15, .9, vnz(rf.xz / max(rf.y, .2) * 2.2 + vWp * .55 + uT * .03))) * skyK; outgoingLight = mix(outgoingLight, sky * mix(vec3(1.), diffuseColor.rgb / max(.02, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b))), mix(.85, .45, rest)), pud * fr * mix(.6, 1., rest)); }\n#include <opaque_fragment>');
  };
  mat.onBeforeCompile = dress; let bake: GroundBake | null = null, skin: THREE.Material | null = null;
  /** 가볍게(190): 같은 무늬를 구워 둔 그림으로. 구울 때는 빛·안개·젖음 없이 바탕색만 */
  const low = (on: boolean) => {
    if (on && !bake) { const bm = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }); bm.onBeforeCompile = s => { dress(s); s.uniforms.uWet = { value: 0 }; s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = diffuseColor.rgb;\n#include <opaque_fragment>'); }; bm.customProgramCacheKey = () => 'groundbake0'; bake = new GroundBake(g, bm); skin = bake.skin(WET); }
    (m as THREE.Mesh).material = on ? skin! : mat; m.renderOrder = on ? .1 : 0; };
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.frustumCulled = false; m.userData.rows = rm.done(idx.length); sc.add(m);
  return { low, bake: (r: THREE.WebGLRenderer, x: number, y: number) => { if (m.material !== mat) bake!.update(r, x, y, `${Math.round(SNOW.value * 5)}|${g.drawRange.start}`); }, mesh: m, tex: { tG: U.tG, tS: U.tS, tD: U.tD }, tick: (t: number, day = 1) => { U.uT.value = t; U.skyK.value = .25 + .75 * day; } };
}
