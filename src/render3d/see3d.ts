// 화면 다듬기 셰이더 조각(3D v58, 사용자 12-23 그래픽 4가지): 가리는 나무·벽 비춰 보기, 스스로 빛나는 몸은 가장자리만, 돌벽·바위산 무늬.
// 재질에 덧붙이는 방식이라 이미 붙은 onBeforeCompile(장비 색 등)이 있으면 그 뒤에 이어 붙임. 그림 파일 없음.
import * as THREE from 'three';
import { LITE_GL } from './lite3d.ts';

type Sh = THREE.WebGLProgramParametersWithUniforms;
/** 재질 셰이더에 조각을 이어 붙임 */
export function chain(m: THREE.Material, key: string, f: (s: Sh) => void) {
  const p = m.onBeforeCompile, k = m.customProgramCacheKey === THREE.Material.prototype.customProgramCacheKey ? p === THREE.Material.prototype.onBeforeCompile ? '' : p.toString() : m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { p.call(m, s, r); f(s); }; m.customProgramCacheKey = () => k + '|' + key; m.needsUpdate = true;
}

/** 비춰 보기: 주인공·대상 둘레 r(m) 안에서 카메라 쪽으로 gap(m) 넘게 앞에 있는 조각을 점무늬로 솎음(keep 만큼 남김). 투명 재질이 아니라 그리는 순서·그림자는 그대로 */
export const SEE = { r: 1.75, rTgt: 1.35, keep: .05, gap: .8 };
export const uSee = { value: [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)] }, tv = new THREE.Vector3();
/** 매 칸: 주인공(0)·대상(1)의 몸 가운데 자리. r = 0 이면 끔 */
export function seeAt(i: 0 | 1, cam: THREE.Camera, x: number, z: number, r: number) { cam.updateMatrixWorld(); tv.set(x, .95, z).applyMatrix4(cam.matrixWorldInverse); uSee.value[i].set(tv.x, tv.y, tv.z, r); }
export function seeThru<T extends THREE.Material>(m: T, gap = SEE.gap, tile = false): T {   // tile: 벽·기둥 한 칸을 통째로 판정(조각마다 재면 칸 가운데가 잘려 돌 속면이 삼각형으로 보였음)
  chain(m, 'see' + gap + tile, s => {
    s.uniforms.uSee = uSee;
    if (tile) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vSeeZ;').replace('#include <begin_vertex>', `#include <begin_vertex>
  vSeeZ = -(modelViewMatrix *
  #ifdef USE_INSTANCING
  instanceMatrix *
  #endif
  vec4(0., 0., 0., 1.) + viewMatrix * vec4(0., .95, 0., 0.)).z;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uSee[2];' + (tile ? '\nvarying float vSeeZ;' : '') + '\nfloat seeK = 0.;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
#ifndef NO_SEE
  { float k = 0.;
    for (int i = 0; i < 2; i++) { vec4 h = uSee[i]; if (h.w > 0.) { vec2 p = vViewPosition.xy / vViewPosition.z * h.z; seeK = max(seeK, 1. - smoothstep(h.w * .7, h.w * 1.1, length(p - h.xy))); } if (h.w > 0. && ${tile ? 'vSeeZ' : 'vViewPosition.z'} < -h.z - ${gap.toFixed(2)}) { vec2 p = vViewPosition.xy / vViewPosition.z * h.z; k = max(k, 1. - smoothstep(h.w * .6, h.w, length(p - h.xy))); } }
    if (k > 0.) { vec2 q = mod(floor(gl_FragCoord.xy), 4.), a = mod(q, 2.), b = floor(q / 2.); float d = (mod(a.x * 2. + a.y * 3., 4.) * 4. + mod(b.x * 2. + b.y * 3., 4.) + .5) / 16.; if (d < k * ${(1 - SEE.keep).toFixed(2)}) discard; } }
#endif`);
  }); m.userData.see = true;
  return m;
}

/** 스스로 빛나는 몬스터: 온몸을 같은 색으로 덮던 것 → 가장자리만 빛나고 안쪽은 제 그림이 보임. 값 0 이면 예전처럼 고르게(맞았을 때 번쩍임) */
export const RIM = { base: .06, edge: 1.5, pow: 2.4 };
export function rimGlow(mats: THREE.Material[]): { value: number } {
  const u = { value: 1 };
  for (const m of mats) chain(m, 'rim', s => {
    s.uniforms.uRim = u;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uRim;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  totalEmissiveRadiance *= mix(1., ${RIM.base.toFixed(2)} + ${RIM.edge.toFixed(2)} * pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), ${RIM.pow.toFixed(2)}), uRim);`);
  });
  return u;
}

export const NOISE = `
float h3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
#ifdef LITE
${LITE_GL.n3}
#else
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
#endif
`;
/** 가까운 점 둘까지의 거리(살갗 알갱이·갈라짐·날개 핏줄). NOISE 뒤에 붙임 */
export const VOR = `
#ifdef LITE
${LITE_GL.vor}
#else
vec2 vor(vec3 p) { vec3 i = floor(p), f = fract(p); float a = 9., b = 9.; for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 o = vec3(x, y, z), q = o + vec3(h3(i + o), h3(i + o + 17.3), h3(i + o + 41.7)) - f; float d = dot(q, q); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return sqrt(vec2(a, b)); }
#endif
`;
/** 높이 값 gH(m)로 표면을 울퉁불퉁하게(화면 미분, 그림 없이) */
export const BUMP = `#include <normal_fragment_maps>
  { vec2 gB = vec2(dFdx(gH), dFdy(gH)); vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1), ad = abs(dt) + 1e-12; vec3 g = sign(dt) * (gB.x * r1 + gB.y * r2) / ad; float sl = length(g), fc = smoothstep(.06, .35, abs(dot(normal, normalize(vViewPosition)))); normal = normalize(normal - g * fc / max(1., sl / 1.3)); }`;   // 비스듬한 면·모서리에서 기울기가 튀어 생기는 점선 잡티를 누름
/** 가까이 봐도 매끈한 요철(코드 몬스터): 높이 기울기 gD(화면 가로·세로 변화량)를 받아 가파른 곳을 눌러 모서리 점선 잡티를 없앰 */
export const CARVE = `#include <normal_fragment_maps>
  { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1), ad = abs(dt) + 1e-12; vec3 g = sign(dt) * (gD.x * r1 + gD.y * r2) / ad; float sl = length(g), fc = smoothstep(.08, .4, abs(dot(normal, normalize(vViewPosition)))); normal = normalize(normal - g * fc / max(1., sl / 1.1)); }`;
const WORLD = `#include <begin_vertex>
  { vec4 w = vec4(transformed, 1.); vec3 n = objectNormal;
  #ifdef USE_INSTANCING
    w = instanceMatrix * w; n = mat3(instanceMatrix) * n;
  #endif
    vSw = (modelMatrix * w).xyz; vSn = mat3(modelMatrix) * n; }`;

/** 쌓은 돌벽 무늬: 세계 좌표라 이웃한 벽끼리 줄눈이 이어짐. moss = 아래쪽 이끼 정도 */
export function masonry<T extends THREE.Material>(m: T, moss = .35): T {
  chain(m, 'mason' + moss, s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSw; varying vec3 vSn;').replace('#include <begin_vertex>', WORLD);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSw; varying vec3 vSn; float gH;' + NOISE)
      .replace('#include <map_fragment>', `
  { vec3 n = abs(normalize(vSn)); bool top = n.y > .7; vec2 q = top ? vSw.xz : n.x > n.z ? vSw.zy : vSw.xy; vec2 sz = top ? vec2(.5, .5) : vec2(.52, .29);
    q /= sz; float row = floor(q.y); q.x += .5 * mod(row, 2.) + (h3(vec3(row, 3., 7.)) - .5) * .3; vec2 id = vec2(floor(q.x), row), f = fract(q);
    vec2 e = min(f, 1. - f) * sz, aw = fwidth(q) * sz; float wd = .016 + max(aw.x, aw.y) * .7, j = smoothstep(wd * .4, wd * 1.3, min(e.x, e.y));
    float t = h3(vec3(id, top ? 5. : n.x > n.z ? 1. : 2.)), g = n3(vSw * 9.) * .6 + n3(vSw * 23.) * .4;
    vec3 c = diffuseColor.rgb * (.68 + t * .5) * (.72 + g * .56) * mix(vec3(1.), t > .5 ? vec3(1.06, 1., .92) : vec3(.94, .98, 1.05), .8);
    float ms = ${moss.toFixed(2)} * (1. - smoothstep(0., .9, vSw.y)) * smoothstep(.35, .65, n3(vSw * 2.3));
    c = mix(c, vec3(.13, .17, .07) * (.7 + g * .6), ms); diffuseColor.rgb = mix(c * .5, c, j); gH = j * .014 + g * .01 + t * .005 * j; }`)
      .replace('#include <normal_fragment_maps>', BUMP);
  });
  return m;
}

/** 기와지붕(네모뿔, 면이 x·z 축을 향함): 둥근 끝 기와를 줄마다 반 칸씩 어긋나게. 줄 아래쪽이 도톰해 그림자가 짐 */
export function tiles<T extends THREE.Material>(m: T): T {
  chain(m, 'tiles', s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSw; varying vec3 vSn;').replace('#include <begin_vertex>', WORLD);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSw; varying vec3 vSn; float gH;' + NOISE)
      .replace('#include <map_fragment>', `
#ifdef USE_COLOR
  diffuseColor.rgb *= vColor.rgb;   // 집마다 다른 지붕 색: 이끼까지 물들지 않게 무늬보다 먼저 곱함
#endif
  { vec3 fn = abs(cross(dFdx(vSw), dFdy(vSw))); vec2 q = vec2((fn.x > fn.z ? vSw.z : vSw.x) / .2, vSw.y / .125), aw = fwidth(q);
    float row = floor(q.y), v = fract(q.y); q.x += .5 * mod(row, 2.); float u = fract(q.x) - .5, lip = .30 * (1. - 4. * u * u);   // lip: 둥근 기와 끝(가운데가 아래로)
    float over = step(v, .30 - lip); if (over > .5) { row -= 1.; q.x += .5; u = fract(q.x) - .5; v += 1.; }   // 끝 사이로 아랫줄 기와가 보임
    float t = h3(vec3(floor(q.x), row, fn.x > fn.z ? 1. : 2.)), g = n3(vSw * 14.), fade = clamp(1.4 - max(aw.x, aw.y) * 1.6, 0., 1.);
    float edge = smoothstep(.0, .10 + aw.x, .5 - abs(u)), top = v - (.30 - lip), sh = mix(1., .55, over);
    vec3 c = diffuseColor.rgb * mix(1., (.70 + t * .62) * mix(.62, 1., edge) * sh * (1.12 - .3 * clamp(top, 0., 1.)), fade) * (.82 + g * .36) * mix(vec3(1.), vec3(.92, 1.02, 1.0), step(.8, t));
    float ms = smoothstep(.58, .74, n3(vSw * 1.7 + 5.)) * .45; diffuseColor.rgb = mix(c, vec3(.14, .17, .08) * (.7 + g * .6), ms); gH = (edge * .012 - clamp(top, 0., 1.) * .018 - over * .012) * fade; }`)
      .replace('#include <color_fragment>', '')
      .replace('#include <normal_fragment_maps>', BUMP);
  });
  return m;
}

/** 둥근 돌(축이 모양 가운데 y): flute > 0 이면 세로 골이 팬 기둥(골 수), 0 이면 둘러 쌓은 돌(분수). r = 둘레 돌 나누는 수 */
export function drum<T extends THREE.Material>(m: T, flute: number, r = 16, moss = .5): T {
  chain(m, `drum${flute}:${r}:${moss}`, s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSw; varying vec3 vSn; varying vec3 vLo;').replace('#include <begin_vertex>', WORLD + '\n  vLo = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSw; varying vec3 vSn; varying vec3 vLo; float gH;' + NOISE)
      .replace('#include <map_fragment>', `
  { bool top = normalize(vSn).y > .7; float rad = length(vLo.xz), an = atan(vLo.z, vLo.x) / 6.2831853, g = n3(vSw * 9.) * .6 + n3(vSw * 23.) * .4, wy = vSw.y;
    ${flute > 0 ? `float seg = wy / .52 + h3(vec3(floor(vSw.xz), 3.)) * .5, id = floor(seg), fs = fract(seg), aw = fwidth(seg), j = top ? 1. : smoothstep(.02, .05 + aw, min(fs, 1. - fs)), fl = top ? .5 : abs(cos(an * 3.14159265 * ${flute.toFixed(1)}));
    float t = h3(vec3(id, floor(vSw.xz))), rings = top ? .85 + .15 * smoothstep(.2, .8, n3(vSw * 6.)) : 1., cut = 1. - .38 * (1. - fl) * (top ? 0. : 1.), rel = fl * .02;`
    : `float row = top ? 9. : floor(wy / .2), q = an * ${r.toFixed(1)} + .5 * mod(row, 2.), id = floor(q), fq = fract(q), wd = 6.2831853 * rad / ${r.toFixed(1)}, e = min(fq, 1. - fq) * wd; if (!top) { float fy = fract(wy / .2); e = min(e, min(fy, 1. - fy) * .2); }
    float px = length(fwidth(vSw)) * .7, j = smoothstep(.006, .022 + px, e), t = h3(vec3(mod(id, ${r.toFixed(1)}), row, floor(vSw.x))), rings = 1., cut = 1., rel = 0.;`}
    vec3 c = diffuseColor.rgb * (.74 + t * .42) * (.74 + g * .52) * rings * cut * mix(vec3(1.05, 1., .93), vec3(.94, .98, 1.05), t);
    float ck = abs(n3(vSw * vec3(3.1, 2.2, 3.1) + 7.) - .5), crack = mix(.55, 1., smoothstep(.0, .022, ck)); c *= mix(1., crack, step(.45, n3(vSw * .9 + 3.)));
    float ms = ${moss.toFixed(2)} * (1. - smoothstep(0., .8, wy)) * smoothstep(.35, .65, n3(vSw * 2.3)); c = mix(c, vec3(.13, .17, .07) * (.7 + g * .6), ms);
    diffuseColor.rgb = mix(c * .5, c, j); gH = j * .012 + g * .008 + rel; }`)
      .replace('#include <normal_fragment_maps>', BUMP);
  });
  return m;
}

/** 집 벽: 아래는 막돌 기초, 위는 얼룩지고 군데군데 벗겨져 벽돌이 드러난 회벽 */
export function stucco<T extends THREE.Material>(m: T, base = .36): T {
  chain(m, 'stucco' + base, s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSw; varying vec3 vSn;').replace('#include <begin_vertex>', WORLD);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSw; varying vec3 vSn; float gH;' + NOISE)
      .replace('#include <map_fragment>', `
  { vec3 n = abs(normalize(vSn)); vec2 p = vec2(n.x > n.z ? vSw.z : vSw.x, vSw.y); float g = n3(vSw * 11.) * .55 + n3(vSw * 29.) * .45, big = n3(vSw * 1.9 + 3.), md = n3(vSw * 4.7 + 8.);
    float low = step(p.y, ${base.toFixed(2)}); vec2 sz = low > .5 ? vec2(.34, .18) : vec2(.21, .085), q = p / sz; float row = floor(q.y); q.x += .5 * mod(row, 2.) + low * (h3(vec3(row, 1., 4.)) - .5) * .4; vec2 f = fract(q), aw = fwidth(p);
    vec2 e = min(f, 1. - f) * sz; float j = smoothstep(.004, .02 + max(aw.x, aw.y), min(e.x, e.y)), t = h3(vec3(floor(q), low + 2.));
    vec3 stone = vec3(.33, .31, .28) * (.7 + t * .6) * (.7 + g * .6) * mix(.5, 1., j), brick = vec3(.36, .19, .12) * (.75 + t * .5) * (.75 + g * .5) * mix(.6, 1., j);
    vec3 wall = diffuseColor.rgb * (.80 + g * .22) * (.82 + big * .34); wall *= mix(.68, 1., smoothstep(${base.toFixed(2)}, ${(base + .45).toFixed(2)}, p.y + (md - .5) * .4)) * mix(1., .84, smoothstep(1.35, 1.7, p.y + (md - .5) * .2));   // 아래는 흙물, 처마 밑은 그늘때
    float peel = smoothstep(.655, .675, big * .62 + md * .38), rim = smoothstep(.625, .655, big * .62 + md * .38) - peel; wall = mix(wall * (1. - rim * .3), brick, peel);
    diffuseColor.rgb = mix(wall, stone, low); gH = mix((1. - peel) * .014 + peel * j * .006 + g * .003, j * .016 + g * .008, low); }`)
      .replace('#include <normal_fragment_maps>', BUMP);
  });
  return m;
}

/** 굴 천장 바위(위에서 본 면): 갈라진 덩어리 + 거친 결. 꼭짓점 색(벽에서 멀수록 어둠)은 그대로 곱해짐 */
export function cave<T extends THREE.Material>(m: T): T {
  chain(m, 'cave', s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSw; varying vec3 vSn;').replace('#include <begin_vertex>', WORLD);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSw; varying vec3 vSn; float gH;' + NOISE)
      .replace('#include <map_fragment>', `
  { vec2 p = vSw.xz * 1.3 + (vec2(n3(vSw * .9), n3(vSw * .9 + 17.)) - .5) * .9, ip = floor(p); float d1 = 9., d2 = 9., id = 0.;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 c = ip + vec2(float(i), float(j)); vec2 o = c + .5 + (vec2(h3(vec3(c, 1.)), h3(vec3(c, 2.))) - .5) * .8; float d = distance(p, o); if (d < d1) { d2 = d1; d1 = d; id = h3(vec3(c, 3.)); } else d2 = min(d2, d); }
    float e = d2 - d1, j = smoothstep(.02, .16, e), a = n3(vSw * 3.1), g = n3(vSw * 8.) * .6 + n3(vSw * 19.) * .4, rg = 1. - abs(a * 2. - 1.);
    diffuseColor.rgb *= (.55 + id * .6) * (.55 + g * .75) * mix(.38, 1., j) * (.8 + rg * .3); gH = smoothstep(0., .5, e) * .10 + a * .06 + g * .025; }`)
      .replace('#include <normal_fragment_maps>', BUMP);
  });
  return m;
}

/** 나무 들보: uv = (가로 자리, 길이 방향 자리 m). 길이를 따라 결·갈라짐, 끝은 어둡게 */
export function timbered<T extends THREE.Material>(m: T): T {
  chain(m, 'timber', s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSw; varying vec3 vSn; varying vec2 vGr;').replace('#include <begin_vertex>', WORLD + '\n  vGr = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSw; varying vec3 vSn; varying vec2 vGr; float gH;' + NOISE)
      .replace('#include <map_fragment>', `
  { float px = fwidth(vGr.x), fa = 1. - smoothstep(.004, .012, px), fb = 1. - smoothstep(.0025, .007, px), w = n3(vec3(vGr.x * 4., vGr.y * 1.3, 2.)) * 2., gr = n3(vec3(vGr.x * 46. + w * 4., vGr.y * 2.2, 5.)), kn = n3(vec3(vGr * vec2(9., 3.), 8.)), ck = smoothstep(.0, .05, abs(n3(vec3(vGr.x * 15., vGr.y * .8, 11.)) - .5));
    gr = mix(.5, gr, fa); ck = mix(.92, ck, fb);   // 결이 픽셀보다 촘촘하면(비스듬한 모서리) 무늬·요철을 옅게: 점선 잡티 방지
    diffuseColor.rgb *= (.62 + gr * .7) * (.75 + kn * .45) * mix(.45, 1., ck); gH = (gr * .004 * fa + ck * .004 * fb); }`)
      .replace('#include <normal_fragment_maps>', BUMP);
  });
  return m;
}

/** 바위산·숲 언덕(cliff3d): 줄무늬 대신 실사 흙돌 그림(terrain3d 의 tD)을 세 방향에서 비춰 두 크기로 겹치고, 그 밝기로 울퉁불퉁하게. kind = 1 바위, 0 풀 언덕 */
export function crag<T extends THREE.Material>(m: T, q: 'lo' | 'mid', tex: Record<string, { value: unknown }>): T {
  const tri = (k: string, sc: string, blur = '0.') => `(texture2D(${k}, vSw.zy * ${sc}, ${blur}).rgb * bw.x + texture2D(${k}, vSw.xz * ${sc}, ${blur}).rgb * bw.y + texture2D(${k}, vSw.xy * ${sc}, ${blur}).rgb * bw.z)`;
  chain(m, 'crag' + q, s => {
    Object.assign(s.uniforms, { tG: tex.tG, tD: tex.tD });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float kind; varying float vK; varying vec3 vSw; varying vec3 vSn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = kind; vSw = position; vSn = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tG; uniform sampler2D tD; varying float vK; varying vec3 vSw; varying vec3 vSn; float gH;' + NOISE)
      .replace('#include <map_fragment>', `
  { float low = vSw.y - .012; if (low < .012 + .13 * n3(vec3(vSw.xz * 2.1, 3.)) + .05 * n3(vec3(vSw.xz * vec2(19., 7.), 9.)) - .03) discard;   // 칸 모서리대로 뚝 끊기지 않게: 낮은 가장자리는 들쭉날쭉 땅 그물에 넘김
    vec3 nn = normalize(vSn), bw = pow(abs(nn), vec3(4.)); bw /= bw.x + bw.y + bw.z; vec3 lum = vec3(.3, .59, .11);
    float big = n3(vSw * .3 + 20.), md = n3(vSw * vec3(1.1, 1.6, 1.1)), f1 = dot(${tri('tD', '.34')}, lum) / .28, f2 = ${q === 'mid' ? `dot(${tri('tD', '.085')}, lum) / .28` : 'f1'};
    float r = clamp(f1 * .45 + f2 * .55, 0., 2.), soft = dot(${tri('tD', '.11', '3.5')}, lum) / .28;   // soft: 흐린 그림(고운 무늬까지 굴곡으로 쓰면 픽셀 잡티)
    vec3 fp = vSw * vec3(.75, 1.1, .75) + (big - .5) * 2.; float fa = 1. - abs(2. * n3(fp) - 1.), fb2 = 1. - abs(2. * n3(fp * 2.3 + 11.) - 1.), hole = smoothstep(.15, .6, 1. - fa * fa * .75 + (soft - 1.) * .3);
    vec3 stone = mix(vec3(.37, .34, .30), vec3(.30, .32, .34), big) * (.45 + r * .6) * mix(.62, 1., hole) * (.85 + md * .3);
    stone *= mix(vec3(.46, .42, .39), vec3(1.), smoothstep(.1, .8, vSw.y));   // 낮은 턱은 둘레 흙빛
    vec3 grass = texture2D(tG, vSw.xz * .25).rgb * 1.5 * mix(vec3(.72, .8, .55), vec3(.62, .70, .50), smoothstep(.05, .5, vSw.y)) * (.8 + big * .4);
    float ny = nn.y, steep = 1. - smoothstep(.70, .88, ny + (md - .5) * .25), moss = smoothstep(.52, .66, big * .6 + md * .4) * .75 * (1. - steep);
    diffuseColor.rgb = mix(mix(grass, stone, vK), mix(stone, grass, moss * vK), vK); diffuseColor.rgb = mix(diffuseColor.rgb, stone, steep) * mix(.88, 1., smoothstep(0., 1.2, vSw.y));
    gH = (soft * .10 - fa * fa * .13 - fb2 * .035) * max(vK, steep); }`)
      .replace('#include <normal_fragment_maps>', BUMP);
  });
  return m;
}
