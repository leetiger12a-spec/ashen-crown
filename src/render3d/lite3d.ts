// 가벼운 무늬 계산(3D v156, 190): 돌·가죽·털 무늬의 잡음(n3)과 세포무늬(vor)를 점마다 해시 8~81번으로 계산하던 것을, 미리 채운 입체 그림 한 번 읽기로 바꿈.
// 같은 방식(칸 모서리 값 + 부드러운 사이값)이라 무늬의 크기·결은 같고 자리만 다름. 태블릿(Adreno 610)에서 표면 계산이 화면 한 장의 90%였음.
// 재질마다 손대지 않게, 장치에 셰이더를 넘기는 곳에서 #define LITE 를 넣고 그림은 늘 같은 자리(14·15)에 붙여 둠. 켜고 끄는 것은 화면을 새로 만들 때만.
import * as THREE from 'three';
const N = 32, NS = 2, NN = N * NS, V = 8, VS = 6, VN = V * VS;
const rnd = (i: number) => { let x = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
/** 32칸이 되풀이되는 잡음을 칸마다 두 점(64³)으로: 부드러운 사이값까지 미리 넣어 셰이더는 읽기만 함(칸 가운데 점은 두 모서리의 평균과 같음) */
export function noiseCube(): Uint8Array {
  const o = new Uint8Array(NN ** 3), sm = (f: number) => f * f * (3 - 2 * f), at = (x: number, y: number, z: number) => rnd((x % N) + (y % N) * N + (z % N) * N * N), mix = (a: number, b: number, f: number) => a + (b - a) * f;
  for (let z = 0; z < NN; z++) for (let y = 0; y < NN; y++) for (let x = 0; x < NN; x++) {
    const px = (x + .5) / NS, py = (y + .5) / NS, pz = (z + .5) / NS, i = Math.floor(px), j = Math.floor(py), k = Math.floor(pz), u = sm(px - i), v = sm(py - j), w = sm(pz - k), row = (b: number, c: number) => mix(at(i, b, c), at(i + 1, b, c), u);
    o[x + y * NN + z * NN * NN] = Math.floor(mix(mix(row(j, k), row(j + 1, k), v), mix(row(j, k + 1), row(j + 1, k + 1), v), w) * 255.99);
  }
  return o;
}
/** 가까운 점 둘까지의 거리: 8칸이 되풀이되는 48³(값/1.6) */
export function vorCube(): Uint8Array {
  const o = new Uint8Array(VN ** 3 * 2), w = (a: number) => (a + V) % V, pt = (x: number, y: number, z: number, k: number) => rnd(70001 + (w(x) + w(y) * V + w(z) * V * V) * 3 + k);
  for (let z = 0; z < VN; z++) for (let y = 0; y < VN; y++) for (let x = 0; x < VN; x++) {
    const px = (x + .5) / VS, py = (y + .5) / VS, pz = (z + .5) / VS, ix = Math.floor(px), iy = Math.floor(py), iz = Math.floor(pz); let a = 9, b = 9;
    for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = ix + i, Y = iy + j, Z = iz + k, d = (X + pt(X, Y, Z, 0) - px) ** 2 + (Y + pt(X, Y, Z, 1) - py) ** 2 + (Z + pt(X, Y, Z, 2) - pz) ** 2; if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    const q = (x + y * VN + z * VN * VN) * 2; o[q] = Math.min(255, Math.sqrt(a) / 1.6 * 255); o[q + 1] = Math.min(255, Math.sqrt(b) / 1.6 * 255);
  }
  return o;
}
/** 셰이더 글에 #define LITE 넣기(#version 줄 바로 다음) */
export const liteSource = (s: string) => /\btN3\b/.test(s) ? s.replace(/^(#version[^\n]*\n)?/, m => m + '#define LITE\n') : s;
export const LITE_GL = { n3: `uniform mediump sampler3D tN3; float n3(vec3 p) { return texture(tN3, p * ${1 / N}).r; }`, vor: `uniform mediump sampler3D tVor; vec2 vor(vec3 p) { return texture(tVor, p / ${V}.).rg * 1.6; }`,
  /** 평면 잡음(물·하늘·바깥 땅) */ n2: (n: string) => `uniform mediump sampler3D tN3; float ${n}(vec2 p) { return texture(tN3, vec3(p, .5) * ${1 / N}).r; }` };
export const LITE = { on: false, /** 기기 진단(prof3d)이 셰이더 글을 바꿔 보는 자리 */ probe: null as null | ((s: string) => string) };
/** 빛 계산만 낮은 정밀도로(자리 계산은 그대로). ?med 로 켜서 태블릿에서 얼룩이 없는지 봄 */
export const med = (s: string) => s.includes('struct PhysicalMaterial') && s.includes('PhysicalMaterial material;') ? s.replace('struct PhysicalMaterial', 'precision mediump float;\nstruct PhysicalMaterial').replace(/void main\(\)/, 'precision highp float;\nvoid main()').replace('PhysicalMaterial material;', 'precision mediump float;\nPhysicalMaterial material;') : s;
/** 진단: 셰이더에서 한 가지씩 빼 보기. 이름 → 바꾸기 */
export const PROBES: [string, (s: string) => string][] = [
  ['무늬 끔', s => s.replace(/return texture\(tN3,[^;]*;/g, 'return .5;').replace(/return texture\(tVor,[^;]*;/g, 'return vec2(.4, .7);')],
  ['요철 끔', s => s.replace(/normal = normalize\(normal - g[^;]*;/g, ';')],
  ['솎기 끔', s => s.replace(/\bdiscard;/g, ';')],
  ['정밀도 낮춤', s => s.includes('gl_Position') ? s : s.replace(/precision highp float;/g, 'precision mediump float;').replace(/^(\s*)uniform (float|vec|mat)/gm, '$1uniform highp $2').replace(/; uniform (float|vec|mat)/g, '; uniform highp $1')],
  ['빛만 낮춤', s => med(s)],
  ['넷 다', s => PROBES.slice(0, 4).reduce((a, [, f]) => f(a), s)],
];
/** 늘 붙여 두는 그림을 다시 붙임(장치 상태를 처음으로 돌린 뒤) */
export let bindLite = () => { };
export function installLite(r: THREE.WebGLRenderer) {
  const gl = r.getContext() as WebGL2RenderingContext; LITE.on = true; const md = /[?&]med\b/.test(globalThis.location?.search ?? '');
  const keep: [number, WebGLTexture][] = [];
  const mk = (d: Uint8Array, n: number, two: boolean, unit: number) => { const t = gl.createTexture()!; keep.push([unit, t]); r.state.activeTexture(gl.TEXTURE0 + unit); r.state.bindTexture(gl.TEXTURE_3D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage3D(gl.TEXTURE_3D, 0, two ? gl.RG8 : gl.R8, n, n, n, 0, two ? gl.RG : gl.RED, gl.UNSIGNED_BYTE, d);
    gl.generateMipmap(gl.TEXTURE_3D); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);   // 축소본: 먼 표면에서 그림을 듬성듬성 읽어 메모리가 막히던 것과 자글거림을 줄임
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, p, gl.REPEAT); };
  mk(noiseCube(), NN, false, 15); mk(vorCube(), VN, true, 14); bindLite = () => { for (const [u, t] of keep) { r.state.activeTexture(gl.TEXTURE0 + u); r.state.bindTexture(gl.TEXTURE_3D, t); } r.state.activeTexture(gl.TEXTURE0); }; bindLite();
  const src = gl.shaderSource.bind(gl), use = gl.useProgram.bind(gl), seen = new WeakSet<WebGLProgram>(); gl.shaderSource = (s, t) => src(s, liteSource(LITE.probe ? LITE.probe(t) : md ? med(t) : t));
  gl.useProgram = p => { use(p); if (!p || seen.has(p)) return; seen.add(p); for (const [n, u] of [['tN3', 15], ['tVor', 14]] as const) { const l = gl.getUniformLocation(p, n); if (l) gl.uniform1i(l, u); } };
}
