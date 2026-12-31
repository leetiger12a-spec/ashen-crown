// 월드 생성: 지상 80x80(지역 5곳) + y 80~119 지하 성채 + y 120~179 2장 가라앉은 왕도(포털로만 연결) + y 180~199 도전 전장 + y 200~259 3장 잿불의 근원 + y 260~319 4장 잿눈 설원(포털로만 연결), 장식 오브젝트, 길찾기
import { buildSiege } from './siege.ts';
import { buildTomb, TOMB, tat } from './tomb.ts';
export { shut } from './depths.ts';
import { buildDepths, shut, peril, DEPTHS, DEPTH_ROWS, DEPTH_ZONE, hole } from './depths.ts';
export const W = 80, H = 2300, GH = 80, G2 = 120, G3 = 180, G4 = 200, G5 = 260, G6 = 320, G7 = 380, G8 = 440, G9 = 500, G10 = 560, G11 = 620, G12 = 680, G13 = 740, G14 = 800, G15 = 860, G16 = 920, G17 = 980, G18 = 1040, G19 = 1100, G20 = 1160, G21 = 1220, G22 = 1280, G23 = 1340, G24 = 1400, G25 = 1820, G26 = 1880, G27 = 1940, G28 = 2000, G29 = 2060, G30 = 2120, G31 = 2180, G32 = 2240;   // GH: 지상 높이. G2: 2장 시작 행. G3: 도전 전장(04, 순간이동으로만). G4: 3장(12). G5: 4장(16). G6: 5장(17). G7: 6장(20). G8: 7장(21). G9: 8장(23). G10: 9장(35). G11: 10장(36)
export const TC = { x: 15, y: 40 }; // 마을 중심(분수)

export const hash = (x: number, y: number, s = 0) => {
  let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
export const noise = (x: number, y: number, s = 0) => {
  const xi = Math.floor(x), yi = Math.floor(y), f = (t: number) => t * t * (3 - 2 * t);
  const U = f(x - xi), V = f(y - yi);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * U + (c - a) * V + (a - b - c + d) * U * V;
};
export const fbm = (x: number, y: number, s = 0) => noise(x, y, s) * .55 + noise(x * 2.1, y * 2.1, s + 1) * .3 + noise(x * 4.3, y * 4.3, s + 2) * .15;

export const Tl = { G: 0, PA: 1, WA: 2, TR: 3, ST: 4, WL: 5, DK: 6, AS: 7, FO: 8, RK: 9, HS: 10, VD: 11, DF: 12, DW: 13 } as const;   // VD 빈 암흑, DF 지하 바닥, DW 지하 벽
const BLK = [0, 0, 1, 1, 0, 1, 0, 0, 1, 1, 1, 1, 0, 1];

export const map = new Uint8Array(W * H);
export const zoneAt = (x: number, y: number) => {
  if (y >= G28) return y >= G32 ? 64 : y >= G31 ? 63 : y >= G30 ? 62 : y >= G29 ? 61 : 60;   // 208 고레벨 사냥터 셋: 이클립스 웨이스트 · 프리즘 캐니언 · 스텔라 시타델(칸 하나가 통째로 한 구역)
  if (y >= G27) return y < 1975 ? 58 : 59;   // 23장(198): 노을 갈대 벌판 · 첫 노을의 회랑. 앞 구역 번호·자리를 안 옮기려고 지도 맨 뒤에 붙임
  if (y >= G24) return DEPTH_ZONE + Math.floor((y - G24) / DEPTH_ROWS);   // 175 지하던전 「가라앉은 왕들의 길」: 층마다 한 구역
  if (y >= G23) return y < 1375 ? 47 : 48;   // 22장: 맑은 하늘 들판 · 첫 하늘의 왕좌
  if (y >= G22) return y < 1315 ? 45 : 46;   // 21장: 번개 구름 고개 · 첫 천둥의 제단
  if (y >= G21) return y < 1255 ? 43 : 44;   // 20장: 구름 바람 협곡 · 첫 폭풍의 둥지
  if (y >= G20) return y < 1195 ? 41 : 42;   // 19장: 바람 잎 고원 · 첫 바람의 탑
  if (y >= G19) return y < 1135 ? 39 : 40;   // 18장: 첫 잎의 숲 · 첫 씨앗의 제단
  if (y >= G18) return y < 1075 ? 37 : 38;   // 17장: 잿풀 골짜기 · 첫 뿌리의 굴
  if (y >= G17) return y < 1015 ? 35 : 36;   // 16장: 잿빛 왕관의 들 · 첫 왕관의 무덤
  if (y >= G16) return y < 955 ? 33 : 34;   // 15장: 떠도는 하늘섬 · 먼 땅의 관문
  if (y >= G15) return y < 895 ? 31 : 32;   // 14장: 운해의 계단 · 고리의 정점
  if (y >= G14) return y < 835 ? 29 : 30;   // 13장: 빛고리 고원 · 고리의 성소
  if (y >= G13) return y < 775 ? 27 : 28;   // 12장: 빛바랜 성벽 길 · 여명의 왕좌
  if (y >= G12) return y < 715 ? 25 : 26;   // 11장: 불씨의 정원 · 새벽의 대성당
  if (y >= G11) return y < 655 ? 23 : 24;   // 10장: 부서진 하늘길 · 첫 불의 옥좌
  if (y >= G10) return y < 595 ? 21 : 22;   // 9장: 재빛 해협 · 침묵의 탑
  if (y >= G9) return y < 535 ? 19 : 20;   // 8장: 잿하늘 고원 · 근원의 제단
  if (y >= G8) return y < 475 ? 17 : 18;   // 7장: 유리 사막 · 별빛 신전
  if (y >= G7) return y < 415 ? 15 : 16;   // 6장: 공허 해안 · 공허의 성소
  if (y >= G6) return y < 355 ? 13 : 14;   // 5장: 폭풍 절벽 · 잿빛 왕좌
  if (y >= G5) return y < 295 ? 11 : 12;   // 4장: 잿눈 설원 · 얼어붙은 왕릉
  if (y >= G4) return y < 236 ? 9 : 10;   // 3장: 그을린 황무지 · 잿불 심연
  if (y >= G3) return 8;   // 도전 전장(첨탑·균열)
  if (y >= G2) return y < 156 ? 6 : 7;   // 2장: 물에 잠긴 외곽 · 수몰 왕궁
  if (y >= GH) return 5;
  const d = Math.hypot(x - TC.x, y - TC.y);
  return d < 7.2 ? 0 : d < 24 ? 1 : d < 42 ? 2 : d < 58 ? 3 : 4;
};
export const tile = (x: number, y: number) => map[y * W + x];
export const blocked = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= H || BLK[map[y * W + x]] === 1 || shut[y * W + x] === 1;   // shut: 지하던전의 잠긴 문·금 간 벽
export const solidAt = (x: number, y: number) => blocked(Math.floor(x), Math.floor(y));
export const zoneOf = (x: number, y: number) => zoneAt(Math.floor(x), Math.floor(y));

export interface Deco { kind: string; x: number; y: number; v: number }
export const decos: Deco[] = [];   // 이동 가능한 장식(풀, 꽃, 뼈 등)
export const houses: { x: number; y: number; v: number }[] = [];
export const lamps: { x: number; y: number }[] = [];
/** 마을 사람(장식·대사). k = src/assets/npc/<k>.webp, 위치는 마을 중심 기준(render-backlog NPC 배치 계획) */
export const folk: { k: string; n: string; x: number; y: number; say: string[] }[] = [
  { k: 'smith', n: '블랙스미스 브론', x: TC.x + 5.5, y: TC.y - .5, say: ['망치 소리 들리면 내가 일하는 거요.', '강화는 가방에서 장비를 눌러 보시오.'] },
  { k: 'keeper', n: '스토어키퍼 오스윈', x: TC.x - 5.5, y: TC.y + .5, say: ['창고는 아직 정리 중이오.', '맡길 물건이 생기면 다시 오시오.'] },
  { k: 'guard', n: '가드 카일', x: TC.x - 1, y: TC.y + 9, say: ['남쪽 들판엔 늑대가 많소.', '해골 무덤엔 혼자 들어가지 마시오.'] },
  { k: 'guard', n: '가드 도윈', x: TC.x + 2.5, y: TC.y + 9, say: ['마을 안에선 체력이 빨리 찹니다.', '밤엔 횃불 밖으로 나가지 마시오.'] },
  { k: 'dwarf', n: '드워프 둠릭', x: TC.x + 3.5, y: TC.y + 1.5, say: ['동굴 돌은 단단하지. 내 수염만큼.', '곡괭이 날이 또 빠졌군.'] },
  { k: 'woman', n: '셀린', x: TC.x - 1.5, y: TC.y + 3.5, say: ['분수 물이 오늘따라 맑네요.', '휴고는 값을 잘 쳐줘요.'] },
  { k: 'woman2', n: '파머 한나', x: TC.x - 6, y: TC.y - 5.5, say: ['쥐들이 곡식을 다 갉아먹어요!', '밭 근처 쥐 좀 잡아 주세요.'] },
  { k: 'villager', n: '빌리저 페이', x: TC.x + 1.5, y: TC.y - 6, say: ['잿빛 왕관 이야기 들어 봤소?', '오래전 왕도가 물에 잠겼다더군.'] },
  { k: 'scholar', n: '스콜라 에벤', x: TC.x + 8, y: TC.y + .5, say: ['물에 잠긴 세르벨에서 왔소.', '언젠가 그곳 이야기를 들려주리다.'] },
];
/** 마을 광장 장식(원작 기란 광장 비교: 화단·화로, 모양은 고유). 이동 판정 없음 */
export const townProps: { k: 'bed' | 'brazier'; x: number; y: number }[] = [
  { k: 'bed', x: TC.x - 4.2, y: TC.y - 1.2 }, { k: 'bed', x: TC.x + 5, y: TC.y + 2.4 },
  { k: 'brazier', x: TC.x - 1.6, y: TC.y + 5.5 }, { k: 'brazier', x: TC.x + 3.6, y: TC.y + 5.5 }, { k: 'brazier', x: TC.x - 1.6, y: TC.y - 5 }, { k: 'brazier', x: TC.x + 3.6, y: TC.y - 5 },
];
export const torches: { x: number; y: number }[] = [];   // 지하 벽 횃불
// 포털: 밟으면 to 로 이동. 지상 성채 ↔ 지하 입구
export interface Portal { x: number; y: number; to: { x: number; y: number }; n: string; lv: number; /** 지하던전 계단: 이동 문 고리 대신 계단 모양 */ stair?: 'up' | 'down'; /** 지날 때 알림 */ say?: string }
export const portals: Portal[] = [];
export const DUNGEON_BOSS = { x: 0, y: 0 };
export const SUNKEN_BOSS = { x: 40.5, y: 173.5 };
export const IGNAR_BOSS = { x: 40.5, y: 253.5 };
export const HALV_BOSS = { x: 40.5, y: 312.5 };   // 4장 보스 서리 왕 할바른(16)
export const AUREL_BOSS = { x: 40.5, y: 370.5 };   // 5장 보스 왕관의 주인 아우렐(17)
export const NYX_BOSS = { x: 40.5, y: 430.5 };   // 6장 보스 공허룡 녹스(20)
export const ELION_BOSS = { x: 40.5, y: 490.5 };   // 7장 보스 별의 여제 엘리온(21)
export const ORDEN_BOSS = { x: 40.5, y: 550.5 };   // 8장 보스 근원의 왕 오르덴(23)
export const VELAS_BOSS = { x: 40.5, y: 610.5 };   // 9장 보스 침묵의 군주 벨라스(35)
export const ASHARA_BOSS = { x: 40.5, y: 670.5 };   // 10장 보스 첫 불꽃 아샤라(36)
export const RIEL_BOSS = { x: 40.5, y: 730.5 };   // 11장 보스 새벽의 사도 리엘(47)
export const SOLEN_BOSS = { x: 40.5, y: 790.5 };   // 12장 보스 여명의 군주 솔렌(48)
export const SERAPH_BOSS = { x: 40.5, y: 850.5 };   // 13장 보스 빛고리의 수호자 세라핀(58)
export const NOERA_BOSS = { x: 40.5, y: 910.5 };   // 14장 보스 고리를 엮은 자 노에라(60)
export const ISEREN_BOSS = { x: 40.5, y: 970.5 };   // 15장 보스 먼 땅의 문지기 이세른(74)
export const KAIREN_BOSS = { x: 40.5, y: 1030.5 };   // 16장 보스 첫 왕관을 쓴 자 카이렌(76)
export const VEYRA_BOSS = { x: 40.5, y: 1090.5 };   // 17장 보스 첫 뿌리의 어머니 베이라(82)
export const ORWIN_BOSS = { x: 40.5, y: 1150.5 };   // 18장 보스 첫 씨앗의 왕 오르윈(90)
export const EIL_BOSS = { x: 40.5, y: 1210.5 };   // 19장 보스 첫 바람의 날개 에일(98)
export const TESRA_BOSS = { x: 40.5, y: 1270.5 };   // 20장 보스 첫 폭풍의 눈 테스라(107)
export const URVA_BOSS = { x: 40.5, y: 1330.5 };   // 21장 보스 첫 천둥의 목소리 우르바(115)
export const ARVEN_BOSS = { x: 40.5, y: 1390.5 };   // 22장 보스 첫 하늘의 숨 아르벤(122)
/** 243 크로노 루인스: 가로로 늘인 거대한 시계판 [가운데 x, y, 가로 늘임]. 가운데 원판·안 고리·바깥 고리(중심에서의 거리)와 열두 바큇살. 바닥 그림(hiland3d)도 같은 식으로 그림 */
export const CHR = { x: 40.5, y: 2201.5, k: 1.9, hub: 5.6, rings: [[8.4, 12], [14.6, 18.2]], spoke: 1.35 };
/** 256 드래곤 본야드: 누운 용의 뼈대 [가운데 x, y, 둘레 타원의 반지름 a·b]. rail 둘레 · spine 등뼈 · rib 갈비의 반너비, gap 갈비 사이, bend 갈비가 꼬리 쪽으로 휜 정도. 바닥 그림(hiland3d)도 같은 식 */
export const BYD = { x: 40.5, y: 2260, a: 34, b: 15.5, rail: 2.2, spine: 2.9, rib: 1.45, gap: 7.2, bend: .022 };
export const bydSpine = (X: number) => BYD.y + 2.6 * Math.sin((X - BYD.x) / 8.5);
/** 뼈 위면 0 보다 큼(가장자리까지의 거리 어림) */
export const bydSol = (X: number, Y: number) => { const dx = X - BYD.x, dy = Y - BYD.y, e = Math.hypot(dx / BYD.a, dy / BYD.b) || 1e-6, g = Math.hypot(dx / BYD.a ** 2, dy / BYD.b ** 2) / e || 1e-6; let s = BYD.rail - Math.abs(e - 1) / g; if (e < 1.03) { s = Math.max(s, BYD.spine - Math.abs(Y - bydSpine(X)) / Math.hypot(1, 2.6 / 8.5 * Math.cos(dx / 8.5))); const u = dx + BYD.bend * dy * dy, i = Math.max(-4, Math.min(4, Math.round(u / BYD.gap))); s = Math.max(s, BYD.rib - Math.abs(u - i * BYD.gap) / Math.hypot(1, 2 * BYD.bend * dy)); } return s; };
/** 시계판 위면 0 보다 큼(가장자리까지의 거리 어림) */
export const chrSol = (X: number, Y: number) => { const dx = X - CHR.x, dy = Y - CHR.y, e = Math.hypot(dx / CHR.k, dy) || 1e-6, g = Math.max(.2, Math.hypot(dx / CHR.k / CHR.k, dy) / e); let s = CHR.hub - e; for (const [a, b] of CHR.rings) s = Math.max(s, Math.min(e - a, b - e)); s /= g; const h = Math.round(Math.atan2(dx / CHR.k, -dy) / (Math.PI / 6)) * Math.PI / 6, ux = CHR.k * Math.sin(h), uy = -Math.cos(h), l = Math.hypot(ux, uy); return e < CHR.rings[1][1] - .5 ? Math.max(s, CHR.spoke - Math.abs(dx * uy - dy * ux) / l) : s; };
/** 스텔라 시타델의 뜬 광장 [가운데 x, y, 반지름](보스 광장은 따로) */
export const HI_DISC = [[40.5, 2125.5, 7.5], [19.5, 2132.5, 10], [61.5, 2132.5, 10], [40.5, 2141.5, 10.5], [16.5, 2152.5, 8.5], [64.5, 2152.5, 8.5]];
export const HI_SPOT: Record<string, { x: number; y: number }> = { zarveth: { x: 40.5, y: 2046.5 }, bazelas: { x: 40.5, y: 2106.5 }, ordion: { x: 40.5, y: 2166.5 }, chronov: { x: 40.5, y: 2226.5 }, mordrx: { x: 40.5, y: 2286.5 } };   // 208 고레벨 보스 자리
export const HESRIN_BOSS = { x: 40.5, y: 1990.5 };   // 23장 보스 첫 노을의 등불 헤스린(198)
/** 도전 전장(04): 첨탑·균열 공용 방. 입장 지점은 남쪽 끝, 몬스터는 방 안 무작위 */
export const ARENA = { x: 40.5, y: 189.5, rx: 8.5, ry: 6.5 };

(function generate() {
  for (let y = 0; y < GH; y++) for (let x = 0; x < W; x++) {
    const z = zoneAt(x, y), n = noise(x / 5, y / 5, 1), w = noise(x / 9, y / 9, 2);
    let t: number;
    if (z === 0) t = Tl.ST;
    else if (z === 1) t = n > .76 ? Tl.TR : w < .2 ? Tl.WA : Tl.G;
    else if (z === 2) t = n > .64 ? Tl.TR : w < .16 ? Tl.WA : Tl.DK;
    else if (z === 3) t = n > .74 && hash(x, y, 4) < .55 ? Tl.WL : hash(x, y, 3) < .55 ? Tl.ST : Tl.G;
    else t = n > .8 && hash(x, y, 5) < .7 ? Tl.RK : Tl.AS;
    if (x === 0 || y === 0 || x === W - 1 || y === H - 1) t = z === 4 ? Tl.RK : Tl.TR;
    const dx = x - TC.x, dy = y - TC.y, d = Math.hypot(dx, dy);
    if (d >= 6.2 && d < 7.2 && Math.abs(dx) > 1 && Math.abs(dy) > 1) t = Tl.WL;
    map[y * W + x] = t;
  }
  const carve = (x: number, y: number) => { if (x > 0 && y > 0 && x < W - 1 && y < H - 1 && zoneAt(x, y) > 0) map[y * W + x] = Tl.PA; };
  for (let x = TC.x; x < W - 3; x++) { carve(x, 40); carve(x, 41); }
  for (let y = 3; y < H - 3; y++) { carve(50, y); carve(51, y); }
  for (let x = 50; x < W - 3; x++) { carve(x, 8); carve(x, 9); carve(x, 72); carve(x, 73); }
  for (let y = TC.y - 22; y <= TC.y + 22; y++) { carve(TC.x, y); carve(TC.x + 1, y); }
  map[TC.y * W + TC.x] = Tl.FO;
  for (let y = 70; y < 77; y++) for (let x = 70; x < 77; x++) map[y * W + x] = Tl.AS;
  // 마을 집 2x2 (앵커 = 남쪽 모서리 타일)
  const H4: [number, number][] = [[-4, -4], [3, -4], [3, 3], [-4, 3]];
  H4.forEach(([ox, oy], i) => {
    const x = TC.x + ox, y = TC.y + oy;
    for (let yy = 0; yy < 2; yy++) for (let xx = 0; xx < 2; xx++) map[(y + yy) * W + x + xx] = Tl.HS;
    houses.push({ x, y, v: i });
  });
  lamps.push({ x: TC.x - 2, y: TC.y - 2 }, { x: TC.x + 2, y: TC.y - 2 }, { x: TC.x - 2, y: TC.y + 2 }, { x: TC.x + 2, y: TC.y + 2 },
    { x: TC.x + 7, y: TC.y - 1 }, { x: TC.x + 7, y: TC.y + 2 });
  dungeon();
  sunken();
  arena();
  region3();
  region4();
  region5();
  region6();
  region7();
  region8();
  region9();
  region10();
  region11();
  region12();
  region13();
  region14();
  region15();
  region16();
  region17();
  region18();
  region19();
  region20();
  region21();
  region22(); region23(); regionHi();
  depths();
  // 장식
  for (let y = 1; y < GH - 1; y++) for (let x = 1; x < W - 1; x++) {
    const t = map[y * W + x], z = zoneAt(x, y), h = hash(x, y, 11);
    const nearW = [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [0, 2], [-2, 0], [0, -2]].some(([dx, dy]) => map[(y + dy) * W + x + dx] === Tl.WA);
    if (nearW && z < 3 && h < .4 && !blocked(x, y) && (t === Tl.G || t === Tl.PA || t === Tl.DK)) { decos.push({ kind: 'grass', x: x + .2 + hash(x, y, 12) * .6, y: y + .2 + hash(x, y, 13) * .6, v: h * 9 }); continue; }   // 물가 모래 위 풀 덤불(원작 들판)
    if (blocked(x, y) || t === Tl.PA || z === 0) continue;
    const ox = x + .2 + hash(x, y, 12) * .6, oy = y + .2 + hash(x, y, 13) * .6;
    if (z === 1) { const edge = nearW || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const k = map[(y + dy) * W + x + dx]; return k === Tl.WA || k === Tl.PA; });   // 원작처럼 풀 덤불은 물가·모래 경계에 몰림
      if (h < (edge ? .45 : .07)) decos.push({ kind: 'grass', x: ox, y: oy, v: h * 9 }); else if (h < .26) decos.push({ kind: 'flower', x: ox, y: oy, v: h * 40 }); }
    else if (z === 2) { if (h < .2) decos.push({ kind: 'fern', x: ox, y: oy, v: h * 9 }); else if (h < .26) decos.push({ kind: 'mush', x: ox, y: oy, v: h * 40 }); }
    else if (z === 3) { if (h < .03) decos.push({ kind: 'bones', x: ox, y: oy, v: h * 20 }); else if (h < .16) decos.push({ kind: 'rubble', x: ox, y: oy, v: h * 9 }); else if (h < .24 && t === Tl.G) decos.push({ kind: 'grass', x: ox, y: oy, v: h * 9 }); }
    else { if (h < .06) decos.push({ kind: 'vent', x: ox, y: oy, v: h * 20 }); else if (h < .14) decos.push({ kind: 'deadtree', x: ox, y: oy, v: h * 9 }); else if (h < .2) decos.push({ kind: 'rubble', x: ox, y: oy, v: h * 9 }); }
  }
})();

// 지하 성채: 방 4x3 격자를 복도로 잇는다(시드 고정이라 늘 같은 모양)
function dungeon() {
  map.fill(Tl.VD, GH * W, G2 * W);
  const floor = (x: number, y: number) => { if (x > 1 && x < W - 2 && y > GH + 1 && y < G2 - 2) map[y * W + x] = Tl.DF; };
  const rooms: { x: number; y: number; w: number; h: number }[] = [];
  for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 4; gx++) {
    const w = 6 + Math.floor(hash(gx, gy, 71) * 6), h = 5 + Math.floor(hash(gx, gy, 72) * 5);
    const cx = 10 + gx * 19 + Math.floor((hash(gx, gy, 73) - .5) * 4), cy = GH + 8 + gy * 11 + Math.floor((hash(gx, gy, 74) - .5) * 3);
    rooms.push({ x: cx - (w >> 1), y: cy - (h >> 1), w, h });
  }
  // 마지막 방(오른쪽 아래)은 보스방: 크게
  const B = rooms[11]; B.x -= 2; B.y -= 2; B.w += 5; B.h += 4;
  for (const r of rooms) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) floor(x, y);
  const mid = (r: typeof B) => ({ x: r.x + (r.w >> 1), y: r.y + (r.h >> 1) });
  const corridor = (a: typeof B, b: typeof B) => {
    const p = mid(a), q = mid(b);
    for (let x = Math.min(p.x, q.x); x <= Math.max(p.x, q.x); x++) { floor(x, p.y); floor(x, p.y + 1); }
    for (let y = Math.min(p.y, q.y); y <= Math.max(p.y, q.y); y++) { floor(q.x, y); floor(q.x + 1, y); }
  };
  // 뱀 모양으로 이어서 보스방이 가장 멀게
  const order = [0, 1, 2, 3, 7, 6, 5, 4, 8, 9, 10, 11];
  for (let i = 0; i < order.length - 1; i++) corridor(rooms[order[i]], rooms[order[i + 1]]);
  corridor(rooms[1], rooms[5]); corridor(rooms[6], rooms[10]);   // 지름길 두 곳
  // 바닥에 닿은 빈칸은 벽으로, 벽 일부에 횃불
  for (let y = GH; y < G2; y++) for (let x = 0; x < W; x++) {
    if (map[y * W + x] !== Tl.VD) continue;
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (map[(y + dy) * W + x + dx] === Tl.DF) near = true;
    if (near) { map[y * W + x] = Tl.DW; if (hash(x, y, 77) < .07) torches.push({ x, y }); }
  }
  const s = mid(rooms[0]), bm = mid(B);
  DUNGEON_BOSS.x = bm.x + .5; DUNGEON_BOSS.y = bm.y + .5;
  // 지상 입구: 무너진 성채 북쪽 길가 / 지하 출구: 첫 방
  const up = { x: 53.5, y: 15.5 }, down = { x: s.x + .5, y: s.y + .5 };
  portals.push({ x: up.x, y: up.y, to: { x: down.x + 1.6, y: down.y + .6 }, n: '애쉬 던전 입구', lv: 18 });
  portals.push({ x: down.x, y: down.y, to: { x: up.x + 1.6, y: up.y + .6 }, n: '지상으로', lv: 0 });
  // 2장 입구: 보스방 구석 ↔ 가라앉은 왕도 북쪽 끝
  const deep = { x: B.x + B.w - 2.5, y: B.y + B.h - 2.5 }, s2 = { x: 35.5, y: G2 + 1.5 };   // 북쪽 큰길(격자 거리 행 121~122)
  portals.push({ x: deep.x, y: deep.y, to: { x: s2.x + 2.6, y: s2.y + .9 }, n: '선큰 스웜프로', lv: 28 });
  portals.push({ x: s2.x, y: s2.y, to: { x: deep.x - 1.6, y: deep.y - 1.6 }, n: '애쉬 던전으로', lv: 0 });
  for (const p of portals) map[Math.floor(p.y) * W + Math.floor(p.x)] = p.y < GH ? Tl.ST : p.y < G2 ? Tl.DF : Tl.ST;
}
// 2장 가라앉은 왕도 세르벨: 외곽(G2~155) = 10칸 격자 거리 + 무너진 집터·물웅덩이, 왕궁(156~179) = 기둥 홀 + 수로 + 옥좌
function sunken() {
  map.fill(Tl.VD, G2 * W, G3 * W);
  const set = (x: number, y: number, t: number) => { if (x > 1 && x < W - 2 && y > G2 && y < G3 - 2) map[y * W + x] = t; };
  for (let y = G2 + 1; y < 155; y++) for (let x = 2; x < W - 2; x++) {
    const bx = (x - 5) % 10, by = (y - G2 - 1) % 10, street = bx === 0 || bx === 1 || by === 0 || by === 1 || x < 5 || y > 151;
    if (street) { set(x, y, Tl.ST); continue; }
    const rim = bx === 2 || bx === 9 || by === 2 || by === 9, h = hash(x, y, 91);
    set(x, y, rim && h < .3 ? Tl.WL : fbm(x / 6, y / 6, 92) > .56 ? Tl.WA : h > .97 ? Tl.RK : Tl.ST);
  }
  for (let y = 155; y < 158; y++) for (let x = 2; x < W - 2; x++) set(x, y, x >= 38 && x <= 42 ? Tl.ST : Tl.DW);   // 왕궁 성벽과 문
  for (let y = 158; y < G3 - 2; y++) for (let x = 6; x < W - 6; x++) {
    const pil = (x - 6) % 6 === 3 && (y - 158) % 5 === 2 && Math.abs(x - 40) > 3, canal = (x === 12 || x === 67) && y < 176;
    set(x, y, pil ? Tl.DW : canal ? Tl.WA : Tl.DF);
  }
  for (let y = G2; y < G3; y++) for (let x = 0; x < W; x++) {   // 바닥에 닿은 빈칸은 벽
    if (map[y * W + x] !== Tl.VD) continue;
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= G2 && yy < G3 && xx >= 0 && xx < W && map[yy * W + xx] !== Tl.VD && map[yy * W + xx] !== Tl.DW) near = true; }
    if (near) { map[y * W + x] = Tl.DW; if (y >= 156 && hash(x, y, 93) < .08) torches.push({ x, y }); }
  }
  for (let y = 158; y < G3 - 2; y++) for (let x = 6; x < W - 6; x++) if (map[y * W + x] === Tl.DW && hash(x, y, 94) < .5) torches.push({ x, y });
}
// 도전 전장: 타원형 방 하나(지하 성채 타일 재사용), 바깥 테두리는 벽, 횃불 4개
function arena() {
  map.fill(Tl.VD, G3 * W);
  const A = ARENA, inside = (x: number, y: number) => ((x + .5 - A.x) / A.rx) ** 2 + ((y + .5 - A.y) / A.ry) ** 2 <= 1;
  for (let y = G3 + 1; y < G4 - 1; y++) for (let x = 1; x < W - 1; x++) if (inside(x, y)) map[y * W + x] = Tl.DF;
  for (let y = G3; y < G4; y++) for (let x = 0; x < W; x++) {
    if (map[y * W + x] !== Tl.VD) continue;
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= G3 && yy < G4 && xx >= 0 && xx < W && map[yy * W + xx] === Tl.DF) near = true; }
    if (near) map[y * W + x] = Tl.DW;
  }
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {   // 동서남북 벽에 횃불
    let x = Math.floor(A.x), y = Math.floor(A.y); while (map[(y + dy) * W + x + dx] === Tl.DF) { x += dx; y += dy; }
    torches.push({ x: x + dx, y: y + dy });
  }
}
// 3장 잿불의 근원(12): 황무지(G4~235) = 재 바닥 + 바위 무리 + 큰길 2줄, 심연(236~259) = 동굴 바닥 + 용암 틈(막힘) + 보스 공터
function region3() {
  map.fill(Tl.VD, G4 * W);
  const set = (x: number, y: number, t: number) => { if (x > 1 && x < W - 2 && y > G4 && y < G5 - 2) map[y * W + x] = t; };
  for (let y = G4 + 1; y < 233; y++) for (let x = 2; x < W - 2; x++) {
    const n = fbm(x / 7, y / 7, 101), road = Math.abs(x - 40) < 2 || Math.abs(y - 214) < 1.5;
    set(x, y, road ? Tl.AS : n > .66 ? Tl.RK : n < .2 && hash(x, y, 102) < .5 ? Tl.HS : Tl.AS);
  }
  for (let y = 233; y < 236; y++) for (let x = 2; x < W - 2; x++) set(x, y, Math.abs(x - 40) < 3 ? Tl.AS : Tl.DW);   // 심연 입구 벽과 틈
  for (let y = 236; y < G5 - 2; y++) for (let x = 4; x < W - 4; x++) {
    const n = fbm(x / 5, y / 5, 103), clear = Math.hypot(x + .5 - IGNAR_BOSS.x, y + .5 - IGNAR_BOSS.y) < 10 || Math.abs(x - 40) < 2;
    set(x, y, clear ? Tl.DF : n > .7 ? Tl.HS : n < .22 ? Tl.DW : Tl.DF);
  }
  for (let y = G4; y < G5; y++) for (let x = 0; x < W; x++) {   // 바닥에 닿은 빈칸은 벽
    if (map[y * W + x] !== Tl.VD) continue;
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= G4 && yy < G5 && xx >= 0 && xx < W && map[yy * W + xx] !== Tl.VD && map[yy * W + xx] !== Tl.DW) near = true; }
    if (near) { map[y * W + x] = Tl.DW; if (y >= 236 && hash(x, y, 104) < .1) torches.push({ x, y }); }
  }
  // 입구: 수몰 왕궁 옥좌 뒤 ↔ 황무지 북쪽 큰길
  const deep = { x: SUNKEN_BOSS.x + 4, y: SUNKEN_BOSS.y + 2 }, s3 = { x: 40.5, y: G4 + 2.5 };
  portals.push({ x: deep.x, y: deep.y, to: { x: s3.x + 1.6, y: s3.y + 1.6 }, n: '옵시디언 필드로', lv: 40 });
  portals.push({ x: s3.x, y: s3.y, to: { x: deep.x - 1.6, y: deep.y - 1.6 }, n: '선큰 팰리스로', lv: 0 });
  for (const p of [deep, s3]) map[Math.floor(p.y) * W + Math.floor(p.x)] = p.y < G4 ? Tl.DF : Tl.AS;
}
// 4장 잿눈 설원(16): 설원(G5~293) = 잿눈 바닥 + 바위 무리 + 언 호수(막힘) + 큰길 2줄, 294~296 벽과 틈, 왕릉(297~319) = 판석 + 기둥 줄 + 보스 공터
function region4() {
  map.fill(Tl.VD, G5 * W, G6 * W);
  const set = (x: number, y: number, t: number) => { if (x > 1 && x < W - 2 && y > G5 && y < G6 - 2) map[y * W + x] = t; };
  for (let y = G5 + 1; y < 294; y++) for (let x = 2; x < W - 2; x++) {
    const n = fbm(x / 7, y / 7, 111), road = Math.abs(x - 40) < 2 || Math.abs(y - 276) < 1.5;
    set(x, y, road ? Tl.AS : n > .68 ? Tl.RK : n < .2 ? Tl.WA : Tl.AS);
  }
  for (let y = 294; y < 297; y++) for (let x = 2; x < W - 2; x++) set(x, y, Math.abs(x - 40) < 3 ? Tl.AS : Tl.DW);   // 왕릉 성벽과 문
  for (let y = 297; y < G6 - 2; y++) for (let x = 6; x < W - 6; x++) {
    const clear = Math.hypot(x + .5 - HALV_BOSS.x, y + .5 - HALV_BOSS.y) < 10 || Math.abs(x - 40) < 2;
    const pil = (x - 6) % 7 === 3 && (y - 297) % 5 === 2, n = fbm(x / 5, y / 5, 112);
    set(x, y, clear ? Tl.DF : pil || n < .2 ? Tl.DW : Tl.DF);
  }
  for (let y = G5; y < G6; y++) for (let x = 0; x < W; x++) {   // 바닥에 닿은 빈칸은 벽
    if (map[y * W + x] !== Tl.VD) continue;
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= G5 && yy < G6 && xx >= 0 && xx < W && map[yy * W + xx] !== Tl.VD && map[yy * W + xx] !== Tl.DW) near = true; }
    if (near) { map[y * W + x] = Tl.DW; if (y >= 297 && hash(x, y, 113) < .1) torches.push({ x, y }); }
  }
  // 입구: 이그나르 공터 서쪽 ↔ 설원 북쪽 큰길
  const deep = { x: IGNAR_BOSS.x - 5, y: IGNAR_BOSS.y + 2 }, s4 = { x: 40.5, y: G5 + 2.5 };
  portals.push({ x: deep.x, y: deep.y, to: { x: s4.x + 1.6, y: s4.y + 1.6 }, n: '스노우 필드로', lv: 50 });
  portals.push({ x: s4.x, y: s4.y, to: { x: deep.x + 1.6, y: deep.y - 1.6 }, n: '엠버 어비스로', lv: 0 });
  for (const p of [deep, s4]) map[Math.floor(p.y) * W + Math.floor(p.x)] = p.y < G5 ? Tl.DF : Tl.AS;
}
// 5장(17): 폭풍 절벽(G6~354) = 판석 + 바위 무리 + 재 언덕 + 큰길 2줄, 355~357 벽과 문, 잿빛 왕좌(358~377) = 판석 + 기둥 두 줄 + 보스 공터
function region5() {
  map.fill(Tl.VD, G6 * W, G7 * W);
  const set = (x: number, y: number, t: number) => { if (x > 1 && x < W - 2 && y > G6 && y < G7 - 2) map[y * W + x] = t; };
  for (let y = G6 + 1; y < 355; y++) for (let x = 2; x < W - 2; x++) {
    const n = fbm(x / 6, y / 6, 121), road = Math.abs(x - 40) < 2 || Math.abs(y - 337) < 1.5;
    set(x, y, road ? Tl.ST : n > .67 ? Tl.RK : n < .24 ? Tl.AS : Tl.ST);
  }
  for (let y = 355; y < 358; y++) for (let x = 2; x < W - 2; x++) set(x, y, Math.abs(x - 40) < 3 ? Tl.ST : Tl.DW);   // 왕좌의 성벽과 문
  for (let y = 358; y < G7 - 2; y++) for (let x = 6; x < W - 6; x++) {
    const clear = Math.hypot(x + .5 - AUREL_BOSS.x, y + .5 - AUREL_BOSS.y) < 10 || Math.abs(x - 40) < 2;
    const pil = (x === 22 || x === 58) && (y - 358) % 4 === 1, n = fbm(x / 5, y / 5, 122);
    set(x, y, clear ? Tl.DF : pil || n < .18 ? Tl.DW : Tl.DF);
  }
  for (let y = G6; y < G7; y++) for (let x = 0; x < W; x++) {   // 바닥에 닿은 빈칸은 벽
    if (map[y * W + x] !== Tl.VD) continue;
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= G6 && yy < G7 && xx >= 0 && xx < W && map[yy * W + xx] !== Tl.VD && map[yy * W + xx] !== Tl.DW) near = true; }
    if (near) { map[y * W + x] = Tl.DW; if (y >= 358 && hash(x, y, 123) < .12) torches.push({ x, y }); }
  }
  // 입구: 할바른 공터 동쪽 ↔ 절벽 북쪽 큰길
  const tomb = { x: HALV_BOSS.x + 5, y: HALV_BOSS.y + 2 }, s5 = { x: 40.5, y: G6 + 2.5 };
  portals.push({ x: tomb.x, y: tomb.y, to: { x: s5.x + 1.6, y: s5.y + 1.6 }, n: '스톰 클리프로', lv: 60 });
  portals.push({ x: s5.x, y: s5.y, to: { x: tomb.x - 1.6, y: tomb.y - 1.6 }, n: '프로스트 툼으로', lv: 0 });
  for (const p of [tomb, s5]) map[Math.floor(p.y) * W + Math.floor(p.x)] = p.y < G6 ? Tl.DF : Tl.ST;
}
// 6장(20): 공허 해안(G7~414) = 재 모래 + 검은 물웅덩이(막힘) + 바위 + 큰길 2줄, 415~417 벽과 문, 공허의 성소(418~437) = 판석 + 둥근 기둥 고리 + 보스 공터
function region6() {
  map.fill(Tl.VD, G7 * W, G8 * W);
  const set = (x: number, y: number, t: number) => { if (x > 1 && x < W - 2 && y > G7 && y < G8 - 2) map[y * W + x] = t; };
  for (let y = G7 + 1; y < 415; y++) for (let x = 2; x < W - 2; x++) {
    const n = fbm(x / 7, y / 7, 131), road = Math.abs(x - 40) < 2 || Math.abs(y - 397) < 1.5;
    set(x, y, road ? Tl.AS : n < .2 ? Tl.WA : n > .7 ? Tl.RK : Tl.AS);
  }
  for (let y = 415; y < 418; y++) for (let x = 2; x < W - 2; x++) set(x, y, Math.abs(x - 40) < 3 ? Tl.DF : Tl.DW);   // 성소의 벽과 문
  for (let y = 418; y < G8 - 2; y++) for (let x = 6; x < W - 6; x++) {
    const d = Math.hypot(x + .5 - NYX_BOSS.x, y + .5 - NYX_BOSS.y), ring = d > 13 && d < 14.2 && (Math.round(Math.atan2(y - NYX_BOSS.y, x - NYX_BOSS.x) * 4) % 2 === 0);
    const n = fbm(x / 5, y / 5, 132);
    set(x, y, d < 10 || Math.abs(x - 40) < 2 ? Tl.DF : ring || n < .18 ? Tl.DW : Tl.DF);
  }
  for (let y = G7; y < G8; y++) for (let x = 0; x < W; x++) {   // 바닥에 닿은 빈칸은 벽
    if (map[y * W + x] !== Tl.VD) continue;
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= G7 && yy < G8 && xx >= 0 && xx < W && map[yy * W + xx] !== Tl.VD && map[yy * W + xx] !== Tl.DW) near = true; }
    if (near) { map[y * W + x] = Tl.DW; if (y >= 418 && hash(x, y, 133) < .1) torches.push({ x, y }); }
  }
  // 입구: 아우렐 공터 서쪽 ↔ 해안 북쪽 큰길
  const throne = { x: AUREL_BOSS.x - 5, y: AUREL_BOSS.y + 2 }, s6 = { x: 40.5, y: G7 + 2.5 };
  portals.push({ x: throne.x, y: throne.y, to: { x: s6.x + 1.6, y: s6.y + 1.6 }, n: '보이드 코스트로', lv: 70 });
  portals.push({ x: s6.x, y: s6.y, to: { x: throne.x + 1.6, y: throne.y - 1.6 }, n: '애쉬 쓰론으로', lv: 0 });
  for (const p of [throne, s6]) map[Math.floor(p.y) * W + Math.floor(p.x)] = p.y < G7 ? Tl.DF : Tl.AS;
}
// 7장(21): 유리 사막(G8~474) = 재 모래 + 유리 판석 + 바위 무리 + 큰길 2줄, 475~477 벽과 문, 별빛 신전(478~497) = 판석 + 기둥 네 줄 + 보스 공터
function region7() {
  map.fill(Tl.VD, G8 * W, G9 * W);
  const set = (x: number, y: number, t: number) => { if (x > 1 && x < W - 2 && y > G8 && y < G9 - 2) map[y * W + x] = t; };
  for (let y = G8 + 1; y < 475; y++) for (let x = 2; x < W - 2; x++) {
    const n = fbm(x / 8, y / 8, 141), road = Math.abs(x - 40) < 2 || Math.abs(y - 457) < 1.5;
    set(x, y, road ? Tl.ST : n > .69 ? Tl.RK : n < .3 ? Tl.ST : Tl.AS);
  }
  for (let y = 475; y < 478; y++) for (let x = 2; x < W - 2; x++) set(x, y, Math.abs(x - 40) < 3 ? Tl.DF : Tl.DW);   // 신전의 벽과 문
  for (let y = 478; y < G9 - 2; y++) for (let x = 6; x < W - 6; x++) {
    const clear = Math.hypot(x + .5 - ELION_BOSS.x, y + .5 - ELION_BOSS.y) < 10 || Math.abs(x - 40) < 2;
    const pil = (x === 14 || x === 26 || x === 54 || x === 66) && (y - 478) % 3 === 1, n = fbm(x / 5, y / 5, 142);
    set(x, y, clear ? Tl.DF : pil || n < .16 ? Tl.DW : Tl.DF);
  }
  for (let y = G8; y < G9; y++) for (let x = 0; x < W; x++) {   // 바닥에 닿은 빈칸은 벽
    if (map[y * W + x] !== Tl.VD) continue;
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= G8 && yy < G9 && xx >= 0 && xx < W && map[yy * W + xx] !== Tl.VD && map[yy * W + xx] !== Tl.DW) near = true; }
    if (near) { map[y * W + x] = Tl.DW; if (y >= 478 && hash(x, y, 143) < .12) torches.push({ x, y }); }
  }
  // 입구: 녹스 공터 동쪽 ↔ 사막 북쪽 큰길
  const sanct = { x: NYX_BOSS.x + 5, y: NYX_BOSS.y + 2 }, s7 = { x: 40.5, y: G8 + 2.5 };
  portals.push({ x: sanct.x, y: sanct.y, to: { x: s7.x + 1.6, y: s7.y + 1.6 }, n: '글래스 데저트로', lv: 80 });
  portals.push({ x: s7.x, y: s7.y, to: { x: sanct.x - 1.6, y: sanct.y - 1.6 }, n: '보이드 생텀으로', lv: 0 });
  for (const p of [sanct, s7]) map[Math.floor(p.y) * W + Math.floor(p.x)] = p.y < G8 ? Tl.DF : Tl.ST;
}
// 8장(23): 잿하늘 고원(G9~534) = 재 + 바위 능선 + 갈라진 판석 + 큰길 2줄, 535~537 벽과 문, 근원의 제단(538~557) = 판석 + 기둥 고리 + 보스 공터
function region8() {
  map.fill(Tl.VD, G9 * W, G10 * W);
  const set = (x: number, y: number, t: number) => { if (x > 1 && x < W - 2 && y > G9 && y < G10 - 2) map[y * W + x] = t; };
  for (let y = G9 + 1; y < 535; y++) for (let x = 2; x < W - 2; x++) {
    const n = fbm(x / 7, y / 7, 151), road = Math.abs(x - 40) < 2 || Math.abs(y - 518) < 1.5;
    set(x, y, road ? Tl.ST : n > .7 ? Tl.RK : n < .28 ? Tl.ST : Tl.AS);
  }
  for (let y = 535; y < 538; y++) for (let x = 2; x < W - 2; x++) set(x, y, Math.abs(x - 40) < 3 ? Tl.DF : Tl.DW);   // 제단의 벽과 문
  for (let y = 538; y < G10 - 2; y++) for (let x = 6; x < W - 6; x++) {
    const d = Math.hypot(x + .5 - ORDEN_BOSS.x, y + .5 - ORDEN_BOSS.y), clear = d < 10 || Math.abs(x - 40) < 2;
    const pil = (x === 12 || x === 24 || x === 56 || x === 68) && (y - 538) % 4 === 1, n = fbm(x / 5, y / 5, 152);
    set(x, y, clear ? Tl.DF : pil || n < .15 ? Tl.DW : Tl.DF);
  }
  for (let y = G9; y < G10; y++) for (let x = 0; x < W; x++) {   // 바닥에 닿은 빈칸은 벽
    if (map[y * W + x] !== Tl.VD) continue;
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= G9 && yy < G10 && xx >= 0 && xx < W && map[yy * W + xx] !== Tl.VD && map[yy * W + xx] !== Tl.DW) near = true; }
    if (near) { map[y * W + x] = Tl.DW; if (y >= 538 && hash(x, y, 153) < .12) torches.push({ x, y }); }
  }
  // 입구: 엘리온 공터 동쪽 ↔ 고원 북쪽 큰길
  const temple = { x: ELION_BOSS.x + 5, y: ELION_BOSS.y + 2 }, s8 = { x: 40.5, y: G9 + 2.5 };
  portals.push({ x: temple.x, y: temple.y, to: { x: s8.x + 1.6, y: s8.y + 1.6 }, n: '애쉬 하이랜드로', lv: 90 });
  portals.push({ x: s8.x, y: s8.y, to: { x: temple.x - 1.6, y: temple.y - 1.6 }, n: '스타 템플로', lv: 0 });
  for (const p of [temple, s8]) map[Math.floor(p.y) * W + Math.floor(p.x)] = p.y < G9 ? Tl.DF : Tl.ST;
}
// 9장(35): 재빛 해협(G10~594) = 재 모래 + 얕은 물웅덩이 + 바위 + 큰길 2줄, 595~597 벽과 문, 침묵의 탑(598~617) = 판석 + 기둥 두 겹 + 보스 공터
function region9() {
  map.fill(Tl.VD, G10 * W, G11 * W);
  const set = (x: number, y: number, t: number) => { if (x > 1 && x < W - 2 && y > G10 && y < G11 - 2) map[y * W + x] = t; };
  for (let y = G10 + 1; y < 595; y++) for (let x = 2; x < W - 2; x++) {
    const n = fbm(x / 7, y / 7, 161), road = Math.abs(x - 40) < 2 || Math.abs(y - 578) < 1.5;
    set(x, y, road ? Tl.ST : n > .72 ? Tl.RK : n < .2 ? Tl.WA : n < .34 ? Tl.ST : Tl.AS);
  }
  for (let y = 595; y < 598; y++) for (let x = 2; x < W - 2; x++) set(x, y, Math.abs(x - 40) < 3 ? Tl.DF : Tl.DW);   // 탑의 벽과 문
  for (let y = 598; y < G11 - 2; y++) for (let x = 6; x < W - 6; x++) {
    const d = Math.hypot(x + .5 - VELAS_BOSS.x, y + .5 - VELAS_BOSS.y), clear = d < 10 || Math.abs(x - 40) < 2;
    const pil = (x === 10 || x === 20 || x === 60 || x === 70) && (y - 598) % 3 === 1, n = fbm(x / 5, y / 5, 162);
    set(x, y, clear ? Tl.DF : pil || n < .15 ? Tl.DW : Tl.DF);
  }
  for (let y = G10; y < G11; y++) for (let x = 0; x < W; x++) {   // 바닥에 닿은 빈칸은 벽
    if (map[y * W + x] !== Tl.VD) continue;
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= G10 && yy < G11 && xx >= 0 && xx < W && map[yy * W + xx] !== Tl.VD && map[yy * W + xx] !== Tl.DW) near = true; }
    if (near) { map[y * W + x] = Tl.DW; if (y >= 598 && hash(x, y, 163) < .12) torches.push({ x, y }); }
  }
  // 입구: 오르덴 공터 동쪽 ↔ 해협 북쪽 큰길
  const altar = { x: ORDEN_BOSS.x + 5, y: ORDEN_BOSS.y + 2 }, s9 = { x: 40.5, y: G10 + 2.5 };
  portals.push({ x: altar.x, y: altar.y, to: { x: s9.x + 1.6, y: s9.y + 1.6 }, n: '코랄 베이로', lv: 100 });
  portals.push({ x: s9.x, y: s9.y, to: { x: altar.x - 1.6, y: altar.y - 1.6 }, n: '오리진 슈라인으로', lv: 0 });
  for (const p of [altar, s9]) map[Math.floor(p.y) * W + Math.floor(p.x)] = p.y < G10 ? Tl.DF : Tl.ST;
}
// 10장(36): 부서진 하늘길(G11~654) = 재 + 떠 있는 바위(빈 암흑 틈) + 판석 길 2줄, 655~657 벽과 문, 첫 불의 옥좌(658~677) = 판석 + 기둥 고리 + 보스 공터
function region10() {
  map.fill(Tl.VD, G11 * W, G12 * W);
  const set = (x: number, y: number, t: number) => { if (x > 1 && x < W - 2 && y > G11 && y < G12 - 2) map[y * W + x] = t; };
  for (let y = G11 + 1; y < 655; y++) for (let x = 2; x < W - 2; x++) {
    const n = fbm(x / 6, y / 6, 171), road = Math.abs(x - 40) < 2 || Math.abs(y - 638) < 1.5;
    set(x, y, road ? Tl.ST : n > .73 ? Tl.RK : n < .2 ? Tl.VD : n < .34 ? Tl.ST : Tl.AS);
  }
  for (let y = 655; y < 658; y++) for (let x = 2; x < W - 2; x++) set(x, y, Math.abs(x - 40) < 3 ? Tl.DF : Tl.DW);   // 옥좌의 벽과 문
  for (let y = 658; y < G12 - 2; y++) for (let x = 6; x < W - 6; x++) {
    const d = Math.hypot(x + .5 - ASHARA_BOSS.x, y + .5 - ASHARA_BOSS.y), clear = d < 10 || Math.abs(x - 40) < 2;
    const ring = Math.abs(d - 14) < .6 && (Math.round(Math.atan2(y - ASHARA_BOSS.y, x - ASHARA_BOSS.x) * 4) % 2 === 0), n = fbm(x / 5, y / 5, 172);
    set(x, y, clear ? Tl.DF : ring || n < .15 ? Tl.DW : Tl.DF);
  }
  for (let y = G11; y < G12; y++) for (let x = 0; x < W; x++) {   // 바닥에 닿은 빈칸은 벽
    if (map[y * W + x] !== Tl.VD) continue;
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= G11 && yy < G12 && xx >= 0 && xx < W && map[yy * W + xx] !== Tl.VD && map[yy * W + xx] !== Tl.DW) near = true; }
    if (near) { map[y * W + x] = Tl.DW; if (y >= 658 && hash(x, y, 173) < .12) torches.push({ x, y }); }
  }
  // 입구: 벨라스 공터 동쪽 ↔ 하늘길 북쪽 큰길
  const tower = { x: VELAS_BOSS.x + 5, y: VELAS_BOSS.y + 2 }, s10 = { x: 40.5, y: G11 + 2.5 };
  portals.push({ x: tower.x, y: tower.y, to: { x: s10.x + 1.6, y: s10.y + 1.6 }, n: '스카이 브리지로', lv: 110 });
  portals.push({ x: s10.x, y: s10.y, to: { x: tower.x - 1.6, y: tower.y - 1.6 }, n: '사일런트 타워로', lv: 0 });
  for (const p of [tower, s10]) map[Math.floor(p.y) * W + Math.floor(p.x)] = p.y < G11 ? Tl.DF : Tl.ST;
}
// 11장(47): 불씨의 정원(G12~714) = 재 풀밭 + 불씨 웅덩이(빈 암흑) + 판석 길, 715~717 벽과 문, 새벽의 대성당(718~737) = 판석 + 기둥 두 줄 + 보스 공터
function region11() {
  map.fill(Tl.VD, G12 * W, G13 * W);
  const set = (x: number, y: number, t: number) => { if (x > 1 && x < W - 2 && y > G12 && y < G13 - 2) map[y * W + x] = t; };
  for (let y = G12 + 1; y < 715; y++) for (let x = 2; x < W - 2; x++) {
    const n = fbm(x / 7, y / 7, 181), road = Math.abs(x - 40) < 2 || Math.abs(y - 697) < 1.5;
    set(x, y, road ? Tl.ST : n > .74 ? Tl.RK : n < .18 ? Tl.VD : n < .3 ? Tl.AS : Tl.G);
  }
  for (let y = 715; y < 718; y++) for (let x = 2; x < W - 2; x++) set(x, y, Math.abs(x - 40) < 3 ? Tl.DF : Tl.DW);   // 대성당 벽과 문
  for (let y = 718; y < G13 - 2; y++) for (let x = 6; x < W - 6; x++) {
    const d = Math.hypot(x + .5 - RIEL_BOSS.x, y + .5 - RIEL_BOSS.y), clear = d < 10 || Math.abs(x - 40) < 2;
    const pillar = (Math.abs(x - 28) < .6 || Math.abs(x - 52) < .6) && y % 3 === 0, n = fbm(x / 5, y / 5, 182);
    set(x, y, clear ? Tl.DF : pillar || n < .14 ? Tl.DW : Tl.DF);
  }
  for (let y = G12; y < G13; y++) for (let x = 0; x < W; x++) {   // 바닥에 닿은 빈칸은 벽
    if (map[y * W + x] !== Tl.VD) continue;
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= G12 && yy < G13 && xx >= 0 && xx < W && map[yy * W + xx] !== Tl.VD && map[yy * W + xx] !== Tl.DW) near = true; }
    if (near) { map[y * W + x] = Tl.DW; if (y >= 718 && hash(x, y, 183) < .12) torches.push({ x, y }); }
  }
  // 입구: 아샤라 공터 동쪽 ↔ 정원 북쪽 큰길
  const throne = { x: ASHARA_BOSS.x + 5, y: ASHARA_BOSS.y + 2 }, s11 = { x: 40.5, y: G12 + 2.5 };
  portals.push({ x: throne.x, y: throne.y, to: { x: s11.x + 1.6, y: s11.y + 1.6 }, n: '버닝 가든으로', lv: 120 });
  portals.push({ x: s11.x, y: s11.y, to: { x: throne.x - 1.6, y: throne.y - 1.6 }, n: '플레임 쓰론으로', lv: 0 });
  for (const p of [throne, s11]) map[Math.floor(p.y) * W + Math.floor(p.x)] = p.y < G12 ? Tl.DF : Tl.ST;
}
// 12장(48): 빛바랜 성벽 길(G13~774) = 판석 성벽 길 + 무너진 벽 조각 + 재, 775~777 벽과 문, 여명의 왕좌(778~797) = 판석 + 계단식 단 + 보스 공터
function region12() {
  map.fill(Tl.VD, G13 * W, G14 * W);
  const set = (x: number, y: number, t: number) => { if (x > 1 && x < W - 2 && y > G13 && y < G14 - 2) map[y * W + x] = t; };
  for (let y = G13 + 1; y < 775; y++) for (let x = 2; x < W - 2; x++) {
    const n = fbm(x / 6, y / 6, 191), road = Math.abs(x - 40) < 2 || Math.abs(y - 757) < 1.5, wall = (x % 11 === 0) && hash(x, y, 192) < .5;
    set(x, y, road ? Tl.ST : n < .2 ? Tl.VD : wall || n > .76 ? Tl.RK : n < .36 ? Tl.AS : Tl.ST);
  }
  for (let y = 775; y < 778; y++) for (let x = 2; x < W - 2; x++) set(x, y, Math.abs(x - 40) < 3 ? Tl.DF : Tl.DW);   // 왕좌의 벽과 문
  for (let y = 778; y < G14 - 2; y++) for (let x = 6; x < W - 6; x++) {
    const d = Math.hypot(x + .5 - SOLEN_BOSS.x, y + .5 - SOLEN_BOSS.y), clear = d < 10 || Math.abs(x - 40) < 2;
    const step = Math.abs(d - 13) < .6 && hash(x, y, 193) < .7, n = fbm(x / 5, y / 5, 194);
    set(x, y, clear ? Tl.DF : step || n < .14 ? Tl.DW : Tl.DF);
  }
  for (let y = G13; y < G14; y++) for (let x = 0; x < W; x++) {   // 바닥에 닿은 빈칸은 벽
    if (map[y * W + x] !== Tl.VD) continue;
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= G13 && yy < G14 && xx >= 0 && xx < W && map[yy * W + xx] !== Tl.VD && map[yy * W + xx] !== Tl.DW) near = true; }
    if (near) { map[y * W + x] = Tl.DW; if (y >= 778 && hash(x, y, 195) < .12) torches.push({ x, y }); }
  }
  // 입구: 리엘 공터 동쪽 ↔ 성벽 길 북쪽 큰길
  const cath = { x: RIEL_BOSS.x + 5, y: RIEL_BOSS.y + 2 }, s12 = { x: 40.5, y: G13 + 2.5 };
  portals.push({ x: cath.x, y: cath.y, to: { x: s12.x + 1.6, y: s12.y + 1.6 }, n: '선라이트 월로', lv: 130 });
  portals.push({ x: s12.x, y: s12.y, to: { x: cath.x - 1.6, y: cath.y - 1.6 }, n: '오로라 캐시드럴로', lv: 0 });
  for (const p of [cath, s12]) map[Math.floor(p.y) * W + Math.floor(p.x)] = p.y < G13 ? Tl.DF : Tl.ST;
}
// 13장(58): 빛고리 고원(G14~834) = 풀밭 고원 + 바위·나무 + 돌길, 835~837 벽과 문, 고리의 성소(838~857) = 바닥 + 기둥 고리 + 보스 공터
function region13() {
  map.fill(Tl.VD, G14 * W, G15 * W);
  const set = (x: number, y: number, t: number) => { if (x > 1 && x < W - 2 && y > G14 && y < G15 - 2) map[y * W + x] = t; };
  for (let y = G14 + 1; y < 835; y++) for (let x = 2; x < W - 2; x++) {
    const n = fbm(x / 7, y / 7, 201), road = Math.abs(x - 40) < 2 || Math.abs(y - 818) < 1.5;
    set(x, y, road ? Tl.ST : n < .18 ? Tl.VD : n > .78 ? Tl.RK : n > .7 && hash(x, y, 202) < .35 ? Tl.TR : n < .3 ? Tl.ST : Tl.G);
  }
  for (let y = 835; y < 838; y++) for (let x = 2; x < W - 2; x++) set(x, y, Math.abs(x - 40) < 3 ? Tl.DF : Tl.DW);   // 성소의 벽과 문
  for (let y = 838; y < G15 - 2; y++) for (let x = 6; x < W - 6; x++) {
    const d = Math.hypot(x + .5 - SERAPH_BOSS.x, y + .5 - SERAPH_BOSS.y), clear = d < 10 || Math.abs(x - 40) < 2;
    const a = Math.atan2(y + .5 - SERAPH_BOSS.y, x + .5 - SERAPH_BOSS.x), pillar = Math.abs(d - 13) < .7 && Math.cos(a * 8) > .6, n = fbm(x / 5, y / 5, 203);
    set(x, y, clear ? Tl.DF : pillar || n < .14 ? Tl.DW : Tl.DF);
  }
  for (let y = G14; y < G15; y++) for (let x = 0; x < W; x++) {   // 바닥에 닿은 빈칸은 벽
    if (map[y * W + x] !== Tl.VD) continue;
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= G14 && yy < G15 && xx >= 0 && xx < W && map[yy * W + xx] !== Tl.VD && map[yy * W + xx] !== Tl.DW) near = true; }
    if (near) { map[y * W + x] = Tl.DW; if (y >= 838 && hash(x, y, 204) < .12) torches.push({ x, y }); }
  }
  // 입구: 솔렌 공터 동쪽 ↔ 고원 북쪽 큰길
  const thr = { x: SOLEN_BOSS.x + 5, y: SOLEN_BOSS.y + 2 }, s13 = { x: 40.5, y: G14 + 2.5 };
  portals.push({ x: thr.x, y: thr.y, to: { x: s13.x + 1.6, y: s13.y + 1.6 }, n: '헤일로 힐로', lv: 140 });
  portals.push({ x: s13.x, y: s13.y, to: { x: thr.x - 1.6, y: thr.y - 1.6 }, n: '선라이즈 쓰론으로', lv: 0 });
  for (const p of [thr, s13]) map[Math.floor(p.y) * W + Math.floor(p.x)] = p.y < G14 ? Tl.DF : Tl.ST;
}
// 14장(60): 운해의 계단(G15~894) = 구름바다(빈 암흑) 위 돌계단 + 바위, 895~897 벽과 문, 고리의 정점(898~917) = 바닥 + 두 겹 기둥 고리 + 보스 공터
function region14() {
  map.fill(Tl.VD, G15 * W, G16 * W);
  const set = (x: number, y: number, t: number) => { if (x > 1 && x < W - 2 && y > G15 && y < G16 - 2) map[y * W + x] = t; };
  for (let y = G15 + 1; y < 895; y++) for (let x = 2; x < W - 2; x++) {
    const n = fbm(x / 6, y / 6, 211), road = Math.abs(x - 40) < 2 || Math.abs(y - 878) < 1.5, step = (y % 9 === 0) && Math.abs(x - 40) < 14;
    set(x, y, road || step ? Tl.ST : n < .22 ? Tl.VD : n > .8 ? Tl.RK : n < .34 ? Tl.AS : n > .66 && hash(x, y, 212) < .25 ? Tl.TR : Tl.ST);
  }
  for (let y = 895; y < 898; y++) for (let x = 2; x < W - 2; x++) set(x, y, Math.abs(x - 40) < 3 ? Tl.DF : Tl.DW);   // 정점의 벽과 문
  for (let y = 898; y < G16 - 2; y++) for (let x = 6; x < W - 6; x++) {
    const d = Math.hypot(x + .5 - NOERA_BOSS.x, y + .5 - NOERA_BOSS.y), clear = d < 10 || Math.abs(x - 40) < 2;
    const a = Math.atan2(y + .5 - NOERA_BOSS.y, x + .5 - NOERA_BOSS.x), pillar = (Math.abs(d - 12) < .7 && Math.cos(a * 6) > .7) || (Math.abs(d - 15) < .7 && Math.cos(a * 10 + 1) > .7), n = fbm(x / 5, y / 5, 213);
    set(x, y, clear ? Tl.DF : pillar || n < .14 ? Tl.DW : Tl.DF);
  }
  for (let y = G15; y < G16; y++) for (let x = 0; x < W; x++) {   // 바닥에 닿은 빈칸은 벽
    if (map[y * W + x] !== Tl.VD) continue;
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= G15 && yy < G16 && xx >= 0 && xx < W && map[yy * W + xx] !== Tl.VD && map[yy * W + xx] !== Tl.DW) near = true; }
    if (near) { map[y * W + x] = Tl.DW; if (y >= 898 && hash(x, y, 214) < .12) torches.push({ x, y }); }
  }
  // 입구: 세라핀 공터 동쪽 ↔ 운해의 계단 북쪽 큰길
  const shr = { x: SERAPH_BOSS.x + 5, y: SERAPH_BOSS.y + 2 }, s14 = { x: 40.5, y: G15 + 2.5 };
  portals.push({ x: shr.x, y: shr.y, to: { x: s14.x + 1.6, y: s14.y + 1.6 }, n: '클라우드 웨이로', lv: 150 });
  portals.push({ x: s14.x, y: s14.y, to: { x: shr.x - 1.6, y: shr.y - 1.6 }, n: '헤일로 생텀으로', lv: 0 });
  for (const p of [shr, s14]) map[Math.floor(p.y) * W + Math.floor(p.x)] = p.y < G15 ? Tl.DF : Tl.ST;
}
// 15장(74): 떠도는 하늘섬(G16~954) = 빈 하늘(암흑) 위 섬 덩어리(풀·돌·나무) + 큰길 다리, 955~957 관문 벽, 먼 땅의 관문(958~977) = 바닥 + 세 겹 기둥 + 보스 공터
function region15() {
  map.fill(Tl.VD, G16 * W, G17 * W);
  const set = (x: number, y: number, t: number) => { if (x > 1 && x < W - 2 && y > G16 && y < G17 - 2) map[y * W + x] = t; };
  for (let y = G16 + 1; y < 955; y++) for (let x = 2; x < W - 2; x++) {
    const n = fbm(x / 7, y / 7, 231), road = Math.abs(x - 40) < 2 || Math.abs(y - 938) < 1.5 || Math.abs(x - 20) < 1.5 && y > 930 || Math.abs(x - 60) < 1.5 && y > 930;
    set(x, y, road ? Tl.ST : n < .3 ? Tl.VD : n > .82 ? Tl.RK : n > .7 && hash(x, y, 232) < .3 ? Tl.TR : n < .4 ? Tl.AS : Tl.G);
  }
  for (let y = 955; y < 958; y++) for (let x = 2; x < W - 2; x++) set(x, y, Math.abs(x - 40) < 3 ? Tl.DF : Tl.DW);   // 관문 벽과 문
  for (let y = 958; y < G17 - 2; y++) for (let x = 6; x < W - 6; x++) {
    const d = Math.hypot(x + .5 - ISEREN_BOSS.x, y + .5 - ISEREN_BOSS.y), clear = d < 10 || Math.abs(x - 40) < 2;
    const a = Math.atan2(y + .5 - ISEREN_BOSS.y, x + .5 - ISEREN_BOSS.x), pillar = (Math.abs(d - 12) < .7 && Math.cos(a * 8) > .75) || (Math.abs(d - 15.5) < .7 && Math.cos(a * 12 + 1) > .75), n = fbm(x / 5, y / 5, 233);
    set(x, y, clear ? Tl.DF : pillar || n < .14 ? Tl.DW : Tl.DF);
  }
  for (let y = G16; y < G17; y++) for (let x = 0; x < W; x++) {   // 바닥에 닿은 빈칸은 벽
    if (map[y * W + x] !== Tl.VD) continue;
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= G16 && yy < G17 && xx >= 0 && xx < W && map[yy * W + xx] !== Tl.VD && map[yy * W + xx] !== Tl.DW) near = true; }
    if (near) { map[y * W + x] = Tl.DW; if (y >= 958 && hash(x, y, 234) < .12) torches.push({ x, y }); }
  }
  // 입구: 노에라 공터 동쪽 ↔ 하늘섬 북쪽 큰길
  const apx = { x: NOERA_BOSS.x + 5, y: NOERA_BOSS.y + 2 }, s15 = { x: 40.5, y: G16 + 2.5 };
  portals.push({ x: apx.x, y: apx.y, to: { x: s15.x + 1.6, y: s15.y + 1.6 }, n: '플로팅 아일랜드로', lv: 160 });
  portals.push({ x: s15.x, y: s15.y, to: { x: apx.x - 1.6, y: apx.y - 1.6 }, n: '에이펙스 링으로', lv: 0 });
  for (const p of [apx, s15]) map[Math.floor(p.y) * W + Math.floor(p.x)] = p.y < G16 ? Tl.DF : Tl.ST;
}
// 16장(76): 잿빛 왕관의 들(G17~1014) = 재 땅(구덩이·바위·마른 나무) + 큰길, 1015~1017 무덤 벽, 첫 왕관의 무덤(1018~1037) = 바닥 + 두 겹 기둥 + 보스 공터
function region16() {
  map.fill(Tl.VD, G17 * W, G18 * W);
  const set = (x: number, y: number, t: number) => { if (x > 1 && x < W - 2 && y > G17 && y < G18 - 2) map[y * W + x] = t; };
  for (let y = G17 + 1; y < 1015; y++) for (let x = 2; x < W - 2; x++) {
    const n = fbm(x / 7, y / 7, 241), road = Math.abs(x - 40) < 2 || Math.abs(y - 998) < 1.5 || Math.abs(x - 20) < 1.5 && y > 990 || Math.abs(x - 60) < 1.5 && y > 990;
    set(x, y, road ? Tl.ST : n < .2 ? Tl.VD : n > .8 ? Tl.RK : n > .68 && hash(x, y, 242) < .25 ? Tl.TR : n < .55 ? Tl.AS : Tl.ST);
  }
  for (let y = 1015; y < 1018; y++) for (let x = 2; x < W - 2; x++) set(x, y, Math.abs(x - 40) < 3 ? Tl.DF : Tl.DW);   // 관문 벽과 문
  for (let y = 1018; y < G18 - 2; y++) for (let x = 6; x < W - 6; x++) {
    const d = Math.hypot(x + .5 - KAIREN_BOSS.x, y + .5 - KAIREN_BOSS.y), clear = d < 10 || Math.abs(x - 40) < 2;
    const a = Math.atan2(y + .5 - KAIREN_BOSS.y, x + .5 - KAIREN_BOSS.x), pillar = (Math.abs(d - 12) < .7 && Math.cos(a * 8) > .75) || (Math.abs(d - 15.5) < .7 && Math.cos(a * 12 + 1) > .75), n = fbm(x / 5, y / 5, 243);
    set(x, y, clear ? Tl.DF : pillar || n < .14 ? Tl.DW : Tl.DF);
  }
  for (let y = G17; y < G18; y++) for (let x = 0; x < W; x++) {   // 바닥에 닿은 빈칸은 벽
    if (map[y * W + x] !== Tl.VD) continue;
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= G17 && yy < G18 && xx >= 0 && xx < W && map[yy * W + xx] !== Tl.VD && map[yy * W + xx] !== Tl.DW) near = true; }
    if (near) { map[y * W + x] = Tl.DW; if (y >= 1018 && hash(x, y, 244) < .12) torches.push({ x, y }); }
  }
  // 입구: 이세른 공터 동쪽 ↔ 잿빛 들 북쪽 큰길
  const apy = { x: ISEREN_BOSS.x + 5, y: ISEREN_BOSS.y + 2 }, s16 = { x: 40.5, y: G17 + 2.5 };
  portals.push({ x: apy.x, y: apy.y, to: { x: s16.x + 1.6, y: s16.y + 1.6 }, n: '크라운 필드로', lv: 170 });
  portals.push({ x: s16.x, y: s16.y, to: { x: apy.x - 1.6, y: apy.y - 1.6 }, n: '그랜드 게이트로', lv: 0 });
  for (const p of [apy, s16]) map[Math.floor(p.y) * W + Math.floor(p.x)] = p.y < G17 ? Tl.DF : Tl.ST;
}
// 17장(82): 잿풀 골짜기(G18~1074) = 재를 뚫고 돋은 풀밭(나무·바위·잿빛 땅 조금) + 큰길, 1075~1077 굴 입구 벽, 첫 뿌리의 굴(1078~1097) = 바닥 + 두 겹 기둥 + 보스 공터
function region17() {
  map.fill(Tl.VD, G18 * W, G19 * W);
  const set = (x: number, y: number, t: number) => { if (x > 1 && x < W - 2 && y > G18 && y < G19 - 2) map[y * W + x] = t; };
  for (let y = G18 + 1; y < 1075; y++) for (let x = 2; x < W - 2; x++) {
    const n = fbm(x / 7, y / 7, 251), road = Math.abs(x - 40) < 2 || Math.abs(y - 1058) < 1.5 || Math.abs(x - 20) < 1.5 && y > 1050 || Math.abs(x - 60) < 1.5 && y > 1050;
    set(x, y, road ? Tl.ST : n < .2 ? Tl.VD : n > .82 ? Tl.RK : n > .62 && hash(x, y, 252) < .3 ? Tl.TR : n < .32 ? Tl.AS : Tl.G);
  }
  for (let y = 1075; y < 1078; y++) for (let x = 2; x < W - 2; x++) set(x, y, Math.abs(x - 40) < 3 ? Tl.DF : Tl.DW);   // 굴 입구 벽과 문
  for (let y = 1078; y < G19 - 2; y++) for (let x = 6; x < W - 6; x++) {
    const d = Math.hypot(x + .5 - VEYRA_BOSS.x, y + .5 - VEYRA_BOSS.y), clear = d < 10 || Math.abs(x - 40) < 2;
    const a = Math.atan2(y + .5 - VEYRA_BOSS.y, x + .5 - VEYRA_BOSS.x), pillar = (Math.abs(d - 12) < .7 && Math.cos(a * 8) > .75) || (Math.abs(d - 15.5) < .7 && Math.cos(a * 12 + 1) > .75), n = fbm(x / 5, y / 5, 253);
    set(x, y, clear ? Tl.DF : pillar || n < .14 ? Tl.DW : Tl.DF);
  }
  for (let y = G18; y < G19; y++) for (let x = 0; x < W; x++) {   // 바닥에 닿은 빈칸은 벽
    if (map[y * W + x] !== Tl.VD) continue;
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= G18 && yy < G19 && xx >= 0 && xx < W && map[yy * W + xx] !== Tl.VD && map[yy * W + xx] !== Tl.DW) near = true; }
    if (near) { map[y * W + x] = Tl.DW; if (y >= 1078 && hash(x, y, 254) < .12) torches.push({ x, y }); }
  }
  // 입구: 카이렌 공터 동쪽 ↔ 골짜기 북쪽 큰길
  const apk = { x: KAIREN_BOSS.x + 5, y: KAIREN_BOSS.y + 2 }, s17 = { x: 40.5, y: G18 + 2.5 };
  portals.push({ x: apk.x, y: apk.y, to: { x: s17.x + 1.6, y: s17.y + 1.6 }, n: '그린 밸리로', lv: 180 });
  portals.push({ x: s17.x, y: s17.y, to: { x: apk.x - 1.6, y: apk.y - 1.6 }, n: '로열 툼으로', lv: 0 });
  for (const p of [apk, s17]) map[Math.floor(p.y) * W + Math.floor(p.x)] = p.y < G18 ? Tl.DF : Tl.ST;
}
// 18장(90): 첫 잎의 숲(G19~1134) = 짙은 숲(나무 많음·풀·바위) + 큰길, 1135~1137 제단 벽, 첫 씨앗의 제단(1138~1157) = 바닥 + 두 겹 기둥 + 보스 공터
function region18() {
  map.fill(Tl.VD, G19 * W, G20 * W);
  const set = (x: number, y: number, t: number) => { if (x > 1 && x < W - 2 && y > G19 && y < G20 - 2) map[y * W + x] = t; };
  for (let y = G19 + 1; y < 1135; y++) for (let x = 2; x < W - 2; x++) {
    const n = fbm(x / 7, y / 7, 261), road = Math.abs(x - 40) < 2 || Math.abs(y - 1118) < 1.5 || Math.abs(x - 20) < 1.5 && y > 1110 || Math.abs(x - 60) < 1.5 && y > 1110;
    set(x, y, road ? Tl.ST : n < .2 ? Tl.VD : n > .82 ? Tl.RK : n > .5 && hash(x, y, 262) < .45 ? Tl.TR : n < .28 ? Tl.AS : Tl.G);
  }
  for (let y = 1135; y < 1138; y++) for (let x = 2; x < W - 2; x++) set(x, y, Math.abs(x - 40) < 3 ? Tl.DF : Tl.DW);   // 굴 입구 벽과 문
  for (let y = 1138; y < G20 - 2; y++) for (let x = 6; x < W - 6; x++) {
    const d = Math.hypot(x + .5 - ORWIN_BOSS.x, y + .5 - ORWIN_BOSS.y), clear = d < 10 || Math.abs(x - 40) < 2;
    const a = Math.atan2(y + .5 - ORWIN_BOSS.y, x + .5 - ORWIN_BOSS.x), pillar = (Math.abs(d - 12) < .7 && Math.cos(a * 8) > .75) || (Math.abs(d - 15.5) < .7 && Math.cos(a * 12 + 1) > .75), n = fbm(x / 5, y / 5, 263);
    set(x, y, clear ? Tl.DF : pillar || n < .14 ? Tl.DW : Tl.DF);
  }
  for (let y = G19; y < G20; y++) for (let x = 0; x < W; x++) {   // 바닥에 닿은 빈칸은 벽
    if (map[y * W + x] !== Tl.VD) continue;
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= G19 && yy < G20 && xx >= 0 && xx < W && map[yy * W + xx] !== Tl.VD && map[yy * W + xx] !== Tl.DW) near = true; }
    if (near) { map[y * W + x] = Tl.DW; if (y >= 1138 && hash(x, y, 264) < .12) torches.push({ x, y }); }
  }
  // 입구: 베이라 공터 동쪽 ↔ 숲 북쪽 큰길
  const apv = { x: VEYRA_BOSS.x + 5, y: VEYRA_BOSS.y + 2 }, s18 = { x: 40.5, y: G19 + 2.5 };
  portals.push({ x: apv.x, y: apv.y, to: { x: s18.x + 1.6, y: s18.y + 1.6 }, n: '리프 포레스트로', lv: 190 });
  portals.push({ x: s18.x, y: s18.y, to: { x: apv.x - 1.6, y: apv.y - 1.6 }, n: '루트 케이브로', lv: 0 });
  for (const p of [apv, s18]) map[Math.floor(p.y) * W + Math.floor(p.x)] = p.y < G19 ? Tl.DF : Tl.ST;
}
// 19장(98): 바람 잎 고원(G20~1194) = 트인 풀밭·바위·나무 조금 + 큰길, 1195~1197 탑 벽과 문, 첫 바람의 탑(1198~1217) = 바닥 + 두 겹 기둥 + 보스 공터
function region19() {
  map.fill(Tl.VD, G20 * W, G21 * W);
  const set = (x: number, y: number, t: number) => { if (x > 1 && x < W - 2 && y > G20 && y < G21 - 2) map[y * W + x] = t; };
  for (let y = G20 + 1; y < 1195; y++) for (let x = 2; x < W - 2; x++) {
    const n = fbm(x / 8, y / 8, 271), road = Math.abs(x - 40) < 2 || Math.abs(y - 1178) < 1.5 || Math.abs(x - 18) < 1.5 && y > 1170 || Math.abs(x - 62) < 1.5 && y > 1170;
    set(x, y, road ? Tl.ST : n < .2 ? Tl.VD : n > .78 ? Tl.RK : n > .6 && hash(x, y, 272) < .25 ? Tl.TR : n < .27 ? Tl.AS : Tl.G);
  }
  for (let y = 1195; y < 1198; y++) for (let x = 2; x < W - 2; x++) set(x, y, Math.abs(x - 40) < 3 ? Tl.DF : Tl.DW);   // 탑 벽과 문
  for (let y = 1198; y < G21 - 2; y++) for (let x = 6; x < W - 6; x++) {
    const d = Math.hypot(x + .5 - EIL_BOSS.x, y + .5 - EIL_BOSS.y), clear = d < 10 || Math.abs(x - 40) < 2;
    const a = Math.atan2(y + .5 - EIL_BOSS.y, x + .5 - EIL_BOSS.x), pillar = (Math.abs(d - 12) < .7 && Math.cos(a * 8) > .75) || (Math.abs(d - 15.5) < .7 && Math.cos(a * 12 + 1) > .75), n = fbm(x / 5, y / 5, 273);
    set(x, y, clear ? Tl.DF : pillar || n < .14 ? Tl.DW : Tl.DF);
  }
  for (let y = G20; y < G21; y++) for (let x = 0; x < W; x++) {   // 바닥에 닿은 빈칸은 벽
    if (map[y * W + x] !== Tl.VD) continue;
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= G20 && yy < G21 && xx >= 0 && xx < W && map[yy * W + xx] !== Tl.VD && map[yy * W + xx] !== Tl.DW) near = true; }
    if (near) { map[y * W + x] = Tl.DW; if (y >= 1198 && hash(x, y, 274) < .12) torches.push({ x, y }); }
  }
  // 입구: 오르윈 공터 동쪽 ↔ 고원 북쪽 큰길
  const aor = { x: ORWIN_BOSS.x + 5, y: ORWIN_BOSS.y + 2 }, s19 = { x: 40.5, y: G20 + 2.5 };
  portals.push({ x: aor.x, y: aor.y, to: { x: s19.x + 1.6, y: s19.y + 1.6 }, n: '윈드 하이랜드로', lv: 200 });
  portals.push({ x: s19.x, y: s19.y, to: { x: aor.x - 1.6, y: aor.y - 1.6 }, n: '시드 슈라인으로', lv: 0 });
  for (const p of [aor, s19]) map[Math.floor(p.y) * W + Math.floor(p.x)] = p.y < G20 ? Tl.DF : Tl.ST;
}
// 20장(107): 구름 바람 협곡(G21~1254) = 바위 많은 협곡·풀 조금 + 큰길, 1255~1257 둥지 벽과 문, 첫 폭풍의 둥지(1258~1277) = 바닥 + 두 겹 기둥 + 보스 공터
function region20() {
  map.fill(Tl.VD, G21 * W, G22 * W);
  const set = (x: number, y: number, t: number) => { if (x > 1 && x < W - 2 && y > G21 && y < G22 - 2) map[y * W + x] = t; };
  for (let y = G21 + 1; y < 1255; y++) for (let x = 2; x < W - 2; x++) {
    const n = fbm(x / 6, y / 9, 281), road = Math.abs(x - 40) < 2 || Math.abs(y - 1238) < 1.5 || Math.abs(x - 22) < 1.5 && y > 1230 || Math.abs(x - 58) < 1.5 && y > 1230;
    set(x, y, road ? Tl.ST : n < .2 ? Tl.VD : n > .72 ? Tl.RK : n > .6 && hash(x, y, 282) < .15 ? Tl.TR : n < .3 ? Tl.AS : Tl.G);
  }
  for (let y = 1255; y < 1258; y++) for (let x = 2; x < W - 2; x++) set(x, y, Math.abs(x - 40) < 3 ? Tl.DF : Tl.DW);   // 둥지 벽과 문
  for (let y = 1258; y < G22 - 2; y++) for (let x = 6; x < W - 6; x++) {
    const d = Math.hypot(x + .5 - TESRA_BOSS.x, y + .5 - TESRA_BOSS.y), clear = d < 10 || Math.abs(x - 40) < 2;
    const a = Math.atan2(y + .5 - TESRA_BOSS.y, x + .5 - TESRA_BOSS.x), pillar = (Math.abs(d - 12) < .7 && Math.cos(a * 8) > .75) || (Math.abs(d - 15.5) < .7 && Math.cos(a * 12 + 1) > .75), n = fbm(x / 5, y / 5, 283);
    set(x, y, clear ? Tl.DF : pillar || n < .14 ? Tl.DW : Tl.DF);
  }
  for (let y = G21; y < G22; y++) for (let x = 0; x < W; x++) {   // 바닥에 닿은 빈칸은 벽
    if (map[y * W + x] !== Tl.VD) continue;
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= G21 && yy < G22 && xx >= 0 && xx < W && map[yy * W + xx] !== Tl.VD && map[yy * W + xx] !== Tl.DW) near = true; }
    if (near) { map[y * W + x] = Tl.DW; if (y >= 1258 && hash(x, y, 284) < .12) torches.push({ x, y }); }
  }
  // 입구: 에일 공터 동쪽 ↔ 협곡 북쪽 큰길
  const ael = { x: EIL_BOSS.x + 5, y: EIL_BOSS.y + 2 }, s20 = { x: 40.5, y: G21 + 2.5 };
  portals.push({ x: ael.x, y: ael.y, to: { x: s20.x + 1.6, y: s20.y + 1.6 }, n: '사이클론 캐니언으로', lv: 210 });
  portals.push({ x: s20.x, y: s20.y, to: { x: ael.x - 1.6, y: ael.y - 1.6 }, n: '윈드 타워로', lv: 0 });
  for (const p of [ael, s20]) map[Math.floor(p.y) * W + Math.floor(p.x)] = p.y < G21 ? Tl.DF : Tl.ST;
}
// 21장(115): 번개 구름 고개(G22~1314) = 바위 많은 고개·풀 조금 + 큰길, 1315~1317 제단 벽과 문, 첫 천둥의 제단(1318~1337) = 바닥 + 두 겹 기둥 + 보스 공터
function region21() {
  map.fill(Tl.VD, G22 * W, G23 * W);
  const set = (x: number, y: number, t: number) => { if (x > 1 && x < W - 2 && y > G22 && y < G23 - 2) map[y * W + x] = t; };
  for (let y = G22 + 1; y < 1315; y++) for (let x = 2; x < W - 2; x++) {
    const n = fbm(x / 6, y / 9, 291), road = Math.abs(x - 40) < 2 || Math.abs(y - 1298) < 1.5 || Math.abs(x - 22) < 1.5 && y > 1290 || Math.abs(x - 58) < 1.5 && y > 1290;
    set(x, y, road ? Tl.ST : n < .2 ? Tl.VD : n > .72 ? Tl.RK : n > .6 && hash(x, y, 292) < .15 ? Tl.TR : n < .3 ? Tl.AS : Tl.G);
  }
  for (let y = 1315; y < 1318; y++) for (let x = 2; x < W - 2; x++) set(x, y, Math.abs(x - 40) < 3 ? Tl.DF : Tl.DW);   // 둥지 벽과 문
  for (let y = 1318; y < G23 - 2; y++) for (let x = 6; x < W - 6; x++) {
    const d = Math.hypot(x + .5 - URVA_BOSS.x, y + .5 - URVA_BOSS.y), clear = d < 10 || Math.abs(x - 40) < 2;
    const a = Math.atan2(y + .5 - URVA_BOSS.y, x + .5 - URVA_BOSS.x), pillar = (Math.abs(d - 12) < .7 && Math.cos(a * 8) > .75) || (Math.abs(d - 15.5) < .7 && Math.cos(a * 12 + 1) > .75), n = fbm(x / 5, y / 5, 293);
    set(x, y, clear ? Tl.DF : pillar || n < .14 ? Tl.DW : Tl.DF);
  }
  for (let y = G22; y < G23; y++) for (let x = 0; x < W; x++) {   // 바닥에 닿은 빈칸은 벽
    if (map[y * W + x] !== Tl.VD) continue;
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= G22 && yy < G23 && xx >= 0 && xx < W && map[yy * W + xx] !== Tl.VD && map[yy * W + xx] !== Tl.DW) near = true; }
    if (near) { map[y * W + x] = Tl.DW; if (y >= 1318 && hash(x, y, 294) < .12) torches.push({ x, y }); }
  }
  // 입구: 테스라 공터 동쪽 ↔ 고개 북쪽 큰길
  const ael = { x: TESRA_BOSS.x + 5, y: TESRA_BOSS.y + 2 }, s20 = { x: 40.5, y: G22 + 2.5 };
  portals.push({ x: ael.x, y: ael.y, to: { x: s20.x + 1.6, y: s20.y + 1.6 }, n: '썬더 피크로', lv: 220 });
  portals.push({ x: s20.x, y: s20.y, to: { x: ael.x - 1.6, y: ael.y - 1.6 }, n: '사이클론 네스트로', lv: 0 });
  for (const p of [ael, s20]) map[Math.floor(p.y) * W + Math.floor(p.x)] = p.y < G22 ? Tl.DF : Tl.ST;
}
// 22장(122): 맑은 하늘 들판(G23~1374) = 풀 많은 들판·바위 조금 + 큰길, 1375~1377 왕좌 벽과 문, 첫 하늘의 왕좌(1378~1397) = 바닥 + 두 겹 기둥 + 보스 공터
function region22() {
  map.fill(Tl.VD, G23 * W, G24 * W);
  const set = (x: number, y: number, t: number) => { if (x > 1 && x < W - 2 && y > G23 && y < G24 - 2) map[y * W + x] = t; };
  for (let y = G23 + 1; y < 1375; y++) for (let x = 2; x < W - 2; x++) {
    const n = fbm(x / 6, y / 9, 301), road = Math.abs(x - 40) < 2 || Math.abs(y - 1358) < 1.5 || Math.abs(x - 22) < 1.5 && y > 1350 || Math.abs(x - 58) < 1.5 && y > 1350;
    set(x, y, road ? Tl.ST : n < .2 ? Tl.VD : n > .8 ? Tl.RK : n > .62 && hash(x, y, 302) < .15 ? Tl.TR : n < .3 ? Tl.AS : Tl.G);
  }
  for (let y = 1375; y < 1378; y++) for (let x = 2; x < W - 2; x++) set(x, y, Math.abs(x - 40) < 3 ? Tl.DF : Tl.DW);   // 왕좌 벽과 문
  for (let y = 1378; y < G24 - 2; y++) for (let x = 6; x < W - 6; x++) {
    const d = Math.hypot(x + .5 - ARVEN_BOSS.x, y + .5 - ARVEN_BOSS.y), clear = d < 10 || Math.abs(x - 40) < 2;
    const a = Math.atan2(y + .5 - ARVEN_BOSS.y, x + .5 - ARVEN_BOSS.x), pillar = (Math.abs(d - 12) < .7 && Math.cos(a * 8) > .75) || (Math.abs(d - 15.5) < .7 && Math.cos(a * 12 + 1) > .75), n = fbm(x / 5, y / 5, 303);
    set(x, y, clear ? Tl.DF : pillar || n < .14 ? Tl.DW : Tl.DF);
  }
  for (let y = G23; y < G24; y++) for (let x = 0; x < W; x++) {   // 바닥에 닿은 빈칸은 벽
    if (map[y * W + x] !== Tl.VD) continue;
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= G23 && yy < G24 && xx >= 0 && xx < W && map[yy * W + xx] !== Tl.VD && map[yy * W + xx] !== Tl.DW) near = true; }
    if (near) { map[y * W + x] = Tl.DW; if (y >= 1378 && hash(x, y, 304) < .12) torches.push({ x, y }); }
  }
  // 입구: 우르바 공터 동쪽 ↔ 들판 북쪽 큰길
  const ael = { x: URVA_BOSS.x + 5, y: URVA_BOSS.y + 2 }, s22 = { x: 40.5, y: G23 + 2.5 };
  portals.push({ x: ael.x, y: ael.y, to: { x: s22.x + 1.6, y: s22.y + 1.6 }, n: '헤븐 메도우로', lv: 230 });
  portals.push({ x: s22.x, y: s22.y, to: { x: ael.x - 1.6, y: ael.y - 1.6 }, n: '썬더 슈라인으로', lv: 0 });
  for (const p of [ael, s22]) map[Math.floor(p.y) * W + Math.floor(p.x)] = p.y < G23 ? Tl.DF : Tl.ST;
}
// 198 23장: 노을 갈대 벌판(굽은 둑길과 못) + 첫 노을의 회랑(등불 기둥이 늘어선 길). 아르벤의 왕좌 동쪽 포털
function region23() {
  map.fill(Tl.VD, G27 * W, G28 * W);
  const set = (x: number, y: number, t: number) => { if (x > 1 && x < W - 2 && y > G27 && y < G28 - 2) map[y * W + x] = t; };
  for (let y = G27 + 1; y < 1975; y++) for (let x = 2; x < W - 2; x++) {
    const bend = 40.5 + 9 * Math.sin((y - G27) / 34 * Math.PI * 2), dike = 1957 + 4 * Math.sin(x / 9), road = Math.abs(x + .5 - bend) < 2.2 || Math.abs(y + .5 - dike) < 1.7 || y > 1972 && Math.abs(x - 40) < 12;
    const pond = fbm(x / 9, y / 6, 311), n = fbm(x / 5, y / 6, 312);
    set(x, y, road ? Tl.ST : pond > .64 ? Tl.WA : n < .2 ? Tl.VD : n > .8 ? Tl.RK : n > .6 && hash(x, y, 313) < .1 ? Tl.TR : n < .3 ? Tl.AS : Tl.G);
  }
  for (let y = 1975; y < 1978; y++) for (let x = 2; x < W - 2; x++) set(x, y, Math.abs(x - 40) < 3 ? Tl.DF : Tl.DW);   // 회랑 벽과 문
  for (let y = 1978; y < G28 - 2; y++) for (let x = 6; x < W - 6; x++) {
    const d = Math.hypot(x + .5 - HESRIN_BOSS.x, y + .5 - HESRIN_BOSS.y), clear = d < 10 || Math.abs(x - 40) < 2;
    const row = (y - 1980) % 5 === 0 && Math.abs(x - 40) % 6 === 4 && d > 11, n = fbm(x / 5, y / 5, 314);   // 줄지은 등불 기둥
    set(x, y, clear ? Tl.DF : row || n < .12 ? Tl.DW : Tl.DF);
  }
  for (let y = G27; y < G28; y++) for (let x = 0; x < W; x++) {   // 바닥에 닿은 빈칸은 벽
    if (map[y * W + x] !== Tl.VD) continue;
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= G27 && yy < G28 && xx >= 0 && xx < W && map[yy * W + xx] !== Tl.VD && map[yy * W + xx] !== Tl.DW) near = true; }
    if (near) { map[y * W + x] = Tl.DW; if (y >= 1978 && hash(x, y, 315) < .14) torches.push({ x, y }); }
  }
  // 입구: 아르벤 왕좌 동쪽 ↔ 벌판 북쪽 둑길
  const arv = { x: ARVEN_BOSS.x + 5, y: ARVEN_BOSS.y + 2 }, s23 = { x: 40.5, y: G27 + 2.5 };
  portals.push({ x: arv.x, y: arv.y, to: { x: s23.x + 1.6, y: s23.y + 1.6 }, n: '선셋 필드로', lv: 240 });
  portals.push({ x: s23.x, y: s23.y, to: { x: arv.x - 1.6, y: arv.y - 1.6 }, n: '헤븐 쓰론으로', lv: 0 });
  for (const p of [arv, s23]) map[Math.floor(p.y) * W + Math.floor(p.x)] = p.y < G24 ? Tl.DF : Tl.ST;
}
/** 208 고레벨 사냥터 셋. 칸 종류는 흙(AS)·길(ST)·벽(DW, 14칸 이하 덩어리 → 기념물)·빈칸(VD)뿐이고, 겉모습(검은 유리·수정 협곡·별빛 성채)은 render3d/hiland3d.ts 가 바닥째 새로 그림 */
function regionHi() {
  map.fill(Tl.VD, G28 * W, H * W);
  const walk = (y0: number, y1: number, f: (x: number, y: number) => number) => { for (let y = y0 + 1; y < y1 - 2; y++) for (let x = 2; x < W - 2; x++) map[y * W + x] = f(x, y); };
  const arena = (k: string, x: number, y: number) => Math.hypot(x + .5 - HI_SPOT[k].x, y + .5 - HI_SPOT[k].y);
  // 이클립스 웨이스트: 검은 유리 벌판을 굽은 틈(빈칸)이 가르고, 해가 가려진 문이 드문드문
  walk(G28, G29, (x, y) => {
    const d = arena('zarveth', x, y), road = Math.abs(x + .5 - 40.5 - 11 * Math.sin((y - G28) / 38 * Math.PI * 2)) < 2.4 || Math.abs(y - 2018 - 3 * Math.sin(x / 8)) < 1.8;
    if (d < 11.5) return Tl.AS; if (d < 13 && Math.abs(x - 40) > 2) return hash(x >> 1, y >> 1, 401) < .5 ? Tl.DW : Tl.VD; if (y > 2034 && d > 13 && Math.abs(x - 40) > 3) return y < 2036 ? Tl.AS : Tl.VD;
    if (road) return Tl.ST; const crack = Math.abs(fbm(x / 13, y / 10, 402) - .5) < .022 || Math.abs(fbm(x / 9 + 40, y / 14, 403) - .47) < .012; if (crack) return Tl.VD;
    return hash(x, y, 404) < .014 ? Tl.DW : Tl.AS; });
  // 프리즘 캐니언: 두 줄기 협곡이 꼬였다 풀림. 바깥은 빛이 고인 낭떠러지, 가장자리에 큰 수정
  walk(G29, G30, (x, y) => {
    const d = arena('bazelas', x, y), t = (y - G29) / 40, a = 40.5 + 21 * Math.sin(t * Math.PI * 2.1), b = 40.5 - 20 * Math.sin(t * Math.PI * 2.1 + .35), w = 8.2 + 2.6 * noise(x / 6, y / 6, 411), k = Math.min(Math.abs(x + .5 - a), Math.abs(x + .5 - b)) - w, mid = (Math.abs(y - 2076) < 3.2 || y > 2087 && y < 2094) && Math.abs(x - 40) < (y > 2087 ? 14 : 27);
    if (d < 11.5) return Tl.AS; if (d < 13.4 && Math.abs(x - 40) > 2) return hash(x >> 1, y >> 1, 412) < .55 ? Tl.DW : Tl.VD; if (y > 2093) return Math.abs(x - 40) < 4 ? Tl.AS : Tl.VD;
    if (k > 0 && !mid) return k < 1.6 && hash(x >> 1, y >> 1, 413) < .42 ? Tl.DW : Tl.VD;
    return Math.min(Math.abs(x + .5 - a), Math.abs(x + .5 - b)) < 1.6 ? Tl.ST : hash(x, y, 414) < .012 ? Tl.DW : Tl.AS; });
  // 스텔라 시타델: 별이 뜬 허공에 뜬 둥근 광장들과 곧은 다리
  walk(G30, G31, (x, y) => {
    const X = x + .5, Y = y + .5, d = arena('ordion', x, y); if (d < 11.5) return Tl.AS;
    for (const [cx, cy, r] of HI_DISC) { const e = Math.hypot(X - cx, Y - cy); if (e < r) return e > r - 1.3 && Math.cos(Math.atan2(Y - cy, X - cx) * 8) > .86 && Math.abs(X - 40.5) > 3 ? Tl.DW : e < 2.2 ? Tl.ST : Tl.AS; }
    const seg = (ax: number, ay: number, bx: number, by: number, w: number) => { const vx = bx - ax, vy = by - ay, t = Math.max(0, Math.min(1, ((X - ax) * vx + (Y - ay) * vy) / (vx * vx + vy * vy))); return Math.hypot(X - ax - vx * t, Y - ay - vy * t) < w; };
    return seg(40.5, 2125.5, 40.5, 2166.5, 2.6) || seg(40.5, 2125.5, 19.5, 2132.5, 2.2) || seg(40.5, 2125.5, 61.5, 2132.5, 2.2) || seg(19.5, 2132.5, 16.5, 2152.5, 2.2) || seg(61.5, 2132.5, 64.5, 2152.5, 2.2) || seg(19.5, 2132.5, 40.5, 2141.5, 2.2) || seg(61.5, 2132.5, 40.5, 2141.5, 2.2) || seg(16.5, 2152.5, 40.5, 2141.5, 2.2) || seg(64.5, 2152.5, 40.5, 2141.5, 2.2) ? Tl.ST : Tl.VD; });
  // 243 크로노 루인스: 거대한 시계판(고리 둘과 바큇살 열둘), 열두 시마다 부서진 시계탑·톱니·모래시계
  walk(G31, G32, (x, y) => {
    const X = x + .5, Y = y + .5, d = arena('chronov', x, y); if (d < 11.5) return Tl.AS; const s = chrSol(X, Y); if (s <= 0) return Tl.VD;
    const dx = (X - CHR.x) / CHR.k, dy = Y - CHR.y, e = Math.hypot(dx, dy), q = Math.atan2(dx, -dy) / (Math.PI / 6), f = q - Math.floor(q);
    if (d > 14 && Math.abs(X - 40.5) > 5 && Math.abs(f - .5) < (e > 14 ? .06 : .09) && (e > 16.9 && e < 17.9 || e > 8.5 && e < 9.4)) return Tl.DW;
    return e < 2.4 || Math.abs(e - 16.3) < .7 || Math.abs(e - 10.6) < .6 ? Tl.ST : Tl.AS; });
  // 256 드래곤 본야드: 누운 용 한 마리의 뼈 위. 등뼈 하나, 갈비 아홉 쌍, 갈비 끝을 잇는 둘레
  walk(G32, H, (x, y) => {
    const X = x + .5, Y = y + .5, d = arena('mordrx', x, y); if (d < 11.5) return Tl.AS; const s = bydSol(X, Y); if (s <= 0) return Tl.VD;
    const e = Math.hypot((X - BYD.x) / BYD.a, (Y - BYD.y) / BYD.b), q = Math.atan2((X - BYD.x) / BYD.a, -(Y - BYD.y) / BYD.b) / (Math.PI / 8), f = q - Math.floor(q);
    if (d > 14 && Math.abs(X - 40.5) > 6 && e > 1 && s < 1.15 && Math.abs(f - .5) < .11) return Tl.DW;
    return Math.abs(Y - bydSpine(X)) < .9 && e < 1 ? Tl.ST : Tl.AS; });
  // 이어진 문: 헤스린의 회랑 → 이클립스 → 프리즘 → 스텔라
  const L: [{ x: number; y: number }, { x: number; y: number }, string, string][] = [[{ x: HESRIN_BOSS.x + 5, y: HESRIN_BOSS.y + 2 }, { x: 40.5, y: G28 + 2.5 }, '이클립스 웨이스트로', '랜턴 홀로'], [{ x: HI_SPOT.zarveth.x + 5, y: HI_SPOT.zarveth.y + 5 }, { x: 40.5, y: G29 + 2.5 }, '프리즘 캐니언으로', '이클립스 웨이스트로 돌아가기'], [{ x: HI_SPOT.bazelas.x + 5, y: HI_SPOT.bazelas.y + 5 }, { x: 40.5, y: G30 + 3.5 }, '스텔라 시타델로', '프리즘 캐니언으로 돌아가기'], [{ x: HI_SPOT.ordion.x + 5, y: HI_SPOT.ordion.y + 5 }, { x: 40.5, y: G31 + 4.5 }, '크로노 루인스로', '스텔라 시타델로 돌아가기'], [{ x: HI_SPOT.chronov.x + 5, y: HI_SPOT.chronov.y + 5 }, { x: 40.5, y: G32 + 4.5 }, '드래곤 본야드로', '크로노 루인스로 돌아가기']];
  for (const [a, b, n, back] of L) {
    for (let dy = -2; dy <= 4; dy++) for (let dx = -3; dx <= 3; dx++) { const i = Math.floor(b.y + dy) * W + Math.floor(b.x + dx); if (b.y + dy > (b.y < G29 ? G28 : b.y < G30 ? G29 : b.y < G31 ? G30 : b.y < G32 ? G31 : G32) + 1 && map[i] !== Tl.ST) map[i] = Tl.AS; }
    portals.push({ x: a.x, y: a.y, to: { x: b.x + 1.6, y: b.y + 1.6 }, n, lv: b.y > G32 ? 700 : b.y > G31 ? 600 : 250, say: `${n.slice(0, -1)}에 들어섰다.` }); portals.push({ x: b.x, y: b.y, to: { x: a.x - 1.6, y: a.y - 1.6 }, n: back, lv: 0, say: `${back.replace(/로.*$/, '')}에 들어섰다.` });
    map[Math.floor(b.y) * W + Math.floor(b.x)] = Tl.ST; if (a.y > G28) map[Math.floor(a.y) * W + Math.floor(a.x)] = Tl.ST;
  }
}
// 175 지하던전: 지상 입구(무너진 성채 남쪽)와 층 사이 계단. 문·함정·횃대는 world/depths.ts
function depths() {
  buildDepths(map, W, G24, hash, noise); buildSiege(map, shut, W, G25, hash, fbm); buildTomb(map, shut, peril, W, G26);
  const top = { x: 54.5, y: 60.5 }; for (let y = -2; y <= 2; y++) for (let x = -3; x <= 2; x++) map[(60 + y) * W + 54 + x] = Tl.ST;
  portals.push({ x: top.x, y: top.y, to: { ...DEPTHS[0].start }, n: '선큰 킹스 로드', lv: 20, say: '낡은 계단을 따라 왕들의 무덤으로 내려간다.' });
  portals.push({ ...tat(TOMB.up), to: { x: TC.x + 2.5, y: TC.y + .5 }, n: '지상으로', lv: 0, stair: 'up', say: '봉인의 묘지를 나와 찬 공기를 마신다.' });   // 182
  DEPTHS.forEach((f, i) => {
    portals.push({ x: f.up.x, y: f.up.y, to: i ? { x: DEPTHS[i - 1].down.x + 1.2, y: DEPTHS[i - 1].down.y + 1.2 } : { x: top.x - 1.6, y: top.y + .6 }, n: i ? `지하 ${i}층으로` : '지상으로', lv: 0, stair: 'up', say: i ? `지하 ${i}층 ${DEPTHS[i - 1].name}(으)로 올라왔다.` : '차가운 굴을 벗어나 지상으로 올라왔다.' });
    if (DEPTHS[i + 1]) portals.push({ x: f.down.x, y: f.down.y, to: { ...DEPTHS[i + 1].start }, n: `지하 ${i + 2}층으로`, lv: 0, stair: 'down', say: `더 깊이, 지하 ${i + 2}층 ${DEPTHS[i + 1].name}(으)로 내려왔다.` }); else portals.push({ x: f.down.x, y: f.down.y, to: { x: top.x - 1.6, y: top.y + .6 }, n: '지상으로', lv: 0, say: '왕들의 길을 끝까지 걸었다. 차가운 바깥 공기가 얼굴에 닿는다.' });
  });
}
// 지하 바닥 장식
export function dungeonDecos() {
  for (let y = GH + 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (y > G2 && map[y * W + x] === Tl.ST) { const h = hash(x, y, 85), wet = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => map[(y + dy) * W + x + dx] === Tl.WA); if (wet && h < .5) { decos.push({ kind: 'weed', x: x + .2 + hash(x, y, 86) * .6, y: y + .2 + hash(x, y, 87) * .6, v: h * 9 }); continue; } if (h < .07) decos.push({ kind: 'rubble', x: x + .2 + hash(x, y, 86) * .6, y: y + .2 + hash(x, y, 87) * .6, v: h * 9 }); continue; }   // 2장 외곽 잔해
    if (y >= G27 && map[y * W + x] === Tl.G) { const h = hash(x, y, 88), wet = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => map[(y + dy) * W + x + dx] === Tl.WA), ox = x + .2 + hash(x, y, 82) * .6, oy = y + .2 + hash(x, y, 83) * .6; if (h < (wet ? .55 : .3)) decos.push({ kind: 'reed', x: ox, y: oy, v: h * 9 }); else if (h > .95) decos.push({ kind: 'grass', x: ox, y: oy, v: h * 9 }); continue; }   // 198 23장: 못가에 빽빽하고 벌판에 드문드문한 갈대
    if (y >= G14 && map[y * W + x] === Tl.G) { const h = hash(x, y, 88), ox = x + .2 + hash(x, y, 82) * .6, oy = y + .2 + hash(x, y, 83) * .6; if (h < .12) decos.push({ kind: 'grass', x: ox, y: oy, v: h * 9 }); else if (h < .19) decos.push({ kind: 'flower', x: ox, y: oy, v: h * 40 }); continue; }   // 66 13장 빛고리 고원 풀밭: 풀·꽃(지상 들판과 같은 소품)
    if (map[y * W + x] !== Tl.DF || hole[y * W + x]) continue; const h = hash(x, y, 81), ox = x + .2 + hash(x, y, 82) * .6, oy = y + .2 + hash(x, y, 83) * .6;
    if (y >= G14 && y < G24 || y >= G27 && y < G28) { if (h < .06) decos.push({ kind: 'rubble', x: ox, y: oy, v: h * 9 }); continue; }   // 66 성소·정점(13·14장)은 빛의 성역이라 뼈 없이 무너진 돌만
    if (h < (y >= G2 ? .012 : .05)) decos.push({ kind: 'bones', x: ox, y: oy, v: h * 20 }); else if (h < .16) decos.push({ kind: 'rubble', x: ox, y: oy, v: h * 9 });
  }
}
dungeonDecos();
export const worldOf = (y: number) => y >= G24 ? 24 + Math.floor((y - G24) / DEPTH_ROWS) : y >= G23 ? 23 : y >= G22 ? 22 : y >= G21 ? 21 : y >= G20 ? 20 : y >= G19 ? 19 : y >= G18 ? 18 : y >= G17 ? 17 : y >= G16 ? 16 : y >= G15 ? 15 : y >= G14 ? 14 : y >= G13 ? 13 : y >= G12 ? 12 : y >= G11 ? 11 : y >= G10 ? 10 : y >= G9 ? 9 : y >= G8 ? 8 : y >= G7 ? 7 : y >= G6 ? 6 : y >= G5 ? 5 : y >= G4 ? 4 : y >= G3 ? 3 : y >= G2 ? 2 : y >= GH ? 1 : 0;
/** 포털로 이어진 층 순서(지상 0 → 지하 1 → 2장 2 → 3장 3 → 4장 4). 도전 전장(순간이동 전용)은 -1 */
export const routeOf = (y: number) => y >= G28 ? 24 + Math.floor((y - G28) / 60) : y >= G27 ? 23 : [0, 1, 2, -1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22][worldOf(y)] ?? -1;   // 23장은 맨 뒤 칸(33)이라 따로. 지하던전 층(24~32)은 -1: 퀘스트 길 안내에서 뺌

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
export function findPath(sx: number, sy: number, gx: number, gy: number, /** 돌아갈 칸(이 값 이상이면 피함) */ avoid?: Uint8Array, lv = 1): { x: number; y: number }[] | null {
  if (blocked(gx, gy)) return null;
  const s = sy * W + sx, goal = gy * W + gx, prev = new Int32Array(W * H).fill(-1), q = [s];
  prev[s] = s; let h = 0;
  while (h < q.length) {
    const c = q[h++]; if (c === goal) break;
    const x = c % W, y = (c / W) | 0;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (blocked(nx, ny) || (dx && dy && (blocked(x + dx, y) || blocked(x, y + dy)))) continue;
      const ni = ny * W + nx; if (prev[ni] >= 0 || avoid && avoid[ni] >= lv && ni !== goal) continue; prev[ni] = c; q.push(ni);
    }
  }
  if (prev[goal] < 0) return null;
  const out: { x: number; y: number }[] = []; let c = goal;
  while (c !== s) { out.push({ x: (c % W) + .5, y: ((c / W) | 0) + .5 }); c = prev[c]; }
  return out.reverse();
}
// 보스 주변 BOSS_CLEAR칸 안에는 일반 몬스터가 생기지 않음(08: 보스전 피해의 50~90%가 끼어든 일반 몬스터였음)
export const BOSS_CLEAR = 10;
const bossSpots = () => [{ x: 73.5, y: 73.5, r: BOSS_CLEAR }, { ...DUNGEON_BOSS, r: BOSS_CLEAR }, { ...SUNKEN_BOSS, r: 14 }, { ...IGNAR_BOSS, r: 16 }, { ...HALV_BOSS, r: 16 }, { ...AUREL_BOSS, r: 16 }, { ...NYX_BOSS, r: 16 }, { ...ELION_BOSS, r: 16 }, { ...ORDEN_BOSS, r: 16 }, { ...VELAS_BOSS, r: 16 }, { ...ASHARA_BOSS, r: 16 }, { ...RIEL_BOSS, r: 16 }, { ...SOLEN_BOSS, r: 16 }, { ...KAIREN_BOSS, r: 16 }, { ...VEYRA_BOSS, r: 16 }, { ...ORWIN_BOSS, r: 16 }, { ...EIL_BOSS, r: 16 }, { ...SERAPH_BOSS, r: 16 }, { ...NOERA_BOSS, r: 16 }, { ...ISEREN_BOSS, r: 16 }, { ...TESRA_BOSS, r: 16 }, { ...URVA_BOSS, r: 16 }, { ...ARVEN_BOSS, r: 16 }, { ...HESRIN_BOSS, r: 16 }, ...Object.values(HI_SPOT).map(p => ({ ...p, r: 14 }))];   // 세르벨: 원거리 직업이 물러나며 익사 기사·사제를 끌어와 14칸(08 2차)
/** 주인공이 갈 수 있는 넓은 땅인지. 바위·나무에 둘러싸인 외딴 칸(100칸 미만 덩어리)은 0 */
let open: Uint8Array | null = null;
export function reachable(x: number, y: number) {
  if (!open) {
    open = new Uint8Array(W * H); const seen = new Uint8Array(W * H);
    for (let s = 0; s < W * H; s++) {
      if (seen[s] || blocked(s % W, (s / W) | 0)) continue;
      const q = [s]; seen[s] = 1;
      for (let h = 0; h < q.length; h++) { const cx = q[h] % W, cy = (q[h] / W) | 0; for (const [dx, dy] of DIRS.slice(0, 4)) { const i = (cy + dy) * W + cx + dx; if (!blocked(cx + dx, cy + dy) && !seen[i]) { seen[i] = 1; q.push(i); } } }
      if (q.length >= 100) for (const i of q) open[i] = 1;
    }
  }
  return !blocked(x, y) && open[y * W + x] === 1;
}
// 이동 문 도착 자리가 바위·나무 속이면 가장 가까운 빈칸 가운데로(4·6·18장 입구, v135)
for (const p of portals) {
  if (reachable(Math.floor(p.to.x), Math.floor(p.to.y))) continue;
  let best: { x: number; y: number } | null = null, bd = 99;
  for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
    const x = Math.floor(p.to.x) + dx + .5, y = Math.floor(p.to.y) + dy + .5, d = Math.hypot(x - p.to.x, y - p.to.y);
    if (d < bd && worldOf(y) === worldOf(p.to.y) && reachable(Math.floor(x), Math.floor(y)) && portals.every(q => Math.hypot(q.x - x, q.y - y) >= 1)) { bd = d; best = { x, y }; }
  }
  if (best) p.to = best;
}
/** 210 쓰러진 자리 둘레 r 칸에서 다시 나올 칸(없으면 null). ok 는 더 볼 조건 */
export function spawnNear(z: number, cx: number, cy: number, r: number, ok: (x: number, y: number) => boolean): { x: number; y: number } | null {
  for (let i = 0; i < 60; i++) {
    const x = Math.floor(cx + (Math.random() * 2 - 1) * r), y = Math.floor(cy + (Math.random() * 2 - 1) * r);
    if (x > 0 && x < W - 1 && y > 0 && zoneAt(x, y) === z && reachable(x, y) && map[y * W + x] !== Tl.PA && ok(x + .5, y + .5) && bossSpots().every(b => Math.hypot(x + .5 - b.x, y + .5 - b.y) >= b.r)) return { x: x + .5, y: y + .5 };
  }
  return null;
}
export function spawnPos(z: number) {
  const hb = z >= 60 ? Object.values(HI_SPOT)[z - 60] : null;   // 208 넓은 지도 전체에서 고르면 가끔 못 찾아 다른 지역에 놓이던 문제: 그 지역 안에서만
  for (let i = 0; i < 800; i++) {
    const x = 1 + Math.floor(Math.random() * (W - 2)), y = hb ? Math.floor(hb.y - 62 + Math.random() * 74) : 1 + Math.floor(Math.random() * (H - 2));
    if (zoneAt(x, y) === z && reachable(x, y) && map[y * W + x] !== Tl.PA && (i > 600 || bossSpots().every(b => Math.hypot(x + .5 - b.x, y + .5 - b.y) >= b.r))) return { x: x + .5, y: y + .5 };
  }
  return hb ? { x: hb.x, y: hb.y - 8 } : z === 5 ? { x: DUNGEON_BOSS.x, y: DUNGEON_BOSS.y } : z >= 58 ? { x: HESRIN_BOSS.x, y: HESRIN_BOSS.y - 6 } : z >= 47 ? { x: ARVEN_BOSS.x, y: ARVEN_BOSS.y - 6 } : z >= 45 ? { x: URVA_BOSS.x, y: URVA_BOSS.y - 6 } : z >= 43 ? { x: TESRA_BOSS.x, y: TESRA_BOSS.y - 6 } : z >= 41 ? { x: EIL_BOSS.x, y: EIL_BOSS.y - 6 } : z >= 39 ? { x: ORWIN_BOSS.x, y: ORWIN_BOSS.y - 6 } : z >= 37 ? { x: VEYRA_BOSS.x, y: VEYRA_BOSS.y - 6 } : z >= 35 ? { x: KAIREN_BOSS.x, y: KAIREN_BOSS.y - 6 } : z >= 33 ? { x: ISEREN_BOSS.x, y: ISEREN_BOSS.y - 6 } : z >= 31 ? { x: NOERA_BOSS.x, y: NOERA_BOSS.y - 6 } : z >= 29 ? { x: SERAPH_BOSS.x, y: SERAPH_BOSS.y - 6 } : z >= 27 ? { x: SOLEN_BOSS.x, y: SOLEN_BOSS.y - 6 } : z >= 25 ? { x: RIEL_BOSS.x, y: RIEL_BOSS.y - 6 } : z >= 23 ? { x: ASHARA_BOSS.x, y: ASHARA_BOSS.y - 6 } : z >= 21 ? { x: VELAS_BOSS.x, y: VELAS_BOSS.y - 6 } : z >= 19 ? { x: ORDEN_BOSS.x, y: ORDEN_BOSS.y - 6 } : z >= 17 ? { x: ELION_BOSS.x, y: ELION_BOSS.y - 6 } : z >= 15 ? { x: NYX_BOSS.x, y: NYX_BOSS.y - 6 } : z >= 13 ? { x: AUREL_BOSS.x, y: AUREL_BOSS.y - 6 } : z >= 11 ? { x: HALV_BOSS.x, y: HALV_BOSS.y - 6 } : z >= 9 ? { x: IGNAR_BOSS.x, y: IGNAR_BOSS.y - 6 } : z >= 6 ? { x: SUNKEN_BOSS.x, y: SUNKEN_BOSS.y - 6 } : { x: 73.5, y: 73.5 };
}
