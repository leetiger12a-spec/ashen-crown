// 235 사람 같은 기사 변신의 동작: 사람이 직접 한 걸음·칼질(Mixamo)을 옮긴 뒤 한 칸씩 고침. 무기를 쥔 두 손을 자루에 맞추고(두 마디 관절 계산), 서 있을 때는 저마다의 자세로 세우고, 망토는 몸이 숙여도 아래로 드리움.
import * as THREE from 'three';
import { GRIP } from './knight3d.ts';
import { V, type P3 } from './formkit3d.ts';
import { HB,  } from './human3d.ts';
import { femBones } from './humansex3d.ts';

/** 이름 뒤 f 는 여자 몸(자세는 같은 이름의 것을 씀) */
export type HumF = `${'scout' | 'sylvan' | 'strider' | 'tempst' | 'silvhi' | 'celest' | 'iron' | 'warden' | 'argent' | 'champ' | 'obsidh' | 'squire' | 'marsh' | 'prince' | 'regent' | 'eternal'}f` | `${'iron' | 'warden' | 'argent' | 'champ' | 'obsidh' | 'squire' | 'marsh' | 'prince' | 'regent' | 'eternal'}f2` | 'apprenf' | 'runesf' | 'arcanf' | 'bloodmf' | 'astrarf';
export type Hum = HumF | 'scout' | 'sylvan' | 'strider' | 'tempst' | 'silvhi' | 'celest' | 'squire' | 'squire2' | 'marsh' | 'marsh2' | 'prince' | 'prince2' | 'regent' | 'regent2' | 'eternal' | 'eternal2' | 'warden' | 'warden2' | 'champ' | 'champ2' | 'iron' | 'iron2' | 'argent' | 'argent2' | 'obsidh' | 'obsidh2';
/** 자세를 적어 둔 이름(남자 몸이 아직 없는 마법사도 자세는 있음) */
type Pose = Exclude<Hum, HumF> | 'appren' | 'runes' | 'arcan' | 'bloodm' | 'astrar';
type Act = 'idle' | 'walk' | 'run' | 'atk' | 'die'; type Q4 = THREE.Quaternion;
/** 손에 쥔 것이 놓일 자리: 골반 자리·방향 기준의 손바닥(x 왼쪽 +, y 땅에서, z 앞), 무기 끝 쪽 d, 넓은 면 n, 팔꿈치 쪽 pole */
interface Hold { p: [number, number, number]; d: [number, number, number]; n?: [number, number, number]; pole?: [number, number, number]; bob?: number; /** 골반 대신 가슴 방향을 따름 */ sway?: number }
interface Shield { p: [number, number, number]; face: [number, number, number]; pole?: [number, number, number] }
interface Way { R?: Hold; /** 빈 왼손이 짚을 자리(허리) */ L?: { p: [number, number, number]; pole: [number, number, number] }; /** 왼손이 자루를 쥘 자리(오른손에서 무기 끝 쪽이 +) */ grip?: number; S?: Shield; /** 망토가 뒤로 밀리는 각 */ lean?: number; wave?: number; /** 허리를 펴는 정도 */ up?: number; look?: number }
type Ways = Record<Act, Way>;
const POLE: [number, number, number] = [-.6, 0, -1], HIP: Way['L'] = { p: [.262, 1.2, .055], pole: [1, -.1, -.55] };
/** 한 손: 칼을 옆으로 내려 들고 섬. 방패가 있으면 앞세우고, 없으면 왼손은 허리에 */
/** 한 손 서기의 갈래(몸마다 다른 자태): 비스듬히 치켜듦, 얼굴 앞에 세움, 왼손을 가슴에, 왼팔을 벌림, 왼팔을 내림 */
const LOW: Way['L'] = { p: [.36, .93, .12], pole: [.7, 0, -1] }, STAND: Record<string, Way> = {
  ready: { R: { p: [-.42, 1.14, .3], d: [-.42, .88, .24], n: [1, 0, 0], pole: [-1, -.5, -.6] }, L: HIP }, salute: { R: { p: [-.27, 1.24, .32], d: [.06, 1, .08], n: [1, 0, 0], pole: [-1, -.7, -.1] }, L: LOW },
  chest: { R: { p: [-.4, .98, .2], d: [-.12, -.42, .9], n: [1, 0, 0], pole: POLE }, L: { p: [.06, 1.44, .27], pole: [1, -.7, .1] } }, open: { R: { p: [-.5, 1.02, .14], d: [-.5, -.5, .7], n: [1, 0, 0], pole: POLE }, L: { p: [.56, 1.12, .24], pole: [.6, -.4, -1] } }, low: { R: { p: [-.4, .98, .2], d: [-.12, -.42, .9], n: [1, 0, 0], pole: POLE }, L: LOW } };
const one = (cape: number, shield = false, st = ''): Ways => { const S = (p: Shield['p'], face: Shield['face']): Way => shield ? { S: { p, face, pole: [1, -.3, -.2] } } : {}; return {
  idle: { R: { p: [-.4, .98, .2], d: [-.12, -.42, .9], n: [1, 0, 0], pole: POLE }, ...STAND[st], ...(st ? {} : shield ? S([.16, 1.2, .36], [.45, .05, .9]) : { L: HIP }), up: shield ? .5 : .8, lean: .02 },
  walk: { R: { p: [-.42, 1.02, .2], d: [-.1, .55, .83], n: [1, 0, 0], pole: POLE, bob: .03 }, ...S([.18, 1.2, .35], [.55, .05, .85]), lean: .12 * cape },
  run: { R: { p: [-.44, 1.08, .16], d: [-.16, .8, .5], n: [1, 0, 0], pole: POLE, bob: .07 }, ...S([.2, 1.2, .34], [.6, .05, .8]), lean: .5 * cape, wave: cape, up: .4 }, atk: { lean: .16 * cape }, die: {} }; };
/** 두 손: 칼을 앞에 세워 겨눔(guard) 또는 땅에 짚음(rest). 걸을 때는 어깨에 멤 */
const two = (cape: number, rest = false): Ways => ({
  idle: rest ? { R: { p: [0, 1.215, .36], d: [0, -1, .03], n: [0, 0, 1], pole: [-1, -.35, -.1] }, grip: -.17, lean: .02, up: .9 } : { R: { p: [-.13, 1.08, .37], d: [.16, .9, .3], n: [1, 0, 0], pole: [-1, -.4, -.2] }, grip: -.17, lean: .02, up: .7 },
  walk: { R: { p: [-.33, 1.24, .33], d: [-.1, .74, -.66], n: [1, 0, 0], pole: [-.8, -1, -.1], bob: .015, sway: 1 }, lean: .12 * cape },
  run: { R: { p: [-.34, 1.26, .33], d: [-.1, .72, -.69], n: [1, 0, 0], pole: [-.8, -1, -.1], bob: .025, sway: 1 }, lean: .5 * cape, wave: cape, up: .4 }, atk: { grip: -.19, lean: .16 * cape }, die: {} });
/** 긴 자루(도끼창): 옆에 세워 짚음 */
const pole = (cape: number): Ways => ({
  idle: { R: { p: [-.47, 1.21, .22], d: [-.035, 1, .02], n: [0, 0, 1], pole: [-1, -.5, -.6] }, L: HIP, lean: .02, up: .8 },
  walk: { R: { p: [-.42, .98, .1], d: [-.04, .34, 1], n: [1, 0, 0], pole: [-.7, .2, -1], bob: .05 }, lean: .12 * cape },
  run: { R: { p: [-.44, 1.02, .06], d: [-.05, .3, 1], n: [1, 0, 0], pole: [-.7, .2, -1], bob: .09 }, lean: .5 * cape, wave: cape, up: .4 }, atk: { grip: -.46, lean: .16 * cape }, die: {} });
/** 활·지팡이: 손은 옮긴 동작 그대로 두고 망토만 */
const stick = (cape: number, up = 0): Ways => ({ idle: { lean: .02, up }, walk: { lean: .12 * cape, up: up * .5 }, run: { lean: .5 * cape, wave: cape, up: up * .5 }, atk: { lean: .1 * cape }, die: {} });
const WAY: Record<Pose, Ways> = { scout: stick(0.5, .55), sylvan: stick(1, .6), strider: stick(0.7, .7), tempst: stick(1, .7), silvhi: stick(1, .3), celest: stick(1, .85), appren: stick(0.3, .75), runes: stick(0.6, .75), arcan: stick(1, .75), bloodm: stick(1, .75), astrar: stick(1, .75), squire: one(0, false, 'low'), squire2: two(0, true), marsh: one(1), marsh2: two(1), prince: one(1, false, 'salute'), prince2: two(1), regent: one(1, false, 'chest'), regent2: two(1, true), eternal: one(1, false, 'open'), eternal2: two(1), warden: one(0), warden2: two(0, true), champ: one(1, false, 'ready'), champ2: two(1), iron: one(0, true), iron2: two(0), argent: one(1), argent2: pole(1), obsidh: one(1), obsidh2: two(1, true) };
/** 서 있을 때 무기를 땅에 짚는 몸(손 높이가 몸의 흔들림을 안 따름) */
const PLANT: Partial<Record<Pose, true>> = { argent2: true, obsidh2: true, warden2: true, squire2: true, regent2: true };
const BN = HB.map(b => b[0]), kit = (B: typeof HB) => { const J = Object.fromEntries(B.map(b => [b[0], V(b[2], b[3], b[4])])) as Record<string, P3>, palm = (s: 'L' | 'R') => J['hand' + s].clone().sub(J['farm' + s]).normalize().multiplyScalar(.064); return { HJ: J, REST: Object.fromEntries(B.map(b => [b[0], J[b[0]].clone().sub(J[b[1]] ?? V(0, 0, 0))])) as Record<string, P3>, PM: { L: palm('L'), R: palm('R') } }; };
/** 지금 고치는 몸의 뼈대(남·여). sz 는 자세에 적은 손 자리의 배율 */
const MK = kit(HB), FK = kit(femBones(HB) as typeof HB); let { HJ, REST, PM } = MK, sz = 1;
/** 뼈 세상 방향: 부모부터 곱함 */
class Pose3 {
  q: Record<string, Q4> = {}; hip = V(0, 0, 0); w: Record<string, Q4> = {}; at: Record<string, P3> = {};
  solve() { for (const [n, p] of HB) { const P = this.w[p]; this.w[n] = P ? P.clone().multiply(this.q[n]) : this.q[n].clone(); this.at[n] = P ? REST[n].clone().applyQuaternion(P).add(this.at[p]) : this.hip.clone(); } }
  /** 뼈의 세상 방향을 정함(자식은 다시 풀어야 함) */
  turn(n: string, W: Q4) { const p = HB.find(b => b[0] === n)![1]; this.q[n] = this.w[p].clone().invert().multiply(W); this.w[n] = W.clone(); }
  /** 두 마디 팔을 손목 자리 T 에 닿게. 원래 비틀림을 되도록 지킴 */
  reach(s: 'L' | 'R', T: P3, pole: P3) {
    const [a, b, c] = ['uarm' + s, 'farm' + s, 'hand' + s], A = this.at[a], l1 = REST[b].length(), l2 = REST[c].length(), d = T.clone().sub(A), L = Math.min(l1 + l2 - .004, Math.max(.12, d.length())); d.normalize(); const h = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), E = A.clone().addScaledVector(d, x).addScaledVector(h, Math.sqrt(Math.max(0, l1 * l1 - x * x))), Z = A.clone().addScaledVector(d, L), aim = (n: string, r: P3, v: P3, W: Q4) => new THREE.Quaternion().setFromUnitVectors(r.clone().applyQuaternion(W).normalize(), v.clone().normalize()).multiply(W);
    const U0 = this.w.chest.clone(); this.turn(a, aim(a, REST[b], E.clone().sub(A), U0)); this.at[b] = E; this.turn(b, aim(b, REST[c], Z.clone().sub(E), this.w[a])); this.at[c] = Z;
  }
  /** 뼈를 제 축 둘레로 돌려 쉴 때 방향 v 가 되도록 to 쪽을 보게 */
  roll(n: string, ax: P3, v: P3, to: P3, k = 1) { const W = this.w[n], X = ax.clone().applyQuaternion(W).normalize(), a = v.clone().applyQuaternion(W), p = (u: P3) => u.clone().addScaledVector(X, -u.dot(X)).normalize(), A = p(a), B = p(to), g = Math.atan2(A.clone().cross(B).dot(X), A.dot(B)); this.turn(n, new THREE.Quaternion().setFromAxisAngle(X, g * k).multiply(W)); }
}
/** 쉴 때 두 방향(g 자루, x 넓은 면)을 세상의 d, n 으로 보내는 방향 */
const frame = (g: P3, x: P3, d: P3, n: P3) => { const B = (a: P3, b: P3) => { const y = a.clone().normalize(), z = b.clone().addScaledVector(y, -b.dot(y)).normalize(); return new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z); }; return new THREE.Quaternion().setFromRotationMatrix(B(d, n).multiply(B(g, x).transpose())); };
const vp = (a: [number, number, number]) => V(a[0] * (sz < 1 ? .88 : 1), a[1] * sz, a[2] * sz), v = (a: [number, number, number]) => V(a[0], a[1], a[2]), X1 = V(1, 0, 0), Y1 = V(0, 1, 0), yawOf = (q: Q4) => { const f = V(0, 0, 1).applyQuaternion(q); return Math.atan2(f.x, f.z); }, rx = (a: number) => new THREE.Quaternion().setFromAxisAngle(X1, a), ry = (a: number) => new THREE.Quaternion().setFromAxisAngle(Y1, a);
/** 발바닥의 네 점(발목 기준) */
const SOLE = [V(0, -.11, -.075), V(0, -.11, .2), V(.04, -.11, .08), V(-.04, -.11, .08)];

/** 옮긴 동작 하나를 고침. 한 번만 하면 되므로 몸을 처음 쓸 때 */
/** 공격에서 쓰는 구간(앞뒤의 멈춘 자세를 덜어 내 빠른 공격에서도 휘두름이 보이게) */
const CUT: Partial<Record<Pose, [number, number]>> = { argent2: [.1, .84], obsidh2: [.04, .92], iron2: [.04, .92], champ2: [.04, .92], marsh2: [.04, .92], eternal2: [.04, .92] };
export function humanClip(id: Hum, k: string, c: THREE.AnimationClip): THREE.AnimationClip {
  const fem = /f2?$/.test(id), id0 = id.replace(/f(2?)$/, '$1') as Pose; ({ HJ, REST, PM } = fem ? FK : MK); sz = fem ? .955 : 1;
  const W = WAY[id0][k as Act] ?? {}, [c0, c1] = (k === 'atk' && CUT[id0]) || [0, 1], dur = c.duration * (c1 - c0), n = Math.max(24, Math.min(72, Math.round(dur * 32))), T = Array.from({ length: n + 1 }, (_, i) => i / n * dur), it = Object.fromEntries(c.tracks.map(t => [t.name, (t as unknown as { createInterpolant(): { evaluate(t: number): ArrayLike<number> } }).createInterpolant()])), out: Record<string, number[]> = Object.fromEntries(BN.map(b => [b, []])), H: number[] = [], P = new Pose3(), loop = k === 'idle' || k === 'walk' || k === 'run';
  let last: Record<string, Q4> = {};
  for (let i = 0; i <= n; i++) {
    const t = Math.min(T[i] + c0 * c.duration, c.duration - 1e-4), ph = T[i] / dur * Math.PI * 2;
    for (const b of BN) { const q = it[b + '.quaternion']?.evaluate(t); P.q[b] = q ? new THREE.Quaternion(q[0], q[1], q[2], q[3]) : new THREE.Quaternion(); } const h = it['hips.position']?.evaluate(t); P.hip.set(h ? h[0] : 0, h ? h[1] : HJ.hips.y, h ? h[2] : 0);
    if (W.up) { P.solve(); for (const b of ['spine', 'chest']) { const w = P.w[b], up = new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0).applyQuaternion(w), Y1), W.up); P.turn(b, up.multiply(w)); P.solve(); } const hq = P.w.head, y = yawOf(P.w.hips); P.turn('head', hq.clone().slerp(ry(y), W.up * .7)); }
    P.solve();
    if (k !== 'die') { let lo = 9; for (const s of ['footL', 'footR']) for (const p of SOLE) lo = Math.min(lo, p.clone().multiplyScalar(sz).applyQuaternion(P.w[s]).add(P.at[s]).y); P.hip.y -= lo; P.solve(); }
    const yaw = yawOf(P.w.hips), Y = ry(yaw), C = P.w.chest, cy = yawOf(C), org = V(P.at.hips.x, 0, P.at.hips.z), dy = P.at.chest.y - HJ.chest.y;
    let D: P3 | null = null, pr: P3 | null = null;
    if (W.R) { const r = W.R, F = r.sway ? ry(cy) : Y, d = v(r.d).normalize().applyQuaternion(F), nn = v(r.n ?? [1, 0, 0]).applyQuaternion(F), Q = frame(GRIP.R, X1, d, nn), plant = k === 'idle' && !!PLANT[id0], p = vp(r.p).applyQuaternion(F).add(r.sway ? V(P.at.chest.x, 0, P.at.chest.z) : org).add(V(0, plant ? 0 : dy + (r.bob ?? 0) * Math.sin(ph * 2), 0)); if (r.bob && !r.sway) p.add(V(0, 0, r.bob * 1.6 * Math.sin(ph)).applyQuaternion(F)); P.reach('R', p.clone().sub(PM.R.clone().applyQuaternion(Q)), v(r.pole ?? [-1, -.5, -.5]).applyQuaternion(F)); P.turn('handR', Q); D = d; pr = P.at.handR.clone().add(PM.R.clone().applyQuaternion(Q)); }
    else if (W.grip !== undefined) { D = GRIP.R.clone().applyQuaternion(P.w.handR); pr = P.at.handR.clone().add(PM.R.clone().applyQuaternion(P.w.handR)); }
    if (W.grip !== undefined && D && pr) {   // 왼손을 자루에
      const g = pr.clone().addScaledVector(D, W.grip), sd = GRIP.L.clone().applyQuaternion(P.w.handL).dot(D) < 0 && !W.R ? -1 : W.R ? -1 : 1, d2 = D.clone().multiplyScalar(sd), fw = g.clone().sub(P.at.uarmL).normalize(), rest = HJ.handL.clone().sub(HJ.farmL).normalize();
      const Q = frame(GRIP.L, rest, d2, fw), T2 = g.clone().sub(PM.L.clone().applyQuaternion(Q)), pole = P.at.farmL.clone().sub(P.at.uarmL.clone().add(P.at.handL).multiplyScalar(.5)); if (W.R || pole.length() < .02) pole.copy(V(1, -.35, -.1).applyQuaternion(Y)); P.reach('L', T2, pole); P.turn('handL', Q);
    }
    if (W.S) { const s = W.S, F = Y, p = vp(s.p).applyQuaternion(F).add(org).add(V(0, dy, 0)); P.reach('L', p, v(s.pole ?? [1, -.3, 0]).applyQuaternion(F)); P.roll('farmL', REST.handL, V(.944, .18, .274), v(s.face).applyQuaternion(F)); P.turn('handL', P.w.farmL.clone()); }
    if (W.L) { P.reach('L', vp(W.L.p).applyQuaternion(Y).add(V(P.at.hips.x, 0, P.at.hips.z)), v(W.L.pole).applyQuaternion(Y)); P.turn('handL', P.w.farmL.clone().slerp(Y.clone().multiply(ry(-1.1)).multiply(rx(-.5)), .55)); }
    // 망토: 가슴이 숙여도 세상의 아래로, 움직이면 뒤로 밀리고 물결침
    if (k !== 'die') { const le = W.lean ?? .06, wv = (W.wave ?? .25), bend = V(0, 1, 0).applyQuaternion(C), pitch = Math.max(-.2, Math.min(.9, Math.atan2(bend.dot(V(0, 0, 1).applyQuaternion(ry(cy))), bend.y))); P.turn('hk1', ry(cy).multiply(rx(le + pitch * .3 + .035 * wv * Math.sin(ph * 2)))); P.q.hk2 = rx(le * .25 + .1 * wv * Math.sin(ph * 2 - 1.1) - pitch * .12); P.q.hk3 = rx(le * .2 + .16 * wv * Math.sin(ph * 2 - 2.1)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), .06 * wv * Math.sin(ph - .8))); }
    else for (const b of ['hk1', 'hk2', 'hk3']) P.q[b] = new THREE.Quaternion();
    for (const b of BN) { const q = P.q[b]; if (last[b] && last[b].dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w); last[b] = q.clone(); out[b].push(q.x, q.y, q.z, q.w); } H.push(P.hip.x, P.hip.y, P.hip.z);
  }
  if (loop) for (const b of BN) { const o = out[b], z = o.length - 4, s = o[0] * o[z] + o[1] * o[z + 1] + o[2] * o[z + 2] + o[3] * o[z + 3] < 0 ? -1 : 1; for (let j = 0; j < 4; j++) o[z + j] = o[j] * s; }
  const r = new THREE.AnimationClip(c.name, dur, [new THREE.VectorKeyframeTrack('hips.position', T, H), ...BN.map(b => new THREE.QuaternionKeyframeTrack(b + '.quaternion', T, out[b]))]); r.userData = { ...c.userData }; for (const e of ['raise', 'contact']) if (typeof r.userData[e] === 'number') r.userData[e] = Math.min(1, Math.max(0, (r.userData[e] - c0) / (c1 - c0))); return r;
}
