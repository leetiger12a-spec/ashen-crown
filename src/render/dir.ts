// 방향·프레임 선택 (pixi 없이 테스트 가능)
// 열 순서: 대기 0-3, 걷기 4-7, 공격 8-9(치켜들기·내려치기), 피격 10, 사망 11-13
export const COL = { idle: 0, walk: 4, atk: 8, hit: 10, die: 11 } as const;
// 화면 기준 8방향 (0=아래(카메라 쪽), 2=오른쪽, 4=위, 6=왼쪽). dx,dy는 월드 좌표 변화량
export function dir8(dx: number, dy: number, prev: number): number {
  const gx = dx - dy, gy = dx + dy;
  if (gx * gx + gy * gy < 1e-6) return prev;
  return ((Math.round(Math.atan2(gx, gy) / (Math.PI / 4)) % 8) + 8) % 8;
}

// 몬스터 상태 → 시트 열 번호
/** 몬스터 시트 열 배치: 동작별 칸 수(대기→걷기→공격→피격→사망 순서). 지금 2D 시트 = LAY14(14열). 3D 몬스터 시트는 칸을 늘려 같은 함수로 씀
 *  walkT 걷기 한 주기(초), idleT 대기 한 주기(초) */
export interface Lay { idle: number; walk: number; atk: number; hit: number; die: number; walkT?: number; idleT?: number }
export const LAY14: Lay = { idle: 4, walk: 4, atk: 2, hit: 1, die: 3 };
export const layCols = (L: Lay) => L.idle + L.walk + L.atk + L.hit + L.die;
/** 몬스터 공격 표시 시간(초): state.ts 가 공격 때 atkA 에 넣는 값 */
export const MON_ATK_T = .3;
export function sheetCol(m: { dead: boolean; die: number; atkA: number; hit: number; anim: number }, mov: boolean, L: Lay = LAY14): number {
  const walk = L.idle, atk = walk + L.walk, hit = atk + L.atk, die = hit + L.hit;
  if (m.dead) return die + Math.min(L.die - 1, Math.floor(m.die * 2 * L.die));
  if (m.atkA > 0) return atk + Math.min(L.atk - 1, Math.floor((1 - m.atkA / MON_ATK_T) * L.atk));
  if (m.hit > 0) return hit + Math.max(0, Math.min(L.hit - 1, Math.floor((1 - m.hit / .14) * L.hit)));   // 피격 표시 0.1~0.14초(state.ts)
  return mov ? walk + Math.floor(m.anim * L.walk / (L.walkT ?? .5)) % L.walk : Math.floor(m.anim * L.idle / (L.idleT ?? 4 / 3)) % L.idle;
}

// 무기 겹 고르기: 기사는 칼 길이 단계(18/26/31/34), 그 외는 w0. 맨손(wlen<=1)이면 없음
export function wepLayer(L: { cls: string; wlen: number }, ly: Record<string, unknown>): string | null {
  const K = L.cls === 'knight' || L.cls === 'lord';   // 군주도 기사 검 4종
  if (L.wlen <= 1 && K) return null;
  const k = K ? 'w' + (L.wlen >= 34 ? 3 : L.wlen >= 31 ? 2 : L.wlen >= 26 ? 1 : 0) : 'w0';
  const at = (x: string) => !!ly[x] || !!ly[x + '-r0c0'];   // 큰 칸 시트는 조각(-r0c0…)
  return at(k) ? k : at('w0') ? 'w0' : null;   // 3D 주인공은 검 한 장(w0)만
}

// 근접 평타·강타 동작 시간(초)과 피해 순간: 치켜들기(느리게) → 정점 멈춤(예비 동작) → 내려치기(빠르게) → 마무리
export const ATK = { T: .6, HIT: .39 };
const WARP = [[0, 0], [.24, .40], [.36, .57], [.39, .70], [.46, .76], [.6, 1]];   // 지난 초(T=.6 기준) → 동작 진행도(3D 열쇠 자세 t)
/** 남은 swing·전체 swT → 동작 진행도 0..1 (swT=.35 옛 동작은 일정 속도) */
export function atkProg(swing: number, swT: number): number {
  if (swT === .35 || swT <= 0) return Math.min(1, Math.max(0, 1 - swing / .35));
  const e = (swT - swing) * .6 / swT;
  for (let i = 1; i < WARP.length; i++) if (e <= WARP[i][0]) { const [a0, b0] = WARP[i - 1], [a1, b1] = WARP[i]; return b0 + (b1 - b0) * (e - a0) / (a1 - a0); }
  return 1;
}
export const WALK_T = .52;   // 걷기 한 주기(초, 두 걸음) — 이동 속도 SPD 3.5칸/초에서 보폭 약 0.9칸과 맞음(발 미끄러짐 없음)
export const CAST_T = .6;   // 주인공 시전 동작 길이(초): 6칸 × 0.1초 (state.ts 도 사용)
// 게임 방향(dirOf: 0=동(화면 오른쪽), 2=화면 아래) → 시트 방향(dir8: 0=화면 아래, 2=오른쪽)
export const heroDir = (p: number) => (10 - p) % 8;
// 피격·사망 칸이 있는 시트(16열): 피격 12, 사망 13-15. dead = 사망 후 남은 초(4→0). 시전 칸이 있으면(22열) 시전 16-21, castT = 남은 초(CAST_T→0)
// 3D 주인공: m·a = 걷기·공격 겹 시작 열(-1 없음), mn·an = 칸 수
export function heroCol(swing: number, mv: boolean, walk: number, time: number, hitT = 0, dead = 0, cols = 12, castT = 0, m = -1, mn = 8, a = -1, an = 8, swT = .35): number {
  if (cols >= 16 && dead > 0) return 13 + Math.min(2, Math.floor((4 - dead) / .25));
  if (cols >= 22 && castT > 0) return 16 + Math.min(5, Math.max(0, Math.floor((1 - castT / CAST_T) * 6)));
  if (cols >= 16 && hitT > 0 && swing <= 0) return 12;
  if (swing > 0) { const q = atkProg(swing, swT); return a >= 0 ? a + Math.min(an - 1, Math.floor(q * an)) : 8 + Math.min(3, Math.floor(q * 4)); }
  if (mv) return m >= 0 ? m + Math.floor(walk * mn / WALK_T) % mn : 4 + Math.floor(walk * 4 / WALK_T) % 4;   // 걷기 한 주기 = WALK_T
  return Math.floor(time * 2) % 4;
}

// 큰 칸(640) 주인공 시트 조각: <겹>-r<행>c<열>, 조각 하나 = 4방향 × 6칸(3840×2560, 휴대폰 최대 텍스처 4096 안)
export const TILE = { rows: 4, cols: 6 }, MAX_TEX = 4096;
/** 조각 이름 → 시작 방향·열 (조각 없는 한 장 시트는 0,0) */
export function tileAt(key: string): { base: string; d0: number; c0: number } {
  const m = /^(.*)-r(\d+)c(\d+)$/.exec(key);
  return m ? { base: m[1], d0: +m[2] * TILE.rows, c0: +m[3] * TILE.cols } : { base: key, d0: 0, c0: 0 };
}
/** 마을 사람·주인공 그림에서 발 자리와 배율. 2D 엔진(pixi) 없이 읽도록 여기 둠(251) */
export const HERO = { ax: .5, ay: .7837, scale: .84 };
/** 설정의 예전 2D 화면 */
export const CLASSIC_KEY = 'ashen-classic';
/** 하루(240초) 가운데 어디(0~1)와 밤 정도(0~1). 색까지는 render3d/daynight */
export const nightAt = (time: number) => { const ph = (time / 240) % 1; return { ph, night: ph > .55 && ph < .96 ? Math.min(1, (ph - .55) / .08, (.96 - ph) / .08) : 0 }; };
