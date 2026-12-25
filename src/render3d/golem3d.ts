// 골렘(3D v63, 코드로만 만든 첫 몬스터): 깎은 바위 덩어리를 뼈 하나씩에 단단히 묶어 한 몸(그리기 1번)으로 합침.
// 뼈 이름은 기사와 같아 "무거운 괴물" 동작(mob3d MOB_SETS.mut)을 옮겨 입힘. 골렘 몸을 빌려 쓰는 종(defs sh:'golem')은 돌 색·이끼·틈새 빛만 바꿈.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { flesh } from './flesh3d.ts';
import { chain, NOISE, BUMP } from './see3d.ts';

const EYE = { x: .078, y: 1.633, z: .298 };   // 눈 가운데(눈썹 바위 밑)
const SZ = 1.16;   // 기사(1.86m)보다 큰 몸
/** 뼈: [이름, 부모, 자리]. 쉴 때 회전이 없음(동작 옮기기가 방향 차이만 옮김) → 팔은 기사처럼 조금 벌려 늘어뜨린 자세 */
export const BONES: [string, string, number, number, number][] = [
  ['hips', 'rig', 0, .8, 0], ['spine', 'hips', 0, .95, 0], ['chest', 'spine', 0, 1.15, 0], ['head', 'chest', 0, 1.52, .1],
  ...(['L', 'R'] as const).flatMap(s => { const k = s === 'L' ? 1 : -1; return [
    ['uarm' + s, 'chest', k * .55, 1.44, 0], ['farm' + s, 'uarm' + s, k * .69, 1.03, 0], ['hand' + s, 'farm' + s, k * .81, .66, .02],
    ['thigh' + s, 'hips', k * .24, .75, 0], ['shin' + s, 'thigh' + s, k * .28, .45, .01], ['foot' + s, 'shin' + s, k * .31, .15, 0]] as [string, string, number, number, number][]; }),
];

const rnd = (s: number) => { let a = (s * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
interface Part { b: string; g: THREE.BufferGeometry; tone: number; glow: number; kind: number; rock?: { c: THREE.Vector3; r: THREE.Vector3; q: THREE.Quaternion } }
/** 3차 잡음(0~1) */
const hs = (x: number, y: number, z: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
const nz = (x: number, y: number, z: number) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), s = (t: number) => t * t * (3 - 2 * t), a = s(x - X), b = s(y - Y), c = s(z - Z), L = (p: number, q: number, t: number) => p + (q - p) * t; return L(L(L(hs(X, Y, Z), hs(X + 1, Y, Z), a), L(hs(X, Y + 1, Z), hs(X + 1, Y + 1, Z), a), b), L(L(hs(X, Y, Z + 1), hs(X + 1, Y, Z + 1), a), L(hs(X, Y + 1, Z + 1), hs(X + 1, Y + 1, Z + 1), a), b), c); };
const st = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
interface RockO { cuts?: number; depth?: number; rot?: number[]; glow?: number; box?: number; crack?: number; kind?: number; tone?: number; fine?: number; chips?: number; den?: number }
/** 깎은 바위: 큰 평면으로 자르고, 모서리와 꼭짓점을 잔 평면으로 깨고, 지층·잔굴곡·금을 파냄. aQ.x = 모서리에 가까운 정도(닳아 밝음), aC.x 의 첫 값은 금 속 그늘 */
function rock(seed: number, det: number, r: THREE.Vector3, o: RockO, lite: boolean) {
  const R = rnd(seed), g0 = new THREE.IcosahedronGeometry(1, det); g0.deleteAttribute('uv'); g0.deleteAttribute('normal'); const g = mergeVertices(g0, 1e-4), P = g.attributes.position, N = P.count, E = new Float32Array(N * 2), A = new Float32Array(N * 3), PN = new Float32Array(N * 3);
  const spin = R() * 6.2832, cuts = o.cuts ?? 14, dp = o.depth ?? .3, CAP = o.box ? 1.4 : 1.06, pl = Array.from({ length: cuts }, (_, i) => { const n = new THREE.Vector3().setFromSphericalCoords(1, Math.acos(1 - 2 * (i + .5) / cuts), i * 2.39996 + spin), w = o.box ? .05 : .75; if (o.box) n.set(+(i >> 1 === 0), +(i >> 1 === 1), +(i >> 1 === 2)).multiplyScalar(i & 1 ? 1 : -1); n.x += (R() - .5) * w; n.y += (R() - .5) * w; n.z += (R() - .5) * w; return { n: n.normalize(), o: o.box ? .72 : 1 - dp * (.3 + R() * .7) }; });
  const D = Array.from({ length: 260 }, (_, i) => new THREE.Vector3().setFromSphericalCoords(1, Math.acos(1 - 2 * (i + .5) / 260), i * 2.39996)), big = (d: THREE.Vector3) => { let q = CAP; for (const p of pl) { const k = d.dot(p.n); if (k > 0) q = Math.min(q, p.o / k); } return q; }, H = D.map(d => d.clone().multiplyScalar(big(d)));
  const chips = lite ? [] : Array.from({ length: o.chips ?? (o.box ? 9 : 13) }, () => { const n = new THREE.Vector3(R() - .5, R() - .5, R() - .5).normalize(); let h = 0; for (const x of H) h = Math.max(h, x.dot(n)); return { n, o: h * (.975 - .06 * R()) }; }), all = [...pl, ...chips], m = (r.x + r.y + r.z) / 3, off = R() * 90;
  const ck = Array.from({ length: lite ? 0 : o.crack ?? (m > .14 ? 3 : m > .08 ? 1 : 0) }, () => ({ n: new THREE.Vector3(R() - .5, (R() - .5) * .7, R() - .5).normalize(), o: (R() - .5) * m * .9, w: .0045 + .004 * R(), d: .014 + .016 * R() })), fine = o.fine ?? 1;
  const at = (d: THREE.Vector3) => { let q = CAP, q2 = CAP, n = d; for (const p of all) { const k = d.dot(p.n); if (k <= 0) continue; const x = p.o / k; if (x < q) { q2 = q; q = x; n = p.n; } else if (x < q2) q2 = x; } let dark = 1;
    if (!lite) { const x = d.x * q * r.x + off, y = d.y * q * r.y, z = d.z * q * r.z, w = nz(x * 7, y * 7, z * 7); let h = (.006 * (w - .5) + .0055 * (nz(x * 19, y * 19, z * 19) - .5) + .0036 * (nz(x * 46, y * 46, z * 46) - .5)) * fine; const ly = Math.sin(y * 74 + w * 9 + x * 5); h -= .0042 * st(.35, .8, ly) * st(.35, .6, nz(x * 3, y * 3 + 7, z * 3)) * fine;
      for (const c of ck) { const e = Math.abs((x - off) * c.n.x + y * c.n.y + z * c.n.z - c.o + .035 * (nz(x * 9, y * 9 + 3, z * 9) - .5) + .012 * (nz(x * 30, y * 30, z * 30) - .5)), k = st(c.w * 2.2, c.w * .3, e) * st(.3, .5, nz(x * 4 + 5, y * 4, z * 4)); h -= c.d * k * .8; dark *= 1 - .72 * k; } q += h / m; }
    return { q, n, e: Math.max(0, 1 - (q2 - (lite ? q : Math.min(q, q2))) / .07), dark }; };
  const d = new THREE.Vector3(); for (let i = 0; i < N; i++) { d.fromBufferAttribute(P, i).normalize(); const k = at(d); P.setXYZ(i, d.x * k.q, d.y * k.q, d.z * k.q); E[i * 2] = k.e; A[i * 3] = k.dark; k.n.toArray(PN, i * 3); }
  if (lite) g.setAttribute('normal', new THREE.BufferAttribute(PN, 3)); g.setAttribute('aQ', new THREE.BufferAttribute(E, 2)); g.setAttribute('aC', new THREE.BufferAttribute(A, 3)); return { g, at: (x: number, y: number, z: number) => { const v = new THREE.Vector3(x, y, z).normalize(); return v.multiplyScalar(at(v).q); } };
}
/** 관·가지·잎: 곡선을 따라 두른 껍질. flat 납작함. aQ.x = 뿌리 0 → 끝 1 */
function limb(P: THREE.Vector3[], r: (u: number) => number, n: number, rs: number, flat = 1) {
  const c = new THREE.CatmullRomCurve3(P), F = c.computeFrenetFrames(n, false), p: number[] = [], q: number[] = [], a: number[] = [], I: number[] = []; for (let j = 0; j <= n; j++) for (let i = 0; i < rs; i++) { const t = i / rs * Math.PI * 2, k = r(j / n), v = c.getPointAt(j / n).addScaledVector(F.normals[j], Math.cos(t) * k).addScaledVector(F.binormals[j], Math.sin(t) * k * flat); p.push(v.x, v.y, v.z); q.push(j / n, 0); a.push(1, 1, 1); }
  for (let j = 0; j < n; j++) for (let i = 0; i < rs; i++) { const A = j * rs + i, B = j * rs + (i + 1) % rs; I.push(A, B, A + rs, B, B + rs, A + rs); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(I); g.computeVertexNormals(); g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 2)); g.setAttribute('aC', new THREE.Float32BufferAttribute(a, 3)); return g;
}
/** 수정: 옆면이 납작한 육각 기둥, 끝은 비스듬히 뾰족 */
function shard(p: THREE.Vector3, d: THREE.Vector3, L: number, r: number, R: () => number) {
  const z = Math.abs(d.y) > .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), x = z.clone().cross(d).normalize(), y = d.clone().cross(x), w = Array.from({ length: 6 }, () => .8 + .4 * R()), ring = (t: number, k: number) => w.map((q, i) => p.clone().addScaledVector(d, L * t * (t > .5 ? 1 + .09 * Math.sin(i * 2.1) : 1)).addScaledVector(x, Math.cos(i * Math.PI / 3) * r * q * k).addScaledVector(y, Math.sin(i * Math.PI / 3) * r * q * k)), Q = [ring(0, .7), ring(.18, 1), ring(.72, .86)], tip = p.clone().addScaledVector(d, L).addScaledVector(x, r * .3 * (R() - .5)), T: [THREE.Vector3, number][] = [], h = [0, .18, .72];
  for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; for (let k = 0; k < 2; k++) T.push([Q[k][i], h[k]], [Q[k][j], h[k]], [Q[k + 1][i], h[k + 1]], [Q[k][j], h[k]], [Q[k + 1][j], h[k + 1]], [Q[k + 1][i], h[k + 1]]); T.push([Q[2][i], .72], [Q[2][j], .72], [tip, 1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T.flatMap(t => t[0].toArray()), 3)); g.setIndex(T.map((_, i) => i)); g.computeVertexNormals(); g.setAttribute('aQ', new THREE.Float32BufferAttribute(T.flatMap(t => [t[1], 0]), 2)); g.setAttribute('aC', new THREE.Float32BufferAttribute(T.flatMap(() => [1, 1, 1]), 3)); return g;
}
/** 등·어깨 장식(종마다 하나): 10 수정, 11 무너진 성벽, 12 산호, 13 바위 가시, 14 풀과 버섯 */
export const ORN = { crystal: 10, ruin: 11, coral: 12, spike: 13, grass: 14 } as const;
/** 골렘 몸. 바위마다 뼈 하나에 단단히 묶음. aM = (돌마다 밝기, 틈새 빛[3 새긴 글자, 9 눈], 종류), aC.x = 그늘. 구워 둠(flesh3d) */
export function carveGolem(lite: boolean): THREE.BufferGeometry {
  const L: Part[] = [], K = lite ? 12 : 29, T = rnd(99), V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z); let seed = 7;
  const add = (b: string, c: number[], r: number[], o: RockO = {}) => {
    const S = V(r[0], r[1], r[2]), C = V(c[0], c[1], c[2]), det = Math.max(lite ? 1 : 4, Math.round((r[0] + r[1] + r[2]) / 3 * K * (o.den ?? (o.kind ? .8 : 1)))), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...((o.rot ?? [0, 0, 0]) as [number, number, number]))), k = rock(seed++, det, S, o, lite), M = new THREE.Matrix4().compose(C, q, S);
    k.g.applyMatrix4(M); if (!lite) k.g.computeVertexNormals(); L.push({ b, g: k.g, tone: o.tone ?? .78 + T() * .44, glow: o.glow ?? 0, kind: o.kind ?? 0, rock: { c: C, r: S, q } }); return Object.assign((x: number, y: number, z: number) => k.at(x, y, z).applyMatrix4(M), { c: C });
  };
  const put = (b: string, g: THREE.BufferGeometry, glow: number, kind: number, tone = 1) => L.push({ b, g, tone, glow, kind });
  const rune = (b: string, at: ((x: number, y: number, z: number) => THREE.Vector3) & { c: THREE.Vector3 }, S: number[][][], sc: number, ax: 'z' | 'x' = 'z', sg = 1) => { for (const s of S) { const P: THREE.Vector3[] = []; for (let i = 0; i < s.length - 1; i++) for (let j = 0; j < 9; j++) { const t = j / 9, x = (s[i][0] + (s[i + 1][0] - s[i][0]) * t) * sc, y = (s[i][1] + (s[i + 1][1] - s[i][1]) * t) * sc; P.push(ax === 'z' ? at(x, y, 1) : at(sg, y, -x * sg)); } const e = s[s.length - 1]; P.push(ax === 'z' ? at(e[0] * sc, e[1] * sc, 1) : at(sg, e[1] * sc, -e[0] * sc * sg)); const inw = at.c.clone().sub(P[P.length >> 1]).normalize(), e2 = (u: number) => Math.sin((.08 + .84 * u) * Math.PI) ** .4; put(b, limb(P.map(p => p.clone().addScaledVector(inw, .0065)), u => .0125 * e2(u), lite ? 6 : 26, lite ? 4 : 8), 0, 0, .12); put(b, limb(P.map(p => p.clone().addScaledVector(inw, -.0062)), u => .0052 * e2(u), lite ? 6 : 26, lite ? 4 : 7), 3, 0); } };
  // ── 몸통: 골반, 배에 물린 돌, 갈라진 가슴판(새긴 글자), 등과 목덜미
  add('hips', [0, .8, 0], [.31, .19, .25], { glow: .5 }); add('hips', [0, .67, .15], [.12, .19, .085], { cuts: 11, rot: [-.1, 0, 0] }); add('hips', [.2, .82, .15], [.13, .13, .1]); add('hips', [-.21, .81, .14], [.12, .14, .1]); add('hips', [.02, .74, -.19], [.2, .18, .12]);
  add('spine', [0, 1, 0], [.28, .19, .22], { glow: 1 }); add('spine', [.115, .985, .17], [.105, .085, .08], { cuts: 10 }); add('spine', [-.11, 1.0, .175], [.11, .08, .08], { cuts: 10 }); add('spine', [.01, .9, .19], [.09, .07, .07], { cuts: 10 }); add('spine', [.25, 1.0, .05], [.09, .13, .13]); add('spine', [-.25, 1.01, .05], [.09, .12, .13]); add('spine', [0, 1.0, -.2], [.2, .16, .1]);
  add('chest', [0, 1.27, -.01], [.44, .27, .3], { cuts: 16, glow: 1 }); const pL = add('chest', [.205, 1.3, .2], [.235, .2, .155], { rot: [0, .25, .12], glow: .5, cuts: 12, crack: 2 }), pR = add('chest', [-.21, 1.3, .2], [.225, .205, .155], { rot: [0, -.25, -.1], glow: .5, cuts: 12, crack: 2 });
  add('chest', [0, 1.16, .27], [.09, .075, .06], { cuts: 9 }); add('chest', [0, 1.46, .2], [.1, .07, .08], { cuts: 9 }); add('chest', [.03, 1.42, -.22], [.37, .27, .21], { rot: [-.3, 0, .1] }); add('chest', [.31, 1.12, .06], [.12, .12, .16]); add('chest', [-.31, 1.13, .06], [.12, .12, .16]);
  add('chest', [0, 1.5, .02], [.28, .12, .2]); add('chest', [.27, 1.55, -.07], [.14, .1, .15], { rot: [0, .2, -.35] }); add('chest', [-.27, 1.55, -.07], [.14, .1, .15], { rot: [0, -.2, .35] });
  rune('chest', pL, [[[0, .5], [0, -.5]], [[0, .45], [.34, .16], [0, -.05]], [[0, -.05], [.32, -.42]]], .85); rune('chest', pR, [[[0, .5], [0, -.5]], [[-.3, .4], [0, .12], [.3, .4]], [[-.26, -.2], [.26, -.2]]], .85);
  // ── 머리: 넓은 머리돌, 화난 눈썹 두 장, 광대, 코 쐐기, 튀어나온 아래턱과 돌 이빨
  add('head', [0, 1.635, .12], [.178, .165, .17], { cuts: 12 }); add('head', [0, 1.745, .13], [.13, .07, .14], { cuts: 10 }); add('head', [0, 1.6, .225], [.115, .1, .06], { cuts: 9, tone: .55, crack: 0 });
  for (const k of [1, -1]) { add('head', [k * .086, 1.693, .272], [.112, .043, .075], { rot: [.18, k * .22, k * .3], cuts: 9 }); add('head', [k * .122, 1.575, .235], [.056, .07, .062], { rot: [0, k * .4, k * .2], cuts: 9 }); add('head', [k * .165, 1.63, .12], [.05, .11, .1], { cuts: 9 }); add('head', [k * EYE.x, EYE.y, EYE.z], [.036, .015, .02], { rot: [0, 0, k * .32], cuts: 1, depth: .05, glow: 9, crack: 0, fine: 0 }); add('head', [k * .148, 1.53, .19], [.055, .085, .08], { cuts: 9, rot: [.2, 0, -k * .15] }); }
  add('head', [0, 1.628, .312], [.031, .062, .042], { cuts: 8, rot: [-.18, 0, 0] }); add('head', [0, 1.497, .235], [.165, .074, .13], { box: 1, cuts: 6, rot: [-.1, 0, 0] }); add('head', [0, 1.455, .27], [.1, .05, .085], { cuts: 9 }); for (const [x, h] of [[-.092, .046], [-.05, .025], [.05, .026], [.092, .047]]) add('head', [x, 1.552 + h * .35, .322 - x * x * 3], [.0165, h, .017], { cuts: 7, crack: 0, tone: 1.3, rot: [.1, 0, -x] });
  for (const k of [1, -1]) {
    const s = k > 0 ? 'L' : 'R', w = k > 0 ? 1 : 1.12;
    // ── 팔: 어깨 바위와 얹힌 판 둘, 판을 두른 팔뚝(새긴 글자), 마디 있는 손가락
    add('uarm' + s, [k * .59, 1.47, 0], [.265 * w, .24 * w, .265 * w], { cuts: 15 }); add('uarm' + s, [k * .67, 1.64, -.02], [.18 * w, .085, .19], { rot: [.1, 0, -k * .4], cuts: 10 }); add('uarm' + s, [k * .8 , 1.5, .04], [.085, .15, .17], { rot: [0, 0, k * .12], cuts: 10 }); add('uarm' + s, [k * .62, 1.24, .01], [.15, .19, .155], { glow: .6 }); add('uarm' + s, [k * .66, 1.27, .13], [.09, .12, .07], { cuts: 9 });
    add('farm' + s, [k * .69, 1.03, 0], [.13, .13, .13], { glow: .8 }); const fr = add('farm' + s, [k * .76, .84, .01], [.19, .23, .195], { cuts: 14, rot: [0, 0, k * .28] }); add('farm' + s, [k * .9, .9, -.03], [.085, .2, .145], { rot: [0, 0, k * .28], cuts: 10 }); add('farm' + s, [k * .72, .97, .14], [.12, .1, .07], { rot: [-.2, 0, k * .2], cuts: 9 }); add('farm' + s, [k * .93, 1.08, -.05], [.045, .11, .06], { rot: [-.25, 0, -k * .2], cuts: 7, depth: .42 }); rune('farm' + s, fr, [[[-.12, .5], [-.12, -.4]], [[-.12, .45], [.28, .2], [-.12, 0]]], .7);
    add('hand' + s, [k * .81, .65, .02], [.12, .1, .12], { glow: .6 }); add('hand' + s, [k * .855, .525, .03], [.17, .125, .155], { cuts: 12 }); add('hand' + s, [k * .9, .57, .1], [.1, .07, .08], { cuts: 9 });
    for (let i = 0; i < 4; i++) { const x = k * (.735 + i * .079), l = [.92, 1.05, 1, .85][i]; add('hand' + s, [x, .44, .12], [.0455, .07 * l, .056], { rot: [.25, 0, 0], cuts: 9, crack: 0 }); add('hand' + s, [x + k * .003, .44 - .088 * l, .146], [.042, .064 * l, .052], { rot: [-.12, 0, 0], cuts: 8, crack: 0 }); add('hand' + s, [x + k * .003, .44 - .155 * l, .128], [.036, .052 * l, .044], { rot: [-.5, 0, 0], cuts: 7, crack: 0 }); } add('hand' + s, [k * .69, .53, .12], [.055, .075, .06], { rot: [.3, 0, k * .5], cuts: 9 }); add('hand' + s, [k * .665, .445, .165], [.04, .062, .043], { rot: [.1, 0, -k * .2], cuts: 8 });
    // ── 다리: 허벅지, 무릎판, 정강이판, 발가락 넷과 뒤꿈치
    add('thigh' + s, [k * .25, .62, 0], [.19, .2, .2]); add('thigh' + s, [k * .3, .63, .15], [.11, .14, .075], { cuts: 10 }); add('thigh' + s, [k * .4, .64, 0], [.07, .14, .13], { cuts: 9 }); add('shin' + s, [k * .28, .46, .01], [.13, .11, .13], { glow: .6 }); add('shin' + s, [k * .3, .3, 0], [.19, .2, .2], { cuts: 14 }); add('shin' + s, [k * .285, .465, .155], [.1, .09, .07], { cuts: 10 }); add('shin' + s, [k * .31, .3, .16], [.11, .13, .06], { cuts: 10 });
    add('foot' + s, [k * .32, .11, .05], [.2, .112, .23]); add('foot' + s, [k * .32, .08, -.13], [.13, .085, .1], { cuts: 9 }); for (let i = 0; i < 4; i++) add('foot' + s, [k * (.185 + i * .09), .062, .27 - .012 * Math.abs(i - 1)], [.047, .06, .08], { cuts: 8, crack: 0 });
    // ── 어깨 장식
    const S = 'uarm' + s, top = V(k * .66, 1.66, -.03); { const Q = rnd(31 + k); for (const [x, z, l, r, a] of [[.02, 0, .34, .052, .25], [.09, .06, .22, .04, .7], [-.07, .04, .24, .042, -.15], [.05, -.09, .27, .045, .4], [.15, -.03, .17, .034, 1.05], [-.03, -.1, .16, .032, -.1]]) put(S, shard(top.clone().add(V(k * x, -.03 - x * .5, z)), V(k * Math.sin(a), Math.cos(a), z * 3 + (Q() - .5) * .3).normalize(), l * (k < 0 ? 1.15 : 1), r, Q), 4, 10); }
    { const yw = k * -.4; for (const [x, z, h] of [[-.1, .12, .07], [.04, .12, .045], [.13, 0, .07], [.04, -.12, .06], [-.1, -.12, .035]]) add(S, [top.x + k * x * .95, top.y + .045 + h - x * .36, top.z + z], [.068, h + .035, .062], { box: 1, cuts: 6, rot: [0, .06, yw], kind: 11, crack: 1, tone: 1.18 }); add(S, [top.x + k * .01, top.y + .035, top.z], [.215, .05, .215], { box: 1, cuts: 6, rot: [0, 0, yw], kind: 11, tone: 1.05 }); }
    { const Q = rnd(53 + k), br = (p: THREE.Vector3, d: THREE.Vector3, l: number, r: number, n: number) => { const e = p.clone().addScaledVector(d, l), m = p.clone().lerp(e, .5).add(V((Q() - .5) * l * .3, 0, (Q() - .5) * l * .3)); put(S, limb([p, m, e], u => r * (1 - .35 * u) * (u > .94 ? .75 : 1), lite ? 2 : 6, lite ? 4 : 8), 0, 12, .8 + .3 * Q()); if (n > 0) for (let i = 0; i < (n > 1 ? 3 : 2); i++) br(e.clone().lerp(p, .06 + .25 * i * Q()), d.clone().add(V((Q() - .5) * 1.7, .25 * Q(), (Q() - .5) * 1.7)).normalize(), l * (.62 + .2 * Q()), r * .66, n - 1); else { const b = new THREE.SphereGeometry(r * .95, lite ? 5 : 8, lite ? 4 : 6); b.deleteAttribute('uv'); const c = b.attributes.position.count; b.setAttribute('aQ', new THREE.BufferAttribute(new Float32Array(c * 2).fill(1), 2)); b.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(c * 3).fill(1), 3)); b.translate(e.x, e.y, e.z); put(S, b, 0, 12); } }; for (const [x, z, a] of [[0, 0, .15], [.1, .05, .7], [-.06, -.08, -.2]]) br(top.clone().add(V(k * x, -.02 - x * .4, z)), V(k * Math.sin(a), Math.cos(a), z * 2).normalize(), .13, .026, 2); }
    for (const [x, z, h, a] of [[.02, .02, .2, .2], [.12, -.02, .16, .65], [-.07, -.06, .15, -.05], [.06, .12, .12, .4], [.05, -.13, .14, .4]]) add(S, [top.x + k * (x + Math.sin(a) * h * .55), top.y - .02 - x * .35 + Math.cos(a) * h * .55, top.z + z], [.055, h, .06], { cuts: 8, depth: .5, rot: [z * 2, 0, -k * a], kind: 13, crack: 1 });
    { const Q = rnd(71 + k); for (let i = 0; i < (lite ? 30 : 60); i++) { const a = Q() * 6.283, q = .16 * Math.sqrt(Q()), x = Math.cos(a) * q, z = Math.sin(a) * q, l = .06 + .085 * Q(), p = V(top.x + x, top.y + .035 - x * k * .4 - q * q * 1.6, top.z + z), t = V(x * 2.2 + (Q() - .5) * .8, 1.1, z * 2.2 + (Q() - .5) * .8).normalize(); put(S, limb([p, p.clone().addScaledVector(t, l * .55), p.clone().addScaledVector(t, l).add(V(t.x * l * .35, -l * .16, t.z * l * .35))], u => .0072 * (1 - .92 * u) * (1 + .5 * Math.sin(u * 3)), lite ? 2 : 5, 4, .25), 0, 14, .75 + .5 * Q()); }
      for (const [x, z, h, r] of [[.1, .1, .075, .042], [.145, .045, .05, .03], [.06, .145, .05, .027]]) { const p = V(top.x + k * x, top.y - .02 - x * .3, top.z + z), e = p.clone().add(V(k * .012, h, .01)); put(S, limb([p, p.clone().lerp(e, .5).add(V(.005, 0, 0)), e], u => r * .3 * (1.2 - .3 * u), lite ? 2 : 5, lite ? 5 : 10), 0, 14, 1.9); const c = limb([e.clone().add(V(0, -r * .28, 0)), e.clone().add(V(0, r * .1, 0)), e.clone().add(V(0, r * .62, 0))], u => r * (u < .12 ? .35 + u * 5.4 : Math.sqrt(Math.max(0, 1 - ((u - .12) / .88) ** 2))) + .0004, lite ? 4 : 12, lite ? 7 : 18); put(S, c, 0, 14, 1.35); } }
  }
  // ── 등 장식
  { const Q = rnd(17), B = V(.02, 1.62, -.3); for (const [x, y, l, r, a, t] of [[0, .02, .46, .062, .03, .5], [.13, -.03, .34, .05, .42, .55], [-.13, -.02, .37, .052, -.38, .5], [.07, .02, .28, .042, .22, .2], [-.07, .02, .25, .04, -.2, .22], [.2, -.1, .22, .038, .8, .6], [-.2, -.1, .24, .04, -.8, .6]]) put('chest', shard(B.clone().add(V(x, y, 0)), V(Math.sin(a), Math.cos(a), -t).normalize(), l, r, Q), 4, 10); }
  { const cp = limb([V(.13, 1.5, -.33), V(.15, 1.75, -.38), V(.175, 2.02, -.43)], u => .078 * (u < .06 || u > .985 ? .8 : 1), lite ? 6 : 30, lite ? 9 : 40); const P = cp.attributes.position, c = new THREE.LineCurve3(V(.13, 1.5, -.33), V(.175, 2.02, -.43)); if (!lite) for (let i = 0; i < P.count; i++) { const u = Math.floor(i / 40) / 30, a = c.getPointAt(u), k = 1 - .1 * Math.max(0, Math.cos((i % 40) / 40 * Math.PI * 24)) - (u > .9 ? .28 * hs(i % 40 >> 3, 2, 5) * (u - .9) * 10 : 0); P.setXYZ(i, a.x + (P.getX(i) - a.x) * k, P.getY(i) - (u > .9 ? .13 * hs(i % 40 >> 2, 7, 1) * (u - .9) * 10 : 0), a.z + (P.getZ(i) - a.z) * k); } cp.computeVertexNormals(); put('chest', cp, 0, 11, 1.25); add('chest', [.135, 1.53, -.335], [.13, .055, .13], { box: 1, cuts: 6, kind: 11, rot: [.15, 0, -.1], tone: 1.2 }); for (const [x, y, h] of [[-.16, 1.66, .13], [-.03, 1.7, .08], [-.28, 1.62, .07]]) add('chest', [x, y, -.31], [.072, h, .07], { box: 1, cuts: 6, kind: 11, rot: [.25, 0, .06], tone: 1.15 }); add('chest', [-.15, 1.56, -.3], [.24, .055, .1], { box: 1, cuts: 6, kind: 11, rot: [.25, 0, .06], tone: 1.05 }); }
  for (const kd of [13, 14, 12]) for (const [x, y, z, h, a] of [[0, 1.68, -.3, .26, 0], [.17, 1.62, -.27, .22, .3], [-.18, 1.61, -.27, .23, -.32], [.07, 1.47, -.4, .18, .12], [-.08, 1.44, -.41, .17, -.14]] as number[][]) if (kd === 13 || h < .24 && y > 1.6) add('chest', [x + Math.sin(a) * h * .4, y, z], [.09, h, .085], { cuts: 9, depth: .46, rot: [-.45, 0, -a], kind: kd === 13 ? 13 : 20 + kd - 10 });
  // 그늘: 다른 바위에 가까울수록 어두움. 장식 바위끼리는 서로 다른 종이라 재지 않음
  const ix = new Map(BONES.map((b, i) => [b[0], i])), v = new THREE.Vector3(), body = L.filter(k => k.rock && !k.kind && Math.max(k.rock.r.x, k.rock.r.y) >= .09).map(k => ({ k, m: new THREE.Matrix4().compose(k.rock!.c, k.rock!.q, k.rock!.r).invert(), R: Math.max(k.rock!.r.x, k.rock!.r.y, k.rock!.r.z) * 1.4 }));
  for (const k of L) {
    const P = k.g.attributes.position, N = P.count, C = k.g.attributes.aC, M = new Float32Array(N * 4), si = new Uint16Array(N * 4), sw = new Float32Array(N * 4); k.g.computeBoundingSphere(); const bs = k.g.boundingSphere!, near = body.filter(q => q.k !== k && q.k.rock!.c.distanceTo(bs.center) < q.R + bs.radius);
    for (let i = 0; i < N; i++) { let ao = 1; for (const q of near) { const d = v.fromBufferAttribute(P, i).applyMatrix4(q.m).length(); if (d < 1.4) ao *= .3 + .7 * Math.max(0, Math.min(1, (d - .85) / .55)); } C.setXYZ(i, C.getX(i) * (.46 + .54 * ao), 1, 1); M.set([Math.round(k.tone * 25) / 25, k.glow, k.kind, 0], i * 4); si[i * 4] = ix.get(k.b)!; sw[i * 4] = 1; }
    k.g.setAttribute('aM', new THREE.BufferAttribute(M, 4)); k.g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); k.g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); if (k.g.index && k.g.index.array instanceof Uint16Array) k.g.setIndex(Array.from(k.g.index.array)); k.g.boundingSphere = null;
  }
  const g = mergeGeometries(L.map(k => k.g))!; g.scale(SZ, SZ, SZ); for (const k of L) k.g.dispose(); return g;
}
export const golemGeo = (lite = false) => flesh('golem', lite);
/** 장식 하나만 남긴 몸(정점은 같이 쓰고 면 목록만 다름) */
const GO = new Map<string, THREE.BufferGeometry>();
export function golemGeoOf(orn: number, lite = false): THREE.BufferGeometry {
  const key = `${orn}${lite}`, c = GO.get(key); if (c) return c; const f = golemGeo(lite); if (!f.userData.full) return f; const g = new THREE.BufferGeometry(), z = f.attributes.aM, I = f.index!.array, out: number[] = [];
  for (let i = 0; i < I.length; i += 3) { const k = z.getZ(I[i]); if (k < 9.5 || k === orn || k === orn + 10) out.push(I[i], I[i + 1], I[i + 2]); }
  for (const [n, a] of Object.entries(f.attributes)) g.setAttribute(n, a); g.setIndex(out); GO.set(key, g); return g;
}
/** 뼈대째 묶은 몸. 앞 +Z, 오른손 -X(기사 모델과 같음) */
export function golemBase(): THREE.Group {
  const root = new THREE.Group(), rig = new THREE.Object3D(); rig.name = 'rig'; root.add(rig);
  const B = new Map<string, THREE.Object3D>([['rig', rig]]), at = new Map<string, number[]>([['rig', [0, 0, 0]]]), bones: THREE.Bone[] = [];
  for (const [n, p, x, y, z] of BONES) { const b = new THREE.Bone(), q = at.get(p)!; b.name = n; b.position.set((x - q[0]) * SZ, (y - q[1]) * SZ, (z - q[2]) * SZ); B.get(p)!.add(b); B.set(n, b); at.set(n, [x, y, z]); bones.push(b); }
  const m = new THREE.SkinnedMesh(golemGeo(true), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .92 })); m.name = 'golem'; rig.add(m); root.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bones)); return root;
}

/** 뼈마다 바깥쪽 끝점만 고름(n 방향): 가장 낮은 점은 늘 그중 하나라, 촘촘한 몸도 모든 정점을 재지 않음(v96, 받을 때 멈칫하던 원인) */
export function rim(g: THREE.BufferGeometry, use: (bone: number) => boolean, n: number) {
  const P = g.attributes.position.array, I = g.attributes.skinIndex, K = g.attributes.aM as THREE.BufferAttribute | undefined, L = new Map<number, { m: Float64Array; at: Int32Array }>(), D = Array.from({ length: n }, (_, i) => { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
  for (let i = 0; i < I.count; i++) { const b = I.getX(i); if (!use(b) || (K && K.getZ(i) > 9.5)) continue; let q = L.get(b); if (!q) L.set(b, q = { m: new Float64Array(n).fill(-1e9), at: new Int32Array(n) }); const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; for (let k = 0; k < n; k++) { const d = x * D[k][0] + y * D[k][1] + z * D[k][2]; if (d > q.m[k]) { q.m[k] = d; q.at[k] = i; } } }
  return [...new Set([...L.values()].flatMap(q => [...q.at]))];
}
/** 발 붙이기: 다리 비율이 기사와 달라 발이 묻히거나 뜸 → 칸마다 가장 낮은 발바닥이 땅(0)에 오게 엉덩이 높이를 고침. 쓰러짐은 몸 전체를 보고, 넘어지는 동안엔 묻힐 때만 올리다가 바닥에 닿는 때부터 딱 붙임 */
export function plant(base: THREE.Object3D, c: THREE.AnimationClip, die = false) {
  const t = c.tracks.find(k => k.name === 'hips.position'); if (!t) return c;
  const o = SkeletonUtils.clone(base), mx = new THREE.AnimationMixer(o); let m!: THREE.SkinnedMesh; o.traverse(k => { if ((k as THREE.SkinnedMesh).isSkinnedMesh) m = k as THREE.SkinnedMesh; });
  const feet = new Set(BONES.flatMap((b, i) => b[0].startsWith('foot') ? [i] : [])), ids = rim(m.geometry, i => die || feet.has(i), die ? 22 : 70); if (!ids.length) ids.push(...rim(m.geometry, () => true, 40));   // 발이 없는 로브(사제)는 자락 끝이 땅에
  mx.clipAction(c).play(); const v = new THREE.Vector3(), low: number[] = [], T = Array.from(t.times), n = T.length > 2 ? T : Array.from({ length: 25 }, (_, i) => c.duration * i / 24);
  for (const s of n) { mx.setTime(Math.min(s, c.duration - 1e-4)); o.updateMatrixWorld(true); let y = 9; for (const i of ids) y = Math.min(y, m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld).y); low.push(y); }
  if (T.length <= 2) { const d = Math.min(...low); for (let i = 1; i < t.values.length; i += 3) t.values[i] -= d; return c; }
  for (let i = 0; i < T.length; i++) t.values[i * 3 + 1] -= die ? Math.min(0, low[i]) + Math.max(0, low[i]) * THREE.MathUtils.smoothstep(i / T.length, .4, (c.userData.contact as number | undefined) ?? .7) : low[i]; return c;
}

/** 종마다 겉모습: 돌 색, 이끼(눈·산호) 색과 양, 틈새 빛 색 */
export interface GolemSkin { stone: number; moss: number; mossK: number; glow: number; orn: number }
const GREEN = 0x4c6a2a, { crystal, ruin, coral, spike, grass } = ORN, SKIN: Record<string, Partial<GolemSkin>> = {
  golem: { stone: 0x7b776c, moss: GREEN, mossK: .85, glow: 0x7dff6a, orn: grass }, mossg: { mossK: 1, glow: 0xa8ff70, orn: grass }, meadg: { mossK: .7, orn: grass }, reedg: { stone: 0x7c6a54, moss: 0xc89a48, mossK: 1.05, glow: 0xffb050, orn: grass },
  yeti: { stone: 0x8a98a8, moss: 0xe8f0fa, mossK: 1.1, glow: 0x7fd0ff, orn: crystal }, stgol: { stone: 0x5c6478, mossK: .1, glow: 0x6fa8ff, orn: crystal }, vgiant: { stone: 0x4a4060, mossK: 0, glow: 0xb070ff, orn: crystal },
  husk: { stone: 0x6e6460, mossK: 0, glow: 0xff6a30, orn: spike }, reefg: { stone: 0x8a7468, moss: 0xc0584e, mossK: .5, glow: 0x5ae0d8, orn: coral }, brgol: { mossK: .15, glow: 0xffc040, orn: ruin }, crgol: { mossK: .1, glow: 0xffd860, orn: ruin }, ashgnt: { moss: 0x9a948a, mossK: .7 },
  skygol: { orn: ruin }, clgol: { orn: crystal },
};
/** 표에 없는 값: 돌은 defs 의 빛깔을 어둡게, 이끼 조금, 호박색 빛 */
export function skinOf(key: string, d: { col: string; tint?: number }): GolemSkin {
  const s = SKIN[key] ?? {}, base = new THREE.Color(d.tint ?? d.col).lerp(new THREE.Color(0x9a948a), .25).multiplyScalar(.5);
  return { stone: s.stone ?? base.getHex(), moss: s.moss ?? GREEN, mossK: s.mossK ?? .3, glow: s.glow ?? 0xffb050, orn: s.orn ?? spike };
}
export type GolemU = { uSt: { value: THREE.Color }; uMo: { value: THREE.Color }; uMk: { value: number }; uGl: { value: THREE.Color }; uGt: { value: number } };
/** 바위 살갗: 쉴 때 자리로 무늬를 그려 움직여도 무늬가 몸에 붙어 있음 */
export function golemSkin(m: THREE.MeshStandardMaterial): GolemU {
  const u: GolemU = { uSt: { value: new THREE.Color() }, uMo: { value: new THREE.Color() }, uMk: { value: 1 }, uGl: { value: new THREE.Color() }, uGt: { value: 0 } };
  chain(m, 'golem', s => {
    Object.assign(s.uniforms, u);
    const at = `vec3(${[EYE.x, EYE.y, EYE.z].map(v => (v * SZ).toFixed(4)).join(', ')})`;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC; attribute vec4 aM; attribute vec2 aQ; varying float vE; varying float vK; varying vec3 vR; varying vec3 vLo; varying vec3 vLn;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vR = vec3(aC.x, aM.xy); vE = aQ.x; vK = aM.z; vLo = position; vLn = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vE; varying float vK; varying vec3 vR; varying vec3 vLo; varying vec3 vLn; uniform vec3 uSt, uMo, uGl; uniform float uMk, uGt; float gH, gK; vec3 gE;' + NOISE)
      .replace('#include <map_fragment>', `
  { vec3 p = vLo; const vec3 EYE_AT = ${at}; float px = length(fwidth(p)), fn = 1. - smoothstep(.004, .02, px), fb = 1. - smoothstep(.0012, .0035, px), fm = 1. - smoothstep(.003, .011, px);   // fn·fm·fb = 가까이서만 보이는 잔무늬와 잔굴곡(멀면 화소 크기로 자글거림)
    float a = n3(p * 3.2 + 4.), g = n3(p * 11.) * .55 + n3(p * 27.) * .45, gr = .5, pit = 0.; if (fn > 0.) { gr = mix(.5, n3(p * 95.) * .6 + n3(p * 210.) * .4, fn); pit = smoothstep(.70, .84, n3(p * 46. + 3.)) * fn; }
    float ck = abs(n3(p * 5.5 + 9.) - .5), cr = mix(1., smoothstep(.0, .02 + px * 7., ck), smoothstep(.5, .62, n3(p * 2.3 + 30.))), st = .5 + .5 * sin(p.y * 46. + a * 9.);
    float ed = smoothstep(.35, 1., vE + (g - .5) * .9);   // 닳은 모서리
    vec3 c = uSt * vR.y * (.8 + g * .75) * (.72 + gr * .56) * (.88 + st * .14) * mix(.5, 1., cr) * (1. - pit * .26) * (1.3 + .55 * smoothstep(.25, -.6, vLn.y));   // 아래쪽 면은 바닥에서 되비친 빛만큼 밝게
     c = mix(c, c * vec3(1.12, .98, .82), a); c = mix(c, c * 1.5 + .012, ed * .7);
    float up = vLn.y * .75 + (n3(p * 6.) - .5) * 1.1 + (g - .5) * .5, ms = min(smoothstep(.24, .58, up) * uMk, 1.);
    float mt = .5; if (ms > 0.) mt = n3(p * 60.) * .6 + n3(p * 24.) * .4; c = mix(c, uMo * (.45 + mt * 1.15), ms); c *= vR.x;
    float vein = 0., eye = step(5., vR.z), run = step(2.5, vR.z) * step(vR.z, 3.5), cry = step(3.5, vR.z) * step(vR.z, 4.5), veg = step(11.5, vK) * step(vK, 12.5) + step(13.5, vK) * step(vK, 14.5); if (vR.z > 0. && vR.z < 2.) { float vn = n3(p * 3.4 + 21.), vd = abs(vn - .5); vein = (1. - smoothstep(.0, .034, vd)) * (1. - smoothstep(.01, .022 + px, vd * px / max(fwidth(vn), 1e-5))) * smoothstep(.0, .5, vR.z) * (1. - ms) * (.4 + .6 * n3(p * 2. + 40.)); }   // 무늬가 평평한 곳에서 빛이 얼룩으로 번지지 않게 실제 폭으로도 자름
    vec3 e = (vec3(abs(p.x), p.yz) - EYE_AT) / vec3(1.25, 1., 1.); float ey = length(e.xy) * 30., halo = exp(-dot(e, e) * 420.) * (1. - eye);   // 눈: 속은 밝고 가장자리는 짙게, 둘레 돌에 빛이 번짐
    gE = uGl * (vein * min(vR.z, 1.) * .9 * (.75 + .25 * sin(uGt * 2.2 + p.y * 3.)) + halo * .2) + eye * mix(mix(uGl, vec3(1.), .3), uGl * .45, smoothstep(.0, .75, ey));
    if (veg > .5) c = (uMo * 1.7 + .012) * vR.y * (.35 + 1.15 * vE) * (.7 + g * .6); if (cry > .5) { float f = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); c = mix(uGl, vec3(1.), .25) * (.16 + .3 * vE) * (.75 + .5 * g); gE = uGl * (.05 + .3 * vE * vE + .5 * f * f * f + .14 * smoothstep(.55, .8, a)); } gE = mix(gE, uGl * (.85 + .25 * sin(uGt * 1.7 + p.y * 4.)), run);
    float so = max(cry, veg); diffuseColor.rgb *= c * (1. - eye * .95) * (1. - run * .8); gK = cry; gH = (1. - so) * .5 * (cr * .0035 * fm + (g - .5) * .012 * mix(.35, 1., fm) + (gr - .5) * .0045 * fb - pit * .005 * fb + ms * (mt - .5) * .014 * fm + st * .002 * fm - vein * .008 * fm); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .16, gK);').replace('#include <normal_fragment_maps>', BUMP).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += gE;');
  });
  return u;
}
