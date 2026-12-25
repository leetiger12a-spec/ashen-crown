// 지도 띠(3D v58): 지도는 빈 줄로 나뉜 띠(지상·지하·장마다)가 남북으로 이어진 한 장이라, 가장자리에 서면 이웃 띠의 땅·던전 천장이 허공에 떠 보였음.
// 지금 있는 띠만 그리고, 바깥은 바로 아래 깐 땅(안개 속으로 사라짐)으로 채움. 멀리 있는 띠를 안 그려 그리는 면도 줄어듦.
import * as THREE from 'three';
import { map, W, H, Tl, G24, G27 } from '../world/map.ts';
import { SNOW, SNOWFIELD } from './zonelook.ts';

/** 빈 줄로 나뉜 띠 [첫 줄, 끝 줄 다음] */
export const BANDS: [number, number][] = (() => {
  const out: [number, number][] = []; let a = -1;
  for (let y = 0; y <= H; y++) { let on = false; if (y < H) for (let x = 0; x < W; x++) if (map[y * W + x] !== Tl.VD) { on = true; break; } if (on && a < 0) a = y; if (!on && a >= 0) { out.push([a, y]); a = -1; } }
  return out;
})();
const OF = (() => { const r = new Int16Array(H + 1); let i = 0; for (let y = 0; y <= H; y++) { while (i < BANDS.length - 1 && y >= (BANDS[i][1] + BANDS[i + 1][0]) / 2) i++; r[y] = i; } return r; })();
/** 이 줄이 속한 띠 번호(빈 줄은 가까운 띠) */
export const bandOf = (z: number) => OF[Math.max(0, Math.min(H, Math.floor(z)))];
/** 던전 천장은 벽 둘레 빈 줄까지 덮으므로 그 벽이 있는 띠로 */
export const ceilBand = (y: number) => { for (const d of [0, -1, 1, -2, 2]) { const z = y + d; if (z >= 0 && z < H) for (let x = 0; x < W; x++) if (map[z * W + x] === Tl.DW) return bandOf(z); } return bandOf(y); };
/** 지금 띠가 아닌 것(userData.band)을 숨기고, 줄 순서로 만든 한 장짜리 그물(userData.rows)은 그 줄만 그림 */
export function showBand(sc: THREE.Object3D, b: number) {
  sc.traverse(o => {
    const u = o.userData as { band?: number; rows?: number[] }; if (u.band !== undefined) o.visible = u.band === b;
    if (u.rows) { const r = u.rows, g = (o as THREE.Mesh).geometry; g.setDrawRange(r[b], r[b + 1] - r[b]); o.visible = r[b + 1] > r[b]; }
  });
}
/** 줄 순서로 채우는 그물의 띠별 시작 번호 모으기: 줄마다 mark(y, 지금 번호 수), 끝에 done(전체 수) */
export function rowMarks() { const r: number[] = []; return { mark(y: number, n: number, b = bandOf(y)) { for (; r.length <= b;) r.push(n); }, done(n: number) { while (r.length <= BANDS.length) r.push(n); return r; } }; }

const DEEP = bandOf(G24 + 20), DEEP1 = bandOf(G27 + 20);
/** 띠 바깥 땅: 주인공을 따라다니는 넓은 판 한 장. 지도와 같은 바닥 그림으로 가장자리 땅이 이어지다가 멀어질수록 안개 속으로 */
export class Outside {
  private m: THREE.Mesh; private U = { uBox: { value: new THREE.Vector4() }, uMix: { value: new THREE.Vector4() }, uCol: { value: new THREE.Color() }, uMist: { value: new THREE.Color() } };
  constructor(sc: THREE.Scene, tex: Record<string, { value: unknown }>, anti: string) {
    const mat = new THREE.MeshStandardMaterial({ roughness: .95 });
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.U, tex, { uSnow: SNOW });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = (modelMatrix * vec4(position, 1.)).xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vO; uniform float uSnow; uniform vec4 uBox; uniform vec4 uMix; uniform vec3 uCol; uniform vec3 uMist; uniform sampler2D tG; uniform sampler2D tS; uniform sampler2D tD;` + anti)
        .replace('#include <map_fragment>', `vec2 q = vO * .25; float rest = max(0., 1. - uMix.x - uMix.y - uMix.z);
#ifdef LOWQ
  diffuseColor.rgb = uCol * (.8 + .4 * vnz(vO * .9)) * (texture2D(tG, q).rgb * 1.9 * uMix.x + texture2D(tS, q * .8).rgb / .32 * uMix.y + texture2D(tD, q * .7).rgb / .28 * uMix.z + .95 * rest);
#else
  diffuseColor.rgb = uCol * (.8 + .4 * vnz(vO * .9)) * (aTile(tG, q) * 1.9 * uMix.x + aTile(tS, q * .8) / .32 * uMix.y + aTile(tD, q * .7) / .28 * uMix.z + pave(vO) * rest);
#endif
  ${SNOWFIELD('vO', '1.')}`)
        .replace('#include <opaque_fragment>', `#include <opaque_fragment>
  { vec2 e = max(max(uBox.xy - vO, vO - uBox.zw), 0.); float d = length(e) + (vnz(vO * .3) - .5) * 4.; gl_FragColor.rgb = mix(gl_FragColor.rgb, uMist, smoothstep(4., 22., d) * .85); }`);
    };
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(130, 130).rotateX(-Math.PI / 2), mat); this.m.position.y = -.13; this.m.receiveShadow = true; this.m.frustumCulled = false; sc.add(this.m);
  }
  /** 가볍게(190): 무늬 계산을 줄이고, 앞의 것에 가린 곳은 칠하지 않게 맨 나중에 그림 */
  low(on: boolean) { const m = this.m.material as THREE.MeshStandardMaterial; this.m.renderOrder = on ? .2 : 0; if (on === !!m.defines?.LOWQ) return; m.defines = { ...m.defines }; if (on) m.defines.LOWQ = 1; else delete m.defines.LOWQ; m.needsUpdate = true; }
  /** col·w: 가까운 가장자리 땅 색과 그림 비율(terrainmix), mist: 안개색. 서서히 바뀜(k) */
  update(b: number, x: number, z: number, col: THREE.Color, w: number[], mist: THREE.Color, k: number) {
    const [a, e] = BANDS[b], U = this.U; this.m.position.set(x, b >= DEEP && b < DEEP1 ? -4 : -.13, z);   /* 지하던전은 바닥에 구멍(계단·함정)이 있어 깊이 내림 */ U.uBox.value.set(0, a, W, e); U.uMist.value.copy(mist);
    U.uCol.value.lerp(col, k); const g = w[0], v = U.uMix.value; v.set(v.x + (g - v.x) * k, v.y + (w[1] - v.y) * k, v.z + (w[2] - v.z) * k, 0);
  }
}
