// 289 첫걸음: 새로 시작한 캐릭터에게만 있는 작은 목표. Lv 8~20 사이에 새 일이 없던 자리를 채움. 진행 game/nove.ts, 재기 tests/sim/first.ts
export type NvK = 'kill' | 'ench' | 'side' | 'fish' | 'col' | 'mis' | 'form';
/** lv 이 레벨부터 보임 · c 몇 번 · min 사냥 몇 분어치 경험치·골드 · go 누르면 여는 창(없으면 말로 알려 줌) */
export interface NvGoal { id: string; n: string; k: NvK; lv: number; c: number; min: number; items?: Record<string, number>; gear?: { id: string; g: number }; go?: string; how: string }
const kill = (id: string, lv: number, c: number, min: number, r: Pick<NvGoal, 'items' | 'gear'>): NvGoal => ({ id, n: `몬스터 ${c}마리 처치`, k: 'kill', lv, c, min, ...r, how: '자동 진행 중에도 저절로 채워진다.' });
export const NOVE: NvGoal[] = [
  kill('k1', 5, 50, 2, { items: { red: 10 } }),
  { id: 'ench', n: '장비 한 번 강화하기', k: 'ench', lv: 7, c: 1, min: 3, items: { sw: 1, sa: 1 }, go: 'inv', how: '가방에서 강화 스크롤을 누르고 강화한다.' },
  kill('k2', 7, 90, 2, { gear: { id: 'ring1', g: 1 } }),
  { id: 'side', n: '마을 사람 이야기 한 장 끝내기', k: 'side', lv: 8, c: 1, min: 4, items: { blue: 10 }, how: '마을에서 이름 옆에 !가 뜬 사람을 누른다.' },
  kill('k3', 8, 140, 3, { gear: { id: 'neck1', g: 1 } }),
  { id: 'fish', n: '물고기 한 마리 낚기', k: 'fish', lv: 9, c: 1, min: 4, items: { ret: 2 }, how: '마을 동쪽 강가에 서서 「낚시」를 누른다.' },
  kill('k4', 9, 190, 3, { items: { red: 15, blue: 10 } }),
  { id: 'col', n: '컬렉션 한 칸 채우기', k: 'col', lv: 10, c: 1, min: 4, items: { sw: 1 }, go: 'col', how: '컬렉션에서 가진 장비를 등록한다.' },
  kill('k5', 10, 250, 3, { items: { sa: 2 } }),
  { id: 'mis', n: '일일 미션 보상 하나 받기', k: 'mis', lv: 11, c: 1, min: 4, items: { red: 20 }, go: 'mission', how: '이 창의 일일 미션에서 받는다.' },
  kill('k6', 11, 320, 4, { gear: { id: 'ring2', g: 0 } }),
  kill('k7', 12, 390, 4, { items: { sw: 1, sa: 1 } }),
  kill('k8', 13, 460, 4, { items: { poly: 2 } }),
  kill('k9', 15, 530, 5, { gear: { id: 'neck2', g: 0 } }),
  kill('k10', 15, 600, 5, { items: { red: 30, blue: 20 } }),
  kill('k11', 16, 680, 6, { items: { sw: 2 } }),
  kill('k12', 16, 760, 6, { items: { sa: 2 } }),
  kill('k13', 17, 850, 8, { items: { bsw: 1, bsa: 1 } }),
  { id: 'form', n: '처음으로 변신하기', k: 'form', lv: 15, c: 1, min: 5, items: { poly: 1 }, go: 'skill', how: '스킬 창의 변신에서 모습을 고른다.' },
];
/** 이 레벨부터는 화면 왼쪽 줄이 사라짐(미션 창에서는 다 채울 때까지 보임) · wear 이 레벨까지는 더 좋은 장비를 얻으면 저절로 입음 */
export const NV = { hud: 25, wear: 20 };
/** 새 모험가 응원: Lv 6~19 동안 잡아서 얻는 경험치의 배율(레벨 → 배, 사이는 곧게 이음) */
export const EARLY: readonly [number, number][] = [[5, 1], [8, 1.5], [12, 1.7], [15, 1.7], [20, 1]];
export const earlyK = (lv: number): number => { const i = EARLY.findIndex(e => lv <= e[0]); if (i <= 0) return 1; const [a, x] = EARLY[i - 1], [b, y] = EARLY[i]; return x + (y - x) * (lv - a) / (b - a); };
