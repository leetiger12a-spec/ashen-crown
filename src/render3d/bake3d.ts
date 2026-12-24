// 땅 미리 굽기(3D v156, 190): 가볍게 화질에서 땅 무늬(판석·자갈·풀 결)를 화면마다 다시 계산하지 않고, 위에서 한 번 그려 둔 그림을 깔아 씀.
// 주인공 둘레 64m 를 2048 그림 한 장에 8m 조각으로 나눠 담고(바퀴처럼 되돌려 씀), 걸어서 새로 들어온 조각만 한 번씩 그림. 모양·색은 원래 계산과 같음.
import * as THREE from 'three';
export const BAKE = { span: 64, px: 2048, tile: 8 }; const N = BAKE.span / BAKE.tile, TP = BAKE.px / N;
/** 아직 안 구운 조각을 가까운 것부터. done: 자리(0..N*N) → 담긴 조각 이름 */
export function wantTiles(px: number, py: number, done: ArrayLike<number | string>): { x: number; y: number; slot: number }[] {
  const cx = Math.floor(px / BAKE.tile - N / 2 + .5), cy = Math.floor(py / BAKE.tile - N / 2 + .5), o: { x: number; y: number; slot: number; d: number }[] = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = cx + i, y = cy + j, slot = ((y % N) + N) % N * N + ((x % N) + N) % N; if (done[slot] !== `${x},${y}`) o.push({ x, y, slot, d: Math.hypot((x + .5) * BAKE.tile - px, (y + .5) * BAKE.tile - py) }); }
  return o.sort((a, b) => a.d - b.d);
}
export class GroundBake {
  rt: THREE.WebGLRenderTarget; private sc = new THREE.Scene(); private cam = new THREE.OrthographicCamera(0, BAKE.tile, 0, BAKE.tile, -20, 20); private done: string[] = Array(N * N).fill(''); private key = '';
  U: { tBk: { value: THREE.Texture }; uAt: { value: THREE.Vector2 } };
  constructor(geo: THREE.BufferGeometry, mat: THREE.Material) {
    this.rt = new THREE.WebGLRenderTarget(BAKE.px, BAKE.px, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, colorSpace: THREE.SRGBColorSpace, anisotropy: 2 });
    const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; this.sc.add(m); this.U = { tBk: { value: this.rt.texture }, uAt: { value: new THREE.Vector2() } };
    this.cam.position.set(0, 10, 0); this.cam.rotation.x = -Math.PI / 2;
  }
  /** key 가 바뀌면(눈·지도 띠) 모두 다시. 멀리 옮겼으면 가까운 스물다섯 조각을 바로, 걸을 때는 한 번에 하나 */
  update(r: THREE.WebGLRenderer, x: number, y: number, key: string) {
    if (key !== this.key) { this.key = key; this.done.fill(''); }
    this.U.uAt.value.set(x, y); const w = wantTiles(x, y, this.done); if (!w.length) return; const near = w.filter(t => t.x * BAKE.tile < x + 20 && (t.x + 1) * BAKE.tile > x - 20 && t.y * BAKE.tile < y + 20 && (t.y + 1) * BAKE.tile > y - 20).length, n = near > 8 ? near : 1;
    const old = r.getRenderTarget(), ac = r.autoClear, sh = r.shadowMap.autoUpdate, fresh = w.length > N * N * .8; r.autoClear = false; r.shadowMap.autoUpdate = false; this.rt.scissorTest = true;
    if (fresh) { const c = r.getClearColor(new THREE.Color()), a = r.getClearAlpha(); this.rt.scissorTest = false; r.setRenderTarget(this.rt); r.setClearColor(0, 0); r.clear(true, false, false); r.setClearColor(c, a); this.done.fill(''); this.rt.scissorTest = true; }
    w.slice(0, n).forEach((t, i) => {
      const sx = t.slot % N * TP, sy = Math.floor(t.slot / N) * TP, T = BAKE.tile, C = this.cam; this.rt.viewport.set(sx, sy, TP, TP); this.rt.scissor.copy(this.rt.viewport); this.rt.texture.generateMipmaps = i === n - 1 || i === w.length - 1;
      C.left = t.x * T; C.right = (t.x + 1) * T; C.top = -(t.y + 1) * T; C.bottom = -t.y * T; C.updateProjectionMatrix(); r.setRenderTarget(this.rt); r.render(this.sc, C); this.done[t.slot] = `${t.x},${t.y}`;
    });
    r.setRenderTarget(old); r.autoClear = ac; r.shadowMap.autoUpdate = sh;
  }
  /** 구운 그림을 읽는 가벼운 땅 재질. 위아래를 뒤집어 찍어(top < bottom) 그림의 세로가 남쪽으로 자라므로 자리를 그대로 읽음 */
  skin(wet: { value: number }): THREE.MeshLambertMaterial {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, this.U, { uWet: wet });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tBk; uniform vec2 uAt; uniform float uWet; varying vec2 vWp;')
        .replace('#include <color_fragment>', `vec4 bk = texture2D(tBk, vWp / ${BAKE.span}.); vec2 bd = abs(vWp - uAt); float bn = step(max(bd.x, bd.y), ${BAKE.span / 2 - BAKE.tile / 2}.) * step(.5, bk.a);
        diffuseColor.rgb = (mix(vColor.rgb * .9, bk.rgb, bn) + vec3(.0035, .0030, .0060)) * (1. - .3 * uWet);`); };
    m.customProgramCacheKey = () => 'groundbake'; return m;
  }
}
