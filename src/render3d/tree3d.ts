// 나무 사진판(v39): 실사 나무(Poly Haven Tree Small 02, CC0)를 게임 카메라 각도(45도)로 4방향 찍은 그림을
// 카메라를 향한 판에 붙여 참나무·소나무 자리에 깐다. 한 그루 삼각형 2개(907곳도 가벼움). 그림자는 예전 원뿔 모양이 보이지 않게 드리움.
// 그림 만들기 tools/art/props/tree/atlas.py, 되돌리기 = on: false (예전 원뿔 나무).
import * as THREE from 'three';
import { seeThru } from './see3d.ts';

/** w·below·above·h: 그림 틀 크기(원본 나무 m, atlas.py 출력). H: 게임 안 나무 키(m). push: 판을 카메라 쪽으로 당기는 거리(땅에 묻히지 않게) */
export const TREE_CARD = {
  on: true, url: 'lab/3d/props/tree_card.webp',
  w: 4.645, below: .142, above: 4.424, h: 4.51, H: 3.0, push: .25, views: 4,
  ids: ['oak', 'pine'] as readonly string[],
};

/** 자리 행렬(위치·회전·배율 s,sy) → 판 행렬(위치 + 같은 배율, 회전 없음) */
export function cardMatrices(list: THREE.Matrix4[]): THREE.Matrix4[] {
  const k = TREE_CARD.H / TREE_CARD.h, p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  return list.map(m => { m.decompose(p, q, s); const u = k * (s.x + s.y) / 2; return new THREE.Matrix4().compose(p.clone(), new THREE.Quaternion(), new THREE.Vector3(u, u, u)); });
}

/** 사진판 한 묶음(인스턴스). tex: 4방향 그림(2x2) */
export function treeCards(parent: THREE.Object3D, list: THREE.Matrix4[], tex: THREE.Texture): THREE.InstancedMesh {
  const C = TREE_CARD, geo = new THREE.PlaneGeometry(C.w, C.below + C.above).translate(0, (C.above - C.below) / 2, 0);
  const view = new Float32Array(list.length), hsh = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  for (let i = 0; i < list.length; i++) view[i] = Math.floor(hsh(i) * C.views) % C.views;
  geo.setAttribute('aView', new THREE.InstancedBufferAttribute(view, 1));
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: .5, roughness: 1, side: THREE.DoubleSide });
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
  mat.customProgramCacheKey = () => 'treecard1'; seeThru(mat, -.55);   // 판은 뿌리 깊이라 발치(가슴보다 .67 멂)와 견줌.   // 주인공을 가리면 비춰 보임
  const ms = cardMatrices(list), im = new THREE.InstancedMesh(geo, mat, list.length), c = new THREE.Color();
  ms.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, c.setHSL(0, 0, .86 + hsh(i + 99) * .14)); });
  im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; im.name = 'treecard';
  parent.add(im); return im;
}

/** 그림자만 드리우는 재질(원뿔 나무 모양 그대로, 화면엔 안 보임) */
export const shadowOnly = () => new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
