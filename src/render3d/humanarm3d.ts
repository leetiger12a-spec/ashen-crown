// 사람 변신의 손에 드는 것(235, 2026-12-30 사용자 "무기도 바뀌게"): 낀 무기와 같은 모양의 칼을 쥐어 줌. 종류(단검·세검·장검·대검)는 heft wepKind.
// 몸과 같은 뼈대에 묶은 조각이라 동작을 그대로 따라감. 몇몇 몸은 대검을 낄 때 제 무기(도끼창·금장식 대검)를 들고 날 빛깔만 낀 무기를 따르며, 철기병은 방패를 듦(두 손 무기면 등에 멤).
import * as THREE from 'three';
import { wepKind, type WepKind } from '../data/heft.ts';
import { GRIP, knightSkin } from './knight3d.ts';
import { SEX, asFem, femBones } from './humansex3d.ts';
import { HB, HJ as MJ, carveArm, type OwnArm } from './human3d.ts';
import { swordGeoOf, swordOf } from './sword3d.ts';

/** 몸 이름 뒤 2 는 두 손 자세 */
export const baseOf = (mid: string) => mid.replace(/2$/, '');
const root = (mid: string) => baseOf(mid).replace(/f$/, ''), FJ = Object.fromEntries(femBones(HB).map(b => [b[0], new THREE.Vector3(b[2], b[3], b[4])])) as typeof MJ, hands = () => (SEX.f ? FJ : MJ);
const OWN1: Record<string, OwnArm> = { iron: 'shield' }, OWN2: Record<string, OwnArm> = { iron: 'back', argent: 'halberd', obsidh: 'lordsword' };
/** 종류 → [날 길이, 굵기, 손잡이 길이] */
const SIZE: Record<WepKind, [number, number, number?]> = { dagger: [.42, .95], thin: [1, 1.05], long: [.9, 1.12], great: [1.16, 1.6, .4] };
const HR = HB.findIndex(b => b[0] === 'handR'), CH = new Map<string, THREE.BufferGeometry>();
/** 게임의 칼을 오른손 손바닥에: 날은 자루 방향, 넓은 면은 몸 옆 */
export function handSword(id: string | undefined): THREE.BufferGeometry {
  const k = `s:${id}:${SEX.f}`, HJ = hands(); let g = CH.get(k); if (g) return g; const [L, w, h] = SIZE[wepKind(id)], palm = HJ.handR.clone().add(HJ.handR.clone().sub(HJ.farmR).normalize().multiplyScalar(.064)), y = GRIP.R.clone().normalize(), z = new THREE.Vector3(1, 0, 0).addScaledVector(y, -y.x).normalize(), M = new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z).setPosition(palm);
  g = swordGeoOf(L, w, id, h).clone().applyMatrix4(M); const n = g.attributes.position.count, I = new Uint16Array(n * 4), W = new Float32Array(n * 4); for (let i = 0; i < n; i++) { I[i * 4] = HR; W[i * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); CH.set(k, g); return g;
}
/** 몸 mid 가 무기 id 를 꼈을 때 손에 드는 것. own 은 몸과 같은 재질, sword 는 기사 칼 재질 */
export function armsOf(mid: string, id: string | undefined, lite: boolean): { own?: THREE.BufferGeometry; sword?: THREE.BufferGeometry } {
  if (baseOf(mid).endsWith('f') && !SEX.f) return asFem(() => armsOf(mid, id, lite));
  const two = mid.endsWith('2'), o = (two ? OWN2 : OWN1)[root(mid)], weapon = o === 'halberd' || o === 'lordsword'; if (!o) return { sword: handSword(id) };
  const s = swordOf(id), k = `${o}:${lite}:${SEX.f}:${weapon ? id : ''}`; let g = CH.get(k); if (!g) CH.set(k, g = carveArm(o, lite, weapon ? s.s : undefined, weapon && s.glow ? s.p : undefined)); return { own: g, sword: weapon ? undefined : handSword(id) };
}
/** 변신한 몸 o 에 무기를 붙임(바꿔 낄 때마다 다시). blade 는 칼 재질(한 번 만들어 다시 씀) */
export function armOn(o: THREE.Object3D, mid: string, id: string | undefined, lite: boolean, time: { value: number }, blade?: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  const old: THREE.Object3D[] = []; let me: THREE.SkinnedMesh | undefined; o.traverse(n => { if (n.name === 'formarm') old.push(n); else if (!me && (n as THREE.SkinnedMesh).isSkinnedMesh && !n.userData.xr) me = n as THREE.SkinnedMesh; }); for (const n of old) n.removeFromParent();
  if (!blade) { blade = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }); knightSkin(blade, time, true); } if (!me) return blade; const { own, sword } = armsOf(mid, id, lite), B = me;
  for (const [g, m] of [[own, B.material], [sword, blade]] as const) if (g) { const s = new THREE.SkinnedMesh(g, m); s.name = 'formarm'; s.frustumCulled = false; s.castShadow = B.castShadow; s.bind(B.skeleton, B.bindMatrix); B.parent!.add(s); } return blade;
}
