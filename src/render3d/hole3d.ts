// 비춰 보기를 둥근 자리 안에서만(가볍게, 3D v158): 점무늬 솎기(discard)가 든 재질은 그래픽 칩이 가려진 면을 미리 버리지 못해, 안 보이는 나무·집까지 다 계산했음.
// 주인공·대상 둘레 원을 스텐실 128 칸에 표시해 두고, 비춰 보는 재질은 원 밖을 솎기 없는 쌍둥이 재질로, 원 안만 원래 재질로 그림. 원에 닿지 않는 물체는 쌍둥이로 한 번만.
// 스텐실 1~127 칸은 가림 윤곽(몸)이 씀.
import * as THREE from 'three';
import { uSee } from './see3d.ts';
const BIT = 128, GROW = 1.14;   // see3d 의 가장자리 어둡힘(1.1배)까지 덮게
let disc: THREE.Mesh[] = [];
/** 원과 물체(보는 쪽 좌표의 공)가 화면에서 겹칠 수 있는지 */
export const nearHole = (x: number, y: number, z: number, r: number, h: { x: number; y: number; z: number; w: number }): boolean => {
  if (!(h.w > 0)) return false; const d = -z; if (d - r > -h.z) return false; /* 주인공보다 멀면 가리지 않음 */ if (d <= r * 1.05) return true;
  const k = -h.z / (d - r), kf = -h.z / (d + r), e = h.w * GROW, far = (a: number, c: number, q: number) => { const lo = Math.min((a - r) * k, (a - r) * kf), hi = Math.max((a + r) * k, (a + r) * kf); return c + q < lo || c - q > hi; };
  return !far(x, h.x, e) && !far(y, h.y, e);
};
/** 원 둘을 모두 담는 화면 네모(점, 왼쪽 아래부터). 없으면 null. e = 투영 행렬 */
export function holeRect(L: { x: number; y: number; z: number; w: number }[], e: ArrayLike<number>, W: number, H: number): [number, number, number, number] | null {
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const h of L) { if (!(h.w > 0) || h.z > -.2) continue; const R = h.w * GROW, k = 1 / -h.z, X = (x: number) => ((e[0] * x - e[8] * -h.z) * k * .5 + .5) * W, Y = (y: number) => ((e[5] * y - e[9] * -h.z) * k * .5 + .5) * H; a = Math.min(a, X(h.x - R)); c = Math.max(c, X(h.x + R)); b = Math.min(b, Y(h.y - R)); d = Math.max(d, Y(h.y + R)); }
  a = Math.max(0, Math.floor(a) - 1); b = Math.max(0, Math.floor(b) - 1); c = Math.min(W, Math.ceil(c) + 1); d = Math.min(H, Math.ceil(d) + 1); return c > a && d > b ? [a, b, c - a, d - b] : null;
}
const v = new THREE.Vector3(), mv = new THREE.Matrix4();
function touches(o: THREE.Object3D, g: THREE.BufferGeometry, cam: THREE.Camera): boolean {
  const L = uSee.value; if (!L.some(h => h.w > 0)) return false; if (!o.frustumCulled) return true; /* 화면 밖 거르기를 끈 물체(둘레 나무 등)는 자리가 바뀌어도 공이 옛것이라 믿지 않음 */ const im = o as THREE.InstancedMesh, b = im.isInstancedMesh ? im.boundingSphere : g.boundingSphere; if (!b) return true;
  mv.multiplyMatrices(cam.matrixWorldInverse, o.matrixWorld); v.copy(b.center).applyMatrix4(mv); const r = b.radius * mv.getMaxScaleOnAxis(); return L.some(h => nearHole(v.x, v.y, v.z, r, h));
}
const twin = new WeakMap<THREE.Material, THREE.Material>();
/** 솎기 없는 쌍둥이 재질. 색·빛은 그릴 때마다 원래 것을 따라감 */
function plain(m: THREE.Material): THREE.Material {
  let t = twin.get(m); if (!t) { t = m.clone(); t.userData = { ...m.userData, see: false }; t.onBeforeCompile = m.onBeforeCompile; const key = m.customProgramCacheKey(); t.customProgramCacheKey = () => key; t.defines = { ...m.defines, NO_SEE: 1 }; t.stencilWrite = true; t.stencilRef = BIT; t.stencilFuncMask = BIT; t.stencilWriteMask = 0; twin.set(m, t); m.addEventListener('dispose', () => t!.dispose()); }
  if (t.userData.v !== m.version) { t.userData.v = m.version; t.defines = { ...m.defines, NO_SEE: 1 }; t.needsUpdate = true; }
  const a = m as THREE.MeshStandardMaterial, b = t as THREE.MeshStandardMaterial; if (a.emissive) { b.emissive.copy(a.emissive); b.emissiveIntensity = a.emissiveIntensity; } if (a.color) b.color.copy(a.color); b.roughness = a.roughness; b.opacity = a.opacity; return t;
}
const STEN = { stencilWrite: true, stencilRef: BIT, stencilFuncMask: BIT, stencilWriteMask: 0, stencilFunc: THREE.EqualStencilFunc };
/** 태블릿 실측(v158) 게임 10.6 → 12.1장/s 라 약한 기기에서 켬. 시험 컴퓨터(그래픽 칩 없음)에서는 스텐실이 느려 장면마다 갈림 */
export const HOLE = { on: false };
export function installHole(r: THREE.WebGLRenderer, sc: THREE.Scene) {
  HOLE.on = true; const draw = r.renderBufferDirect.bind(r), gl = r.getContext(), sz = new THREE.Vector2(); 
  const mt = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, stencilWrite: true, stencilRef: BIT, stencilWriteMask: BIT, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp, fog: false });
  disc = [0, 1].map(i => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40), mt); m.name = 'hole'; m.renderOrder = -1000 + i; m.frustumCulled = false; m.visible = false; sc.add(m); return m; });
  r.renderBufferDirect = (cam, scene, geo, mat, obj, group) => {
    if (!HOLE.on || !mat.userData.see || mat.transparent) { draw(cam, scene, geo, mat, obj, group); return; }
    const p = plain(mat), hit = touches(obj, geo, cam); p.stencilWrite = hit; p.stencilFunc = THREE.NotEqualStencilFunc; draw(cam, scene, geo, p, obj, group); if (!hit) return;
    r.getDrawingBufferSize(sz); const q = holeRect(uSee.value, cam.projectionMatrix.elements, sz.x, sz.y); if (!q) return;   // 두 번째는 원이 든 네모 안만
    gl.enable(gl.SCISSOR_TEST); gl.scissor(q[0], q[1], q[2], q[3]); Object.assign(mat, STEN); draw(cam, scene, geo, mat, obj, group); mat.stencilWrite = false; gl.disable(gl.SCISSOR_TEST);
  };
}
/** 매 칸: 원을 주인공·대상 자리에, 카메라를 보게 */
export function holeAt(cam: THREE.Camera) { disc.forEach((m, i) => { const h = uSee.value[i]; m.visible = HOLE.on && h.w > 0 && h.z < -.2; if (!m.visible) return; m.position.set(h.x, h.y, h.z).applyMatrix4(cam.matrixWorld); m.quaternion.setFromRotationMatrix(cam.matrixWorld); m.scale.setScalar(h.w * GROW); }); }
