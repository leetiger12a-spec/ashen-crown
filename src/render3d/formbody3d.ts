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
import { femBones } from './humansex3d.ts';
import { baseOf } from './humanarm3d.ts';
import { humanClip, type Hum } from './human3dmove.ts';
import { humanSkin } from './humanskin.ts';
import { BAZELAS, ORDION, ZARVETH } from './hiboss3d.ts';
import { STEED_BODY } from './steed3d.ts';
import { PET3_BODY } from './pets3d.ts';
import { BONE_BODY } from './boneyard3d.ts';
import { ROAM_BODY } from './roam3d.ts';
import { CHRONARCH, COLOSSUS, HOURGLASS, SCARAB } from './chrono3d.ts';

/** 변신(FORMS 의 mon) → 사람 몸(235). 여자는 sexBody 가 뒤에 f 를 붙인 몸으로 바꿈 */
export const FORM_BODY: Record<string, FormFlesh> = { dknight: 'iron', yeti: 'warden', islgol: 'argent', lantk: 'champ', meadg: 'obsidh', flamek: 'squire', thunk: 'marsh', reedg: 'prince', skyk: 'regent', skypr: 'eternal', wolf: 'scout', rootk: 'sylvan', starkn: 'strider', windk: 'tempst', duskf: 'silvhi', clrsh: 'celest', seedk: 'apprenf', halow: 'runesf', gustk: 'arcanf', lantp: 'bloodmf', thunsh: 'astrarf' };
/** 촬영이 잠시 바꿔 끼우는 몸(scene.formTry): 예전 몸과 나란히 찍을 때. 게임에서는 늘 비어 있음 */
export const FORM_TRY: Record<string, FormFlesh> = {};
const MAN = (plate: number, trim: number, glow: number, k: number, cape: number): Body => ({ B: HB, look: { plate, trim, glow, self: 0 }, k, foot: [.6, .55], cape });
const MEN: Record<string, Body> = { squire: MAN(0x74787e, 0x8a744c, 0xcfe0ff, 1.03, 0), marsh: MAN(0x74787c, 0x94733c, 0xffc890, 1.08, 1), prince: MAN(0x9ea2aa, 0xa99565, 0xcfe4ff, 1.07, 1), regent: MAN(0x9a7434, 0xc09a50, 0xffd070, 1.11, 1), eternal: MAN(0xa8a49a, 0xc09040, 0xffe0a0, 1.15, 1), warden: MAN(0x6c7074, 0x7a6748, 0xffd890, 1.06, 0), champ: MAN(0x55161a, 0xa07a3e, 0xffc070, 1.13, 1), iron: MAN(0x9aa1a8, 0xa07a3c, 0xffd890, 1.03, 0), argent: MAN(0xcfd5de, 0xd2a24c, 0xff5a5a, 1.09, .6), obsidh: MAN(0x565659, 0xdca548, 0xffd890, 1.17, 1) };
/** 두 손 자세(이름 뒤 2)는 같은 몸 */
const STK = (hold: 'bow' | 'staff', ...a: Parameters<typeof MAN>): Body => ({ ...MAN(...a), hold });
/** 활(엘프)·지팡이(마법사)를 드는 몸: 무기가 바뀌어도 자세는 하나 */
const STICKS: Record<string, Body> = { scout: STK('bow', 0x35412c, 0x7a6a48, 0xc8e8a0, 1.0, .5), sylvan: STK('bow', 0x3a4a2a, 0x8a7a50, 0xb8f0a0, 1.02, 1), strider: STK('bow', 0x8f98a0, 0xa8b0b8, 0xc8e0ff, 1.04, .7), tempst: STK('bow', 0x5a6a78, 0xb0a070, 0xa8d8ff, 1.06, 1), silvhi: STK('bow', 0x9aa8a4, 0xc0a860, 0xffe0a0, 1.09, 1), celest: STK('bow', 0xb0aca0, 0xc89a48, 0xffe8b0, 1.12, 1),
  apprenf: STK('staff', 0x3a3630, 0x6a5a40, 0xc8d8ff, 1.0, .3), runesf: STK('staff', 0x24344a, 0x9a8250, 0xa0c8ff, 1.02, .6), arcanf: STK('staff', 0x6a7080, 0xb0b4c0, 0xc0d8ff, 1.05, 1), bloodmf: STK('staff', 0x3a0c14, 0xa07a3e, 0xffb070, 1.09, 1), astrarf: STK('staff', 0x20184a, 0xc89a48, 0xffe0a0, 1.13, 1) };
/** 얼굴이 드러난 몸에 씌우는 얼굴. 엘프 얼굴이 따로 생기면 여기만 바꿈 */
const KF: Body['face'] = ['knight', .92, -.01, -.018], LF: Body['face'] = ['lord', 1, 0, 0]; for (const [L, f] of [[['squire', 'prince'], KF], [['marsh', 'regent', 'eternal'], LF]] as const) for (const n of L) MEN[n].face = f; for (const n of ['scout', 'sylvan', 'strider', 'tempst', 'silvhi', 'celest']) STICKS[n].face = KF; for (const n of ['apprenf', 'runesf', 'arcanf', 'bloodmf', 'astrarf']) { STICKS[n].face = ['mage', 1, 0, -.012]; STICKS[n].B = femBones(HB); }
/** 같은 몸의 여자 모습(이름 뒤 f). 여자 엘프는 엘프 얼굴(250), 여자 기사는 여자 기사 얼굴(231), 여자 군주는 아직 마법사 얼굴을 빌려 씀(투구로 가린 몸은 얼굴 없음) */
const MF: Body['face'] = ['mage', 1, 0, -.012], AF: Body['face'] = ['archer', 1, 0, -.012], KFF: Body['face'] = ['knight_f', .86, .014, -.020], HID = new Set(['warden', 'argent', 'champ', 'obsidh']), womanOf = ([k, b]: [string, Body], f = MF): [string, Body] => [k + 'f', { ...b, B: femBones(HB), face: HID.has(k) ? undefined : k === 'iron' ? KFF : f }], men = Object.entries(STICKS).filter(([k]) => !k.endsWith('f')), SW = [...Object.entries(MEN), ...Object.entries(MEN).map(e => womanOf(e))];
const HUMAN = { ...Object.fromEntries(SW.flatMap(([k, b]) => [[k, b], [k + '2', b]])), ...STICKS, ...Object.fromEntries(men.map(e => womanOf(e, AF))) } as Record<Hum, Body>;
export const isHuman = (id?: string): id is Hum => !!id && id in HUMAN;
/** 몸 이름 → 뼈대·빛깔·동작. 뒤 아홉은 208 고레벨 사냥터의 몬스터(models3d BODY 가 이름을 이어 줌) */
export const BODIES: Record<OwnFlesh, Body> = { lupin: LUPIN, drakon: DRAKON, jotun: JOTUN, astral: ASTRAL, infern: INFERN, ophan: OPHAN, terra: TERRA, cervus: CERVUS, flora: FLORA, falcon: FALCON, tidal: TIDAL, raijin: RAIJIN, angel: SERAPH, kyubi: KYUBI, countb: COUNT, valkyr: VALKYR, reaper: REAPER, shogun: SHOGUN, sovereign: SOVEREIGN, phoenix: PHOENIX, cosmic: COSMIC, ...HUMAN, mantid: MANTID, monolith: MONOLITH, prispider: PRISPIDER, prismedusa: PRISMEDUSA, centaur: CENTAUR, observer: OBSERVER, tyrant: ZARVETH, hydra: BAZELAS, emperor: ORDION, scarab: SCARAB, hourglass: HOURGLASS, colossus: COLOSSUS, chronarch: CHRONARCH, ...ROAM_BODY, ...BONE_BODY as Record<'raptor' | 'viper' | 'dragontooth' | 'dracolich', Body>, ...STEED_BODY as Record<'horsea' | 'horseb' | 'horsec' | 'horsed', Body>, ...PET3_BODY };
export const bodyGeo = (id: OwnFlesh, lite = false) => flesh(isHuman(id) ? baseOf(id) as OwnFlesh : id, lite), bodyBase = (id: OwnFlesh) => rigOf(bodyGeo(id, true), id, BODIES[id].B);
export const isBody = (mid?: string): mid is OwnFlesh => !!mid && mid in BODIES;
/** wep: 낀 무기. 사람 변신은 두 손 무기를 끼면 두 손 자세의 몸 */
/** 캐릭터의 성별을 따름(이름 뒤 f 가 여자 몸). 그 성별의 몸이 아직 없으면 있는 것으로 */
const sexBody = (b: FormFlesh | undefined, fem: boolean) => { if (!b || !isHuman(b)) return b; const r = b.replace(/f$/, ''), [x, y] = fem ? [r + 'f', r] : [r, r + 'f']; return (x in BODIES ? x : y in BODIES ? y : b) as FormFlesh; };
export const formModel = (key: string, d: { sh?: string } | undefined, fallback: string, wep?: string, fem = false): string => { const b = sexBody(FORM_TRY[key] ?? FORM_BODY[key], fem); return b ? isHuman(b) && wepKind(wep) === 'great' && b + '2' in BODIES ? b + '2' : b : mobModel(key, d, fallback); };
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
