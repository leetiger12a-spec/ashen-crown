// 3D 자산 한 곳: 움직이지 않는 소품·장식은 "모델이 있으면 GLB, 없으면 코드 대체물".
// 배치 코드는 slot(id, 자리들, 대체물) 만 부른다. HF 변환 GLB 가 오면 STILL 에 한 줄 추가로 끝(docs/ASSETS.md).
import * as THREE from 'three';
import { bandOf } from './bands.ts';
import type { Near3D } from './near3d.ts'; import { stoneDraw } from './lowdraw.ts';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

/** id = tools/art/k3d/convert-list.json 의 id. h = 게임 안 높이(m), 모델을 이 키로 맞춤 */
/** sink: 바닥 아래로 묻는 깊이(m, 키 맞춘 뒤). 되돌리기 = 아래 줄을 지우면 코드 대체물로 돌아감 */
export interface StillDef { url: string; h: number; sink?: number; tint?: [number, number, number] }   // tint: 그림에 곱하는 색
export const STILL: Record<string, StillDef> = {
  // 예) house: { url: 'lab/3d/house.glb', h: 3.4 },
  // Poly Haven CC0 실사 소품(2026-12-12, tools/art/props, docs/ASSETS.md): 1K→512 그림, 예전 대체물 색에 밝기·색 맞춤
  rock: { url: 'lab/3d/props/rock.glb', h: .55, sink: .2, tint: [1.55, 1.62, 1.72] },
  brazier: { url: 'lab/3d/props/brazier.glb', h: .3 },
  barrel: { url: 'lab/3d/props/barrel.glb', h: .7 },
  crate: { url: 'lab/3d/props/crate.glb', h: .4 },
  // hookup: 여기 위에 추가
};
/** GLB 가 들어와야 하는 소품·장식 id(HF 변환 대상). 대체물만 있는 동안에도 자리는 이 이름으로 잡는다 */
export const STILL_IDS = ['house', 'oak', 'pine', 'doak', 'rock', 'fountain', 'portal', 'lamp', 'torch', 'brazier', 'deco_mush', 'deco_rubble', 'deco_bones', 'deco_deadtree'] as const;
/** 변환 대상이 아닌 무료(CC0) 소품 자리: 모델만 있고 코드 대체물은 없음 */
export const CC0_IDS = ['barrel', 'crate'] as const;
export type StillId = typeof STILL_IDS[number] | typeof CC0_IDS[number];

declare const __A3D__: Record<string, string> | undefined;   // vite.config.ts 가 빌드 때 채움
/** 3D 파일 주소 + 내용 표시: 내용이 같으면 주소도 같아 저장해 둔 것을 다시 씀(public/sw.js) */
export const a3d = (url: string): string => { const h = typeof __A3D__ === 'undefined' ? undefined : __A3D__[url]; return h ? `${url}?h=${h}` : url; };
let gate: Promise<void> = Promise.resolve();
/** 소품 모델 받기를 미룸 → 돌려준 함수를 부르면 시작. 느린 통신에서 주인공 모델과 한꺼번에 받아 둘 다 늦던 것(그동안은 대체물) */
export const holdStill = (): (() => void) => { let go = () => {}; gate = new Promise(r => { go = r; }); return go; };

/** 모델의 메쉬를 한 덩어리로 굽고, 바닥 가운데를 원점에 두고 키를 h 로 맞춤 → 재질별 조각 */
export function fitStill(root: THREE.Object3D, h: number, sink = 0): { geo: THREE.BufferGeometry; mat: THREE.Material }[] {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3());
  const k = size.y > 0 ? h / size.y : 1, c = box.getCenter(new THREE.Vector3());
  const fix = new THREE.Matrix4().makeTranslation(0, -sink, 0).multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(new THREE.Matrix4().makeTranslation(-c.x, -box.min.y, -c.z));
  const out: { geo: THREE.BufferGeometry; mat: THREE.Material }[] = [];
  root.traverse(o => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    const geo = m.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(fix, m.matrixWorld));
    out.push({ geo, mat: Array.isArray(m.material) ? m.material[0] : m.material });
  });
  return out;
}

const cache = new Map<string, Promise<ReturnType<typeof fitStill>>>();
async function loadStill(d: StillDef) {
  let p = cache.get(d.url);
  if (!p) {
    p = gate.then(() => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(a3d(d.url))).then(g => { const L = fitStill(g.scene, d.h, d.sink); if (d.tint) for (const p of L) { const m = p.mat as THREE.MeshStandardMaterial; m.color.setRGB(...d.tint); m.roughness = 1; m.roughnessMap = null; } return L; });
    cache.set(d.url, p);
  }
  return p;
}

/** 움직이지 않는 코드 대체물 묶음: 재질·그림자가 같은 조각을 한 덩어리로(집 하나가 상자 11개라 마을 그리기가 많던 것, 12-23). 자식이 있거나 못 합치는 조각은 그대로 */
export function mergeStatic(g: THREE.Object3D) {
  const by = new Map<string, THREE.Mesh[]>();
  for (const o of g.children) { const m = o as THREE.Mesh; if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || m.children.length || Array.isArray(m.material)) continue; const k = `${m.material.uuid}|${m.castShadow}|${m.receiveShadow}|${bandOf(m.position.z)}`; const l = by.get(k); if (l) l.push(m); else by.set(k, [m]); }
  for (const l of by.values()) { const band = bandOf(l[0].position.z); if (l.length === 1) { l[0].userData.band = band; continue; }
    const geo = mergeGeometries(l.map(m => { m.updateMatrix(); return m.geometry.clone().applyMatrix4(m.matrix); })); if (!geo) continue;
    const o = new THREE.Mesh(geo, l[0].material); o.castShadow = l[0].castShadow; o.receiveShadow = l[0].receiveShadow; o.userData.band = band; for (const m of l) { g.remove(m); m.geometry.dispose(); } g.add(o);
  }
}

export const CELL = 20;   // 많이 까는 소품을 나누는 구역 크기(m)
/** 많이 까는 모양을 구역별 묶음으로 나눔: 한 묶음이면 온 세상(바위 2,744개 = 437만 면)이 늘 그려지고 그림자까지 두 번 그려졌음(12-23). 면이 적으면 한 묶음 */
export function cells(geo: THREE.BufferGeometry, at: THREE.Matrix4[], min = 20000): number[][] {
  const tri = (geo.index?.count ?? geo.attributes.position.count) / 3, all = at.map((_, i) => i); const by = new Map<string, number[]>(), small = tri * at.length < min;
  for (const i of all) { const e = at[i].elements, k = (small ? '' : Math.floor(e[12] / CELL) + ',' + Math.floor(e[14] / CELL)) + '|' + bandOf(e[14]); const l = by.get(k); if (l) l.push(i); else by.set(k, [i]); }
  return [...by.values()];
}

/** 자리 하나: 대체물을 바로 그리고, 모델이 있으면 받아서 같은 자리에 한 번에(인스턴스) 바꿔 끼움. 받기 실패하면 대체물 유지 */
export function slot(parent: THREE.Object3D, id: StillId, at: THREE.Matrix4[], placeholder: (g: THREE.Group) => void, shadow = true, look?: { mat: (m: THREE.Material) => void; hue: (x: number, z: number) => THREE.Color }, near?: Near3D): THREE.Group {
  const g = new THREE.Group(); g.name = id; parent.add(g); placeholder(g);
  const d = STILL[id];
  if (d && at.length) loadStill(d).then(parts => {
    g.clear(); near?.sets.splice(0); if (look) for (const p of parts) look.mat(p.mat);
    for (const p of parts) for (const ix of near ? cells(p.geo, at, Infinity) : cells(p.geo, at)) {
      const im = new THREE.InstancedMesh(p.geo, p.mat, ix.length); ix.forEach((n, i) => { im.setMatrixAt(i, at[n]); if (look) im.setColorAt(i, look.hue(at[n].elements[12], at[n].elements[14])); });
      im.castShadow = shadow; im.receiveShadow = true; im.userData.band = bandOf(at[ix[0]].elements[14]); if (near) { near.add(id, im, ix.length); im.count = 0; if (id === 'rock') stoneDraw(im, 8); } g.add(im);
    }
    near?.setFar(near.far);   // 바로 다시 고르게
  }).catch(e => console.warn('3D 모델 못 받음, 대체물 유지', id, e));
  return g;
}

/** 자리 행렬 하나(바닥 x,y 칸 좌표, 회전, 배율) */
export const at = (x: number, y: number, ry = 0, s = 1, h = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, h, y), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s));
