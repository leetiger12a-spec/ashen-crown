// 290 살아 움직이는 마을의 그림: 모루·긴 의자·텃밭·짐 상자(한 묶음), 상자와 망치(드는 것), 아이 둘, 닭과 비둘기 떼(종류마다 한 번에 그림), 굴뚝 연기.
// 진행(자리·일과)은 world/village.ts. 마을 가까이에서만 받아 만들고 움직임
import * as THREE from 'three';
import { Kit } from './hallgeo3d.ts';
import { hallSkin } from './hall3d.ts';
import { Mold } from './decogeo3d.ts';
import { seeThru, chain, NOISE } from './see3d.ts';
import { Forge } from './knight3d.ts';
import { Body, GRAB, folkGrab, cl, lock, short, W1, type Folk } from './folkbody3d.ts';
import { FOLK_K } from './folk3d.ts';
import { CRATE, HAMMER, Poser, TONGS, TROWEL, aim, cratePose, frame, smithPose, trowelAt, type At, type Fr } from './villhand3d.ts';
import { ANVIL, BENCH, BOXES, CRATES, PLOT, boxAt, type Vil } from '../world/village.ts';
import { TC, houses, solidAt } from '../world/map.ts';
import type { Emit } from './fx3d';

type Fx = { emit(x: number, y: number, h: number, o: Emit): void }; type P3 = THREE.Vector3; type Pt = { x: number; y: number };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), PI = Math.PI, C = (h: number, k = 1) => new THREE.Color(h).multiplyScalar(k), WOOD = 1, METAL = 2, SOIL = 6;
const rnd = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 앉는 높이(m): 앉은 동작의 엉덩이에 맞춤 */
export const SEAT = .52;

/** 한 묶음으로 굽는 세간: 자리는 마을 가운데(TC) 기준 */
export function villageKit(): { kit: THREE.BufferGeometry; leaf: THREE.BufferGeometry } {
  const p = new Mold(), L: THREE.BufferGeometry[] = [];
  const at = (o: { x: number; y: number; ry?: number; s?: number }, f: (k: Kit) => void) => { const k = new Kit(); k.id = 900 + L.length * 60; f(k); L.push(k.done().applyMatrix4(new THREE.Matrix4().makeRotationY(o.ry ?? 0).scale(V(o.s ?? 1, o.s ?? 1, o.s ?? 1)).setPosition(o.x, 0, o.y))); };
  const OAK = (i: number, k = 1) => C(0x7a5634, k * (.75 + .4 * rnd(i, 5))), IR = (k = 1) => C(0x4a4a50, k);
  // 모루: 쇠테 두른 통나무 받침, 뿔과 판이 있는 모루, 물통과 집게
  at({ ...ANVIL, s: ANV }, k => {
    k.lathe(WOOD, V(0, 0, 0), [[.27, 0], [.255, .06], [.245, .3], [.25, .5], [.235, .52], [0, .525]], 22, () => OAK(3)); for (const y of [.1, .4]) k.lathe(METAL, V(0, y, 0), [[.262, 0], [.27, .012], [.27, .05], [.258, .06]], 22, () => IR(.9));
    k.box(METAL, 0, V(0, .56, 0), V(.2, .035, .13), IR(), .012); k.box(METAL, 0, V(0, .63, 0), V(.105, .05, .075), IR(.9), .02); k.box(METAL, 0, V(.02, .73, 0), V(.23, .055, .1), IR(1.25), .012); k.pipe(METAL, [V(-.2, .745, 0), V(-.33, .75, 0), V(-.46, .775, 0)], u => .072 * (1 - u * .86), IR(1.15), 10, 12); k.box(METAL, 0, V(.3, .748, 0), V(.07, .036, .08), IR(1.1), .01);
    k.box(METAL, 0, V(.02, .8, .01), V(.16, .012, .02), C(0xd8602a, 1.1), .004);   // 달군 쇠막대
    k.lathe(WOOD, V(.62, 0, .16), [[.17, 0], [.2, .16], [.21, .34], [.2, .355], [.185, .34], [.17, .27], [0, .27]], 20, i => i > 4 ? C(0x24343a) : OAK(9)); for (const y of [.07, .27]) k.lathe(METAL, V(.62, y, .16), [[.196 + y * .06, 0], [.203 + y * .06, .012], [.2 + y * .06, .04]], 20, () => IR());
    for (const s of [-1, 1]) k.pipe(METAL, [V(.62 + s * .03, .2, .16), V(.6 - s * .01, .5, .12), V(.58 + s * .05, .72, .08)], .009, IR(1.2), 8, 6);
  });
  // 망치를 얹어 두는 통나무, 가판대 앞 상자 받침
  at(LOG, k => k.lathe(WOOD, V(0, 0, 0), [[.15, 0], [.135, .05], [.128, .4], [.135, LOG.h - .01], [.125, LOG.h], [0, LOG.h + .002]], 18, i => OAK(5, i > 3 ? 1.35 : .9)));
  at({ x: BOXES[1].x, y: BOXES[1].y, ry: Math.atan2(BOXES[1].x - BOXES[1].sx, BOXES[1].y - BOXES[1].sy) }, k => crateInto(k, V(0, 0, 0), .25, 0));
  // 긴 의자: 다리 넷, 널 셋, 등받이 널 둘
  for (const b of BENCH) at(b, k => { for (const x of [-.58, .58]) { k.box(WOOD, 1, V(x, SEAT * .46, .13), V(.04, SEAT * .46, .04), OAK(1)); k.box(WOOD, 1, V(x, .5, -.17), V(.04, .5, .035), OAK(2)); k.box(WOOD, 2, V(x, SEAT * .55, -.02), V(.025, .035, .15), OAK(4, .85)); }
    for (let i = 0; i < 3; i++) k.box(WOOD, 0, V(0, SEAT - .025 + rnd(i, 8) * .006, -.12 + i * .125), V(.74, .022, .056), OAK(i + 10, 1.1), .01); for (let i = 0; i < 2; i++) k.box(WOOD, 0, V(0, .74 + i * .17, -.2 - i * .012), V(.74, .062, .018), OAK(i + 20, 1.05), .01, 0); });
  // 짐 상자 셋과 자루
  at(CRATES, k => { crateInto(k, V(0, 0, 0), .28, 1); crateInto(k, V(.62, 0, .08), .25, 2); crateInto(k, V(.22, .56, .04), .24, 3); for (const [x, z, s] of [[-.5, .2, 1], [-.42, -.24, .85]] as const) k.as(4, 1, () => k.skin((a, v) => { const r = s * (v < .75 ? .2 * Math.sin(Math.min(1, v / .75 * .8 + .22) * PI / 2) ** .5 : .19 - .14 * sm(.75, .9, v) + .08 * sm(.9, 1, v)) * (1 + .05 * Math.sin(a * 5 + x * 9)); return V(x + Math.cos(a) * r, s * .5 * v, z + Math.sin(a) * r); }, 24, 16, () => C(0xb09a70), 4)); });
  // 텃밭: 막대 울, 이랑 셋
  at({ x: PLOT.x, y: PLOT.y }, k => { const w = PLOT.w / 2, h = PLOT.h / 2; for (let i = 0; i < 3; i++) k.as(SOIL, 0, () => k.skin((a, v) => { const x = (v * 2 - 1) * (w - .1), c = Math.cos(a), z = -h + .28 + i * (h * 2 - .5) / 2 + .2 * Math.sin(a), t = Math.sqrt(Math.max(0, 1 - (v * 2 - 1) ** 6)); return V(x, Math.max(-.02, .13 * c * t + .012 * Math.sin(x * 23 + i)), z); }, 14, 26, () => C(0x4a3422, .85 + .2 * rnd(i, 3)), SOIL));
    for (const [x0, z0, x1, z1] of [[-w, -h, w, -h], [-w, -h, -w, h], [w, -h, w, h * .1]] as const) { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / .6); for (let i = 0; i <= n; i++) { const u = i / n, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u; k.pipe(WOOD, [V(x, -.05, z), V(x + .01, .42 + .05 * rnd(i, x), z)], .026, OAK(i + 30, .8), 3, 6); } for (const y of [.16, .32]) k.pipe(WOOD, [V(x0, y, z0), V((x0 + x1) / 2, y + .015, (z0 + z1) / 2), V(x1, y, z1)], .016, OAK(40 + y * 9, .9), 8, 5); } });
  const kit = mergeAll(L);
  // 이랑의 배추와 당근 잎
  for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) { const w = PLOT.w / 2, h = PLOT.h / 2, b = V(PLOT.x - w + .28 + i * (PLOT.w - .56) / 6, .1, PLOT.y - h + .28 + r * (h * 2 - .5) / 2), n = r === 1 ? 7 : 6; for (let j = 0; j < n; j++) { const a = j / n * PI * 2 + rnd(i, r) * 3, o = V(Math.cos(a), 0, Math.sin(a)), L2 = r === 1 ? .2 : .15, up = r === 1 ? 1.5 : .8, lo = C(r === 1 ? 0x2c5a24 : 0x4a7a3a), hi = C(r === 1 ? 0x5c9a3c : 0xa8c878);
    p.leaf(u => b.clone().addScaledVector(o, L2 * u).add(V(0, L2 * (up * u - .75 * u * u), 0)), V(-o.z, 0, o.x), u => (r === 1 ? .028 : .075) * Math.sin(PI * Math.min(.96, .12 + u * .84)), 5, u => lo.clone().lerp(hi, u), u => u * .04, r === 1 ? 0 : .5); } }
  return { kit, leaf: p.done() };
}
function crateInto(k: Kit, c: P3, h: number, s: number) { const W = C(0x8a643c, .8 + .3 * rnd(s, 2)), D = C(0x6a4828, .9); k.box(WOOD, 0, c.clone().add(V(0, h, 0)), V(h * .94, h * .94, h * .94), W, .01, .12 * s); const R = new THREE.Matrix4().makeRotationY(.12 * s); for (const y of [.1, 1.9]) for (const [x, z, a, b] of [[0, 1, 1, 0], [0, -1, 1, 0], [1, 0, 0, 1], [-1, 0, 0, 1]] as const) k.box(WOOD, a ? 0 : 2, c.clone().add(V(x * h * .96, h * y, z * h * .96).applyMatrix4(R)), V(a ? h : .02, h * .1, b ? h : .02), D, .006, .12 * s); for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(WOOD, 1, c.clone().add(V(x * h * .93, h, z * h * .93).applyMatrix4(R)), V(.03, h * .98, .03), D, .006, .12 * s); }
function mergeAll(L: THREE.BufferGeometry[]) { const g = new THREE.BufferGeometry(), N: Record<string, number> = { position: 3, normal: 3, color: 3, aK: 2 }, I: number[] = []; let o = 0; for (const [n, k] of Object.entries(N)) { const a = new Float32Array(L.reduce((s, q) => s + q.attributes[n].array.length, 0)); let i = 0; for (const q of L) { a.set(q.attributes[n].array as Float32Array, i); i += q.attributes[n].array.length; } g.setAttribute(n, new THREE.BufferAttribute(a, k)); } for (const q of L) { for (const i of q.index!.array) I.push(i + o); o += q.attributes.position.count; q.dispose(); } g.setIndex(I); return g; }
/** 드는 물건(세상 크기). 손잡이 가운데가 원점: 망치·집게·모종삽은 손잡이가 +y, 앞면이 +z. 손잡이 굵기는 쥔 손(GRAB.r)에 맞춤 */
const GR = GRAB.r * FOLK_K;
export const crateGeo = () => { const k = new Kit(), h = CRATE.h, z = CRATE.back; crateInto(k, V(0, -h, 0), h, 0); for (const s of [1, -1]) { k.pipe(WOOD, [V(s * CRATE.bar, .02, z - .115), V(s * CRATE.bar, .02, z), V(s * CRATE.bar, .02, z + .115)], GR, C(0x9a7446), 6, 10); for (const e of [-.105, .105]) k.box(WOOD, 1, V(s * (h + CRATE.bar + .012) / 2, .02, z + e), V((CRATE.bar + .012 - h) / 2 + .012, .03, .018), C(0x5c3e24), .005); } return k.done(); };
export const hammerGeo = () => { const k = new Kit(), L = HAMMER.len; k.pipe(WOOD, [V(0, -.11, 0), V(0, .1, 0), V(0, L, 0)], u => GR * 1.02 + .002 * Math.cos(u * 9), C(0x8a6038), 9, 10); k.box(METAL, 0, V(0, L, 0), V(.045, .045, .098), C(0x5a5a62), .012); for (const s of [1, -1]) k.box(METAL, 0, V(0, L, s * (HAMMER.face - .014)), V(.038, .038, .014), C(0x9a9aa2), .006); return k.done(); };
export const tongsGeo = () => { const k = new Kit(), L = TONGS.len; for (const s of [1, -1]) k.pipe(METAL, [[-.13, .02], [-.06, .012], [.05, .011], [.17, .014], [.27, 0], [.32, -.022], [.37, -.024], [L, -.01]].map(([y, x]) => V(s * x, y, s * .004)), u => .0105 - .002 * u, C(0x62626c), 22, 8); k.box(METAL, 0, V(0, .27, 0), V(.016, .016, .014), C(0x8a8a92), .005); return k.done(); };
export const trowelGeo = () => { const k = new Kit(), L = TROWEL.len; k.pipe(WOOD, [V(0, -.075, 0), V(0, 0, 0), V(0, .07, 0)], u => GR * (1 + .08 * Math.sin(u * 7)), C(0x9c6a3a), 7, 10); k.pipe(METAL, [V(0, .06, 0), V(0, .11, -.008), V(0, .16, 0)], .008, C(0x7c7c86), 6, 8); for (const s of [1, -1]) k.as(METAL, 0, () => k.skin((a, v) => { const w = .042 * Math.sin(Math.PI * Math.min(1, .24 + v * .74)) ** .7, x = Math.cos(a) * w; return V(x, .14 + (L - .14) * v, .012 - 9 * x * x + Math.sin(a) * .003 + s * .0005); }, 14, 10, () => C(0x9a9aa4), METAL)); return k.done(); };

/** 모루·상자 받침의 세상 자리 */
const ANV = 1.16, anv = (x: number, y: number, z: number) => V(x * ANV, y * ANV, z * ANV).applyAxisAngle(V(0, 1, 0), ANVIL.ry).add(V(TC.x + ANVIL.x, 0, TC.y + ANVIL.y));
export const IRON_AT = anv(.0, .824, .01), JAW_AT = anv(.165, .815, .01), LOG = { x: 5.08, y: -.9, h: .8 };
const crateRest = (i: 0 | 1): At => { const b = BOXES[i]; return { p: V(TC.x + b.x, CRATE.base + CRATE.h, TC.y + b.y), q: new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.atan2(b.x - b.sx, b.y - b.sy)) }; };
/** 농부 아내가 왼손으로 짚는 자리(손바닥이 땅에 닿게 손잡이 반지름만큼 아래) */
export const LEAN = (o: Fr) => V(o.x, .035 - GR, o.z).addScaledVector(o.f, .5).addScaledVector(o.r, -.2);
export { CRATE } from './villhand3d.ts';
export const WORKERS = ['smith', 'keeper', 'woman2'];
/** 일하는 손 한 사람(291): 동작을 돌리기 전에 undo, 돌린 뒤에 step. 돌려주는 값 = 망치가 막 닿음 */
export class Worker {
  po: Poser; k: string; M: THREE.Mesh[]; w = 0; u = 0; l = 0; spot: 0 | 1 = 0; private skin?: THREE.SkinnedMesh; private g = ''; private soil?: Fr;
  constructor(k: string, root: THREE.Object3D, set: VillageSet) {
    this.k = k; this.po = new Poser(root, k === 'woman2'); root.traverse(o => { if (!this.skin && (o as THREE.SkinnedMesh).isSkinnedMesh) this.skin = o as THREE.SkinnedMesh; });
    this.M = (k === 'smith' ? [hammerGeo(), tongsGeo()] : k === 'keeper' ? [crateGeo()] : [trowelGeo()]).map(g => { const m = new THREE.Mesh(g, set.kit); m.castShadow = true; m.receiveShadow = true; set.g.add(m); return m; });
  }
  private put(i: number, a: At) { this.M[i].position.copy(a.p); this.M[i].quaternion.copy(a.q); }
  private fist(s: string) { if (s !== this.g && this.skin) { this.g = s; this.skin.geometry = folkGrab(this.k, s); } }
  /** free: 말을 듣거나 손을 흔드는 중이 아님 */
  step(dt: number, v: Vil, ph: number, free: boolean): boolean {
    const o = this.po.o, k = o.scale.y, ready = !v.walk && free && v.hold <= 0 && !v.leave, jump = v.jump; v.jump = false; o.updateMatrixWorld(true);
    if (this.k === 'keeper') {
      const go = v.walk && v.carry; if (jump) { this.l = go ? 1.3 : 0; this.spot = boxAt(v.day, ph); }
      if (go) { this.l = 1.3; v.busy = false; } else if (v.stop.box === undefined) { this.l = 0; v.busy = false; } else if (v.leave && v.next.carry) { this.l = Math.min(1, Math.max(0, this.l) + dt / 2.2); v.busy = this.l < 1; } else if (this.l > 0) { this.spot = v.stop.box; this.l = Math.max(0, this.l - dt / 2.2); v.busy = true; } else v.busy = !v.leave;
      const c = cratePose(this.po, frame(o.position.x, o.position.z, o.rotation.y, k), Math.min(1, this.l), crateRest(this.spot)); this.put(0, c); this.fist(this.l > .3 ? 'LR' : ''); return false;
    }
    const act = this.k === 'smith' ? 'hammer' : 'plant', on = v.act === act && v.stop.act === act && ready; if (jump) this.w = on ? 1 : 0; else this.w = Math.min(1, Math.max(0, this.w + (on ? 1 : -1) * dt / .9)); if (v.stop.act !== act) this.w = 0; v.busy = this.w > 0 && !v.walk;
    if (this.w >= 1 && on) this.u += dt / (this.k === 'smith' ? HAMMER.T : TROWEL.T); else if (this.w < .45) this.u = 0; const was = this.u; this.u %= 1; const fr = frame(o.position.x, o.position.z, v.yaw, k);
    if (this.k === 'smith') {
      const F = frame(TC.x + 5.5, TC.y - 1.2, 0, 1), rest: [At, At] = [{ p: V(TC.x + LOG.x, LOG.h + .047, TC.y + LOG.y - .1), q: aim(F.f, F.r) }, { p: anv(.2, .797, -.062), q: aim(anv(-1, 0, -.02).sub(anv(0, 0, 0)), V(0, 1, 0)) }], h0 = this.w > 0;
      if (!h0) { this.put(0, rest[0]); this.put(1, rest[1]); this.fist(''); return false; } const r = smithPose(this.po, fr, this.u, this.w, IRON_AT, JAW_AT, rest); this.put(0, r.ham); this.put(1, r.ton); this.fist(r.grip ? 'LR' : ''); const p0 = this.p0; this.p0 = was; return this.w >= 1 && p0 < HAMMER.hit && was >= HAMMER.hit;
    }
    if (v.stop.act === 'plant' && !v.walk || !this.soil) this.soil = v.stop.act === 'plant' && !v.walk ? fr : frame(TC.x + v.day[0].x, TC.y + v.day[0].y, Math.PI, k);
    const S = this.soil, soil = V(S.x, .13, S.z).addScaledVector(S.f, .6).addScaledVector(S.r, .16), rest = trowelAt(S, soil, .31), t = trowelAt(S, soil, (this.u + .31) % 1), h = sm(0, .5, this.w), a: At = { p: rest.p.lerp(t.p, h), q: rest.q.slerp(t.q, h) };
    this.put(0, a); this.fist(h > .8 ? 'R' : ''); if (h > 0) { this.po.hold('R', a.p, V(0, 1, 0).applyQuaternion(a.q), h, undefined, fr.r.clone().multiplyScalar(.8).add(V(0, .5, 0)).addScaledVector(fr.f, -.5)); // 왼손은 이랑 가의 흙을 짚음
      this.po.hold('L', LEAN(fr), fr.r, h, fr.f, fr.r.clone().multiplyScalar(-.9).add(V(0, .4, 0)).addScaledVector(fr.f, -.4)); } return false;
  }
  private p0 = 0;
}

/** 아이 옷차림: 어른 몸을 줄이고 머리를 키움 */
export const KID = { sc: .6, head: 1.36 };
export const KIDS: Record<'boy' | 'girl', Folk> = {
  boy: { skin: 0xe0a884, hair: 0x7a4420, eye: 0x3c5a78, top: 0xe0d4b8, leg: 0x54627c, boot: 0x5a3c26, wide: .96, sleeve: 'roll', head: B => { B.cap(short(.86, 1.42, 2.0), .022); for (let i = 0; i < 6; i++) { const a = -.7 + i * .28; lock(B, [[Math.sin(a) * .05, 1.785, .05 + Math.cos(a) * .02], [Math.sin(a) * .075, 1.765, .085], [Math.sin(a) * .082, 1.72, .1]], .014, W1('head'), i); } },
    extra: B => { const M = cl(0xa8382c); B.F.grid((u, v) => B.tor(.2 + (PI * 2 - .4) * u, .98 + .49 * v, .02), 48, 16, false, M, B.tw); B.belt(1.0, cl(0x4a3020), .034, .018); } },
  girl: { skin: 0xecbc9c, hair: 0xc8883c, eye: 0x4c7050, top: 0xf0e6d0, leg: 0x7a5848, boot: 0x6a4028, fem: true, skirt: [0xd8a030, 1.8], head: B => { B.cap(short(.86, 1.55, 2.2), .018); for (const k of [1, -1]) { lock(B, [[k * .085, 1.68, -.01], [k * .125, 1.63, -.02], [k * .13, 1.55, -.01], [k * .118, 1.47, .0]], .026, W1('head'), k); B.F.ball([k * .1, 1.675, -.015], [.022, .02, .022], cl(0xc83c50), W1('head'), { seg: 12 }); } },
    extra: B => { B.belt(1.05, cl(0xa86a20), .036, .016); B.F.grid((u, v) => B.tor(.05 + (PI * 2 - .1) * u, 1.05 + .24 * v, .012), 44, 10, false, cl(0xd8a030), B.tw); } },
};
export function kidGeo(k: 'boy' | 'girl') { const B = new Body(KIDS[k]); B.F = new Forge(.36); return B.build(); }

/* ---------- 닭·비둘기: 부위 번호(aPt)로 정점에서 움직임. 한 종류가 한 번에 그려짐 ---------- */
const PART = (g: THREE.BufferGeometry, n: number) => { g.setAttribute('aPt', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(n), 1)); return g; };
function mergePt(L: THREE.BufferGeometry[]) { const pt = L.flatMap(q => [...q.attributes.aPt.array as Float32Array]), g = mergeAll(L); g.setAttribute('aPt', new THREE.Float32BufferAttribute(pt, 1)); return g; }
interface Fowl { body: number; back: number; wing: number; head: number; beak: number; leg: number; tail: number }
/** 닭(hen) 또는 비둘기. 앞 +z, 발밑이 원점, 몸길이는 닭 기준 약 .5 m */
export function fowlGeo(hen: boolean, c: Fowl): THREE.BufferGeometry {
  const L: THREE.BufferGeometry[] = [], one = (n: number, f: (m: Mold) => void) => { const m = new Mold(); f(m); L.push(PART(m.done(), n)); }, A = C(c.body), B = C(c.back), S = hen ? [[-.23, .33, .012], [-.17, .32, .06], [-.08, .275, .108], [.02, .25, .125], [.1, .265, .11], [.15, .3, .078], [.17, .345, .052]] : [[-.22, .2, .012], [-.15, .2, .045], [-.05, .19, .078], [.05, .195, .085], [.11, .215, .066], [.14, .245, .042]];
  const cv = (v: number) => { const x = Math.min(S.length - 1.001, v * (S.length - 1)), i = Math.floor(x), t = sm(0, 1, x - i) * .5 + (x - i) * .5; return S[i].map((q, k) => q + (S[i + 1][k] - q) * t); };
  one(0, m => { m.skin((a, v) => { const [z, y, r] = cv(v); return V(Math.sin(a) * r * .86, y + Math.cos(a) * r, z); }, 20, 22, (a, v) => A.clone().lerp(B, sm(-.2, .7, Math.cos(a))).multiplyScalar((.82 + .3 * rnd(Math.round(a * 5), Math.round(v * 16))) * (.78 + .22 * sm(-1, .2, Math.cos(a)))), 0);
    const n = hen ? 7 : 5; for (let i = 0; i < n; i++) { const q = (i / (n - 1) - .5) * 2, b = V(q * .02, hen ? .33 : .2, hen ? -.19 : -.17), d = hen ? V(q * .5, 1.05 - Math.abs(q) * .35, -.75).normalize() : V(q * .32, .02, -1).normalize(), l = hen ? .2 : .13; m.leaf(u => b.clone().addScaledVector(d, l * u).add(V(0, hen ? -.05 * u * u : 0, 0)), hen ? V(.25, 0, 1).cross(d).normalize() : V(1, 0, 0), u => (hen ? .034 : .026) * (1 - u ** 4) + .003, 5, u => C(c.tail, .8 + .3 * u + .1 * rnd(i)), () => 0); } });
  const neck = hen ? [V(0, .3, .13), V(0, .4, .165), V(0, .48, .18)] : [V(0, .215, .11), V(0, .27, .135), V(0, .315, .145)], hd = neck[2], hr = hen ? .043 : .034;
  one(1, m => { m.tube(neck, u => (hen ? .07 : .05) * (1 - .45 * u) + .004 * Math.sin(u * 30), 8, 14, (u, a) => C(hen ? c.back : c.head, .85 + .25 * rnd(Math.round(a * 4), Math.round(u * 9))), 0); m.skin((a, v) => V(hd.x + Math.cos(a) * Math.sin(v * PI) * hr, hd.y + .012 + Math.cos(v * PI) * hr, hd.z + .012 + Math.sin(a) * Math.sin(v * PI) * hr * 1.18), 14, 10, () => C(c.head), 0);
    const bk = V(0, hd.y + .006, hd.z + hr * 1.05); m.tube([bk, bk.clone().add(V(0, -.004, .03)), bk.clone().add(V(0, -.014, hen ? .052 : .042))], u => (hen ? .016 : .009) * (1 - u) + .001, 5, 8, () => C(c.beak), 0);
    for (const s of [1, -1]) m.skin((a, v) => V(s * (hr * .86 + .005 * Math.cos(v * PI)), hd.y + .02 + Math.cos(a) * Math.sin(v * PI) * .008, hd.z + .024 + Math.sin(a) * Math.sin(v * PI) * .008), 8, 6, () => C(0x120c0a), 0, s < 0);
    if (hen) { for (let i = 0; i < 4; i++) m.skin((a, v) => V(Math.cos(a) * Math.sin(v * PI) * .009, hd.y + .06 + .006 * Math.sin(i * 1.4) + Math.cos(v * PI) * .024, hd.z + .036 - i * .02 + Math.sin(a) * Math.sin(v * PI) * .014), 8, 6, () => C(0xc42820), 0); for (const s of [1, -1]) m.skin((a, v) => V(s * .013 + Math.cos(a) * Math.sin(v * PI) * .009, hd.y - .04 + Math.cos(v * PI) * .022, hd.z + .046 + Math.sin(a) * Math.sin(v * PI) * .011), 8, 6, () => C(0xb82420), 0); } });
  const lx = hen ? .048 : .03, ly = hen ? .19 : .13, r = hen ? .0085 : .006, tz = hen ? .055 : .04; for (const s of [1, -1]) one(s > 0 ? 2 : 3, m => { m.tube([V(s * lx, ly, .01), V(s * lx, ly * .5, -.004), V(s * lx, .008, .006)], u => r * (1.5 - .5 * u), 5, 7, () => C(c.leg), 0); for (const [x, z] of [[0, 1], [.55, .8], [-.55, .8], [0, -.6]]) m.tube([V(s * lx, .01, .006), V(s * lx + x * tz, .006, .006 + z * tz)], u => r * (1 - .7 * u), 2, 5, () => C(c.leg), 0); });
  // 날개: 편 모양으로 만들고, 접을 때는 셰이더가 옆구리에 붙임
  const wl = hen ? .23 : .3, wy = hen ? .32 : .235, wz = hen ? .08 : .07; for (const s of [1, -1]) one(s > 0 ? 4 : 5, m => { for (const top of [0, 1]) { const s0 = m.P.length / 3, nu = 8, nv = 5; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, ch = (hen ? .15 : .13) * (1 - .55 * u * u) * (1 - .1 * Math.sin(v * 9)), z = wz - v * ch - u * u * .05 - (v > .6 ? .012 * Math.abs(Math.sin(u * 26)) : 0); m.vert(V(s * (.05 + u * wl), .014 * Math.sin(v * PI) * (1 - u) + (top ? .004 : -.004), z), V(0, top ? 1 : -1, 0), C(v > .6 && !hen ? c.tail : c.wing, .8 + .25 * rnd(i, j)), 0, 0); }
    const w = nv + 1; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = s0 + i * w + j, F = (s > 0) === !!top; m.I.push(...(F ? [q, q + w, q + 1, q + 1, q + w, q + w + 1] : [q, q + 1, q + w, q + 1, q + w + 1, q + w])); } } });
  const g = mergePt(L); g.userData = { wy, wz, ny: neck[0].y, nz: neck[0].z, ly }; return g;
}
/** st = (쪼기 0~1, 걸음 위상, 날개 폄 0~1, 날갯짓 위상) */
export function fowlSkin(g: THREE.BufferGeometry) {
  const u = g.userData as { wy: number; wz: number; ny: number; nz: number; ly: number }, f = (n: number) => n.toFixed(4), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82 });
  const POSE = `attribute float aPt; attribute vec4 aSt;
mat3 rx(float a) { float c = cos(a), s = sin(a); return mat3(1., 0., 0., 0., c, s, 0., -s, c); }
mat3 rz(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0., -s, c, 0., 0., 0., 1.); }
void pose(inout vec3 p, inout vec3 n) {
  if (aPt > .5 && aPt < 1.5) { vec3 q = vec3(0., ${f(u.ny)}, ${f(u.nz)}); mat3 R = rx(aSt.x * 1.75); p = q + R * (p - q); n = R * n; p.z += .012 * sin(aSt.y * 2.) * (1. - aSt.x); }
  else if (aPt > 1.5 && aPt < 3.5) { vec3 q = vec3(0., ${f(u.ly)}, 0.); float a = sin(aSt.y + (aPt > 2.5 ? 3.1416 : 0.)) * .55 * (1. - aSt.z) + aSt.z * 1.2; mat3 R = rx(a); p = q + R * (p - q); n = R * n; }
  else if (aPt > 3.5) { float s = aPt > 4.5 ? -1. : 1., e = aSt.z, l = abs(p.x) - .05; vec3 F = vec3(s * (.088 + p.y * .6), ${f(u.wy)} - (${f(u.wz)} - p.z) * .55 - l * .1, ${f(u.wz)} - l * .95 - (${f(u.wz)} - p.z) * .25); float a = s * sin(aSt.w) * .95; vec3 G = rz(a) * p + vec3(0., ${f(u.wy)}, 0.); p = mix(F, G, e); n = normalize(mix(vec3(s, .35, 0.), rz(a) * n, e)); }
}`;
  const put = (s: { vertexShader: string }) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + POSE + '\nvarying vec3 vFw;'); };
  chain(m, 'fowl' + u.wy, s => { put(s); s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 fP = position, objectNormal = normal; pose(fP, objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed = fP; vFw = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFw;' + NOISE).replace('#include <color_fragment>', '#include <color_fragment>\n  { float px = length(fwidth(vFw)), k = 1. - smoothstep(.004, .02, px); diffuseColor.rgb *= .86 + .3 * n3(vFw * vec3(70., 46., 30.)) * k + .14 * (1. - k); }'); });
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = s => { put(s); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 fN = vec3(0., 1., 0.), transformed = position; pose(transformed, fN); vFw = position;'); }; d.customProgramCacheKey = () => 'fowld' + u.wy;
  return { m, d };
}
export const HEN: Fowl = { body: 0xe0a868, back: 0xc87a3c, wing: 0xb4622c, head: 0xc87034, beak: 0xe0a83c, leg: 0xd89a34, tail: 0x3a2418 }, DOVE: Fowl = { body: 0x9aa2b0, back: 0x828a9a, wing: 0x8c94a4, head: 0x5a6a84, beak: 0x3c3a3c, leg: 0xc85a50, tail: 0x3c424e };
interface Bird { x: number; y: number; h: number; yaw: number; tx: number; ty: number; t: number; peck: number; ph: number; fl: number; fp: number; sc: number; vx: number; vy: number; home: number; show: boolean }
/** 닭: 자리 안을 돌아다니며 쪼고, 곁에 오면 푸드덕 달아나고, 밤에는 모여 웅크림. 비둘기: 떼로 내려앉아 쪼다가 가까이 오면 날아올라 분수 위를 돌고 다시 앉음 */
export const HENS = [{ x: .4, y: 4.0, w: 1.5, h: .75, n: 5 }, { x: -5.5, y: -3.6, w: 1.1, h: .8, n: 3 }], DOVES = { x: 1.2, y: -2.9, r: 1.15, n: 8, scare: 1.9 };
export class Flock {
  hen: boolean; private ts: number; B: Bird[] = []; up = 0; private calm = 0; mesh: THREE.InstancedMesh; private st: THREE.InstancedBufferAttribute; private M = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private p = V(0, 0, 0); private s = V(1, 1, 1);
  constructor(sc: THREE.Object3D, hen: boolean, ts: number) {
    this.hen = hen; this.ts = ts;
    if (hen) HENS.forEach((a, k) => { for (let i = 0; i < a.n; i++) this.B.push(this.bird(TC.x + a.x + (rnd(i, k) - .5) * a.w * 2, TC.y + a.y + (rnd(i, k + 5) - .5) * a.h * 2, k, i)); }); else for (let i = 0; i < DOVES.n; i++) { const a = i * 2.4, r = DOVES.r * Math.sqrt((i + .5) / DOVES.n); this.B.push(this.bird(TC.x + DOVES.x + Math.cos(a) * r, TC.y + DOVES.y + Math.sin(a) * r, 0, i)); }
    const g = fowlGeo(hen, hen ? HEN : DOVE), { m, d } = fowlSkin(g); this.mesh = new THREE.InstancedMesh(g, m, this.B.length); this.mesh.customDepthMaterial = d; this.st = new THREE.InstancedBufferAttribute(new Float32Array(this.B.length * 4), 4); g.setAttribute('aSt', this.st); this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.name = hen ? 'hens' : 'doves';
    if (hen) this.B.forEach((_, i) => this.mesh.setColorAt(i, new THREE.Color([0xffffff, 0xffe8c8, 0x8a7468, 0xfff4e4, 0xd8b090][i % 5]).multiplyScalar(i % 5 === 3 ? 1.5 : 1))); else this.B.forEach((_, i) => this.mesh.setColorAt(i, new THREE.Color(i % 4 === 3 ? 0xffffff : 0xd8dce8).multiplyScalar(i % 4 === 3 ? 1.6 : .8 + .1 * (i % 3)))); sc.add(this.mesh);
  }
  private bird(x: number, y: number, home: number, i: number): Bird { const a = this.hen ? HENS[home] : DOVES; for (let k = 0; solidAt(x, y) && k < 40; k++) { x = TC.x + a.x + (rnd(i + k, home + 3) - .5) * 1.6; y = TC.y + a.y + (rnd(i + k, home + 8) - .5) * 1.2; } return { x, y, h: 0, yaw: i * 2, tx: x, ty: y, t: 1 + i * .7, peck: 0, ph: i, fl: 0, fp: i, sc: (this.hen ? 1.05 : .95) * (.92 + .16 * rnd(i, 9)), vx: 0, vy: 0, home, show: true }; }
  /** who: 피할 사람들(주인공·아이·걷는 마을 사람) */
  update(dt: number, t: number, night: number, who: Pt[]) {
    if (this.hen) this.hens(dt, t, night, who); else this.doves(dt, t, night, who);
    this.B.forEach((b, i) => { this.e.set(this.hen ? 0 : -.25 * b.fl * Math.min(1, b.h), b.yaw, 0, 'YXZ'); const k = b.show ? b.sc : 0, sit = this.hen ? 1 - .28 * sm(.5, 1, night) * (1 - Math.min(1, Math.hypot(b.vx, b.vy) * 3)) : 1; this.M.compose(this.p.set(b.x * this.ts, b.h - (1 - sit) * .16, b.y * this.ts), this.q.setFromEuler(this.e), this.s.setScalar(k)); this.mesh.setMatrixAt(i, this.M); this.st.setXYZW(i, b.peck, b.ph, b.fl, b.fp); });
    this.mesh.instanceMatrix.needsUpdate = true; this.st.needsUpdate = true;
  }
  private walk(b: Bird, dt: number, v: number) { const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy); if (d < .04) { b.vx = b.vy = 0; return false; } const m = Math.min(d, v * dt), nx = b.x + dx / d * m, ny = b.y + dy / d * m; if (solidAt(nx, ny)) { b.tx = b.x; b.ty = b.y; return false; } b.x = nx; b.y = ny; b.vx = dx / d * v; b.vy = dy / d * v; b.ph += dt * (6 + v * 14); const w = Math.atan2(dx, dy) - b.yaw; b.yaw += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 9); return true; }
  private pecking(b: Bird, dt: number, t: number, i: number) { const on = Math.sin(t * .9 + i * 2.1) > -.25, w = on ? Math.max(0, Math.sin(t * 7 + i * 1.7)) ** 2 : 0; b.peck += (w - b.peck) * Math.min(1, dt * 14); }
  private hens(dt: number, t: number, night: number, who: Pt[]) {
    this.B.forEach((b, i) => {
      const a = HENS[b.home], cx = TC.x + a.x, cy = TC.y + a.y; let run = false;
      for (const p of who) { const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy); if (d < .75) { run = true; const k = 1.1 / Math.max(.05, d); b.tx = Math.max(cx - a.w - .5, Math.min(cx + a.w + .5, b.x + dx * k + (rnd(i, 3) - .5) * .4)); b.ty = Math.max(cy - a.h - .4, Math.min(cy + a.h + .4, b.y + dy * k)); b.t = .7; b.vx = 9; } }
      if (night > .6 && !run) { b.tx = cx - a.w * .8 + (i % 3) * .26; b.ty = cy - a.h * .7 + Math.floor((i % 5) / 3) * .26; b.t = 1; } else if ((b.t -= dt) <= 0 && !run) { b.t = 2.5 + 4 * rnd(i, Math.floor(t)); b.tx = cx + (rnd(i, t) - .5) * a.w * 2; b.ty = cy + (rnd(i + 9, t) - .5) * a.h * 2; }
      const fast = run || b.fl > .3, mv = this.walk(b, dt, fast ? 2.1 : .42); b.fl += ((run ? .85 : 0) - b.fl) * Math.min(1, dt * (run ? 12 : 3)); b.fp += dt * 34; b.h = Math.abs(Math.sin(b.fp * .3)) * .12 * b.fl; if (mv || night > .6) b.peck += (0 - b.peck) * Math.min(1, dt * 10); else this.pecking(b, dt, t, i);
    });
  }
  private doves(dt: number, t: number, night: number, who: Pt[]) {
    const cx = TC.x + DOVES.x, cy = TC.y + DOVES.y, near = who.some(p => Math.hypot(p.x - cx, p.y - cy) < DOVES.scare), away = night > .45; if (near || away) this.calm = 6; else this.calm = Math.max(0, this.calm - dt); const fly = near || away || this.up > 0 && this.calm > 0; if (fly && !this.up) this.up = .01; if (this.up > 0) this.up += dt;
    if (!fly && this.up > 0 && this.B.every(b => b.h < .02 && b.fl < .1)) this.up = 0;
    this.B.forEach((b, i) => {
      if (this.up > 0 && fly && this.up > i * .06) { const a = t * .85 + i * .5, r = 3.4 + .7 * Math.sin(i * 2.2), hx = TC.x + .5 + Math.cos(a) * r, hy = TC.y - .2 + Math.sin(a) * r * .9, hh = 4.1 + .7 * Math.sin(i * 1.3 + t * .5) + (away ? Math.max(0, this.up - 3) * 1.4 : 0); this.fly(b, hx, hy, hh, 4.6, dt); if (away && this.up > 6) b.show = false; return; }
      if (!fly && (b.h > .015 || b.fl > .1)) { if (!b.show) { b.show = true; b.h = 6; } const a = i * 2.4, r = DOVES.r * Math.sqrt((i + .5) / DOVES.n), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; this.fly(b, x, y, Math.max(0, Math.hypot(b.x - x, b.y - y) - .25) * .9, 3.2, dt); if (b.h < .06 && Math.hypot(b.x - x, b.y - y) < .3) { b.h = 0; b.fl += -b.fl * Math.min(1, dt * 9); if (b.fl < .1) b.fl = 0; b.tx = b.x; b.ty = b.y; } return; }
      if (fly) return; if ((b.t -= dt) <= 0) { b.t = 1.5 + 3 * rnd(i, Math.floor(t)); const a = rnd(i, t) * 6.28, r = DOVES.r * Math.sqrt(rnd(i + 4, t)); b.tx = cx + Math.cos(a) * r; b.ty = cy + Math.sin(a) * r; } if (this.walk(b, dt, .36)) b.peck += (0 - b.peck) * Math.min(1, dt * 10); else this.pecking(b, dt, t, i);
    });
  }
  private fly(b: Bird, x: number, y: number, h: number, v: number, dt: number) { const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy), k = Math.min(1, dt * 2.6), vx = d > .01 ? dx / d * Math.min(v, d * 2.2) : 0, vy = d > .01 ? dy / d * Math.min(v, d * 2.2) : 0; b.vx += (vx - b.vx) * k; b.vy += (vy - b.vy) * k; b.x += b.vx * dt; b.y += b.vy * dt; b.h += Math.max(-2.6 * dt, Math.min(3.2 * dt, h - b.h)); b.fl += (1 - b.fl) * Math.min(1, dt * 10); b.fp += dt * (h > b.h + .2 ? 30 : 17); b.peck *= .9; if (Math.hypot(b.vx, b.vy) > .2) { const w = Math.atan2(b.vx, b.vy) - b.yaw; b.yaw += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 6); } }
}

export class VillageSet {
  g = new THREE.Group(); hens: Flock; doves: Flock; private acc = 0; readonly kit = hallSkin();
  constructor(sc: THREE.Object3D, ts: number) {
    this.g.name = 'village'; const { kit, leaf } = villageKit(), a = new THREE.Mesh(kit, seeThru(hallSkin())), b = new THREE.Mesh(leaf, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide })); for (const o of [a, b]) { o.position.set(TC.x * ts, 0, TC.y * ts); o.castShadow = true; o.receiveShadow = true; this.g.add(o); } b.castShadow = false;
    sc.add(this.g); this.hens = new Flock(this.g, true, ts); this.doves = new Flock(this.g, false, ts);
  }
  update(dt: number, t: number, ph: number, night: number, p: Pt, who: Pt[], fx: Fx) {
    this.hens.update(dt, t, night, who); this.doves.update(dt, t, night, who); if ((this.acc += dt) < .22) return; this.acc = 0;
    const cook = ph > .85 || ph < .15 || ph > .42 && ph < .62; houses.forEach((h, i) => { if (Math.hypot(h.x - TC.x, h.y - TC.y) > 9 || Math.abs(h.x - p.x) > 14 || Math.abs(h.y - p.y) > 14 || !cook && (i + Math.floor(t / 9)) % 4) return; const o = h.v % 2 ? [-.42, -.55] : [.55, -.42]; fx.emit(h.x + 1 + o[0], h.y + 1 + o[1], 3.55, { n: 1, c: night > .5 ? 0x4a4e5c : 0xb8b4b0, spd: 5, up: 34, life: 3.2, size: .3, grow: .5, spread: 3 }); });
  }
}
