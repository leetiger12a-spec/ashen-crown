// 성장 콘텐츠 데이터: 스킬, 장비 등급, 컬렉션, 메인 퀘스트, 일일 미션, 출석
export interface Reward { xp?: number; gold?: number; items?: Record<string, number>; gear?: { id: string; g: number } }

export interface SkillDef { id: string; n: string; lv: number; mp: number; cd: number; desc: string; col: string }
export const SK: SkillDef[] = [
  { id: 'strike', n: '강타', lv: 1, mp: 6, cd: 4, desc: '대상에게 공격력 250% 일격', col: '#ffd27a' },
  { id: 'fire', n: '화염구', lv: 3, mp: 12, cd: 6, desc: '원거리 대상에게 공격력 230%', col: '#ff7a2a' },
  { id: 'spin', n: '회오리 베기', lv: 6, mp: 15, cd: 9, desc: '주변 2칸 안 모든 적에게 공격력 160%', col: '#9fe8ff' },
  { id: 'heal', n: '치유의 빛', lv: 10, mp: 20, cd: 20, desc: '최대 체력의 35% 회복', col: '#7fffb0' },
];

// 장비 등급: 이름, 색, 능력치 배율, 판매가 배율
export const GRADE = [
  { n: '일반', c: '#d9d4cc', m: 1, p: 1 },
  { n: '고급', c: '#6fe07a', m: 1.15, p: 1.6 },
  { n: '희귀', c: '#5aa8ff', m: 1.35, p: 2.6 },
  { n: '영웅', c: '#c77dff', m: 1.65, p: 4.5 },
  { n: '전설', c: '#ff9a3d', m: 2.1, p: 8 },
];
export function rollGrade(boss = false) {
  const r = Math.random();
  let g = r < .58 ? 0 : r < .84 ? 1 : r < .955 ? 2 : r < .993 ? 3 : 4;
  if (boss) g = Math.min(4, g + 2);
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
