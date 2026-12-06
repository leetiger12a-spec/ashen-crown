// 성장 콘텐츠 데이터: 스킬, 장비 등급, 컬렉션, 메인 퀘스트, 일일 미션, 출석
export interface Reward { xp?: number; gold?: number; items?: Record<string, number>; gear?: { id: string; g: number } }

// 직업: 체력·마나·공격·방어 배율, 기본 공격 사거리(0 = 근접)·간격·투사체
export type ClsId = 'knight' | 'archer' | 'mage';
export interface ClsDef { n: string; desc: string; range: number; cd: number; proj?: ProjKind; hp: number; mp: number; atk: number; def: number; wep: string[] }
export type ProjKind = 'fire' | 'arrow' | 'bolt' | 'frost';
export const CLS: Record<ClsId, ClsDef> = {
  knight: { n: '기사', desc: '검과 방패를 든 근접 전사. 가장 튼튼하고 회오리 베기로 여럿을 상대한다', range: 0, cd: .85, hp: 1, mp: 1, atk: 1, def: 1, wep: ['녹슨 단검', '기사의 장검', '은빛 대검', '카르각의 잿불검'] },
  archer: { n: '요정 궁수', desc: '먼 거리에서 빠르게 활을 쏜다. 다가오기 전에 쓰러뜨리는 것이 장기', range: 5.2, cd: .7, proj: 'arrow', hp: .85, mp: 1.1, atk: .9, def: .8, wep: ['낡은 단궁', '요정의 장궁', '은빛 활', '카르각의 잿불활'] },
  mage: { n: '마법사', desc: '몸은 약하지만 마법이 강하다. 유성 낙하로 무리를 한꺼번에 태운다', range: 5.6, cd: 1, proj: 'bolt', hp: .74, mp: 1.6, atk: 1.12, def: .6, wep: ['견습 지팡이', '마력의 지팡이', '은빛 지팡이', '카르각의 잿불 지팡이'] },
};
export const WEP_IDS = ['dagger', 'sword', 'great', 'ember'];

// 스킬 종류: melee 근접 일격 · proj 투사체 · aoe 내 주변 · area 대상 주변 · multi 여러 대상 · heal 회복
export interface SkillDef {
  id: string; cls: ClsId; n: string; lv: number; mp: number; cd: number; desc: string; col: string;
  kind: 'melee' | 'proj' | 'aoe' | 'area' | 'multi' | 'heal'; mul: number; r?: number; cnt?: number; pk?: ProjKind; slow?: number;
}
export const SK: SkillDef[] = [
  { id: 'strike', cls: 'knight', n: '강타', lv: 1, mp: 6, cd: 4, desc: '대상에게 공격력 250% 일격', col: '#ffd27a', kind: 'melee', mul: 2.5 },
  { id: 'fire', cls: 'knight', n: '화염구', lv: 3, mp: 12, cd: 6, desc: '원거리 대상에게 공격력 230%', col: '#ff7a2a', kind: 'proj', mul: 2.3, pk: 'fire' },
  { id: 'spin', cls: 'knight', n: '회오리 베기', lv: 6, mp: 15, cd: 9, desc: '주변 2칸 안 모든 적에게 공격력 160%', col: '#9fe8ff', kind: 'aoe', mul: 1.6, r: 2.2 },
  { id: 'heal', cls: 'knight', n: '치유의 빛', lv: 10, mp: 20, cd: 20, desc: '최대 체력의 35% 회복', col: '#7fffb0', kind: 'heal', mul: .35 },
  { id: 'pierce', cls: 'archer', n: '관통 화살', lv: 1, mp: 6, cd: 4, desc: '대상에게 공격력 240% 강한 화살', col: '#e8f0a0', kind: 'proj', mul: 2.4, pk: 'arrow' },
  { id: 'volley', cls: 'archer', n: '연발 사격', lv: 3, mp: 12, cd: 7, desc: '가까운 적 3마리에게 공격력 150% 화살', col: '#b8ff7a', kind: 'multi', mul: 1.5, cnt: 3, pk: 'arrow' },
  { id: 'rain', cls: 'archer', n: '화살비', lv: 6, mp: 16, cd: 10, desc: '대상 주변 2칸에 공격력 170% 화살비', col: '#d8ffb0', kind: 'area', mul: 1.7, r: 2.2 },
  { id: 'wind', cls: 'archer', n: '숲의 숨결', lv: 10, mp: 18, cd: 20, desc: '최대 체력의 30% 회복', col: '#7fffb0', kind: 'heal', mul: .3 },
  { id: 'bolt', cls: 'mage', n: '마력 화살', lv: 1, mp: 6, cd: 3, desc: '대상에게 공격력 250% 마력 탄', col: '#c8a0ff', kind: 'proj', mul: 2.5, pk: 'bolt' },
  { id: 'frost', cls: 'mage', n: '얼음 창', lv: 3, mp: 12, cd: 6, desc: '공격력 260% + 3초간 둔화', col: '#9fe8ff', kind: 'proj', mul: 2.6, pk: 'frost', slow: 3 },
  { id: 'meteor', cls: 'mage', n: '유성 낙하', lv: 6, mp: 22, cd: 11, desc: '대상 주변 2.6칸에 공격력 220% 유성', col: '#ff8a3a', kind: 'area', mul: 2.2, r: 2.6 },
  { id: 'vow', cls: 'mage', n: '생명의 서약', lv: 10, mp: 24, cd: 20, desc: '최대 체력의 40% 회복', col: '#7fffb0', kind: 'heal', mul: .4 },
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
export const COLS: ColDef[] = [
  { n: '견습 기사의 첫걸음', req: [['dagger', 0], ['leather', 0]], b: { hp: 20 } },
  { n: '손때 묻은 무장', req: [['dagger', 1], ['leather', 1]], b: { atk: 2, def: 1 } },
  { n: '기사단의 표식', req: [['sword', 0], ['chain', 0]], b: { atk: 3, hp: 30 } },
  { n: '푸른 광채', req: [['sword', 2]], b: { atk: 5 } },
  { n: '강철 성벽', req: [['chain', 2], ['plate', 1]], b: { def: 4, hp: 60 } },
  { n: '은빛 맹세', req: [['great', 1]], b: { atk: 7 } },
  { n: '영웅의 증표', req: [['sword', 3], ['chain', 3]], b: { atk: 9, def: 3 } },
  { n: '잿불의 계승자', req: [['ember', 0]], b: { atk: 10, hp: 120 } },
  { n: '전설의 시작', req: [['great', 4]], b: { atk: 16, def: 5, hp: 160 } },
];

// 메인 퀘스트: kill(몬스터 c마리) / talk(상인) / level(레벨 c 달성)
export interface QuestDef { n: string; k: 'kill' | 'talk' | 'level'; t?: string; c: number; d: string; r: Reward }
export const QUESTS: QuestDef[] = [
  { n: '첫 사냥', k: 'kill', t: 'jelly', c: 5, d: '바람 언덕의 초록 젤리 처치', r: { xp: 40, gold: 50, items: { red: 5 } } },
  { n: '상인의 부탁', k: 'talk', c: 1, d: '마을의 상인 오르덴과 대화', r: { xp: 30, gold: 80, gear: { id: 'leather', g: 1 } } },
  { n: '들쥐 소탕', k: 'kill', t: 'rat', c: 8, d: '언덕 들쥐 처치', r: { xp: 140, gold: 100, items: { red: 5, ret: 2 } } },
  { n: '성장의 증거', k: 'level', c: 5, d: '레벨 5 달성', r: { gold: 150, items: { blue: 5 } } },
  { n: '숲의 위협', k: 'kill', t: 'wolf', c: 10, d: '검은 숲의 회색 늑대 처치', r: { xp: 520, gold: 220, items: { sw: 1 } } },
  { n: '고블린 토벌', k: 'kill', t: 'gob', c: 12, d: '숲 고블린 처치', r: { xp: 900, gold: 320, gear: { id: 'sword', g: 1 } } },
  { n: '성채로 향하는 길', k: 'level', c: 10, d: '레벨 10 달성', r: { gold: 400, items: { red: 20, blue: 10 } } },
  { n: '잠들지 못한 병사', k: 'kill', t: 'skel', c: 15, d: '무너진 성채의 해골 병사 처치', r: { xp: 2200, gold: 600, items: { sa: 2 } } },
  { n: '망령의 울음', k: 'kill', t: 'wraith', c: 12, d: '성채 망령 처치', r: { xp: 3000, gold: 800, gear: { id: 'chain', g: 2 } } },
  { n: '잿불의 길', k: 'level', c: 16, d: '레벨 16 달성', r: { gold: 1000, items: { sw: 2 } } },
  { n: '임프 사냥', k: 'kill', t: 'imp', c: 15, d: '잿불 협곡의 임프 처치', r: { xp: 7000, gold: 1500, gear: { id: 'great', g: 2 } } },
  { n: '왕관의 불꽃', k: 'kill', t: 'wyrm', c: 1, d: '잿불 와이번 카르각 처치', r: { xp: 20000, gold: 5000, gear: { id: 'plate', g: 3 } } },
  { n: '지하 성채의 문', k: 'level', c: 20, d: '레벨 20 달성 (입구는 성채 북쪽)', r: { gold: 2000, items: { red: 30, blue: 20 } } },
  { n: '굶주린 자들', k: 'kill', t: 'ghoul', c: 15, d: '지하 성채의 굶주린 구울 처치', r: { xp: 12000, gold: 2500, items: { sw: 2, sa: 2 } } },
  { n: '타락한 근위대', k: 'kill', t: 'dknight', c: 12, d: '타락한 근위병 처치', r: { xp: 18000, gold: 3500, gear: { id: 'great', g: 3 } } },
  { n: '잿빛 왕', k: 'kill', t: 'lich', c: 1, d: '지하 깊은 곳의 잿빛 왕 모르반 처치', r: { xp: 60000, gold: 12000, gear: { id: 'ember', g: 3 } } },
];

export interface MissionDef { id: string; n: string; c: number; r: Reward }
export const MISSIONS: MissionDef[] = [
  { id: 'kill', n: '몬스터 50마리 처치', c: 50, r: { gold: 300, items: { red: 5 } } },
  { id: 'skill', n: '스킬 30회 사용', c: 30, r: { items: { blue: 5 } } },
  { id: 'pot', n: '물약 10개 사용', c: 10, r: { items: { red: 10 } } },
  { id: 'quest', n: '퀘스트 2개 완료', c: 2, r: { items: { sw: 1 } } },
  { id: 'enchant', n: '강화 1회 시도', c: 1, r: { gold: 200 } },
];
// 출석 7일 주기
export const ATTEND: Reward[] = [
  { gold: 200 }, { items: { red: 10 } }, { items: { blue: 10 } }, { gold: 500 }, { items: { sa: 1 } }, { items: { ret: 5 } }, { items: { sw: 1 } },
];
