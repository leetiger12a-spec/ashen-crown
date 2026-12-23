// 실시간 3D 물면(배경 3): 물 칸 위에 따로 얹는 반투명 물면 1장. 잔물결(코드로 만든 물결 모양이 법선을 흔듦), 하늘색 반사(비스듬히 볼수록 강하게),
// 물가 거품, 해·불빛 반짝임(낮은 거칠기). 물 바닥(땅 그림)은 그대로 비쳐 보임. 물가에서 땅이 물면 위로 올라오며 자연스럽게 끊김. 그리기 1번.
import * as THREE from 'three';
import { map, W, H, Tl } from '../world/map.ts';
import { origWater } from './envmap.ts';

export const WATER_Y = -.035;   // 물면 높이(물 칸 땅은 -0.1, 물가 꼭짓점은 그 사이라 여기서 끊김)

/** 물 칸(다리 밑 포함)까지의 칸 거리(땅 0, 물 1~3) — 물가 거품·깊이 색 */
export function waterDepth() {
  const wet = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && (map[y * W + x] === Tl.WA || origWater(x, y));
  const d = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (wet(x, y)) d[y * W + x] = 3;
  for (let k = 1; k <= 2; k++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (d[y * W + x] <= k) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const xx = x + dx, yy = y + dy, n = xx >= 0 && yy >= 0 && xx < W && yy < H ? d[yy * W + xx] : 0;
      if (n === k - 1) { d[y * W + x] = k; break; }
    }
  }
  return { d, wet };
}

export class Water3D {
  private U = { uT: { value: 0 }, uSky: { value: new THREE.Color(0x8fb0d8) } };
  private mesh: THREE.Mesh | null = null;

  constructor(sc: THREE.Scene, q: 'lo' | 'mid') {
    const { d, wet } = waterDepth(), dep = (x: number, y: number) => (x >= 0 && y >= 0 && x < W && y < H ? d[y * W + x] : 0);
    const pos: number[] = [], deep: number[] = [], idx: number[] = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let near = false; for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) if (wet(x + dx, y + dy)) { near = true; break; }
      if (near && !wet(x, y) && (map[y * W + x] === Tl.DF || map[y * W + x] === Tl.ST)) continue;   // 돌바닥 물가는 돌 턱(wall3d kerb)에서 끊음
      if (!near) continue;   // 물 칸 + 둘레 1칸(물가 밑까지 이어지게)
      const b = pos.length / 3;
      for (const [vx, vy] of [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]]) {
        // 다리 밑(길이 물을 지나는 칸)은 땅 그물이 모래 높이 0 이라 물면을 다리 판 바로 아래(0.012)로 올려 물이 보이게
        const br = [[vx - 1, vy - 1], [vx, vy - 1], [vx - 1, vy], [vx, vy]].some(([tx, ty]) => tx >= 0 && ty >= 0 && tx < W && ty < H && map[ty * W + tx] === Tl.PA && origWater(tx, ty));
        pos.push(vx, br ? .012 : WATER_Y, vy); deep.push((dep(vx - 1, vy - 1) + dep(vx, vy - 1) + dep(vx - 1, vy) + dep(vx, vy)) / 12);
      }
      idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
    if (!idx.length) return;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('deep', new THREE.Float32BufferAttribute(deep, 1));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx);
    const mat = new THREE.MeshStandardMaterial({ color: 0x24506a, roughness: .07, metalness: 0, transparent: true, depthWrite: false });
    const oct = q === 'mid' ? 4 : 2, foam = q === 'mid';
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float deep; varying float vDeep; varying vec2 vWx;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDeep = deep; vWx = position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform float uT; uniform vec3 uSky; varying float vDeep; varying vec2 vWx;
        float wh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float wn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(wh(i), wh(i + vec2(1, 0)), f.x), mix(wh(i + vec2(0, 1)), wh(i + vec2(1, 1)), f.x), f.y); }
        float wave(vec2 p){ float h = 0., a = .5; vec2 dir = vec2(.8, .6);
          for (int i = 0; i < ${oct}; i++) { h += wn(p + dir * uT * (.35 + float(i) * .2)) * a; p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; dir = dir.yx * vec2(-1., 1.); }
          return h; }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec2 p = vWx * 1.7; float e = .06, h0 = wave(p);
            vec3 nW = normalize(vec3(-(wave(p + vec2(e, 0.)) - h0) / e * .22, 1., -(wave(p + vec2(0., e)) - h0) / e * .22));
            normal = normalize((viewMatrix * vec4(nW, 0.)).xyz); }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { float fr = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 3.);
            totalEmissiveRadiance += uSky * (.08 + fr * .55);
            float sh = clamp(vDeep, 0., 1.);
            diffuseColor.a = mix(.28, .82, smoothstep(0., .7, sh)) + fr * .15;
            ${foam ? `float fo = smoothstep(.42, .0, sh) * smoothstep(.45, .75, wn(vWx * 3. + vec2(uT * .4, -uT * .25)) + .25 * sin(uT * 1.7 + sh * 18.));
            totalEmissiveRadiance += vec3(fo * .55); diffuseColor.a = max(diffuseColor.a, fo * .9);` : ''} }`);
    };
    this.mesh = new THREE.Mesh(g, mat); this.mesh.renderOrder = 2; this.mesh.receiveShadow = true; sc.add(this.mesh);
  }

  /** sky: 반사에 쓸 하늘색(보통 안개·지평선색) */
  update(t: number, sky: THREE.Color, nightK: number) { this.U.uT.value = t; this.U.uSky.value.copy(sky).multiplyScalar(1 - nightK * .5); }
}
