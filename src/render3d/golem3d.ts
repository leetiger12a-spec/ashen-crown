// 골렘(3D v63, 코드로만 만든 첫 몬스터): 깎은 바위 덩어리를 뼈 하나씩에 단단히 묶어 한 몸(그리기 1번)으로 합침.
// 뼈 이름은 기사와 같아 "무거운 괴물" 동작(mob3d MOB_SETS.mut)을 옮겨 입힘. 골렘 몸을 빌려 쓰는 종(defs sh:'golem')은 돌 색·이끼·틈새 빛만 바꿈.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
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
interface Rock { b: string; c: THREE.Vector3; r: THREE.Vector3; q: THREE.Quaternion; g: THREE.BufferGeometry; glow: number }

/** 깎은 바위: 공을 고르게 퍼진 평면으로 빈틈없이 잘라 냄(둥근 곳이 안 남음). 법선은 잘린 면의 것. aE = 모서리에 가까운 정도(깨지고 닳아 밝음) */
function carve(seed: number, detail: number, cuts: number, depth: number) {
  const R = rnd(seed), g0 = new THREE.IcosahedronGeometry(1, detail); g0.deleteAttribute('uv'); g0.deleteAttribute('normal'); const g = mergeVertices(g0, 1e-3), P = g.attributes.position, N = new Float32Array(P.count * 3), E = new Float32Array(P.count);
  const spin = R() * 6.2832, pl = Array.from({ length: cuts }, (_, i) => { const n = new THREE.Vector3().setFromSphericalCoords(1, Math.acos(1 - 2 * (i + .5) / cuts), i * 2.39996 + spin); n.x += (R() - .5) * .75; n.y += (R() - .5) * .75; n.z += (R() - .5) * .75; return { n: n.normalize(), o: 1 - depth * (.3 + R() * .7) }; });
  const d = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    d.fromBufferAttribute(P, i).normalize(); let r = 1.06, r2 = 1.06; n.copy(d);
    for (const p of pl) { const k = d.dot(p.n); if (k <= 0) continue; const q = p.o / k; if (q < r) { r2 = r; r = q; n.copy(p.n); } else if (q < r2) r2 = q; }
    P.setXYZ(i, d.x * r, d.y * r, d.z * r); n.toArray(N, i * 3); E[i] = Math.max(0, 1 - (r2 - r) / .09);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aE', new THREE.BufferAttribute(E, 1)); return g;
}

function rocks(): Rock[] {
  const L: Rock[] = []; let seed = 7;
  const add = (b: string, c: number[], r: number[], o: { d?: number; cuts?: number; depth?: number; rot?: number[]; glow?: number } = {}) => {
    const g = carve(seed++, o.d ?? 3, o.cuts ?? 15, o.depth ?? .32), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...((o.rot ?? [0, 0, 0]) as [number, number, number]))), C = new THREE.Vector3(...c), S = new THREE.Vector3(...r);
    g.applyMatrix4(new THREE.Matrix4().compose(C, q, S)); L.push({ b, c: C, r: S, q, g, glow: o.glow ?? 0 });
  };
  // 몸통
  add('hips', [0, .8, 0], [.31, .19, .25], { glow: .5 }); add('hips', [0, .68, .13], [.15, .17, .11], { d: 2 }); add('hips', [.2, .84, .15], [.13, .12, .1], { d: 2 }); add('hips', [-.21, .83, .14], [.12, .13, .1], { d: 2 });
  add('spine', [0, 1, .01], [.29, .19, .24], { glow: 1 }); add('spine', [.17, .98, .15], [.13, .11, .1], { d: 2 }); add('spine', [-.15, 1.02, .16], [.14, .1, .1], { d: 2 });
  add('chest', [0, 1.27, -.01], [.44, .27, .3], { d: 5, cuts: 16, glow: 1 }); add('chest', [.21, 1.31, .2], [.23, .19, .15], { d: 4, rot: [0, .25, .15], glow: .5 }); add('chest', [-.21, 1.3, .2], [.22, .2, .15], { d: 4, rot: [0, -.25, -.1], glow: .5 });
  add('chest', [.03, 1.42, -.22], [.37, .27, .21], { d: 4, cuts: 14, rot: [-.3, 0, .1] }); add('chest', [-.2, 1.58, -.2], [.16, .2, .13], { d: 2, rot: [-.4, 0, .35], cuts: 9, depth: .42 }); add('chest', [.17, 1.6, -.22], [.13, .22, .11], { d: 2, rot: [-.45, 0, -.25], cuts: 9, depth: .42 });
  add('chest', [0, 1.5, .02], [.27, .12, .2], { d: 2 });
  // 머리: 눌린 얼굴, 튀어나온 눈썹 바위, 턱, 빛나는 눈
  add('head', [0, 1.62, .15], [.17, .17, .18], { d: 3, cuts: 11 }); add('head', [0, 1.7, .27], [.18, .055, .085], { d: 2, rot: [.25, 0, .04], cuts: 9 }); add('head', [0, 1.525, .26], [.135, .075, .1], { d: 2, cuts: 9 }); add('head', [0, 1.62, .325], [.04, .06, .045], { d: 1, cuts: 7 });
  add('head', [EYE.x, EYE.y, EYE.z], [.036, .015, .02], { d: 2, rot: [0, 0, .32], cuts: 1, depth: .05, glow: 9 }); add('head', [-EYE.x, EYE.y, EYE.z], [.036, .015, .02], { d: 2, rot: [0, 0, -.32], cuts: 1, depth: .05, glow: 9 });
  for (const k of [1, -1]) {
    const s = k > 0 ? 'L' : 'R';
    // 어깨 바위(오른쪽이 조금 큼) + 위에 얹힌 판
    const w = k > 0 ? 1 : 1.12;
    add('uarm' + s, [k * .59, 1.47, 0], [.27 * w, .25 * w, .27 * w], { d: 4, cuts: 15 }); add('uarm' + s, [k * .66, 1.64, -.03], [.17 * w, .1, .17], { d: 2, rot: [.1, 0, -k * .4], cuts: 9 }); add('uarm' + s, [k * .62, 1.24, .01], [.155, .19, .16], { d: 3, glow: .6 });
    add('farm' + s, [k * .69, 1.03, 0], [.13, .13, .13], { d: 2, glow: .8 }); add('farm' + s, [k * .76, .85, .01], [.2, .23, .2], { d: 4, cuts: 14, rot: [0, 0, k * .28] }); add('farm' + s, [k * .9, .9, -.01], [.09, .19, .15], { d: 2, rot: [0, 0, k * .28], cuts: 9 });
    add('hand' + s, [k * .81, .65, .02], [.12, .1, .12], { d: 1, glow: .6 }); add('hand' + s, [k * .85, .5, .04], [.2, .17, .2], { d: 3, cuts: 12 });
    for (let i = 0; i < 3; i++) add('hand' + s, [k * (.75 + i * .1), .4, .17], [.055, .1, .075], { d: 1, rot: [.35, 0, 0], cuts: 7 }); add('hand' + s, [k * .68, .5, .14], [.06, .09, .07], { d: 1, rot: [.2, 0, k * .4], cuts: 7 });
    add('thigh' + s, [k * .25, .62, 0], [.19, .2, .2], { d: 3 }); add('shin' + s, [k * .28, .46, .01], [.13, .11, .13], { d: 1, glow: .6 }); add('shin' + s, [k * .3, .3, 0], [.2, .2, .21], { d: 3, cuts: 14 }); add('shin' + s, [k * .285, .45, .15], [.11, .1, .08], { d: 2, cuts: 9 });
    add('foot' + s, [k * .32, .11, .06], [.21, .115, .26], { d: 3 }); for (let i = 0; i < 3; i++) add('foot' + s, [k * (.2 + i * .115), .065, .28], [.062, .065, .085], { d: 1, cuts: 7 });
  }
  return L;
}

let G: THREE.BufferGeometry | null = null;
/** 몸 메시(한 번만 계산). aR = (이음매 그늘, 돌마다 밝기, 틈새 빛) */
export function golemGeo(): THREE.BufferGeometry {
  if (G) return G; const L = rocks(), ix = new Map(BONES.map((b, i) => [b[0], i])), v = new THREE.Vector3(), R = rnd(99);
  const inv = L.map(k => new THREE.Matrix4().compose(k.c, k.q, k.r).invert());
  for (const [n, k] of L.entries()) {
    const P = k.g.attributes.position, N = P.count, a = new Float32Array(N * 3), si = new Uint16Array(N * 4), sw = new Float32Array(N * 4), tone = .78 + R() * .44;
    for (let i = 0; i < N; i++) {
      let ao = 1; for (let j = 0; j < L.length; j++) { if (j === n || Math.max(L[j].r.x, L[j].r.y) < .09) continue; const d = v.fromBufferAttribute(P, i).applyMatrix4(inv[j]).length(); if (d < 1.4) ao *= .3 + .7 * Math.max(0, Math.min(1, (d - .85) / .55)); }   // 다른 바위에 가까울수록 어두움
      a.set([.46 + .54 * Math.max(0, ao), tone, k.glow], i * 3); si[i * 4] = ix.get(k.b)!; sw[i * 4] = 1;
    }
    k.g.setAttribute('aR', new THREE.BufferAttribute(a, 3)); k.g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); k.g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  }
  G = mergeGeometries(L.map(k => k.g))!; G.scale(SZ, SZ, SZ); for (const k of L) k.g.dispose(); return G;
}
/** 뼈대째 묶은 몸. 앞 +Z, 오른손 -X(기사 모델과 같음) */
export function golemBase(): THREE.Group {
  const root = new THREE.Group(), rig = new THREE.Object3D(); rig.name = 'rig'; root.add(rig);
  const B = new Map<string, THREE.Object3D>([['rig', rig]]), at = new Map<string, number[]>([['rig', [0, 0, 0]]]), bones: THREE.Bone[] = [];
  for (const [n, p, x, y, z] of BONES) { const b = new THREE.Bone(), q = at.get(p)!; b.name = n; b.position.set((x - q[0]) * SZ, (y - q[1]) * SZ, (z - q[2]) * SZ); B.get(p)!.add(b); B.set(n, b); at.set(n, [x, y, z]); bones.push(b); }
  const m = new THREE.SkinnedMesh(golemGeo(), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .92 })); m.name = 'golem'; rig.add(m); root.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bones)); return root;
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
export interface GolemSkin { stone: number; moss: number; mossK: number; glow: number }
const GREEN = 0x4c6a2a, SKIN: Record<string, Partial<GolemSkin>> = {
  golem: { stone: 0x7b776c, moss: GREEN, mossK: .85, glow: 0x7dff6a }, mossg: { mossK: 1, glow: 0xa8ff70 }, meadg: { mossK: .7 },
  yeti: { stone: 0x8a98a8, moss: 0xe8f0fa, mossK: 1.1, glow: 0x7fd0ff }, stgol: { stone: 0x5c6478, mossK: .1, glow: 0x6fa8ff }, vgiant: { stone: 0x4a4060, mossK: 0, glow: 0xb070ff },
  husk: { stone: 0x6e6460, mossK: 0, glow: 0xff6a30 }, reefg: { stone: 0x8a7468, moss: 0xc0584e, mossK: .5, glow: 0x5ae0d8 }, brgol: { mossK: .15, glow: 0xffc040 }, crgol: { mossK: .1, glow: 0xffd860 }, ashgnt: { moss: 0x9a948a, mossK: .7 },
};
/** 표에 없는 값: 돌은 defs 의 빛깔을 어둡게, 이끼 조금, 호박색 빛 */
export function skinOf(key: string, d: { col: string; tint?: number }): GolemSkin {
  const s = SKIN[key] ?? {}, base = new THREE.Color(d.tint ?? d.col).lerp(new THREE.Color(0x9a948a), .25).multiplyScalar(.5);
  return { stone: s.stone ?? base.getHex(), moss: s.moss ?? GREEN, mossK: s.mossK ?? .3, glow: s.glow ?? 0xffb050 };
}
export type GolemU = { uSt: { value: THREE.Color }; uMo: { value: THREE.Color }; uMk: { value: number }; uGl: { value: THREE.Color }; uGt: { value: number } };
/** 바위 살갗: 쉴 때 자리로 무늬를 그려 움직여도 무늬가 몸에 붙어 있음 */
export function golemSkin(m: THREE.MeshStandardMaterial): GolemU {
  const u: GolemU = { uSt: { value: new THREE.Color() }, uMo: { value: new THREE.Color() }, uMk: { value: 1 }, uGl: { value: new THREE.Color() }, uGt: { value: 0 } };
  chain(m, 'golem', s => {
    Object.assign(s.uniforms, u);
    const at = `vec3(${[EYE.x, EYE.y, EYE.z].map(v => (v * SZ).toFixed(4)).join(', ')})`;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aR; attribute float aE; varying float vE; varying vec3 vR; varying vec3 vLo; varying vec3 vLn;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vR = aR; vE = aE; vLo = position; vLn = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vE; varying vec3 vR; varying vec3 vLo; varying vec3 vLn; uniform vec3 uSt, uMo, uGl; uniform float uMk, uGt; float gH; vec3 gE;' + NOISE)
      .replace('#include <map_fragment>', `
  { vec3 p = vLo; const vec3 EYE_AT = ${at}; float px = length(fwidth(p)), fn = 1. - smoothstep(.004, .02, px), fb = 1. - smoothstep(.0012, .0035, px), fm = 1. - smoothstep(.003, .011, px);   // fn·fm·fb = 가까이서만 보이는 잔무늬와 잔굴곡(멀면 화소 크기로 자글거림)
    float a = n3(p * 3.2 + 4.), g = n3(p * 11.) * .55 + n3(p * 27.) * .45, gr = .5, pit = 0.; if (fn > 0.) { gr = mix(.5, n3(p * 95.) * .6 + n3(p * 210.) * .4, fn); pit = smoothstep(.70, .84, n3(p * 46. + 3.)) * fn; }
    float ck = abs(n3(p * 5.5 + 9.) - .5), cr = mix(1., smoothstep(.0, .02 + px * 7., ck), smoothstep(.5, .62, n3(p * 2.3 + 30.))), st = .5 + .5 * sin(p.y * 46. + a * 9.);
    float ed = smoothstep(.35, 1., vE + (g - .5) * .9);   // 닳은 모서리
    vec3 c = uSt * vR.y * (.8 + g * .75) * (.72 + gr * .56) * (.88 + st * .14) * mix(.5, 1., cr) * (1. - pit * .26) * (1.3 + .55 * smoothstep(.25, -.6, vLn.y));   // 아래쪽 면은 바닥에서 되비친 빛만큼 밝게
     c = mix(c, c * vec3(1.12, .98, .82), a); c = mix(c, c * 1.5 + .012, ed * .7);
    float up = vLn.y * .75 + (n3(p * 6.) - .5) * 1.1 + (g - .5) * .5, ms = min(smoothstep(.24, .58, up) * uMk, 1.);
    float mt = .5; if (ms > 0.) mt = n3(p * 60.) * .6 + n3(p * 24.) * .4; c = mix(c, uMo * (.45 + mt * 1.15), ms); c *= vR.x;
    float vein = 0., eye = step(5., vR.z); if (vR.z > 0.) { float vn = n3(p * 3.4 + 21.), vd = abs(vn - .5); vein = (1. - smoothstep(.0, .034, vd)) * (1. - smoothstep(.01, .022 + px, vd * px / max(fwidth(vn), 1e-5))) * smoothstep(.0, .5, vR.z) * (1. - ms) * (.4 + .6 * n3(p * 2. + 40.)); }   // 무늬가 평평한 곳에서 빛이 얼룩으로 번지지 않게 실제 폭으로도 자름
    vec3 e = (vec3(abs(p.x), p.yz) - EYE_AT) / vec3(1.25, 1., 1.); float ey = length(e.xy) * 30., halo = exp(-dot(e, e) * 420.) * (1. - eye);   // 눈: 속은 밝고 가장자리는 짙게, 둘레 돌에 빛이 번짐
    gE = uGl * (vein * min(vR.z, 1.) * .9 * (.75 + .25 * sin(uGt * 2.2 + p.y * 3.)) + halo * .2) + eye * mix(mix(uGl, vec3(1.), .3), uGl * .45, smoothstep(.0, .75, ey));
    diffuseColor.rgb *= c * (1. - eye * .95); gH = cr * .0035 * fm + (g - .5) * .012 * mix(.35, 1., fm) + (gr - .5) * .0045 * fb - pit * .005 * fb + ms * (mt - .5) * .014 * fm + st * .002 * fm - vein * .008 * fm; }`)
      .replace('#include <normal_fragment_maps>', BUMP).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += gE;');
  });
  return u;
}
