// 255 동료 넷: 늑대 곁에 셋을 더함. 한 번에 하나만 함께하고, 단계(강화)는 넷이 같이 씀 — 바꿔도 다시 키우지 않음
export interface PetDef { id: string; n: string; lv: number; /** 값: 그 레벨 사냥 몇 분어치 골드 */ min: number; /** 3D 몸(늑대는 wolf3d) */ body: string; col: string; d: string;
  /** 다가서는 거리(칸) · 무는 사이(초) · 피해(늑대 = 1) */ rng: number; t: number; dmg: number; /** 둘레도 [칸, 배율] */ spl?: [number, number]; /** 때릴 때마다 되찾는 체력·마나(최대의 비율) */ heal?: number; mana?: number; /** 받는 피해 줄임 */ guard?: number; /** 이만큼 때릴 때마다 기절(초, 보스 빼고) */ stunN?: number; stun?: number }
export const PETS: PetDef[] = [
  { id: 'wolf', n: '엠버 울프', lv: 5, min: 0, body: 'wolf', col: '#ffb070', d: '같은 적을 물어뜯음', rng: .9, t: 1.2, dmg: 1 },
  { id: 'drake', n: '드레이클링', lv: 80, min: 50, body: 'drakeling', col: '#ff8a3a', d: '날아다니며 불을 뿜어 둘레까지 태움', rng: 2.6, t: 1.5, dmg: .8, spl: [1.9, .55] },
  { id: 'owl', n: '룬 아울', lv: 180, min: 80, body: 'runeowl', col: '#7ad8ff', d: '룬을 쏘아 맞힐 때마다 체력과 마나를 나눠 줌', rng: 3.6, t: 1.6, dmg: .75, heal: .008, mana: .012 },
  { id: 'tort', n: '아이언 토터스', lv: 320, min: 110, body: 'irontort', col: '#70f0c0', d: '받는 피해를 8% 줄이고, 다섯 번째 박치기마다 기절', rng: 1, t: 1.7, dmg: .95, guard: .08, stunN: 5, stun: 1.2 },
];
export const PET_BY = Object.fromEntries(PETS.map(p => [p.id, p])) as Record<string, PetDef>;
export interface PetSave { lv: number; on: boolean; own: string[]; cur: string }
export const newPet = (): PetSave => ({ lv: 0, on: true, own: ['wolf'], cur: 'wolf' });
/** 옛 저장({lv, on})과 깨진 값 고치기: 늑대는 늘 있음 */
export const fixPet = (s?: Partial<PetSave>): PetSave => { const own = [...new Set(['wolf', ...(Array.isArray(s?.own) ? s!.own : []).filter(i => PET_BY[i])])]; return { lv: Math.max(0, Math.floor(Number(s?.lv) || 0)), on: s?.on !== false, own, cur: own.includes(s?.cur as string) ? s!.cur as string : 'wolf' }; };
