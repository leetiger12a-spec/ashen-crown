// 변신 모습이 쓸 몸(201). 여기 적힌 변신은 전용 몸, 없는 변신은 예전처럼 사냥터 몬스터의 몸(models3d mobModel). 몬스터 쪽은 바뀌지 않음.
import * as THREE from 'three';
import { mobModel } from './models3d.ts';
import type { MobAct } from './mob3d.ts';
import { addTracks, fmSkin, type FmU } from './formkit3d.ts';
import { DBONES, DRAKON, DRAKON_UP, drakonBase, drakonGeo, drakonMove } from './drakon3d.ts';
import { INFERN, NBONES, infernBase, infernGeo, infernMove } from './infern3d.ts';
import { SERAPH, seraphBase, seraphClips, seraphGeo } from './seraph3d.ts';
import type { FormFlesh } from './flesh3d.ts';

/** 변신(FORMS 의 mon) → 전용 몸 */
export const FORM_BODY: Record<string, FormFlesh> = { dknight: 'drakon', flamek: 'infern', skyk: 'seraph' };
interface Body { base: () => THREE.Group; geo: (lite: boolean) => THREE.BufferGeometry; look: { plate: number; trim: number; glow: number; self: number }; k: number; own?: () => Record<MobAct, THREE.AnimationClip>; bones?: string[]; move?: (k: string) => (t: number) => Record<string, [number, number, number]>; up?: (k: string) => Record<string, number>; calm?: [number, number] }
const extra = (B: typeof DBONES) => B.slice(16).map(b => b[0]);
/** k: 크기(1 = 만든 그대로). calm: 서 있기는 옮긴 동작의 앞쪽 [비율]만 [초] 동안 천천히 오감(괴물 묶음의 서 있기는 팔을 계속 휘두름) */
export const BODIES: Record<FormFlesh, Body> = {
  drakon: { base: drakonBase, geo: drakonGeo, look: DRAKON, k: 1.08, bones: extra(DBONES), move: drakonMove, up: DRAKON_UP, calm: [.11, 3.4] },
  infern: { base: infernBase, geo: infernGeo, look: INFERN, k: .96, bones: extra(NBONES), move: infernMove },
  seraph: { base: seraphBase, geo: seraphGeo, look: SERAPH, k: .92, own: seraphClips },
};
export const isBody = (mid?: string): mid is FormFlesh => !!mid && mid in BODIES;
export const formModel = (key: string, d: { sh?: string } | undefined, fallback: string): string => FORM_BODY[key] ?? mobModel(key, d, fallback);
/** 동작의 처음 to 비율만 sec 초에 걸쳐 갔다 돌아오는 숨쉬기 */
export function breathe(c: THREE.AnimationClip, to: number, sec: number, n = 28): THREE.AnimationClip {
  const a = new THREE.Quaternion(), b = new THREE.Quaternion(), T = Array.from({ length: n + 1 }, (_, i) => i / n * sec), tr = c.tracks.map(t => {
    const z = t.values.length / t.times.length, last = t.times.length - 1, v: number[] = [];
    for (let i = 0; i <= n; i++) { const f = (.5 - .5 * Math.cos(i / n * Math.PI * 2)) * to * last, j = Math.min(last, Math.floor(f)), j2 = Math.min(last, j + 1), u = f - j; if (z === 4) v.push(...a.fromArray(t.values, j * 4).slerp(b.fromArray(t.values, j2 * 4), u).toArray()); else for (let k = 0; k < z; k++) v.push(t.values[j * z + k] * (1 - u) + t.values[j2 * z + k] * u); }
    return z === 4 ? new THREE.QuaternionKeyframeTrack(t.name, T, v) : new THREE.VectorKeyframeTrack(t.name, T, v); });
  const o = new THREE.AnimationClip(c.name + '_calm', sec, tr); o.userData = { ...c.userData }; return o;
}
/** 옮긴 동작 다듬기: 웅크림을 펴고(up) 꼬리·날개·턱의 움직임을 더함 */
export function finishClip(id: FormFlesh, k: string, c: THREE.AnimationClip): THREE.AnimationClip {
  if (k === 'idle' && BODIES[id].calm) c = breathe(c, ...BODIES[id].calm!);
  const b = BODIES[id], q = new THREE.Quaternion(), r = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
  if (k !== 'die') for (const [n, a] of Object.entries(b.up?.(k) ?? {})) { const t = c.tracks.find(t => t.name === n + '.quaternion'); if (!t) continue; r.setFromAxisAngle(X, a); for (let i = 0; i < t.values.length; i += 4) q.fromArray(t.values, i).multiply(r).toArray(t.values, i); }
  return b.move && b.bones ? addTracks(c, b.bones, b.move(k)) : c;
}
export type FormU = FmU;
export function formDress(mid: FormFlesh, m: THREE.MeshStandardMaterial, o: THREE.Object3D, lite: boolean, time: { value: number }, was?: FmU): FmU {
  const u = was ?? fmSkin(m), b = BODIES[mid]; u.uPt = time; u.uSf.value = b.look.self; u.uGl.value.setHex(b.look.glow); u.uPl.value.setHex(b.look.plate); u.uTr.value.setHex(b.look.trim);
  o.traverse(n => { if ((n as THREE.SkinnedMesh).isSkinnedMesh) (n as THREE.SkinnedMesh).geometry = b.geo(lite); }); return u;
}
