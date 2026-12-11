import type { Object3D } from 'three';
/** rig3d.py 로 내보낸 glb 는 뼈대 뿌리(rig) 노드에 쓰러지는 동작(die) 첫 칸의 기울기(-35°)가 기본 자세로 남아 있음.
 *  대기·걷기·공격 동작은 뿌리를 안 움직여 그 기울기를 그대로 써서 캐릭터가 35° 누운 채 움직였음 → 뿌리를 똑바로 세움(die 는 자기 각도를 따로 가짐) */
export function upright(root: Object3D) { const r = root.getObjectByName('rig'); if (r) r.quaternion.identity(); }
