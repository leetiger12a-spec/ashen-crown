// 주인공 기사 새 동작(사용자 2026-12-11 "넣기"): Mixamo 사람 동작을 기사 뼈에 옮긴 것(15-motion 설계서 2장, tools/art/k3d/mixamo).
// 장검(한손)·단검 = 칼·방패 묶음, 대검(양손) = 대검 묶음. 칼질은 고른 것(장검 2번 mx_atk_1h_a, 대검 4번 mx_atk_2h_c).
// 동작 JSON 은 public/lab/3d/motion/clips/ (retarget.py 출력), 읽는 법은 lab/3d/motion/lab.js clipOf 와 같다.
// 칼 길이: 변환한 기사 모델의 칼은 손에서 칼끝이 키의 약 85%라 무기마다 BLADE(키 비율)로 줄인다(lab.js weaponize 와 같은 방법).
import { stickOf, bossBow, bossStaff, dressStick, taper, type SM } from './stick3d.ts';
import * as THREE from 'three';
import { a3d } from './assets3d.ts';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { WEP } from '../data/heft.ts';
import { enchGroup } from './enchant3d.ts';

export type BladeKind = 'dagger' | 'sword' | 'great';
/** 손에서 칼끝까지 길이(키에 대한 비율). 비교 화면(lab.js BLADE)과 같은 값 */
export const BLADE: Record<BladeKind, number> = { dagger: .22, sword: .5, great: .7 };
/** 칼날 굵기 배율 */
const WIDTH: Record<BladeKind, number> = { dagger: .8, sword: 1, great: 1.35 };

/** 무기 id → 칼 모양. 양손 무기는 대검, 단검은 단검, 나머지(맨손 포함)는 장검 */
export function bladeKind(id?: string): BladeKind {
  if (id === 'dagger') return 'dagger';
  return WEP[id || 'none']?.grip === 2 ? 'great' : 'sword';
}
/** 칼 모양 → 동작 묶음(1h 칼·방패, 2h 대검) */
export const setOf = (k: BladeKind) => k === 'great' ? '2h' : '1h';
/** 기사 아닌 주인공 모델이 쥘 수 있는 칼(사용자 12-11: 궁수는 단검·장검 2개만). 그 밖의 무기(활 등)는 마지막 것으로 */
export const HERO_BLADES: Record<string, BladeKind[]> = { archer: ['dagger', 'sword'] };
export function heroBlade(hero: string, id?: string): BladeKind {
  const k = bladeKind(id), L = HERO_BLADES[hero]; return !L || L.includes(k) ? k : L[L.length - 1];
}
/** 동작 묶음별 파일 이름(대기·걷기·칼질·맞음·쓰러짐) */
export const MX_SET = {
  '1h': { idle: 'mx_idle_1h', walk: 'mx_walk_1h', atk: 'mx_atk_1h_a', hit: 'mx_hit_1h', die: 'mx_die_1h' },
  '2h': { idle: 'mx_idle_2h', walk: 'mx_walk_2h', atk: 'mx_atk_2h_c', hit: 'mx_hit_2h', die: 'mx_die_2h' },
  bow: { idle: 'mx_loc_idle', walk: 'mx_bow_run', atk: 'mx_bow_atk', hit: 'mx_bow_hit', die: 'mx_bow_die' },   // 궁수 활(Mixamo Pro Longbow, 15 설계서 7장): 쏘기 들기 .59·놓기 .71. 이동은 달리기(게임 3.5m/초에 걷기는 3.3배속이라 종종걸음, 동작 점검 12-23)
  mag: { idle: 'mx_mag_idle', walk: 'mx_mag_run', atk: 'mx_mag_atk2_1', hit: 'mx_mag_hit', die: 'mx_mag_die', cast: 'mx_mag_cast1' },   // 마법사: 검·방패 동작을 빌려 쓰던 것(12-12~12-23)을 지팡이 든 마법 동작으로
} as const;
/** 활 쏘는 주인공 모델(직업 기본 공격이 화살). 이 모델은 활 묶음으로 움직이고 왼손에 활을 쥠 */
export const HERO_BOW: Record<string, true> = { archer: true };
/** 칼 대신 지팡이(staffRig)를 쥐는 직업. 모델 몸은 접지 않음(사용자 12-23 "지팡이도 따로 만들어서 손에 쥐여줘") */
export const HERO_OWN: Record<string, true> = { mage: true };
/** 마법사 스킬별 동작(사용자 12-23): 쏘기 셋은 서로 다른 내지르기, 유성은 두 팔 들기·유성우는 돌며 부르기, 치유는 지팡이 들기 */
export const MAG_CAST: Record<string, string> = { bolt: 'mx_mag_atk2_5', frost: 'mx_mag_atk1_3', chain: 'mx_mag_atk1_1', meteor: 'mx_mag_area_2', storm: 'mx_mag_area_1', vow: 'mx_mag_cast1', rebirth: 'mx_mag_cast2', nova: 'mx_mag_atk2_1', ember: 'mx_mag_atk1_2', firewall: 'mx_mag_atk2_2', siphon: 'mx_mag_atk2_4', cage: 'mx_mag_atk2_3', gravity: 'mx_boss_cast', skyfall: 'mx_boss_cast_b' };
/** 스킬 동작 재생: 원본이 2~3초라 다 틀면 4배속이 됨 → 내지르는 순간(contact) 바로 앞에서 시작해 CAST_LEAD 초 뒤 내지르고 나머지는 CAST_TS 배로 마무리 */
export const CAST_TS = 1.7, CAST_LEAD = .16;
export const castStart = (dur: number, contact = .45) => Math.max(0, contact * dur - CAST_LEAD * CAST_TS);
/** 스킬 → 동작(사용자 12-23, 네 직업). hit: 원본에서 닿는 때(초, 없으면 표지 contact) · lead: 게임에서 스킬을 쓰고 닿기까지(초) · ts: 배속 · hold: 닿은 뒤 이어 보일 시간(초).
 *  lead 는 게임 판정에 맞춤: 칼 스킬은 ATK.HIT(.39), 둘레 스킬·쏘기는 거의 바로 */
export interface SkillAct { c: string; hit?: number; lead?: number; ts?: number; hold?: number }
export const SKILL_ACT: Record<string, SkillAct> = {
  ...Object.fromEntries(Object.entries(MAG_CAST).map(([k, c]) => [k, { c, hold: .6 }])),
  // 192 동작이 없던 셋: 바람걸음·순간 이동은 짧게 지팡이를 들고, 마나 보호막은 두 팔을 벌림
  swift: { c: 'mx_mag_cast2', ts: 2.2, lead: .2, hold: .35 }, blink: { c: 'mx_mag_cast1', ts: 2.4, lead: .12, hold: .3 }, mshield: { c: 'mx_boss_power', hit: .85, lead: .3, hold: .7 },
  // 기사: 크게 내려찍기·돌며 베기·한 바퀴·방패 들기·뛰어 찍기·칼 들어 맹세·돌아 꿇어 찍기·넓게 돌려 베기
  strike: { c: 'mx_atk_1h_b', lead: .39 }, charge: { c: 'mx_atk_1h_h', lead: .39 }, spin: { c: 'mx_axe_spin_h', hold: .55 }, block: { c: 'mx_block_1h', ts: 1.6, hold: .6 },
  quake: { c: 'mx_mut_jump_atk', lead: .2, hold: .5 }, guard: { c: 'mx_act_victory', hit: 2.6, lead: .3, ts: 2, hold: .6 }, judge: { c: 'mx_atk_1h_f', lead: .39, hold: .5 }, kingblade: { c: 'mx_atk_1h_i', hold: .5 },
  bash: { c: 'mx_atk_1h_c', lead: .39, ts: 1.3 }, rend: { c: 'mx_atk_1h_g', lead: .39 }, taunt: { c: 'mx_boss_taunt', hit: 1.4, lead: .3, hold: .7 }, counter: { c: 'mx_guard_1h', hit: .5, lead: .2, ts: 1, hold: .8 },   // 186
  shbreak: { c: 'mx_atk_1h_d', lead: .39, hold: .5 }, bstorm: { c: 'mx_axe_spin_l', lead: .3, hold: .6 }, lionheart: { c: 'mx_mut_roar', lead: .2, ts: 1.4, hold: .9 },   // 252
  // 군주: 내리치기·함성·칼바람·깃발 들기·진격 베기·두 팔 벌려 버티기·뛰어 찍기·넓게 돌려 베기
  royal: { c: 'mx_atk_1h_e', lead: .39 }, cry: { c: 'mx_boss_taunt', hit: 1.4, lead: .3, hold: .7 }, gale: { c: 'mx_axe_spin_l', hold: .5 }, banner: { c: 'mx_act_victory', hit: 2.6, lead: .3, ts: 2, hold: .6 },
  march: { c: 'mx_atk_1h_h', lead: .39 }, aegis: { c: 'mx_boss_power', hit: .85, lead: .3, hold: .7 }, crown: { c: 'mx_mut_jump_atk', lead: .2, hold: .5 }, kingflag: { c: 'mx_atk_1h_i', hold: .5 },
  awe: { c: 'mx_boss_threat', lead: .3, hold: .6 }, execute: { c: 'mx_atk_1h_a', lead: .39 }, rally: { c: 'mx_boss_cast', hit: 1.2, lead: .3, hold: .8 }, domain: { c: 'mx_axe_atk_d', lead: .3, hold: .5 },   // 186
  crchain: { c: 'mx_farm_pull', lead: .12, hold: .5 }, legion: { c: 'mx_boss_cast_b', lead: .3, hold: .8 }, reckon: { c: 'mx_atk_1h_f', lead: .39, hold: .6 },   // 252
  // 엘프: 앞으로 쏘기(연발·폭풍은 짧게, 하늘 꿰뚫기는 느리고 무겁게)·하늘로 쏘기 둘·숲의 숨결·구르기
  pierce: { c: 'mx_bow_atk', lead: .1 }, volley: { c: 'mx_bow_shoot', lead: .06, ts: 1.6 }, gust: { c: 'mx_bow_shoot', lead: .1, ts: 1 }, skyshot: { c: 'mx_bow_atk', lead: .22, ts: 1.1, hold: .6 },
  rain: { c: 'mx_bow_shoot_up', lead: .1 }, starrain: { c: 'mx_bow_atk_up', lead: .2, hold: .6 }, wind: { c: 'mx_mag_cast1', hit: .95, lead: .3, hold: .6 }, evade: { c: 'mx_adv_roll', hit: 0, lead: 0, ts: 1.6, hold: .85 },
  trap: { c: 'mx_farm_plant', hit: 2, lead: .35, hold: .6 }, venom: { c: 'mx_bow_draw', lead: .1, ts: 1.2 }, prey: { c: 'mx_npc_yell', hit: 1, lead: .3, hold: .5 }, focus: { c: 'mx_bow_equip', lead: .3, ts: 1, hold: .5 },   // 186
  split: { c: 'mx_bow_shoot', lead: .06, ts: 1.4 }, hawk: { c: 'mx_bow_shoot_up', lead: .13, hold: .6 }, starpierce: { c: 'mx_bow_atk', lead: .24, ts: 1, hold: .8 },   // 252
};
/** 스킬 동작 시간표: 원본의 시작 자리(초)·배속·보이는 시간(초) */
export function skillPlan(a: SkillAct, dur: number, contact = .45) { const ts = a.ts ?? CAST_TS, lead = a.lead ?? CAST_LEAD, hit = a.hit ?? contact * dur; return { at: Math.max(0, hit - lead * ts), ts, hold: lead + (a.hold ?? .4), hit: hit / dur }; }
/** 기사 달리기의 다리(발 속도 3.23m/초: 게임 이동 3.5 에 딱 맞음). 팔·몸통은 걷기의 칼·방패 든 자세를 그대로 씀 */
export const RUN_LEGS = 'mx_axe_run';
/** 방패로 하는 스킬: 대검을 들어 방패를 접었을 때도 이 동작 동안은 방패를 보임(192) */
export const SHIELD_ACT = new Set(['block', 'bash', 'counter']);
export const MX_FILES = [...new Set([...Object.values(MX_SET).flatMap(s => Object.values(s) as string[]), ...Object.values(SKILL_ACT).map(a => a.c), RUN_LEGS])];
const LEG = /^(hips|thigh|shin|foot)/;
/** 다리는 legs, 나머지는 upper 동작으로 합침(upper 를 legs 길이에 맞춤, 둘 다 한 바퀴 = 두 걸음). off: upper 를 앞당길 몫(0~1, 왼발 딛는 때 맞춤) */
export function runMix(legs: THREE.AnimationClip, upper: THREE.AnimationClip, off = 0): THREE.AnimationClip {
  const D = legs.duration, tr = legs.tracks.filter(t => LEG.test(t.name)).map(t => t.clone());
  for (const t of upper.tracks) {
    if (LEG.test(t.name)) continue;
    const f = (t as unknown as { createInterpolant(): { evaluate(x: number): ArrayLike<number> } }).createInterpolant(), N = 24, k = t.getValueSize(), v = new Float32Array((N + 1) * k), T = new Float32Array(N + 1);
    for (let i = 0; i <= N; i++) { T[i] = i / N * D; v.set(f.evaluate(((i / N + off) % 1) * upper.duration), i * k); }
    tr.push(new (t.constructor as new (n: string, t: Float32Array, v: Float32Array) => THREE.KeyframeTrack)(t.name, T, v));
  }
  const c = new THREE.AnimationClip(legs.name + '+' + upper.name, D, tr); c.userData = { ...legs.userData }; return c;
}
/** 대기 때 살아 있게(엘프: 원본은 머리가 2cm 만 움직임): 천천히 둘러보는 고개와 숨쉬기. 동작을 돌린 뒤 매 칸 더함. w 는 세기(다른 동작으로 넘어갈 때 0 으로) */
const LIFE = new WeakMap<THREE.Object3D, [THREE.Object3D, THREE.Quaternion][]>();
/** 더한 것을 되돌림: 믹서는 값이 그대로인 뼈를 다시 쓰지 않아, 안 되돌리면 쌓임. 동작을 돌리기 전에 부름 */
export function idleUndo(o: THREE.Object3D) { for (const [b, q] of LIFE.get(o) ?? []) b.quaternion.copy(q); LIFE.delete(o); }
/** 몸 기준 축으로 뼈를 더 돌림(되돌릴 값은 LIFE 에 쌓음) */
function turner(o: THREE.Object3D, w: number) {
  const sv = LIFE.get(o) ?? [], q = new THREE.Quaternion(), e = new THREE.Quaternion(), pq = new THREE.Quaternion(); LIFE.set(o, sv);
  return (n: string, ax: THREE.Vector3, a: number) => { const b = o.getObjectByName(n); if (!b?.parent) return; sv.unshift([b, b.quaternion.clone()]); b.parent.getWorldQuaternion(pq); o.getWorldQuaternion(q); const d = ax.applyQuaternion(q).applyQuaternion(pq.invert()); b.quaternion.premultiply(e.setFromAxisAngle(d.normalize(), a * w)); };
}
/** 192 엘프 달리기: 원본이 땅을 보며 반쯤 엎드려 뛰어 위에서 보면 등만 보였음 → 허리·가슴·고개를 세움(라디안, 뒤로 젖히는 쪽이 음수) */
export const RUN_UP = { spine: -.34, chest: -.2, head: -.12 };
export function runUp(o: THREE.Object3D, w: number) { if (w <= .001) return; const turn = turner(o, w); for (const [n, a] of Object.entries(RUN_UP)) { o.updateMatrixWorld(true); turn(n, new THREE.Vector3(1, 0, 0), a); } }
/** 211 마법사 스킬: 고개를 깊이 숙이면 두건만 보이므로 숙인 각을 HEAD_DOWN(라디안, 아래가 양수)까지만 둠. 모자란 만큼 고개 → 가슴 → 허리 순서로 세움 */
export const HEAD_DOWN = .3;
const HEAD0 = new WeakMap<THREE.Object3D, THREE.Vector3>(), HF = new THREE.Vector3(), HQ = new THREE.Quaternion();
/** 몸 기준으로 얼굴이 보는 쪽. 처음(묶은 자세)의 앞(+z)을 머리뼈에 묶어 둠 */
function faceDir(o: THREE.Object3D): THREE.Vector3 | null {
  const h = o.getObjectByName('head'); if (!h) return null;
  let f = HEAD0.get(h); if (!f) { let q: THREE.Quaternion | null = null; o.traverse(c => { const s = (c as THREE.SkinnedMesh).skeleton, i = s ? s.bones.indexOf(h as THREE.Bone) : -1; if (!q && i >= 0) q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(s.boneInverses[i])); }); f = new THREE.Vector3(0, 0, 1).applyQuaternion(q ?? h.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(o.getWorldQuaternion(HQ))); HEAD0.set(h, f); }
  o.updateMatrixWorld(true); return HF.copy(f).applyQuaternion(h.getWorldQuaternion(HQ)).applyQuaternion(o.getWorldQuaternion(HQ).invert());
}
/** 고개를 숙인 각(라디안, 아래가 양수) */
export const headDown = (o: THREE.Object3D) => { const f = faceDir(o); return f ? -Math.asin(Math.max(-1, Math.min(1, f.y))) : 0; };
export function headUp(o: THREE.Object3D, w: number) {
  if (w <= .001) return; const turn = turner(o, w);
  for (const [n, k] of [['head', .7], ['chest', .5], ['spine', .4]] as const) { const d = headDown(o) - HEAD_DOWN; if (d <= 0) return; const ax = new THREE.Vector3(HF.z, 0, -HF.x); if (ax.lengthSq() < 1e-4) return; turn(n, ax.normalize(), -Math.min(k, d)); }
}
export function idleLife(o: THREE.Object3D, t: number, w: number) {
  if (w <= .001) return;
  const turn = turner(o, w);
  const look = Math.sin(t * .45) + .6 * Math.sin(t * .83 + 1.3);
  turn('spine', new THREE.Vector3(1, 0, 0), Math.sin(t * 1.5) * .018); turn('chest', new THREE.Vector3(0, 1, 0), look * .05); o.updateMatrixWorld(true); turn('head', new THREE.Vector3(0, 1, 0), look * .2);
}

/** 옮긴 동작 JSON(retarget.py) 한 개 */
export interface MxData { name: string; fps: number; n: number; loop: boolean; bones: string[]; q: string; p: string; speed?: number; raise?: number; contact?: number }

const SAN = THREE.PropertyBinding.sanitizeNodeName;
const b64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
/** JSON → three 동작. userData 에 speed(걷기 발 속도 m/초)·raise·contact(칼질 표지) */
export function clipOf(d: MxData): THREE.AnimationClip {
  const q = new Int16Array(b64(d.q)), p = new Float32Array(b64(d.p)), nb = d.bones.length, tr: THREE.KeyframeTrack[] = [];
  const times = Float32Array.from({ length: d.n }, (_, i) => i / d.fps);
  d.bones.forEach((b, j) => {
    const v = new Float32Array(d.n * 4);
    for (let f = 0; f < d.n; f++) {
      let s = 0; for (let k = 0; k < 4; k++) { v[f * 4 + k] = q[(f * nb + j) * 4 + k] / 32767; s += v[f * 4 + k] ** 2; }
      s = Math.sqrt(s) || 1; for (let k = 0; k < 4; k++) v[f * 4 + k] /= s;
    }
    tr.push(new THREE.QuaternionKeyframeTrack(SAN(b) + '.quaternion', times as unknown as number[], v as unknown as number[]));
  });
  tr.push(new THREE.VectorKeyframeTrack(SAN('hips') + '.position', times as unknown as number[], p as unknown as number[]));
  const c = new THREE.AnimationClip(d.name, (d.n - 1) / d.fps, tr); c.userData = { speed: d.speed, raise: d.raise, contact: d.contact }; return c;
}
/** 다른 모델(같은 16뼈 이름, 궁수 등)에 기사용 동작 옮기기: 뼈의 쉴 때 방향이 모델마다 달라(비틀림 25~57°) 그대로 쓰면 팔다리가 꼬임.
 *  뼈마다 C = (기사 쉴 때 세계 회전)⁻¹·(대상 쉴 때 세계 회전) 로 q' = C(부모)⁻¹·q·C(뼈). 엉덩이 위치는 엉덩이 높이 비로 줄임 */
export function retarget(c: THREE.AnimationClip, src: THREE.Object3D, dst: THREE.Object3D): THREE.AnimationClip {
  src.updateMatrixWorld(true); dst.updateMatrixWorld(true);
  const W = (o: THREE.Object3D, n: string) => o.getObjectByName(n)?.getWorldQuaternion(new THREE.Quaternion());
  const C: Record<string, THREE.Quaternion> = {}, par: Record<string, string | undefined> = {};
  for (const t of c.tracks) { const n = t.name.split('.')[0]; if (C[n]) continue; const a = W(src, n), b = W(dst, n); if (!a || !b) continue; C[n] = a.invert().multiply(b); par[n] = dst.getObjectByName(n)!.parent?.name; }
  const hy = (o: THREE.Object3D) => o.getObjectByName(SAN('hips'))!.getWorldPosition(new THREE.Vector3()).y, k = hy(dst) / Math.max(1e-3, hy(src));
  const q = new THREE.Quaternion(), tr = c.tracks.filter(t => t.name.endsWith('.quaternion') || t.name === `${SAN('hips')}.position` || !dst.getObjectByName(t.name.split('.')[0])).map(t => {   // 엉덩이 말고 다른 뼈의 자리·크기는 원래 뼈대 축의 값이라 옮기면 정강이가 머리 위로 솟음(v92)
    const n = t.name.split('.')[0], v = Float32Array.from(t.values);
    if (t.name.endsWith('.quaternion') && C[n]) { const cp = C[par[n] ?? ''] ? C[par[n]!].clone().invert() : new THREE.Quaternion(); for (let i = 0; i < v.length; i += 4) { q.fromArray(v, i); q.premultiply(cp).multiply(C[n]).toArray(v, i); } }
    else if (t.name.endsWith('.position')) for (let i = 0; i < v.length; i++) v[i] *= k;
    const T = t.clone(); T.values = v; return T;
  });
  if (!/_die|^die/.test(c.name)) ground(dst, tr);
  const out = new THREE.AnimationClip(c.name, c.duration, tr); out.userData = { ...c.userData, speed: (c.userData.speed as number | undefined) && (c.userData.speed as number) * k }; return out;
}
/** 다리 길이 비율이 달라 발이 땅에 묻히는 만큼(동작 동안 가장 낮은 발) 엉덩이를 올림. 쓰러짐은 빼고, 이상한 값(25cm 넘음)은 그대로 */
function ground(dst: THREE.Object3D, tr: THREE.KeyframeTrack[]) {
  const feet = ['footL', 'footR'], pt = tr.find(t => t.name === 'hips.position'), hp = dst.getObjectByName('hips'); if (!pt || !hp?.parent || !feet.every(n => dst.getObjectByName(n))) return;
  const v = new THREE.Vector3(), low = (o: THREE.Object3D) => Math.min(...feet.map(n => o.getObjectByName(n)!.getWorldPosition(v).y)), rest = low(dst), o = SkeletonUtils.clone(dst), mx = new THREE.AnimationMixer(o), cl = new THREE.AnimationClip('g', -1, tr), a = mx.clipAction(cl).play();
  let m = 9; for (let i = 0; i <= 24; i++) { a.time = Math.min(cl.duration * i / 24, cl.duration - 1e-4); mx.update(0); o.updateMatrixWorld(true); m = Math.min(m, low(o)); }
  const d = rest - m; if (d < .01 || d > .25) return;
  const q = hp.parent.getWorldQuaternion(new THREE.Quaternion()).invert(), s = hp.parent.getWorldScale(new THREE.Vector3()), up = new THREE.Vector3(0, d, 0).applyQuaternion(q).divide(s);
  for (let i = 0; i < pt.values.length; i += 3) { pt.values[i] += up.x; pt.values[i + 1] += up.y; pt.values[i + 2] += up.z; }
}
/** 묶음 동작 모두 받기. 하나라도 못 받으면 예외(부르는 쪽이 예전 동작으로 둠) */
export async function loadMx(base: string, names: readonly string[] = MX_FILES): Promise<Record<string, THREE.AnimationClip>> {
  const out: Record<string, THREE.AnimationClip> = {};
  await Promise.all(names.map(async n => { const r = await fetch(a3d(`${base}${n}.json`)); if (!r.ok) throw new Error(n); out[n] = clipOf(await r.json()); }));
  return out;
}

const domJoint = (sk: THREE.BufferAttribute, sw: THREE.BufferAttribute, i: number) => { let b = 0, w = -1; for (let k = 0; k < 4; k++) { const x = sw.getComponent(i, k); if (x > w) { w = x; b = sk.getComponent(i, k); } } return b; };
/** 뼈의 묶을 때 위치(메시 정점과 같은 좌표). bindMatrixInverse 는 'attached' 묶음에서 그릴 때마다 지금 세계 위치의 역으로 바뀌므로
 *  (주인공이 맵 원점에서 멀면 수백 m 어긋나 칼이 길게 늘어났음, 3D v19) 묶을 때 그대로인 bindMatrix 를 뒤집어 씀 */
function bindPos(m: THREE.SkinnedMesh, name: string) {
  const i = m.skeleton.bones.findIndex(b => b.name === SAN(name));
  return new THREE.Vector3().applyMatrix4(new THREE.Matrix4().copy(m.skeleton.boneInverses[i]).invert()).applyMatrix4(new THREE.Matrix4().copy(m.bindMatrix).invert());
}
/** 칼끝 정점 번호: 오른손에 묶인 정점 중 손에서 먼 쪽(맨 끝 5% 는 떨어져 나간 점이라 뺌) */
export function tipIndex(m: THREE.SkinnedMesh): number {
  const g = m.geometry, P = g.attributes.position, sk = g.attributes.skinIndex as THREE.BufferAttribute, sw = g.attributes.skinWeight as THREE.BufferAttribute;
  const h = m.skeleton.bones.findIndex(b => b.name === SAN('hand.R')), hp = bindPos(m, 'hand.R'), v = new THREE.Vector3(), L: [number, number][] = [];
  for (let i = 0; i < P.count; i++) if (domJoint(sk, sw, i) === h) L.push([v.fromBufferAttribute(P, i).distanceTo(hp), i]);
  L.sort((a, b) => a[0] - b[0]); return L[Math.floor(L.length * .95)]?.[1] ?? 0;
}
/** 칼 모양 바꾼 몸 메시 모양(원본 m.geometry 는 그대로). 칼날 길이 BLADE, 단검 가늘게·대검 두껍게, 대검은 방패를 아래팔로 접어 숨김 */
export function weaponGeo(m: THREE.SkinnedMesh, kind: BladeKind): THREE.BufferGeometry {
  const g = m.geometry.clone(), P = g.attributes.position, sk = g.attributes.skinIndex as THREE.BufferAttribute, sw = g.attributes.skinWeight as THREE.BufferAttribute, B = m.skeleton.bones, J = (n: string) => B.findIndex(b => b.name === SAN(n));
  const h = J('hand.R'); if (h < 0) return g;
  const hp = bindPos(m, 'hand.R'), tip = new THREE.Vector3().fromBufferAttribute(P, tipIndex(m)), ax = tip.clone().sub(hp).normalize();
  const v = new THREE.Vector3(), q = new THREE.Vector3(), wid = WIDTH[kind], ys: number[] = [];
  for (let i = 0; i < P.count; i++) if (domJoint(sk, sw, i) !== h) ys.push(P.getY(i));   // 키: 칼을 뺀 정점의 높이 폭(1%~99%)
  ys.sort((a, b) => a - b); const lo = ys[Math.floor(ys.length * .01)], hi = ys[Math.floor(ys.length * .99)];
  const tt = tip.clone().sub(hp).dot(ax), len = Math.min(1, Math.max(.05, (BLADE[kind] * (hi - lo) - .08) / Math.max(.1, tt - .08)));   // 줄이기만(늘이지 않음)
  for (let i = 0; i < P.count; i++) if (domJoint(sk, sw, i) === h) {
    v.fromBufferAttribute(P, i).sub(hp); const t = v.dot(ax); if (t < .08) continue;   // 손잡이·손은 그대로
    q.copy(ax).multiplyScalar(t); v.sub(q).multiplyScalar(wid); v.addScaledVector(ax, .08 + (t - .08) * len).add(hp); P.setXYZ(i, v.x, v.y, v.z);
  }
  if (kind === 'great') {   // 방패: 왼쪽 아래팔에 묶인 정점 중 팔뼈 줄기에서 먼 것 → 줄기로 접음
    const f = J('farm.L'), a = bindPos(m, 'farm.L'), b = bindPos(m, 'hand.L'), ab = b.clone().sub(a), L2 = ab.lengthSq();
    if (f >= 0 && L2 > 0) for (let i = 0; i < P.count; i++) if (domJoint(sk, sw, i) === f) {
      v.fromBufferAttribute(P, i); const t = Math.min(1, Math.max(0, v.clone().sub(a).dot(ab) / L2)); q.copy(a).addScaledVector(ab, t);
      if (v.distanceTo(q) > .13) P.setXYZ(i, q.x, q.y, q.z);
    }
  }
  P.needsUpdate = true; g.computeBoundingSphere(); g.userData = {}; return g;
}
/** 칼 길이 재기(시험용): 손에서 칼끝까지 ÷ 칼 뺀 키 */
export function bladeRatio(m: THREE.SkinnedMesh): number {
  const g = m.geometry, P = g.attributes.position, sk = g.attributes.skinIndex as THREE.BufferAttribute, sw = g.attributes.skinWeight as THREE.BufferAttribute, h = m.skeleton.bones.findIndex(b => b.name === SAN('hand.R'));
  const ys: number[] = []; for (let i = 0; i < P.count; i++) if (domJoint(sk, sw, i) !== h) ys.push(P.getY(i));
  ys.sort((a, b) => a - b); const H = ys[Math.floor(ys.length * .99)] - ys[Math.floor(ys.length * .01)];
  return new THREE.Vector3().fromBufferAttribute(P, tipIndex(m)).distanceTo(bindPos(m, 'hand.R')) / H;
}

/** 오른손에 든 것(궁수의 활 등)을 손·팔로 접어 숨긴 몸 모양. 손 둘레 .12 m 안(손가락)은 그대로 */
export function emptyHandGeo(m: THREE.SkinnedMesh): THREE.BufferGeometry {
  if (m.userData.clean) return m.geometry.clone();   // 다시 심은 몸(tools/art/k3d/relod.ts): 붙은 무기를 이미 떼어 둠
  const g = m.geometry.clone(), P = g.attributes.position, sk = g.attributes.skinIndex as THREE.BufferAttribute, sw = g.attributes.skinWeight as THREE.BufferAttribute;
  const h = m.skeleton.bones.findIndex(b => b.name === SAN('hand.R')); if (h < 0) return g;
  const hp = bindPos(m, 'hand.R'), v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) if (domJoint(sk, sw, i) === h && v.fromBufferAttribute(P, i).distanceTo(hp) > .12) P.setXYZ(i, hp.x, hp.y, hp.z);
  // 팔에 묶인 활 줄기: 위팔·아래팔 정점 중 팔뼈 줄기에서 .15 m 넘게 떨어진 것 → 줄기로 접음(방패 접기와 같은 방법)
  const q = new THREE.Vector3();
  for (const [bn, a, b] of [['uarm.R', 'uarm.R', 'farm.R'], ['farm.R', 'farm.R', 'hand.R']] as const) {
    const j = m.skeleton.bones.findIndex(x => x.name === SAN(bn)); if (j < 0) continue;
    const pa = bindPos(m, a), ab = bindPos(m, b).sub(pa), L2 = ab.lengthSq(); if (!L2) continue;
    for (let i = 0; i < P.count; i++) if (domJoint(sk, sw, i) === j) { v.fromBufferAttribute(P, i); const t = Math.min(1, Math.max(0, v.clone().sub(pa).dot(ab) / L2)); q.copy(pa).addScaledVector(ab, t); if (v.distanceTo(q) > .15) P.setXYZ(i, q.x, q.y, q.z); }
  }
  P.needsUpdate = true; g.computeBoundingSphere(); g.userData = {}; return g;
}
const bigSkin = (o: THREE.Object3D) => { let s: THREE.SkinnedMesh | null = null; o.traverse(n => { const m = n as THREE.SkinnedMesh; if (m.isSkinnedMesh && !m.userData.xr && (!s || m.geometry.attributes.position.count > s.geometry.attributes.position.count)) s = m; }); return s as THREE.SkinnedMesh | null; };
/** 쥔 칼날 기본 색. 무기 색(defs.ts col)을 이만큼 섞음(2D 무기 색 단계) */
export const BLADE_STEEL = 0xd0d4dc, WEP_MIX = { blade: .6 };
/** 쉴 때 손→칼끝 방향(변환 기사 knight_lo 에서 잰 값). src 가 몸 없는 뼈대(rig.glb)일 때 씀 */
export const REST_TIP: [number, number, number] = [-.426027, -.584489, -.69056];
/** 기사 아닌 모델 손에 쥐여 줄 칼(따로 만든 칼날+코등이). 기사 칼과 같은 방향(기사 쉴 때 손→칼끝)을 대상 손뼈 좌표로 옮김.
 *  동작은 retarget 으로 손 회전이 기사와 같으니 칼도 기사처럼 움직임. o 는 대상 손뼈에 붙이고, tip 은 o 안의 칼끝 */
export function heldBlade(src: THREE.Object3D, dst: THREE.Object3D, kind: BladeKind, art?: { mesh: (L: number, w: number) => THREE.Mesh; palm: number; /** 휜 칼날의 가운데가 옆으로 밀린 거리(m) */ mid?: (v: number, w: number) => number }) {
  src.updateMatrixWorld(true); dst.updateMatrixWorld(true);
  const k = bigSkin(src), d = k ? k.getVertexPosition(tipIndex(k), new THREE.Vector3()).applyMatrix4(k.matrixWorld).sub(src.getObjectByName(SAN('hand.R'))!.getWorldPosition(new THREE.Vector3())).normalize() : new THREE.Vector3(...REST_TIP);
  const hb = dst.getObjectByName(SAN('hand.R'))!, s = hb.getWorldScale(new THREE.Vector3()).x || 1;
  const l = d.applyQuaternion(hb.getWorldQuaternion(new THREE.Quaternion()).invert()), H = new THREE.Box3().setFromObject(dst).getSize(new THREE.Vector3()).y;
  const L = BLADE[kind] * H, w = WIDTH[kind];
  const blade = new THREE.CylinderGeometry(.004, .04 * w, L, 4); blade.scale(1, 1, .3); blade.translate(0, .08 + L / 2, 0);
  const guard = new THREE.BoxGeometry(.13 * w, .022, .03); guard.translate(0, .075, 0);
  const grip = new THREE.CylinderGeometry(.014, .014, .14, 6); grip.translate(0, .01, 0);
  const o = new THREE.Group();
  if (art) o.add(art.mesh(L, w)); else o.add(new THREE.Mesh(blade, new THREE.MeshStandardMaterial({ color: BLADE_STEEL, metalness: .85, roughness: .3 })));
  if (!art) o.add(new THREE.Mesh(guard, new THREE.MeshStandardMaterial({ color: 0x8a6a3a, metalness: .6, roughness: .5 })));
  if (!art) o.add(new THREE.Mesh(grip, new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: .8 })));
  const bm = (o.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial;
  const sk = (o.children[0] as THREE.Mesh).geometry, mid = (v: number) => art?.mid?.(v, w) ?? 0, at = (v: number) => new THREE.Vector3(mid(v), .085 + v * L, 0);   // 강화 빛(enchant3d): 날을 따라 휜 줄
  const gl = enchGroup(() => ({ line: Array.from({ length: 13 }, (_, i) => at(i / 12)), prof: u => w * (1 - .35 * u), skin: [sk], y: [.085, .085 + L], mode: 0, hw: mid(1) ? 0 : (art ? .064 : .03) * w, cut: [at(.3), at(1)] })); o.add(gl);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), l); o.scale.setScalar(1 / s);
  if (art) o.position.copy(dst.getObjectByName(SAN('hand.R'))!.position).normalize().multiplyScalar(art.palm);   // 손목이 아니라 손바닥에 쥠
  return { o, tip: new THREE.Vector3(0, .08 + L, 0), gl, bm };
}

/** 동작마다 지팡이가 향하는 쪽(몸 기준: x 왼쪽 +, y 위, z 앞). p 는 동작 진행 0~1. 공격은 들었다가 닿는 순간 수정이 앞을 겨눔, 쓰러지면 땅에 누움 */
export function staffDir(act: string, p: number, contact: number): [number, number, number] {
  if (act === 'walk') return [-.12, 1, .4];
  if (act === 'atk') return p < contact - .12 ? [-.1, 1, -.15] : p < contact + .2 ? [.05, .6, .85] : [-.06, 1, .08];
  if (act === 'cast') return p > .15 && p < .85 ? [0, 1, .2] : [-.06, 1, .08];
  if (act === 'hit') return [-.3, 1, -.1];
  if (act === 'die') return p < .5 ? [-.3, 1, 0] : [-.95, .04, .3];
  return [-.06, 1, .08];
}
/** 지팡이 4종(사용자 12-23 "4종 모양도 각각 다르게"): 견습(dagger) 말린 나무 갈고리, 마력(sword) 금 발톱, 은빛(great) 초승달, 잿불(ember) 탄 자루와 불꽃 뿔. 보스 무기 21종은 stick3d */
type Base4 = 'novice' | 'mana' | 'silver' | 'ember';
/** 기본 네 단계 또는 보스 무기 이름(stick3d stickOf) */
export type StaffKind = Base4 | (string & {});
const STAFF_OF: Record<string, Base4> = { dagger: 'novice', sword: 'mana', great: 'silver', ember: 'ember' }, GEM: Record<string, number> = { novice: 0x9fe0a0, mana: 0x4aa8ff, silver: 0xd8e8ff, ember: 0xff6a1a };
export const staffKind = (id?: string): StaffKind => (id ? STAFF_OF[id] ?? (stickOf(id) ? id : 'silver') : 'novice');
/** 수정 색: 기본 4종은 정해진 색, 보스 무기는 그 무기 색 */
export const staffGem = (id?: string, col?: string): number | string => (id && !STAFF_OF[id] && col ? col : GEM[staffKind(id)] ?? GEM.silver);
/** 지팡이 모양(자루·장식·수정). y 는 손 기준, dn 끝 ~ top 자루 위 */
export function staffArt(kind: Base4, dn: number, top: number) {
  const L = top - dn, V = (x: number, y: number, z = 0) => new THREE.Vector3(x, top + y, z), trim: THREE.BufferGeometry[] = [];
  const horn = (P: THREE.Vector3[], r0: number, r1: number, mid = Math.max(r0, r1), n = 18) => taper(P, u => (1 - u) * (1 - u) * r0 + 2 * u * (1 - u) * mid + u * u * r1, n);
  const ring = (y: number, r: number, t: number) => { const k = new THREE.TorusGeometry(r, t, 6, 14); k.rotateX(Math.PI / 2); k.translate(0, y, 0); trim.push(k); };
  const pole = (r0: number, r1: number, knot: number, every: number) => { const P = [new THREE.Vector2(0, dn)]; for (let i = 0; i <= 20; i++) P.push(new THREE.Vector2(r0 + (r1 - r0) * i / 20 + (i % every === 2 ? knot : 0), dn + L * i / 20)); P.push(new THREE.Vector2(0, top)); return new THREE.LatheGeometry(P, 8); };
  const ball = (r: number, y: number, x = 0) => { const k = new THREE.SphereGeometry(r, 14, 10); k.translate(x, top + y, 0); return k; }, oct = (r: number, h: number, y: number, x = 0) => { const k = new THREE.OctahedronGeometry(r); k.scale(1, h, 1); k.translate(x, top + y, 0); return k; };
  type M = SM; const out = (shaft: THREE.BufferGeometry, shaftM: M, trimM: M, gem: THREE.BufferGeometry, y: number, glow?: THREE.BufferGeometry) => ({ shaft, shaftM, trim: mergeGeometries(trim), trimM, gem, gemC: GEM[kind], gemY: top + y, glow });
  if (kind === 'novice') {   // 휘고 옹이진 나무가 위에서 갈고리로 말려 작은 수정을 매닮. 손잡이는 가죽끈
    const w: THREE.Vector3[] = []; for (let i = 0; i <= 9; i++) w.push(new THREE.Vector3(i > 0 ? Math.sin(i * 1.9) * .011 : 0, dn + (L - .06) * i / 9, Math.cos(i * 2.3) * .009));
    w.push(V(-.028, .03)); for (let i = 0; i <= 9; i++) { const a = Math.PI * (1.08 - i * .17), q = .078 - i * .0036; w.push(V(.045 + Math.cos(a) * q, .1 + Math.sin(a) * q)); }
    for (let i = 0; i < 6; i++) ring(-.07 + i * .026, .021, .0065); ring(top - .1, .024, .008);
    const cord = horn([V(.045, .168), V(.046, .14), V(.045, .115)], .004, .004); trim.push(cord);
    return out(horn(w, .017, .008, .023, 90), [0x6b4a2c, 0, .9], [0x3a2415, 0, .85], oct(.026, 1.5, .078, .042), .08);
  }
  if (kind === 'silver') {   // 은 자루, 위로 열린 초승달이 달빛 구슬을 품음, 양옆 작은 수정
    const R = .105, cy = .13, P: THREE.Vector3[] = []; for (let i = 0; i <= 14; i++) { const a = -Math.PI / 2 + (i / 14 * 2 - 1) * 2.35; P.push(V(Math.cos(a) * R, cy + Math.sin(a) * R)); }
    trim.push(horn(P, .001, .001, .036)); ring(dn + .03, .016, .008); for (const y of [.55, .5, .1, .07]) ring(top - y, .019, .006); ring(top - .01, .026, .012);
    for (const x of [-1, 1]) trim.push(horn([V(x * .012, -.06), V(x * .06, -.05), V(x * .085, -.005)], .009, .002));
    const gem = mergeGeometries([ball(.048, cy), ball(.013, .012, -.088), ball(.013, .012, .088)]); gem.rotateY(.5); trim.forEach(t => t.rotateY(.5));
    return out(pole(.011, .014, .003, 7), [0xaeb8c8, .85, .35], [0xe4ebf5, .9, .22], gem, cy);
  }
  if (kind === 'ember') {   // 검게 탄 자루에 불씨 금, 불꽃처럼 휜 뿔 5개가 불덩이를 감쌈
    for (let i = 0; i < 5; i++) { const q = i / 5 * Math.PI * 2, h = i % 2 ? .2 : .27, at = (r: number, y: number, t: number) => V(Math.cos(q + t) * r, y, Math.sin(q + t) * r); trim.push(horn([at(.016, -.05, 0), at(.075, .03, .15), at(.082, .11, .45), at(.05, h * .8, .75), at(.062, h, .95)], .014, .001, .016)); }
    ring(top - .05, .025, .011); ring(top - .32, .022, .007); ring(dn + .02, .016, .009);
    const flame = new THREE.LatheGeometry([[0, -.055], [.024, -.045], [.042, -.02], [.046, .005], [.036, .04], [.02, .075], [.008, .11], [0, .135]].map(([r, y]) => new THREE.Vector2(r, top + .09 + y)), 14);
    const vein = [0, 1].map(k => { const P: THREE.Vector3[] = []; for (let i = 0; i <= 16; i++) { const a = k * Math.PI + i * .62; P.push(new THREE.Vector3(Math.cos(a) * .0165, top - .6 + i * .034, Math.sin(a) * .0165)); } return horn(P, .001, .0045); });
    return out(pole(.013, .018, .005, 3), [0x1c1614, .1, .8], [0x3a2622, .55, .5], flame, .1, mergeGeometries(vein));
  }
  ring(dn + .03, .016, .007); ring(top - .2, .02, .006); ring(top - .03, .024, .01); ring(top, .03, .008);   // 마력: 금 발톱 4개가 푸른 수정을 감쌈
  for (let i = 0; i < 4; i++) { const q = i * Math.PI / 2, c = Math.cos(q), z = Math.sin(q); trim.push(horn([[.024, 0], [.072, .05], [.066, .125], [.024, .185]].map(([r, y]) => V(r * c, y, r * z)), .0085, .004)); }
  return out(pole(.0135, .0175, .0035, 5), [0x4a2f1c, 0, .75], [0xc79a3e, .85, .32], oct(.045, 1.75, .1), .1);
}
/** 자루·장식 메시. 장면(scene3d)이 userData.stick 재질에 knightSkin 을 입히면 꼭짓점 색·재질이 살아남. 안 입혀도(비교 화면) 제 색 */
function stickMesh(k: THREE.BufferGeometry, m: SM) { const q = new THREE.Mesh(dressStick(k, m), new THREE.MeshStandardMaterial({ color: m[0], metalness: m[1], roughness: m[2] })); q.userData.stick = true; q.castShadow = true; return q; }
/** 오른손 지팡이(모양은 staffArt). 길이는 대기 자세(clip 가운데)의 손 높이에 맞춰 끝이 땅을 짚음.
 *  g 는 오른손뼈에 붙임. 손목을 그대로 따라가면 흔들리고 몸을 뚫어서, 방향은 매 칸 pose 가 몸 기준(staffDir)으로 정함. cm 은 수정 재질(무기 색을 섞음), gl 은 강화 빛, tip 은 g 안의 수정 자리 */
export function staffRig(base: THREE.Object3D, clip: THREE.AnimationClip, kind: StaffKind = 'mana') {
  const o = SkeletonUtils.clone(base), mx = new THREE.AnimationMixer(o), a = mx.clipAction(clip).play(); a.time = clip.duration / 2; mx.update(0); o.updateMatrixWorld(true);
  const hb = o.getObjectByName(SAN('hand.R'))!, s = hb.getWorldScale(new THREE.Vector3()).x || 1, el = o.getObjectByName(SAN('farm.R'))!.getWorldPosition(new THREE.Vector3()), hp = hb.getWorldPosition(new THREE.Vector3());
  const iq = hb.getWorldQuaternion(new THREE.Quaternion()).invert(), H = new THREE.Box3().setFromObject(base).getSize(new THREE.Vector3()).y;
  const palm = hp.clone().sub(el).normalize().multiplyScalar(.07).applyQuaternion(iq);   // 손뼈는 손목 → 손바닥 가운데로
  const dn = -Math.min(hp.y - .02, .8 * H), top = dn + 1.02 * H, g = new THREE.Group(), std = (color: number, metalness: number, roughness: number) => new THREE.MeshStandardMaterial({ color, metalness, roughness }), body = (k: THREE.BufferGeometry, m: SM) => stickMesh(k, m);
  const A: ReturnType<typeof staffArt> = stickOf(kind) ? { glow: undefined, ...bossStaff(kind, dn, top) } : staffArt(kind as Base4, dn, top), cm = std(A.gemC, 0, .2); cm.emissive.setHex(A.gemC); cm.emissiveIntensity = .9;
  g.add(body(A.shaft, A.shaftM), body(A.trim, A.trimM), new THREE.Mesh(A.gem, cm));
  if (A.glow) { const m = std(0x1a0a04, 0, .8); m.emissive.setHex(0xff5a14); m.emissiveIntensity = 1.6; g.add(new THREE.Mesh(A.glow, m)); }   // 잿불 자루의 불씨 금
  const gl = enchGroup(() => ({ line: Array.from({ length: 13 }, (_, i) => new THREE.Vector3(0, A.gemY - .55 + i / 12 * .67, 0)), prof: u => .4 + 1.2 * Math.exp(-(((u - .82) / .17) ** 2)), skin: [A.shaft, A.trim!, A.gem], y: [dn, A.gemY + .15], mode: 1, hw: 0, cut: [new THREE.Vector3(0, A.gemY - .2, 0), new THREE.Vector3(0, A.gemY + .1, 0)] })); g.add(gl);   // 강화 빛: 수정을 감싸 자루로 스러짐
  palm.divideScalar(s); g.position.copy(palm); g.scale.setScalar(1 / s);
  const Y = new THREE.Vector3(0, 1, 0), cur = new THREE.Vector3(...staffDir('idle', 0, .5)).normalize(), v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  return {
    g, gl, cm, kind, tip: new THREE.Vector3(0, A.gemY, 0), foot: new THREE.Vector3(0, dn, 0),
    /** 매 칸(동작을 돌리고 세계 행렬을 갱신한 뒤): 몸 기준 방향으로 부드럽게 돌리고, 끝이 땅에 묻히면 손 안에서 위로 밀어 올림 */
    pose(o: THREE.Object3D, act: string, p: number, contact: number, dt: number) {
      const hand = g.parent; if (!hand) return;
      cur.lerp(v.set(...staffDir(act, p, contact)).normalize(), 1 - Math.exp(-14 * dt)).normalize();
      q2.setFromUnitVectors(Y, cur).premultiply(o.getWorldQuaternion(q)); v.copy(Y).applyQuaternion(q2); g.quaternion.copy(hand.getWorldQuaternion(q)).invert().multiply(q2);
      w.copy(palm); hand.localToWorld(w); const low = w.y + dn * v.y - o.getWorldPosition(new THREE.Vector3()).y, up = (act === 'idle' ? .02 - low : Math.max(0, .02 - low)) / Math.max(.3, v.y);   // 대기는 늘 땅을 짚음
      g.position.copy(palm); if (up) { w.addScaledVector(v, Math.max(-.3, Math.min(up, .5 * H))); g.position.copy(hand.worldToLocal(w)); }
      g.updateMatrixWorld(true);
    },
  };
}
/** 다 당긴 순간(t 초)의 두 손: 화살 방향(오른손→왼손), 활 줄기(위쪽을 화살 방향에 수직으로). 비교 화면 lab.js drawPose 와 같음 */
export function drawPose(base: THREE.Object3D, clip: THREE.AnimationClip, t: number) {
  const o = SkeletonUtils.clone(base), mx = new THREE.AnimationMixer(o), a = mx.clipAction(clip).play(); a.time = t; mx.update(0); o.updateMatrixWorld(true);
  const P = (n: string) => o.getObjectByName(SAN(n))!.getWorldPosition(new THREE.Vector3()), L = P('hand.L'), R = P('hand.R'), arrow = L.clone().sub(R); arrow.normalize();
  const up = new THREE.Vector3(0, 1, 0), axis = up.clone().addScaledVector(arrow, -up.dot(arrow)).normalize();
  return { o, arrow, axis };
}
/** 활 4종(사용자 12-23, 단계는 지팡이와 같음): 낡은 단궁(짧고 옹이진 나무), 요정의 장궁(되말린 끝·금 장식·잎), 은빛 활(초승달 날·구슬), 잿불활(탄 나무·불꽃 가시·불씨 금). 보스 무기 21종은 stick3d.
 *  활 좌표: y 줄기(위 +), x 시위 쪽 +, 손잡이가 원점. H 는 몸 키 */
export function bowArt(kind: Base4, H: number) {
  const len = { novice: .68, mana: .98, silver: .84, ember: .86 }[kind] * H, end = (u: number, k: number) => Math.max(0, (Math.abs(u) - k) / (1 - k)) ** 1.6;
  const X = (u: number) => { const a = Math.abs(u); return len * (kind === 'novice' ? .11 * u * u + Math.sin(u * 9) * .006 : kind === 'mana' ? .17 * a ** 2 - .05 * end(u, .74) : kind === 'silver' ? .15 * a ** 1.7 + .035 * Math.exp(-((u / .17) ** 2)) - .03 * end(u, .8) : .16 * a ** 1.3 - .03 * end(u, .85)) - .03; };
  const at = (u: number, x = 0, z = 0) => new THREE.Vector3(X(u) + x, u * len / 2, z), pts: THREE.Vector3[] = []; for (let i = 0; i <= 32; i++) pts.push(at(i / 16 - 1));
  const trim: THREE.BufferGeometry[] = [], gem: THREE.BufferGeometry[] = []; let glow: THREE.BufferGeometry | undefined;
  const ring = (u: number, r: number, t: number) => { const k = new THREE.TorusGeometry(r, t, 5, 12); k.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), at(u + .01).sub(at(u - .01)).normalize())); const p = at(u); k.translate(p.x, p.y, p.z); trim.push(k); };
  const horn = (P: THREE.Vector3[], r0: number, r1: number, mid = r0) => taper(P, u => (1 - u) * (1 - u) * r0 + 2 * u * (1 - u) * mid + u * u * r1, 10, 5);
  const orb = (u: number, x: number, r: number, h = 1) => { const k = new THREE.SphereGeometry(r, 12, 8); k.scale(1, h, 1); const p = at(u, x); k.translate(p.x, p.y, 0); gem.push(k); };
  const S = [-1, 1]; let r: (a: number) => number, flat = 1;
  if (kind === 'novice') { r = a => .019 - .009 * a + (Math.sin(a * 23) > .8 ? .003 : 0); for (let i = -3; i <= 3; i++) ring(i * .035, .02, .006); for (const k of S) for (let i = 0; i < 3; i++) ring(k * (.55 + i * .03), .0155, .004); const c = new THREE.OctahedronGeometry(.012).toNonIndexed(); c.translate(X(.15) - .02, .15 * len / 2, 0); gem.push(c); }
  else if (kind === 'mana') {
    r = a => .017 - .011 * a; for (const k of S) { ring(k * .1, .02, .007); ring(k * .13, .018, .004); ring(k * .72, .012, .005); }
    for (const k of S) for (const [u, d] of [[.2, .075], [.32, .06], [.44, .045]]) for (const z of S) trim.push(horn([at(k * u, -.004, z * .006), at(k * (u + .07), -.03, z * d * .45), at(k * (u + .16), -.018, z * .012)], .004, .001, .017));   // 잎 장식
    orb(0, -.024, .02, 1.5);
  } else if (kind === 'silver') {
    r = a => .013 + .012 * Math.sin(Math.min(1, a * 1.5) * Math.PI) * (1 - a) + .004 * (1 - a); flat = .7;
    for (const k of S) { trim.push(horn([at(k * .1, -.01), at(k * .26, -.075), at(k * .5, -.075), at(k * .66, -.03)], .003, .001, .021)); ring(k * .09, .02, .007); ring(k * .7, .014, .005); orb(k * .42, -.03, .015); orb(k * .97, 0, .012); }   // 초승달 날
    orb(0, -.03, .026);
  } else {
    r = a => .02 - .012 * a + (Math.sin(a * 17) > .6 ? .002 : 0); flat = .85;
    for (const k of S) { ring(k * .1, .023, .008); [.22, .36, .5, .64, .78].forEach((u, i) => trim.push(horn([at(k * u, -.004), at(k * (u + .05), -.045 + i * .004), at(k * (u + .15), -.085 + i * .011)], .012, .001))); }   // 불꽃 가시
    const v = [-1, 1].map(k => { const P: THREE.Vector3[] = []; for (let i = 0; i <= 16; i++) { const u = .13 + i * .045, a = i * .9; P.push(at(k * u, Math.cos(a) * (.0185 - .011 * u), Math.sin(a) * (.0185 - .011 * u) * flat)); } return taper(P, q => .0042 * (1 - q * .6), 40, 4); }); glow = mergeGeometries(v);
    orb(0, -.03, .024, 1.4);
  }
  const limb = taper(pts, u => r(Math.abs(u * 2 - 1)), 60, 7); limb.scale(1, 1, flat);
  const M: Record<Base4, { limb: SM; trim: SM }> = { novice: { limb: [0x6b4a2c, 0, .9], trim: [0x8a7658, 0, .95] }, mana: { limb: [0x7a4a22, 0, .5], trim: [0xd0a848, .8, .35] }, silver: { limb: [0xaeb8c8, .8, .35], trim: [0xe4ebf5, .85, .25] }, ember: { limb: [0x1c1614, .1, .75], trim: [0x4a2a20, .4, .5] } };
  return { limb, trim: mergeGeometries(trim), gem: mergeGeometries(gem)!, glow, curve: new THREE.CatmullRomCurve3(pts), top: pts[32], bot: pts[0], ...{ limbM: M[kind].limb, trimM: M[kind].trim } };
}
/** 왼손 활(모양은 bowArt + 시위). 다 당긴 자세에서 줄기가 서고 시위가 오른손 쪽에 오도록 왼손뼈 좌표로 맞춤.
 *  g 는 왼손뼈에 붙이고, pull(o, on) 은 매 칸 시위 가운데를 오른손(on) 또는 제자리로. face 는 다 당겼을 때 화살이 몸 앞에서 비껴 나가는 각(라디안, 오른쪽 +) */
export function bowRig(base: THREE.Object3D, clip: THREE.AnimationClip, t: number, kind: StaffKind = 'mana') {
  const d = drawPose(base, clip, t), hb = d.o.getObjectByName(SAN('hand.L'))!, iq = hb.getWorldQuaternion(new THREE.Quaternion()).invert();
  const ax = d.axis.clone().applyQuaternion(iq), bk = d.arrow.clone().negate().applyQuaternion(iq), H = new THREE.Box3().setFromObject(base).getSize(new THREE.Vector3()).y, s = hb.getWorldScale(new THREE.Vector3()).x || 1;
  const A: ReturnType<typeof bowArt> = stickOf(kind) ? bossBow(kind, H) : bowArt(kind as Base4, H), std = ([color, metalness, roughness]: [number, number, number]) => new THREE.MeshStandardMaterial({ color, metalness, roughness }), g = new THREE.Group(); g.scale.setScalar(1 / s);
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(bk, ax, bk.clone().cross(ax)));
  const gc = GEM[kind] ?? GEM.silver, cm = std([gc, 0, .2]); cm.emissive.setHex(gc); cm.emissiveIntensity = .9;
  g.add(stickMesh(A.limb, A.limbM));
  const mid = A.top.clone().lerp(A.bot, .5), sg = new THREE.BufferGeometry().setFromPoints([A.top, mid.clone(), A.bot]);
  g.add(new THREE.Line(sg, new THREE.LineBasicMaterial({ color: 0xe8e2d4 })));
  g.add(stickMesh(A.trim, A.trimM), new THREE.Mesh(A.gem, cm));
  if (A.glow) { const m = std([0x1a0a04, 0, .8]); m.emissive.setHex(0xff5a14); m.emissiveIntensity = 1.6; g.add(new THREE.Mesh(A.glow, m)); }
  const gl = enchGroup(() => { const line = A.curve.getPoints(28); return { line, prof: u => .72 - .34 * Math.abs(u * 2 - 1), skin: [A.limb, A.trim!, A.gem], y: [0, Math.max(...line.map(p => Math.abs(p.y)))], mode: 2, hw: 0 }; }); g.add(gl);   // 강화 빛: 활 줄기를 따라감
  const w = new THREE.Vector3();
  return {
    g, gl, cm, kind, face: Math.atan2(d.arrow.x, d.arrow.z), mid,
    pull(o: THREE.Object3D, on: boolean) {
      const P = sg.attributes.position as THREE.BufferAttribute;
      if (on) { o.getObjectByName(SAN('hand.R'))!.getWorldPosition(w); g.worldToLocal(w); P.setXYZ(1, w.x, w.y, w.z); } else P.setXYZ(1, mid.x, mid.y, mid.z);
      P.needsUpdate = true;
    },
  };
}
/** 활 쏘기 시간표: 게임은 쏘기 시작 tc 초 뒤 화살이 나감(state.ts 궁수 .12초), 다음 쏘기까지 tot 초.
 *  활을 든 자세(raise)에서 시작해 tc 에 놓기(contact), 남은 시간에 마무리. 반환: 동작 진행(0~1) */
export function bowPhase(t: number, tc: number, tot: number, raise: number, contact: number): number {
  if (t < tc) return raise + t / Math.max(1e-3, tc) * (contact - raise);
  return Math.min(1, contact + (t - tc) / Math.max(1e-3, tot - tc) * (1 - contact));
}
