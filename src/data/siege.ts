// 181 공성전 「로웬 성」 수치(놀이와 3D 동작이 함께 읽음)
export const SG = {
  lv: 45, time: 900, defTime: 600, min: 40, tax: 12 /* 세금 상자: 사냥 n분 골드 */, seal: 10, shard: 15, bs: 2,
  /** 체력: 내 레벨에 맞춘 가장 가까운 보스의 몇 배 */
  gate: .9, ward: .42, lord: 2.5, lordAtk: 1.2, lordSz: 27,
  treb: { every: 9, dmg: .035, fly: 1.5 },
  wardEvery: 3.1, wardR: 9.5, wardWarn: 1.15, wardHit: 1.25, wardMul: 1.1,
  volley: { every: 8, n: 5, r: .95, warn: 1.35, mul: .8 },
  /** 성병: 가까운 레벨 사냥터 몬스터의 배수 */
  man: { halb: { hp: 1.5, atk: .54, spd: 1.75, rng: 0, sz: 24, n: '성벽 미늘창병' }, xbow: { hp: .9, atk: .56, spd: 1.6, rng: 6.5, sz: 23, n: '성벽 쇠뇌병' }, capt: { hp: 4, atk: .74, spd: 1.8, rng: 0, sz: 25.5, n: '성벽 수비대장' } },
  cap: 6, sally: 11, claim: 8, claimR: 2.6,
  act: { sweep: { dur: 1.7, hit: .85, mul: 1.25 }, slam: { dur: 2.1, hit: 1.15, mul: 1.5 }, charge: { dur: 1.7, hit: .8, mul: 1.2 }, quake: { dur: 2.6, hit: 1.3, mul: 1.1 } },
  phase: [.65, .3], gap: [1.5, 1.2, .8], fast: 1.2, lordSpd: 2.1,
  /** 방어전: 물결 수, 물결마다 적, 깃대 체력(한 번 맞을 때 1) */
  def: { waves: 5, n: 5, gap: 5, flag: 200, hit: 1.8 },
} as const;
export type ManK = keyof typeof SG.man;
export type LAct = keyof typeof SG.act;
export type SFx = 'treb' | 'ward' | 'volley' | 'gate' | 'gatehit' | 'tower' | 'door' | 'claim' | 'flaghit' | 'roar' | LAct;
export interface SiegeSave { /** 마지막으로 성을 차지했거나 지켜 낸 주 */ wk: string; n: number; d: number; best: number; /** 세금 상자를 연 날 */ tax: string }
export const newSiege = (): SiegeSave => ({ wk: '', n: 0, d: 0, best: 0, tax: '' });
const int = (v: unknown) => Math.max(0, Math.min(1e6, Math.floor(Number(v)) || 0)), str = (v: unknown) => typeof v === 'string' ? v : '';
export const fixSiege = (v?: Partial<SiegeSave> | null): SiegeSave => ({ wk: str(v?.wk), n: int(v?.n), d: int(v?.d), best: int(v?.best), tax: str(v?.tax) });
/** 이번 주(now)에 할 싸움: 아직 내 성이 아니면 공격, 지난주에 차지했으면 방어, 이번 주에 이미 이겼으면 연습(공격) */
export const siegeKind = (wk: string, now: string): 'atk' | 'def' | 'done' => { const d = wk ? +now - +wk : 9; return d === 0 ? 'done' : d === 1 ? 'def' : 'atk'; };
/** 성이 내 것인지(차지한 주와 방어전이 열린 다음 주) */
export const siegeHeld = (wk: string, now: string) => siegeKind(wk, now) !== 'atk';
/** 공성전 바닥 공격의 그림 열쇠 */
export const SMK = new Set(['sward', 'svolley', 'ssweep', 'sslam', 'scharge', 'squake']);
