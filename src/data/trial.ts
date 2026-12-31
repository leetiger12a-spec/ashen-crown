// 246 엠버 크루서블: 매주 조건이 바뀌는 짧은 던전. 방 셋(무리 → 무리와 엘리트 → 보스)을 한 번에 넘고, 넘을 때마다 단계가 오름
/** 적 쪽 조건(짐)과 내 쪽 조건(은총). d 는 창에 보이는 한 줄 */
export type Burden = 'swift' | 'iron' | 'fury' | 'burst' | 'rain' | 'dry' | 'split' | 'mend';
export type Boon = 'chain' | 'leech' | 'spark' | 'focus' | 'might';
export const BURDENS: Record<Burden, { n: string; d: string }> = {
  swift: { n: '스위프트', d: '적이 35% 빠르다' }, iron: { n: '아이언', d: '적의 방어 +50%, 체력 +15%' }, fury: { n: '퓨리', d: '적의 공격 +20%' }, burst: { n: '버스트', d: '적이 쓰러진 자리가 터진다' },
  rain: { n: '메테오', d: '3초마다 발밑에 불덩이' }, dry: { n: '드라이', d: '포션이 절반만 찬다' }, split: { n: '스플릿', d: '쓰러진 적이 작게 되살아난다' }, mend: { n: '멘드', d: '적의 체력이 조금씩 찬다' },
};
export const BOONS: Record<Boon, { n: string; d: string }> = {
  chain: { n: '체인', d: '처치마다 공격 +5% (최대 8번)' }, leech: { n: '리치', d: '때리는 동안 체력이 찬다' }, spark: { n: '스파크', d: '4초마다 가까운 적 셋에게 번개' }, focus: { n: '포커스', d: '스킬 대기 시간 −30%' }, might: { n: '마이트', d: '공격 +18%' },
};
/** atk 1단계 공격 배율 · rest 방을 넘을 때 차는 체력 */
export const TR = { lv: 60, time: 300, max: 30, gap: 1.5, mobs: 4, rest: .3, hp: 1.5, eliteHp: 3.2, bossHp: 1.5, hpUp: .1, atk: .72, atkUp: .026, two: 8, dry: .5, mend: .009, mendBoss: .0025, rain: 3.2, chain: .05, chainMax: 8, chainT: 9, leech: .022, spark: 4, sparkK: 1.6, focus: .43, might: .18, lowHp: .8, lowAtk: .55 };
const KB = Object.keys(BURDENS) as Burden[], KG = Object.keys(BOONS) as Boon[];
/** 주 번호 → 이번 주 조건. 짐 하나는 여덟 주, 은총은 다섯 주마다 돌고, 둘째 짐(two 단계부터)은 첫째와 겹치지 않게 어긋나며 돎 → 같은 짝은 280주 뒤 */
export const trialOf = (wk: number): { a: Burden; b: Burden; g: Boon } => { const i = ((wk % 8) + 8) % 8, j = Math.floor(wk / 8) % 7; return { a: KB[i], b: KB[(i + 1 + (((j + wk * 3) % 7) + 7) % 7) % 8], g: KG[((wk % 5) + 5) % 5] }; };
/** 단계 n 의 배율 */
export const trialHp = (n: number) => 1 + TR.hpUp * (n - 1), trialAtk = (n: number) => TR.atk + TR.atkUp * (n - 1);
/** 낮은 레벨 보정: 몬스터가 순해 단계가 너무 쉽게 오르므로 Lv 420 아래는 더 세게(0~1) */
export const trialLow = (lv: number) => Math.max(0, Math.min(1, (420 - lv) / 340));
/** 이번 주에 그 단계를 처음 넘으면 주는 것(min 분어치 경험치·골드 + 물건). 주마다 다시 받음 */
export const TR_REW: { n: number; min?: number; items?: Record<string, number>; tok?: number }[] = [
  { n: 1, min: 20, items: { sshard: 2 } }, { n: 5, min: 20, items: { bsw: 1, bsa: 1, sshard: 3 } }, { n: 10, min: 30, items: { bsw: 2, bsa: 2 }, tok: 2 }, { n: 15, items: { gsw: 1, sshard: 4 } }, { n: 20, items: { gsa: 1 }, tok: 3 }, { n: 25, items: { gsw: 1, gsa: 1 } }, { n: 30, items: { gsw: 1, gsa: 1 }, tok: 5 }];
/** 도전 중 state.ts 가 읽는 배율. 밖에서는 모두 1 */
export const MODS = { atk: 1, pot: 1, hurt: 1 };
export const modsOff = () => { MODS.atk = MODS.pot = MODS.hurt = 1; };
