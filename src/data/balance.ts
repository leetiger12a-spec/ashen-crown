// 밸런스 수치 모음 (설계서 docs/design/01-balance.md). 성장·경제·보스 숫자는 여기서만 바꾼다.
// tools/balance.ts 가 이 파일을 직접 읽어 기준표를 계산한다.

/** 경험치 곡선: 기본 22×Lv^1.85 에 레벨이 오를수록 커지는 배율(Lv1 ×1 → Lv28 ×(1+XP_RAMP)) */
export const XP_BASE = 22, XP_EXP = 1.85, XP_RAMP = 15;
export const xpMul = (l: number) => 1 + XP_RAMP * Math.min(1, (l - 1) / 27);
export const need = (l: number) => Math.floor(XP_BASE * l ** XP_EXP * xpMul(l));
/** 바뀌기 전 경험치 곡선(저장본 변환용). 버전 0 = 01 이전, 버전 1 = 01 (XP_RAMP 9.9) */
export const needV0 = (l: number) => Math.floor(22 * l ** 1.85);
export const needV1 = (l: number) => Math.floor(22 * l ** 1.85 * (1 + 9.9 * Math.min(1, (l - 1) / 27)));
export const needV2 = (l: number) => Math.floor(22 * l ** 1.85 * (1 + 13.5 * Math.min(1, (l - 1) / 27)));
export const needOf = (ver: number, l: number) => ver >= 2 ? needV2(l) : ver >= 1 ? needV1(l) : needV0(l);
/** 저장본 밸런스 버전. 바꾸면 load() 에서 진행 경험치를 비율로 변환 (2 = 02 장비 확장: XP_RAMP 13.5, 3 = 자동 사냥 멈춤 수정 후 재측정: XP_RAMP 15) */
export const BAL_VER = 3;

/** 14 속도 체계(docs/design/14-speed.md): 기본은 느리게, 빠름은 물약·장비·스킬로.
 *  base 이동 칸/초(?spd= 로 시뮬 A/B 덮어쓰기). 1단 이동·공격 ×t1, 2단 공격 ×t2, 마법사 시전 ×cast2, 둔화 이동 ×slow(1단과 상쇄) */
export const MOVE = { base: +(typeof location !== 'undefined' && new URLSearchParams(location.search).get('spd') || 0) || 3.5 };
export const HASTE = { t1: 1.25, t2: 1.15, cast2: 1.2, cdM: .9, slow: .7, mvCap: 1.4, asCap: 1.5 };
/** 14c 둔화: 물의 사제·잿불 무녀 원거리 공격이 맞으면 확률 p 로 t 초 이동 ×HASTE.slow (1단 가속과 상쇄) */
export const SLOW = { p: .25, t: 3 };
/** 14d 사냥터 속도 규칙: 추격 속도 = spd × k. 일반 몬스터는 기본 이동의 norm 이하(카이팅 가능), fast 표시 몬스터(4장부터)는 fast 이하 → 1단 가속의 가치 */
export const CHASE = { k: 1.15, norm: .8, fast: .95 };

/** 물약 */
export const POT = {
  redCd: 2,        // 레드 포션 재사용 대기(초)
  redPct: .25,     // 최대 체력 대비 회복
  blueCd: 1,       // 블루 포션 재사용 대기(초)
  blueMp: 40,      // 마나 회복
};

/** 실측 보정: 자동 사냥 시뮬레이션(직업 3 × 사냥터 8, 각 5분, 02 컬렉션·장신구 반영) 분당 경험치 ÷ 계산값(스킬 제외)의 중앙값. 01 1.3 → 02 1.45(멈춤 버그 포함) → 2026-12-06 멈춤 수정 후 2회 48조합 1.66 */
export const SIM_FACTOR = 1.66;
/** 실사냥 분당 수입 추정(계산값을 레벨 함수로 맞추고 실측 보정): 휴식 보상 기준 */
/** 31 고레벨 보정: 위 식은 Lv 30 까지 맞춘 것이라 Lv 70~100 에서 실제 사냥(balance 표 × SIM_FACTOR)의 55~65% 였음 → Lv 30 위로 (lv/30)^0.4 를 곱해 전 구간 약 90% */
export const hiMul = (lv: number) => Math.max(1, lv / 30) ** .4;
export const huntXpMin = (lv: number) => 37.3 * lv ** 1.21 * SIM_FACTOR * hiMul(lv);
export const huntGoldMin = (lv: number) => 17 * lv * SIM_FACTOR * hiMul(lv);
/** 휴식 보상: 실사냥의 비율, 최대 분, 이보다 짧게 쉬었으면 창 없이 바로 받는 분. 232: 20%·8시간 → 50%·12시간 */
export const OFFLINE = { ratio: .5, maxMin: 720, quiet: 10 };

/** 강화 스크롤 가격 = 권장 사용 레벨대 사냥 5분 수입 */
export const ENCHANT_PRICE = { sw: 1500, sa: 1200 };
/** 29 몬스터 도감: 종마다 처치 수 단계(일반·보스), 단계 보상 = 골드(몬스터 Lv × gold × 배율) + 물건 */
export const DEX = { tiers: [50, 300, 1500], boss: [1, 5, 20], gold: 120, mul: [1, 4, 15] };
/** 43 도감 구간 완성: 보스까지 한 구간의 모든 종이 ★1(1단계) / ★3 이면 보상. 골드 = 보스 레벨 × gold[단계], 주문서 무기·갑옷 1장씩(2단계는 축복) */
export const DEXC = { gold: [600, 3000] };
/** 30 장비 분해·제작: 애쉬 더스트 = 상점가 ÷ per × 등급 판매 배율, 블레스드 스크롤 제작 = 애쉬 더스트 + 골드 */
/** 52 장신구 강화: 반지·목걸이 +0→+5, 애쉬 더스트 + 골드. 실패해도 그대로(재료만 소모). 1단계당 장신구 기본 수치 +8% */
export const ACC = { max: 5, dust: [200, 400, 700, 1100, 1600], gold: [20000, 40000, 80000, 150000, 250000], p: [1, .9, .75, .6, .45], per: .08 };
/** 53 자동 사냥 물약 보충: 물약이 떨어져 귀환하면 마을에서 빨간 물약을 사고(골드의 최대 50%, 최대 100개) 리턴 스크롤 1장을 챙겨 사냥터로 돌아간다. 10개도 못 사면 멈춤 */
/** 184 사냥터 바로 이동 값: base + lv × 그 사냥터 최저 레벨 */
export const HZGO = { base: 60, lv: 8 };
export const REFILL = { n: 100, min: 10, budget: .5, ret: 1 };
export const SALV = { per: 1000, craft: { bsw: { dust: 1500, gold: 100000 }, bsa: { dust: 1500, gold: 100000 }, gsw: { dust: 4000, gold: 300000 }, gsa: { dust: 4000, gold: 300000 } } as Record<string, { dust: number; gold: number }> };
export const ENCH = { safeW: 6, safeA: 4, p: .34, log: 8, star: [.5, .35, .15] };   // 71 star: 스타라이트 스크롤 성공 시 +1·+2·+3 확률   // 강화: 안전 구간(무기 +6·갑옷 +4까지 100%), 그 위 성공률, 27 강화 기록 개수
/** 71 스타라이트 스크롤: 성공하면 +1~3 */
export function starRoll(r = Math.random()) { let a = 0; for (let i = 0; i < ENCH.star.length; i++) { a += ENCH.star[i]; if (r < a) return i + 1; } return ENCH.star.length; }

/** 62 원거리 사냥 조정(사용자 12-17 "1"): 엘프·마법사가 일반 몬스터에 주는 피해 배율(보스 제외). 61 재측정 원거리가 근접보다 약 20% 빠름 → 차이 절반 */
export const HUNT = { rangedHunt: .85 };   // 시뮬(15분, 9~12장 4곳): 엘프 119→108 · 마법사 124→112 (기사 100·군주 103). .9 는 엘프 −7%·마법사 −4% 로 부족

/** 보스 조정 */
export const BOSS = {
  mageRes: .7,         // 19 보스 마법 저항: 마법사 피해 ×0.7(보스만, 일반 사냥 그대로). 할바른 시뮬 마법사 55초 vs 기사 174초(3.2배) → 2배대로
  roar: 2,             // 처음 알아챌 때 제자리 포효(초, 한 생애 한 번): 움직임·공격·패턴 멈춤(3D v31 연출)
  hpMul: { lich: 1.2, wyrm: 1, zarveth: 4, bazelas: 4, ordion: 4, chronov: 4, mordrx: 4 } as Record<string, number>,   // 188 잿빛 왕: 엘프·마법사가 Lv 34·+6 으로도 못 이겨 체력 1.6 → 1.2, 공격 1.6 → 1.05
  atkMul: { lich: 1.05, wyrm: 1, queen: 1.15, ignar: 1, halv: 1, aurel: 1, nyx: 1.25, elion: 1, orden: 1, velas: 1, ashara: 1, riel: 1, solen: 1, seraph: 1, noera: 1, iseren: 1, kairen: 1, veyra: 1, orwin: 1, eil: 1, tesra: 1, urva: 1, arven: 1, hesrin: 1, zarveth: 1.6, bazelas: 1.6, ordion: 1.6, chronov: 1.6, mordrx: 1.6 } as Record<string, number>,   // 보스 평타·원거리·장판 피해 배율
  bolt: [3.2, 2.2],     // 원거리 공격 간격(평상시, 격노)
  enrage: .3,           // 격노 체력 비율
  special: [7.5, 5],    // 패턴 간격(평상시, 격노)
  slam: { r: 3, t: 2.2, mul: 2.4, every: 3, keys: ['velas', 'ashara', 'riel', 'solen', 'seraph', 'noera', 'iseren', 'kairen', 'veyra', 'orwin', 'eil', 'tesra', 'urva', 'arven', 'hesrin'] },   // 50 9장 이후 보스: 패턴 3번에 1번 보스 둘레 넓은 경고(반지름 3) → 2.2초 뒤 강타(공격력 ×2.4, 방어 절반)
  melee: [1.6, 1.1],    // 기본 공격 간격(평상시, 격노)
  minionMax: 3,
  minionHp: .5,         // 소환 구울: 일반 구울 대비 체력
  minionAtk: .7,        // 소환 구울: 공격력
  minionAtkBy: { eil: .6, tesra: .55, urva: .5, arven: .45, hesrin: .4 } as Record<string, number>,   // 114: 19·20장 소환 기사는 일반 몬스터 공격이 커서 따로 낮춤(레이드판 군주 죽음)
  minionXp: .2,
};

/** 04 반복 콘텐츠: 잿불 첨탑(층 오르기) */
export const TOWER = { floors: 210, hi: 150, hiLv: 2, mid: 180, midLv: 13, hiHp: 1.8, hiAtk: 1.25, again: .1, time: 90, mobs: 4, eliteMobs: 3, mobHp: 1.6, eliteHp: 3, eliteAtk: 1.1, goldMin: 2, next: 3, bossEvery: 10, bossTime: 180, bossMobs: 0, bossHp: .6, tpt: 2, recl: .25, star: 50 };   // 70 첨탑 확장: 120층, 10층마다 수호자(보스), 수호자 첫 돌파 시 타워 패스 tpt장, 다시 오른 층은 골드 recl배. 200 hi 층 위: 층마다 hiLv 레벨, 수호자 체력 hiHp·공격 hiAtk 배, 다시 잡은 수호자의 경험치·골드는 again 배
/** 200 hi(150)층까지는 층마다 1.25, 그 위는 hiLv(2)씩: 160층 211 · 170층 231 · 180층 251(23장 끝과 같게). 244 mid(180)층 위는 midLv(13)씩: 190층 381 · 200층 511 · 210층 641(고레벨 사냥터의 레벨 폭 전체) */
export const towerLv = (f: number) => Math.round(3 + 1.25 * Math.min(f, TOWER.hi) + TOWER.hiLv * Math.max(0, Math.min(f, TOWER.mid) - TOWER.hi) + TOWER.midLv * Math.max(0, f - TOWER.mid));
/** 244 180층 위: 열 층마다 [몬스터 둘, 수호자]. 고레벨 사냥터 식구를 층 레벨로 맞춤 */
export const TOWER_HI: [string, string, string][] = [['eclman', 'eclmon', 'zarveth'], ['stecen', 'prijel', 'ordion'], ['chrscb', 'chrgls', 'chronov']];
export const towerHi = (f: number) => f > TOWER.mid ? TOWER_HI[Math.min(TOWER_HI.length - 1, Math.ceil((f - TOWER.mid) / 10) - 1)] : null;
/** 104 첨탑 150층 첫 돌파 보상(한 번), 200 정상(180층)은 따로 */
export const TOWER_TOP = { gold: 2000000, bsw: 5, bsa: 5 }, TOWER_TOP2 = { gold: 3000000, bsw: 7, bsa: 7 }, TOWER_TOP3 = { gold: 12000000, bsw: 12, bsa: 12 };
/** 첫 도달 보상을 주는 층: [층, 날짜 칸, 기록 칸, 보상] */
export const TOWER_TOPS = [[TOWER.hi, 'top', 'rec', TOWER_TOP], [TOWER.mid, 'top2', 'rec2', TOWER_TOP2], [TOWER.floors, 'top3', 'rec3', TOWER_TOP3]] as const;
export const towerGold = (f: number) => Math.round(huntGoldMin(towerLv(f)) * TOWER.goldMin);
/** 5층마다 강화 스크롤: 5·15·25층 무기, 10·20·30층 갑옷, 35층부터(18 확장)는 축복받은 주문서 */
export const towerScroll = (f: number) => f % (f > 50 ? 10 : 5) ? null : (f > 30 ? 'b' : '') + ((f / (f > 50 ? 10 : 5)) % 2 ? 'sw' : 'sa');   // 70: 51층부터는 수호자 층(10층마다)만
/** 18 보스 하드 모드: 잡아 본 보스의 강화판(도전 전장). 레벨 +lv, 체력 ×hp, 공격 ×atk, 방어 ×def, time 초 안에. 보스마다 하루 1번 보상 = 강화판 레벨 사냥 rewMin분어치 + 축복받은 주문서 1장(첫 돌파는 1장 더) */
export const HARD = { lv: 5, hp: 2.2, atk: 1.25, def: 1.1, time: 360, rewMin: 20 };
/** 39 주간 보스 레이드: 잡아 본 보스 중 가장 높은 보스의 레이드판. 주 1번(월요일 시작) 보상 = 레이드 레벨 사냥 rewMin분어치 + 블레스드 스크롤 무기·갑옷 bs장씩 */
export const RAID = { lv: 6, hp: 3, atk: 1.3, def: 1.12, time: 600, rewMin: 90, bs: 2, tok: 3, fast: .45, tokFast: 2 };   // 59 fast: 남은 시간이 이 비율 이상이면 증표 +tokFast. 78: .5(5분) → .45(5분 30초), 기사 노에라 319초
/** 49 레이드 보상 상점: 레이드 토큰으로 산다. ring/neck = 레이드 보스가 떨구는 반지·목걸이(희귀) */
/** 69 황혼 사냥터(시간제 특수 사냥터): 하루 min 분(나눠 써도 됨) 동안 도전 전장에 내 레벨 적이 alive 마리씩 계속 채워진다. 처치 경험치·골드 ×xp·×gold, 공격은 그대로 */
export const DUSK = { min: 30, alive: 8, xp: 2, gold: 2, refill: 1.5 };
/** 68 봉화 보스: 하루 정해진 시각(현지)에 봉화가 오르면 open 분 동안 도전 전장에 큰 보스가 나온다. 보스 = 잡아 본 보스 중 내 레벨에 가장 가까운 보스의 봉화판. 시각마다 보상 1번 */
export const BEACON = { hours: [12, 20, 22], open: 60, lv: 3, hp: 1.6, atk: 1.1, def: 1.05, sz: 1.3, time: 300, rewMin: 40, bs: 1, minLv: 40 };   // minLv: 모르반(Lv28)은 봉화판에서 근접 사망 → Lv40 이상 보스만
/** 지금 봉화가 올라 있는지: 열린 시각의 키(YYYY-M-D-H)·남은 분, 닫혀 있으면 다음 시각 */
export function beaconAt(d = new Date()) {
  const h = d.getHours(), m = d.getMinutes(), at = BEACON.hours.find(x => h * 60 + m >= x * 60 && h * 60 + m < x * 60 + BEACON.open);
  const next = BEACON.hours.find(x => x * 60 > h * 60 + m) ?? BEACON.hours[0];
  return at === undefined ? { open: false, key: '', left: 0, next } : { open: true, key: `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}-${at}`, left: at * 60 + BEACON.open - (h * 60 + m), next };
}
export const RSHOP = [{ id: 'bsw', c: 2 }, { id: 'bsa', c: 2 }, { id: 'gsw', c: 5 }, { id: 'gsa', c: 5 }, { id: 'cpot', c: 1 }, { id: 'haste2', c: 1 }, { id: 'ring', c: 6, g: 2 }, { id: 'neck', c: 6, g: 2 }, { id: 'wep', c: 9, g: 2 }, { id: 'arm', c: 8, g: 2 }];   // 59 wep·arm: 레이드 보스 드롭표의 무기·갑옷
/** 18 강화 최대치 */
export const MSHIELD = .3;   // 마법사 마나 보호막: 받는 피해 중 마나로 대신 받는 몫
export const BLOCK = .4;   // 56 기사 방패 막기: 받는 피해 감소(8초)
export const GUARD = .15;   // 기사 수호의 맹세·군주 불굴의 왕: 받는 피해 감소
// delay: 보스가 쓰러져 흩어지는 연출(bossfx3d BOSS_FX.stay 3.2초)이 끝난 뒤 엔딩 창
export const END2 = { gold: 500000, bsw: 3, bsa: 3, delay: 4.2 };
export const END3 = { gold: 800000, bsw: 4, bsa: 4, delay: 4.2 };
export const END4 = { gold: 1000000, bsw: 5, bsa: 5, delay: 4.2 };
export const END6 = { gold: 1300000, bsw: 7, bsa: 7, delay: 4.2 };   // 76 4부 2막 엔딩: 카이렌 첫 처치 보상
export const END7 = { gold: 1400000, bsw: 8, bsa: 8, delay: 4.2 };   // 90 5부 엔딩: 오르윈 첫 처치 보상
export const END8 = { gold: 1500000, bsw: 9, bsa: 9, delay: 4.2 };   // 122 6부 엔딩: 아르벤 첫 처치 보상
export const END9 = { gold: 12000000, bsw: 14, bsa: 14, delay: 4.2 };   // 253 7부 엔딩: 마지막 메인 퀘스트 보상
export const END5 = { gold: 1200000, bsw: 6, bsa: 6, delay: 4.2 };   // 60 4부 1막 엔딩: 노에라 첫 처치 보상   // 48 3부 2막 엔딩: 솔렌 첫 처치 보상   // 36 3부 1차 엔딩: 아샤라 첫 처치 보상   // 25 2부 엔딩: 오르덴 첫 처치 보상, 엔딩 창까지 초
// 24 직업 각인: 무기 1개에 직업 전용 옵션(골드 + 웨폰 스크롤). 무기를 바꾸면 새 무기에 다시 각인
export const ENGRAVE = { gold: 60000, sw: 3, block: { p: .12, cut: .5 }, elf: { mv: 1.08, as: 1.06 }, mage: { mp: 1.4, cdM: .9 }, lord: { cry: 5, atk: .04 } };
/** 38 각인 2단계: 각인한 +8 이상 무기, Lv 100 이상. 효과는 1단계를 대신함 */
export const ENGRAVE2 = { gold: 300000, bsw: 2, minE: 8, lv: 100, block: { p: .18, cut: .5 }, elf: { mv: 1.12, as: 1.09 }, mage: { mp: 1.6, cdM: .85 }, lord: { cry: 8, atk: .06 } };
export const ENGRAVE2_N: Record<string, string> = { knight: '18% 확률로 받는 피해 절반', archer: '이동 +12% · 공격 속도 +9%', mage: '최대 마나 +60% · 재사용 −15%', lord: '공격력 +6% · 함성 +8초' };
export const ENGRAVE_N: Record<string, [string, string]> = { knight: ['막기 각인', '12% 확률로 받는 피해 절반'], archer: ['바람 각인', '이동 +8% · 공격 속도 +6%'], mage: ['마도서 각인', '마나 회복 +40% · 스킬 재사용 −10%'], lord: ['왕권 각인', '공격 +4% · 지휘의 함성 +5초'] };
/** 51 Lv 110 직업 패시브: 상시 능력치 배율 */
export const PASSIVE = { lv: 110, knight: { n: '불굴의 몸', hp: .1, atk: 0, def: 0, d: '최대 체력 +10%' }, archer: { n: '사냥꾼의 눈', hp: 0, atk: .06, def: 0, d: '공격력 +6%' }, mage: { n: '마력 보호막', hp: 0, atk: 0, def: .15, d: '방어력 +15%' }, lord: { n: '왕의 위엄', hp: 0, atk: .03, def: .05, d: '공격력 +3% · 방어력 +5%' } } as const;
/** 186 새 스킬 효과: 약화 몫, 표식 피해 증가(졸개·보스), 처단 배수(졸개·보스), 반격 간격(초) */
export const FXSK = { weak: .2, mark: .15, markB: .08, exec: 2, execB: 1.5, ctrGap: .5 };
export const HI_SK = { lv: 30, boss: .5 };   // 22 고레벨 스킬(Lv 30 이상)이 보스에게 주는 피해 배율 — 졸개 정리는 그대로, 보스 처치 시간 급감 방지
export const MAX_E = 15;
/** 04 잿불 균열(일일): 하루 2회, 120초, 동시 4마리(공격 ×0.6). 보상 = 사냥 rewMin분어치 × 처치 비율(기준 riftPar(lv) 마리) */
export const RIFT = { perDay: 2, time: 120, alive: 4, atk: .6, refill: 2, rewMin: 5 };
/** 균열 기준 처치 수: 시뮬(직업 4 × 3회) 평균의 80% 이하. Lv16 22 · Lv28 16 · Lv40 11 */
export const riftPar = (lv: number) => Math.max(10, Math.floor(29.5 - .45 * lv));
export const riftReward = (lv: number, kills: number) => {
  const s = Math.min(1, kills / riftPar(lv));
  return { xp: Math.round(huntXpMin(lv) * RIFT.rewMin * s), gold: Math.round(huntGoldMin(lv) * RIFT.rewMin * s) };
};

/** 16 이야기 뒤 반복 콘텐츠: 토벌 의뢰(하루 n개, 내 레벨 근처 일반 몬스터 c마리, 사냥 min분어치) · 보스 현상금(보스마다 하루 1번, 사냥 boss분어치, 보스보다 gap 넘게 높으면 없음) */
export const BOUNTY = { n: 3, c: 20, min: 8, boss: 12, gap: 10, range: 12 };
/** 289 새 모험가 응원: Lv 6~39 동안 잡아서 얻는 경험치의 배율(레벨 → 배, 사이는 곧게 이음). 재기: tests/sim/first.ts */
export const EARLY: [number, number][] = [[5, 1], [8, 2], [10, 2.7], [15, 3.5], [20, 3.5], [25, 2.9], [30, 2.1], [35, 1.4], [40, 1]];
export const earlyK = (lv: number): number => { const i = EARLY.findIndex(e => lv <= e[0]); if (i <= 0) return 1; const [a, x] = EARLY[i - 1], [b, y] = EARLY[i]; return x + (y - x) * (lv - a) / (b - a); };
export const bountyReward = (lv: number, min: number) => ({ xp: Math.round(huntXpMin(lv) * min), gold: Math.round(huntGoldMin(lv) * min) });

/** 05 동료(잿불 새끼늑대): 무적, 주인 따라가기·공격 보조·줍기. docs/design/05-companion.md 3장 */
export const PET = { joinLv: 5, max: 10, follow: 1.2, speed: 1.25, warp: 8, reach: 6, max2: 20, growLv: 100, sz: 1.3 };   // 86 max2·growLv·sz: 주인 Lv 100 부터 2단계(잿불 늑대) 11~20, 몸 ×1.3
export const petTop = (plv: number) => plv >= PET.growLv ? PET.max2 : PET.max;
export const petMul = (lv: number) => +(lv <= PET.max ? 0.05 + 0.01 * lv : 0.15 + 0.005 * (lv - PET.max)).toFixed(3);   // 주인 공격력 대비 피해 6%~15%, 2단계 20%까지(사냥 시뮬 A/B로 낮춤)
export const petCost = (lv: number) => lv < PET.max ? 300 * lv * lv : Math.round(huntGoldMin(PET.growLv + (lv - PET.max) * 8) * 20);   // lv → lv+1 골드 (1단계 합계 85,500, 2단계는 그 레벨 사냥 골드 20분)
export const petPick = (lv: number) => +(3 + 0.3 * lv).toFixed(1);      // 줍기 반경(주인 기준 칸)

/** 72 마법인형: 데리고 다니면 능력치 % 보너스만(싸우지 않음). 하나만 데리고 다닌다. 단계마다 효과 ×단계 */
export const DOLLS = [
  { id: 'ember', n: '엠버 퍼펫', lv: 20, col: '#ff8a50', atk: .02, def: 0, hp: 0 },
  { id: 'frost', n: '프로스트 퍼펫', lv: 45, col: '#9fd8ff', atk: 0, def: .03, hp: 0 },
  { id: 'moss', n: '모스 퍼펫', lv: 70, col: '#8fd070', atk: 0, def: 0, hp: .03 },
  { id: 'star', n: '스타 퍼펫', lv: 110, col: '#d0b8ff', atk: .015, def: .015, hp: .015 },
  { id: 'dawn', n: '선라이즈 퍼펫', lv: 140, col: '#ffd890', atk: .03, def: 0, hp: .02 },        // 77 (다음 10개-7 3번)
  { id: 'halo', n: '헤일로 퍼펫', lv: 165, col: '#fff2b0', atk: .02, def: .02, hp: .02 },
  { id: 'grass', n: '밸리 퍼펫', lv: 180, col: '#c8e8b0', atk: .03, def: .01, hp: .02 },        // 83 (다음 10개-8 2번)
  { id: 'leaf', n: '리프 퍼펫', lv: 195, col: '#d8f0c8', atk: .035, def: .015, hp: .02 },        // 91 (다음 10개-9 2번)
  { id: 'gust', n: '윈드 퍼펫', lv: 205, col: '#e0f4fc', atk: .04, def: .015, hp: .02 },        // 99 (다음 10개-10 2번)
  { id: 'storm', n: '사이클론 퍼펫', lv: 215, col: '#c8d8f0', atk: .042, def: .016, hp: .021 },     // 108 (다음 10개-11 2번)
  { id: 'thunder', n: '썬더 퍼펫', lv: 225, col: '#e8e0a0', atk: .044, def: .017, hp: .022 },     // 116 (다음 10개-12 3번)
  { id: 'sky', n: '헤븐 퍼펫', lv: 235, col: '#c8e4f4', atk: .046, def: .018, hp: .023 },     // 124 (다음 10개-13 2번)
  { id: 'dusk', n: '선셋 퍼펫', lv: 245, col: '#ffc888', atk: .048, def: .019, hp: .024 },     // 198 23장
];
export const DOLL = { max: 5, min: 20 };   // min: 단계 하나 = 그 인형 레벨 사냥 골드 min분 × (다음 단계)
export const dollCost = (i: number, l: number) => Math.round(huntGoldMin(DOLLS[i].lv) * DOLL.min * (l + 1));
export const dollBonus = (id: string, l: number) => { const d = DOLLS.find(x => x.id === id); return d && l > 0 ? { atk: d.atk * l, def: d.def * l, hp: d.hp * l } : { atk: 0, def: 0, hp: 0 }; };

/** 73 변신: 트랜스폼 스크롤 1장으로 time초 동안 몬스터 모습. mv 이동·as 공격(시전) 속도, atk·def·hp 배율 */
/** 201 레벨이 높은 변신일수록 이동·공속·공격·방어·체력이 같거나 큼(사용자 12-25). 낮추지 않고 높은 쪽을 올림 */
/** 이름 n 은 여기 한 곳만 고치면 됨(2026-12-25 사용자 "이름 좀 멋있게 지어라", "저런 한국식 이름말고"). id·mon 은 저장과 몸이 쓰는 열쇠라 그대로 */
export const FORMS = [
  { id: 'wolf', n: '우드 스카우트', mon: 'wolf', lv: 15, mv: 1.2, as: 1.04, atk: .95, def: 1, hp: 1 },
  { id: 'guard', n: '아이언 센티널', mon: 'dknight', lv: 30, mv: 1.21, as: 1.1, atk: 1, def: 1.05, hp: 1 },
  { id: 'giant', n: '그림 워든', mon: 'yeti', lv: 55, mv: 1.22, as: 1.11, atk: 1.02, def: 1.08, hp: 1.1 },
  { id: 'star', n: '문라이트 스트라이더', mon: 'starkn', lv: 85, mv: 1.23, as: 1.12, atk: 1.06, def: 1.08, hp: 1.1 },
  { id: 'flame', n: '로열 스콰이어', mon: 'flamek', lv: 117, mv: 1.24, as: 1.13, atk: 1.08, def: 1.08, hp: 1.1 },
  { id: 'halo', n: '룬 스콜라', mon: 'halow', lv: 140, mv: 1.25, as: 1.14, atk: 1.1, def: 1.09, hp: 1.11 },   // 77 (다음 10개-7 2번)
  { id: 'isle', n: '아르젠트 배너렛', mon: 'islgol', lv: 165, mv: 1.26, as: 1.15, atk: 1.12, def: 1.1, hp: 1.12 },
  { id: 'root', n: '실반 레인저', mon: 'rootk', lv: 180, mv: 1.27, as: 1.16, atk: 1.14, def: 1.12, hp: 1.12 },   // 83 (다음 10개-8 2번)
  { id: 'seed', n: '어프렌티스 세이지', mon: 'seedk', lv: 195, mv: 1.28, as: 1.17, atk: 1.16, def: 1.14, hp: 1.12 },   // 91 (다음 10개-9 2번)
  { id: 'wind', n: '스톰 센트리', mon: 'windk', lv: 205, mv: 1.29, as: 1.18, atk: 1.18, def: 1.15, hp: 1.13 },   // 99 (다음 10개-10 2번)
  { id: 'storm', n: '실버 아케니스트', mon: 'gustk', lv: 215, mv: 1.3, as: 1.19, atk: 1.2, def: 1.16, hp: 1.14 },   // 108 (다음 10개-11 2번)
  { id: 'thunder', n: '워 마셜', mon: 'thunk', lv: 225, mv: 1.31, as: 1.2, atk: 1.2, def: 1.17, hp: 1.15 },   // 116 (다음 10개-12 3번)
  { id: 'sky', n: '골든 리젠트', mon: 'skyk', lv: 235, mv: 1.32, as: 1.21, atk: 1.2, def: 1.18, hp: 1.16 },   // 124 (다음 10개-13 2번)
  { id: 'dusk', n: '실버리프 하이가드', mon: 'duskf', lv: 245, mv: 1.34, as: 1.23, atk: 1.21, def: 1.19, hp: 1.17 },   // 198 23장
  // 208 Lv 300~600: 장비 단계와 같은 이름, 50 레벨마다
  { id: 'count', n: '실버 프린스', mon: 'reedg', lv: 300, mv: 1.36, as: 1.25, atk: 1.22, def: 1.2, hp: 1.18 },
  { id: 'valk', n: '셀레스티얼 하이엘프', mon: 'clrsh', lv: 350, mv: 1.38, as: 1.27, atk: 1.23, def: 1.21, hp: 1.19 },
  { id: 'reap', n: '블러드문 매거스', mon: 'lantp', lv: 400, mv: 1.4, as: 1.29, atk: 1.24, def: 1.22, hp: 1.2 },
  { id: 'shog', n: '블러드스틸 챔피언', mon: 'lantk', lv: 450, mv: 1.43, as: 1.32, atk: 1.26, def: 1.24, hp: 1.22 },
  { id: 'sovr', n: '옵시디언 하이로드', mon: 'meadg', lv: 500, mv: 1.45, as: 1.34, atk: 1.27, def: 1.25, hp: 1.23 },
  { id: 'phnx', n: '이터널 소버린', mon: 'skypr', lv: 550, mv: 1.48, as: 1.37, atk: 1.28, def: 1.26, hp: 1.24 },
  { id: 'cosm', n: '아스트랄 아크메이지', mon: 'thunsh', lv: 600, mv: 1.5, as: 1.4, atk: 1.3, def: 1.28, hp: 1.26 },
];
export const FORM = { time: 1800 };
export const formOf = (id: string) => FORMS.find(f => f.id === id);
/** 227 직업마다 어울리는 변신(2026-12-27 사용자 "변신을 각 캐릭터에 맞는 변신으로 구성해봐"): [쓸 수 있는 레벨, 모습]. 21종을 겹치지 않게 나눔.
 *  위 표의 lv·배율은 이제 「그 레벨의 힘」으로만 씀: 가장 높은 모습은 내 레벨의 힘을 그대로 내고, 지난 모습은 다음 모습이 열리기 직전의 힘에서 멈춤 → 어느 직업이든 같은 레벨이면 같은 힘(전과 같음) */
export const FORM_SET: Record<string, [number, string][]> = {
  knight: [[15, 'guard'], [85, 'giant'], [195, 'isle'], [350, 'shog'], [600, 'sovr']],                     // 갑옷과 거구
  archer: [[15, 'wolf'], [85, 'root'], [165, 'star'], [245, 'wind'], [400, 'dusk'], [600, 'valk']],        // 숲과 하늘의 사냥꾼
  mage: [[15, 'seed'], [85, 'halo'], [195, 'storm'], [350, 'reap'], [600, 'cosm']],                        // 원소와 영혼
  lord: [[15, 'flame'], [85, 'thunder'], [195, 'count'], [350, 'sky'], [600, 'phnx']],                     // 거느리는 자
};
/** 그 직업의 모습 목록. 배율은 레벨 plv 에서의 값(아직 못 쓰는 모습은 열릴 때의 값) */
export const formsFor = (cls: string, plv: number) => { const L = FORM_SET[cls] ?? FORM_SET.knight; return L.map(([lv, id], i) => { const at = Math.min(Math.max(plv, lv), (L[i + 1]?.[0] ?? Infinity) - 1), t = [...FORMS].reverse().find(f => f.lv <= at)!, f = formOf(id)!; return { id, n: f.n, mon: f.mon, lv, mv: t.mv, as: t.as, atk: t.atk, def: t.def, hp: t.hp }; }); };

/** 175 지하던전 「가라앉은 왕들의 길」. 보상은 같은 레벨 사냥터의 1.3배 이하(8번에서 다시 잼) */
export const DEPTH = {
  lv: 20, step: 2, hp: 1.05, xp: 1.1, gold: 1.1, eliteXp: 8, resp: 26, eliteResp: 180,
  relicP: .08, shardP: .012, elShard: 2, /** 문 열기·상자: 사냥 몇 분어치 + 조각 */ floorMin: 10, floorShard: 3, boxMin: 10, boxShard: 5, hide: 1.3,
  spike: { T: 3.4, warn: 1.9, up: 2.5, dmg: .09 }, gas: { T: 7, on: 3.4, dmg: .02 }, pit: { wait: .5, back: 9, dmg: .15 },
  /** 다가가면 터지는 것(층 번호 0부터): near 알아챔, r 닿는 반지름, wait 터질 때까지, on 남는 시간(독 안개), back 다시 생김, dmg 피해(최대 체력 비율), slow 발 묶임(초) */
  trig: { 3: { k: 'puff', near: 1.5, r: 1.9, wait: .85, on: 2.4, back: 15, dmg: .06, slow: 0 }, 4: { k: 'icicle', near: 1.15, r: 1.0, wait: .8, on: 0, back: 12, dmg: .11, slow: 1.6 }, 5: { k: 'gush', near: 1.35, r: 1.35, wait: .95, on: 1.5, back: 13, dmg: .09, slow: 0 }, 6: { k: 'blades', near: 1.2, r: 1.15, wait: .8, on: 0, back: 11, dmg: .13, slow: .8 } } as Record<number, { k: 'puff' | 'icicle' | 'gush' | 'blades'; near: number; r: number; wait: number; on: number; back: number; dmg: number; slow: number }>,
  /** 층 보스(층 번호 0부터): key 몸, mk 기운(data/aura), mini 부하. 세기 = 그 레벨 보스 × hp */
  boss: { 2: { key: 'iseren', n: '체인 로드 드로간', c: '#7ce0d0', mk: 'd3', mini: 'skel', call: '드로간이 사슬을 끌어 체인 스켈레톤을 일으킨다!', out: '체인 로드 드로간의 사슬이 끊어졌다! 감옥의 물이 잔잔해진다.' }, 4: { key: 'noera', n: '프로즌 퀸 이렌느', c: '#a8e4ff', mk: 'd5', mini: 'rimek', call: '이렌느가 얼음 관 속의 프로즌 가드를 깨운다!', out: '프로즌 퀸 이렌느가 눈가루로 흩어졌다! 무덤의 한기가 잦아든다.' }, 6: { key: 'lich', n: '선큰 킹 발드람', c: '#e0b8ff', mk: 'd7', mini: 'dknight', call: '발드람이 함께 묻힌 킹스 나이트를 부른다!', out: '선큰 킹 발드람의 관이 옥좌 아래로 굴러 떨어졌다. 선큰 킹스 로드가 고요해진다.' } } as Record<number, { key: string; n: string; c: string; mk: string; mini: string; call: string; out: string }>,
  bossHp: .6, bossXp: 45, bossGold: 30, bossResp: 1200, bossShard: 6, bossRelic: 5, bossMin: 20,
  relic: ['rcoin', 'rmedal', 'rcuff', 'rspore', 'rsigil', 'rslag', 'rcrown'],
  swap: [{ c: [['rcoin', 12]], id: 'sa', n: 1 }, { c: [['rmedal', 12]], id: 'sw', n: 1 }, { c: [['rcuff', 12]], id: 'haste2', n: 1 }, { c: [['rcoin', 10], ['rmedal', 10], ['rcuff', 10]], id: 'bsw', n: 1 }, { c: [['rspore', 20]], id: 'bsa', n: 1 }, { c: [['rsigil', 20]], id: 'bsw', n: 1 }, { c: [['rspore', 10], ['rsigil', 10]], id: 'sshard', n: 8 }, { c: [['rslag', 20]], id: 'bsw', n: 1 }, { c: [['rcrown', 20]], id: 'bsa', n: 1 }, { c: [['rslag', 10], ['rcrown', 10]], id: 'sshard', n: 10 }] as { c: [string, number][]; id: string; n: number }[],
  /** 층:몸 → 던전에서 부르는 이름·글자색(겉모습은 render3d/depthlook.ts) */
  look: {
    '0:ghoul': { n: '그레이브 구울', c: '#b8a888' }, '0:rat': { n: '그레이브 랫', c: '#a89888' }, '0:ashwg': { n: '그레이브 배트', c: '#8a7a88' }, '0:skel': { n: '그레이브 스켈레톤', c: '#d8c8a8' },
    '1:skel': { n: '배럭 스켈레톤', c: '#c8b8a0' }, '1:dknight': { n: '배럭 나이트', c: '#a05048' }, '1:wraith': { n: '배럭 고스트', c: '#a8b8d8' }, '1:ashwg': { n: '배럭 배트', c: '#8a6868' }, '1:rat': { n: '배럭 랫', c: '#9a8468' },
    '2:drown': { n: '프리즌 키퍼', c: '#78a8a8' }, '2:leech': { n: '프리즌 크롤러', c: '#88a070' }, '2:jelly': { n: '프리즌 슬라임', c: '#68b0a0' }, '2:priest': { n: '프리즌 프리스트', c: '#88a8b8' }, '2:wraith': { n: '프리즌 고스트', c: '#90d0c8' }, '2:skel': { n: '체인 스켈레톤', c: '#b8c0a8' },
    '3:ghoul': { n: '포이즌 구울', c: '#a8b878' }, '3:ashwg': { n: '포이즌 배트', c: '#98a868' }, '3:jelly': { n: '포이즌 슬라임', c: '#b8d048' }, '3:leech': { n: '포이즌 크롤러', c: '#a89858' }, '3:barkg': { n: '머쉬룸 자이언트', c: '#c8a878' }, '3:obsid': { n: '포이즌 스콜피온', c: '#b88850' },
    '4:skel': { n: '프로즌 스켈레톤', c: '#c0dcec' }, '4:frost': { n: '프로즌 고스트', c: '#a8e0ff' }, '4:rimek': { n: '프로즌 가드', c: '#90b8d8' }, '4:yeti': { n: '프로즌 자이언트', c: '#c8e4f4' }, '4:frwolf': { n: '프로즌 울프', c: '#d0e4f0' }, '4:witch': { n: '프로즌 메이드', c: '#b8c8f0' },
    '5:imp': { n: '라바 임프', c: '#ff9a50' }, '5:obsid': { n: '라바 스콜피온', c: '#e07840' }, '5:golem': { n: '아이언 골렘', c: '#c89078' }, '5:dknight': { n: '라바 나이트', c: '#e08850' }, '5:priest': { n: '라바 프리스트', c: '#d8a080' },
    '6:skel': { n: '킹스 솔저', c: '#d8c498' }, '6:dknight': { n: '킹스 나이트', c: '#c8b0e0' }, '6:wraith': { n: '킹스 섀도우', c: '#b8a0e8' }, '6:priest': { n: '킹스 프리스트', c: '#c0a8c8' }, '6:witch': { n: '킹스 레이디', c: '#d8b8d0' },
  } as Record<string, { n: string; c: string }>,
};
