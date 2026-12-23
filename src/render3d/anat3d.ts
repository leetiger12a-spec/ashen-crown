// 사람꼴 몬스터의 팔다리 해부(v96, sculpt3d): 뼈·근육·힘줄·손가락 마디·발가락. 구울·거머리인·임프·고블린이 뼈 자리(J)와 굵기만 달리해 같이 씀.
import * as THREE from 'three';
import { bell, sm, type Forge, type Mt, type W } from './knight3d.ts';
import { bx, type Sculpt } from './sculpt3d.ts';

export type JJ = Record<string, THREE.Vector3>;
/** g 뼈 굵기, m 근육, f 살(지방), claw 발톱 길이 */
export interface Bulk { g: number; m: number; f: number; claw: number; len?: number }
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const joint = (a: string, b: string, y: number, w = .06): W => p => { const t = sm(y - w, y + w, p.y); return [[a, 1 - t], [b, t]]; };
/** 팔. grip 이면 손은 만들지 않음(쥔 주먹은 따로) */
export function arm(S: Sculpt, F: Forge, J: JJ, s: 'L' | 'R', b: Bulk, claw: Mt, grip = false) {
  const k = s === 'L' ? 1 : -1, ua = J['uarm' + s], fa = J['farm' + s], ha = J['hand' + s], L = ua.distanceTo(fa) / .35, g = b.g, m = b.m, w = joint('farm' + s, 'uarm' + s, fa.y), sw: W = [['uarm' + s, .62], ['chest', .38]], d = ha.clone().sub(fa).normalize(), at = (a: THREE.Vector3, e: THREE.Vector3, t: number, x = 0, z = 0) => a.clone().lerp(e, t).add(V(k * x, 0, z)), fw: W = [['farm' + s, 1]];
  // 뼈대와 어깨
  S.rod([ua.clone(), at(ua, fa, .5, .006, .004), fa.clone()], u => (.029 - .003 * u - (1 - b.f) * .009 * Math.sin(u * Math.PI) + .014 * b.f) * g, .02, w, 8); S.rod([fa.clone(), at(fa, ha, .5, .004), ha.clone()], u => (.026 - .004 * u - (1 - b.f) * .006 * Math.sin(u * Math.PI) + .01 * b.f) * g, .02, w, 8);
  S.add(ua.clone().add(V(k * .006, .0, 0)), [.044 * g, .046 * g, .046 * g], .04, sw);
  S.mus(ua.clone().add(V(k * .004, .035, .004)), at(ua, fa, .52, .022, .004), .043 * m, .02, sw, 1.12); S.mus(ua.clone().add(V(-k * .012, .022, .03)), at(ua, fa, .42, .014, .02), .028 * m, .022, sw); S.mus(ua.clone().add(V(-k * .005, .02, -.036)), at(ua, fa, .42, .014, -.016), .028 * m, .022, sw);   // 삼각근 세 갈래
  S.mus(at(ua, fa, .2, 0, .02), at(ua, fa, .94, 0, .02), .033 * m, .011, w, 1.15); S.mus(at(ua, fa, .16, .004, -.022), at(ua, fa, .84, .006, -.024), .032 * m, .011, w); S.mus(at(ua, fa, .3, .02, -.012), at(ua, fa, .8, .018, -.014), .019 * m, .014, w);   // 이두·삼두
  // 아래팔: 바깥 굽힘근, 안쪽, 힘줄, 팔꿈치 뼈
  S.mus(at(ua, fa, .86, .02, .012), at(fa, ha, .52, .016, .012), .031 * m, .01, w); S.mus(at(fa, ha, .02, -.014, .008), at(fa, ha, .56, -.01, .014), .027 * m, .01, w); S.mus(at(fa, ha, .04, .006, -.018), at(fa, ha, .6, .006, -.012), .023 * m, .014, w);
  S.add(fa.clone().add(V(k * .002, .004, -.03 * g)), [.017 * g, .022 * g, .015 * g], .018, w); S.add(fa.clone().add(V(k * .026 * g, .006, 0)), [.013 * g, .016 * g, .015 * g], .018, w); S.add(ha.clone().addScaledVector(d, -.012).add(V(k * .016 * g, 0, -.008)), [.01 * g, .012 * g, .011 * g], .012, fw);
  if (b.f < .5) { S.rod([at(fa, ha, .5, .004, .02), at(fa, ha, .8, .001, .019), ha.clone().add(V(0, 0, .013))], () => .0036 * g, .008, fw, 5); S.rod([at(fa, ha, .45, -.008, .021), at(fa, ha, .8, -.007, .018), ha.clone().add(V(-k * .006, 0, .013))], () => .0032 * g, .008, fw, 5); S.rod([at(ua, fa, .3, .012, .038 * m), at(ua, fa, .6, .004, .046 * m), at(ua, fa, .9, -.002, .034 * m), at(fa, ha, .2, .012, .03 * m), at(fa, ha, .4, .006, .028 * m)], () => .0026, .005, w, 12); }   // 손목 힘줄, 팔 핏줄
  if (grip) return;
  // 손: 손등·손바닥, 손가락뼈, 마디 굵은 손가락, 엄지
  const hw: W = [['hand' + s, 1]], T = L * (b.len ?? 1), hg = g, pc = ha.clone().addScaledVector(d, .048 * T).add(V(0, 0, .008));
  S.rod([ha.clone().addScaledVector(d, -.02), ha.clone().addScaledVector(d, .02)], () => .022 * hg, .02, hw, 2); S.add(pc, [.037 * hg, .046 * T, .0175 * hg], .02, hw); S.add(pc.clone().add(V(-k * .026 * hg, .012, .012)), [.016 * hg, .03 * T, .016 * hg], .014, hw, [0, 0, k * .35]);
  for (let i = 0; i < 4; i++) {
    const o = (i - 1.5) * .0205 * hg, l = [.92, 1.06, 1, .8][i] * T, sp = (i - 1.5) * .013 * T, kn = ha.clone().add(V(o, -.082 * T - Math.abs(i - 1.4) * -.004, .012)), a = kn.clone().add(V(sp * .7, -.044 * l, .004)), c = a.clone().add(V(sp * .6, -.033 * l, .02)), e = c.clone().add(V(sp * .3, -.02 * l, .026));
    S.rod([ha.clone().add(V(o * .5, -.016, -.006)), kn.clone().add(V(0, .004, -.008))], () => .0058 * hg, .01, hw, 3);
    S.rod([kn, a, c, e], u => (.0118 - .0026 * u + .0022 * (bell(u, .02, .07) + bell(u, .42, .07) + bell(u, .74, .06))) * hg, .006, hw, 14);
    nail(F, c, e, b.claw * l, .0098 * hg, hw, claw);
  }
  { const a = ha.clone().add(V(-k * .026 * hg, -.026 * T, .018)), c = a.clone().add(V(-k * .02, -.036 * T, .022)), e = c.clone().add(V(-k * .004, -.032 * T, .018)); S.rod([ha.clone().add(V(-k * .01, -.008, .01)), a, c, e], u => (.015 - .004 * u + .0022 * (bell(u, .36, .07) + bell(u, .7, .07))) * hg, .009, hw, 12); nail(F, c, e, b.claw * .8 * T, .011 * hg, hw, claw); }
}
/** 손톱·발톱: 살에서 돋아 휘어 뾰족해짐 */
function nail(F: Forge, c: THREE.Vector3, e: THREE.Vector3, len: number, r: number, w: W, m: Mt) {
  const d = e.clone().sub(c).normalize(), a = e.clone().addScaledVector(d, -.012); F.tube([a, e.clone().addScaledVector(d, len * .35).add(V(0, .004, .004)), e.clone().addScaledVector(d, len * .75).add(V(0, -.002, .012)), e.clone().addScaledVector(d, len).add(V(0, -.014, .012))], u => r * (1.02 - .96 * u ** 1.4), m, w, 10, 9, false, .82);
}
/** 다리와 발(발가락 n 개) */
export function leg(S: Sculpt, F: Forge, J: JJ, s: 'L' | 'R', b: Bulk, claw: Mt, toes = 4) {
  const k = s === 'L' ? 1 : -1, th = J['thigh' + s], sh = J['shin' + s], ft = J['foot' + s], L = th.distanceTo(sh) / .47, g = b.g, m = b.m, at = (a: THREE.Vector3, e: THREE.Vector3, t: number, x = 0, z = 0) => a.clone().lerp(e, t).add(V(k * x, 0, z)), an = ft.y + .06;
  const w: W = p => { const kn = sm(sh.y - .07, sh.y + .07, p.y), hp = .55 * sm(th.y - .16 * L, th.y + .05, p.y), fo = 1 - sm(an - .055, an + .05, p.y); return ([['hips', hp], ['thigh' + s, kn * (1 - hp)], ['shin' + s, (1 - kn) * (1 - fo)], ['foot' + s, (1 - kn) * fo]] as [string, number][]).filter(e => e[1] > .001); };
  S.rod([th.clone().add(V(k * .012, .01, 0)), at(th, sh, .5, .008, .004), sh.clone()], u => (.048 - .011 * u - (1 - b.f) * .012 * Math.sin(u * Math.PI) + .024 * b.f * (1 - u * .6)) * g, .022, w, 8); S.rod([sh.clone(), at(sh, ft, .5, .002, -.016), ft.clone().add(V(0, .01, -.012))], u => (.034 - .008 * u - (1 - b.f) * .008 * Math.sin(u * Math.PI) + .012 * b.f) * g, .02, w, 8);
  S.mus(at(th, sh, .02, .034, .016), at(th, sh, .94, .02, .022), .046 * m, .013, w); S.mus(at(th, sh, .1, -.016, .026), at(th, sh, .97, -.022, .026), .043 * m, .013, w); S.mus(at(th, sh, .08, .01, .046), at(th, sh, .9, 0, .038), .034 * m, .011, w); S.mus(at(th, sh, .02, .0, -.036), at(th, sh, .96, .006, -.022), .046 * m, .022, w); S.mus(at(th, sh, .0, -.03, -.01), at(th, sh, .6, -.03, -.004), .038 * m, .025, w);   // 허벅지
  S.add(sh.clone().add(V(0, .006, .034 * g)), [.024 * g, .029 * g, .015 * g], .014, w); S.add(sh.clone().add(V(0, -.04 * L, .026 * g)), [.015 * g, .018 * g, .012 * g], .014, w); for (const q of [1, -1]) S.add(sh.clone().add(V(q * .029 * g, .004, .004)), [.014 * g, .024 * g, .02 * g], .018, w);   // 무릎뼈와 관절
  S.mus(at(sh, ft, -.02, -.014, -.034), at(sh, ft, .62, -.008, -.042), .031 * m, .016, w); S.mus(at(sh, ft, .0, .018, -.03), at(sh, ft, .54, .012, -.038), .028 * m, .016, w); S.rod([at(sh, ft, .1, .004, .03 * g), at(sh, ft, .5, .004, .0135 * g), at(sh, ft, .86, 0, .012)], u => (.0095 - .003 * u) * g, .012, w, 7); S.rod([at(sh, ft, .5, 0, -.05 * m), at(sh, ft, .8, 0, -.036), V(ft.x, .06, ft.z - .044)], u => .013 * g - .002 * Math.sin(u * 3), .02, w, 6);   // 장딴지, 정강이뼈, 아킬레스건
  const fw: W = [['foot' + s, 1]], z0 = ft.z, x0 = ft.x, T = L * (b.len ?? 1); for (const q of [1, -1]) S.add([x0 + q * .03 * g, ft.y - .012, z0 - .008], [.0125 * g, .016 * g, .015 * g], .014, fw);   // 복사뼈
  S.add([x0, .034, z0 - .028], [.029 * g, .034, .034], .03, fw); S.rod([V(x0, ft.y + .03, z0 - .014), V(x0, .05, z0 - .024)], () => .027 * g, .025, fw, 3); S.rod([V(x0, ft.y - .015, z0 + .0), V(x0 + k * .002, .07, z0 + .045 * T), V(x0 + k * .004, .04, z0 + .1 * T)], u => (.034 - .009 * u) * g, .025, fw, 6); S.add([x0 + k * .003, .032, z0 + .085 * T], [.047 * g, .025, .05 * T], .022, fw); S.cut([x0 - k * .03, .0, z0 + .03], [.02, .016, .045], .02);
  for (let i = 0; i < toes; i++) { const t = (i - (toes - 1) / 2) * k, big = i === 0, r = (big ? .0165 : .0135 - .0008 * i) * g, a = V(x0 + t * .0235 * g + k * .003, .034, z0 + .112 * T - i * .005), c = a.clone().add(V(t * .006, .012, .03 * T)), e = c.clone().add(V(t * .005, -.016, .026 * T)); S.rod([V(x0 + t * .014, .058, z0 + .05 * T), a.clone().add(V(0, .014, -.012))], () => .0055 * g, .01, fw, 3); S.rod([a, c, e], u => r * (1 - .18 * u) + .0018 * bell(u, .5, .12), .008, fw, 9); nail(F, c, e, b.claw * .62 * (big ? 1.1 : 1), r * .82, fw, claw); }
}
/** 손과 발, 머리를 촘촘히 뜨는 상자 */
export const finesse = (J: JJ, head: THREE.Box3, hands: ('L' | 'R')[] = ['L', 'R']) => [head, ...hands.map(s => bx(J['hand' + s].clone().add(V(0, -.075, .03)), [.095, .125, .1]))];
