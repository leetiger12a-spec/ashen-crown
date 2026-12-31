// 몬스터 동작 묶음·걸음·포효·동료 크기 표. 몸은 종마다 코드로 만든 것(models3d.ts CODED)
// ── 종마다 움직임(2026-12-12, 3D v30): 코드 몸마다 Mixamo 동작 묶음을 옮겨 입힘(어느 묶음인지는 models3d.ts CODED).
// 동작 JSON 은 기사 뼈로 구워 둔 public/lab/3d/motion/clips/. 코드 몸의 뼈로는 scene3d 가 retarget 으로 한 번 옮김.
// 네 발·젤리·나는 종은 동작도 코드(beast3d·wolf3d·wyrm3d).
export type MobSet = 'zom' | 'mut' | 'axe' | 'mag' | '1h' | '2h' | 'h1a' | 'h1b' | 'h1c' | 'h1e' | 'h2a' | 'h2b' | 'h2c' | 'hbw' | 'hst';
export type MobAct = 'idle' | 'walk' | 'run' | 'atk' | 'die';
export const MOB_SETS: Record<MobSet, Record<MobAct, string>> = {
  zom: { idle: 'mx_zom_idle', walk: 'mx_zom_walk', run: 'mx_zom_run', atk: 'mx_zom_atk', die: 'mx_zom_die' },   // 좀비: 비틀걷기·할퀴기
  mut: { idle: 'mx_mut_idle', walk: 'mx_mut_walk', run: 'mx_mut_run', atk: 'mx_mut_atk', die: 'mx_mut_die' },   // 괴물: 무거운 몸·후려치기
  axe: { idle: 'mx_axe_idle', walk: 'mx_axe_walk', run: 'mx_axe_run', atk: 'mx_axe_atk_h', die: 'mx_die_1h' },  // 도끼(단검 든 작은 종): 쓰러짐은 장검 것
  mag: { idle: 'mx_mag_idle', walk: 'mx_mag_walk', run: 'mx_mag_run', atk: 'mx_mag_atk2_1', die: 'mx_mag_die' }, // 마법: 지팡이 든 사제·망령·보스
  '1h': { idle: 'mx_idle_1h', walk: 'mx_walk_1h', run: 'mx_run_1h', atk: 'mx_atk_1h_a', die: 'mx_die_1h' },     // 장검·방패(주인공 기사와 같은 묶음)
  '2h': { idle: 'mx_idle_2h', walk: 'mx_walk_2h', run: 'mx_walk_2h', atk: 'mx_atk_2h_c', die: 'mx_die_2h' },     // 대검(달리기 없음 → 걷기)
  // 235 사람 변신(human3dmove 가 손·망토를 고침). h1 한손 칼, h2 두 손, hbw 활, hst 지팡이. 뒤 글자는 칼질 종류
  h1a: { idle: 'mx_mlo_idle', walk: 'mx_mlo_walk', run: 'mx_mlo_run', atk: 'mx_atk_1h_a', die: 'mx_die_1h' },
  h1b: { idle: 'mx_adv_idle', walk: 'mx_mlo_walk', run: 'mx_mlo_run', atk: 'mx_atk_1h_e', die: 'mx_die_1h' },
  h1c: { idle: 'mx_adv_idle', walk: 'mx_mlo_walk', run: 'mx_mlo_run', atk: 'mx_atk_1h_d', die: 'mx_die_1h' },
  h1e: { idle: 'mx_adv_idle', walk: 'mx_mlo_walk', run: 'mx_mlo_run', atk: 'mx_atk_1h_c', die: 'mx_die_1h' },
  h2a: { idle: 'mx_adv_idle', walk: 'mx_mlo_walk', run: 'mx_mlo_run', atk: 'mx_atk_2h_a', die: 'mx_die_2h' },
  h2b: { idle: 'mx_adv_idle', walk: 'mx_mlo_walk', run: 'mx_mlo_run', atk: 'mx_atk_2h_b', die: 'mx_die_2h' },
  h2c: { idle: 'mx_adv_idle', walk: 'mx_mlo_walk', run: 'mx_mlo_run', atk: 'mx_atk_2h_c', die: 'mx_die_2h' },
  hbw: { idle: 'mx_bow_idle', walk: 'mx_bow_walk', run: 'mx_bow_run', atk: 'mx_bow_atk', die: 'mx_bow_die' },
  hst: { idle: 'mx_mag_idle', walk: 'mx_mag_walk', run: 'mx_mag_run', atk: 'mx_mag_atk1_1', die: 'mx_mag_die' },
};
/** 쓰러짐: 동작의 넘어지기 시작(raise)부터 재생해 바닥에 닿는 순간(contact)이 이 시간(초)에 오게. 몸은 1초 뒤부터 가라앉고 1.6초에 사라짐 */
export const DIE_HIT = .9;
export function dieOf(dur: number, raise = 0, contact = 1) { const fall = Math.max(.1, (contact - raise) * dur); return { at: raise * dur, ts: Math.max(1, Math.min(3, fall / DIE_HIT)) }; }
/** 보스가 처음 알아챌 때 제자리 포효(state.ts BOSS.roar 초 동안 멈춤, 3D v31) */
export const BOSS_ROAR: Record<string, string> = { lich: 'mx_boss_threat', wyrm: 'mx_mut_roar', queen: 'mx_boss_taunt', ignar: 'mx_boss_power', halv: 'mx_boss_threat', aurel: 'mx_boss_power', nyx: 'mx_mut_roar', elion: 'mx_boss_taunt', orden: 'mx_boss_threat', velas: 'mx_boss_taunt', ashara: 'mx_boss_power', riel: 'mx_boss_taunt', solen: 'mx_boss_power', seraph: 'mx_boss_threat', noera: 'mx_boss_taunt', iseren: 'mx_boss_power', kairen: 'mx_boss_threat', veyra: 'mx_boss_taunt', orwin: 'mx_boss_power', eil: 'mx_mut_roar', tesra: 'mx_boss_taunt', urva: 'mx_boss_power', arven: 'mx_mut_roar', hesrin: 'mx_boss_power', zarveth: 'mx_boss_power', bazelas: 'mx_mut_roar', ordion: 'mx_boss_taunt', chronov: 'mx_boss_threat', mordrx: 'mx_mut_roar', lg_wolf: 'mx_mut_roar', lg_guard: 'mx_mut_roar', lg_giant: 'mx_mut_roar', lg_star: 'mx_boss_taunt', lg_flame: 'mx_boss_power', lg_halo: 'mx_boss_power', lg_isle: 'mx_mut_roar', lg_root: 'mx_boss_threat', lg_seed: 'mx_boss_taunt', lg_wind: 'mx_boss_threat', lg_storm: 'mx_boss_threat', lg_thunder: 'mx_boss_power', lg_sky: 'mx_boss_power', lg_dusk: 'mx_boss_threat', lg_count: 'mx_boss_taunt', lg_valk: 'mx_boss_threat', lg_reap: 'mx_boss_threat', lg_shog: 'mx_boss_power', lg_sovr: 'mx_boss_power', lg_phnx: 'mx_boss_power', lg_cosm: 'mx_boss_power' /* 208 셋은 몸이 달라 제 포효(hiboss3d roar)를 씀 */ };
/** 포효 동작 재생 배율: 동작이 멈춤 시간(+10%) 안에 끝나게, 1~2.5배 */
export const roarRate = (dur: number, hold: number) => Math.max(1, Math.min(2.5, dur / (hold * 1.1)));
export const MOB_MX_FILES = [...new Set(Object.values(MOB_SETS).flatMap(s => Object.values(s)))];
/** 걷기·달리기 고르기와 재생 배율: v = 실제 이동 속도(m/초), walk·run = 동작 발 속도(m/초, 모델 크기 반영), 걷기로 1.7배 넘게 빨라야 하면 달리기 */
export const RUN_AT = 1.7;
export function strideOf(v: number, walk: number, run: number): { k: 'walk' | 'run'; ts: number } {
  const k = v > walk * RUN_AT && run > walk ? 'run' : 'walk';
  return { k, ts: Math.max(.5, Math.min(2, v / Math.max(.05, k === 'run' ? run : walk))) };
}

// ── 동료 새끼늑대(v79 코드 늑대 몸 wolf3d)
export const PET_LOOK = { key: 'pet', key2: 'pet2', k: .62, head: 1.3 } as const;   // 1단계는 머리가 큰 새끼, 2단계는 불꽃 갈기
