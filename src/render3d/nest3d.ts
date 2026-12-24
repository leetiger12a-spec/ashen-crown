// 180 바르고스의 둥지: 용을 둘러싼 바위 더미, 먹이의 뼈, 알 셋(체력 40%에서 깨짐), 바닥의 불틈. 이 레이드 동안만 보임
import * as THREE from 'three';
import { Forge, type Mt, type W } from './knight3d.ts';
import { chip, vargosSkin, VSKIN } from './vargos3d.ts';
import { Sculpt } from './sculpt3d.ts';
import { EGGS } from '../data/vargos.ts';
import { hash } from '../world/map.ts';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), PI = Math.PI, W0: W = [['hips', 1]], r1 = (i: number, j = 0) => hash(i, j, 180);
const ROCK: Mt[] = [[0x75674f, .02, .9, 4], [0x5e5342, .02, .92, 4], [0x82725a, .02, .88, 4]], BONE: Mt = [0x8f7c5a, 0, .82, 6], EGG: Mt = [0xd8c4a4, .02, .6, 10], IN: Mt = [0x6a2c18, 0, .6, 6];
const strip = (g: THREE.BufferGeometry) => { g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); return g; };
/** 갈비뼈 무더기: 등뼈와 휜 갈비 */
function ribs(F: Forge, x: number, z: number, a: number, s: number) {
  const M = new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z), at = (X: number, Y: number, Z: number) => V(X * s, Y * s, Z * s).applyMatrix4(M);
  F.tube([at(0, .06, -1), at(0, .13, -.3), at(0, .12, .5), at(0, .03, 1.1)], u => (.05 + .02 * Math.sin(u * 70)) * s, BONE, W0, 40, 8);
  for (let i = 0; i < 7; i++) for (const k of [1, -1]) { if (r1(i, k + 60) < .16) continue; const z0 = -.75 + i * .25, h = .72 * Math.sin(PI * (.25 + i / 11)), w = .42 * Math.sin(PI * (.22 + i / 11)); F.tube([at(0, .12, z0), at(k * w * .75, h * .5, z0 + .03), at(k * w, h * .95, z0 + .1), at(k * w * .5, h * (1.32 - .3 * r1(i, k + 70)), z0 + .16)], u => .03 * s * (1 - .55 * u), BONE, W0, 14, 7); }
}
/** 뿔 달린 짐승 머리뼈: 눈구멍·콧구멍·광대를 파서 한 번 깎고 자리마다 옮겨 씀 */
let skG: THREE.BufferGeometry | undefined;
function skullOne() {
  if (skG) return skG; const F = new Forge(1), S = new Sculpt(), K: W = W0; S.add([0, .06, 0], [.15, .12, .17], .05, K); S.rod([V(0, .06, .1), V(0, .035, .28), V(0, .0, .46), V(0, -.02, .56)], u => .098 - .05 * u, .05, K, 10); S.add([0, -.02, .5], [.062, .035, .09], .03, K); S.rod([V(0, .15, .08), V(0, .115, .26), V(0, .075, .4)], () => .03, .04, K, 6);
  for (const k of [1, -1]) { S.rod([V(k * .13, .1, -.02), V(k * .155, .13, .1), V(k * .1, .14, .2)], () => .032, .025, K, 7); S.rod([V(k * .14, -.01, -.02), V(k * .165, .0, .12), V(k * .1, -.01, .27)], () => .026, .02, K, 7); S.cut([k * .135, .065, .115], [.05, .046, .056], .012); S.cut([k * .026, .035, .5], [.018, .03, .075], .008); S.cut([k * .12, -.05, -.06], [.05, .05, .07], .015); S.add([k * .11, .14, -.06], [.05, .05, .05], .03, K); S.groove([V(k * .03, .13, -.1), V(k * .02, .16, .02), V(k * .035, .13, .16)], () => .004, .012, 8); }
  F.L.push(S.mesh(.018, new THREE.Box3(V(-.24, -.14, -.24), V(.24, .26, .64)), BONE, p => ({ q: [0, 0], shade: .55 + .6 * Math.min(1, Math.max(0, (p.y + .1) * 4)) })));
  for (const k of [1, -1]) { F.tube([V(k * .11, .15, -.06), V(k * .3, .23, -.13), V(k * .43, .42, -.06), V(k * .4, .58, .08)], u => .044 * (1 - .92 * u) * (1 + .06 * Math.sin(u * 70)), [0x4a3e30, 0, .6, 3], W0, 26, 10); for (let i = 0; i < 6; i++) F.tube([V(k * (.062 - i * .0015), -.03, .28 + i * .035), V(k * .058, -.075, .285 + i * .035)], u => .013 * (1 - .6 * u), BONE, W0, 3, 6); }
  return skG = F.done();
}
function skullB(F: Forge, x: number, z: number, a: number, s: number) { F.L.push(skullOne().clone().applyMatrix4(new THREE.Matrix4().compose(V(x, .13 * s, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(.05, a, .22)), V(s, s, s)))); }
export function nestGeos() {
  const F = new Forge(1); let id = 40; const rough = (i: number, r: number) => { const c = chip(i, 13), c2 = chip(i + 300, 26); return (d: THREE.Vector3) => Math.min(c(d), c2(d) * 1.06) + (r > .5 ? .035 * Math.sin(d.x * 7 + i) * Math.sin(d.y * 9 + i * 2) * Math.cos(d.z * 8) : 0); }, rock = (x: number, z: number, r: number, h: number, lean = .5) => F.ball([x, h * .32, z], [r, h, r * (.8 + .4 * r1(id, 3))], ROCK[id % 3], W0, { rot: [lean * (r1(id, 1) - .5), r1(id, 2) * 6, lean * (r1(id, 4) - .5)], seg: r > .5 ? 28 : 13, f: rough(id++, r) });
  // 용 뒤와 옆의 바위 병풍: 가운데가 높음(원점 = 용)
  for (let i = 0; i < 17; i++) { const a = PI + (i / 16) * PI, w = 1 - Math.abs(i / 8 - 1), x = Math.cos(a) * 7.7, z = Math.sin(a) * 3.35 + 1.1; if (Math.abs(x) > 7.4) continue; rock(x + (r1(i, 5) - .5) * .5, z + (r1(i, 6) - .5) * .3, .85 + .5 * r1(i, 7), .75 + (i % 2 ? .35 : .95) * w + .4 * r1(i, 8), 1.1); rock(x * .95 + (r1(i, 25) - .5) * .9, z + .35, .5 + .25 * r1(i, 27), .45 + .35 * r1(i, 28), 1.3); for (let j = 0; j < 2; j++) rock(x * .9 + (r1(i, j + 10) - .5) * 1.1, z + .5 + .4 * r1(i, j + 12), .22 + .26 * r1(i, j + 14), .25 + .3 * r1(i, j + 16)); }
  for (const [x, z] of [[-7.1, 3.6], [7.2, 3.9], [-6.6, 6.0], [6.5, 6.3], [-4.9, 7.6], [5.1, 7.6]]) { rock(x, z, .62, .75); rock(x * .94, z + .55, .32, .35); rock(x * .97, z - .6, .27, .28); }
  ribs(F, 6.1, 4.1, -.7, 1.25); ribs(F, -6.0, 2.7, 2.2, .85); skullB(F, 4.6, 5.4, -.5, 1.5); skullB(F, -5.8, 5.6, .8, 1.15); skullB(F, 3.9, -.4, 1.1, 1);
  for (let i = 0; i < 16; i++) { const a = r1(i, 30) * PI * 2, d = 4.6 + r1(i, 31) * 2, x = Math.cos(a) * d * 1.05, z = 2.6 + Math.sin(a) * d * .72, b = r1(i, 32) * 6, L = .22 + .2 * r1(i, 33); const p = V(x - Math.cos(b) * L, .05, z - Math.sin(b) * L), q = V(x + Math.cos(b) * L, .06, z + Math.sin(b) * L); F.tube([p, p.clone().lerp(q, .5), q], u => .028 * (1 + .7 * Math.abs(u * 2 - 1) ** 5), BONE, W0, 8, 7); }
  // 알 둘레 자갈
  EGGS.forEach(([x, z], e) => { for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2 + e; rock(x + Math.cos(a) * .62, z + Math.sin(a) * .62, .15 + .1 * r1(i, e + 40), .16 + .08 * r1(i, e + 44)); } });
  const egg = (whole: boolean) => { const G = new Forge(1); EGGS.forEach(([x, z], e) => { const rot: [number, number, number] = [.16 * (r1(e, 50) - .5), e * 2, .22 * (r1(e, 51) - .5)]; if (whole) G.ball([x, .56, z], [.43, .62, .43], EGG, W0, { rot, seg: 34, f: d => 1 - .1 * Math.max(0, d.y) }); else { for (const [k, m] of [[1, EGG], [.94, IN]] as const) G.ball([x, .5, z], [.43 * k, .56 * k, .43 * k], m, W0, { rot: [PI + rot[0], rot[1], rot[2]], seg: 36, top: .56, f: d => 1 + (d.y < .25 ? .12 * Math.sin(Math.atan2(d.x, d.z) * 9 + e) * (.25 - d.y) : 0) }); for (let i = 0; i < 7; i++) { const a = i * .9 + e, d = .7 + .35 * r1(i, e + 55); G.ball([x + Math.cos(a) * d, .06, z + Math.sin(a) * d], [.16, .035, .13], EGG, W0, { rot: [.4 * (r1(i, 57) - .5), a, .4 * (r1(i, 58) - .5)], seg: 9, f: chip(80 + i) }); } } }); return strip(G.done()); };
  return { rocks: strip(F.done()), whole: egg(true), broken: egg(false) };
}
/** 바닥의 불틈: 용 발밑에서 뻗어 나간 들쭉날쭉한 금 */
function fissures() {
  const P: number[] = [], U: number[] = [], I: number[] = []; const line = (x: number, z: number, a: number, L: number, w: number, dep: number, id: number) => {
    let px = x, pz = z; const n = Math.round(L / .28), b = P.length / 3; for (let i = 0; i <= n; i++) { const t = i / n, q = w * (1 - t) ** .7 * (.7 + .6 * r1(i, id)), sx = -Math.sin(a) * q, sz = Math.cos(a) * q; P.push(px + sx, 0, pz + sz, px - sx, 0, pz - sz); U.push(0, t, 1, t); if (i < n) { const k = b + i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } if (dep && i === Math.round(n * (.35 + .3 * r1(id, 2)))) line(px, pz, a + (r1(id, 5) < .5 ? .8 : -.8), L * .45, w * .6, dep - 1, id * 7 + 1); a += (r1(i, id + 9) - .5) * 1.1; px += Math.cos(a) * .28; pz += Math.sin(a) * .28; } };
  for (let i = 0; i < 9; i++) { const a = -.25 + i / 8 * (PI + .5); line(Math.cos(a) * 1.7, Math.sin(a) * 1.5, a, 3 + 1.8 * r1(i, 90), .1, 2, i + 100); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
export class Nest3D {
  g = new THREE.Group(); private whole!: THREE.Mesh; private broken!: THREE.Mesh; private uK = { value: .5 };
  constructor(sc: THREE.Scene, uT: { value: number }) {
    const G = nestGeos(), m = new THREE.MeshStandardMaterial(), u = vargosSkin(m); u.uSk.value.setHex(VSKIN.skin).multiplyScalar(1.5); u.uBe.value.setHex(VSKIN.belly); u.uGl.value.setHex(VSKIN.glow); u.uLa.value = .55; u.uPt = uT;
    const mk = (g: THREE.BufferGeometry) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; this.g.add(o); return o; }; mk(G.rocks); this.whole = mk(G.whole); this.broken = mk(G.broken);
    const f = new THREE.Mesh(fissures(), new THREE.ShaderMaterial({ uniforms: { uT, uK: this.uK }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 vU; varying vec3 vP; void main() { vU = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uT, uK; varying vec2 vU; varying vec3 vP; void main() { float e = 1. - abs(vU.x * 2. - 1.), h = smoothstep(.25, .95, e), p = .75 + .25 * sin(uT * 2. + vP.x * 2.3 + vP.z * 3.1); vec3 c = mix(vec3(.05, .025, .012), mix(vec3(1., .22, .03), vec3(1., .72, .28), smoothstep(.65, 1., e)) * p * uK * 1.5, h * min(1., uK + .3)); gl_FragColor = vec4(c, smoothstep(0., .3, e)); }' }));
    f.position.y = .03; f.renderOrder = 1; this.g.add(f); this.g.visible = false; this.g.name = 'nest'; sc.add(this.g);
  }
  update(dt: number, x: number, z: number, ph: number) { this.g.visible = true; this.g.position.set(x, 0, z); this.whole.visible = ph < 2; this.broken.visible = ph >= 2; const k = [.45, .85, 1, 1.35][ph]; this.uK.value += (k - this.uK.value) * Math.min(1, dt * 2); }
}
