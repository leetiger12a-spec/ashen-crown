// 몬스터 임시 겉모습(2026-12-12 사용자 "1"): 전용 3D 모델이 오기 전까지 대역 흑기사 한 모델을
// 종마다 몸 비율·무기·색·자세·덧붙인 조각으로 달라 보이게 한다. 전용 모델(models3d.ts RIGGED)이 들어오면 그 종은 이 표를 안 씀.
// 값만 있는 표라 시험(tests/unit/mob3d.test.ts)에서 바로 읽는다. 그리기는 scene3d.ts dress·lean, 조각 모양은 parts3d 아래.
import * as THREE from 'three';
import type { MonDef } from '../data/defs';

/** 오른손 무기: none 빈손(방패도 접음), dagger 짧은 칼, sword 장검+방패, great 긴 두손(지팡이·곤봉·대검, 방패 접음) */
export type MobWep = 'none' | 'dagger' | 'sword' | 'great';
/** 덧붙이는 조각: 머리(뿔·귀·두건·관), 등(혹·가시·날개), 엉덩이(꼬리) */
export type MobPart = 'horns' | 'ears' | 'hood' | 'crown' | 'hump' | 'spikes' | 'wings' | 'tail';
export interface MobLook {
  w: MobWep; wc?: number;           // wc: 무기 색(없으면 칼 그대로)
  wide: number; tall: number;       // 몸 비율(가로·키 배율, 1 = 흑기사)
  lean: number;                     // 허리 앞으로 숙임(라디안)
  k: number;                        // 몬스터 색(defs col)을 섞는 정도 0~1
  glow?: [number, number];          // 스스로 내는 빛 [색, 세기 0~1]
  parts?: MobPart[];
}

const WOOD = 0x6a4a2a, EMBER = 0xff6a2a, STONE = 0x8c8a7a;
export const MOB_LOOK: Record<string, MobLook> = {
  jelly: { w: 'none', wide: 1.6, tall: .45, lean: 0, k: .8, glow: [0x5aff6a, .25] },
  rat: { w: 'none', wide: .9, tall: .72, lean: .55, k: .65, parts: ['ears', 'tail'] },
  wolf: { w: 'none', wide: 1.1, tall: .78, lean: .7, k: .6, parts: ['ears', 'tail'] },
  gob: { w: 'dagger', wide: 1.05, tall: .72, lean: .25, k: .6, parts: ['ears'] },
  skel: { w: 'sword', wide: .8, tall: 1, lean: .05, k: .75 },
  wraith: { w: 'none', wide: .95, tall: 1.05, lean: .15, k: .6, glow: [0x9fb6ff, .45], parts: ['hood'] },
  imp: { w: 'dagger', wc: EMBER, wide: .9, tall: .7, lean: .3, k: .6, glow: [EMBER, .3], parts: ['horns', 'wings', 'tail'] },
  ghoul: { w: 'none', wide: 1.1, tall: .9, lean: .5, k: .55, parts: ['hump'] },
  dknight: { w: 'sword', wide: 1, tall: 1, lean: 0, k: .35 },
  lich: { w: 'great', wc: 0x8a6ad0, wide: 1, tall: 1.08, lean: .1, k: .45, glow: [0xb48aff, .45], parts: ['hood', 'crown'] },
  wyrm: { w: 'none', wide: 1.3, tall: .95, lean: .45, k: .6, glow: [EMBER, .2], parts: ['horns', 'wings', 'tail', 'spikes'] },
  leech: { w: 'none', wide: 1.15, tall: .85, lean: .35, k: .6, parts: ['spikes'] },
  golem: { w: 'great', wc: STONE, wide: 1.4, tall: .95, lean: .2, k: .65, parts: ['hump'] },
  drown: { w: 'sword', wide: 1, tall: 1, lean: .1, k: .5, glow: [0x4fd0d0, .15] },
  priest: { w: 'great', wc: WOOD, wide: .95, tall: 1.02, lean: .05, k: .5, glow: [0x6fb0d0, .2], parts: ['hood'] },
  scale: { w: 'dagger', wide: 1.05, tall: .85, lean: .35, k: .6, parts: ['tail', 'spikes'] },
  obsid: { w: 'none', wide: 1.35, tall: .8, lean: .45, k: .6, parts: ['spikes', 'tail'] },
  pilgr: { w: 'great', wc: WOOD, wide: 1, tall: 1, lean: .2, k: .5, parts: ['hood'] },
  pyre: { w: 'great', wc: WOOD, wide: .95, tall: 1.02, lean: .05, k: .55, glow: [EMBER, .35], parts: ['hood'] },
  ignar: { w: 'great', wc: EMBER, wide: 1.2, tall: 1.05, lean: .1, k: .55, glow: [EMBER, .55], parts: ['horns', 'wings', 'crown'] },
  spark: { w: 'none', wide: .8, tall: .7, lean: .2, k: .7, glow: [0xfff080, .55], parts: ['horns', 'wings'] },
  aurel: { w: 'great', wc: 0xffe680, wide: 1.15, tall: 1.1, lean: 0, k: .5, glow: [0xffe680, .5], parts: ['crown'] },
  vwraith: { w: 'none', wide: .95, tall: 1.05, lean: .15, k: .6, glow: [0xc8a0ff, .5], parts: ['hood'] },
  frost: { w: 'none', wide: .95, tall: 1.05, lean: .15, k: .6, glow: [0xa8e8ff, .45], parts: ['hood'] },
  halv: { w: 'great', wc: 0x9fd8ff, wide: 1.1, tall: 1.1, lean: .05, k: .5, glow: [0x9fd8ff, .5], parts: ['hood', 'crown'] },
  queen: { w: 'great', wc: 0x6fd6e8, wide: 1, tall: 1.1, lean: 0, k: .5, glow: [0x6fd6e8, .4], parts: ['crown'] },
};
const PLAIN: MobLook = MOB_LOOK.dknight;
/** 이 종의 임시 겉모습(표에 없으면 같은 그림을 빌려 쓰는 종(sh), 그것도 없으면 흑기사 그대로) */
export const lookOf = (key: string, d?: Pick<MonDef, 'sh'>): MobLook => MOB_LOOK[key] ?? (d?.sh ? MOB_LOOK[d.sh] : undefined) ?? PLAIN;

// ── 조각 모양: 뼈(머리·가슴·엉덩이) 기준 자리, 몸 좌표(+Y 위, +Z 앞, -X 오른쪽). 흑기사 뼈는 기본 자세에서 회전이 없어 바로 붙임
// 흑기사 크기(블렌더로 잼, 12-12): 머리뼈 위 .29 가 정수리, 머리 앞 .23·뒤 .13, 가슴 등 .16, 엉덩이 등 .14
type Bone = 'head' | 'chest' | 'hips';
const G: Partial<Record<string, THREE.BufferGeometry>> = {}, M = new Map<string, THREE.MeshStandardMaterial>();
const geo = (k: string, f: () => THREE.BufferGeometry) => (G[k] ??= f());
const mat = (c: number, metal = 0, side: THREE.Side = THREE.FrontSide) => { const id = `${c}:${metal}:${side}`; let m = M.get(id); if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: .7, metalness: metal, side }); M.set(id, m); } return m; };
const piece = (g: THREE.BufferGeometry, m: THREE.Material, p: [number, number, number], r: [number, number, number] = [0, 0, 0], s: [number, number, number] = [1, 1, 1]) => {
  const o = new THREE.Mesh(g, m); o.position.set(...p); o.rotation.set(...r); o.scale.set(...s); return o;   // 그림자 안 드리움(그리기 횟수 아낌)
};
/** 조각 하나를 만들어 [붙일 뼈, 물체] 로 돌려줌. body: 몸 색(섞은 뒤) */
export function partOf(p: MobPart, body: THREE.Color): [Bone, THREE.Object3D] {
  const g = new THREE.Group(), bc = body.getHex(), dark = body.clone().multiplyScalar(.55).getHex();
  const cone = geo('cone', () => new THREE.ConeGeometry(1, 1, 8));
  switch (p) {
    case 'horns': for (const s of [1, -1]) g.add(piece(cone, mat(0xe0d4b8), [.08 * s, .27, .04], [-.35, 0, -.55 * s], [.035, .18, .035])); return ['head', g];
    case 'ears': for (const s of [1, -1]) g.add(piece(cone, mat(bc), [.11 * s, .22, .02], [0, 0, -.7 * s], [.045, .14, .03])); return ['head', g];
    case 'hood': g.add(piece(cone, mat(dark), [0, .2, .04], [-.12, 0, 0], [.22, .46, .22])); return ['head', g];
    case 'crown': {
      g.add(piece(geo('ring', () => new THREE.CylinderGeometry(1, .92, 1, 12, 1, true)), mat(0xe8c15a, .8, THREE.DoubleSide), [0, .31, .04], [0, 0, 0], [.13, .07, .13]));
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; g.add(piece(cone, mat(0xe8c15a, .8), [Math.sin(a) * .12, .37, .04 + Math.cos(a) * .12], [0, 0, 0], [.022, .07, .022])); }
      return ['head', g];
    }
    case 'hump': g.add(piece(geo('ball', () => new THREE.SphereGeometry(1, 12, 8)), mat(dark), [0, .12, -.2], [0, 0, 0], [.26, .21, .2])); return ['chest', g];
    case 'spikes': for (const [y, z] of [[.22, -.17], [.07, -.2], [-.08, -.19]]) g.add(piece(cone, mat(0x3a3030), [0, y, z], [-1.2, 0, 0], [.04, .15, .04])); return ['chest', g];
    case 'wings': {
      const tri = geo('wing', () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(.75, .35); s.lineTo(.55, -.25); s.lineTo(.2, -.35); s.closePath(); return new THREE.ShapeGeometry(s); });
      for (const sd of [1, -1]) g.add(piece(tri, mat(dark, 0, THREE.DoubleSide), [.1 * sd, .12, -.16], [0, sd > 0 ? .5 : Math.PI - .5, 0], [1, 1, 1]));
      return ['chest', g];
    }
    case 'tail': g.add(piece(cone, mat(bc), [0, -.12, -.43], [-1.92, 0, 0], [.06, .7, .06])); return ['hips', g];
  }
}

// ── 종마다 움직임(2026-12-12, 3D v30): 대역 흑기사에 Mixamo 동작 묶음을 옮겨 입힘(15-motion-handoff 9장 제안대로, 승인자 위임).
// 동작 JSON 은 기사 뼈로 구워 둔 public/lab/3d/motion/clips/. 흑기사 뼈로는 scene3d 가 retarget 으로 한 번 옮김.
// 날거나 네 발인 종(젤리·들쥐·늑대)은 Mixamo 사람 동작이 안 맞아 예전 동작(KayKit) 그대로.
export type MobSet = 'zom' | 'mut' | 'axe' | 'mag' | '1h' | '2h';
export type MobAct = 'idle' | 'walk' | 'run' | 'atk' | 'die';
export const MOB_SETS: Record<MobSet, Record<MobAct, string>> = {
  zom: { idle: 'mx_zom_idle', walk: 'mx_zom_walk', run: 'mx_zom_run', atk: 'mx_zom_atk', die: 'mx_zom_die' },   // 좀비: 비틀걷기·할퀴기
  mut: { idle: 'mx_mut_idle', walk: 'mx_mut_walk', run: 'mx_mut_run', atk: 'mx_mut_atk', die: 'mx_mut_die' },   // 괴물: 무거운 몸·후려치기
  axe: { idle: 'mx_axe_idle', walk: 'mx_axe_walk', run: 'mx_axe_run', atk: 'mx_axe_atk_h', die: 'mx_die_1h' },  // 도끼(단검 든 작은 종): 쓰러짐은 장검 것
  mag: { idle: 'mx_mag_idle', walk: 'mx_mag_walk', run: 'mx_mag_run', atk: 'mx_mag_atk2_1', die: 'mx_mag_die' }, // 마법: 지팡이 든 사제·망령·보스
  '1h': { idle: 'mx_idle_1h', walk: 'mx_walk_1h', run: 'mx_run_1h', atk: 'mx_atk_1h_a', die: 'mx_die_1h' },     // 장검·방패(주인공 기사와 같은 묶음)
  '2h': { idle: 'mx_idle_2h', walk: 'mx_walk_2h', run: 'mx_walk_2h', atk: 'mx_atk_2h_c', die: 'mx_die_2h' },     // 대검(달리기 없음 → 걷기)
};
export const MOB_MX: Record<string, MobSet> = {
  gob: 'axe', imp: 'axe', scale: 'axe',
  skel: '1h', dknight: '1h', drown: '1h',
  ghoul: 'zom',
  leech: 'mut', golem: 'mut', wyrm: 'mut', obsid: 'mut',
  wraith: 'mag', priest: 'mag', pilgr: 'mag', pyre: 'mag', lich: 'mag', queen: 'mag',
  ignar: '2h', aurel: '2h',
};
/** 이 종의 동작 묶음(표에 없으면 같은 그림을 빌려 쓰는 종(sh), 그것도 없으면 예전 동작) */
export const mobSetOf = (key: string, d?: Pick<MonDef, 'sh'>): MobSet | undefined => MOB_MX[key] ?? (d?.sh ? MOB_MX[d.sh] : undefined);
/** 동작 묶음이 이미 웅크린 자세라 표의 숙임(lean)을 덜 함 */
export const LEAN_K: Partial<Record<MobSet, number>> = { zom: .4, mut: .5 };
/** 쓰러짐: 동작의 넘어지기 시작(raise)부터 재생해 바닥에 닿는 순간(contact)이 이 시간(초)에 오게. 몸은 1초 뒤부터 가라앉고 1.6초에 사라짐 */
export const DIE_HIT = .9;
export function dieOf(dur: number, raise = 0, contact = 1) { const fall = Math.max(.1, (contact - raise) * dur); return { at: raise * dur, ts: Math.max(1, Math.min(3, fall / DIE_HIT)) }; }
/** 보스가 처음 알아챌 때 제자리 포효(state.ts BOSS.roar 초 동안 멈춤, 3D v31) */
export const BOSS_ROAR: Record<string, string> = { lich: 'mx_boss_threat', wyrm: 'mx_mut_roar', queen: 'mx_boss_taunt', ignar: 'mx_boss_power', halv: 'mx_boss_threat', aurel: 'mx_boss_power', nyx: 'mx_mut_roar', elion: 'mx_boss_taunt', orden: 'mx_boss_threat', velas: 'mx_boss_taunt', ashara: 'mx_boss_power', riel: 'mx_boss_taunt', solen: 'mx_boss_power', seraph: 'mx_boss_threat', noera: 'mx_boss_taunt', iseren: 'mx_boss_power', kairen: 'mx_boss_threat', veyra: 'mx_boss_taunt', orwin: 'mx_boss_power', eil: 'mx_mut_roar', tesra: 'mx_boss_taunt', urva: 'mx_boss_power', arven: 'mx_mut_roar' };
/** 포효 동작 재생 배율: 동작이 멈춤 시간(+10%) 안에 끝나게, 1~2.5배 */
export const roarRate = (dur: number, hold: number) => Math.max(1, Math.min(2.5, dur / (hold * 1.1)));
export const MOB_MX_FILES = [...new Set(Object.values(MOB_SETS).flatMap(s => Object.values(s)))];
/** 걷기·달리기 고르기와 재생 배율: v = 실제 이동 속도(m/초), walk·run = 동작 발 속도(m/초, 모델 크기 반영), 걷기로 1.7배 넘게 빨라야 하면 달리기 */
export const RUN_AT = 1.7;
export function strideOf(v: number, walk: number, run: number): { k: 'walk' | 'run'; ts: number } {
  const k = v > walk * RUN_AT && run > walk ? 'run' : 'walk';
  return { k, ts: Math.max(.5, Math.min(2, v / Math.max(.05, k === 'run' ? run : walk))) };
}

// ── 동료 새끼늑대(2026-12-12, 3D v35, 승인자 위임): 빛 구슬 대신 들판 늑대와 같은 대역(흑기사 + MOB_LOOK.wolf), 작고 잿불 빛깔.
// 전용 늑대 모델(ASSETS.md 동료 늑대, HF)이 오면 그것으로 바꿈. 동료 빛·불티는 그대로.
export const PET_LOOK = { key: 'pet', key2: 'pet2', k: .62, head: 1.3 } as const;   // 1단계는 머리가 큰 새끼, 2단계는 불꽃 갈기
