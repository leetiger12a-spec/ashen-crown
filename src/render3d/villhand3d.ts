// 291 마을 사람의 손: 물건이 먼저 자리를 잡고, 쥔 손이 그 손잡이를 따라감(두 마디 팔 맞추기). 손과 물건이 어느 순간에도 떨어지지 않음.
// 대장장이(망치·집게), 창고지기(손잡이 달린 상자), 농부 아내(모종삽). 몸 숙이기·쪼그리기도 여기서 더함
import * as THREE from 'three';
import { J, gripAt } from './folkbody3d.ts';
import { ik } from './formlimb3d.ts';
import type { Pose } from './beast3d';

type P3 = THREE.Vector3; type S1 = 'L' | 'R';
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0);
export const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 손잡이 방향 y, 앞면 z 로 세운 자세 */
export const aim = (y: P3, z: P3) => { const a = y.clone().normalize(), c = z.clone().addScaledVector(a, -z.dot(a)).normalize(), b = a.clone().cross(c); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(b, a, c)); };

/** 동작(믹서)이 정한 자세 위에 더하는 자세. undo 로 되돌린 뒤 믹서를 돌려야 쌓이지 않음 */
export class Poser {
  private b = new Map<string, THREE.Object3D>(); private keep = new Map<THREE.Object3D, [P3, THREE.Quaternion]>(); o: THREE.Object3D; fem: boolean;
  constructor(o: THREE.Object3D, fem = false) { this.o = o; this.fem = fem; o.traverse(n => { if ((n as THREE.Bone).isBone) this.b.set(n.name, n); }); }
  undo() { for (const [n, [p, q]] of this.keep) { n.position.copy(p); n.quaternion.copy(q); } this.keep.clear(); }
  at(n: string) { const x = this.b.get(n)!; if (!this.keep.has(x)) this.keep.set(x, [x.position.clone(), x.quaternion.clone()]); return x; }
  bone(n: string) { return this.b.get(n)!; }
  /** 뼈를 부모 기준으로 더 돌림 */
  turn(n: string, x: number, y = 0, z = 0) { const b = this.at(n); b.quaternion.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z))); }
  /** 몸을 낮춤: 발은 제자리, 무릎이 앞으로. drop·back 은 몸 좌표(키 1.8) */
  squat(drop: number, back: number, lean: number) {
    if (drop < .002 && Math.abs(lean) < .002) return; const o = this.o; o.updateMatrixWorld(true); const F = (['L', 'R'] as const).map(s => { const f = this.bone('foot' + s); return { p: f.getWorldPosition(V(0, 0, 0)), q: f.getWorldQuaternion(new THREE.Quaternion()) }; });
    const h = this.at('hips'); h.position.y -= drop; h.position.z -= back; this.turn('hips', lean * .45); h.updateWorldMatrix(true, false); const inv = h.matrixWorld.clone().invert(), hq = h.getWorldQuaternion(new THREE.Quaternion()).invert();
    (['L', 'R'] as const).forEach((s, i) => { const P: Pose = {}, n: [string, string, string] = ['thigh' + s, 'shin' + s, 'foot' + s]; ik(P, J, n, F[i].p.clone().applyMatrix4(inv).add(J.hips), V(s === 'L' ? .18 : -.18, .1, 1), hq.clone().multiply(F[i].q)); for (const k of n) this.at(k).quaternion.copy(P[k].q!); });
    this.turn('spine', lean * .55);
  }
  /** 손이 손잡이를 쥠: G 손잡이 가운데, D 방향(엄지 쪽), F 손가락이 나가는 쪽(없으면 팔이 뻗은 쪽), w 얼마나, pole 팔꿈치가 나갈 쪽. 모두 세상 좌표 */
  hold(s: S1, G: P3, D: P3, w = 1, F?: P3, pole?: P3) {
    if (w <= .001) return; const ch = this.bone('chest'); ch.updateWorldMatrix(true, false); const inv = ch.matrixWorld.clone().invert(), k = gripAt(s, this.fem), h = J['hand' + s], g = G.clone().applyMatrix4(inv).add(J.chest), d = D.clone().transformDirection(inv), po = (pole ?? V(0, 0, 0)).clone(), B0 = aim(k.d, k.e).invert();
    if (pole) po.transformDirection(inv); else po.set(s === 'L' ? .6 : -.6, -.5, -.7); const c = k.c.clone().sub(h), names: [string, string, string] = ['uarm' + s, 'farm' + s, 'hand' + s]; let e = F ? F.clone().transformDirection(inv) : g.clone().sub(J[names[0]]), P: Pose = {};
    for (let i = 0; i < (F ? 1 : 4); i++) { const Q = aim(d, e).multiply(B0), wr = g.clone().sub(c.clone().applyQuaternion(Q)); P = {}; ik(P, J, names, wr, po, Q); const q1 = P[names[0]].q!, el = J[names[1]].clone().sub(J[names[0]]).applyQuaternion(q1).add(J[names[0]]); e = wr.clone().sub(el); }
    for (const n of names) this.at(n).quaternion.slerp(P[n].q!, w);
  }
  /** 지금 손이 쥔 자리(세상 좌표): 시험과 확인에 씀 */
  palm(s: S1) { const h = this.bone('hand' + s); h.updateWorldMatrix(true, false); const k = gripAt(s, this.fem); return { c: k.c.clone().sub(J['hand' + s]).applyMatrix4(h.matrixWorld), d: k.d.clone().transformDirection(h.matrixWorld) }; }
}

/** 물건의 자리: p 손잡이 가운데(상자는 상자 가운데), q 자세(y = 손잡이, z = 앞면) */
export interface At { p: P3; q: THREE.Quaternion }
const mix = (a: At, b: At, t: number): At => ({ p: a.p.clone().lerp(b.p, t), q: a.q.clone().slerp(b.q, t) });
/** 사람 앞쪽 좌표: f 앞, r 오른쪽 */
export interface Fr { x: number; z: number; f: P3; r: P3; k: number }
export const frame = (x: number, z: number, yaw: number, k: number): Fr => { const f = V(Math.sin(yaw), 0, Math.cos(yaw)); return { x, z, f, r: V(-f.z, 0, f.x), k }; };
const on = (o: Fr, r: number, y: number, f: number) => V(o.x, y, o.z).addScaledVector(o.r, r).addScaledVector(o.f, f), dir = (o: Fr, r: number, y: number, f: number) => V(0, y, 0).addScaledVector(o.r, r).addScaledVector(o.f, f).normalize();

/* ---------- 대장장이 ---------- */
export const HAMMER = { len: .34, face: .118, T: 1.3, hit: .7 };
/** 망치질 한 번(u 0~1): 천천히 들었다가 HIT 에서 쇠 위에 닿고 살짝 튐. 돌려주는 값 = 든 만큼(0 닿음, 1 다 듦) */
export const lift = (u: number) => u < .5 ? sm(-.06, .5, u) : u < HAMMER.hit ? 1 - ((u - .5) / (HAMMER.hit - .5)) ** 2.2 : .1 * Math.sin(Math.min(1, (u - HAMMER.hit) / .16) * Math.PI) + .0 + sm(.94, 1.5, u) * .0;
/** 든 만큼에 따른 망치 자리. iron = 달군 쇠 윗면 가운데 */
export function hammerAt(o: Fr, iron: P3, q: number): At {
  const D0 = dir(o, -.2, .03, 1), F0 = V(0, -1, 0), a: At = { p: iron.clone().addScaledVector(D0, -HAMMER.len).add(V(0, HAMMER.face + .004, 0)), q: aim(D0, F0) }, b: At = { p: on(o, .4, 1.47 * o.k, .27), q: aim(dir(o, .12, .86, -.42), dir(o, 0, .45, .85)) }, c = on(o, .32, 1.36 * o.k, .56);
  const t = q, p = a.p.clone().multiplyScalar((1 - t) ** 2).addScaledVector(c, 2 * t * (1 - t)).addScaledVector(b.p, t * t); return { p, q: a.q.clone().slerp(b.q, t) };
}
export const TONGS = { len: .47 };
export function tongsAt(o: Fr, jaw: P3): At { const T = dir(o, .3, -.52, .8); return { p: jaw.clone().addScaledVector(T, -TONGS.len), q: aim(T, V(0, -1, 0)) }; }
/** 대장장이 한 장면. w 0 쉼 → 1 망치질(먼저 손이 가고, 쥔 뒤에 물건이 움직임) */
export function smithPose(P: Poser, o: Fr, u: number, w: number, iron: P3, jaw: P3, rest: [At, At]): { ham: At; ton: At; grip: boolean } {
  const h = sm(0, .45, w), m = sm(.45, 1, w), q = lift(u), ham = mix(rest[0], hammerAt(o, iron, q), m), ton = mix(rest[1], tongsAt(o, jaw), m);
  P.squat(.035 * h, .05 * h, (.40 - .16 * q * m) * h); P.turn('chest', 0, (.10 - .3 * q * m) * h, 0); const hd = P.at('head'); hd.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(.22, .12 * q, 0)), h);
  const axis = (a: At) => Y.clone().applyQuaternion(a.q), face = (a: At) => V(0, 0, 1).applyQuaternion(a.q);
  P.hold('R', ham.p, axis(ham), h, face(ham), dir(o, .9, -.55, -.45)); P.hold('L', ton.p, axis(ton), h, undefined, dir(o, -.8, -.5, -.4)); return { ham, ton, grip: h > .6 };
}

/* ---------- 창고지기 상자 ---------- */
export const CRATE = { h: .2, bar: .245, back: -.06, base: .5 };
/** l 0 받침 위에 놓임 → 1 가슴 앞에 듦. 앞쪽 0.35 동안은 허리를 숙여 손잡이를 쥐고, 그 뒤에 들어 올림 */
export function cratePose(P: Poser, o: Fr, l: number, rest: At): At {
  const h = sm(0, .36, l), up = sm(.4, 1, l), bend = h * (1 - up); P.squat(.2 * bend, .1 * bend, .92 * bend - .07 * up); if (bend > 0) P.turn('head', -.25 * bend);
  P.o.updateMatrixWorld(true); const bob = P.bone('chest').getWorldPosition(V(0, 0, 0)), base = on(o, 0, 1.03 * o.k, .385 * o.k), yq = new THREE.Quaternion().setFromAxisAngle(Y, Math.atan2(o.f.x, o.f.z)); if (up > .99) base.y += (bob.y - J.chest.y * o.k) * .7;
  const held: At = { p: base, q: yq }, t = sm(.4, .9, l), box: At = { p: V(0, 0, 0), q: rest.q.clone().slerp(held.q, up) }; box.p.set(rest.p.x + (held.p.x - rest.p.x) * sm(.55, 1, l), rest.p.y + (held.p.y - rest.p.y) * t, rest.p.z + (held.p.z - rest.p.z) * sm(.55, 1, l));
  const D = V(0, 0, 1).applyQuaternion(box.q); for (const s of ['L', 'R'] as const) P.hold(s, V((s === 'L' ? 1 : -1) * CRATE.bar, .02, CRATE.back).applyQuaternion(box.q).add(box.p), D, h, undefined, dir(o, s === 'L' ? -.75 : .75, -.45, -.6)); return box;
}

/* ---------- 농부 아내 모종삽 ---------- */
export const TROWEL = { len: .3, T: 2.6 };
/** 흙을 파는 한 번(u): 찌르고, 젖히고, 들어 옮김. soil = 파는 자리의 흙 겉 */
export function trowelAt(o: Fr, soil: P3, u: number): At {
  const dig = sm(.12, .3, u) * (1 - sm(.56, .74, u)), pry = sm(.32, .54, u) * (1 - sm(.62, .86, u)), side = sm(.6, .82, u) * (1 - sm(.88, 1, u)), D = dir(o, -.1 * side, -.86 + .5 * pry + .2 * (1 - dig), .5 + .35 * pry);
  const tip = soil.clone().add(V(0, .12 - .19 * dig + .05 * pry, 0)).addScaledVector(o.r, .12 * side); return { p: tip.addScaledVector(D, -TROWEL.len), q: aim(D, dir(o, 0, .5, .86)) };
}
