// 불빛 웅덩이·번짐(3D v62): 진짜 조명은 4개뿐이라 먼 가로등·횃불은 켜져 있어도 둘레가 캄캄했음.
// 붙박이 불빛마다 바닥에 옅은 빛 웅덩이를, 불꽃·등에는 번지는 빛을 더함. 띠마다 그리기 1~2번씩.
import * as THREE from 'three';
import type { Src } from './light3d';
import { bandOf } from './bands.ts';

/** 번지는 빛을 달 불빛인지: 불꽃이거나(횃불·화로) 높이 달린 등(가로등). 창·포털은 바닥 웅덩이만 */
export const hasHalo = (s: Src) => s.flick > 0 || s.h > 2.05;

/** 띠·밤 전용 여부로 묶음 */
export function groups(srcs: Src[]) {
  const by = new Map<string, Src[]>(); for (const s of srcs) { const k = bandOf(s.y) + (s.night ? 'n' : 'a'), l = by.get(k); if (l) l.push(s); else by.set(k, [s]); } return by;
}

const WARM = new THREE.Color(0xffc890);
const disc = `float d = length(vP) , f = max(0., 1. - d); f *= f;`;
export class Glow3D {
  private night = { value: 0 }; private t = { value: 0 };
  constructor(sc: THREE.Scene, props: Src[], deco: Src[]) {
    for (const [k, l] of groups([...props, ...deco])) {
      const u = { uK: k.endsWith('n') ? this.night : { value: 1 }, uT: this.t }, opt = { uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
      const p: number[] = [], q: number[] = [], c: number[] = [], ix: number[] = [], col = new THREE.Color();
      for (const s of l) { const b = p.length / 3, r = s.r * .55; col.setHex(s.c); if (s.flick && (s.c & 255) < 0x98) col.lerp(WARM, .55); col.multiplyScalar((s.flick ? .085 : .14) * s.a);   // 불꽃 색 그대로면 어두운 바닥에서 새빨갛게 보임
        for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { p.push(s.x + i * r, .035, s.y + j * r); q.push(i, j); c.push(col.r, col.g, col.b); } ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aP', new THREE.Float32BufferAttribute(q, 2)); g.setAttribute('aC', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix);
      const pool = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...opt, vertexShader: 'attribute vec2 aP; attribute vec3 aC; varying vec2 vP; varying vec3 vC; void main() { vP = aP; vC = aC; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `uniform float uK; varying vec2 vP; varying vec3 vC; void main() { ${disc} gl_FragColor = vec4(vC * f * uK, 1.); #include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`.replace('1.); #include', '1.);\n#include') }));
      pool.userData.band = bandOf(l[0].y); pool.renderOrder = 2; pool.name = 'pool'; sc.add(pool);
      const H = props.length ? l.filter(s => props.includes(s) && hasHalo(s)) : []; if (!H.length) continue;
      const hg = new THREE.InstancedBufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); hg.setIndex([0, 1, 2, 2, 1, 3]); hg.instanceCount = H.length;
      hg.setAttribute('aO', new THREE.InstancedBufferAttribute(new Float32Array(H.flatMap(s => [s.x, s.flick ? s.h - .2 : s.h + .07, s.y])), 3));
      hg.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(H.flatMap(s => col.setHex(s.c).multiplyScalar(.42).toArray())), 3)); hg.setAttribute('aF', new THREE.InstancedBufferAttribute(new Float32Array(H.map(s => s.flick)), 1));
      // 늘 카메라를 보는 판. 벽·기둥에 파묻히지 않게 카메라 쪽으로 .45m 당김
      const halo = new THREE.Mesh(hg, new THREE.ShaderMaterial({ ...opt, vertexShader: `attribute vec3 aO; attribute vec3 aC; attribute float aF; uniform float uT; varying vec2 vP; varying vec3 vC;
void main() { vP = position.xy; float f = 1. - aF * (.12 + .10 * sin(uT * 9. + aO.x * 5.) + .06 * sin(uT * 23. + aO.z * 7.)); vC = aC * f; vec4 v = modelViewMatrix * vec4(aO, 1.); v.xyz -= normalize(v.xyz) * .45; v.xy += position.xy * (aF > .5 ? .85 : .7); gl_Position = projectionMatrix * v; }`,
        fragmentShader: `uniform float uK; varying vec2 vP; varying vec3 vC; void main() { ${disc} f *= f;\ngl_FragColor = vec4(vC * f * uK, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
      halo.frustumCulled = false; halo.userData.band = bandOf(l[0].y); halo.renderOrder = 3; halo.name = 'halo'; sc.add(halo);
    }
  }
  update(time: number, night: number) { this.night.value = night; this.t.value = time; }
}
