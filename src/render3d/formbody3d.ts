// 변신 모습이 쓸 몸(201). 여기 적힌 변신은 전용 몸, 없는 변신은 예전처럼 사냥터 몬스터의 몸(models3d mobModel). 몬스터 쪽은 바뀌지 않음.
import * as THREE from 'three';
import { mobModel } from './models3d.ts';
import { addTracks, fmSkin, type Body, type FmU } from './formkit3d.ts';
import { flesh, type FormFlesh, type OwnFlesh } from './flesh3d.ts';
import { rigOf } from './knight3d.ts';
import { LUPIN } from './lupin3d.ts';
import { DRAKON } from './drakon3d.ts';
import { JOTUN } from './jotun3d.ts';
import { ASTRAL } from './astral3d.ts';
import { INFERN } from './infern3d.ts';
import { OPHAN } from './ophan3d.ts';
import { TERRA } from './terra3d.ts';
import { CERVUS } from './cervus3d.ts';
import { FLORA } from './flora3d.ts';
import { FALCON } from './falcon3d.ts';
import { TIDAL } from './tidal3d.ts';
import { RAIJIN } from './raijin3d.ts';
import { SERAPH } from './seraph3d.ts';
import { KYUBI } from './kyubi3d.ts';
import { CENTAUR, MANTID, MONOLITH, OBSERVER, PRISMEDUSA, PRISPIDER } from './himob3d.ts';
import { COSMIC, COUNT, PHOENIX, REAPER, SHOGUN, SOVEREIGN, VALKYR } from './hiform3d.ts';
import { wepKind } from '../data/heft.ts';
import { HB } from './human3d.ts';
import { baseOf } from './humanarm3d.ts';
import { humanClip, type Hum } from './human3dmove.ts';
import { humanSkin } from './humanskin.ts';
import { BAZELAS, ORDION, ZARVETH } from './hiboss3d.ts';

/** 변신(FORMS 의 mon) → 전용 몸 */
export const FORM_BODY: Record<string, FormFlesh> = { wolf: 'lupin', dknight: 'drakon', yeti: 'jotun', starkn: 'astral', flamek: 'infern', halow: 'ophan', islgol: 'terra', rootk: 'cervus', seedk: 'flora', windk: 'falcon', gustk: 'tidal', thunk: 'raijin', skyk: 'angel', duskf: 'kyubi', reedg: 'countb', clrsh: 'valkyr', lantp: 'reaper', lantk: 'shogun', meadg: 'sovereign', skypr: 'phoenix', thunsh: 'cosmic' };
/** 235 사람 같은 기사 시험작: 여기 넣은 변신만 새 몸으로 보임(비어 있으면 게임은 그대로). 촬영이 scene.formTry 로 채움 */
export const FORM_TRY: Record<string, FormFlesh> = {};
const MAN = (plate: number, trim: number, glow: number, k: number, cape: number): Body => ({ B: HB, look: { plate, trim, glow, self: 0 }, k, foot: [.6, .55], cape });
const MEN: Record<string, Body> = { squire: MAN(0x74787e, 0x8a744c, 0xcfe0ff, 1.03, 0), marsh: MAN(0x74787c, 0x94733c, 0xffc890, 1.08, 1), prince: MAN(0x9ea2aa, 0xa99565, 0xcfe4ff, 1.07, 1), regent: MAN(0x9a7434, 0xc09a50, 0xffd070, 1.11, 1), eternal: MAN(0xa8a49a, 0xc09040, 0xffe0a0, 1.15, 1), warden: MAN(0x6c7074, 0x7a6748, 0xffd890, 1.06, 0), champ: MAN(0x55161a, 0xa07a3e, 0xffc070, 1.13, 1), iron: MAN(0x9aa1a8, 0xa07a3c, 0xffd890, 1.03, 0), argent: MAN(0xcfd5de, 0xd2a24c, 0xff5a5a, 1.09, .6), obsidh: MAN(0x565659, 0xdca548, 0xffd890, 1.17, 1) };
/** 두 손 자세(이름 뒤 2)는 같은 몸 */
const HUMAN = Object.fromEntries(Object.entries(MEN).flatMap(([k, b]) => [[k, b], [k + '2', b]])) as Record<Hum, Body>;
export const isHuman = (id?: string): id is Hum => !!id && id in HUMAN;
/** 몸 이름 → 뼈대·빛깔·동작. 뒤 아홉은 208 고레벨 사냥터의 몬스터(models3d BODY 가 이름을 이어 줌) */
export const BODIES: Record<OwnFlesh, Body> = { lupin: LUPIN, drakon: DRAKON, jotun: JOTUN, astral: ASTRAL, infern: INFERN, ophan: OPHAN, terra: TERRA, cervus: CERVUS, flora: FLORA, falcon: FALCON, tidal: TIDAL, raijin: RAIJIN, angel: SERAPH, kyubi: KYUBI, countb: COUNT, valkyr: VALKYR, reaper: REAPER, shogun: SHOGUN, sovereign: SOVEREIGN, phoenix: PHOENIX, cosmic: COSMIC, ...HUMAN, mantid: MANTID, monolith: MONOLITH, prispider: PRISPIDER, prismedusa: PRISMEDUSA, centaur: CENTAUR, observer: OBSERVER, tyrant: ZARVETH, hydra: BAZELAS, emperor: ORDION };
export const bodyGeo = (id: OwnFlesh, lite = false) => flesh(isHuman(id) ? baseOf(id) as OwnFlesh : id, lite), bodyBase = (id: OwnFlesh) => rigOf(bodyGeo(id, true), id, BODIES[id].B);
export const isBody = (mid?: string): mid is OwnFlesh => !!mid && mid in BODIES;
/** wep: 낀 무기. 사람 변신은 두 손 무기를 끼면 두 손 자세의 몸 */
export const formModel = (key: string, d: { sh?: string } | undefined, fallback: string, wep?: string): string => { const b = FORM_TRY[key] ?? FORM_BODY[key]; return b ? isHuman(b) && wepKind(wep) === 'great' && b + '2' in BODIES ? b + '2' : b : mobModel(key, d, fallback); };
/** 동작의 처음 to 비율만 sec 초에 걸쳐 갔다 돌아오는 숨쉬기 */
export function breathe(c: THREE.AnimationClip, to: number, sec: number, n = 28): THREE.AnimationClip {
  const a = new THREE.Quaternion(), b = new THREE.Quaternion(), T = Array.from({ length: n + 1 }, (_, i) => i / n * sec), tr = c.tracks.map(t => {
    const z = t.values.length / t.times.length, last = t.times.length - 1, v: number[] = [];
    for (let i = 0; i <= n; i++) { const f = (.5 - .5 * Math.cos(i / n * Math.PI * 2)) * to * last, j = Math.min(last, Math.floor(f)), j2 = Math.min(last, j + 1), u = f - j; if (z === 4) v.push(...a.fromArray(t.values, j * 4).slerp(b.fromArray(t.values, j2 * 4), u).toArray()); else for (let k = 0; k < z; k++) v.push(t.values[j * z + k] * (1 - u) + t.values[j2 * z + k] * u); }
    return z === 4 ? new THREE.QuaternionKeyframeTrack(t.name, T, v) : new THREE.VectorKeyframeTrack(t.name, T, v); });
  const o = new THREE.AnimationClip(c.name + '_calm', sec, tr); o.userData = { ...c.userData }; return o;
}
/** 옮긴 동작 다듬기: 웅크림을 펴고(up) 꼬리·날개·턱의 움직임을 더함 */
export function finishClip(id: OwnFlesh, k: string, c: THREE.AnimationClip): THREE.AnimationClip {
  if (isHuman(id)) return humanClip(id, k, c);
  if (k === 'idle' && BODIES[id].calm) c = breathe(c, ...BODIES[id].calm!);
  const b = BODIES[id], ex = b.B.slice(16).map(x => x[0]), q = new THREE.Quaternion(), r = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
  if (k !== 'die') for (const [n, a] of Object.entries(b.up?.(k) ?? {})) { const t = c.tracks.find(t => t.name === n + '.quaternion'); if (!t) continue; r.setFromAxisAngle(X, a); for (let i = 0; i < t.values.length; i += 4) q.fromArray(t.values, i).multiply(r).toArray(t.values, i); }
  return b.move && ex.length ? addTracks(c, ex, b.move(k)) : c;
}
export type FormU = FmU;
export function formDress(mid: OwnFlesh, m: THREE.MeshStandardMaterial, o: THREE.Object3D, lite: boolean, time: { value: number }, was?: FmU): FmU {
  const u = was ?? (isHuman(mid) ? humanSkin(m) : fmSkin(m)), b = BODIES[mid]; u.uPt = time; u.uSf.value = b.look.self; u.uGl.value.setHex(b.look.glow); u.uPl.value.setHex(b.look.plate); u.uTr.value.setHex(b.look.trim);
  o.traverse(n => { if ((n as THREE.SkinnedMesh).isSkinnedMesh && n.name !== 'formarm') (n as THREE.SkinnedMesh).geometry = bodyGeo(mid, lite); }); return u;
}
