// 성장 콘텐츠 데이터: 스킬, 장비 등급, 컬렉션, 메인 퀘스트, 일일 미션, 출석
export interface Reward { xp?: number; /** 경험치를 「내 레벨에서 사냥 몇 분어치」로(253). 레벨이 크게 다른 구간에서도 값이 맞음 */ min?: number; gold?: number; items?: Record<string, number>; gear?: { id: string; g: number } }

// 직업: 체력·마나·공격·방어 배율, 기본 공격 사거리(0 = 근접)·간격·투사체
export type ClsId = 'knight' | 'archer' | 'mage' | 'lord';
export interface ClsDef { n: string; desc: string; range: number; cd: number; proj?: ProjKind; hp: number; mp: number; atk: number; def: number; wep: string[]; arm: string[] }
export type ProjKind = 'fire' | 'arrow' | 'bolt' | 'frost';
export const CLS: Record<ClsId, ClsDef> = {
  knight: { n: '기사', desc: '검과 방패를 든 근접 전사. 가장 튼튼하고 회오리 베기로 여럿을 상대한다', range: 0, cd: .85, hp: 1, mp: 1, atk: 1, def: 1, wep: ['러스티 대거', '나이트 소드', '실버 그레이트소드', '카르각 엠버 소드'], arm: ['레더 아머', '체인 아머', '플레이트 아머', '엠버 아머'] },
  archer: { n: '엘프', desc: '먼 거리에서 빠르게 활을 쏜다. 다가오기 전에 쓰러뜨리는 것이 장기', range: 5.2, cd: .7, proj: 'arrow', hp: .85, mp: 1.1, atk: .9, def: .8, wep: ['올드 보우', '엘븐 롱보우', '실버 보우', '카르각 엠버 보우'], arm: ['레더 튜닉', '엘븐 튜닉', '실버 튜닉', '엠버 튜닉'] },
  mage: { n: '마법사', desc: '몸은 약하지만 마법이 강하다. 유성 낙하로 무리를 한꺼번에 태운다', range: 5.6, cd: 1, proj: 'bolt', hp: .74, mp: 1.6, atk: 1, def: .6, wep: ['비기너 스태프', '매직 스태프', '실버 스태프', '카르각 엠버 스태프'], arm: ['비기너 로브', '매직 로브', '아크메이지 로브', '엠버 로브'] },
  lord: { n: '군주', desc: '진홍 망토의 지휘관. 함성으로 힘을 끌어올리고 칼바람으로 무리를 벤다', range: 0, cd: .8, hp: .95, mp: 1.15, atk: 1, def: 1, wep: ['러스티 대거', '로드 소드', '실버 그레이트소드', '카르각 엠버 소드'], arm: ['레더 아머', '체인 아머', '로드 아머', '엠버 아머'] },
};
/** 보스 무기 이름을 직업에 맞게: 마법사는 소드 → 스태프, 엘프는 소드 → 보우(사용자 12-23, 외국식 이름 204) */
export const bossWepName = (n: string, c: ClsId) => c === 'mage' ? n.replace(/소드$/, '스태프') : c === 'archer' ? n.replace(/소드$/, '보우') : n;
/** 보스 갑옷 이름: 마법사는 아머 → 로브, 엘프는 아머 → 튜닉 */
export const bossArmName = (n: string, c: ClsId) => c === 'mage' ? n.replace(/아머$/, '로브') : c === 'archer' ? n.replace(/아머$/, '튜닉') : n;
export const WEP_IDS = ['dagger', 'sword', 'great', 'ember'], ARM_IDS = ['leather', 'chain', 'plate', 'ashen'];

// 스킬 종류: melee 근접 일격 · proj 투사체 · aoe 내 주변 · area 대상 주변 · multi 여러 대상 · heal 회복
export interface SkillDef {
  /** 259 갈래를 입힌 것이면 원래 스킬 */ base?: SkillDef;
  id: string; cls: ClsId; n: string; lv: number; mp: number; cd: number; desc: string; col: string;
  kind: 'melee' | 'dash' | 'proj' | 'aoe' | 'area' | 'multi' | 'heal' | 'buff' | 'blink' | 'mark' | 'field' | 'line'; mul: number; dur?: number; r?: number; cnt?: number; pk?: ProjKind; slow?: number; cast?: boolean; buf?: string; /** 186 기절(초, 보스는 둔화) */ stun?: number; /** 나눠 들어가는 피해 [공격력 배수 합, 초] */ dot?: [number, number]; /** 적의 공격 약화(초) */ weak?: number; /** 받는 피해 증가(초) */ mark?: number; /** 이 체력 비율 아래면 두 배 */ exec?: number; /** 되찾는 최대 마나 비율 */ drain?: number; /** 252 장판이 선 자리에 깔림 · 나를 따라다님 · 대상을 쫓아다님 */ own?: boolean; follow?: boolean; chase?: boolean; /** 장판이 닿는 사이(초, 없으면 1) */ tick?: number; /** 가운데로 끌어당김(칸, 보스는 안 끌림) */ pull?: number; /** 장판이 닿을 때마다 되찾는 최대 체력 비율 */ regen?: number; /** 이어 떨어지는 수 */ hits?: number; /** 맞은 적 둘레도 [칸, 배율] */ spl?: [number, number]; /** 함께 걸리는 버프 [이름, 초] */ also?: [string, number]; /** 곧은 줄의 길이(칸, r 은 반폭) */ len?: number;   // buf: 버프가 거는 버프 id(없으면 스킬 id), cast: 시전 동작(시전 칸이 있는 직업만)
}
export const SK: SkillDef[] = [
  { id: 'strike', cls: 'knight', n: '강타', lv: 1, mp: 6, cd: 4, desc: '대상에게 공격력 250% 일격', col: '#ffd27a', kind: 'melee', mul: 2.5 },
  { id: 'charge', cls: 'knight', n: '돌진 베기', lv: 3, mp: 12, cd: 6, desc: '5칸 안의 대상에게 뛰어들어 공격력 230% 일격', col: '#ffb070', kind: 'dash', mul: 2.3 },
  { id: 'spin', cls: 'knight', n: '회오리 베기', lv: 6, mp: 15, cd: 9, desc: '주변 2칸 안 모든 적에게 공격력 160%', col: '#9fe8ff', kind: 'aoe', mul: 1.6, r: 2.2 },
  { id: 'block', cls: 'knight', n: '방패 막기', lv: 10, mp: 20, cd: 20, desc: '8초간 받는 피해 40% 감소', col: '#9fc8ff', kind: 'buff', mul: .4, dur: 8, buf: 'blk' },   // 56: 치유의 빛 → 방패 막기(사용자 12-17, 기사는 회복 없이 물약)
  { id: 'bash', cls: 'knight', n: '방패 후려치기', lv: 15, mp: 10, cd: 10, desc: '공격력 170% 일격 + 2초 기절(보스는 둔화)', col: '#c8d8f0', kind: 'melee', mul: 1.7, stun: 2 },
  { id: 'rend', cls: 'knight', n: '갑옷 가르기', lv: 22, mp: 14, cd: 9, desc: '공격력 130% 일격 + 6초 동안 출혈로 150%', col: '#ff6a5a', kind: 'melee', mul: 1.3, dot: [1.5, 6] },
  { id: 'quake', cls: 'knight', n: '대지 가르기', lv: 30, mp: 24, cd: 12, desc: '주변 2.8칸 안 모든 적에게 공격력 160%', col: '#e8c080', kind: 'aoe', mul: 1.6, r: 2.8 },
  { id: 'taunt', cls: 'knight', n: '도발의 외침', lv: 40, mp: 18, cd: 18, desc: '주변 4칸 안의 적을 끌어오고 8초간 적의 공격 20% 약화', col: '#ff9a5a', kind: 'aoe', mul: .4, r: 4, weak: 8 },
  { id: 'guard', cls: 'knight', n: '수호의 맹세', lv: 50, mp: 30, cd: 45, desc: '30초간 받는 피해 15% 감소', col: '#ffe08a', kind: 'buff', mul: .15, dur: 30, buf: 'grd' },
  { id: 'counter', cls: 'knight', n: '반격 태세', lv: 60, mp: 26, cd: 30, desc: '12초간 맞을 때마다 때린 적에게 공격력 70%로 되갚음', col: '#d8e4ff', kind: 'buff', mul: .7, dur: 12, buf: 'ctr' },
  { id: 'judge', cls: 'knight', n: '심판의 일격', lv: 70, mp: 40, cd: 20, desc: '대상에게 공격력 300% 일격', col: '#fff0b0', kind: 'melee', mul: 3 },
  { id: 'kingblade', cls: 'knight', n: '왕검 일섬', lv: 90, mp: 44, cd: 40, desc: '주변 3.2칸 안 모든 적에게 공격력 400%', col: '#ffe0a0', kind: 'aoe', mul: 4, r: 3.2 },
  { id: 'shbreak', cls: 'knight', n: '실드 브레이커', lv: 200, mp: 50, cd: 14, desc: '5칸 안의 대상에게 뛰어들어 공격력 320% + 둘레 2.2칸에 절반, 1.5초 기절', col: '#a8d0ff', kind: 'dash', mul: 3.2, stun: 1.5, spl: [2.2, .5] },
  { id: 'bstorm', cls: 'knight', n: '블레이드 스톰', lv: 400, mp: 60, cd: 26, desc: '7초간 칼날 넷이 나를 따라 돌며 둘레 3.2칸의 적을 벰: 1초마다 공격력 50%', col: '#d8ecff', kind: 'field', mul: .25, r: 3.2, dur: 14, tick: .5, own: true, follow: true },
  { id: 'lionheart', cls: 'knight', n: '라이언 하트', lv: 600, mp: 70, cd: 45, desc: '황금 사자의 포효: 주변 3.8칸에 공격력 460% + 6초간 받는 피해 40% 감소', col: '#ffc850', kind: 'aoe', mul: 4.6, r: 3.8, also: ['blk', 6] },
  { id: 'pierce', cls: 'archer', n: '관통 화살', lv: 1, mp: 6, cd: 4, desc: '대상에게 공격력 240% 강한 화살', col: '#e8f0a0', kind: 'proj', mul: 2.4, pk: 'arrow' },
  { id: 'volley', cls: 'archer', n: '연발 사격', lv: 3, mp: 12, cd: 7, desc: '가까운 적 3마리에게 공격력 150% 화살', col: '#b8ff7a', kind: 'multi', mul: 1.5, cnt: 3, pk: 'arrow' },
  { id: 'rain', cls: 'archer', n: '화살비', lv: 6, mp: 16, cd: 10, desc: '대상 주변 2칸에 공격력 170% 화살비', col: '#d8ffb0', kind: 'area', mul: 1.7, r: 2.2, cast: true },
  { id: 'wind', cls: 'archer', n: '숲의 숨결', lv: 10, mp: 18, cd: 20, desc: '최대 체력의 30% 회복', col: '#7fffb0', kind: 'heal', mul: .3, cast: true },
  { id: 'trap', cls: 'archer', n: '가시 덫', lv: 15, mp: 14, cd: 12, desc: '대상 발밑에 덫: 1.8칸에 공격력 120% + 2.5초 묶음(보스는 둔화)', col: '#a8c070', kind: 'area', mul: 1.2, r: 1.8, stun: 2.5 },
  { id: 'venom', cls: 'archer', n: '독화살', lv: 22, mp: 12, cd: 8, desc: '공격력 120% 화살 + 8초 동안 독으로 180%', col: '#8ae04a', kind: 'proj', mul: 1.2, pk: 'arrow', dot: [1.8, 8] },
  { id: 'gust', cls: 'archer', n: '폭풍 화살', lv: 30, mp: 24, cd: 10, desc: '가까운 적 5마리에게 공격력 140% 화살', col: '#c8ffa0', kind: 'multi', mul: 1.4, cnt: 5, pk: 'arrow' },
  { id: 'prey', cls: 'archer', n: '사냥꾼의 표식', lv: 40, mp: 16, cd: 16, desc: '대상이 10초간 받는 피해 15% 증가(보스 8%)', col: '#ff7a4a', kind: 'mark', mul: 0, mark: 10 },
  { id: 'evade', cls: 'archer', n: '바람 피하기', lv: 50, mp: 18, cd: 25, desc: '가까운 적에게서 4칸 물러나고 2초간 피해를 받지 않음', col: '#d8ffe0', kind: 'blink', mul: 0, dur: 2 },
  { id: 'focus', cls: 'archer', n: '매의 집중', lv: 60, mp: 24, cd: 35, desc: '12초간 공격 속도 15% 증가', col: '#ffe08a', kind: 'buff', mul: .15, dur: 12, buf: 'fcs' },
  { id: 'starrain', cls: 'archer', n: '별똥 화살비', lv: 70, mp: 42, cd: 20, desc: '대상 주변 3.4칸에 공격력 240% 화살비', col: '#fff0a0', kind: 'area', mul: 2.4, r: 3.4, cast: true },
  { id: 'skyshot', cls: 'archer', n: '하늘 꿰뚫기', lv: 90, mp: 40, cd: 30, desc: '가까운 적 6마리에게 공격력 240% 화살', col: '#e0fff0', kind: 'multi', mul: 2.4, cnt: 6, pk: 'arrow' },
  { id: 'split', cls: 'archer', n: '스플릿 애로우', lv: 200, mp: 50, cd: 12, desc: '화살 하나가 여덟으로 갈라져 가까운 적마다 공격력 160%', col: '#c8ff8a', kind: 'multi', mul: 1.6, cnt: 8, pk: 'arrow' },
  { id: 'hawk', cls: 'archer', n: '호크 스톰', lv: 400, mp: 60, cd: 26, desc: '빛의 매 떼가 8초간 대상을 쫓아다니며 2.6칸을 할큄: 1초마다 공격력 50%', col: '#ffe8a0', kind: 'field', mul: .25, r: 2.6, dur: 16, tick: .5, chase: true, cast: true },
  { id: 'starpierce', cls: 'archer', n: '스타 피어서', lv: 600, mp: 70, cd: 45, desc: '별빛 화살 한 발이 앞쪽 8칸을 곧게 꿰뚫어 줄 위의 모든 적에게 공격력 500%', col: '#a8e8ff', kind: 'line', mul: 5, r: 1, len: 8 },
  { id: 'bolt', cls: 'mage', n: '마력 화살', lv: 1, mp: 6, cd: 3, desc: '대상에게 공격력 250% 마력 탄', col: '#c8a0ff', kind: 'proj', mul: 2.5, pk: 'bolt', cast: true },
  { id: 'frost', cls: 'mage', n: '얼음 창', lv: 3, mp: 12, cd: 6, desc: '공격력 260% + 3초간 둔화', col: '#9fe8ff', kind: 'proj', mul: 2.6, pk: 'frost', slow: 3, cast: true },
  { id: 'meteor', cls: 'mage', n: '유성 낙하', lv: 6, mp: 22, cd: 11, desc: '대상 주변 2.6칸에 공격력 220% 유성', col: '#ff8a3a', kind: 'area', mul: 2.2, r: 2.6, cast: true },
  { id: 'vow', cls: 'mage', n: '생명의 서약', lv: 10, mp: 24, cd: 20, desc: '최대 체력의 40% 회복', col: '#7fffb0', kind: 'heal', mul: .4, cast: true },
  { id: 'swift', cls: 'mage', n: '바람걸음', lv: 15, mp: 20, cd: 30, desc: '300초간 이동·공격·시전 가속(1단, 가속 포션과 겹치지 않음)', col: '#b8ffd0', kind: 'buff', mul: 0, dur: 300, buf: 'h1' },
  { id: 'nova', cls: 'mage', n: '서리 고리', lv: 20, mp: 20, cd: 14, desc: '주변 2.8칸에 공격력 110% + 1.5초 얼림(보스는 둔화)', col: '#a0e8ff', kind: 'aoe', mul: 1.1, r: 2.8, stun: 1.5, cast: true },
  { id: 'ember', cls: 'mage', n: '타오르는 낙인', lv: 25, mp: 14, cd: 8, desc: '공격력 110% 불꽃 + 6초 동안 화상으로 190%', col: '#ff8a3a', kind: 'proj', mul: 1.1, pk: 'fire', dot: [1.9, 6], cast: true },
  { id: 'chain', cls: 'mage', n: '번개 사슬', lv: 30, mp: 26, cd: 10, desc: '가까운 적 5마리에게 공격력 150% 번개', col: '#a8d8ff', kind: 'multi', mul: 1.5, cnt: 5, pk: 'bolt', cast: true },
  { id: 'blink', cls: 'mage', n: '순간 이동', lv: 40, mp: 18, cd: 25, desc: '가까운 적에게서 4칸 물러나고 2초간 피해를 받지 않음', col: '#bfe4ff', kind: 'blink', mul: 0, dur: 2 },
  { id: 'mshield', cls: 'mage', n: '마나 보호막', lv: 50, mp: 30, cd: 45, desc: '30초간 받는 피해의 30%를 마나로 대신 받음', col: '#8ab8ff', kind: 'buff', mul: .3, dur: 30, buf: 'msh' },
  { id: 'firewall', cls: 'mage', n: '불의 장막', lv: 60, mp: 34, cd: 18, desc: '대상 자리 2.4칸에 5초간 불길: 1초마다 공격력 45%', col: '#ff7a2a', kind: 'field', mul: .45, r: 2.4, dur: 5, cast: true },
  { id: 'storm', cls: 'mage', n: '유성우', lv: 70, mp: 44, cd: 20, desc: '대상 주변 3.4칸에 공격력 260% 유성비', col: '#ff6a2a', kind: 'area', mul: 2.6, r: 3.4, cast: true },
  { id: 'siphon', cls: 'mage', n: '마력 흡수', lv: 80, mp: 8, cd: 16, desc: '공격력 180% 마력 탄 + 최대 마나 15% 회복', col: '#7a9aff', kind: 'proj', mul: 1.8, pk: 'bolt', drain: .15, cast: true },
  { id: 'rebirth', cls: 'mage', n: '재생의 불꽃', lv: 90, mp: 36, cd: 60, desc: '최대 체력의 60% 회복', col: '#ffb8a0', kind: 'heal', mul: .6, cast: true },
  { id: 'cage', cls: 'mage', n: '글레이셜 케이지', lv: 200, mp: 54, cd: 16, desc: '대상 둘레 2.8칸에 얼음 창살이 솟아 공격력 200% + 2.5초 가둠(보스는 둔화)', col: '#a8ecff', kind: 'area', mul: 2, r: 2.8, stun: 2.5, cast: true },
  { id: 'gravity', cls: 'mage', n: '그래비티 웰', lv: 400, mp: 64, cd: 26, desc: '대상 자리 3.4칸에 5초간 검은 별: 적을 가운데로 끌어당기며 1초마다 공격력 60%', col: '#b088ff', kind: 'field', mul: .3, r: 3.4, dur: 10, tick: .5, pull: .7, cast: true },
  { id: 'skyfall', cls: 'mage', n: '헤븐즈 폴', lv: 600, mp: 76, cd: 45, desc: '하늘이 무너져 대상 둘레 4칸에 거대한 별이 세 번 떨어짐: 한 번에 공격력 170%', col: '#ffa860', kind: 'area', mul: 1.7, r: 4, hits: 3, cast: true },
  { id: 'royal', cls: 'lord', n: '왕의 일격', lv: 1, mp: 6, cd: 4, desc: '대상에게 공격력 260% 일격', col: '#ffcf5a', kind: 'melee', mul: 2.6 },
  { id: 'cry', cls: 'lord', n: '지휘의 함성', lv: 3, mp: 12, cd: 18, desc: '10초간 공격력 25% 증가', col: '#ff6a4a', kind: 'buff', mul: .25, dur: 10 },
  { id: 'gale', cls: 'lord', n: '왕의 칼바람', lv: 6, mp: 15, cd: 9, desc: '주변 2칸 안 모든 적에게 공격력 150%', col: '#ffd9a0', kind: 'aoe', mul: 1.5, r: 2.1 },
  { id: 'banner', cls: 'lord', n: '결속의 깃발', lv: 10, mp: 20, cd: 20, desc: '최대 체력의 35% 회복', col: '#7fffb0', kind: 'heal', mul: .35 },
  { id: 'awe', cls: 'lord', n: '왕의 위압', lv: 15, mp: 14, cd: 16, desc: '주변 3칸의 적에게 공격력 70% + 8초간 적의 공격 20% 약화', col: '#ffb040', kind: 'aoe', mul: .7, r: 3, weak: 8 },
  { id: 'execute', cls: 'lord', n: '왕의 처단', lv: 22, mp: 14, cd: 9, desc: '공격력 180% 일격, 체력 35% 아래인 적에게는 두 배(보스 1.5배)', col: '#ff5a3a', kind: 'melee', mul: 1.8, exec: .35 },
  { id: 'march', cls: 'lord', n: '왕의 진격', lv: 30, mp: 24, cd: 12, desc: '5칸 안의 대상에게 뛰어들어 공격력 240% 일격', col: '#ffb860', kind: 'dash', mul: 2.4 },
  { id: 'rally', cls: 'lord', n: '왕의 가호', lv: 40, mp: 26, cd: 30, desc: '10초에 걸쳐 나와 용병의 체력 40% 회복', col: '#8affc0', kind: 'buff', mul: .4, dur: 10, buf: 'ral' },
  { id: 'aegis', cls: 'lord', n: '불굴의 왕', lv: 50, mp: 30, cd: 45, desc: '30초간 받는 피해 15% 감소', col: '#ffe08a', kind: 'buff', mul: .15, dur: 30, buf: 'grd' },
  { id: 'domain', cls: 'lord', n: '왕의 영토', lv: 60, mp: 34, cd: 20, desc: '선 자리 3칸에 6초간 칼빛: 1초마다 공격력 40%', col: '#ffd060', own: true, kind: 'field', mul: .4, r: 3, dur: 6 },
  { id: 'crown', cls: 'lord', n: '왕관의 심판', lv: 70, mp: 42, cd: 18, desc: '주변 2.8칸 안 모든 적에게 공격력 200%', col: '#ffd040', kind: 'aoe', mul: 2, r: 2.8 },
  { id: 'kingflag', cls: 'lord', n: '왕의 깃발', lv: 90, mp: 40, cd: 35, desc: '주변 3.4칸 안 모든 적에게 공격력 300%', col: '#ffc860', kind: 'aoe', mul: 3, r: 3.4 },
  { id: 'crchain', cls: 'lord', n: '크라운 체인', lv: 200, mp: 50, cd: 14, desc: '금빛 사슬이 주변 5칸의 적을 끌어와 공격력 180% + 8초간 적의 공격 20% 약화', col: '#ffd070', kind: 'aoe', mul: 1.8, r: 5, weak: 8, pull: 3.5 },
  { id: 'legion', cls: 'lord', n: '골든 리전', lv: 400, mp: 60, cd: 28, desc: '7초간 금빛 병사들이 나를 둘러싸고 싸움: 둘레 3.2칸에 1초마다 공격력 40%, 체력 1.5% 회복', col: '#ffe08a', kind: 'field', mul: .2, r: 3.2, dur: 14, tick: .5, own: true, follow: true, regen: .0075 },
  { id: 'reckon', cls: 'lord', n: '킹스 레코닝', lv: 600, mp: 70, cd: 45, desc: '하늘의 왕검이 대상에게 공격력 520% + 둘레 2.4칸에 3분의 1, 체력 35% 아래인 적에게는 두 배(보스 1.5배)', col: '#ffb030', kind: 'melee', mul: 5.2, exec: .35, spl: [2.4, .34] },
];

// 장비 등급: 이름, 색, 능력치 배율, 판매가 배율
export const GRADE = [
  { n: '일반', c: '#d9d4cc', m: 1, p: 1 },
  { n: '고급', c: '#6fe07a', m: 1.15, p: 1.6 },
  { n: '희귀', c: '#5aa8ff', m: 1.35, p: 2.6 },
  { n: '영웅', c: '#c77dff', m: 1.65, p: 4.5 },
  { n: '전설', c: '#ff9a3d', m: 2.1, p: 8 },
];
export function rollGrade(bonus = 0) {
  const r = Math.random();
  let g = r < .58 ? 0 : r < .84 ? 1 : r < .955 ? 2 : r < .993 ? 3 : 4;
  g = Math.min(4, g + bonus);
  return g;
}

// 컬렉션: 지정한 장비(종류+등급)를 등록하면 영구 능력치
export interface ColDef { n: string; req: [string, number][]; b: { atk?: number; def?: number; hp?: number } }
// 주의: P.col 은 "컬렉션번호:칸번호"로 저장된다. 이 배열은 뒤에 추가만 하고, 순서를 바꾸거나 중간에 끼우지 않는다.
export const COLS: ColDef[] = [
  { n: '비기너 나이트', req: [['dagger', 0], ['leather', 0]], b: { hp: 20 } },
  { n: '올드 솔저', req: [['dagger', 1], ['leather', 1]], b: { atk: 2, def: 1 } },
  { n: '나이트 엠블럼', req: [['sword', 0], ['chain', 0]], b: { atk: 3, hp: 30 } },
  { n: '블루 샤인', req: [['sword', 2]], b: { atk: 5 } },
  { n: '아이언 월', req: [['chain', 2], ['plate', 1]], b: { def: 4, hp: 60 } },
  { n: '실버 글로리', req: [['great', 1]], b: { atk: 7 } },
  { n: '히어로 엠블럼', req: [['sword', 3], ['chain', 3]], b: { atk: 9, def: 3 } },
  { n: '엠버 레거시', req: [['ember', 0]], b: { atk: 10, hp: 120 } },
  { n: '레전드 비긴즈', req: [['great', 4]], b: { atk: 16, def: 5, hp: 160 } },
  // ---- 02 장비 확장에서 추가 (번호 9~13)
  { n: '나이트 주얼', req: [['ring1', 0], ['neck1', 0]], b: { atk: 1, hp: 30 } },
  { n: '실버 주얼', req: [['ring2', 1], ['neck2', 1]], b: { atk: 2, def: 1, hp: 40 } },
  { n: '엠버 가드', req: [['ashen', 0]], b: { def: 3, hp: 30 } },
  { n: '엠버 주얼', req: [['ring3', 0], ['neck3', 0]], b: { atk: 4, hp: 30 } },
  { n: '레전드 주얼', req: [['ring2', 4]], b: { atk: 3, def: 2, hp: 20 } },
  // ---- 03 2장에서 추가 (번호 14~15)
  { n: '타이드 주얼', req: [['ring4', 0], ['neck4', 0]], b: { atk: 5, hp: 50 } },
  { n: '타이드 레거시', req: [['tide', 0], ['tidep', 0]], b: { atk: 6, def: 3, hp: 60 } },
  { n: '마그마 주얼', req: [['ring5', 0], ['neck5', 0]], b: { atk: 6, hp: 70 } },
  { n: '마그마 레거시', req: [['ignw', 0], ['obsp', 0]], b: { atk: 8, def: 4, hp: 80 } },
  // ---- 16 4장에서 추가
  { n: '프로스트 주얼', req: [['ring6', 0], ['neck6', 0]], b: { atk: 7, hp: 90 } },
  { n: '프로스트 레거시', req: [['rimeb', 0], ['rimep', 0]], b: { atk: 10, def: 5, hp: 100 } },
  // ---- 17 5장에서 추가
  { n: '스톰 주얼', req: [['ring7', 0], ['neck7', 0]], b: { atk: 8, hp: 110 } },
  { n: '스톰 레거시', req: [['stormb', 0], ['stormp', 0]], b: { atk: 12, def: 6, hp: 120 } },
  // ---- 20 6장에서 추가
  { n: '보이드 주얼', req: [['ring8', 0], ['neck8', 0]], b: { atk: 9, hp: 130 } },
  { n: '보이드 레거시', req: [['voidb', 0], ['voidp', 0]], b: { atk: 14, def: 7, hp: 140 } },
  // ---- 21 7장에서 추가
  { n: '스타 주얼', req: [['ring9', 0], ['neck9', 0]], b: { atk: 10, hp: 150 } },
  { n: '스타 레거시', req: [['starb', 0], ['starp', 0]], b: { atk: 16, def: 8, hp: 160 } },
  // ---- 23 8장에서 추가
  { n: '오리진 주얼', req: [['ring10', 0], ['neck10', 0]], b: { atk: 11, hp: 170 } },
  { n: '오리진 레거시', req: [['originb', 0], ['originp', 0]], b: { atk: 18, def: 9, hp: 180 } },
  // ---- 35 9장에서 추가
  { n: '사일런트 주얼', req: [['ring11', 0], ['neck11', 0]], b: { atk: 12, hp: 190 } },
  { n: '사일런트 레거시', req: [['silentb', 0], ['silentp', 0]], b: { atk: 20, def: 10, hp: 200 } },
  // ---- 36 10장에서 추가
  { n: '플레임 주얼', req: [['ring12', 0], ['neck12', 0]], b: { atk: 13, hp: 210 } },
  { n: '플레임 레거시', req: [['flameb', 0], ['flamep', 0]], b: { atk: 22, def: 11, hp: 220 } },
  // ---- 47 11장에서 추가
  { n: '오로라 주얼', req: [['ring13', 0], ['neck13', 0]], b: { atk: 14, hp: 230 } },
  { n: '오로라 레거시', req: [['dawnb', 0], ['dawnp', 0]], b: { atk: 24, def: 12, hp: 240 } },
  // ---- 48 12장에서 추가
  { n: '선라이즈 주얼', req: [['ring14', 0], ['neck14', 0]], b: { atk: 15, hp: 250 } },
  { n: '선라이즈 레거시', req: [['sunb', 0], ['sunp', 0]], b: { atk: 26, def: 13, hp: 260 } },
  // ---- 58 13장에서 추가
  { n: '헤일로 주얼', req: [['ring15', 0], ['neck15', 0]], b: { atk: 16, hp: 270 } },
  { n: '헤일로 레거시', req: [['halob', 0], ['haloa', 0]], b: { atk: 28, def: 14, hp: 280 } },
  // ---- 60 14장에서 추가
  { n: '클라우드 주얼', req: [['ring16', 0], ['neck16', 0]], b: { atk: 17, hp: 290 } },
  { n: '클라우드 레거시', req: [['noerab', 0], ['noeraa', 0]], b: { atk: 30, def: 15, hp: 300 } },
  // ---- 74 15장에서 추가
  { n: '게이트 주얼', req: [['ring17', 0], ['neck17', 0]], b: { atk: 18, hp: 310 } },
  { n: '게이트 레거시', req: [['iserb', 0], ['isera', 0]], b: { atk: 32, def: 16, hp: 320 } },
  // ---- 76 16장에서 추가
  { n: '크라운 주얼', req: [['ring18', 0], ['neck18', 0]], b: { atk: 19, hp: 330 } },
  { n: '크라운 레거시', req: [['kairb', 0], ['kaira', 0]], b: { atk: 34, def: 17, hp: 340 } },
  // ---- 82 17장에서 추가
  { n: '루트 주얼', req: [['ring19', 0], ['neck19', 0]], b: { atk: 20, hp: 350 } },
  { n: '루트 레거시', req: [['veyb', 0], ['veya', 0]], b: { atk: 36, def: 18, hp: 360 } },
  // ---- 90 18장에서 추가
  { n: '시드 주얼', req: [['ring20', 0], ['neck20', 0]], b: { atk: 21, hp: 370 } },
  { n: '시드 레거시', req: [['orwb', 0], ['orwa', 0]], b: { atk: 38, def: 19, hp: 380 } },
  // ---- 98 19장에서 추가
  { n: '윈드 주얼', req: [['ring21', 0], ['neck21', 0]], b: { atk: 22, hp: 390 } },
  { n: '윈드 레거시', req: [['eilb', 0], ['eila', 0]], b: { atk: 40, def: 20, hp: 400 } },
  // ---- 107 20장에서 추가
  { n: '사이클론 주얼', req: [['ring22', 0], ['neck22', 0]], b: { atk: 23, hp: 410 } },
  { n: '사이클론 레거시', req: [['tesb', 0], ['tesa', 0]], b: { atk: 42, def: 21, hp: 420 } },
  // ---- 115 21장에서 추가
  { n: '썬더 주얼', req: [['ring23', 0], ['neck23', 0]], b: { atk: 24, hp: 430 } },
  { n: '썬더 레거시', req: [['urvb', 0], ['urvp', 0]], b: { atk: 44, def: 22, hp: 440 } },
  // ---- 122 22장에서 추가
  { n: '헤븐 주얼', req: [['ring24', 0], ['neck24', 0]], b: { atk: 25, hp: 450 } },
  { n: '헤븐 레거시', req: [['arvb', 0], ['arvp', 0]], b: { atk: 46, def: 23, hp: 460 } },
  // ---- 198 23장에서 추가
  { n: '선셋 주얼', req: [['ring25', 0], ['neck25', 0]], b: { atk: 26, hp: 470 } },
  { n: '선셋 레거시', req: [['hesb', 0], ['hesa', 0]], b: { atk: 48, def: 24, hp: 480 } },
  // ---- 208 Lv 300~600 장비 일곱 단계
  { n: '크림슨 주얼', req: [['crmr', 0], ['crmn', 0]], b: { atk: 28, hp: 500 } }, { n: '크림슨 레거시', req: [['crmb', 0], ['crma', 0]], b: { atk: 52, def: 26, hp: 520 } },
  { n: '글레이셜 주얼', req: [['glar', 0], ['glan', 0]], b: { atk: 32, hp: 560 } }, { n: '글레이셜 레거시', req: [['glab', 0], ['glaa', 0]], b: { atk: 58, def: 29, hp: 580 } },
  { n: '팬텀 주얼', req: [['phtr', 0], ['phtn', 0]], b: { atk: 36, hp: 620 } }, { n: '팬텀 레거시', req: [['phtb', 0], ['phta', 0]], b: { atk: 64, def: 32, hp: 640 } },
  { n: '드레드 주얼', req: [['drdr', 0], ['drdn', 0]], b: { atk: 40, hp: 680 } }, { n: '드레드 레거시', req: [['drdb', 0], ['drda', 0]], b: { atk: 70, def: 35, hp: 700 } },
  { n: '드라코닉 주얼', req: [['drcr', 0], ['drcn', 0]], b: { atk: 44, hp: 740 } }, { n: '드라코닉 레거시', req: [['drcb', 0], ['drca', 0]], b: { atk: 76, def: 38, hp: 760 } },
  { n: '피닉스 주얼', req: [['phxr', 0], ['phxn', 0]], b: { atk: 48, hp: 800 } }, { n: '피닉스 레거시', req: [['phxb', 0], ['phxa', 0]], b: { atk: 82, def: 41, hp: 820 } },
  { n: '코스믹 주얼', req: [['csmr', 0], ['csmn', 0]], b: { atk: 52, hp: 860 } }, { n: '코스믹 레거시', req: [['csmb', 0], ['csma', 0]], b: { atk: 88, def: 44, hp: 880 } },
  { n: '에온 주얼', req: [['aeor', 0], ['aeon', 0]], b: { atk: 56, hp: 920 } }, { n: '에온 레거시', req: [['aeob', 0], ['aeoa', 0]], b: { atk: 94, def: 47, hp: 940 } },   // 245
  { n: '이모탈 주얼', req: [['immr', 0], ['immn', 0]], b: { atk: 60, hp: 1000 } }, { n: '이모탈 레거시', req: [['immb', 0], ['imma', 0]], b: { atk: 100, def: 50, hp: 1000 } },   // 257
];

// 106 컬렉션 장별 묶음 탭: 번호 → 장 (0~13 1장, 14~15 2장, 16~17 3장, 18부터 장마다 2개씩)
export const colCh = (i: number) => i < 14 ? 1 : i < 16 ? 2 : i < 18 ? 3 : 4 + ((i - 18) >> 1);
export const COL_TABS = [['all', '전체', 1, 999], ['a', '1~5장', 1, 5], ['b', '6~10장', 6, 10], ['c', '11~15장', 11, 15], ['d', '16~23장', 16, 23], ['e', '24장~', 24, 999]] as const;
export type ColTab = typeof COL_TABS[number][0];

// 세트 효과: 같은 단계 장비를 2개/4개 착용하면 마지막에 더해지는 고정값 (등급·강화 무관)
export interface SetDef { id: string; n: string; pieces: string[]; b2: { atk?: number; def?: number; hp?: number }; b4: { atk?: number; def?: number; hp?: number } }
export const SETS: SetDef[] = [
  { id: 'guard', n: '나이트', pieces: ['sword', 'chain', 'ring1', 'neck1'], b2: { atk: 2 }, b4: { atk: 3, def: 2, hp: 30 } },
  { id: 'silver', n: '실버', pieces: ['great', 'plate', 'ring2', 'neck2'], b2: { atk: 3, def: 1 }, b4: { atk: 4, def: 3, hp: 60 } },
  { id: 'ashen', n: '엠버', pieces: ['ember', 'ashen', 'ring3', 'neck3'], b2: { atk: 6, def: 2, hp: 40 }, b4: { atk: 12, def: 5, hp: 100 } },
  { id: 'tide', n: '타이드', pieces: ['tide', 'tidep', 'ring4', 'neck4'], b2: { atk: 8, def: 3, hp: 60 }, b4: { atk: 16, def: 7, hp: 140 } },
  { id: 'rime', n: '프로스트', pieces: ['rimeb', 'rimep', 'ring6', 'neck6'], b2: { atk: 12, def: 5, hp: 100 }, b4: { atk: 24, def: 11, hp: 220 } },
  { id: 'storm', n: '스톰', pieces: ['stormb', 'stormp', 'ring7', 'neck7'], b2: { atk: 14, def: 6, hp: 120 }, b4: { atk: 28, def: 13, hp: 260 } },
  { id: 'void', n: '보이드', pieces: ['voidb', 'voidp', 'ring8', 'neck8'], b2: { atk: 16, def: 7, hp: 140 }, b4: { atk: 32, def: 15, hp: 300 } },
  { id: 'star', n: '스타', pieces: ['starb', 'starp', 'ring9', 'neck9'], b2: { atk: 18, def: 8, hp: 160 }, b4: { atk: 36, def: 17, hp: 340 } },
  { id: 'origin', n: '오리진', pieces: ['originb', 'originp', 'ring10', 'neck10'], b2: { atk: 20, def: 9, hp: 180 }, b4: { atk: 40, def: 19, hp: 380 } },
  { id: 'silent', n: '사일런트', pieces: ['silentb', 'silentp', 'ring11', 'neck11'], b2: { atk: 22, def: 10, hp: 200 }, b4: { atk: 44, def: 21, hp: 420 } },
  { id: 'flame', n: '플레임', pieces: ['flameb', 'flamep', 'ring12', 'neck12'], b2: { atk: 24, def: 11, hp: 220 }, b4: { atk: 48, def: 23, hp: 460 } },
  { id: 'dawn', n: '오로라', pieces: ['dawnb', 'dawnp', 'ring13', 'neck13'], b2: { atk: 26, def: 12, hp: 240 }, b4: { atk: 52, def: 25, hp: 500 } },
  { id: 'sun', n: '선라이즈', pieces: ['sunb', 'sunp', 'ring14', 'neck14'], b2: { atk: 28, def: 13, hp: 260 }, b4: { atk: 56, def: 27, hp: 540 } },
  { id: 'halo', n: '헤일로', pieces: ['halob', 'haloa', 'ring15', 'neck15'], b2: { atk: 30, def: 14, hp: 280 }, b4: { atk: 60, def: 29, hp: 580 } },
  { id: 'noera', n: '클라우드', pieces: ['noerab', 'noeraa', 'ring16', 'neck16'], b2: { atk: 32, def: 15, hp: 300 }, b4: { atk: 64, def: 31, hp: 620 } },
  { id: 'iser', n: '게이트', pieces: ['iserb', 'isera', 'ring17', 'neck17'], b2: { atk: 34, def: 16, hp: 320 }, b4: { atk: 68, def: 33, hp: 660 } },
  { id: 'kair', n: '크라운', pieces: ['kairb', 'kaira', 'ring18', 'neck18'], b2: { atk: 36, def: 17, hp: 340 }, b4: { atk: 72, def: 35, hp: 700 } },
  { id: 'veyr', n: '루트', pieces: ['veyb', 'veya', 'ring19', 'neck19'], b2: { atk: 38, def: 18, hp: 360 }, b4: { atk: 76, def: 37, hp: 740 } },
  { id: 'orw', n: '시드', pieces: ['orwb', 'orwa', 'ring20', 'neck20'], b2: { atk: 40, def: 19, hp: 380 }, b4: { atk: 80, def: 39, hp: 780 } },
  { id: 'eil', n: '윈드', pieces: ['eilb', 'eila', 'ring21', 'neck21'], b2: { atk: 42, def: 20, hp: 400 }, b4: { atk: 84, def: 41, hp: 820 } },
  { id: 'tes', n: '사이클론', pieces: ['tesb', 'tesa', 'ring22', 'neck22'], b2: { atk: 44, def: 21, hp: 420 }, b4: { atk: 88, def: 43, hp: 860 } },
  { id: 'urv', n: '썬더', pieces: ['urvb', 'urvp', 'ring23', 'neck23'], b2: { atk: 46, def: 22, hp: 440 }, b4: { atk: 92, def: 45, hp: 900 } },
  { id: 'arv', n: '헤븐', pieces: ['arvb', 'arvp', 'ring24', 'neck24'], b2: { atk: 48, def: 23, hp: 460 }, b4: { atk: 96, def: 47, hp: 940 } },
  { id: 'hes', n: '선셋', pieces: ['hesb', 'hesa', 'ring25', 'neck25'], b2: { atk: 50, def: 24, hp: 480 }, b4: { atk: 100, def: 49, hp: 980 } },
  { id: 'crm', n: '크림슨', pieces: ['crmb', 'crma', 'crmr', 'crmn'], b2: { atk: 70, def: 34, hp: 700 }, b4: { atk: 140, def: 68, hp: 1400 } },
  { id: 'gla', n: '글레이셜', pieces: ['glab', 'glaa', 'glar', 'glan'], b2: { atk: 90, def: 44, hp: 900 }, b4: { atk: 180, def: 88, hp: 1800 } },
  { id: 'pht', n: '팬텀', pieces: ['phtb', 'phta', 'phtr', 'phtn'], b2: { atk: 110, def: 54, hp: 1100 }, b4: { atk: 220, def: 108, hp: 2200 } },
  { id: 'drd', n: '드레드', pieces: ['drdb', 'drda', 'drdr', 'drdn'], b2: { atk: 130, def: 64, hp: 1300 }, b4: { atk: 260, def: 128, hp: 2600 } },
  { id: 'drc', n: '드라코닉', pieces: ['drcb', 'drca', 'drcr', 'drcn'], b2: { atk: 150, def: 74, hp: 1500 }, b4: { atk: 300, def: 148, hp: 3000 } },
  { id: 'phx', n: '피닉스', pieces: ['phxb', 'phxa', 'phxr', 'phxn'], b2: { atk: 170, def: 84, hp: 1700 }, b4: { atk: 340, def: 168, hp: 3400 } },
  { id: 'csm', n: '코스믹', pieces: ['csmb', 'csma', 'csmr', 'csmn'], b2: { atk: 190, def: 94, hp: 1900 }, b4: { atk: 380, def: 188, hp: 3800 } },
  { id: 'aeo', n: '에온', pieces: ['aeob', 'aeoa', 'aeor', 'aeon'], b2: { atk: 210, def: 104, hp: 2100 }, b4: { atk: 420, def: 208, hp: 4200 } },
  { id: 'imm', n: '이모탈', pieces: ['immb', 'imma', 'immr', 'immn'], b2: { atk: 230, def: 114, hp: 2300 }, b4: { atk: 460, def: 228, hp: 4600 } },
  { id: 'ignis', n: '마그마', pieces: ['ignw', 'obsp', 'ring5', 'neck5'], b2: { atk: 10, def: 4, hp: 80 }, b4: { atk: 20, def: 9, hp: 180 } },
];

// 메인 퀘스트: kill(몬스터 c마리) / talk(상인) / level(레벨 c 달성)
export interface QuestDef { n: string; k: 'kill' | 'talk' | 'level'; t?: string; c: number; d: string; r: Reward; /** 253 에 끼워 넣은 것(저장된 번호를 옮길 때 씀) */ add?: true; /** 마치면 흐르는 이야기: [말하는 이, 말] */ say?: [string, string][]; /** 마치면 열리는 엔딩 */ end?: 'end9' }
export const QUESTS: QuestDef[] = [
  { n: '첫 사냥', k: 'kill', t: 'jelly', c: 5, d: '브리즈 힐의 그린 슬라임 처치', r: { xp: 40, gold: 50, items: { red: 5 } } },
  { n: '상인의 부탁', k: 'talk', c: 1, d: '마을의 머천트 휴고와 대화', r: { xp: 30, gold: 80, gear: { id: 'leather', g: 1 } } },
  { n: '필드 랫 소탕', k: 'kill', t: 'rat', c: 8, d: '필드 랫 처치', r: { xp: 140, gold: 100, items: { red: 5, ret: 2 } } },
  { n: '성장의 증거', k: 'level', c: 5, d: '레벨 5 달성', r: { gold: 150, items: { blue: 5 } } },
  { n: '숲의 위협', k: 'kill', t: 'wolf', c: 10, d: '블랙 포레스트의 그레이 울프 처치', r: { xp: 520, gold: 220, items: { sw: 1 } } },
  { n: '고블린 토벌', k: 'kill', t: 'gob', c: 12, d: '포레스트 고블린 처치', r: { xp: 900, gold: 320, gear: { id: 'sword', g: 1 } } },
  { n: '성채로 향하는 길', k: 'level', c: 10, d: '레벨 10 달성', r: { gold: 400, items: { red: 20, blue: 10 } } },
  { n: '잠들지 못한 병사', k: 'kill', t: 'skel', c: 15, d: '루인드 캐슬의 스켈레톤 솔저 처치', r: { xp: 2200, gold: 600, items: { sa: 2 } } },
  { n: '망령의 울음', k: 'kill', t: 'wraith', c: 12, d: '캐슬 고스트 처치', r: { xp: 3000, gold: 800, gear: { id: 'chain', g: 2 } } },
  { n: '잿불의 길', k: 'level', c: 16, d: '레벨 16 달성', r: { gold: 1000, items: { sw: 2 } } },
  { n: '임프 사냥', k: 'kill', t: 'imp', c: 15, d: '엠버 캐니언의 엠버 임프 처치', r: { xp: 7000, gold: 1500, gear: { id: 'great', g: 2 } } },
  { n: '왕관의 불꽃', k: 'kill', t: 'wyrm', c: 1, d: '엠버 와이번 카르각 처치', r: { xp: 20000, gold: 5000, gear: { id: 'plate', g: 3 } } },
  { n: '애쉬 던전의 문', k: 'level', c: 20, d: '레벨 20 달성 (입구는 성채 북쪽)', r: { gold: 2000, items: { red: 30, blue: 20 } } },
  { n: '굶주린 자들', k: 'kill', t: 'ghoul', c: 15, d: '애쉬 던전의 블러드 구울 처치', r: { xp: 12000, gold: 2500, items: { sw: 2, sa: 2 } } },
  { n: '폴른 가드 토벌', k: 'kill', t: 'dknight', c: 12, d: '폴른 가드 처치', r: { xp: 18000, gold: 3500, gear: { id: 'great', g: 3 } } },
  { n: '애쉬 킹', k: 'kill', t: 'lich', c: 1, d: '지하 깊은 곳의 애쉬 킹 모르반 처치', r: { xp: 60000, gold: 12000, gear: { id: 'ember', g: 3 } } },
  // ---- 03 2장 가라앉은 왕도 세르벨
  { n: '물에 잠긴 문', k: 'level', c: 28, d: '레벨 28 달성 (애쉬 던전 안쪽 포털 "선큰 스웜프로")', r: { items: { red: 30, blue: 20 } } },
  { n: '늪의 굶주림', k: 'kill', t: 'leech', c: 20, d: '선큰 스웜프의 스웜프 크롤러 처치', r: { xp: 40000, gear: { id: 'ring4', g: 0 } } },
  { n: '돌이 된 파수꾼', k: 'kill', t: 'golem', c: 15, d: '모스 골렘 처치', r: { xp: 60000, items: { sa: 3 } } },
  { n: '깊은 곳으로', k: 'level', c: 34, d: '레벨 34 달성', r: { items: { sw: 3 } } },
  { n: '잠긴 맹세', k: 'kill', t: 'drown', c: 15, d: '선큰 팰리스의 선큰 나이트 처치', r: { xp: 120000, gear: { id: 'tidep', g: 1 } } },
  { n: '가라앉은 왕관', k: 'kill', t: 'queen', c: 1, d: '타이드 퀸 세르벨 처치', r: { xp: 200000, gear: { id: 'tide', g: 2 } } },
  // ---- 12 3장 잿불의 근원
  { n: '불타는 문', k: 'level', c: 40, d: '레벨 40 달성 (선큰 팰리스 옥좌 옆 포털 "옵시디언 필드로")', r: { items: { red: 40, blue: 30 } } },
  { n: '비늘 사냥', k: 'kill', t: 'scale', c: 20, d: '옵시디언 필드의 애쉬 리자드맨 처치', r: { xp: 120000, gear: { id: 'ring5', g: 0 } } },
  { n: '검은 유리', k: 'kill', t: 'obsid', c: 15, d: '옵시디언 스콜피온 처치', r: { xp: 160000, items: { sa: 3 } } },
  { n: '순례의 끝', k: 'kill', t: 'pilgr', c: 15, d: '엠버 어비스의 엠버 필그림 처치', r: { xp: 200000, gear: { id: 'obsp', g: 1 } } },
  { n: '불씨 끄기', k: 'kill', t: 'pyre', c: 15, d: '엠버 샤먼 처치', r: { xp: 240000, items: { sw: 3 } } },
  { n: '엠버 로드', k: 'kill', t: 'ignar', c: 1, d: '엠버 로드 이그나르 처치', r: { xp: 350000, gear: { id: 'ignw', g: 2 } } },
  // ---- 16 4장 잿눈 설원
  { n: '얼어붙은 문', k: 'level', c: 50, d: '레벨 50 달성 (이그나르 공터 서쪽 포털 "스노우 필드로")', r: { items: { red: 50, blue: 40 } } },
  { n: '흰 사냥개', k: 'kill', t: 'frwolf', c: 20, d: '스노우 필드의 스노우 울프 처치', r: { xp: 170000, gear: { id: 'ring6', g: 0 } } },
  { n: '떠도는 냉기', k: 'kill', t: 'frost', c: 15, d: '프로스트 고스트 처치', r: { xp: 200000, items: { sa: 3 } } },
  { n: '거인의 발자국', k: 'kill', t: 'yeti', c: 15, d: '블리자드 자이언트 처치', r: { xp: 230000, items: { sw: 3 } } },
  { n: '왕릉의 문지기', k: 'kill', t: 'rimek', c: 15, d: '프로스트 툼의 아이스 가드 처치', r: { xp: 260000, gear: { id: 'rimep', g: 1 } } },
  { n: '얼음 노래', k: 'kill', t: 'witch', c: 15, d: '프로스트 위치 처치', r: { xp: 290000, items: { sw: 2, sa: 2 } } },
  { n: '서리 왕관', k: 'kill', t: 'halv', c: 1, d: '프로스트 툼의 프로스트 킹 할바른 처치', r: { xp: 400000, gear: { id: 'rimeb', g: 2 } } },
  // ---- 17 5장 폭풍 절벽
  { n: '폭풍의 문턱', k: 'level', c: 60, d: '레벨 60 달성 (할바른 공터 동쪽 포털 "스톰 클리프로")', r: { items: { red: 60, blue: 50 } } },
  { n: '절벽의 약탈자', k: 'kill', t: 'stgob', c: 20, d: '스톰 클리프의 스톰 밴딧 처치', r: { xp: 230000, gear: { id: 'ring7', g: 0 } } },
  { n: '떨어진 번개', k: 'kill', t: 'spark', c: 15, d: '라이트닝 스피릿 처치', r: { xp: 270000, items: { sa: 3 } } },
  { n: '거상의 심장', k: 'kill', t: 'stgol', c: 15, d: '라이트닝 골렘 처치', r: { xp: 310000, items: { sw: 3 } } },
  { n: '왕좌의 문', k: 'kill', t: 'crownk', c: 15, d: '애쉬 쓰론의 쓰론 나이트 처치', r: { xp: 350000, gear: { id: 'stormp', g: 1 } } },
  { n: '마지막 전령', k: 'kill', t: 'herald', c: 15, d: '쓰론 헤럴드 처치', r: { xp: 390000, items: { sw: 2, sa: 2 } } },
  { n: '잿빛 왕관', k: 'kill', t: 'aurel', c: 1, d: '애쉬 쓰론의 크라운 로드 아우렐 처치', r: { xp: 550000, gear: { id: 'stormb', g: 2 } } },
  // ---- 20 6장 공허 해안 (왕관 너머)
  { n: '왕관 너머', k: 'level', c: 70, d: '레벨 70 달성 (아우렐 공터 서쪽 포털 "보이드 코스트로")', r: { items: { red: 70, blue: 60 } } },
  { n: '해안의 사냥개', k: 'kill', t: 'vhound', c: 20, d: '보이드 코스트의 보이드 하운드 처치', r: { xp: 300000, gear: { id: 'ring8', g: 0 } } },
  { n: '흩어진 망령', k: 'kill', t: 'vwraith', c: 15, d: '보이드 고스트 처치', r: { xp: 350000, items: { sa: 3 } } },
  { n: '심연의 발소리', k: 'kill', t: 'vgiant', c: 15, d: '어비스 자이언트 처치', r: { xp: 400000, items: { sw: 3 } } },
  { n: '성소의 기사단', k: 'kill', t: 'vknight', c: 15, d: '보이드 생텀의 보이드 나이트 처치', r: { xp: 450000, gear: { id: 'voidp', g: 1 } } },
  { n: '마지막 예언', k: 'kill', t: 'oracle', c: 15, d: '보이드 오라클 처치', r: { xp: 500000, items: { bsw: 1, bsa: 1 } } },
  { n: '별을 삼킨 용', k: 'kill', t: 'nyx', c: 1, d: '보이드 생텀의 보이드 드래곤 녹스 처치', r: { xp: 770000, gear: { id: 'voidb', g: 2 } } },
  // ---- 21 7장 유리 사막
  { n: '흩어진 별빛', k: 'level', c: 80, d: '레벨 80 달성 (녹스 공터 동쪽 포털 "글래스 데저트로")', r: { items: { red: 80, blue: 70 } } },
  { n: '유리 뼈', k: 'kill', t: 'glskel', c: 20, d: '글래스 데저트의 글래스 스켈레톤 처치', r: { xp: 380000, gear: { id: 'ring9', g: 0 } } },
  { n: '빛을 먹는 것', k: 'kill', t: 'crystal', c: 15, d: '크리스탈 크롤러 처치', r: { xp: 440000, items: { sa: 3 } } },
  { n: '사막의 신기루', k: 'kill', t: 'mirage', c: 15, d: '미라지 노마드 처치', r: { xp: 500000, items: { sw: 3 } } },
  { n: '신전의 파수꾼', k: 'kill', t: 'starkn', c: 15, d: '스타 템플의 스타 나이트 처치', r: { xp: 560000, gear: { id: 'starp', g: 1 } } },
  { n: '별자리를 읽는 자', k: 'kill', t: 'astro', c: 15, d: '스타 위저드 처치', r: { xp: 620000, items: { bsw: 1, bsa: 1 } } },
  { n: '스타 엠프레스', k: 'kill', t: 'elion', c: 1, d: '스타 템플의 스타 엠프레스 엘리온 처치', r: { xp: 990000, gear: { id: 'starb', g: 2 } } },
  // ---- 23 8장 잿하늘 고원 (2부 마지막 장)
  { n: '잿하늘의 부름', k: 'level', c: 90, d: '레벨 90 달성 (엘리온 공터 동쪽 포털 "애쉬 하이랜드로")', r: { items: { red: 90, blue: 80 } } },
  { n: '재날개', k: 'kill', t: 'ashwg', c: 20, d: '애쉬 하이랜드의 애쉬 배트 처치', r: { xp: 470000, gear: { id: 'ring10', g: 0 } } },
  { n: '꺼지지 않는 불씨', k: 'kill', t: 'cinder', c: 15, d: '애쉬 스피릿 처치', r: { xp: 540000, items: { sa: 3 } } },
  { n: '재로 된 거인', k: 'kill', t: 'husk', c: 15, d: '애쉬 자이언트 처치', r: { xp: 615000, items: { sw: 3 } } },
  { n: '제단의 문지기', k: 'kill', t: 'crowng', c: 15, d: '오리진 슈라인의 오리진 가드 처치', r: { xp: 690000, gear: { id: 'originp', g: 1 } } },
  { n: '근원의 예언', k: 'kill', t: 'seer', c: 15, d: '오리진 오라클 처치', r: { xp: 760000, items: { bsw: 2, bsa: 2 } } },
  { n: '첫 번째 왕', k: 'kill', t: 'orden', c: 1, d: '오리진 슈라인의 오리진 킹 오르덴 처치', r: { xp: 1220000, gear: { id: 'originb', g: 2 } } },
  // ---- 35 9장 재빛 해협 (3부 첫 장)
  { n: '제단 너머의 바다', k: 'level', c: 100, d: '오르덴이 지키던 제단 뒤로 잿빛 바다가 열렸다. 레벨 100 달성 (오르덴 공터 동쪽 포털 "코랄 베이로")', r: { items: { red: 100, blue: 90 } } },
  { n: '해협의 사냥개', k: 'kill', t: 'ashhd', c: 20, d: '코랄 베이의 솔트 하운드 처치', r: { xp: 1150000, gear: { id: 'ring11', g: 0 } } },
  { n: '마르지 않는 소금', k: 'kill', t: 'saltw', c: 15, d: '솔트 고스트 처치', r: { xp: 1300000, items: { sa: 3 } } },
  { n: '바다 밑의 거인', k: 'kill', t: 'reefg', c: 15, d: '코랄 자이언트 처치', r: { xp: 1450000, items: { sw: 3 } } },
  { n: '말 없는 기사들', k: 'kill', t: 'silkn', c: 15, d: '사일런트 타워의 사일런트 나이트 처치', r: { xp: 1600000, gear: { id: 'silentp', g: 1 } } },
  { n: '꺼진 등불', k: 'kill', t: 'keeper', c: 15, d: '사일런트 센티넬 처치', r: { xp: 1750000, items: { bsw: 2, bsa: 2 } } },
  { n: '침묵을 깨다', k: 'kill', t: 'velas', c: 1, d: '사일런트 타워의 사일런트 로드 벨라스 처치', r: { xp: 2600000, gear: { id: 'silentb', g: 2 } } },
  // ---- 36 10장 부서진 하늘길 (3부 1차 마지막 장)
  { n: '다시 켜진 등불', k: 'level', c: 110, d: '벨라스가 쓰러지자 탑 꼭대기 등불이 하늘의 길을 비춘다. 레벨 110 달성 (벨라스 공터 동쪽 포털 "스카이 브리지로")', r: { items: { red: 110, blue: 100 } } },
  { n: '하늘의 사냥꾼', k: 'kill', t: 'skyhk', c: 20, d: '스카이 브리지의 스카이 랩터 처치', r: { xp: 2700000, gear: { id: 'ring12', g: 0 } } },
  { n: '흩날리는 불티', k: 'kill', t: 'emberw', c: 15, d: '스파크 고스트 처치', r: { xp: 3000000, items: { sa: 3 } } },
  { n: '떠도는 섬의 거인', k: 'kill', t: 'skygol', c: 15, d: '스카이 골렘 처치', r: { xp: 3300000, items: { sw: 3 } } },
  { n: '첫 불의 수호자', k: 'kill', t: 'flamek', c: 15, d: '플레임 쓰론의 플레임 나이트 처치', r: { xp: 3600000, gear: { id: 'flamep', g: 1 } } },
  { n: '꺼지지 않는 기도', k: 'kill', t: 'pyrem', c: 15, d: '플레임 프리스트 처치', r: { xp: 3900000, items: { bsw: 2, bsa: 2 } } },
  { n: '첫 불꽃', k: 'kill', t: 'ashara', c: 1, d: '플레임 쓰론의 퍼스트 플레임 아샤라 처치', r: { xp: 5800000, gear: { id: 'flameb', g: 2 } } },
  // ---- 47 11장 불씨의 정원 (3부 2막)
  { n: '식지 않은 불씨', k: 'level', c: 120, d: '아샤라가 남긴 불씨가 옥좌 동쪽의 문을 비춘다. 레벨 120 달성 (아샤라 공터 동쪽 포털 "버닝 가든으로")', r: { items: { red: 120, blue: 110 } } },
  { n: '떠도는 불씨', k: 'kill', t: 'embrg', c: 20, d: '버닝 가든의 버닝 스피릿 처치', r: { xp: 3300000, gear: { id: 'ring13', g: 0 } } },
  { n: '새벽을 기다린 넋', k: 'kill', t: 'dawnw', c: 15, d: '오로라 고스트 처치', r: { xp: 3650000, items: { sa: 3 } } },
  { n: '재 속의 뿌리', k: 'kill', t: 'ashtr', c: 15, d: '버닝 트렌트 처치', r: { xp: 4000000, items: { sw: 3 } } },
  { n: '대성당의 문지기', k: 'kill', t: 'dawnk', c: 15, d: '오로라 캐시드럴의 오로라 팔라딘 처치', r: { xp: 4400000, gear: { id: 'dawnp', g: 1 } } },
  { n: '끝나지 않는 성가', k: 'kill', t: 'choir', c: 15, d: '홀리 콰이어 처치', r: { xp: 4800000, items: { bsw: 2, bsa: 2 } } },
  { n: '오로라 세인트', k: 'kill', t: 'riel', c: 1, d: '오로라 캐시드럴의 오로라 세인트 리엘 처치', r: { xp: 7000000, gear: { id: 'dawnb', g: 2 } } },
  // ---- 48 12장 빛바랜 성벽 길 (3부 2막 마지막 장)
  { n: '처음 울린 종', k: 'level', c: 130, d: '리엘이 흩어진 뒤 대성당의 종소리가 동쪽 성벽 길을 깨운다. 레벨 130 달성 (리엘 공터 동쪽 포털 "선라이트 월로")', r: { items: { red: 130, blue: 120 } } },
  { n: '빛에 홀린 날개', k: 'kill', t: 'lightb', c: 20, d: '선라이트 월의 라이트 배트 처치', r: { xp: 4000000, gear: { id: 'ring14', g: 0 } } },
  { n: '햇살 속의 넋', k: 'kill', t: 'sunw', c: 15, d: '선라이트 고스트 처치', r: { xp: 4400000, items: { sa: 3 } } },
  { n: '무너지지 않는 벽', k: 'kill', t: 'brgol', c: 15, d: '브릭 골렘 처치', r: { xp: 4800000, items: { sw: 3 } } },
  { n: '왕좌의 근위대', k: 'kill', t: 'dawng', c: 15, d: '선라이즈 쓰론의 선라이즈 가드 처치', r: { xp: 5300000, gear: { id: 'sunp', g: 1 } } },
  { n: '태양을 부르는 노래', k: 'kill', t: 'sunpr', c: 15, d: '솔라 프리스트 처치', r: { xp: 5800000, items: { bsw: 2, bsa: 2 } } },
  { n: '선라이즈 로드', k: 'kill', t: 'solen', c: 1, d: '선라이즈 쓰론의 선라이즈 로드 솔렌 처치', r: { xp: 8400000, gear: { id: 'sunb', g: 2 } } },
  // ---- 58 13장 빛고리 고원 (4부 1막)
  { n: '이름 없는 고리', k: 'level', c: 140, d: '솔렌의 왕좌에 남은 작은 빛의 고리가 북쪽 고원을 가리킨다. 레벨 140 달성 (솔렌 공터 동쪽 포털 "헤일로 힐로")', r: { items: { red: 140, blue: 130 } } },
  { n: '고원을 떠도는 빛', k: 'kill', t: 'halow', c: 20, d: '헤일로 힐의 헤일로 스피릿 처치', r: { xp: 4500000, gear: { id: 'ring15', g: 0 } } },
  { n: '안개 속의 목소리', k: 'kill', t: 'mistw', c: 15, d: '미스트 고스트 처치', r: { xp: 4900000, items: { sa: 3 } } },
  { n: '왕관 모양 바위', k: 'kill', t: 'crgol', c: 15, d: '헤일로 골렘 처치', r: { xp: 5400000, items: { sw: 3 } } },
  { n: '성소의 문지기', k: 'kill', t: 'halok', c: 15, d: '헤일로 생텀의 헤일로 나이트 처치', r: { xp: 5900000, gear: { id: 'haloa', g: 1 } } },
  { n: '고리가 본 미래', k: 'kill', t: 'halopr', c: 15, d: '헤일로 오라클 처치', r: { xp: 6500000, items: { bsw: 2, bsa: 2 } } },
  { n: '헤일로 가디언', k: 'kill', t: 'seraph', c: 1, d: '헤일로 생텀의 헤일로 가디언 세라핀 처치', r: { xp: 9400000, gear: { id: 'halob', g: 2 } } },
  // ---- 60 14장 운해의 계단 (4부 1막 마지막)
  { n: '고리의 실', k: 'level', c: 150, d: '세라핀이 사라진 자리에 남은 빛의 실이 구름 위로 이어진다. 레벨 150 달성 (세라핀 공터 동쪽 포털 "클라우드 웨이로")', r: { items: { red: 150, blue: 140 } } },
  { n: '구름을 가르는 날개', k: 'kill', t: 'cloudw', c: 20, d: '클라우드 웨이의 클라우드 윙 처치', r: { xp: 5000000, gear: { id: 'ring16', g: 0 } } },
  { n: '끊어진 고리들', k: 'kill', t: 'ringw', c: 15, d: '링 고스트 처치', r: { xp: 5400000, items: { sa: 3 } } },
  { n: '구름 속의 바위', k: 'kill', t: 'clgol', c: 15, d: '클라우드 골렘 처치', r: { xp: 5900000, items: { sw: 3 } } },
  { n: '정점을 지키는 칼', k: 'kill', t: 'apexk', c: 15, d: '에이펙스 링의 에이펙스 나이트 처치', r: { xp: 6500000, gear: { id: 'noeraa', g: 1 } } },
  { n: '고리를 짜는 손', k: 'kill', t: 'weaver', c: 15, d: '링 위버 처치', r: { xp: 7200000, items: { bsw: 2, bsa: 2 } } },
  { n: '링 메이커', k: 'kill', t: 'noera', c: 1, d: '에이펙스 링의 링 메이커 노에라 처치', r: { xp: 10400000, gear: { id: 'noerab', g: 2 } } },
  // ---- 74 15장 떠도는 하늘섬 (4부 2막 시작)
  { n: '구름 너머의 땅', k: 'level', c: 160, d: '노에라의 실이 풀린 하늘 끝에 떠도는 섬들이 보인다. 레벨 160 달성 (노에라 공터 동쪽 포털 "플로팅 아일랜드로")', r: { items: { red: 160, blue: 150 } } },
  { n: '섬을 지키는 매', k: 'kill', t: 'isleh', c: 20, d: '플로팅 아일랜드의 아일랜드 호크 처치', r: { xp: 5600000, gear: { id: 'ring17', g: 0 } } },
  { n: '길 잃은 빛', k: 'kill', t: 'driftw', c: 15, d: '원더링 고스트 처치', r: { xp: 6050000, items: { sa: 3 } } },
  { n: '섬을 붙든 뿌리', k: 'kill', t: 'islgol', c: 15, d: '아일랜드 골렘 처치', r: { xp: 6600000, items: { sw: 3 } } },
  { n: '닫힌 관문', k: 'kill', t: 'gatek', c: 15, d: '그랜드 게이트의 게이트 나이트 처치', r: { xp: 7300000, gear: { id: 'isera', g: 1 } } },
  { n: '먼 땅을 본 눈', k: 'kill', t: 'farsr', c: 15, d: '게이트 오라클 처치', r: { xp: 8050000, items: { bsw: 2, bsa: 2 } } },
  { n: '게이트 키퍼', k: 'kill', t: 'iseren', c: 1, d: '그랜드 게이트의 게이트 키퍼 이세른 처치', r: { xp: 11650000, gear: { id: 'iserb', g: 2 } } },
  // ---- 76 16장 잿빛 왕관의 들 (4부 2막 끝)
  { n: '관문 너머의 바람', k: 'level', c: 170, d: '이세른이 지키던 관문 너머, 잿빛 들판이 끝없이 펼쳐진다. 레벨 170 달성 (이세른 공터 동쪽 포털 "크라운 필드로")', r: { items: { red: 170, blue: 160 } } },
  { n: '들을 나는 까마귀', k: 'kill', t: 'ashcr', c: 20, d: '크라운 필드의 더스트 크로우 처치', r: { xp: 6270000, gear: { id: 'ring18', g: 0 } } },
  { n: '남은 그림자', k: 'kill', t: 'crownw', c: 15, d: '크라운 섀도우 처치', r: { xp: 6780000, items: { sa: 3 } } },
  { n: '재로 된 거인', k: 'kill', t: 'ashgnt', c: 15, d: '더스트 자이언트 처치', r: { xp: 7390000, items: { sw: 3 } } },
  { n: '무덤을 지키는 자', k: 'kill', t: 'kaigd', c: 15, d: '로열 툼의 로열 가드 처치', r: { xp: 8180000, gear: { id: 'kaira', g: 1 } } },
  { n: '재에 적힌 이름', k: 'kill', t: 'ashsg', c: 15, d: '로열 세이지 처치', r: { xp: 9020000, items: { bsw: 2, bsa: 2 } } },
  { n: '첫 왕관', k: 'kill', t: 'kairen', c: 1, d: '로열 툼의 퍼스트 킹 카이렌 처치', r: { xp: 13050000, gear: { id: 'kairb', g: 2 } } },
  // ---- 82 17장 잿풀 골짜기 (5부 1막 시작)
  { n: '재 아래의 풀', k: 'level', c: 180, d: '카이렌이 잠든 무덤 아래, 재를 뚫고 푸른 풀이 돋은 골짜기가 열린다. 5부 1막 「뿌리」 시작. 레벨 180 달성 (카이렌 공터 동쪽 포털 "그린 밸리로")', r: { items: { red: 180, blue: 170 } } },
  { n: '풀잎 위의 날개', k: 'kill', t: 'sprtw', c: 20, d: '그린 밸리의 버터플라이 스피릿 처치', r: { xp: 7020000, gear: { id: 'ring19', g: 0 } } },
  { n: '뿌리에 붙은 그림자', k: 'kill', t: 'rootw', c: 15, d: '루트 섀도우 처치', r: { xp: 7590000, items: { sa: 3 } } },
  { n: '이끼 덮인 걸음', k: 'kill', t: 'mossg', c: 15, d: '밸리 자이언트 처치', r: { xp: 8280000, items: { sw: 3 } } },
  { n: '굴을 지키는 기사', k: 'kill', t: 'rootk', c: 15, d: '루트 케이브의 루트 나이트 처치', r: { xp: 9160000, gear: { id: 'veya', g: 1 } } },
  { n: '씨앗의 말', k: 'kill', t: 'seedp', c: 15, d: '루트 세이지 처치', r: { xp: 10100000, items: { bsw: 2, bsa: 2 } } },
  { n: '첫 뿌리', k: 'kill', t: 'veyra', c: 1, d: '루트 케이브의 루트 마더 베이라 처치', r: { xp: 14620000, gear: { id: 'veyb', g: 2 } } },
  // ---- 90 18장 첫 잎의 숲 (5부 2막·엔딩)
  { n: '처음 펼친 잎', k: 'level', c: 190, d: '베이라가 잠든 굴 너머, 처음 돋은 잎들이 숲을 이룬다. 5부 2막 「첫 잎」 시작. 레벨 190 달성 (베이라 공터 동쪽 포털 "리프 포레스트로")', r: { items: { red: 190, blue: 180 } } },
  { n: '잎 사이의 날개', k: 'kill', t: 'leafw', c: 20, d: '리프 포레스트의 리프 스피릿 처치', r: { xp: 7860000, gear: { id: 'ring20', g: 0 } } },
  { n: '가시 아래 그림자', k: 'kill', t: 'thornw', c: 15, d: '쏜 섀도우 처치', r: { xp: 8500000, items: { sa: 3 } } },
  { n: '껍질 속 걸음', k: 'kill', t: 'barkg', c: 15, d: '우드 자이언트 처치', r: { xp: 9270000, items: { sw: 3 } } },
  { n: '제단을 지키는 기사', k: 'kill', t: 'seedk', c: 15, d: '시드 슈라인의 시드 나이트 처치', r: { xp: 10260000, gear: { id: 'orwa', g: 1 } } },
  { n: '잎으로 엮은 기도', k: 'kill', t: 'leafpr', c: 15, d: '리프 프리스트 처치', r: { xp: 11310000, items: { bsw: 2, bsa: 2 } } },
  { n: '첫 씨앗', k: 'kill', t: 'orwin', c: 1, d: '시드 슈라인의 시드 킹 오르윈 처치', r: { xp: 16370000, gear: { id: 'orwb', g: 2 } } },
  // ---- 98 19장 바람 잎 고원 (6부 1막)
  { n: '바람이 부는 곳', k: 'level', c: 200, d: '오르윈이 잠든 뒤, 첫 잎이 바람을 타고 제단 너머 고원으로 날아간다. 6부 「바람」 1막 시작. 레벨 200 달성 (오르윈 공터 동쪽 포털 "윈드 하이랜드로")', r: { items: { red: 200, blue: 190 } } },
  { n: '바람깃 사이로', k: 'kill', t: 'windw', c: 20, d: '윈드 하이랜드의 윈드 스피릿 처치', r: { xp: 8800000, gear: { id: 'ring21', g: 0 } } },
  { n: '돌개바람 속 그림자', k: 'kill', t: 'galew', c: 15, d: '게일 섀도우 처치', r: { xp: 9520000, items: { sa: 3 } } },
  { n: '절벽을 걷는 거인', k: 'kill', t: 'cliffg', c: 15, d: '클리프 자이언트 처치', r: { xp: 10380000, items: { sw: 3 } } },
  { n: '탑을 지키는 기사', k: 'kill', t: 'windk', c: 15, d: '윈드 타워의 윈드 나이트 처치', r: { xp: 11490000, gear: { id: 'eila', g: 1 } } },
  { n: '바람을 부르는 노래', k: 'kill', t: 'windpr', c: 15, d: '윈드 프리스트 처치', r: { xp: 12670000, items: { bsw: 2, bsa: 2 } } },
  { n: '첫 바람', k: 'kill', t: 'eil', c: 1, d: '윈드 타워의 윈드 윙 에일 처치', r: { xp: 18330000, gear: { id: 'eilb', g: 2 } } },
  // ---- 107 20장 구름 바람 협곡 (6부 2막)
  { n: '폭풍이 이는 곳', k: 'level', c: 210, d: '에일이 흩어진 자리에서 바람이 모여 먹구름이 된다. 6부 「바람」 2막 시작. 레벨 210 달성 (에일 공터 동쪽 포털 "사이클론 캐니언으로")', r: { items: { red: 210, blue: 200 } } },
  { n: '폭풍 깃 사이로', k: 'kill', t: 'stormw', c: 20, d: '사이클론 캐니언의 사이클론 스피릿 처치', r: { xp: 9680000, gear: { id: 'ring22', g: 0 } } },
  { n: '소나기 속 그림자', k: 'kill', t: 'squallw', c: 15, d: '레인 섀도우 처치', r: { xp: 10470000, items: { sa: 3 } } },
  { n: '협곡을 막는 거인', k: 'kill', t: 'canyg', c: 15, d: '캐니언 자이언트 처치', r: { xp: 11420000, items: { sw: 3 } } },
  { n: '둥지를 지키는 기사', k: 'kill', t: 'gustk', c: 15, d: '사이클론 네스트의 사이클론 나이트 처치', r: { xp: 12640000, gear: { id: 'tesa', g: 1 } } },
  { n: '돌풍을 엮는 노래', k: 'kill', t: 'gustpr', c: 15, d: '사이클론 프리스트 처치', r: { xp: 13940000, items: { bsw: 2, bsa: 2 } } },
  { n: '첫 폭풍', k: 'kill', t: 'tesra', c: 1, d: '사이클론 네스트의 사이클론 아이 테스라 처치', r: { xp: 20160000, gear: { id: 'tesb', g: 2 } } },
  // ---- 115 21장 번개 구름 고개 (6부 3막)
  { n: '천둥이 우는 곳', k: 'level', c: 220, d: '테스라가 걷힌 하늘 끝에서 첫 천둥이 울린다. 6부 「바람」 3막 시작. 레벨 220 달성 (테스라 공터 동쪽 포털 "썬더 피크로")', r: { items: { red: 220, blue: 210 } } },
  { n: '번개 깃 사이로', k: 'kill', t: 'sparkw', c: 20, d: '썬더 피크의 썬더 스피릿 처치', r: { xp: 10650000, gear: { id: 'ring23', g: 0 } } },
  { n: '천둥 속 그림자', k: 'kill', t: 'thunsh', c: 15, d: '썬더 섀도우 처치', r: { xp: 11520000, items: { sa: 3 } } },
  { n: '고개를 막는 거인', k: 'kill', t: 'passg', c: 15, d: '마운틴 자이언트 처치', r: { xp: 12560000, items: { sw: 3 } } },
  { n: '제단을 지키는 기사', k: 'kill', t: 'thunk', c: 15, d: '썬더 슈라인의 썬더 나이트 처치', r: { xp: 13900000, gear: { id: 'urvp', g: 1 } } },
  { n: '천둥을 부르는 노래', k: 'kill', t: 'thunpr', c: 15, d: '썬더 프리스트 처치', r: { xp: 15330000, items: { bsw: 2, bsa: 2 } } },
  { n: '첫 천둥', k: 'kill', t: 'urva', c: 1, d: '썬더 슈라인의 썬더 보이스 우르바 처치', r: { xp: 22180000, gear: { id: 'urvb', g: 2 } } },
  // ---- 122 22장 맑은 하늘 들판 (6부 4막, 엔딩)
  { n: '하늘이 열리는 곳', k: 'level', c: 230, d: '우르바의 마지막 천둥이 그치자 비 갠 하늘 끝에 길이 열린다. 6부 「바람」 마지막 막. 레벨 230 달성 (우르바 공터 동쪽 포털 "헤븐 메도우로")', r: { items: { red: 230, blue: 220 } } },
  { n: '하늘 깃 사이로', k: 'kill', t: 'skyw', c: 20, d: '헤븐 메도우의 헤븐 스피릿 처치', r: { xp: 11720000, gear: { id: 'ring24', g: 0 } } },
  { n: '갠 하늘 속 그림자', k: 'kill', t: 'clrsh', c: 15, d: '헤븐 섀도우 처치', r: { xp: 12670000, items: { sa: 3 } } },
  { n: '들판을 막는 거인', k: 'kill', t: 'meadg', c: 15, d: '메도우 자이언트 처치', r: { xp: 13820000, items: { sw: 3 } } },
  { n: '왕좌를 지키는 기사', k: 'kill', t: 'skyk', c: 15, d: '헤븐 쓰론의 헤븐 나이트 처치', r: { xp: 15290000, gear: { id: 'arvp', g: 1 } } },
  { n: '하늘을 여는 노래', k: 'kill', t: 'skypr', c: 15, d: '헤븐 프리스트 처치', r: { xp: 16860000, items: { bsw: 2, bsa: 2 } } },
  { n: '첫 하늘', k: 'kill', t: 'arven', c: 1, d: '헤븐 쓰론의 헤븐 브레스 아르벤 처치', r: { xp: 24400000, gear: { id: 'arvb', g: 2 } } },
  // ---- 198 23장 노을 갈대 벌판 (7부 「밤」 1막)
  { n: '처음 기우는 해', k: 'level', c: 240, d: '아르벤이 떠난 하늘에서 해가 처음으로 기운다. 왕좌 동쪽 갈대밭에 누군가 등불을 켜 두었다. 7부 「밤」 1막. 레벨 240 달성 (아르벤 왕좌 동쪽 포털 "선셋 필드로")', r: { items: { red: 240, blue: 230 } } },
  { n: '갈대 사이 붉은 꼬리', k: 'kill', t: 'duskf', c: 20, d: '선셋 필드의 선셋 폭스 처치', r: { xp: 12890000, gear: { id: 'ring25', g: 0 } } },
  { n: '등불을 삼킨 나방', k: 'kill', t: 'lanmo', c: 15, d: '랜턴 윙 처치', r: { xp: 13940000, items: { sa: 3 } } },
  { n: '걸어다니는 언덕', k: 'kill', t: 'reedg', c: 15, d: '선셋 자이언트 처치', r: { xp: 15200000, items: { sw: 3 } } },
  { n: '꺼지지 않는 파수', k: 'kill', t: 'lantk', c: 15, d: '랜턴 홀의 랜턴 나이트 처치', r: { xp: 16820000, gear: { id: 'hesa', g: 1 } } },
  { n: '밤을 미루는 기도', k: 'kill', t: 'lantp', c: 15, d: '랜턴 프리스트 처치', r: { xp: 18550000, items: { bsw: 2, bsa: 2 } } },
  { n: '첫 노을', k: 'kill', t: 'hesrin', c: 1, d: '랜턴 홀의 선셋 랜턴 헤스린 처치', r: { xp: 26840000, gear: { id: 'hesb', g: 2 } } },
  // ---- 253 7부 「밤」 2막: 해가 가려진 땅. add 는 253 에 끼워 넣은 것 — 옛 저장의 번호는 progress.ts fixQuest 가 옮김
  { n: '등불을 건네받다', k: 'talk', c: 1, d: '마을로 돌아가 머천트 휴고와 대화', r: { min: 3, items: { red: 100, blue: 100 } }, add: true, say: [['머천트 휴고', '헤스린이 남긴 등불이라고? 며칠 전 똑같은 걸 든 아이가 다녀갔네. 이름이 이벤이랬지.'], ['랜턴 키퍼 이벤', '그 등불, 끄지 않고 들고 와 줬구나. 갈대밭에 불을 켠 건 나야. 해가 다시는 뜨지 않을 것 같았거든.'], ['랜턴 키퍼 이벤', '밤을 훔친 넷이 있어. 하나는 해를 가렸고, 하나는 빛을 쪼갰고, 하나는 별을 모았고, 하나는 시간을 멈췄지.']] },
  { n: '돌아온 여우 떼', k: 'kill', t: 'duskf', c: 25, d: '선셋 필드의 선셋 폭스 처치', r: { min: 3, items: { sa: 3 } }, add: true },
  { n: '주인을 잃은 파수', k: 'kill', t: 'lantk', c: 25, d: '랜턴 홀의 랜턴 나이트 처치', r: { min: 3, items: { sw: 3 } }, add: true, say: [['랜턴 키퍼 이벤', '파수들은 아직도 헤스린을 기다려. 해가 지면 등불을 켜라, 그 말만 믿고 있거든.'], ['랜턴 키퍼 이벤', '이제 갈 곳은 하나야. 해를 가린 검은 그림자, 자르베스의 땅.']] },
  { n: '가려진 해', k: 'kill', t: 'eclman', c: 20, d: '이클립스 웨이스트의 이클립스 맨티스 처치', r: { xp: 30000000, items: { bsw: 2, bsa: 2 } } },
  { n: '그림자를 먹는 비석', k: 'kill', t: 'eclmon', c: 15, d: '이클립스 웨이스트의 이클립스 모노리스 처치', r: { min: 4, items: { bsw: 2, bsa: 2 } }, add: true, say: [['랜턴 키퍼 이벤', '저 비석들이 해를 묶고 있어. 하나 넘어질 때마다 손등이 조금 따뜻해져.']] },
  { n: '검은 태양의 폭군', k: 'kill', t: 'zarveth', c: 1, d: '둠 타이런트 자르베스 처치', r: { xp: 42000000, gear: { id: 'crmr', g: 1 } }, say: [['둠 타이런트 자르베스', '해를 가린 것은 내가 아니다. 나는 그저… 눈이 부셨을 뿐이다.'], ['랜턴 키퍼 이벤', '해가 반쯤 나왔어! 그런데 빛이 이상해. 일곱 갈래로 찢어져 협곡으로 흘러가잖아.']] },
  { n: '반만 뜬 해', k: 'level', c: 270, d: '해는 떠올랐지만 낮은 돌아오지 않는다. 7부 「밤」 3막. 레벨 270 달성', r: { items: { red: 250, blue: 240 } }, add: true },
  { n: '황무지에 남은 낫', k: 'kill', t: 'eclman', c: 40, d: '이클립스 웨이스트의 이클립스 맨티스 처치', r: { min: 5, items: { sw: 4 } }, add: true },
  // ---- 7부 3막: 쪼개진 빛
  { n: '일곱 빛깔 거미줄', k: 'kill', t: 'prispi', c: 20, d: '프리즘 캐니언의 프리즘 스파이더 처치', r: { xp: 33000000, items: { bsw: 2, bsa: 2 } } },
  { n: '빛을 삼킨 종', k: 'kill', t: 'prijel', c: 15, d: '프리즘 캐니언의 프리즘 메두사 처치', r: { min: 4, items: { bsw: 2, bsa: 2 } }, add: true, say: [['랜턴 키퍼 이벤', '메두사가 삼킨 건 노란빛이야. 내 등불 색이 돌아왔어. 봐, 이게 원래 색이야.']] },
  { n: '세 갈래 빛', k: 'kill', t: 'bazelas', c: 1, d: '프리즘 하이드라 바젤라스 처치', r: { xp: 46000000, gear: { id: 'crma', g: 1 } }, say: [['프리즘 하이드라 바젤라스', '하나를 베면 둘이 본다. 둘을 베면 넷이 본다. 빛은 원래 나눌수록 많아지는 것…'], ['랜턴 키퍼 이벤', '머리가 다시 자랄 거야. 그래도 지금은 빛이 한 줄로 이어졌어. 저 끝, 별들이 모인 성채까지.']] },
  { n: '색이 돌아온 들', k: 'level', c: 300, d: '갈대밭에 색이 돌아왔다. 이벤이 등불을 하나 더 켰다. 레벨 300 달성', r: { items: { bsw: 3, bsa: 3 } }, add: true },
  { n: '끊어진 거미줄', k: 'kill', t: 'prispi', c: 45, d: '프리즘 캐니언의 프리즘 스파이더 처치', r: { min: 5, items: { sa: 4 } }, add: true },
  { n: '다시 자란 머리', k: 'kill', t: 'bazelas', c: 1, d: '프리즘 하이드라 바젤라스 처치', r: { min: 5, items: { bsw: 3, bsa: 3 } }, add: true, say: [['프리즘 하이드라 바젤라스', '또 너로구나. 네 등불은… 나눌수록 줄어들지 않는군.'], ['랜턴 키퍼 이벤', '그래, 불은 나눠 줘도 줄지 않아. 헤스린이 가르쳐 준 거야. 헤스린은 내 언니였거든.']] },
  // ---- 7부 4막: 별을 모은 황제
  { n: '별이 없는 밤', k: 'level', c: 340, d: '밤하늘에 별이 하나도 없다. 모두 한곳으로 불려 갔다. 7부 「밤」 4막. 레벨 340 달성', r: { items: { red: 300, blue: 280 } }, add: true },
  { n: '별의 기병대', k: 'kill', t: 'stecen', c: 20, d: '스텔라 시타델의 스텔라 센타우르 처치', r: { xp: 36000000, items: { bsw: 3, bsa: 3 } } },
  { n: '하늘을 세는 눈', k: 'kill', t: 'steobs', c: 20, d: '스텔라 시타델의 스텔라 옵저버 처치', r: { min: 4, items: { bsw: 3, bsa: 3 } }, add: true, say: [['랜턴 키퍼 이벤', '옵저버는 별을 세고 있었어. 하나라도 빠지면 황제가 화를 낸대. 그래서 별들이 움직이지 못했던 거야.']] },
  { n: '별을 거느린 황제', k: 'kill', t: 'ordion', c: 1, d: '스텔라 엠퍼러 오르디온 처치', r: { xp: 50000000, gear: { id: 'crmb', g: 2 } }, say: [['스텔라 엠퍼러 오르디온', '별은 흩어져 있으면 아무도 올려다보지 않는다. 나는 그들에게 이름을 준 것이다.'], ['랜턴 키퍼 이벤', '별들이 제자리로 돌아가! …그런데 왜 새벽이 안 오지? 해도, 빛도, 별도 다 돌려받았는데.']] },
  { n: '오지 않는 새벽', k: 'level', c: 380, d: '며칠째 같은 시각이다. 마을의 종이 자정에서 움직이지 않는다. 레벨 380 달성', r: { items: { bsw: 4, bsa: 4 } }, add: true },
  { n: '제자리를 도는 기병', k: 'kill', t: 'stecen', c: 50, d: '스텔라 시타델의 스텔라 센타우르 처치', r: { min: 5, items: { sw: 5 } }, add: true },
  { n: '메아리치는 비석', k: 'kill', t: 'eclmon', c: 40, d: '이클립스 웨이스트의 이클립스 모노리스 처치', r: { min: 5, items: { sa: 5 } }, add: true, say: [['랜턴 키퍼 이벤', '비석에서 똑같은 종소리가 나. 열두 번. 어제도, 그제도 열두 번이었어.']] },
  { n: '열두 번째 종', k: 'level', c: 430, d: '종소리는 늘 열두 번에서 멈춘다. 누군가 다음 시각을 막고 있다. 레벨 430 달성', r: { items: { red: 350, blue: 330 } }, add: true },
  { n: '폭군의 고백', k: 'kill', t: 'zarveth', c: 1, d: '둠 타이런트 자르베스 처치', r: { min: 6, items: { bsw: 4, bsa: 4 } }, add: true, say: [['둠 타이런트 자르베스', '또 왔구나. 그렇다면 들어라. 우리 넷은 훔친 것이 아니다. 맡아 둔 것이다.'], ['둠 타이런트 자르베스', '시간의 파수꾼이 말했다. 아침이 오면 왕관이 다시 만들어진다고. 그러니 아침을 숨기라고.']] },
  { n: '일곱 색 그물', k: 'kill', t: 'prijel', c: 45, d: '프리즘 캐니언의 프리즘 메두사 처치', r: { min: 5, items: { sw: 5 } }, add: true },
  { n: '아침을 두려워한 넷', k: 'level', c: 480, d: '넷은 아침을 막은 것이 아니라 왕관을 막고 있었다. 이벤은 한참 말이 없었다. 레벨 480 달성', r: { items: { bsw: 4, bsa: 4 } }, add: true, say: [['랜턴 키퍼 이벤', '그럼 언니는… 알고 있었던 거야. 해가 지는 걸 붙잡은 게 아니라, 왕관이 돌아오는 걸 붙잡은 거였어.']] },
  { n: '황제의 부탁', k: 'kill', t: 'ordion', c: 1, d: '스텔라 엠퍼러 오르디온 처치', r: { min: 6, items: { bsw: 4, bsa: 4 } }, add: true, say: [['스텔라 엠퍼러 오르디온', '왕관은 누군가 원할 때 만들어진다. 그대는 그것을 원하는가?'], ['스텔라 엠퍼러 오르디온', '…아니라고 답하는 얼굴이군. 그렇다면 시계의 문을 열어 주겠다. 별이 여섯 번 더 떨어지면 오라.']] },
  { n: '떨어지는 별 아래', k: 'kill', t: 'stecen', c: 60, d: '스텔라 시타델의 스텔라 센타우르 처치', r: { min: 6, items: { sa: 5 } }, add: true },
  { n: '별이 가리키는 문', k: 'level', c: 540, d: '별들이 한 줄로 늘어서 동쪽 끝을 가리킨다. 그곳에 멈춘 시계탑이 있다. 레벨 540 달성', r: { items: { red: 400, blue: 380 } }, add: true },
  { n: '별의 마지막 눈', k: 'kill', t: 'steobs', c: 50, d: '스텔라 시타델의 스텔라 옵저버 처치', r: { min: 6, items: { bsw: 4, bsa: 4 } }, add: true, say: [['랜턴 키퍼 이벤', '나도 같이 갈게. 등불이 있어야 시계 속을 볼 수 있을 테니까.']] },
  // ---- 7부 5막: 멈춘 시계 (크로노 루인스, Lv 600 부터)
  { n: '멈춘 시계의 문', k: 'level', c: 600, d: '레벨 600 달성', r: { xp: 60000000, items: { bsw: 3, bsa: 3 } } },
  { n: '태엽 벌레', k: 'kill', t: 'chrscb', c: 20, d: '크로노 루인스의 기어 스캐럽 처치', r: { xp: 90000000, items: { bsw: 4, bsa: 4 } } },
  { n: '거꾸로 흐르는 모래', k: 'kill', t: 'chrgls', c: 20, d: '크로노 루인스의 아워글래스 스펙터 처치', r: { min: 5, items: { bsw: 4, bsa: 4 } }, add: true, say: [['랜턴 키퍼 이벤', '모래가 위로 올라가. 여기서는 어제가 자꾸 다시 와. …언니 목소리도 들려.']] },
  { n: '시간의 파수꾼', k: 'kill', t: 'chronov', c: 1, d: '에온 키퍼 크로노바스 처치', r: { xp: 140000000, gear: { id: 'csmr', g: 2 } }, say: [['에온 키퍼 크로노바스', '처음으로 초침이 움직였구나. 그러나 아침은 셋을 더 세어야 온다.'], ['에온 키퍼 크로노바스', '왕관을 쓴 자들은 모두 아침에 태어났다. 나는 그 아침을 한 번도 보고 싶지 않았다.']] },
  { n: '녹슨 거인의 길', k: 'kill', t: 'chrcol', c: 25, d: '크로노 루인스의 브론즈 콜로서스 처치', r: { min: 5, items: { sw: 6 } }, add: true },
  { n: '한 시', k: 'level', c: 640, d: '종이 한 번 울린다. 열두 번 다음에 처음 듣는 소리다. 레벨 640 달성', r: { items: { bsw: 5, bsa: 5 } }, add: true, say: [['스토어키퍼 오스윈', '종이… 한 번 울렸소? 이보게들, 한 시일세! 한 시야!']] },
  { n: '두 시', k: 'kill', t: 'chrgls', c: 50, d: '크로노 루인스의 아워글래스 스펙터 처치', r: { min: 6, items: { sa: 6 } }, add: true },
  { n: '세 시', k: 'kill', t: 'chrcol', c: 45, d: '크로노 루인스의 브론즈 콜로서스 처치', r: { min: 6, items: { sw: 6 } }, add: true, say: [['랜턴 키퍼 이벤', '세 번 다 셌어. 이제 시계 바늘을 놓아주기만 하면 돼. 무섭지 않아. 등불이 있으니까.']] },
  { n: '동트기 바로 앞', k: 'level', c: 680, d: '하늘 끝이 아주 조금 밝아진다. 가장 어두운 때다. 레벨 680 달성', r: { items: { red: 500, blue: 480 } }, add: true },
  { n: '첫 아침', k: 'kill', t: 'chronov', c: 1, d: '에온 키퍼 크로노바스 처치', r: { min: 10, items: { bsw: 6, bsa: 6 } }, add: true, end: 'end9' },
  // ---- 256 8부 1막: 깨어난 뼈 (드래곤 본야드, Lv 700 부터)
  { n: '아침이 비춘 골짜기', k: 'level', c: 700, d: '해가 뜨자 동쪽 끝에 하얀 산줄기가 드러났다. 레벨 700 달성', r: { min: 6, items: { bsw: 6, bsa: 6 } }, say: [['랜턴 키퍼 이벤', '산인 줄 알았어. 그런데 가까이 가니까 갈비뼈였어. 한 마리의.'], ['랜턴 키퍼 이벤', '아침이 오면 다 끝나는 줄 알았는데… 빛이 닿은 뼈들이 일어나고 있어.']], add: true },
  { n: '뼈의 발소리', k: 'kill', t: 'drkrap', c: 25, d: '드래곤 본야드의 본 랩터 처치', r: { min: 6, items: { sw: 7 } }, add: true },
  { n: '혼을 삼킨 뱀', k: 'kill', t: 'drkvip', c: 25, d: '드래곤 본야드의 소울 바이퍼 처치', r: { min: 6, items: { sa: 7 } }, add: true },
  { n: '이빨을 심은 자리', k: 'kill', t: 'drktth', c: 25, d: '용의 이빨이 떨어진 자리마다 기사가 하나씩 섰다. 드래곤투스 나이트 처치', r: { min: 6, items: { bsw: 6, bsa: 6 } }, say: [['랜턴 키퍼 이벤', '저 기사들, 무덤을 지키는 게 아니야. 누가 못 나오게 지키는 거야.']], add: true },
  { n: '숨 없는 왕', k: 'kill', t: 'mordrx', c: 1, d: '드라코리치 모르디락스 처치', r: { min: 10, gear: { id: 'aeor', g: 2 } }, say: [['드라코리치 모르디락스', '누가 나를 깨웠나. 밤이 끝나지 않는 한 나는 잠들어 있기로 했다.'], ['드라코리치 모르디락스', '왕관을 처음 쓴 것은 사람이 아니다. 그대는 그것을 모르고 있었구나.']], add: true },
];

export interface MissionDef { id: string; n: string; c: number; r: Reward; lv?: number; ev?: string }   // lv: 28 이 레벨부터 보임. ev: 121 다른 미션과 같은 사건을 셈(없으면 id)
export const MISSIONS: MissionDef[] = [
  { id: 'kill', n: '몬스터 50마리 처치', c: 50, r: { gold: 300, items: { red: 5 } } },
  { id: 'skill', n: '스킬 30회 사용', c: 30, r: { items: { blue: 5 } } },
  { id: 'pot', n: '포션 10개 사용', c: 10, r: { items: { red: 10 } } },
  { id: 'quest', n: '퀘스트 2개 완료', c: 2, r: { items: { sw: 1 } } },
  { id: 'enchant', n: '강화 1회 시도', c: 1, r: { gold: 200 } },
  // ---- 28 일일 미션 확장: 도전 콘텐츠 연결
  { id: 'tower', n: '엠버 타워 1층 돌파', c: 1, r: { gold: 1500, items: { sa: 1 } }, lv: 15 },
  { id: 'rift', n: '엠버 리프트 1회 도전', c: 1, r: { items: { sw: 1, haste: 1 } }, lv: 15 },
  { id: 'bounty', n: '토벌 의뢰 2개 완료', c: 2, r: { gold: 3000, items: { red: 20 } }, lv: 20 },
  { id: 'hard', n: '하드 모드 보스 1마리 처치', c: 1, r: { items: { bsa: 1 } }, lv: 27 },
  // ---- 85 새 콘텐츠 연결(다음 10개-8 5번): 봉화(68)·황혼(69)·레이드(39·78)
  { id: 'beacon', n: '봉화 보스 1마리 격파', c: 1, r: { gold: 20000, items: { sw: 1, sa: 1 } }, lv: 40 },
  { id: 'dusk', n: '더스크 필드에서 30마리 처치', c: 30, r: { gold: 15000, items: { red: 30 } }, lv: 40 },
  { id: 'raid', n: '레이드 보스 1회 격파', c: 1, r: { items: { bsw: 1 } }, lv: 40 },
  // ---- 121 첨탑 오르기(다음 10개-12 8번): 하루에 첨탑 10층을 오름(1층 미션과 같은 "층 돌파" 사건을 셈)
  { id: 'climb', n: '엠버 타워 하루 10층 오르기', c: 10, r: { gold: 30000, items: { bsw: 1, bsa: 1 } }, lv: 60, ev: 'tower' },
];
// 출석 7일 주기
export const ATTEND: Reward[] = [
  { gold: 200 }, { items: { red: 10 } }, { items: { blue: 10 } }, { gold: 500 }, { items: { sa: 1 } }, { items: { ret: 5 } }, { items: { sw: 1 } },
];

// 업적: 평생 누적 기록 기준, 한 번만 받음
export type AchKey = 'kills' | 'lv' | 'boss' | 'maxE' | 'col' | 'q' | 'bestG' | 'dun' | 'lich' | 'tower' | 'towerT' | 'pet' | 'minE' | 'bty' | 'hard' | 'beacon' | 'dusk' | 'raid' | 'dexc' | 'lgd' | 'mimic' | 'fstar' | 'pedl';
export interface AchDef { id: string; n: string; k: AchKey; c: number; r: Reward }
/** 42 업적 단계: 받은 업적 수 c 이상이면 칭호 + 능력치(누적, 소량). 합계 공격 +3% · 방어 +3% · 체력 +3% (93 칭호 하나 추가) */
export const ACH_TIER: { c: number; t: string; atk?: number; def?: number; hp?: number }[] = [
  { c: 5, t: '풋내기 모험가', atk: .01 },
  { c: 10, t: '이름난 모험가', hp: .01 },
  { c: 15, t: '잿빛 기사단원', def: .01 },
  { c: 20, t: '왕국의 수호자', atk: .01 },
  { c: 28, t: '잿빛 영웅', hp: .02, def: .01 },
  { c: 35, t: '잿빛 왕관의 전설', atk: .01 },
  { c: 50, t: '첫 씨앗의 계승자', def: .01 },   // 93 (다음 10개-9 4번)
];
export const achTier = (n: number) => { const on = ACH_TIER.filter(x => n >= x.c), s = (k: 'atk' | 'def' | 'hp') => on.reduce((a, x) => a + (x[k] || 0), 0); return { t: on.at(-1)?.t || '', atk: s('atk'), def: s('def'), hp: s('hp'), next: ACH_TIER.find(x => n < x.c) }; };
/** 102 업적 창 분류 탭: 업적 종류(k)마다 하나. 'all' = 전체 */
export const ACH_CATS = [['all', '전체'], ['grow', '성장'], ['hunt', '사냥'], ['cont', '콘텐츠'], ['col', '수집']] as const;
export type AchCat = typeof ACH_CATS[number][0];
const ACH_CAT_OF: Record<AchKey, Exclude<AchCat, 'all'>> = { lv: 'grow', maxE: 'grow', minE: 'grow', q: 'grow', kills: 'hunt', boss: 'hunt', lich: 'hunt', dun: 'cont', tower: 'cont', towerT: 'cont', bty: 'cont', hard: 'cont', beacon: 'cont', dusk: 'cont', raid: 'cont', mimic: 'hunt', fstar: 'hunt', pedl: 'hunt', lgd: 'hunt', col: 'col', dexc: 'col', pet: 'col', bestG: 'col' };
export const achCat = (a: AchDef) => ACH_CAT_OF[a.k];
export const ACH: AchDef[] = [
  { id: 'k100', n: '사냥꾼 · 몬스터 100마리', k: 'kills', c: 100, r: { gold: 500, items: { red: 10 } } },
  { id: 'k1000', n: '학살자 · 몬스터 1,000마리', k: 'kills', c: 1000, r: { gold: 3000, items: { sw: 1 } } },
  { id: 'k5000', n: '전설의 사냥꾼 · 5,000마리', k: 'kills', c: 5000, r: { gold: 15000, items: { sw: 3, sa: 3 } } },
  { id: 'l10', n: '견습을 넘어 · Lv 10', k: 'lv', c: 10, r: { gold: 500, items: { blue: 10 } } },
  { id: 'l20', n: '숙련자 · Lv 20', k: 'lv', c: 20, r: { gold: 2500, items: { sa: 1 } } },
  { id: 'l30', n: '잿빛의 영웅 · Lv 30', k: 'lv', c: 30, r: { gold: 10000, items: { sw: 2, sa: 2 } } },
  { id: 'b1', n: '첫 보스 처치', k: 'boss', c: 1, r: { gold: 1000, items: { red: 20 } } },
  { id: 'b10', n: '보스 사냥꾼 · 10회', k: 'boss', c: 10, r: { gold: 6000, items: { sw: 2 } } },
  { id: 'lich', n: '애쉬 킹 모르반 처치', k: 'lich', c: 1, r: { gold: 10000, gear: { id: 'ember', g: 3 } } },
  { id: 'e7', n: '대장장이의 친구 · +7 강화', k: 'maxE', c: 7, r: { gold: 2000, items: { sw: 1 } } },
  { id: 'e9', n: '운명을 건 망치 · +9 강화', k: 'maxE', c: 9, r: { gold: 8000, items: { sw: 2, sa: 2 } } },
  { id: 'c5', n: '수집가 · 컬렉션 칸 5개', k: 'col', c: 5, r: { gold: 1000, items: { blue: 15 } } },
  { id: 'c15', n: '박물관장 · 컬렉션 칸 15개', k: 'col', c: 15, r: { gold: 5000, items: { sa: 2 } } },
  { id: 'q8', n: '심부름꾼 · 퀘스트 8개', k: 'q', c: 8, r: { gold: 1500, items: { ret: 5 } } },
  { id: 'g3', n: '빛나는 발견 · 영웅 등급 획득', k: 'bestG', c: 3, r: { gold: 3000 } },
  { id: 'g4', n: '전설을 손에 · 전설 등급 획득', k: 'bestG', c: 4, r: { gold: 10000, items: { sw: 2 } } },
  { id: 'dun', n: '심연으로 · 애쉬 던전 입장', k: 'dun', c: 1, r: { gold: 2000, items: { red: 20, blue: 10 } } },
  { id: 't10', n: '타워의 도전자 · 엠버 타워 10층', k: 'tower', c: 10, r: { gold: 3000, items: { sa: 1 } } },
  { id: 't30', n: '타워의 주인 · 엠버 타워 30층', k: 'tower', c: 30, r: { gold: 20000, items: { sw: 2, sa: 2 } } },
  { id: 'pet10', n: '든든한 동료 · 리틀 엠버 울프 10단계', k: 'pet', c: 10, r: { gold: 5000, items: { sa: 1 } } },
  { id: 'pet20', n: '다 자란 동료 · 엠버 울프 20단계', k: 'pet', c: 20, r: { gold: 500000, items: { bsa: 1 } } },   // 86
  // ---- 16 4장·반복 콘텐츠
  { id: 'l50', n: '불을 끈 자 · Lv 50', k: 'lv', c: 50, r: { gold: 20000, items: { sw: 2, sa: 2 } } },
  { id: 'l60', n: '서리를 건넌 자 · Lv 60', k: 'lv', c: 60, r: { gold: 50000, items: { sw: 3, sa: 3 } } },
  { id: 'l70', n: '왕관을 되찾은 자 · Lv 70', k: 'lv', c: 70, r: { gold: 100000, items: { sw: 4, sa: 4 } } },
  { id: 'e10', n: '전설의 대장장이 · +10 강화', k: 'maxE', c: 10, r: { gold: 20000, items: { sw: 2, sa: 2 } } },
  { id: 'me7', n: '균형 잡힌 무장 · 무기·갑옷 모두 +7', k: 'minE', c: 7, r: { gold: 5000, items: { sw: 1, sa: 1 } } },
  { id: 'me9', n: '빈틈없는 무장 · 무기·갑옷 모두 +9', k: 'minE', c: 9, r: { gold: 15000, items: { sw: 2, sa: 2 } } },
  { id: 'b30', n: '보스 토벌대 · 보스 30회', k: 'boss', c: 30, r: { gold: 15000, items: { sw: 2, sa: 2 } } },
  { id: 'b100', n: '보스의 악몽 · 보스 100회', k: 'boss', c: 100, r: { gold: 50000, items: { sw: 3, sa: 3 } } },
  { id: 'bt10', n: '의뢰 해결사 · 토벌 의뢰 10개', k: 'bty', c: 10, r: { gold: 5000, items: { haste2: 2 } } },
  { id: 'bt50', n: '잿빛 왕관의 해결사 · 토벌 의뢰 50개', k: 'bty', c: 50, r: { gold: 20000, items: { sw: 2, sa: 2 } } },
  { id: 'l80', n: '공허를 건넌 자 · Lv 80', k: 'lv', c: 80, r: { gold: 150000, items: { bsw: 2, bsa: 2 } } },
  { id: 'l90', n: '별을 되찾은 자 · Lv 90', k: 'lv', c: 90, r: { gold: 220000, items: { bsw: 3, bsa: 3 } } },
  { id: 'l100', n: '근원에 닿은 자 · Lv 100', k: 'lv', c: 100, r: { gold: 300000, items: { bsw: 5, bsa: 5 } } },
  { id: 'l110', n: '침묵을 넘은 자 · Lv 110', k: 'lv', c: 110, r: { gold: 400000, items: { bsw: 5, bsa: 5 } } },
  { id: 'l120', n: '첫 불을 본 자 · Lv 120', k: 'lv', c: 120, r: { gold: 500000, items: { bsw: 6, bsa: 6 } } },
  { id: 'l130', n: '새벽을 맞은 자 · Lv 130', k: 'lv', c: 130, r: { gold: 600000, items: { bsw: 7, bsa: 7 } } },
  { id: 'l140', n: '여명을 넘은 자 · Lv 140', k: 'lv', c: 140, r: { gold: 700000, items: { bsw: 8, bsa: 8 } } },
  { id: 'l150', n: '빛고리를 쥔 자 · Lv 150', k: 'lv', c: 150, r: { gold: 800000, items: { bsw: 9, bsa: 9 } } },
  { id: 'l160', n: '구름 위에 선 자 · Lv 160', k: 'lv', c: 160, r: { gold: 900000, items: { bsw: 10, bsa: 10 } } },
  { id: 'l170', n: '먼 땅에 닿은 자 · Lv 170', k: 'lv', c: 170, r: { gold: 1000000, items: { bsw: 11, bsa: 11 } } },
  { id: 'l180', n: '첫 왕관을 본 자 · Lv 180', k: 'lv', c: 180, r: { gold: 1100000, items: { bsw: 12, bsa: 12 } } },
  { id: 'l190', n: '첫 뿌리를 만난 자 · Lv 190', k: 'lv', c: 190, r: { gold: 1200000, items: { bsw: 13, bsa: 13 } } },
  { id: 'l200', n: '첫 씨앗을 지킨 자 · Lv 200', k: 'lv', c: 200, r: { gold: 1300000, items: { bsw: 14, bsa: 14 } } },
  { id: 'l210', n: '첫 바람을 만난 자 · Lv 210', k: 'lv', c: 210, r: { gold: 1400000, items: { bsw: 15, bsa: 15 } } },
  { id: 'l220', n: '첫 폭풍을 만난 자 · Lv 220', k: 'lv', c: 220, r: { gold: 1500000, items: { bsw: 16, bsa: 16 } } },
  { id: 'l230', n: '첫 천둥을 들은 자 · Lv 230', k: 'lv', c: 230, r: { gold: 1650000, items: { bsw: 18, bsa: 18 } } },
  { id: 'l240', n: '첫 하늘에 닿은 자 · Lv 240', k: 'lv', c: 240, r: { gold: 1800000, items: { bsw: 20, bsa: 20 } } },
  { id: 'l250', n: '첫 노을을 본 자 · Lv 250', k: 'lv', c: 250, r: { gold: 1950000, items: { bsw: 22, bsa: 22 } } },
  { id: 'l300', n: '크림슨 랭크 · Lv 300', k: 'lv', c: 300, r: { gold: 2300000, items: { bsw: 24, bsa: 24 } } },
  { id: 'l350', n: '글레이셜 랭크 · Lv 350', k: 'lv', c: 350, r: { gold: 2700000, items: { bsw: 26, bsa: 26 } } },
  { id: 'l400', n: '팬텀 랭크 · Lv 400', k: 'lv', c: 400, r: { gold: 3100000, items: { bsw: 28, bsa: 28 } } },
  { id: 'l450', n: '드레드 랭크 · Lv 450', k: 'lv', c: 450, r: { gold: 3500000, items: { bsw: 30, bsa: 30 } } },
  { id: 'l500', n: '드라코닉 랭크 · Lv 500', k: 'lv', c: 500, r: { gold: 3900000, items: { bsw: 32, bsa: 32 } } },
  { id: 'l550', n: '피닉스 랭크 · Lv 550', k: 'lv', c: 550, r: { gold: 4300000, items: { bsw: 34, bsa: 34 } } },
  { id: 'l600', n: '코스믹 랭크 · Lv 600', k: 'lv', c: 600, r: { gold: 4700000, items: { bsw: 36, bsa: 36 } } },
  // ---- 93 봉화·황혼·레이드·도감 장·첨탑 150층 (다음 10개-9 4번)
  { id: 'bc5', n: '봉화지기 · 봉화 보스 5번', k: 'beacon', c: 5, r: { gold: 50000, items: { sw: 2, sa: 2 } } },
  { id: 'bc30', n: '봉화의 주인 · 봉화 보스 30번', k: 'beacon', c: 30, r: { gold: 300000, items: { bsw: 2, bsa: 2 } } },
  { id: 'dk60', n: '황혼을 걷는 자 · 더스크 필드 60분', k: 'dusk', c: 60, r: { gold: 50000, items: { sw: 2, sa: 2 } } },
  { id: 'dk600', n: '황혼의 주인 · 더스크 필드 600분', k: 'dusk', c: 600, r: { gold: 300000, items: { bsw: 2, bsa: 2 } } },
  { id: 'rd3', n: '레이드 동료 · 레이드 보스 3번', k: 'raid', c: 3, r: { gold: 100000, items: { bsw: 1, bsa: 1 } } },
  { id: 'rd20', n: '레이드 대장 · 레이드 보스 20번', k: 'raid', c: 20, r: { gold: 500000, items: { bsw: 3, bsa: 3 } } },
  { id: 'dx5', n: '도감 편찬자 · 도감 구간 5개 완성', k: 'dexc', c: 5, r: { gold: 80000, items: { sw: 3, sa: 3 } } },
  { id: 'dx19', n: '도감의 끝 · 도감 구간 19개 완성', k: 'dexc', c: 19, r: { gold: 600000, items: { bsw: 4, bsa: 4 } } },
  { id: 't150', n: '타워의 옛 정상 · 엠버 타워 150층', k: 'tower', c: 150, r: { gold: 800000, items: { bsw: 4, bsa: 4 } } },
  { id: 't180', n: '타워의 구름 문 · 엠버 타워 180층', k: 'tower', c: 180, r: { gold: 1200000, items: { bsw: 6, bsa: 6 } } },   // 200
  { id: 't195', n: '별빛 계단 · 엠버 타워 195층', k: 'tower', c: 195, r: { gold: 4000000, items: { bsw: 8, bsa: 8 } } },   // 244
  { id: 't210', n: '타워의 정상 · 엠버 타워 210층', k: 'tower', c: 210, r: { gold: 8000000, items: { bsw: 12, bsa: 12 } } },
  // ---- 18 하드 모드·강화 확장
  { id: 'e12', n: '축복의 대장장이 · +12 강화', k: 'maxE', c: 12, r: { gold: 40000, items: { bsw: 1, bsa: 1 } } },
  { id: 'e15', n: '빛의 끝 · +15 강화', k: 'maxE', c: 15, r: { gold: 100000, items: { bsw: 2, bsa: 2 } } },
  { id: 'h1', n: '강화판 정복자 · 하드 보스 첫 돌파', k: 'hard', c: 1, r: { gold: 20000, items: { bsw: 1 } } },
  { id: 'h6', n: '모든 왕의 위 · 하드 보스 6종 돌파', k: 'hard', c: 6, r: { gold: 100000, items: { bsw: 2, bsa: 2 } } },  // ---- 112 첨탑 정상 기록(150층 남긴 초, 104 기록)
  { id: 'tt60', n: '정상의 질주 · 타워 150층을 60초 남기고 돌파', k: 'towerT', c: 60, r: { gold: 600000, items: { bsw: 2, bsa: 2 } } },
  { id: 'tt90', n: '폭풍 같은 등정 · 타워 150층을 90초 남기고 돌파', k: 'towerT', c: 90, r: { gold: 1500000, items: { bsw: 4, bsa: 4 } } },
  { id: 'lg7', n: '레전드를 만난 자 · 레전드 7종', k: 'lgd', c: 7, r: { gold: 100000, items: { sw: 3, sa: 3 } } },   // 236
  { id: 'lg14', n: '레전드의 맞수 · 레전드 14종', k: 'lgd', c: 14, r: { gold: 500000, items: { bsw: 1, bsa: 1 } } },
  { id: 'lg21', n: '레전드 슬레이어 · 레전드 21종', k: 'lgd', c: 21, r: { gold: 3000000, items: { bsw: 3, bsa: 3 } } },
  { id: 'rm1', n: '달아나는 보물 · 골드 미믹 10마리', k: 'mimic', c: 10, r: { gold: 100000, items: { sw: 3, sa: 3 } } },   // 258
  { id: 'rm2', n: '금화의 사냥꾼 · 골드 미믹 100마리', k: 'mimic', c: 100, r: { gold: 1000000, items: { bsw: 2, bsa: 2 } } },
  { id: 'rs1', n: '별을 줍는 자 · 떨어진 별 10개', k: 'fstar', c: 10, r: { gold: 100000, items: { sshard: 10 } } },
  { id: 'rs2', n: '별자리의 주인 · 떨어진 별 100개', k: 'fstar', c: 100, r: { gold: 1000000, items: { gsw: 1, gsa: 1 } } },
  { id: 'rp1', n: '단골손님 · 페들러의 물건 10번 사기', k: 'pedl', c: 10, r: { gold: 100000, items: { poly: 10 } } },
];
