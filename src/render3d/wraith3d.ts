// 망령(3D v68, 코드로 만든 몬스터 2호): 속이 빈 두건 로브 + 뼈 손. 다리는 없고 자락이 찢어지며 넋불로 사라짐.
// 뼈대는 코드 기사와 같아(KBONES) 마법 동작(mob3d MOB_SETS.mag)을 옮겨 입힘. 망령 몸을 빌려 쓰는 종(defs sh:'wraith')은 천 색과 넋불 색만 바꿈.
import * as THREE from 'three';
import { chain, NOISE, BUMP } from './see3d.ts';
import { Forge, J, rigOf, sm, bell, type Mt, type W } from './knight3d.ts';

/** 종류: 2 천, 5 어둠(두건·소매 속), 8 눈, 9 뼈, 10 쇠사슬 */
const ROBE: Mt = [0xffffff, 0, .92, 2], VOID: Mt = [0x020203, 0, 1, 5], EYE: Mt = [0xffffff, 0, .4, 8], BONE: Mt = [0xb8ac92, 0, .72, 9], IRON: Mt = [0x5a5c62, .6, .55, 10];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function body() {
  const F = new Forge(), H: W = [['head', 1]], HC: W = p => { const t = sm(1.68, 1.86, p.y); return [['head', t], ['chest', 1 - t]]; };
  // 두건: 앞이 깊게 열리고 챙이 나오며 끝은 뒤로 처짐. 안쪽은 어둠
  const hood = (s: number) => (u: number, v: number) => { const open = .82 * (1 - sm(.55, .9, v)) + .02, a = open + (Math.PI * 2 - open * 2) * u, y = 1.62 + v * .58 - sm(.8, 1, v) * .03, r = (.235 - .09 * sm(0, .35, v) + .022 * bell(v, .58, .2)) * Math.sqrt(Math.max(0, 1 - sm(.5, 1, v) * .9995)) * s, front = bell(Math.min(a, Math.PI * 2 - a), open, .5) * sm(.12, .45, v) * (1 - sm(.85, 1, v)), fold = 1 + .05 * Math.sin(a * 7) * (1 - v);
    return V(Math.sin(a) * r * fold, y, Math.cos(a) * r * fold * 1.12 + front * .07 - sm(.7, 1, v) * .1 + .01); };
  F.grid(hood(1), 28, 15, false, ROBE, HC, { q: u => [u * .6, 1], shade: (u, v) => .55 + .45 * sm(0, .1, Math.min(u, 1 - u)) + .1 * v }); F.grid((u, v) => hood(.92)(u, v * .8), 18, 7, false, VOID, HC);
  F.ball([0, 1.885, .0], [.108, .15, .1], VOID, H, { seg: 10 });
  for (const k of [1, -1]) F.ball([k * .042, 1.905, .112], [.021, .0115, .012], EYE, H, { seg: 8, rot: [0, 0, k * .32] });
  // 로브: 어깨 → 허리 → 넓게 퍼지며 뒤로 끌리는 자락(두 겹)
  const bw: W = p => { const c = sm(1.42, 1.62, p.y), h = 1 - sm(1.28, 1.46, p.y); return [['chest', c], ['hips', h], ['spine', Math.max(0, 1 - c - h)]]; };
  const robe = (s: number, len: number, ph: number) => (u: number, v: number) => { const a = (u - .5) * Math.PI * 2, y = 1.75 - v * len, d = sm(.28, 1, v), r = (.1 + .125 * sm(0, .09, v) - .07 * bell(v, .29, .13) + .19 * d * d + .03 * d) * s, fo = 1 + (.03 + .13 * d) * Math.sin(a * 9 + ph + v * 2.2) + .06 * d * Math.sin(a * 4 + ph * 2 - v * 3);
    return V(Math.sin(a) * r * fo * 1.05, y, Math.cos(a) * r * fo * .82 - v * v * .2); };
  F.grid(robe(1, 1.62, 0), 46, 20, false, ROBE, bw, { q: (u, v) => [u, 1 - v], sway: (_u, v) => .001 + sm(.3, 1, v), shade: (u, v) => 1 - .45 * bell(v, .29, .06) - .25 * sm(.3, 1, v) * (.5 - .5 * Math.sin((u - .5) * Math.PI * 18 + v * 2.2)) });
  F.grid((u, v) => robe(.72, 1.72, 2.4)(u, .35 + v * .65), 26, 10, false, ROBE, bw, { q: (u, v) => [u * .8 + 5, (1 - v) * .65], sway: (_u, v) => .001 + sm(-.08, 1, v) * 1.2, shade: () => .35 });
  // 어깨 덧옷(짧고 해짐): 팔을 들면 따라 올라감
  F.grid((u, v) => { const a = (u - .5) * Math.PI * 2, r = .13 + .235 * v ** .8 + .02 * Math.sin(a * 8) * v; return V(Math.sin(a) * r * 1.12, 1.81 - .1 * v - .3 * v ** 2.2, Math.cos(a) * r * (.62 + .08 * v) - .015); }, 36, 7, false, ROBE, p => { const t = .62 * sm(.14, .36, Math.abs(p.x)); return [['chest', 1 - t], ['uarm' + (p.x > 0 ? 'L' : 'R'), t]]; }, { q: (u, v) => [u * .9 + 9, 1 - v], sway: (_u, v) => .001 + v * v * .35, shade: (_u, v) => .7 + .3 * v });
  // 쇠사슬: 허리 한 바퀴 + 가슴을 가로지름 + 앞으로 늘어짐
  const link = (P: THREE.Vector3[], w: W, n: number) => { const c = new THREE.CatmullRomCurve3(P); for (let i = 0; i < n; i++) { const p = c.getPointAt((i + .5) / n), t = c.getTangentAt((i + .5) / n), o = p.clone().setY(0).normalize(), s = t.clone().cross(o).normalize(), e = i % 2 ? o : s, L = c.getLength() / n * .72; F.tube(Array.from({ length: 5 }, (_, k) => { const a = k / 5 * Math.PI * 2; return p.clone().addScaledVector(t, Math.cos(a) * L).addScaledVector(e, Math.sin(a) * L * .55); }), () => .006, IRON, w, 6, 3, true); } };
  link(Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - .5) * Math.PI * 2; return V(Math.sin(a) * .178, 1.272 + .012 * Math.cos(a), Math.cos(a) * .145 - .02); }), [['hips', .6], ['spine', .4]], 22);
  link([V(-.2, 1.70, .1), V(-.1, 1.6, .185), V(.03, 1.46, .185), V(.13, 1.33, .13)], bw, 9); link([V(.05, 1.27, .15), V(.06, 1.17, .17), V(.07, 1.05, .195)], [['hips', 1]], 5);
  for (const k of [1, -1]) {
    const s = k > 0 ? 'L' : 'R', ua = J['uarm' + s], fa = J['farm' + s], ha = J['hand' + s], d = ha.clone().sub(fa).normalize(), hw: W = [['hand' + s, 1]];
    // 소매: 손목에서 나팔처럼 벌어지고 아래로 늘어짐
    const path = new THREE.CatmullRomCurve3([ua.clone().add(V(-k * .05, .02, 0)), ua.clone().lerp(fa, .5), fa.clone(), fa.clone().lerp(ha, .55), ha.clone().addScaledVector(d, .03)]);
    const sw: W = p => { const e = sm(1.56, 1.39, p.y); return [['uarm' + s, 1 - e], ['farm' + s, e]]; };
    const sl = (q: number, end = 1) => (u: number, v0: number) => { const v = v0 * end, a = (u - .5) * Math.PI * 2, c = path.getPointAt(v), fl = sm(.5, 1, v), r = (.094 - .026 * sm(0, .35, v) + .062 * fl * fl) * q * Math.sqrt(sm(-.004, .2, v)) * (1 + .07 * Math.sin(a * 6 + v * 9) * (.3 + fl)), b = Math.max(0, Math.cos(a)); return V(c.x + Math.sin(a) * r, c.y - .14 * fl * fl * b, c.z - Math.cos(a) * r - .13 * fl * fl * b); };
    F.grid(sl(1), 20, 12, false, ROBE, sw, { q: (u, v) => [u * .45 + 3 * k, 1 - v], sway: (_u, v) => .001 + .25 * sm(.6, 1, v) }); F.grid((u, v) => sl(.9)(u, .5 + v * .43), 14, 5, false, VOID, sw);
    // 뼈 손: 팔뚝뼈 둘, 손바닥뼈, 길고 굽은 손가락
    for (const q of [1, -1]) F.tube([fa.clone().lerp(ha, .45).add(V(q * .012, 0, 0)), fa.clone().lerp(ha, .75).add(V(q * .016, 0, .004)), ha.clone().add(V(q * .011, 0, 0))], u => .0085 + .004 * bell(u, 1, .2), BONE, [['farm' + s, 1]], 3, 4);
    F.ball([ha.x, ha.y - .005, ha.z], [.024, .017, .017], BONE, hw, { seg: 8 });
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .019, a = ha.clone().add(V(x * .55, 0, 0)).addScaledVector(d, .008), kn = ha.clone().add(V(x, 0, .006)).addScaledVector(d, .082), L = [.88, 1, .96, .8][k > 0 ? i : 3 - i];
      F.tube([a, kn], u => .0062 + .003 * bell(u, 1, .25), BONE, hw, 2, 4); F.tube([kn, kn.clone().add(V(x * .35, 0, .012)).addScaledVector(d, .052 * L), kn.clone().add(V(x * .5, 0, .038)).addScaledVector(d, .092 * L), kn.clone().add(V(x * .55, 0, .082)).addScaledVector(d, .122 * L)], u => (.0076 + .0026 * (bell(u, .4, .07) + bell(u, .7, .06))) * (1 - .82 * sm(.72, 1, u)), BONE, hw, 8, 4); }
    F.tube([ha.clone().add(V(-k * .012, 0, .008)).addScaledVector(d, .015), ha.clone().add(V(-k * .04, 0, .03)).addScaledVector(d, .045), ha.clone().add(V(-k * .045, 0, .062)).addScaledVector(d, .08), ha.clone().add(V(-k * .034, 0, .092)).addScaledVector(d, .1)], u => (.0085 + .0022 * bell(u, .5, .08)) * (1 - .8 * sm(.7, 1, u)), BONE, hw, 6, 4);
  }
  return F.done();
}
let G: THREE.BufferGeometry | null = null;
export const wraithGeo = () => G ??= body();
export const wraithBase = () => rigOf(wraithGeo(), 'wraith');

/** 종마다 천 색과 넋불 색 */
export interface WraithSkin { cloth: number; glow: number }
const SKIN: Record<string, Partial<WraithSkin>> = {
  pilgr: { cloth: 0x74584c, glow: 0xff7040 }, mirage: { cloth: 0x94784c, glow: 0xfff0b0 }, wraith: { cloth: 0x232838, glow: 0x7fa0ff }, frost: { cloth: 0x2c4454, glow: 0x7fe4ff }, vwraith: { cloth: 0x2a1c3c, glow: 0xb060ff }, cinder: { cloth: 0x2c1812, glow: 0xff6a20 }, saltw: { cloth: 0x8a8c8c, glow: 0xd8f0ff }, emberw: { cloth: 0x3a2214, glow: 0xffa030 },
  dawnw: { cloth: 0x6a5234, glow: 0xffd890 }, sunw: { cloth: 0x7a6428, glow: 0xffe050 }, mistw: { cloth: 0x59636c, glow: 0xb8d0e8 }, ringw: { cloth: 0x3c4a68, glow: 0xa8c8ff }, driftw: { cloth: 0x2c4c44, glow: 0x80ffd0 }, crownw: { cloth: 0x3a3428, glow: 0xffc860 },
  rootw: { cloth: 0x2e2a1a, glow: 0x9ee060 }, thornw: { cloth: 0x1e3020, glow: 0xff5a70 }, galew: { cloth: 0x34444e, glow: 0x90e0e8 }, squallw: { cloth: 0x222c3c, glow: 0x5a8ae0 }, thunsh: { cloth: 0x26223a, glow: 0xe0d0ff }, clrsh: { cloth: 0x3c6078, glow: 0x90d8ff },
};
export function wraithOf(key: string, d: { col: string; tint?: number }): WraithSkin {
  const s = SKIN[key] ?? {}, c = new THREE.Color(d.tint ?? d.col), h = { h: 0, s: 0, l: 0 }; c.getHSL(h);
  return { cloth: s.cloth ?? new THREE.Color().setHSL(h.h, h.s * .45, .17).getHex(), glow: s.glow ?? new THREE.Color().setHSL(h.h, Math.min(1, h.s * 1.3), .68).getHex() };
}
export type WraithU = { uCl: { value: THREE.Color }; uGl: { value: THREE.Color }; uWt: { value: number }; uDie: { value: number } };
/** 재질: 낡은 천(올·얼룩·찢어진 자락), 자락 끝과 가장자리의 넋불, 눈, 뼈. uDie 0~1: 쓰러지면 넋불로 타서 사라짐 */
export function wraithSkin(m: THREE.MeshStandardMaterial): WraithU {
  const u: WraithU = { uCl: { value: new THREE.Color() }, uGl: { value: new THREE.Color() }, uWt: { value: 0 }, uDie: { value: 0 } };
  chain(m, 'wraith', s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC; attribute vec4 aM; attribute vec2 aQ; varying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; uniform float uWt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vC = aC; vM = aM; vQ = aQ; vLo = position;').replace('#include <skinning_vertex>', '#include <skinning_vertex>\n  if (aM.w > .002) transformed += aM.w * vec3(sin(uWt * 1.6 + position.y * 5. + position.x * 4.) * .06, sin(uWt * 1.1 + position.x * 9.) * .025, sin(uWt * 1.9 + position.y * 6. + position.x * 6.) * .07);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; uniform vec3 uCl, uGl; uniform float uWt, uDie; vec3 kE = vec3(0.); float gH, kMe, kRo, kRim = 0.;' + NOISE)
      .replace('#include <map_fragment>', `
  { vec3 p = vLo; float px = length(fwidth(p)), fn = 1. - smoothstep(.0015, .006, px), fm = 1. - smoothstep(.005, .018, px), k = floor(vM.z + .5); vec3 c = vC; kMe = vM.x; kRo = vM.y; gH = 0.;
    if (uDie > 0.) { float t = n3(p * 9.) * .6 + n3(p * 27.) * .4 - uDie * 1.15 + .12; if (t < 0.) discard; kE += uGl * smoothstep(.09, .0, t) * 1.6; }
    float a = n3(p * 6.), g = n3(p * 21.);
    if (k < 2.5) { c *= mix(vec3(dot(uCl, vec3(.3333))), uCl, .62) * 1.8; kRim = .36;
      if (vM.w > 0. && vQ.y < .46) { float x = vQ.x * 40., t = n3(vec3(x, 0., 3.)) * .55 + n3(vec3(x * 3.1, vQ.y * 16., 9.)) * .45, e = vQ.y - .34 * t * t; if (e < 0. || (vQ.y < .42 && n3(vec3(x * .8, vQ.y * 24., 5.)) > .83 + vQ.y * .2)) discard;
        float f = smoothstep(.30, .0, vQ.y); kE += uGl * (smoothstep(.03, .0, e) * .55 + f * f * .22 * (.6 + .4 * sin(uWt * 2.3 + x * .5 + vQ.y * 12.))); c *= mix(1., .45, f); }
      float w = sin(p.x * 760.) * sin(p.y * 760.) * (1. - smoothstep(.0005, .0013, px)); c *= .62 + a * .5 + (g - .5) * .3 + w * .1 * fn; c = mix(c, c * .45, smoothstep(.56, .74, a * .55 + n3(p * 11. + 40.) * .45)); gH = w * .0005 * fn + (g - .5) * .0025 * fm; if (!gl_FrontFacing) c *= .3; }
    else if (k > 5.5 && k < 8.5) { c = vec3(0.); kE += uGl * sqrt(uGl) * 1.15; }
    else if (k < 9.5 && k > 8.5) { c *= .55 + a * .5 + (g - .5) * .5; float cr = smoothstep(.02, .0, abs(n3(p * vec3(90., 26., 90.)) - .5)) * fm; c *= 1. - cr * .5; gH = (g - .5) * .002 * fm - cr * .001; }
    else if (k > 9.5) { float r = smoothstep(.4, .7, g); c = mix(c * (.7 + a * .5), vec3(.16, .07, .03), r * .7); kMe *= 1. - r * .7; kRo += r * .3; }
    diffuseColor.rgb *= c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = min(1., kRo);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kMe;').replace('#include <normal_fragment_maps>', BUMP)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += kE + uGl * kRim * pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.6) * .5;');
  });
  return u;
}
