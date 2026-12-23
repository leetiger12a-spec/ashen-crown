// 뼈 부품(망령·리치가 같이 씀): 머리뼈, 뼈 손
import * as THREE from 'three';
import { PI } from './cloth3d.ts';
import { Sculpt, bx } from './sculpt3d.ts';
import { type Forge, J, sm, bell, type Mt, type W } from './knight3d.ts';
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), H: W = [['head', 1]];
/** 머리뼈: 눈두덩·광대·코구멍·이. h 칸 크기, dark 어둠에 잠긴 만큼(0~1), eye 눈빛 재질과 크기 */
export function boneHead(F: Forge, h: number, B: Mt, EYE: Mt, dark = 0, eye = 1) {
  const S = new Sculpt(); S.add([0, 1.942, -.012], [.078, .084, .094], .03, H); S.add([0, 1.878, .036], [.05, .058, .05], .03, H); S.add([0, 1.968, .045], [.055, .035, .035], .03, H); S.rod([V(0, 1.9, .092), V(0, 1.886, .1)], () => .008, .01, H, 2);
    for (const k of [1, -1]) { S.rod([V(k * .008, 1.926, .09), V(k * .036, 1.936, .083), V(k * .064, 1.922, .05)], u => .0095 - .002 * u, .012, H, 6); S.rod([V(k * .024, 1.874, .084), V(k * .05, 1.878, .064), V(k * .07, 1.888, .018)], () => .0088, .01, H, 6); S.rod([V(k * .06, 1.862, -.004), V(k * .054, 1.815, .02), V(k * .026, 1.786, .066), V(0, 1.783, .076)], u => .0105 + .002 * u, .01, H, 9); S.cut([k * .034, 1.904, .09], [.0215, .0185, .034], .008); S.cut([k * .052, 1.845, .052], [.013, .026, .024], .014); S.cut([k * .0055, 1.866, .098], [.0055, .0125, .02], .004, [0, 0, k * -.25]); }
    S.cut([0, 1.822, .1], [.034, .0065, .05], .006);
  F.L.push(S.mesh(h, bx([0, 1.895, .012], [.1, .15, .148]), B, p => ({ shade: 1 - dark * .5 * (1 - sm(.02, .1, p.z)) })));
  for (const [y, q, z] of [[1.835, .0095, .002], [1.812, .0085, -.004]]) for (let i = 0; i < 10; i++) { const a = (i - 4.5) * .2; F.ball([Math.sin(a) * .036, y, .038 + Math.cos(a) * .046 + z], [.0036, q, .0036], B, H, { seg: 8 }); }
  for (const k of [1, -1]) { F.ball([k * .034, 1.903, .06], [.0125 * eye, .0085 * eye, .008 * eye], EYE, H, { seg: 14, rot: [0, 0, k * .3] }); if (dark < 1) F.ball([k * .034, 1.905, .049], [.021, .0175, .0135], [0x030304, 0, 1, 5], H, { seg: 16, rot: [0, k * .3, k * .3] }); }
}
/** 뼈 손과 팔뚝 끝: 손목 잔뼈, 손등뼈, 마디 불거진 긴 손가락. up: 팔뚝뼈가 시작하는 자리(0 팔꿈치) */
export function boneHand(F: Forge, k: number, B: Mt, up = .4) {
  const s = k > 0 ? 'L' : 'R', fa = J['farm' + s], ha = J['hand' + s], d = ha.clone().sub(fa).normalize(), hw: W = [['hand' + s, 1]], fw: W = [['farm' + s, 1]];
  for (const q of [1, -1]) F.tube([fa.clone().lerp(ha, up).add(V(q * .012, 0, 0)), fa.clone().lerp(ha, .75).add(V(q * .017, 0, .004)), ha.clone().add(V(q * .0125, .004, 0))], u => .0082 + .0045 * bell(u, 1, .14), B, fw, 14, 10);
  for (let i = 0; i < 6; i++) { const x = (i % 3 - 1) * .0125, y = i < 3 ? -.004 : -.018; F.ball([ha.x + x, ha.y + y, ha.z + .002 + .003 * (i % 2)], [.0082, .0085, .0095], B, hw, { seg: 10 }); }
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .0195, L = [.88, 1, .96, .8][k > 0 ? i : 3 - i], a = ha.clone().add(V(x * .6, 0, 0)).addScaledVector(d, .02), kn = ha.clone().add(V(x, 0, .006)).addScaledVector(d, .084), q = [kn, kn.clone().add(V(x * .35, 0, .012)).addScaledVector(d, .052 * L), kn.clone().add(V(x * .5, 0, .038)).addScaledVector(d, .092 * L), kn.clone().add(V(x * .55, 0, .082)).addScaledVector(d, .124 * L)];
    const bone = (A: THREE.Vector3, E: THREE.Vector3, r: number) => F.tube([A, A.clone().lerp(E, .5).add(V(0, 0, -.0012)), E], u => r * (1 + .55 * bell(u, .04, .13) + .45 * bell(u, .95, .11) - .12 * Math.sin(u * PI)), B, hw, 12, 9); bone(a, kn, .0062); bone(q[0], q[1], .0064); bone(q[1], q[2], .0057); F.tube([q[2], q[2].clone().lerp(q[3], .5).add(V(0, -.005, 0)), q[3]], u => .0068 * (1 - .95 * u ** 1.3) + .0012 * bell(u, .05, .1), B, hw, 12, 9); for (const [p, r] of [[kn, .0088], [q[1], .0078], [q[2], .007]] as const) F.ball([p.x, p.y, p.z], [r, r, r], B, hw, { seg: 10 }); }
  { const a = ha.clone().add(V(-k * .014, 0, .008)).addScaledVector(d, .015), b = ha.clone().add(V(-k * .04, 0, .03)).addScaledVector(d, .045), c = ha.clone().add(V(-k * .046, 0, .062)).addScaledVector(d, .08), e = ha.clone().add(V(-k * .034, 0, .096)).addScaledVector(d, .102); F.tube([a, a.clone().lerp(b, .5), b], u => .0072 * (1 + .45 * bell(u, 0, .15) + .45 * bell(u, 1, .15)), B, hw, 10, 9); F.tube([b, b.clone().lerp(c, .5), c], u => .0064 * (1 + .45 * bell(u, 0, .15) + .4 * bell(u, 1, .15)), B, hw, 10, 9); F.tube([c, c.clone().lerp(e, .5).add(V(-k * .003, 0, 0)), e], u => .0068 * (1 - .95 * u ** 1.3), B, hw, 10, 9); }
}
