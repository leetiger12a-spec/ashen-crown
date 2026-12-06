// 게임 데이터 정의: 아이템, 몬스터, 드롭 테이블, 지역
// k: 소모품(use) 또는 장착 칸 종류. 새 장착 칸은 여기에 추가한다 (wep 무기 · arm 방어구 · ring 반지 · neck 목걸이)
export type ItemKind = 'use' | 'wep' | 'arm' | 'ring' | 'neck';
export type SlotKind = Exclude<ItemKind, 'use'>;
export interface ItemDef { n: string; k: ItemKind; col: string; price: number; desc?: string; atk?: number; def?: number; hp?: number }

export const IT: Record<string, ItemDef> = {
  red: { n: '붉은 물약', k: 'use', col: '#e04848', price: 25, desc: '체력 회복' },
  blue: { n: '푸른 물약', k: 'use', col: '#4b7be0', price: 40, desc: '마나 40 회복' },
  ret: { n: '귀환 주문서', k: 'use', col: '#d8c8a0', price: 60, desc: '즉시 마을로 귀환' },
  sw: { n: '무기 강화 주문서', k: 'use', col: '#e8c15a', price: 320, desc: '무기 +1 · +6부터는 실패 시 증발' },
  sa: { n: '갑옷 강화 주문서', k: 'use', col: '#7fd0e8', price: 260, desc: '갑옷 +1 · +4부터는 실패 시 증발' },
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
  neck3: { n: '잿불 목걸이', k: 'neck', def: 4, hp: 90, col: '#ff7a3d', price: 9600 },
};
export const SHOP = ['red', 'blue', 'ret', 'sw', 'sa', 'leather', 'sword', 'chain'];

export interface MonDef {
  n: string; lv: number; hp: number; atk: number; def: number; xp: number; gd: [number, number];
  spd: number; sz: number; col: string; agg?: boolean; z: number; fly?: boolean; boss?: boolean; gb?: number;   // gb: 장비 등급 보너스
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
};
export const DROP: Record<string, [string, number][]> = {
  jelly: [['red', .25]], rat: [['red', .3], ['dagger', .04], ['ret', .04]],
  wolf: [['red', .35], ['blue', .15], ['leather', .05], ['ret', .06]], gob: [['red', .35], ['blue', .2], ['sword', .03], ['sw', .02]],
  skel: [['red', .4], ['blue', .25], ['chain', .03], ['sw', .04], ['sa', .05], ['ring1', .0022], ['neck1', .0022]], wraith: [['blue', .35], ['red', .3], ['great', .02], ['sw', .05], ['sa', .05], ['ring1', .0022], ['neck1', .0022]],
  imp: [['red', .4], ['blue', .3], ['plate', .02], ['sw', .06], ['sa', .06], ['ring2', .0026], ['neck2', .0026]],
  wyrm: [['ember', 1], ['sw', 1], ['sw', .6], ['sa', 1], ['plate', .4], ['ashen', .4], ['ring3', .3], ['neck3', .3]],
  ghoul: [['red', .45], ['blue', .3], ['great', .03], ['plate', .025], ['sw', .07], ['sa', .07], ['ring2', .0026], ['neck2', .0026]],
  dknight: [['red', .45], ['blue', .35], ['great', .04], ['plate', .04], ['chain', .05], ['sw', .08], ['sa', .08], ['ring2', .0026], ['neck2', .0026]],
  lich: [['great', 1], ['plate', 1], ['ember', .5], ['sw', 1], ['sw', 1], ['sa', 1], ['sa', .6], ['ashen', .5], ['ring3', .5], ['neck3', .5]],
};
export const COUNTS: Record<string, number> = { jelly: 22, rat: 14, wolf: 16, gob: 12, skel: 14, wraith: 10, imp: 12, wyrm: 1, ghoul: 16, dknight: 12, lich: 1 };
export const ZN = ['평온의 마을 로아', '바람 언덕', '검은 숲', '무너진 성채', '잿불 협곡', '잿빛 지하 성채'];
export const ZC = ['#f1e3c2', '#c6eb9c', '#9bd394', '#c0cbf0', '#ff9a6a', '#c8a8ff'];
