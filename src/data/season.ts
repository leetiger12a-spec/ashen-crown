// 260 시즌 타워: 달마다 조건이 바뀌는 타워. 1층부터 한 번에 오르며, 세 층마다 카드 셋 가운데 하나를 골라 강해짐. 기록은 달마다 남음
import { BURDENS, type Burden } from './trial.ts';
export type SeasonRule = Burden | 'horde' | 'hour' | 'giant' | 'kings';
export type Card = 'might' | 'leech' | 'spark' | 'focus' | 'guard' | 'rest' | 'sand' | 'blast' | 'hunter' | 'frost';
export const RULES: Record<SeasonRule, { n: string; d: string }> = {
  ...BURDENS, horde: { n: '호드', d: '적이 둘 더 나오고 체력은 조금 적다' }, hour: { n: '아워', d: '층을 넘어도 시간이 덜 찬다' }, giant: { n: '자이언트', d: '층마다 엘리트가 하나 섞인다' }, kings: { n: '킹스', d: '보스가 네 층마다 나온다' },
};
/** 카드는 저마다 세 번까지 겹침. k 는 한 장의 힘 */
export const CARDS: Record<Card, { ic: string; n: string; d: string; k: number }> = {
  might: { ic: 'cry', n: '마이트', d: '공격 +12%', k: .12 }, leech: { ic: 'siphon', n: '리치', d: '때리는 동안 체력이 찬다', k: .012 }, spark: { ic: 'bolt', n: '스파크', d: '4초마다 가까운 적 셋에게 번개', k: 1.1 }, focus: { ic: 'focus', n: '포커스', d: '스킬 대기 시간 −13%', k: .15 }, guard: { ic: 'aegis', n: '가드', d: '받는 피해 −12%', k: .12 },
  rest: { ic: 'rebirth', n: '레스트', d: '층을 넘을 때 체력 +12%', k: .12 }, sand: { ic: 'swift', n: '샌드', d: '층을 넘을 때 시간 +3초', k: 3 }, blast: { ic: 'nova', n: '블래스트', d: '쓰러진 적이 터져 둘레의 적을 때린다', k: 1.4 }, hunter: { ic: 'execute', n: '헌터', d: '보스 층에서 공격 +25%', k: .25 }, frost: { ic: 'frost', n: '프로스트', d: '적이 12% 느려진다', k: .12 },
};
export const SE = { lv: 60, max: 99, t0: 90, cap: 120, gain: 10, bossGain: 27, hour: .72, gap: 1, mobs: 4, boss: 5, kings: 4, pick: 3, stack: 3, wait: 8, waitAuto: 3, hp: .66, eliteHp: 1.8, bossHp: .74, grow: 1.075, atk: .62, atkUp: .034, rest: .12, xp: .35, keep: 12, boost: 1.6 };
/** 달마다 이름·적의 힘·이달에 더 센 카드. 한 해에 한 번씩 돎 */
export const SEASONS: { n: string; r: SeasonRule; c: Card; col: number }[] = [
  { n: '프로스트 시즌', r: 'iron', c: 'spark', col: 0x8fd8ff }, { n: '울프 시즌', r: 'swift', c: 'guard', col: 0xb8c4d8 }, { n: '스톰 시즌', r: 'burst', c: 'focus', col: 0x7ca8ff }, { n: '블룸 시즌', r: 'mend', c: 'might', col: 0xff9ac8 },
  { n: '호드 시즌', r: 'horde', c: 'blast', col: 0x9ae06a }, { n: '샌드 시즌', r: 'hour', c: 'sand', col: 0xffc860 }, { n: '메테오 시즌', r: 'rain', c: 'leech', col: 0xff7040 }, { n: '블레이즈 시즌', r: 'fury', c: 'rest', col: 0xff5a48 },
  { n: '자이언트 시즌', r: 'giant', c: 'frost', col: 0x58d8c0 }, { n: '섀도 시즌', r: 'split', c: 'blast', col: 0xb488ff }, { n: '드라이 시즌', r: 'dry', c: 'leech', col: 0xd8a868 }, { n: '크라운 시즌', r: 'kings', c: 'hunter', col: 0xffd060 }];
/** 달 열쇠 'YYYY-MM' */
export const monthKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
export const seasonOf = (key: string) => SEASONS[(+key.slice(5) - 1 + 12) % 12];
export const seasonHp = (f: number) => SE.grow ** (f - 1), seasonAtk = (f: number) => SE.atk * (1 + SE.atkUp * (f - 1));
export const bossFloor = (f: number, r: SeasonRule) => f % (r === 'kings' ? SE.kings : SE.boss) === 0;
/** 이달에 그 층을 처음 넘으면 주는 것(min 분어치 경험치·골드 + 물건). 달마다 다시 받음 */
export const SE_REW: { n: number; min?: number; items?: Record<string, number>; tok?: number }[] = [
  { n: 5, min: 30, items: { sshard: 4 } }, { n: 10, min: 40, items: { bsw: 2, bsa: 2 } }, { n: 15, min: 40, items: { sshard: 6 }, tok: 3 }, { n: 20, min: 60, items: { gsw: 1, gsa: 1 } }, { n: 25, items: { bsw: 3, bsa: 3 }, tok: 4 }, { n: 30, items: { gsw: 1, gsa: 1, sshard: 8 } }, { n: 40, items: { gsw: 2, gsa: 2 }, tok: 6 }, { n: 50, items: { gsw: 3, gsa: 3 }, tok: 10 }];
/** 저장: 달, 이달 최고 층과 거기까지 걸린 초, 역대 최고, 지난 열두 달 */
export interface SeasonRec { mo: string; best: number; sec: number; top: number; log: { m: string; f: number }[] }
export const newSeason = (): SeasonRec => ({ mo: '', best: 0, sec: 0, top: 0, log: [] });
const nn = (v: unknown) => typeof v === 'number' && v > 0 ? Math.floor(v) : 0;
export function fixSeason(v?: Partial<SeasonRec> | null): SeasonRec { const log = Array.isArray(v?.log) ? v!.log.filter(x => x && typeof x.m === 'string' && nn(x.f)).slice(0, SE.keep).map(x => ({ m: x.m, f: nn(x.f) })) : []; return { mo: typeof v?.mo === 'string' ? v.mo : '', best: nn(v?.best), sec: nn(v?.sec), top: Math.max(nn(v?.top), nn(v?.best)), log }; }
