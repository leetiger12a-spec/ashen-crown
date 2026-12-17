// 게임 데이터 정의: 아이템, 몬스터, 드롭 테이블, 지역
// k: 소모품(use) 또는 장착 칸 종류. 새 장착 칸은 여기에 추가한다 (wep 무기 · arm 방어구 · ring 반지 · neck 목걸이)
export type ItemKind = 'use' | 'wep' | 'arm' | 'ring' | 'neck';
export type SlotKind = Exclude<ItemKind, 'use'>;
export interface ItemDef { n: string; k: ItemKind; col: string; price: number; desc?: string; atk?: number; def?: number; hp?: number; buf?: 'h1' | 'h2' | 'h2c'; haste?: boolean; dur?: number; cls?: string }

export const IT: Record<string, ItemDef> = {
  red: { n: '붉은 물약', k: 'use', col: '#e04848', price: 25, desc: '체력 회복' },
  blue: { n: '푸른 물약', k: 'use', col: '#4b7be0', price: 40, desc: '마나 40 회복' },
  ret: { n: '귀환 주문서', k: 'use', col: '#d8c8a0', price: 60, desc: '즉시 마을로 귀환' },
  poly: { n: '변신 주문서', k: 'use', col: '#e0a0ff', price: 400, desc: '30분 동안 몬스터 모습으로 변신 (스킬 창에서 모습 고르기)' },
  tpt: { n: '첨탑 이동 부적', k: 'use', col: '#ffb070', price: 1500, desc: '잿불 첨탑에서 이미 오른 수호자 층부터 다시 오르기 (도전 탭)' },
  sw: { n: '무기 강화 주문서', k: 'use', col: '#e8c15a', price: 320, desc: '무기 +1 · +6부터는 실패 시 증발' },
  sa: { n: '갑옷 강화 주문서', k: 'use', col: '#7fd0e8', price: 260, desc: '갑옷 +1 · +4부터는 실패 시 증발' },
  bsw: { n: '축복받은 무기 강화 주문서', k: 'use', col: '#ffe08a', price: 3000, desc: '무기 +1 · 실패해도 증발하지 않고 −1 (최대 +15)' },
  gsw: { n: '별빛 무기 강화 주문서', k: 'use', col: '#c9b0ff', price: 0, desc: '무기 +1~3 · 실패하면 −1 (최대 +15)' },
  gsa: { n: '별빛 갑옷 강화 주문서', k: 'use', col: '#b0e0ff', price: 0, desc: '갑옷 +1~3 · 실패하면 −1 (최대 +15)' },
  bsa: { n: '축복받은 갑옷 강화 주문서', k: 'use', col: '#a8f0ff', price: 2600, desc: '갑옷 +1 · 실패해도 증발하지 않고 −1 (최대 +15)' },
  // ---- 14b 가속 물약(docs/design/14-speed.md 3-2·3-4·3-6). 1단(h1) 이동·공격 ×1.25, 2단(h2) 공격 ×1.15, 마법사(h2c) 시전 ×1.2·재사용 ×0.9
  haste: { n: '잿바람 물약', k: 'use', col: '#c9d6a0', price: 180, desc: '5분간 이동·공격 속도 +25%', buf: 'h1', dur: 300 },
  haste2: { n: '진한 잿바람 물약', k: 'use', col: '#a8c070', price: 950, desc: '30분간 이동·공격 속도 +25%', buf: 'h1', dur: 1800 },
  fury: { n: '투지의 물약', k: 'use', col: '#e0704a', price: 260, desc: '기사 전용 · 5분간 공격 속도 +15%', buf: 'h2', dur: 300, cls: 'knight' },
  dew: { n: '숲의 이슬', k: 'use', col: '#7fe0a0', price: 300, desc: '엘프 전용 · 8분간 공격 속도 +15%', buf: 'h2', dur: 480, cls: 'archer' },
  blood: { n: '왕가의 피', k: 'use', col: '#c0304a', price: 380, desc: '군주 전용 · 10분간 공격 속도 +15%', buf: 'h2', dur: 600, cls: 'lord' },
  calm: { n: '명상의 물약', k: 'use', col: '#9a8ae0', price: 260, desc: '마법사 전용 · 5분간 시전 속도 +20%, 스킬 재사용 -10%', buf: 'h2c', dur: 300, cls: 'mage' },
  dagger: { n: '녹슨 단검', k: 'wep', atk: 3, col: '#b8a9a0', price: 60 },
  sword: { n: '기사의 장검', k: 'wep', atk: 8, col: '#cfdbe6', price: 900 },
  great: { n: '은빛 대검', k: 'wep', atk: 15, col: '#eef2ff', price: 3000 },
  ember: { n: '카르각의 잿불검', k: 'wep', atk: 26, col: '#ff7a3d', price: 9000 },
  leather: { n: '가죽 갑옷', k: 'arm', def: 3, col: '#a7764a', price: 120 },
  chain: { n: '사슬 갑옷', k: 'arm', def: 7, col: '#a9adbb', price: 1100 },
  plate: { n: '판금 갑옷', k: 'arm', def: 12, col: '#dfe3ea', price: 3200 },
  ashen: { n: '잿불 갑옷', k: 'arm', def: 18, col: '#ff8a4a', price: 8000 },
  ring1: { n: '기사단의 반지', k: 'ring', atk: 3, col: '#cfd6e6', price: 1500 },
  neck1: { n: '기사단의 목걸이', k: 'neck', def: 1, hp: 20, col: '#cfd6e6', price: 1200 },
  ring2: { n: '은빛 맹세의 반지', k: 'ring', atk: 6, col: '#eef2ff', price: 4500 },
  neck2: { n: '은빛 맹세의 목걸이', k: 'neck', def: 2, hp: 50, col: '#eef2ff', price: 3600 },
  ring3: { n: '잿불 반지', k: 'ring', atk: 10, col: '#ff7a3d', price: 12000 },
  gale: { n: '카르각의 질풍 반지', k: 'ring', atk: 8, haste: true, col: '#ffb08a', price: 15000, desc: '1단 가속 상시' },
  wave: { n: '세르벨의 물결 목걸이', k: 'neck', def: 5, hp: 112, haste: true, col: '#9fe8f0', price: 20000, desc: '1단 가속 상시' },
  neck3: { n: '잿불 목걸이', k: 'neck', def: 4, hp: 90, col: '#ff7a3d', price: 9600 },
  // ---- 03 2장 (드롭·퀘스트 전용, 상점 판매 안 함)
  tide: { n: '세르벨의 조류검', k: 'wep', atk: 34, col: '#6fd6e8', price: 16000 },
  tidep: { n: '조류 판금', k: 'arm', def: 24, col: '#4fa8b8', price: 14000 },
  ring4: { n: '조류 반지', k: 'ring', atk: 14, col: '#6fd6e8', price: 20000 },
  neck4: { n: '조류 목걸이', k: 'neck', def: 6, hp: 140, col: '#6fd6e8', price: 16000 },
  // ---- 12 3장 (드롭·퀘스트 전용)
  ignw: { n: '이그나르의 불꽃검', k: 'wep', atk: 42, col: '#ff5a2a', price: 26000 },
  obsp: { n: '흑요석 판금', k: 'arm', def: 30, col: '#5a4a5e', price: 22000 },
  ring5: { n: '근원의 반지', k: 'ring', atk: 18, col: '#ff9a3a', price: 32000 },
  neck5: { n: '근원의 목걸이', k: 'neck', def: 8, hp: 180, col: '#ff9a3a', price: 26000 },
  // ---- 16 4장 (드롭·퀘스트 전용)
  rimeb: { n: '할바른의 서리검', k: 'wep', atk: 50, col: '#9fd8ff', price: 36000 },
  rimep: { n: '서리 판금', k: 'arm', def: 36, col: '#b8d0e0', price: 30000 },
  ring6: { n: '서리 반지', k: 'ring', atk: 22, col: '#9fd8ff', price: 44000 },
  neck6: { n: '서리 목걸이', k: 'neck', def: 10, hp: 220, col: '#9fd8ff', price: 36000 },
  // ---- 17 5장 (드롭·퀘스트 전용)
  stormb: { n: '아우렐의 폭풍검', k: 'wep', atk: 58, col: '#ffe680', price: 48000 },
  stormp: { n: '폭풍 판금', k: 'arm', def: 42, col: '#c8ccd8', price: 40000 },
  ring7: { n: '폭풍 반지', k: 'ring', atk: 26, col: '#ffe680', price: 58000 },
  neck7: { n: '폭풍 목걸이', k: 'neck', def: 12, hp: 260, col: '#ffe680', price: 48000 },
  // ---- 20 6장 (드롭·퀘스트 전용)
  voidb: { n: '녹스의 공허검', k: 'wep', atk: 66, col: '#c890ff', price: 62000 },
  voidp: { n: '공허 판금', k: 'arm', def: 48, col: '#8070a8', price: 52000 },
  ring8: { n: '공허 반지', k: 'ring', atk: 30, col: '#c890ff', price: 74000 },
  neck8: { n: '공허 목걸이', k: 'neck', def: 14, hp: 300, col: '#c890ff', price: 62000 },
  // ---- 21 7장 (드롭·퀘스트 전용)
  starb: { n: '엘리온의 별빛검', k: 'wep', atk: 74, col: '#fff0b0', price: 76000 },
  starp: { n: '별빛 판금', k: 'arm', def: 54, col: '#dce8f8', price: 64000 },
  ring9: { n: '별빛 반지', k: 'ring', atk: 34, col: '#fff0b0', price: 90000 },
  neck9: { n: '별빛 목걸이', k: 'neck', def: 16, hp: 340, col: '#fff0b0', price: 76000 },
  // ---- 23 8장 (드롭·퀘스트 전용)
  originb: { n: '오르덴의 근원검', k: 'wep', atk: 82, col: '#ffc890', price: 84000 },
  originp: { n: '근원의 판금', k: 'arm', def: 60, col: '#d8c8c0', price: 70000 },
  ring10: { n: '오르덴의 반지', k: 'ring', atk: 38, col: '#ffc890', price: 99000 },
  neck10: { n: '오르덴의 목걸이', k: 'neck', def: 18, hp: 380, col: '#ffc890', price: 84000 },
  // ---- 35 9장 (드롭·퀘스트 전용)
  silentb: { n: '벨라스의 침묵검', k: 'wep', atk: 90, col: '#a8c0d8', price: 92000 },
  silentp: { n: '침묵의 판금', k: 'arm', def: 66, col: '#b8c8d8', price: 78000 },
  ring11: { n: '침묵의 반지', k: 'ring', atk: 42, col: '#a8c0d8', price: 108000 },
  neck11: { n: '침묵의 목걸이', k: 'neck', def: 20, hp: 420, col: '#a8c0d8', price: 92000 },
  // ---- 36 10장 (드롭·퀘스트 전용)
  flameb: { n: '아샤라의 첫불검', k: 'wep', atk: 98, col: '#ffb070', price: 100000 },
  flamep: { n: '첫 불의 판금', k: 'arm', def: 72, col: '#e8b898', price: 86000 },
  ring12: { n: '첫 불의 반지', k: 'ring', atk: 46, col: '#ffb070', price: 118000 },
  neck12: { n: '첫 불의 목걸이', k: 'neck', def: 22, hp: 460, col: '#ffb070', price: 100000 },
  // ---- 47 11장 (드롭·퀘스트 전용)
  dawnb: { n: '리엘의 새벽검', k: 'wep', atk: 106, col: '#ffe8a8', price: 110000 },
  dawnp: { n: '새벽의 판금', k: 'arm', def: 78, col: '#f0e0b8', price: 94000 },
  ring13: { n: '새벽의 반지', k: 'ring', atk: 50, col: '#ffe8a8', price: 128000 },
  neck13: { n: '새벽의 목걸이', k: 'neck', def: 24, hp: 500, col: '#ffe8a8', price: 110000 },
  // ---- 48 12장 (드롭·퀘스트 전용)
  sunb: { n: '솔렌의 여명검', k: 'wep', atk: 114, col: '#ffd060', price: 120000 },
  sunp: { n: '여명의 판금', k: 'arm', def: 84, col: '#f0d890', price: 102000 },
  ring14: { n: '여명의 반지', k: 'ring', atk: 54, col: '#ffd060', price: 138000 },
  neck14: { n: '여명의 목걸이', k: 'neck', def: 26, hp: 540, col: '#ffd060', price: 120000 },
  // ---- 58 13장 (드롭·퀘스트 전용)
  halob: { n: '세라핀의 빛고리검', k: 'wep', atk: 122, col: '#fff4c8', price: 130000 },
  haloa: { n: '빛고리 판금', k: 'arm', def: 90, col: '#f4ecd0', price: 110000 },
  ring15: { n: '빛고리 반지', k: 'ring', atk: 58, col: '#fff4c8', price: 148000 },
  neck15: { n: '빛고리 목걸이', k: 'neck', def: 28, hp: 580, col: '#fff4c8', price: 130000 },
  // ---- 60 14장 (드롭·퀘스트 전용)
  noerab: { n: '노에라의 운해검', k: 'wep', atk: 130, col: '#e0f0ff', price: 140000 },
  noeraa: { n: '운해 판금', k: 'arm', def: 96, col: '#d8e4f0', price: 120000 },
  ring16: { n: '운해의 반지', k: 'ring', atk: 62, col: '#e0f0ff', price: 158000 },
  neck16: { n: '운해의 목걸이', k: 'neck', def: 30, hp: 620, col: '#e0f0ff', price: 140000 },
  // ---- 74 15장 (드롭·퀘스트 전용)
  iserb: { n: '이세른의 관문검', k: 'wep', atk: 138, col: '#d8f0e0', price: 150000 },
  isera: { n: '관문 판금', k: 'arm', def: 102, col: '#d0e4d8', price: 130000 },
  ring17: { n: '하늘섬 반지', k: 'ring', atk: 66, col: '#d8f0e0', price: 168000 },
  neck17: { n: '하늘섬 목걸이', k: 'neck', def: 32, hp: 660, col: '#d8f0e0', price: 150000 },
  // ---- 76 16장 (드롭·퀘스트 전용)
  kairb: { n: '카이렌의 잿빛 왕검', k: 'wep', atk: 146, col: '#e8dcc0', price: 160000 },
  kaira: { n: '첫 왕관 판금', k: 'arm', def: 108, col: '#dcd0b8', price: 140000 },
  ring18: { n: '잿빛 들의 반지', k: 'ring', atk: 70, col: '#e8dcc0', price: 178000 },
  neck18: { n: '잿빛 들의 목걸이', k: 'neck', def: 34, hp: 700, col: '#e8dcc0', price: 160000 },
  // ---- 82 17장 (드롭·퀘스트 전용)
  veyb: { n: '베이라의 뿌리검', k: 'wep', atk: 152, col: '#c8e8b0', price: 172000 },
  veya: { n: '첫 뿌리 판금', k: 'arm', def: 114, col: '#b8d8a0', price: 150000 },
  ring19: { n: '잿풀 골짜기의 반지', k: 'ring', atk: 74, col: '#c8e8b0', price: 190000 },
  neck19: { n: '잿풀 골짜기의 목걸이', k: 'neck', def: 36, hp: 740, col: '#c8e8b0', price: 172000 },
};
export const SHOP = ['red', 'blue', 'ret', 'haste', 'haste2', 'fury', 'dew', 'blood', 'calm', 'sw', 'sa', 'tpt', 'poly', 'leather', 'sword', 'chain'];
/** 직업 2단 물약(14b) */
export const CPOT: Record<string, string> = { knight: 'fury', archer: 'dew', lord: 'blood', mage: 'calm' };

export interface MonDef {
  n: string; lv: number; hp: number; atk: number; def: number; xp: number; gd: [number, number];
  spd: number; sz: number; col: string; agg?: boolean; z: number; fly?: boolean; boss?: boolean; gb?: number; rng?: number;   // gb: 장비 등급 보너스
  sh?: string; tint?: number; sc?: number; fast?: boolean;   // 12 임시 그림: 다른 몬스터 시트(sh)를 색조(tint)·크기(sc)만 바꿔 씀. fast: 14d 빠른 몬스터(추격 ≤ 기본 이동 95%)
}
// spd: 타일/초, sz: 화면상 크기(px, 1배율)
export const MD: Record<string, MonDef> = {
  jelly: { n: '초록 젤리', lv: 1, hp: 28, atk: 5, def: 0, xp: 7, gd: [1, 4], spd: 0.95, sz: 14, col: '#7bd65a', z: 1 },
  rat: { n: '언덕 들쥐', lv: 3, hp: 55, atk: 8, def: 1, xp: 15, gd: [3, 8], spd: 1.75, sz: 13, col: '#9a7b5c', z: 1 },
  wolf: { n: '회색 늑대', lv: 6, hp: 120, atk: 15, def: 3, xp: 36, gd: [6, 14], spd: 2.4, sz: 18, col: '#8d8f99', agg: true, z: 2 },
  gob: { n: '숲 고블린', lv: 8, hp: 170, atk: 19, def: 5, xp: 52, gd: [10, 24], spd: 1.6, sz: 16, col: '#5f8f3e', agg: true, z: 2 },
  skel: { n: '해골 병사', lv: 11, hp: 280, atk: 29, def: 9, xp: 92, gd: [18, 40], spd: 1.5, sz: 17, col: '#e6e0cf', agg: true, z: 3 },
  wraith: { n: '성채 망령', lv: 14, hp: 360, atk: 37, def: 8, xp: 140, gd: [25, 55], spd: 2, sz: 17, col: '#9fb6ff', agg: true, z: 3, fly: true },
  imp: { n: '잿불 임프', lv: 17, hp: 480, atk: 47, def: 14, xp: 210, gd: [40, 80], spd: 2.1, sz: 15, col: '#ff8a3d', agg: true, z: 4 },
  ghoul: { n: '굶주린 구울', lv: 20, hp: 720, atk: 58, def: 18, xp: 330, gd: [60, 110], spd: 2.2, sz: 16, col: '#9aa890', agg: true, z: 5, gb: 1 },
  dknight: { n: '타락한 근위병', lv: 23, hp: 980, atk: 70, def: 26, xp: 460, gd: [80, 150], spd: 1.6, sz: 18, col: '#6a5a8a', agg: true, z: 5, gb: 1 },
  lich: { n: '잿빛 왕 모르반', lv: 28, hp: 7200, atk: 96, def: 30, xp: 9000, gd: [2500, 4000], spd: 1.5, sz: 30, col: '#b48aff', agg: true, z: 5, fly: true, boss: true, gb: 2 },
  wyrm: { n: '잿불 와이번 카르각', lv: 22, hp: 3200, atk: 70, def: 20, xp: 2600, gd: [800, 1500], spd: 1.75, sz: 44, col: '#c2412f', agg: true, z: 4, boss: true },
  // ---- 03 2장 가라앉은 왕도 세르벨 (구역 6 외곽 · 7 왕궁)
  leech: { n: '늪 거머리인', lv: 29, hp: 1250, atk: 80, def: 30, xp: 430, gd: [90, 170], spd: 2.2, sz: 16, col: '#5f8a7a', agg: true, z: 6, gb: 1 },
  golem: { n: '이끼 골렘', lv: 32, hp: 1500, atk: 88, def: 44, xp: 520, gd: [110, 200], spd: 1.2, sz: 22, col: '#7d8f6a', agg: true, z: 6, gb: 1 },
  drown: { n: '익사한 근위 기사', lv: 35, hp: 1750, atk: 104, def: 40, xp: 660, gd: [130, 240], spd: 1.6, sz: 18, col: '#4f7f8f', agg: true, z: 7, gb: 2 },
  priest: { n: '물의 사제', lv: 38, hp: 1800, atk: 118, def: 34, xp: 760, gd: [150, 260], spd: 1.4, sz: 17, col: '#6fb0d0', agg: true, z: 7, gb: 2, rng: 6 },
  scale: { n: '잿비늘 도마뱀인', lv: 41, hp: 1800, atk: 132, def: 46, xp: 680, gd: [170, 300], spd: 2.2, sz: 16, col: '#c8683a', agg: true, z: 9, gb: 2, sh: 'leech', tint: 0xffa070 },
  obsid: { n: '흑요석 전갈', lv: 44, hp: 1950, atk: 140, def: 56, xp: 760, gd: [190, 330], spd: 1.2, sz: 22, col: '#4a3e52', agg: true, z: 9, gb: 2, sh: 'golem', tint: 0x8a7890 },
  pilgr: { n: '재의 순례자', lv: 47, hp: 2150, atk: 152, def: 50, xp: 830, gd: [210, 360], spd: 1.6, sz: 18, col: '#9a5a40', agg: true, z: 10, gb: 3, sh: 'drown', tint: 0xff9070 },
  pyre: { n: '잿불 무녀', lv: 49, hp: 2200, atk: 160, def: 44, xp: 880, gd: [230, 380], spd: 1.4, sz: 17, col: '#ff6a3a', agg: true, z: 10, gb: 3, rng: 6, sh: 'priest', tint: 0xff7050 },
  ignar: { n: '잿불의 근원 이그나르', lv: 50, hp: 16000, atk: 150, def: 54, xp: 50000, gd: [7000, 10000], spd: 1.4, sz: 30, col: '#ff5a2a', agg: true, z: 10, fly: true, boss: true, gb: 3, sh: 'wyrm', tint: 0xff8060, sc: 1.2 },   // fly: 세르벨과 같이 제자리(이동 판정이 지상 y<79 에서만 열림),
  // ---- 16 4장 잿눈 설원 (구역 11 설원 · 12 왕릉). 임시 그림: 다른 시트 + 색조
  frwolf: { n: '잿눈 늑대', lv: 51, hp: 2250, atk: 168, def: 48, xp: 1000, gd: [250, 410], spd: 2.6, sz: 19, col: '#c8d4e0', agg: true, z: 11, gb: 3, sh: 'wolf', tint: 0xdce8f4, fast: true },
  frost: { n: '서리 망령', lv: 53, hp: 2350, atk: 176, def: 50, xp: 1060, gd: [260, 430], spd: 2, sz: 18, col: '#a0e0ff', agg: true, z: 11, gb: 3, fly: true, sh: 'wraith', tint: 0xa8e8ff },
  yeti: { n: '눈보라 거인', lv: 55, hp: 2650, atk: 184, def: 64, xp: 1140, gd: [280, 460], spd: 1.2, sz: 24, col: '#e8f0ff', agg: true, z: 11, gb: 3, sh: 'golem', tint: 0xeef4ff, sc: 1.1 },
  rimek: { n: '얼음 근위병', lv: 57, hp: 2700, atk: 192, def: 60, xp: 1200, gd: [300, 490], spd: 1.6, sz: 18, col: '#9fc8f0', agg: true, z: 12, gb: 3, sh: 'dknight', tint: 0xa8d0ff },
  witch: { n: '서리 마녀', lv: 59, hp: 2750, atk: 200, def: 52, xp: 1270, gd: [320, 520], spd: 1.4, sz: 17, col: '#c0e8ff', agg: true, z: 12, gb: 3, rng: 6, sh: 'priest', tint: 0xc8ecff },
  halv: { n: '서리 왕 할바른', lv: 60, hp: 16000, atk: 172, def: 60, xp: 80000, gd: [10000, 14000], spd: 1.4, sz: 30, col: '#9fd8ff', agg: true, z: 12, fly: true, boss: true, gb: 3, sh: 'lich', tint: 0xb0e0ff, sc: 1.2 },   // fly: 세르벨·이그나르처럼 제자리
  // ---- 17 5장 (구역 13 폭풍 절벽 · 14 잿빛 왕좌). 임시 그림: 다른 시트 + 색조
  stgob: { n: '폭풍 약탈자', lv: 61, hp: 2700, atk: 208, def: 54, xp: 1365, gd: [280, 460], spd: 2.6, sz: 17, col: '#a8b4c8', agg: true, z: 13, gb: 3, sh: 'gob', tint: 0xb0bccc, fast: true },
  spark: { n: '번개 정령', lv: 63, hp: 2800, atk: 216, def: 56, xp: 1445, gd: [290, 480], spd: 2, sz: 16, col: '#fff080', agg: true, z: 13, gb: 3, fly: true, sh: 'imp', tint: 0xfff4a0 },
  stgol: { n: '천둥 거상', lv: 65, hp: 3200, atk: 224, def: 72, xp: 1555, gd: [310, 510], spd: 1.2, sz: 24, col: '#8890a8', agg: true, z: 13, gb: 3, sh: 'golem', tint: 0x8890a8, sc: 1.15 },
  crownk: { n: '왕좌 수호기사', lv: 67, hp: 3250, atk: 232, def: 68, xp: 1640, gd: [330, 540], spd: 1.6, sz: 18, col: '#e8c870', agg: true, z: 14, gb: 3, sh: 'dknight', tint: 0xf0d890 },
  herald: { n: '잿빛 전령', lv: 69, hp: 3300, atk: 240, def: 58, xp: 1735, gd: [350, 570], spd: 1.4, sz: 17, col: '#c8c0b8', agg: true, z: 14, gb: 3, rng: 6, sh: 'priest', tint: 0xd0c8c0 },
  aurel: { n: '왕관의 주인 아우렐', lv: 70, hp: 18000, atk: 182, def: 66, xp: 110000, gd: [14000, 19000], spd: 1.4, sz: 32, col: '#ffe680', agg: true, z: 14, fly: true, boss: true, gb: 3, sh: 'dknight', tint: 0xffe8a0, sc: 1.45 },   // 마지막 보스, fly: 제자리
  // ---- 20 6장 (구역 15 공허 해안 · 16 공허의 성소). 임시 그림: 다른 시트 + 색조
  vhound: { n: '공허 사냥개', lv: 71, hp: 3100, atk: 248, def: 60, xp: 1781, gd: [310, 510], spd: 2.6, sz: 19, col: '#9080c0', agg: true, z: 15, gb: 3, sh: 'wolf', tint: 0x9a88d0, fast: true },
  vwraith: { n: '공허 망령', lv: 73, hp: 3220, atk: 256, def: 62, xp: 1886, gd: [320, 530], spd: 2, sz: 18, col: '#c890ff', agg: true, z: 15, gb: 3, fly: true, sh: 'wraith', tint: 0xc8a0ff },
  vgiant: { n: '심연 거인', lv: 75, hp: 3680, atk: 264, def: 80, xp: 2029, gd: [340, 560], spd: 1.2, sz: 24, col: '#6a5a90', agg: true, z: 15, gb: 3, sh: 'golem', tint: 0x7868a0, sc: 1.15 },
  vknight: { n: '공허 기사', lv: 77, hp: 3740, atk: 272, def: 76, xp: 2140, gd: [360, 590], spd: 1.6, sz: 18, col: '#a890e0', agg: true, z: 16, gb: 3, sh: 'dknight', tint: 0xa898e0 },
  oracle: { n: '공허 예언자', lv: 79, hp: 3800, atk: 280, def: 64, xp: 2264, gd: [380, 620], spd: 1.4, sz: 17, col: '#d8b8ff', agg: true, z: 16, gb: 3, rng: 6, sh: 'priest', tint: 0xd0b0ff },
  nyx: { n: '공허룡 녹스', lv: 80, hp: 24000, atk: 192, def: 72, xp: 145000, gd: [18000, 25000], spd: 1.4, sz: 34, col: '#c890ff', agg: true, z: 16, fly: true, boss: true, gb: 3, sh: 'wyrm', tint: 0xb898ff, sc: 1.3 },   // 6장 보스, fly: 제자리
  // ---- 21 7장 (구역 17 유리 사막 · 18 별빛 신전). 임시 그림: 다른 시트 + 색조
  glskel: { n: '유리 해골', lv: 81, hp: 3800, atk: 288, def: 66, xp: 2248, gd: [340, 560], spd: 2.6, sz: 17, col: '#dff6ff', agg: true, z: 17, gb: 3, sh: 'skel', tint: 0xdff6ff, fast: true },
  crystal: { n: '수정 거머리', lv: 83, hp: 3640, atk: 296, def: 70, xp: 2380, gd: [350, 580], spd: 1.8, sz: 19, col: '#9fe8ff', agg: true, z: 17, gb: 3, sh: 'leech', tint: 0xa8f0ff },
  mirage: { n: '신기루 방랑자', lv: 85, hp: 4160, atk: 304, def: 86, xp: 2561, gd: [370, 610], spd: 1.3, sz: 19, col: '#f0e0b0', agg: true, z: 17, gb: 3, sh: 'drown', tint: 0xf4e4b8 },
  starkn: { n: '별빛 기사', lv: 87, hp: 4230, atk: 312, def: 84, xp: 2701, gd: [390, 640], spd: 1.6, sz: 18, col: '#e0f0ff', agg: true, z: 18, gb: 3, sh: 'dknight', tint: 0xe4f0ff },
  astro: { n: '별의 점성술사', lv: 89, hp: 4650, atk: 320, def: 70, xp: 2857, gd: [410, 670], spd: 1.4, sz: 17, col: '#c8e0ff', agg: true, z: 18, gb: 3, rng: 6, sh: 'priest', tint: 0xc8e0ff },
  elion: { n: '별의 여제 엘리온', lv: 90, hp: 22000, atk: 202, def: 78, xp: 183000, gd: [22000, 30000], spd: 1.4, sz: 32, col: '#fff0b0', agg: true, z: 18, fly: true, boss: true, gb: 3, sh: 'queen', tint: 0xfff4d0, sc: 1.3 },   // 7장 보스, fly: 제자리
  // ---- 23 8장 (구역 19 잿하늘 고원 · 20 근원의 제단). 임시 그림: 다른 시트 + 색조
  ashwg: { n: '재날개 박쥐', lv: 91, hp: 4300, atk: 320, def: 74, xp: 2760, gd: [370, 620], spd: 2.6, sz: 16, col: '#d8c0b0', agg: true, z: 19, gb: 3, sh: 'imp', tint: 0xd8c0b0, fast: true },
  cinder: { n: '잿불 정령', lv: 93, hp: 4110, atk: 328, def: 78, xp: 2925, gd: [385, 640], spd: 1.8, sz: 18, col: '#ffb080', agg: true, z: 19, gb: 3, sh: 'wraith', tint: 0xffb890 },
  husk: { n: '잿빛 거인', lv: 95, hp: 4700, atk: 336, def: 94, xp: 3150, gd: [405, 670], spd: 1.2, sz: 21, col: '#b8a8a0', agg: true, z: 19, gb: 3, sh: 'golem', tint: 0xc0b0a8 },
  crowng: { n: '왕관 수호병', lv: 97, hp: 4780, atk: 344, def: 92, xp: 3320, gd: [430, 700], spd: 1.6, sz: 18, col: '#ffd8a0', agg: true, z: 20, gb: 3, sh: 'dknight', tint: 0xffd8a8 },
  seer: { n: '근원의 예언자', lv: 99, hp: 5250, atk: 352, def: 78, xp: 3510, gd: [450, 740], spd: 1.4, sz: 17, col: '#ffc0a0', agg: true, z: 20, gb: 3, rng: 6, sh: 'priest', tint: 0xffc8a8 },
  orden: { n: '근원의 왕 오르덴', lv: 100, hp: 24000, atk: 216, def: 86, xp: 225000, gd: [26000, 34000], spd: 1.4, sz: 34, col: '#ffc890', agg: true, z: 20, fly: true, boss: true, gb: 3, sh: 'lich', tint: 0xffc8a0, sc: 1.4 },   // 8장 보스(2부 마지막), fly: 제자리
  // ---- 35 9장 (구역 21 재빛 해협 · 22 침묵의 탑). 임시 그림: 다른 시트 + 색조
  ashhd: { n: '재빛 사냥개', lv: 101, hp: 4650, atk: 360, def: 80, xp: 3050, gd: [400, 660], spd: 2.6, sz: 19, col: '#b8c0c8', agg: true, z: 21, gb: 3, sh: 'wolf', tint: 0xb8c4d0, fast: true },
  saltw: { n: '소금 망령', lv: 103, hp: 4500, atk: 368, def: 84, xp: 3230, gd: [415, 690], spd: 2, sz: 18, col: '#e0e8f0', agg: true, z: 21, gb: 3, fly: true, sh: 'wraith', tint: 0xe4ecf4 },
  reefg: { n: '산호 거인', lv: 105, hp: 5150, atk: 376, def: 100, xp: 3480, gd: [440, 720], spd: 1.2, sz: 24, col: '#d89890', agg: true, z: 21, gb: 3, sh: 'golem', tint: 0xe0a098, sc: 1.15 },
  silkn: { n: '침묵의 기사', lv: 107, hp: 5250, atk: 384, def: 98, xp: 3660, gd: [465, 750], spd: 1.6, sz: 18, col: '#8898b0', agg: true, z: 22, gb: 3, sh: 'dknight', tint: 0x90a0b8 },
  keeper: { n: '등불 없는 파수꾼', lv: 109, hp: 5750, atk: 392, def: 84, xp: 3870, gd: [490, 800], spd: 1.4, sz: 17, col: '#c8d0e0', agg: true, z: 22, gb: 3, rng: 6, sh: 'priest', tint: 0xc8d4e8 },
  velas: { n: '침묵의 군주 벨라스', lv: 110, hp: 26000, atk: 230, def: 92, xp: 280000, gd: [30000, 40000], spd: 1.4, sz: 34, col: '#a8c0d8', agg: true, z: 22, fly: true, boss: true, gb: 3, sh: 'lich', tint: 0x9cb4d0, sc: 1.45 },   // 9장 보스(3부 첫 보스), fly: 제자리
  // ---- 36 10장 (구역 23 부서진 하늘길 · 24 첫 불의 옥좌). 임시 그림: 다른 시트 + 색조
  skyhk: { n: '하늘 갈퀴새', lv: 111, hp: 5000, atk: 400, def: 86, xp: 3630, gd: [430, 710], spd: 2.6, sz: 16, col: '#e8d0b8', agg: true, z: 23, gb: 3, fly: true, sh: 'imp', tint: 0xf0d8c0, fast: true },
  emberw: { n: '불티 망령', lv: 113, hp: 4850, atk: 408, def: 90, xp: 3850, gd: [445, 740], spd: 2, sz: 18, col: '#ffa060', agg: true, z: 23, gb: 3, fly: true, sh: 'wraith', tint: 0xffa868 },
  skygol: { n: '하늘섬 골렘', lv: 115, hp: 5550, atk: 416, def: 108, xp: 4140, gd: [470, 770], spd: 1.2, sz: 24, col: '#c8b8a8', agg: true, z: 23, gb: 3, sh: 'golem', tint: 0xd0c0b0, sc: 1.15 },
  flamek: { n: '첫 불의 기사', lv: 117, hp: 5650, atk: 424, def: 106, xp: 4350, gd: [495, 800], spd: 1.6, sz: 18, col: '#ff9050', agg: true, z: 24, gb: 3, sh: 'dknight', tint: 0xff9858 },
  pyrem: { n: '옥좌의 불꽃 사제', lv: 119, hp: 6200, atk: 432, def: 90, xp: 4600, gd: [520, 850], spd: 1.4, sz: 17, col: '#ffc890', agg: true, z: 24, gb: 3, rng: 6, sh: 'priest', tint: 0xffc890 },
  ashara: { n: '첫 불꽃 아샤라', lv: 120, hp: 28000, atk: 244, def: 98, xp: 340000, gd: [34000, 45000], spd: 1.4, sz: 34, col: '#ffb070', agg: true, z: 24, fly: true, boss: true, gb: 3, sh: 'queen', tint: 0xffb878, sc: 1.4 },   // 10장 보스(3부 1차 마지막), fly: 제자리
  // ---- 47 11장 (구역 25 불씨의 정원 · 26 새벽의 대성당). 임시 그림: 다른 시트 + 색조
  embrg: { n: '불씨 정령', lv: 121, hp: 5380, atk: 440, def: 92, xp: 4070, gd: [460, 760], spd: 2.6, sz: 16, col: '#ffd080', agg: true, z: 25, gb: 3, fly: true, sh: 'imp', tint: 0xffd890, fast: true },
  dawnw: { n: '새벽 망령', lv: 123, hp: 5210, atk: 449, def: 96, xp: 4310, gd: [475, 790], spd: 2, sz: 18, col: '#fff0c0', agg: true, z: 25, gb: 3, fly: true, sh: 'wraith', tint: 0xfff0c8 },
  ashtr: { n: '재 나무 거인', lv: 125, hp: 5970, atk: 458, def: 116, xp: 4640, gd: [500, 820], spd: 1.2, sz: 24, col: '#b8a890', agg: true, z: 25, gb: 3, sh: 'golem', tint: 0xc0b098, sc: 1.15 },
  dawnk: { n: '새벽의 성기사', lv: 127, hp: 6070, atk: 466, def: 113, xp: 4870, gd: [525, 860], spd: 1.6, sz: 18, col: '#ffe0a0', agg: true, z: 26, gb: 3, sh: 'dknight', tint: 0xffe4a8 },
  choir: { n: '대성당 성가대', lv: 129, hp: 6670, atk: 475, def: 96, xp: 5150, gd: [550, 910], spd: 1.4, sz: 17, col: '#f8f0d8', agg: true, z: 26, gb: 3, rng: 6, sh: 'priest', tint: 0xf8f0d8 },
  riel: { n: '새벽의 사도 리엘', lv: 130, hp: 30000, atk: 258, def: 104, xp: 410000, gd: [38000, 50000], spd: 1.4, sz: 34, col: '#ffe8a8', agg: true, z: 26, fly: true, boss: true, gb: 3, sh: 'lich', tint: 0xfff0c0, sc: 1.45 },   // 11장 보스(3부 2막), fly: 제자리
  // ---- 48 12장 (구역 27 빛바랜 성벽 길 · 28 여명의 왕좌). 임시 그림: 다른 시트 + 색조
  lightb: { n: '빛 박쥐', lv: 131, hp: 5780, atk: 484, def: 98, xp: 4560, gd: [490, 810], spd: 2.6, sz: 16, col: '#fff0a0', agg: true, z: 27, gb: 3, fly: true, sh: 'imp', tint: 0xfff0a8, fast: true },
  sunw: { n: '햇살 망령', lv: 133, hp: 5600, atk: 494, def: 103, xp: 4830, gd: [505, 840], spd: 2, sz: 18, col: '#ffe890', agg: true, z: 27, gb: 3, fly: true, sh: 'wraith', tint: 0xffe898 },
  brgol: { n: '성벽 골렘', lv: 135, hp: 6420, atk: 504, def: 124, xp: 5200, gd: [530, 870], spd: 1.2, sz: 24, col: '#d8c8a0', agg: true, z: 27, gb: 3, sh: 'golem', tint: 0xdcd0a8, sc: 1.15 },
  dawng: { n: '여명의 근위병', lv: 137, hp: 6530, atk: 513, def: 121, xp: 5450, gd: [555, 910], spd: 1.6, sz: 18, col: '#ffd070', agg: true, z: 28, gb: 3, sh: 'dknight', tint: 0xffd478 },
  sunpr: { n: '태양 사제', lv: 139, hp: 7170, atk: 522, def: 103, xp: 5770, gd: [580, 960], spd: 1.4, sz: 17, col: '#fff4c0', agg: true, z: 28, gb: 3, rng: 6, sh: 'priest', tint: 0xfff4c8 },
  solen: { n: '여명의 군주 솔렌', lv: 140, hp: 32000, atk: 272, def: 110, xp: 495000, gd: [42000, 55000], spd: 1.4, sz: 34, col: '#ffd060', agg: true, z: 28, fly: true, boss: true, gb: 3, sh: 'queen', tint: 0xffd868, sc: 1.45 },   // 12장 보스(3부 2막 마지막), fly: 제자리
  // ---- 58 13장 (구역 29 빛고리 고원 · 30 고리의 성소). 임시 그림: 다른 시트 + 색조
  halow: { n: '빛고리 정령', lv: 141, hp: 6210, atk: 532, def: 104, xp: 5110, gd: [525, 870], spd: 2.6, sz: 16, col: '#fff8d8', agg: true, z: 29, gb: 3, fly: true, sh: 'imp', tint: 0xfff8dc, fast: true },
  mistw: { n: '고원 안개 망령', lv: 143, hp: 6020, atk: 543, def: 109, xp: 5410, gd: [540, 900], spd: 2, sz: 18, col: '#e8f0f8', agg: true, z: 29, gb: 3, fly: true, sh: 'wraith', tint: 0xe8f0f8 },
  crgol: { n: '왕관바위 골렘', lv: 145, hp: 6900, atk: 554, def: 130, xp: 5820, gd: [570, 935], spd: 1.2, sz: 24, col: '#e0d8c0', agg: true, z: 29, gb: 3, sh: 'golem', tint: 0xe4dcc4, sc: 1.15 },
  halok: { n: '고리의 수호기사', lv: 147, hp: 7020, atk: 564, def: 127, xp: 6100, gd: [595, 980], spd: 1.6, sz: 18, col: '#fff0b8', agg: true, z: 30, gb: 3, sh: 'dknight', tint: 0xfff0c0 },
  halopr: { n: '고리의 예언자', lv: 149, hp: 7710, atk: 574, def: 109, xp: 6460, gd: [625, 1030], spd: 1.4, sz: 17, col: '#fffae0', agg: true, z: 30, gb: 3, rng: 6, sh: 'priest', tint: 0xfffae8 },
  seraph: { n: '빛고리의 수호자 세라핀', lv: 150, hp: 34000, atk: 286, def: 116, xp: 590000, gd: [46000, 60000], spd: 1.4, sz: 34, col: '#fff4c8', agg: true, z: 30, fly: true, boss: true, gb: 3, sh: 'lich', tint: 0xfff8d8, sc: 1.45 },   // 13장 보스(4부 1막), fly: 제자리
  // ---- 60 14장 (구역 31 운해의 계단 · 32 고리의 정점). 임시 그림: 다른 시트 + 색조
  cloudw: { n: '운해 날개', lv: 151, hp: 6680, atk: 585, def: 110, xp: 5720, gd: [565, 935], spd: 2.6, sz: 16, col: '#e8f4ff', agg: true, z: 31, gb: 3, fly: true, sh: 'imp', tint: 0xe8f4ff, fast: true },
  ringw: { n: '흩어진 고리 망령', lv: 153, hp: 6470, atk: 597, def: 115, xp: 6060, gd: [580, 970], spd: 2, sz: 18, col: '#d8e8ff', agg: true, z: 31, gb: 3, fly: true, sh: 'wraith', tint: 0xd8e8ff },
  clgol: { n: '구름바위 골렘', lv: 155, hp: 7420, atk: 609, def: 137, xp: 6520, gd: [610, 1005], spd: 1.2, sz: 24, col: '#d0d8e4', agg: true, z: 31, gb: 3, sh: 'golem', tint: 0xd4dce8, sc: 1.15 },
  apexk: { n: '정점의 기사', lv: 157, hp: 7550, atk: 620, def: 134, xp: 6830, gd: [635, 1050], spd: 1.6, sz: 18, col: '#e0ecff', agg: true, z: 32, gb: 3, sh: 'dknight', tint: 0xe0ecff },
  weaver: { n: '고리 짜는 자', lv: 159, hp: 8290, atk: 631, def: 115, xp: 7240, gd: [665, 1100], spd: 1.4, sz: 17, col: '#f0f4ff', agg: true, z: 32, gb: 3, rng: 6, sh: 'priest', tint: 0xf0f4ff },
  noera: { n: '고리를 엮은 자 노에라', lv: 160, hp: 36000, atk: 300, def: 122, xp: 700000, gd: [50000, 65000], spd: 1.4, sz: 34, col: '#e0f0ff', agg: true, z: 32, fly: true, boss: true, gb: 3, sh: 'queen', tint: 0xe4f0ff, sc: 1.45 },   // 14장 보스(4부 1막 마지막), fly: 제자리
  // ---- 74 15장 (구역 33 떠도는 하늘섬 · 34 먼 땅의 관문). 임시 그림: 다른 시트 + 색조. 14장 대비 체력 ×1.075, 공격 ×1.10, 경험치 ×1.12
  isleh: { n: '하늘섬 매', lv: 161, hp: 7180, atk: 644, def: 116, xp: 6410, gd: [605, 1000], spd: 2.6, sz: 16, col: '#e0f8e8', agg: true, z: 33, gb: 3, fly: true, sh: 'imp', tint: 0xe0f8e8, fast: true },
  driftw: { n: '떠도는 빛 망령', lv: 163, hp: 6960, atk: 657, def: 121, xp: 6790, gd: [620, 1035], spd: 2, sz: 18, col: '#d0f0e0', agg: true, z: 33, gb: 3, fly: true, sh: 'wraith', tint: 0xd0f0e0 },
  islgol: { n: '섬뿌리 골렘', lv: 165, hp: 7980, atk: 670, def: 144, xp: 7300, gd: [650, 1075], spd: 1.2, sz: 24, col: '#c8d8c8', agg: true, z: 33, gb: 3, sh: 'golem', tint: 0xccdccc, sc: 1.15 },
  gatek: { n: '관문의 기사', lv: 167, hp: 8120, atk: 682, def: 141, xp: 7650, gd: [680, 1120], spd: 1.6, sz: 18, col: '#d8ecdc', agg: true, z: 34, gb: 3, sh: 'dknight', tint: 0xd8ecdc },
  farsr: { n: '먼 땅의 예언자', lv: 169, hp: 8910, atk: 694, def: 121, xp: 8110, gd: [710, 1170], spd: 1.4, sz: 17, col: '#e8f8ec', agg: true, z: 34, gb: 3, rng: 6, sh: 'priest', tint: 0xe8f8ec },
  iseren: { n: '먼 땅의 문지기 이세른', lv: 170, hp: 38000, atk: 314, def: 128, xp: 820000, gd: [54000, 70000], spd: 1.4, sz: 34, col: '#d8f0e0', agg: true, z: 34, fly: true, boss: true, gb: 3, sh: 'dknight', tint: 0xdcf4e4, sc: 1.5 },   // 15장 보스(4부 2막 첫 장), fly: 제자리
  // ---- 76 16장 (구역 35 잿빛 왕관의 들 · 36 첫 왕관의 무덤). 임시 그림: 다른 시트 + 색조. 15장 대비 체력 ×1.075, 공격 ×1.10, 경험치 ×1.12
  ashcr: { n: '잿빛 들 까마귀', lv: 171, hp: 7720, atk: 708, def: 123, xp: 7180, gd: [640, 1060], spd: 2.6, sz: 16, col: '#e8dcc0', agg: true, z: 35, gb: 3, fly: true, sh: 'imp', tint: 0xe8dcc0, fast: true },
  crownw: { n: '왕관 그림자', lv: 173, hp: 7480, atk: 723, def: 128, xp: 7600, gd: [657, 1097], spd: 2, sz: 18, col: '#d8ccb0', agg: true, z: 35, gb: 3, fly: true, sh: 'wraith', tint: 0xd8ccb0 },
  ashgnt: { n: '재먼지 거인', lv: 175, hp: 8580, atk: 737, def: 151, xp: 8180, gd: [690, 1140], spd: 1.2, sz: 24, col: '#c8c0b0', agg: true, z: 35, gb: 3, sh: 'golem', tint: 0xccc4b4, sc: 1.15 },
  kaigd: { n: '첫 왕관의 근위병', lv: 177, hp: 8730, atk: 750, def: 148, xp: 8570, gd: [720, 1187], spd: 1.6, sz: 18, col: '#e0d4bc', agg: true, z: 36, gb: 3, sh: 'dknight', tint: 0xe0d4bc },
  ashsg: { n: '재를 읽는 현자', lv: 179, hp: 9580, atk: 763, def: 128, xp: 9080, gd: [753, 1240], spd: 1.4, sz: 17, col: '#f0e6d0', agg: true, z: 36, gb: 3, rng: 6, sh: 'priest', tint: 0xf0e6d0 },
  kairen: { n: '첫 왕관을 쓴 자 카이렌', lv: 180, hp: 40000, atk: 328, def: 134, xp: 960000, gd: [58000, 75000], spd: 1.4, sz: 34, col: '#e8dcc0', agg: true, z: 36, fly: true, boss: true, gb: 3, sh: 'lich', tint: 0xece0c4, sc: 1.5 },   // 16장 보스(4부 2막 끝), fly: 제자리
  // ---- 82 17장 (구역 37 잿풀 골짜기 · 38 첫 뿌리의 굴). 임시 그림: 다른 시트 + 색조. 16장 대비 체력 ×1.075, 공격 ×1.10, 경험치 ×1.12
  sprtw: { n: '잿풀 나비 정령', lv: 181, hp: 8300, atk: 779, def: 130, xp: 8040, gd: [700, 1160], spd: 2.6, sz: 16, col: '#c8e8b0', agg: true, z: 37, gb: 3, fly: true, sh: 'imp', tint: 0xc8e8b0, fast: true },
  rootw: { n: '뿌리 그림자', lv: 183, hp: 8040, atk: 795, def: 135, xp: 8510, gd: [720, 1200], spd: 2, sz: 18, col: '#a8c890', agg: true, z: 37, gb: 3, fly: true, sh: 'wraith', tint: 0xa8c890 },
  mossg: { n: '이끼 거인', lv: 185, hp: 9220, atk: 811, def: 158, xp: 9160, gd: [755, 1250], spd: 1.2, sz: 24, col: '#98b880', agg: true, z: 37, gb: 3, sh: 'golem', tint: 0x9cbc84, sc: 1.15 },
  rootk: { n: '뿌리 감긴 기사', lv: 187, hp: 9380, atk: 825, def: 155, xp: 9600, gd: [790, 1300], spd: 1.6, sz: 18, col: '#b0d098', agg: true, z: 38, gb: 3, sh: 'dknight', tint: 0xb0d098 },
  seedp: { n: '씨앗을 읽는 자', lv: 189, hp: 10300, atk: 839, def: 135, xp: 10170, gd: [825, 1360], spd: 1.4, sz: 17, col: '#d8f0c0', agg: true, z: 38, gb: 3, rng: 6, sh: 'priest', tint: 0xd8f0c0 },
  veyra: { n: '첫 뿌리의 어머니 베이라', lv: 190, hp: 43000, atk: 342, def: 140, xp: 1075000, gd: [62000, 80000], spd: 1.4, sz: 34, col: '#c8e8b0', agg: true, z: 38, fly: true, boss: true, gb: 3, sh: 'queen', tint: 0xccecb4, sc: 1.5 },   // 17장 보스(5부 1막), fly: 제자리
  queen: { n: '가라앉은 여왕 세르벨', lv: 40, hp: 14000, atk: 130, def: 46, xp: 30000, gd: [4000, 6000], spd: 1.4, sz: 30, col: '#6fd6e8', agg: true, z: 7, fly: true, boss: true, gb: 2 },
};
/** 'cpot' = 줍는 사람 직업의 2단 물약(14b, Lv 10+ 일반 몬스터) */
export const DROP: Record<string, [string, number][]> = {
  jelly: [['red', .25]], rat: [['red', .3], ['dagger', .04], ['ret', .04]],
  wolf: [['red', .35], ['blue', .15], ['leather', .05], ['ret', .06]], gob: [['red', .35], ['blue', .2], ['sword', .03], ['sw', .02]],
  skel: [['red', .4], ['blue', .25], ['chain', .03], ['sw', .04], ['sa', .05], ['ring1', .0022], ['neck1', .0022], ['haste2', .004], ['cpot', .006]], wraith: [['blue', .35], ['red', .3], ['great', .02], ['sw', .05], ['sa', .05], ['ring1', .0022], ['neck1', .0022], ['haste2', .004], ['cpot', .006]],
  imp: [['red', .4], ['blue', .3], ['plate', .02], ['sw', .06], ['sa', .06], ['ring2', .0026], ['neck2', .0026], ['haste2', .004], ['cpot', .006]],
  wyrm: [['ember', 1], ['sw', 1], ['sw', .6], ['sa', 1], ['plate', .4], ['ashen', .4], ['ring3', .3], ['neck3', .3], ['gale', .08]],
  ghoul: [['red', .45], ['blue', .3], ['great', .03], ['plate', .025], ['sw', .07], ['sa', .07], ['ring2', .0026], ['neck2', .0026], ['haste2', .004], ['cpot', .006]],
  dknight: [['red', .45], ['blue', .35], ['great', .04], ['plate', .04], ['chain', .05], ['sw', .08], ['sa', .08], ['ring2', .0026], ['neck2', .0026], ['haste2', .004], ['cpot', .006]],
  lich: [['great', 1], ['plate', 1], ['ember', .5], ['sw', 1], ['sw', 1], ['sa', 1], ['sa', .6], ['ashen', .5], ['ring3', .5], ['neck3', .5]],
  leech: [['red', .45], ['blue', .35], ['sw', .08], ['sa', .08], ['ring3', .0022], ['neck3', .0022], ['haste2', .004], ['cpot', .006]],
  golem: [['red', .45], ['blue', .35], ['ashen', .02], ['sw', .09], ['sa', .1], ['ring3', .0024], ['neck3', .0024], ['haste2', .004], ['cpot', .006]],
  drown: [['red', .5], ['blue', .35], ['ember', .02], ['tidep', .006], ['sw', .1], ['sa', .1], ['ring4', .0024], ['neck4', .0024], ['haste2', .004], ['cpot', .006]],
  priest: [['red', .5], ['blue', .45], ['tide', .004], ['tidep', .006], ['sw', .1], ['sa', .1], ['ring4', .0026], ['neck4', .0026], ['haste2', .004], ['cpot', .006]],
  scale: [['red', .5], ['blue', .4], ['sw', .1], ['sa', .1], ['ring5', .0022], ['neck5', .0022], ['haste2', .004], ['cpot', .006]],
  obsid: [['red', .5], ['blue', .4], ['tidep', .02], ['sw', .1], ['sa', .11], ['ring5', .0024], ['neck5', .0024], ['haste2', .004], ['cpot', .006]],
  pilgr: [['red', .55], ['blue', .4], ['tide', .02], ['obsp', .006], ['sw', .11], ['sa', .11], ['ring5', .0024], ['neck5', .0024], ['haste2', .004], ['cpot', .006]],
  pyre: [['red', .55], ['blue', .5], ['ignw', .004], ['obsp', .006], ['sw', .11], ['sa', .11], ['ring5', .0026], ['neck5', .0026], ['haste2', .004], ['cpot', .006]],
  ignar: [['ignw', .6], ['obsp', 1], ['sw', 1], ['sw', 1], ['sa', 1], ['sa', 1], ['ring5', .5], ['neck5', .5], ['tide', .5]],
  frwolf: [['red', .55], ['blue', .4], ['sw', .11], ['sa', .11], ['ring6', .0022], ['neck6', .0022], ['haste2', .004], ['cpot', .006]],
  frost: [['red', .55], ['blue', .45], ['obsp', .02], ['sw', .11], ['sa', .11], ['ring6', .0024], ['neck6', .0024], ['haste2', .004], ['cpot', .006]],
  yeti: [['red', .55], ['blue', .4], ['ignw', .02], ['sw', .12], ['sa', .12], ['ring6', .0024], ['neck6', .0024], ['haste2', .004], ['cpot', .006]],
  rimek: [['red', .6], ['blue', .45], ['ignw', .02], ['rimep', .006], ['sw', .12], ['sa', .12], ['ring6', .0024], ['neck6', .0024], ['haste2', .004], ['cpot', .006]],
  witch: [['red', .6], ['blue', .5], ['rimeb', .004], ['rimep', .006], ['sw', .12], ['sa', .12], ['ring6', .0026], ['neck6', .0026], ['haste2', .004], ['cpot', .006]],
  stgob: [['red', .55], ['blue', .4], ['sw', .11], ['sa', .11], ['ring7', .0022], ['neck7', .0022], ['haste2', .004], ['cpot', .006]],
  spark: [['red', .55], ['blue', .45], ['rimep', .02], ['sw', .11], ['sa', .11], ['ring7', .0024], ['neck7', .0024], ['haste2', .004], ['cpot', .006]],
  stgol: [['red', .55], ['blue', .4], ['rimeb', .02], ['sw', .12], ['sa', .12], ['ring7', .0024], ['neck7', .0024], ['haste2', .004], ['cpot', .006]],
  crownk: [['red', .6], ['blue', .45], ['rimeb', .02], ['stormp', .006], ['sw', .12], ['sa', .12], ['ring7', .0024], ['neck7', .0024], ['haste2', .004], ['cpot', .006]],
  herald: [['red', .6], ['blue', .5], ['stormb', .004], ['stormp', .006], ['sw', .12], ['sa', .12], ['ring7', .0026], ['neck7', .0026], ['haste2', .004], ['cpot', .006]],
  vhound: [['red', .55], ['blue', .4], ['sw', .11], ['sa', .11], ['ring8', .0022], ['neck8', .0022], ['haste2', .004], ['cpot', .006]],
  vwraith: [['red', .55], ['blue', .45], ['stormp', .02], ['sw', .11], ['sa', .11], ['ring8', .0024], ['neck8', .0024], ['haste2', .004], ['cpot', .006]],
  vgiant: [['red', .55], ['blue', .4], ['stormb', .02], ['sw', .12], ['sa', .12], ['ring8', .0024], ['neck8', .0024], ['haste2', .004], ['cpot', .006]],
  vknight: [['red', .6], ['blue', .45], ['stormb', .02], ['voidp', .006], ['sw', .12], ['sa', .12], ['ring8', .0024], ['neck8', .0024], ['haste2', .004], ['cpot', .006]],
  oracle: [['red', .6], ['blue', .5], ['voidb', .004], ['voidp', .006], ['sw', .12], ['sa', .12], ['ring8', .0026], ['neck8', .0026], ['haste2', .004], ['cpot', .006]],
  glskel: [['red', .55], ['blue', .4], ['sw', .11], ['sa', .11], ['ring9', .0022], ['neck9', .0022], ['haste2', .004], ['cpot', .006]],
  crystal: [['red', .55], ['blue', .45], ['voidp', .02], ['sw', .11], ['sa', .11], ['ring9', .0024], ['neck9', .0024], ['haste2', .004], ['cpot', .006]],
  mirage: [['red', .55], ['blue', .4], ['voidb', .02], ['sw', .12], ['sa', .12], ['ring9', .0024], ['neck9', .0024], ['haste2', .004], ['cpot', .006]],
  starkn: [['red', .6], ['blue', .45], ['voidb', .02], ['starp', .006], ['sw', .12], ['sa', .12], ['ring9', .0024], ['neck9', .0024], ['haste2', .004], ['cpot', .006]],
  astro: [['red', .6], ['blue', .5], ['starb', .004], ['starp', .006], ['sw', .12], ['sa', .12], ['ring9', .0026], ['neck9', .0026], ['haste2', .004], ['cpot', .006]],
  elion: [['starb', .6], ['starp', 1], ['sw', 1], ['sw', 1], ['sa', 1], ['sa', 1], ['ring9', .5], ['neck9', .5], ['voidb', .5]],
  ashwg: [['red', .55], ['blue', .4], ['sw', .12], ['sa', .12], ['ring10', .0022], ['neck10', .0022], ['haste2', .004], ['cpot', .006]],
  cinder: [['red', .55], ['blue', .45], ['starp', .02], ['sw', .12], ['sa', .12], ['ring10', .0024], ['neck10', .0024], ['haste2', .004], ['cpot', .006]],
  husk: [['red', .55], ['blue', .4], ['starb', .02], ['sw', .12], ['sa', .12], ['ring10', .0024], ['neck10', .0024], ['haste2', .004], ['cpot', .006]],
  crowng: [['red', .6], ['blue', .45], ['starb', .02], ['originp', .006], ['sw', .13], ['sa', .13], ['ring10', .0024], ['neck10', .0024], ['haste2', .004], ['cpot', .006]],
  seer: [['red', .6], ['blue', .5], ['originb', .004], ['originp', .006], ['sw', .13], ['sa', .13], ['ring10', .0026], ['neck10', .0026], ['haste2', .004], ['cpot', .006]],
  orden: [['originb', .6], ['originp', 1], ['sw', 1], ['sw', 1], ['sa', 1], ['sa', 1], ['ring10', .5], ['neck10', .5], ['bsw', .3], ['bsa', .3]],
  ashhd: [['red', .55], ['blue', .4], ['sw', .12], ['sa', .12], ['ring11', .0022], ['neck11', .0022], ['haste2', .004], ['cpot', .006]],
  saltw: [['red', .55], ['blue', .45], ['originp', .02], ['sw', .12], ['sa', .12], ['ring11', .0024], ['neck11', .0024], ['haste2', .004], ['cpot', .006]],
  reefg: [['red', .55], ['blue', .4], ['originb', .02], ['sw', .12], ['sa', .12], ['ring11', .0024], ['neck11', .0024], ['haste2', .004], ['cpot', .006]],
  silkn: [['red', .6], ['blue', .45], ['originb', .02], ['silentp', .006], ['sw', .13], ['sa', .13], ['ring11', .0024], ['neck11', .0024], ['haste2', .004], ['cpot', .006]],
  keeper: [['red', .6], ['blue', .5], ['silentb', .004], ['silentp', .006], ['sw', .13], ['sa', .13], ['ring11', .0026], ['neck11', .0026], ['haste2', .004], ['cpot', .006]],
  velas: [['silentb', .6], ['silentp', 1], ['sw', 1], ['sw', 1], ['sa', 1], ['sa', 1], ['ring11', .5], ['neck11', .5], ['bsw', .3], ['bsa', .3]],
  skyhk: [['red', .55], ['blue', .4], ['sw', .12], ['sa', .12], ['ring12', .0022], ['neck12', .0022], ['haste2', .004], ['cpot', .006]],
  emberw: [['red', .55], ['blue', .45], ['silentp', .02], ['sw', .12], ['sa', .12], ['ring12', .0024], ['neck12', .0024], ['haste2', .004], ['cpot', .006]],
  skygol: [['red', .55], ['blue', .4], ['silentb', .02], ['sw', .12], ['sa', .12], ['ring12', .0024], ['neck12', .0024], ['haste2', .004], ['cpot', .006]],
  flamek: [['red', .6], ['blue', .45], ['silentb', .02], ['flamep', .006], ['sw', .13], ['sa', .13], ['ring12', .0024], ['neck12', .0024], ['haste2', .004], ['cpot', .006]],
  pyrem: [['red', .6], ['blue', .5], ['flameb', .004], ['flamep', .006], ['sw', .13], ['sa', .13], ['ring12', .0026], ['neck12', .0026], ['haste2', .004], ['cpot', .006]],
  ashara: [['flameb', .6], ['flamep', 1], ['sw', 1], ['sw', 1], ['sa', 1], ['sa', 1], ['ring12', .5], ['neck12', .5], ['bsw', .3], ['bsa', .3]],
  embrg: [['red', .55], ['blue', .4], ['sw', .12], ['sa', .12], ['ring13', .0022], ['neck13', .0022], ['haste2', .004], ['cpot', .006]],
  dawnw: [['red', .55], ['blue', .45], ['flamep', .02], ['sw', .12], ['sa', .12], ['ring13', .0024], ['neck13', .0024], ['haste2', .004], ['cpot', .006]],
  ashtr: [['red', .55], ['blue', .4], ['flameb', .02], ['sw', .12], ['sa', .12], ['ring13', .0024], ['neck13', .0024], ['haste2', .004], ['cpot', .006]],
  dawnk: [['red', .6], ['blue', .45], ['flameb', .02], ['dawnp', .006], ['sw', .13], ['sa', .13], ['ring13', .0024], ['neck13', .0024], ['haste2', .004], ['cpot', .006]],
  choir: [['red', .6], ['blue', .5], ['dawnb', .004], ['dawnp', .006], ['sw', .13], ['sa', .13], ['ring13', .0026], ['neck13', .0026], ['haste2', .004], ['cpot', .006]],
  riel: [['dawnb', .6], ['dawnp', 1], ['sw', 1], ['sw', 1], ['sa', 1], ['sa', 1], ['ring13', .5], ['neck13', .5], ['bsw', .3], ['bsa', .3]],
  lightb: [['red', .55], ['blue', .4], ['sw', .12], ['sa', .12], ['ring14', .0022], ['neck14', .0022], ['haste2', .004], ['cpot', .006]],
  sunw: [['red', .55], ['blue', .45], ['dawnp', .02], ['sw', .12], ['sa', .12], ['ring14', .0024], ['neck14', .0024], ['haste2', .004], ['cpot', .006]],
  brgol: [['red', .55], ['blue', .4], ['dawnb', .02], ['sw', .12], ['sa', .12], ['ring14', .0024], ['neck14', .0024], ['haste2', .004], ['cpot', .006]],
  dawng: [['red', .6], ['blue', .45], ['dawnb', .02], ['sunp', .006], ['sw', .13], ['sa', .13], ['ring14', .0024], ['neck14', .0024], ['haste2', .004], ['cpot', .006]],
  sunpr: [['red', .6], ['blue', .5], ['sunb', .004], ['sunp', .006], ['sw', .13], ['sa', .13], ['ring14', .0026], ['neck14', .0026], ['haste2', .004], ['cpot', .006]],
  solen: [['sunb', .6], ['sunp', 1], ['sw', 1], ['sw', 1], ['sa', 1], ['sa', 1], ['ring14', .5], ['neck14', .5], ['bsw', .3], ['bsa', .3]],
  halow: [['red', .55], ['blue', .4], ['sw', .12], ['sa', .12], ['ring15', .0022], ['neck15', .0022], ['haste2', .004], ['cpot', .006]],
  mistw: [['red', .55], ['blue', .45], ['sunp', .02], ['sw', .12], ['sa', .12], ['ring15', .0024], ['neck15', .0024], ['haste2', .004], ['cpot', .006]],
  crgol: [['red', .55], ['blue', .4], ['sunb', .02], ['sw', .12], ['sa', .12], ['ring15', .0024], ['neck15', .0024], ['haste2', .004], ['cpot', .006]],
  halok: [['red', .6], ['blue', .45], ['sunb', .02], ['haloa', .006], ['sw', .13], ['sa', .13], ['ring15', .0024], ['neck15', .0024], ['haste2', .004], ['cpot', .006]],
  halopr: [['red', .6], ['blue', .5], ['halob', .004], ['haloa', .006], ['sw', .13], ['sa', .13], ['ring15', .0026], ['neck15', .0026], ['haste2', .004], ['cpot', .006]],
  cloudw: [['red', .55], ['blue', .4], ['sw', .12], ['sa', .12], ['ring16', .0022], ['neck16', .0022], ['haste2', .004], ['cpot', .006]],
  ringw: [['red', .55], ['blue', .45], ['haloa', .02], ['sw', .12], ['sa', .12], ['ring16', .0024], ['neck16', .0024], ['haste2', .004], ['cpot', .006]],
  clgol: [['red', .55], ['blue', .4], ['halob', .02], ['sw', .12], ['sa', .12], ['ring16', .0024], ['neck16', .0024], ['haste2', .004], ['cpot', .006]],
  apexk: [['red', .6], ['blue', .45], ['halob', .02], ['noeraa', .006], ['sw', .13], ['sa', .13], ['ring16', .0024], ['neck16', .0024], ['haste2', .004], ['cpot', .006]],
  weaver: [['red', .6], ['blue', .5], ['noerab', .004], ['noeraa', .006], ['sw', .13], ['sa', .13], ['ring16', .0026], ['neck16', .0026], ['haste2', .004], ['cpot', .006]],
  noera: [['noerab', .6], ['noeraa', 1], ['sw', 1], ['sw', 1], ['sa', 1], ['sa', 1], ['ring16', .5], ['neck16', .5], ['bsw', .4], ['bsa', .4]],
  isleh: [['red', .55], ['blue', .4], ['sw', .12], ['sa', .12], ['ring17', .0022], ['neck17', .0022], ['haste2', .004], ['cpot', .006]],
  driftw: [['red', .55], ['blue', .45], ['noeraa', .02], ['sw', .12], ['sa', .12], ['ring17', .0024], ['neck17', .0024], ['haste2', .004], ['cpot', .006]],
  islgol: [['red', .55], ['blue', .4], ['noerab', .02], ['sw', .12], ['sa', .12], ['ring17', .0024], ['neck17', .0024], ['haste2', .004], ['cpot', .006]],
  gatek: [['red', .6], ['blue', .45], ['noerab', .02], ['isera', .006], ['sw', .13], ['sa', .13], ['ring17', .0024], ['neck17', .0024], ['haste2', .004], ['cpot', .006]],
  farsr: [['red', .6], ['blue', .5], ['iserb', .004], ['isera', .006], ['sw', .13], ['sa', .13], ['ring17', .0026], ['neck17', .0026], ['haste2', .004], ['cpot', .006]],
  iseren: [['iserb', .6], ['isera', 1], ['sw', 1], ['sw', 1], ['sa', 1], ['sa', 1], ['ring17', .5], ['neck17', .5], ['bsw', .45], ['bsa', .45]],
  ashcr: [['red', .55], ['blue', .4], ['sw', .12], ['sa', .12], ['ring18', .0022], ['neck18', .0022], ['haste2', .004], ['cpot', .006]],
  crownw: [['red', .55], ['blue', .45], ['isera', .02], ['sw', .12], ['sa', .12], ['ring18', .0024], ['neck18', .0024], ['haste2', .004], ['cpot', .006]],
  ashgnt: [['red', .55], ['blue', .4], ['iserb', .02], ['sw', .12], ['sa', .12], ['ring18', .0024], ['neck18', .0024], ['haste2', .004], ['cpot', .006]],
  kaigd: [['red', .6], ['blue', .45], ['iserb', .02], ['kaira', .006], ['sw', .13], ['sa', .13], ['ring18', .0024], ['neck18', .0024], ['haste2', .004], ['cpot', .006]],
  ashsg: [['red', .6], ['blue', .5], ['kairb', .004], ['kaira', .006], ['sw', .13], ['sa', .13], ['ring18', .0026], ['neck18', .0026], ['haste2', .004], ['cpot', .006]],
  kairen: [['kairb', .6], ['kaira', 1], ['sw', 1], ['sw', 1], ['sa', 1], ['sa', 1], ['ring18', .5], ['neck18', .5], ['bsw', .5], ['bsa', .5]],
  sprtw: [['red', .55], ['blue', .4], ['sw', .12], ['sa', .12], ['ring19', .0022], ['neck19', .0022], ['haste2', .004], ['cpot', .006]],
  rootw: [['red', .55], ['blue', .45], ['kaira', .02], ['sw', .12], ['sa', .12], ['ring19', .0024], ['neck19', .0024], ['haste2', .004], ['cpot', .006]],
  mossg: [['red', .55], ['blue', .4], ['kairb', .02], ['sw', .12], ['sa', .12], ['ring19', .0024], ['neck19', .0024], ['haste2', .004], ['cpot', .006]],
  rootk: [['red', .6], ['blue', .45], ['kairb', .02], ['veya', .006], ['sw', .13], ['sa', .13], ['ring19', .0024], ['neck19', .0024], ['haste2', .004], ['cpot', .006]],
  seedp: [['red', .6], ['blue', .5], ['veyb', .004], ['veya', .006], ['sw', .13], ['sa', .13], ['ring19', .0026], ['neck19', .0026], ['haste2', .004], ['cpot', .006]],
  veyra: [['veyb', .6], ['veya', 1], ['sw', 1], ['sw', 1], ['sa', 1], ['sa', 1], ['ring19', .5], ['neck19', .5], ['bsw', .55], ['bsa', .55]],
  seraph: [['halob', .6], ['haloa', 1], ['sw', 1], ['sw', 1], ['sa', 1], ['sa', 1], ['ring15', .5], ['neck15', .5], ['bsw', .35], ['bsa', .35]],
  nyx: [['voidb', .6], ['voidp', 1], ['sw', 1], ['sw', 1], ['sa', 1], ['sa', 1], ['ring8', .5], ['neck8', .5], ['stormb', .5]],
  aurel: [['stormb', .6], ['stormp', 1], ['sw', 1], ['sw', 1], ['sa', 1], ['sa', 1], ['ring7', .5], ['neck7', .5], ['rimeb', .5]],
  halv: [['rimeb', .6], ['rimep', 1], ['sw', 1], ['sw', 1], ['sa', 1], ['sa', 1], ['ring6', .5], ['neck6', .5], ['ignw', .5]],
  queen: [['tide', .6], ['tidep', 1], ['sw', 1], ['sw', 1], ['sa', 1], ['sa', 1], ['ring4', .5], ['neck4', .5], ['ember', .5], ['wave', .08]],
};
export const COUNTS: Record<string, number> = { jelly: 22, rat: 14, wolf: 16, gob: 12, skel: 14, wraith: 10, imp: 12, wyrm: 1, ghoul: 16, dknight: 12, lich: 1, leech: 18, golem: 12, drown: 14, priest: 12, queen: 1, scale: 18, obsid: 12, pilgr: 14, pyre: 12, ignar: 1, frwolf: 18, frost: 12, yeti: 12, rimek: 14, witch: 12, halv: 1, stgob: 18, spark: 12, stgol: 12, crownk: 14, herald: 12, aurel: 1, vhound: 18, vwraith: 12, vgiant: 12, vknight: 14, oracle: 12, nyx: 1, glskel: 18, crystal: 12, mirage: 12, starkn: 14, astro: 12, elion: 1, ashwg: 18, cinder: 12, husk: 12, crowng: 14, seer: 12, orden: 1, ashhd: 18, saltw: 12, reefg: 12, silkn: 14, keeper: 12, velas: 1, skyhk: 18, emberw: 12, skygol: 12, flamek: 14, pyrem: 12, ashara: 1, embrg: 18, dawnw: 12, ashtr: 12, dawnk: 14, choir: 12, riel: 1, lightb: 18, sunw: 12, brgol: 12, dawng: 14, sunpr: 12, solen: 1, halow: 18, mistw: 12, crgol: 12, halok: 14, halopr: 12, seraph: 1, cloudw: 18, ringw: 12, clgol: 12, apexk: 14, weaver: 12, noera: 1, isleh: 18, driftw: 12, islgol: 12, gatek: 14, farsr: 12, iseren: 1, ashcr: 18, crownw: 12, ashgnt: 12, kaigd: 14, ashsg: 12, kairen: 1, sprtw: 18, rootw: 12, mossg: 12, rootk: 14, seedp: 12, veyra: 1 };
export const ZN = ['평온의 마을 로아', '바람 언덕', '검은 숲', '무너진 성채', '잿불 협곡', '잿빛 지하 성채', '물에 잠긴 외곽', '수몰 왕궁', '잿불 전장', '그을린 황무지', '잿불 심연', '잿눈 설원', '얼어붙은 왕릉', '폭풍 절벽', '잿빛 왕좌', '공허 해안', '공허의 성소', '유리 사막', '별빛 신전', '잿하늘 고원', '근원의 제단', '재빛 해협', '침묵의 탑', '부서진 하늘길', '첫 불의 옥좌', '불씨의 정원', '새벽의 대성당', '빛바랜 성벽 길', '여명의 왕좌', '빛고리 고원', '고리의 성소', '운해의 계단', '고리의 정점', '떠도는 하늘섬', '먼 땅의 관문', '잿빛 왕관의 들', '첫 왕관의 무덤', '잿풀 골짜기', '첫 뿌리의 굴'];
export const ZC = ['#f1e3c2', '#c6eb9c', '#9bd394', '#c0cbf0', '#ff9a6a', '#c8a8ff', '#8fd8d0', '#6fb8e8', '#ffb070', '#e0a070', '#ff7a4a', '#d8e8f8', '#9fc8f0', '#c8ccd8', '#ffe680', '#a898d0', '#c890ff', '#f4e8c8', '#dce8ff', '#e0c8b8', '#ffc890', '#c8d4e0', '#a8c0d8', '#f0d8c0', '#ffb070', '#ffd890', '#ffe8a8', '#fff0a8', '#ffd060', '#f4f8e0', '#fff4c8', '#e8f4ff', '#e0f0ff', '#e0f8e8', '#d8f0e0', '#e8dcc0', '#e0d4bc', '#c8e8b0', '#b8d8a0'];
