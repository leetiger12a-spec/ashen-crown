// 248 스티드(탈것): 멀리 갈 때 저절로 올라타고, 싸우면 내림
export interface Steed { id: string; n: string; lv: number; mv: number; /** 값: 그 레벨 사냥 몇 분어치 골드 */ min: number; /** 3D 몸 */ body: string; /** 발밑 빛깔 */ col: string; d: string }
export const STEEDS: Steed[] = [
  { id: 'ash', n: '애쉬 코서', lv: 60, mv: .3, min: 40, body: 'horsea', col: '#b8a890', d: '잿빛 털의 날랜 말' },
  { id: 'iron', n: '아이언 차저', lv: 200, mv: .36, min: 70, body: 'horseb', col: '#8090a8', d: '강철 마갑을 두른 검은 군마' },
  { id: 'frost', n: '프로스트 데스트리어', lv: 400, mv: .42, min: 100, body: 'horsec', col: '#a0e0ff', d: '갈기에 서리가 이는 흰 말' },
  { id: 'solar', n: '솔라 스탤리언', lv: 600, mv: .5, min: 140, body: 'horsed', col: '#ffd070', d: '금빛 마갑에 불꽃 갈기' },
];
export const STEED_BY = Object.fromEntries(STEEDS.map(s => [s.id, s])) as Record<string, Steed>;
/** far 남은 길이 이만큼(칸)이면 올라탐 · hold 손으로 계속 움직인 시간 · calm 싸움이 끝난 뒤 · near 노리는 적이 이만큼 가까우면 내림 · up 올라타는 시간 */
export const SD = { far: 9, hold: .7, calm: 1.6, near: 4.5, rest: 6 };
export type SteedSave = { own: string[]; cur: string; on: boolean };
export const newSteed = (): SteedSave => ({ own: [], cur: '', on: true });
export const fixSteed = (s?: Partial<SteedSave>): SteedSave => { const own = [...new Set((Array.isArray(s?.own) ? s!.own : []).filter(i => STEED_BY[i]))]; return { own, cur: own.includes(s?.cur as string) ? s!.cur as string : own.at(-1) ?? '', on: s?.on !== false }; };
/** 지금 타고 있는지와 걸음 배율. state.ts 가 읽음 */
export const RIDE = { on: false, k: 1 };
