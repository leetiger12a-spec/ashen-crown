// 나무 그리기(3D v118): 가까운 나무는 잎 한 장까지 있는 모양(treegeo3d hi), 그다음은 가벼운 모양(lo), 먼 나무는 사진판.
// 사진판 그림은 시작할 때 같은 모양을 게임 카메라 각도(45도)로 4방향 찍어 만듦: 가까이 가도 다른 나무로 바뀌지 않음.
import * as THREE from 'three';
import { chain, seeThru } from './see3d.ts';
import { decoSkin } from './deco3d.ts';
import { bandOf } from './bands.ts';
import { VIEW } from './view3d.ts';
import { LAND } from './lands.ts';
import { LEAFCUT, oakGeo, pineGeo, TREE_HUE } from './treegeo3d.ts';

/** 사진판 틀(m): w 너비, below·above 발치 아래·위(화면 위쪽 방향). push: 판을 카메라 쪽으로 당기는 거리 */
export const TREE_CARD = { w: 3.9, below: .95, above: 3.45, push: .25, views: 4, px: 512, pitch: Math.PI / 4 };
/** 한 번에 그리는 정밀한 나무(near)·가벼운 나무(mid) 수와 거리. 낮은 화질은 가벼운 것 몇 그루만 */
export const TREE_LOD = { near: 10, nearR: 8, zNear: 22, zNearR: 11, mid: 60, midR: 17, low: 8, lowR: 6, shadow: 40, shadowR: 14 };
export type TreeKind = 'oak' | 'pine'; const GEO = { oak: oakGeo, pine: pineGeo }, SEEDS = [3, 11, 27];

/** 같은 모양을 네 방향에서 찍은 2x2 그림(값은 선형) */
export function bakeCards(r: THREE.WebGLRenderer, kind: TreeKind): THREE.Texture {
  const C = TREE_CARD, rt = new THREE.WebGLRenderTarget(C.px * 2, C.px * 2, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 4, anisotropy: 4 });
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'attribute vec3 color; varying vec3 c; varying vec3 n; varying vec2 u; void main() { c = color; u = uv; n = (modelMatrix * vec4(normal, 0.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 c; varying vec3 n; varying vec2 u;' + LEAFCUT + 'void main() { vec2 q = leafCut(u); if (q.x > 0.) discard; gl_FragColor = vec4(c * q.y * (.42 + .85 * max(0., dot(normalize(n), normalize(vec3(-.45, .8, .4))))), 1.); }' });
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-C.w / 2, C.w / 2, C.above, -C.below, .1, 40); cam.position.set(0, Math.sin(C.pitch) * 20, Math.cos(C.pitch) * 20); cam.lookAt(0, 0, 0);
  const old = r.getRenderTarget(), cl = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(), ac = r.autoClear; r.autoClear = false; r.setRenderTarget(rt); r.setClearColor(0x1c2a14, 0); r.clear();
  for (let i = 0; i < C.views; i++) { const m = new THREE.Mesh(GEO[kind](SEEDS[i % SEEDS.length], true), mat); m.rotation.y = i * 1.7; sc.add(m); rt.viewport.set((i % 2) * C.px, (1 - (i >> 1)) * C.px, C.px, C.px); rt.scissor.copy(rt.viewport); rt.scissorTest = true; r.setRenderTarget(rt); r.render(sc, cam); sc.remove(m); m.geometry.dispose(); }
  r.setRenderTarget(old); r.setClearColor(cl, ca); r.autoClear = ac; mat.dispose(); return rt.texture;
}

/** 자리 행렬(위치·회전·배율 s,sy) → 같은 배율. turn 이면 회전 유지 */
export function treeMatrices(list: THREE.Matrix4[], turn: boolean): THREE.Matrix4[] {
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), id = new THREE.Quaternion();
  return list.map(m => { m.decompose(p, q, s); const u = (s.x + s.y) / 2 * .95; return new THREE.Matrix4().compose(p.clone(), turn ? q : id, new THREE.Vector3(u, u, u)); });
}
/** 잎 판을 잎 모양대로 오려 냄 */
export function leafSkin<T extends THREE.Material>(m: T): T {
  chain(m, 'leafcut', s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLf;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vLf = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vLf;' + LEAFCUT).replace('#include <color_fragment>', '#include <color_fragment>\n  { vec2 q = leafCut(vLf); if (q.x > 0.) discard; diffuseColor.rgb *= q.y; }'); }); return m;
}
const hsh = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** 사진판 한 묶음(인스턴스). tex: 4방향 그림(2x2) */
export function treeCards(parent: THREE.Object3D, n: number, tex: THREE.Texture): THREE.InstancedMesh {
  const C = TREE_CARD, geo = new THREE.PlaneGeometry(C.w, C.below + C.above).translate(0, (C.above - C.below) / 2, 0);
  geo.setAttribute('aView', new THREE.InstancedBufferAttribute(new Float32Array(n), 1));
  const mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: .42, roughness: 1, side: THREE.DoubleSide });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uPush = { value: C.push };
    sh.vertexShader = 'attribute float aView;\nuniform float uPush;\n' + sh.vertexShader
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n  vMapUv = vMapUv * .5 + vec2(mod(aView, 2.) * .5, .5 - floor(aView / 2.) * .5);')
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n  transformedNormal = normalize(vec3(0., .45, 1.));')
      .replace('#include <project_vertex>', `vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.);
  mvPosition.xy += transformed.xy * length(instanceMatrix[0].xyz);
  mvPosition.z += uPush;
  gl_Position = projectionMatrix * mvPosition;`);
  };
  mat.customProgramCacheKey = () => 'treecard2'; seeThru(mat, -.55);   // 판은 뿌리 깊이라 발치(가슴보다 .67 멂)와 견줌. 주인공을 가리면 비춰 보임
  const im = new THREE.InstancedMesh(geo, mat, n); im.setColorAt(0, new THREE.Color(1, 1, 1)); im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; im.name = 'treecard';
  parent.add(im); return im;
}

/** 그림자만 드리우는 재질(화면엔 안 보임) */
export const shadowOnly = () => new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });

/** 그림자 지도에만 그리고 본 화면에서는 아예 안 그림(v133). 전에는 색을 안 칠할 뿐 잎을 전부 한 번 더 계산했음 */
export function shadowPassOnly<T extends THREE.InstancedMesh>(im: T): T { let n = 0; im.onBeforeRender = () => { n = im.count; im.count = 0; }; im.onAfterRender = () => { im.count = n; }; return im; }

interface Tree { x: number; z: number; kind: TreeKind; v: number; view: number; turn: THREE.Matrix4; flat: THREE.Matrix4; col: THREE.Color }
type Lod = 'hi' | 'lo' | 'sh' | 'card';
export class Trees3D {
  private band = new Map<number, { trees: Tree[]; im: Map<string, THREE.InstancedMesh> }>(); private x = 1e9; private y = 1e9; private ver = -1; low = false;
  constructor(sc: THREE.Object3D, of: Record<TreeKind, THREE.Matrix4[]>, tex: (k: TreeKind) => THREE.Texture, zoneOf: (x: number, z: number) => number) {
    /* 숲이 서로 가려 새까매지지 않게 그림자는 받지 않음(속 어두움은 잎 색에 있음) */ const mat = decoSkin(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 })), sm = shadowOnly(); leafSkin(mat); seeThru(mat, -.2);
      // 비춰 보는 구멍 둘레로 드러난 잎 속(색이 거의 검정)이 검은 고리로 보이던 것: 그 자리만 밝기 바닥을 둠
      chain(mat, 'seelift', s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `if (seeK > 0.) { vec3 lf = diffuseColor.rgb * clamp(.16 / max(.004, dot(diffuseColor.rgb, vec3(.3, .59, .11))), 1., 9.), sk = ambientLightColor;
  #if NUM_HEMI_LIGHTS > 0
    sk += hemisphereLights[0].skyColor;
  #endif
    outgoingLight = mix(outgoingLight, max(outgoingLight, lf * sk * .4), smoothstep(0., .25, seeK)); }
#include <opaque_fragment>`); });
    for (const kind of ['oak', 'pine'] as const) { const L = of[kind]; if (!L.length) continue; const turn = treeMatrices(L, true), flat = treeMatrices(L, false), T = tex(kind);
      L.forEach((m, i) => { const x = m.elements[12], z = m.elements[14], b = bandOf(z), c = new THREE.Color().setScalar(.82 + hsh(i + 99) * .34), h = LAND[zoneOf(x, z)]?.tree ?? TREE_HUE[zoneOf(x, z)]; c.r *= .92 + .2 * hsh(i + 7); if (h) c.setRGB(c.r * h[0], c.g * h[1], c.b * h[2]); let B = this.band.get(b); if (!B) this.band.set(b, B = { trees: [], im: new Map() }); B.trees.push({ x, z, kind, v: Math.floor(hsh(i + 31) * SEEDS.length) % SEEDS.length, view: Math.floor(hsh(i) * 4) % 4, turn: turn[i], flat: flat[i], col: c }); });
      const geo = SEEDS.map(s => ({ hi: GEO[kind](s, true), lo: GEO[kind](s, false) }));
      for (const [b, B] of this.band) { const n = B.trees.filter(t => t.kind === kind).length; if (!n) continue; const put = (id: string, im: THREE.InstancedMesh, cast: boolean) => { im.setColorAt(0, new THREE.Color(1, 1, 1)); im.castShadow = cast; im.frustumCulled = false; im.count = 0; im.userData.band = b; im.name ||= 'tree'; sc.add(im); B.im.set(id, im); };
        put(kind + 'card', treeCards(sc, n, T), false); const near = Math.min(n, TREE_LOD.zNear), mid = Math.min(n, TREE_LOD.mid);
        geo.forEach((g, v) => { put(`${kind}hi${v}`, new THREE.InstancedMesh(g.hi, mat, near), false); put(`${kind}lo${v}`, new THREE.InstancedMesh(g.lo, mat, mid), false); put(`${kind}sh${v}`, shadowPassOnly(new THREE.InstancedMesh(g.lo, sm, Math.min(n, TREE_LOD.shadow))), true); }); }
    }
  }
  setLow(l: boolean) { if (l !== this.low) { this.low = l; this.x = 1e9; } }
  /** 2 m 넘게 움직였을 때만: 가까운 순서로 정밀·가벼움·사진판을 나눔 */
  update(px: number, py: number) {
    if (Math.hypot(px - this.x, py - this.y) <= 2 && this.ver === VIEW.ver) return; this.ver = VIEW.ver; this.x = px; this.y = py; const B = this.band.get(bandOf(py)); if (!B) return; const Q = TREE_LOD; for (const im of B.im.values()) im.count = 0;
    const L = B.trees.filter(t => VIEW.sees(t.x - px, t.z - py, 2.6)).map(t => ({ t, d: Math.hypot(t.x - px, t.z - py) })).sort((a, b) => a.d - b.d), add = (t: Tree, l: Lod) => { const im = B.im.get(t.kind + l + (l === 'card' ? '' : t.v))!, i = im.count++; im.setMatrixAt(i, l === 'card' ? t.flat : t.turn); im.setColorAt(i, t.col); if (l === 'card') (im.geometry.attributes.aView as THREE.InstancedBufferAttribute).setX(i, t.view); };
    L.forEach(({ t, d }, i) => { if (!this.low && i < Q.shadow && d < Q.shadowR) add(t, 'sh');   /* 그림자는 해 둘레 14 m 안만 */ if (this.low) add(t, i < Q.low && d < Q.lowR ? 'lo' : 'card'); else if (VIEW.close ? i < Q.zNear && d < Q.zNearR : i < Q.near && d < Q.nearR) add(t, 'hi'); else add(t, i < Q.mid && d < Q.midR ? 'lo' : 'card'); });
    for (const im of B.im.values()) { im.instanceMatrix.needsUpdate = true; im.instanceColor!.needsUpdate = true; const a = im.geometry.attributes.aView as THREE.InstancedBufferAttribute | undefined; if (a) a.needsUpdate = true; }
  }
  /** 지금 그리는 수(검사용) */
  counts(py: number) { const o = { hi: 0, lo: 0, card: 0 }; for (const [k, im] of this.band.get(bandOf(py))?.im ?? []) for (const l of ['hi', 'lo', 'card'] as const) if (k.includes(l)) o[l] += im.count; return o; }
}
