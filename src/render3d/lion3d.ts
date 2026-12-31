// 295 라이언 하트의 황금 영혼 사자: 포효하는 머리를 깎고(뼈·근육·주름) 갈기는 불길처럼 흐르는 가닥으로. 앞이 +z, 가운데가 두 눈 사이 뒤.
// aK: x 갈래(0 살갗 1 갈기 2 빛나는 눈 3 이빨 4 입속 5 코), y 갈기 뿌리 0 → 끝 1, z 가닥마다 다른 수
import * as THREE from 'three';
import { Sculpt } from './sculpt3d.ts';
type P3 = THREE.Vector3; const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), PI = Math.PI, sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, hash = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export function carveLion(h = .023) {
  const S = new Sculpt();
  // ── 머리뼈, 넓은 콧등, 도톰한 윗입술 두 쪽
  S.add([0, .1, -.04], [.29, .27, .33], .05); S.add([0, .24, .1], [.19, .1, .2], .06);
  S.rod([V(0, .235, .2), V(0, .19, .34), V(0, .125, .48), V(0, .085, .57)], u => .105 - .012 * u, .045, undefined, 8); S.add([0, .02, .42], [.135, .1, .16], .05); S.add([0, .1, .6], [.1, .034, .05], .012); S.add([0, .058, .612], [.058, .042, .045], .012);
  S.add([0, .02, .1], [.27, .2, .2], .08);
  for (const k of [1, -1]) {
    S.add([k * .078, -.02, .53], [.092, .082, .105], .022); S.add([k * .1, -.015, .42], [.1, .085, .12], .04);
    S.rod([V(k * .13, .0, .38), V(k * .22, .06, .24), V(k * .28, .11, .06)], u => .066 + .02 * u, .085, undefined, 7); S.add([k * .185, -.13, .08], [.085, .2, .15], .06); S.add([k * .15, -.03, .28], [.1, .1, .12], .06);   // 광대
    S.cut([k * .135, .185, .335], [.058, .034, .05], .016, [0, k * .6, k * .34]);                                          // 눈구멍
    S.rod([V(k * .035, .2, .37), V(k * .1, .245, .345), V(k * .19, .268, .25), V(k * .25, .25, .13)], u => .034 + .008 * Math.sin(u * PI) - .012 * u, .05, undefined, 9); S.add([k * .1, .3, .2], [.12, .08, .13], .07);   // 성난 눈썹뼈
    S.rod([V(k * .07, .13, .385), V(k * .135, .138, .36), V(k * .2, .17, .28)], u => .019 - .006 * u, .035, undefined, 7);          // 아래 눈꺼풀
    for (let i = 0; i < 3; i++) S.groove([V(k * .03, .165 - i * .035, .475 + i * .038), V(k * .085, .135 - i * .035, .455 + i * .035), V(k * .135, .075 - i * .03, .42 + i * .03)], () => .0085, .016, 7);   // 포효할 때 콧등 주름
    S.groove([V(k * .15, .03, .47), V(k * .185, -.03, .36), V(k * .2, -.08, .25)], () => .012, .025, 7);
    S.rod([V(k * .245, .0, .06), V(k * .215, -.17, .13), V(k * .165, -.31, .24), V(k * .1, -.395, .36), V(k * .03, -.425, .425)], u => .072 - .02 * u, .03, undefined, 11);   // 벌린 아래턱
    S.rod([V(k * .165, -.07, .36), V(k * .2, -.15, .26), V(k * .185, -.26, .25), V(k * .14, -.335, .315)], () => .026, .02, undefined, 9);   // 늘어난 입꼬리
    S.add([k * .27, .37, .03], [.1, .105, .045], .03, undefined, [-.25, k * .45, k * -.5]); S.cut([k * .285, .378, .078], [.06, .066, .034], .015, [-.25, k * .45, k * -.5]);   // 둥근 귀
  }
  S.add([0, -.435, .4], [.1, .062, .08], .03); S.groove([V(0, .06, .64), V(0, -.02, .64), V(0, -.09, .6)], () => .011, .014, 5); S.cut([0, -.21, .36], [.115, .1, .3], .03);
  const box = new THREE.Box3(V(-.46, -.56, -.42), V(.46, .52, .72)), inM = (p: P3) => sm(.17, .13, Math.abs(p.x)) * sm(-.05, -.1, p.y) * sm(-.42, -.36, p.y) * sm(.56, .46, p.z);
  const g0 = S.mesh(h, box, [0xffffff, 0, 1, 0], (p, n) => ({ shade: 1, q: [inM(p) * sm(.35, -.1, n.z), 0] }));
  const P: number[] = [], N: number[] = [], C: number[] = [], K: number[] = [], I: number[] = [], c = new THREE.Color(), put = (p: P3, n: P3, r: number, g: number, b: number, k: number, u: number, s: number) => { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); C.push(r, g, b); K.push(k, u, s); };
  const a = g0.attributes, p = V(0, 0, 0), n = V(0, 0, 0), FUR = new THREE.Color(0x8a4c14), PALE = new THREE.Color(0xc89a58), DEEP = new THREE.Color(0x2c1004);
  for (let i = 0; i < a.position.count; i++) {
    p.fromBufferAttribute(a.position, i); n.fromBufferAttribute(a.normal, i); const oc = a.aC.getX(i), ax = Math.abs(p.x), mz = sm(.36, .5, p.z) * sm(.1, .0, p.y), chin = sm(-.3, -.4, p.y), nose = sm(.565, .58, p.z) * sm(.142, .13, p.y) * sm(.018, .03, p.y - ax * .42) * sm(.112, .098, ax), eye = sm(.125, .06, Math.hypot(ax - .135, (p.y - .18) * 1.5, p.z - .35)), m = a.aQ.getX(i);
    c.copy(FUR).lerp(PALE, Math.min(1, .85 * mz + .7 * chin + .5 * sm(.045, .0, Math.abs(p.y - .125)) * sm(.05, .09, ax) * sm(.3, .36, p.z))).lerp(DEEP, Math.min(1, .95 * eye + .5 * sm(.02, .0, ax) * sm(.3, .2, p.z))).multiplyScalar(.12 + .88 * oc); if (nose > .01) c.lerp(new THREE.Color(0x1c0b08), nose); put(p, n, c.r, c.g, c.b, m > .4 ? 4 : 0, oc, 0);
  }
  for (let i = 0; i < g0.index!.count; i++) I.push(g0.index!.getX(i));
  const tube = (L: P3[], r: (u: number) => number, col: number, tip: number, k: number, seg = 6, sd = 6, flat = 1, s = 0, up?: P3) => {
    const cv = new THREE.CatmullRomCurve3(L), c0 = new THREE.Color(col), c1 = new THREE.Color(tip), b = P.length / 3; for (let i = 0; i <= seg; i++) { const u = i / seg, o = cv.getPoint(u), t = cv.getTangent(u), x = (up ?? V(0, 0, 1)).clone().cross(t).normalize(), y = t.clone().cross(x), q = r(u); for (let j = 0; j < sd; j++) { const w = j / sd * PI * 2, d = x.clone().multiplyScalar(Math.cos(w)).addScaledVector(y, Math.sin(w) * flat), nn = x.clone().multiplyScalar(Math.cos(w) * flat).addScaledVector(y, Math.sin(w)).normalize(); c.copy(c0).lerp(c1, u); put(o.clone().addScaledVector(d, q), nn, c.r, c.g, c.b, k, u, s); if (i < seg) { const e = b + i * sd + j, f = b + i * sd + (j + 1) % sd; I.push(e, f, e + sd, f, f + sd, e + sd); } } } };
  const ball = (o: P3, r: [number, number, number], col: number, k: number, sg = 10) => { const g = new THREE.SphereGeometry(1, sg, sg * .7 | 0), b = P.length / 3, q = g.attributes; c.set(col); for (let i = 0; i < q.position.count; i++) { n.fromBufferAttribute(q.normal, i); put(V(o.x + n.x * r[0], o.y + n.y * r[1], o.z + n.z * r[2]), V(n.x / r[0], n.y / r[1], n.z / r[2]).normalize(), c.r, c.g, c.b, k, 0, 0); } for (let i = 0; i < g.index!.count; i++) I.push(b + g.index!.getX(i)); };
  // ── 코, 눈, 혀, 이빨
  for (const k of [1, -1]) ball(V(k * .05, .083, .648), [.024, .015, .014], 0x040101, 5, 10); for (const k of [1, -1]) {
    ball(V(k * .134, .184, .322), [.036, .019, .028], 0xfff0b0, 2, 12); const T = (x: number, y: number, z: number, l: number, r: number, bk = .02) => tube([V(k * x, y, z), V(k * x * 1.02, y - l * .5, z + .012), V(k * x * .94, y - l, z - bk)], u => r * (1 - .92 * u ** 1.4), 0xe8d8b0, 0xfffbe8, 3, 5, 6);
    T(.083, -.075, .55, .165, .026); T(.066, -.38, .425, -.135, .022, .01); for (let i = 0; i < 3; i++) { T(.016 + i * .021, -.085, .592 - i * .006, .032, .0105, 0); T(.012 + i * .016, -.385, .465 - i * .005, -.03, .009, 0); } for (let i = 0; i < 3; i++) T(.112 + i * .012, -.085 - i * .008, .46 - i * .06, .06, .017, 0);
  }
  tube([V(0, -.3, .06), V(0, -.27, .2), V(0, -.31, .34), V(0, -.35, .42)], u => .068 * (1 - .45 * u * u), 0x7a2410, 0xb8442a, 4, 8, 10, .35);
  // ── 갈기: 얼굴 테두리의 짧은 털 → 뒤로 갈수록 길고 짙은 불길. 아래는 가슴 쪽으로 늘어짐
  const ROW: [n: number, rx: number, ry: number, z: number, len: number, w: number, back: number, col: number, tip: number][] = [[52, .22, .25, -.32, 1.0, .046, 1.5, 0x1e0a02, 0xc84c08], [64, .28, .32, -.22, .88, .042, 1.05, 0x2c1004, 0xe06a10], [72, .315, .345, -.12, .7, .036, .75, 0x4a2006, 0xf08a1c], [74, .325, .35, -.02, .5, .03, .5, 0x6a340c, 0xffac3c], [70, .315, .325, .07, .3, .022, .3, 0x8a5018, 0xffcc70]];
  ROW.forEach(([m, rx, ry, z, len, w, back, col, tip], ri) => { for (let i = 0; i < m; i++) {
    const s = ri * 97 + i, q = (i + .5 * (ri % 2) + .9 * (hash(s) - .5)) / m * PI * 2, sx = Math.sin(q), cy = Math.cos(q), low = sm(.2, -.9, cy), hi = sm(.1, .95, cy); if (ri > 3 && cy < -.7) continue; const lk = Math.floor(q * 5 + ri), o = V(sx * rx, .06 + cy * ry - .05 * low, z + .05 * (hash(s + 3) - .5)), l = len * (.6 + .3 * hash(s + 7) + .3 * hash(lk + 31)) * (1 + .3 * low + .12 * hi), d = V(sx, cy, -back * .6).normalize(), t = V(cy, -sx, 0), bend = (hash(lk + 5) - .5) * .7 - sx * .25 * (1 - low), ph = hash(lk + 9) * 6, wv = .05 + .05 * hash(s + 21);
    const e = (u: number) => o.clone().addScaledVector(d, l * u * (1 - .12 * u)).addScaledVector(t, l * (bend * u * u + wv * Math.sin(u * 7 + ph) * u)).add(V(0, l * (.38 - .3 * low) * u * u * u, -l * back * .2 * u * u + .03 * Math.sin(u * 6 + ph)));
    tube([0, .2, .4, .6, .8, 1].map(e), u => w * (.75 + .5 * hash(s + 5)) * Math.min(1, .55 + u * 1.6) * (1 - u ** 1.7) + .0015, col, tip, 1, 8, 3, .45, hash(s + 13), V(sx * .3, cy * .3, 1).normalize());
  } });
  // 이마를 덮고 뒤로 넘어가는 앞머리, 볼 옆 털
  for (let i = 0; i < 54; i++) { const s = 900 + i, q = (i / 53 - .5) * 2.7, top = Math.cos(q), o = V(Math.sin(q) * .262, .1 + top * .235, .2 - .13 * (1 - top) - .1 * hash(s) * top), l = .2 + .2 * hash(s + 1) + .12 * top, sd = Math.sin(q), wv = (hash(s + 2) - .5) * .1; tube([0, .25, .5, .75, 1].map(u => o.clone().add(V(sd * l * (.35 * u + .3 * u * u) + wv * Math.sin(u * 5), l * (.5 * top * Math.sin(u * 2.4) + .1 * u) + .012, -l * (.55 + .5 * top) * u))), u => .021 * (.7 + .6 * hash(s + 4)) * Math.min(1, .5 + u * 2) * (1 - u ** 1.8) + .001, 0x74400f, 0xf0a840, 1, 6, 3, .5, hash(s + 5), V(0, 1, .3).normalize()); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 3)); const hd: number[] = [], mn: number[] = []; for (let i = 0; i < I.length; i += 3) (K[I[i] * 3] === 1 ? mn : hd).push(I[i], I[i + 1], I[i + 2]); g.setIndex([...mn, ...hd]); return g;   // 갈기를 뒤 줄부터 먼저, 머리를 나중에: 비치는 끝이 뒤를 가리지 않게
}
/** 갈기가 불길처럼 뒤로 일렁임 */
export const LION_VS = `attribute vec3 color, aK; attribute float aA; uniform float uT; varying vec3 vC, vN, vE, vP, vK; varying float vA;
void main() { vec3 p = position; float u = aK.y; if (aK.x > .5 && aK.x < 1.5) { float a = uT * (4.5 + aK.z * 2.5) + aK.z * 40.; p += u * u * vec3(sin(a - u * 4.) * .075, cos(a * .83 - u * 3.) * .05 + .05 * (1. - aA), sin(a * .7) * .04); } p *= 1. + .01 * sin(uT * 31.) * step(aK.x, .5);
  vec4 w = modelViewMatrix * instanceMatrix * vec4(p, 1.); vC = color; vA = aA; vP = p; vK = aK; vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); vE = normalize(-w.xyz); gl_Position = projectionMatrix * w; }`;
export const LION_FS = `varying vec3 vC, vN, vE, vP, vK; varying float vA; uniform float uT;
float h3(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1)), f.x), f.y), f.z); }
void main() { vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float k = vK.x, u = vK.y, f = 1. - max(0., dot(n, vE)), ds = n3(vP * 7. + vec3(0., -uT * 1.6, 0.)) * .7 + n3(vP * 19.) * .3, al = 1.; vec3 c = vC;
  float key = max(0., dot(n, normalize(vec3(-.45, .75, .5)))), low = max(0., dot(n, normalize(vec3(.25, -.8, .5))));
  if (k < .5) { float fur = n3(vec3(vP.x * 95., vP.y * 38., vP.z * 26.)) * .6 + n3(vP * 60.) * .4; c *= (.16 + 1.75 * key * key) * (.6 + .75 * fur); c += vec3(1., .3, .04) * low * low * .3 + vec3(1., .6, .18) * pow(f, 3.) * 1.2 * u * u; al = .93; }
  else if (k < 1.5) { float st = .7 + .45 * n3(vec3(vK.z * 90., u * 3., 1.)); c *= (.3 + 1.1 * key) * st; c += vC * u * u * .7 + vec3(1., .5, .12) * pow(f, 2.4) * .3 * u; al = 1. - smoothstep(.45, 1., u) * .95; }
  else if (k < 2.5) { c = vec3(1.7, 1.35, .7) * (1. - .55 * pow(f, 1.5)); }
  else if (k < 3.5) { c *= .45 + .75 * key + .2 * low; }
  else if (k < 4.5) { c = vC * .35 + vec3(1., .3, .05) * (.1 + .55 * smoothstep(.38, .02, vP.z)) * (.7 + .3 * sin(uT * 17.)); }
  else { c = vC * (.5 + key) + vec3(1.) * pow(max(0., dot(reflect(-vE, n), normalize(vec3(-.35, .8, .5)))), 18.) * .5; }
  float e = vA * 1.25 - ds * .25 - (1. - vA) * .3 * u * step(.5, k); al *= smoothstep(0., .22, e); c += vec3(1., .55, .15) * (1. - smoothstep(.0, .5, e)) * .9; if (al < .015) discard; gl_FragColor = vec4(c, al);
#include <colorspace_fragment>
  gl_FragColor.rgb *= gl_FragColor.a; gl_FragColor.a *= k > .5 && k < 1.5 ? mix(1., .3, u) : 1.;
}`;
