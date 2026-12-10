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
export function sheetCol(m: { dead: boolean; die: number; atkA: number; hit: number; anim: number }, mov: boolean): number {
  if (m.dead) return COL.die + Math.min(2, Math.floor(m.die * 6));
  if (m.atkA > 0) return m.atkA > .15 ? COL.atk : COL.atk + 1;
  if (m.hit > 0) return COL.hit;
  return mov ? COL.walk + Math.floor(m.anim * 8) % 4 : COL.idle + Math.floor(m.anim * 3) % 4;
}

// 무기 겹 고르기: 기사는 칼 길이 단계(18/26/31/34), 그 외는 w0. 맨손(wlen<=1)이면 없음
export function wepLayer(L: { cls: string; wlen: number }, ly: Record<string, unknown>): string | null {
  const K = L.cls === 'knight' || L.cls === 'lord';   // 군주도 기사 검 4종
  if (L.wlen <= 1 && K) return null;
  const k = K ? 'w' + (L.wlen >= 34 ? 3 : L.wlen >= 31 ? 2 : L.wlen >= 26 ? 1 : 0) : 'w0';
  return ly[k] ? k : ly.w0 ? 'w0' : null;   // 3D 주인공은 검 한 장(w0)만
}

export const CAST_T = .6;   // 주인공 시전 동작 길이(초): 6칸 × 0.1초 (state.ts 도 사용)
// 게임 방향(dirOf: 0=동(화면 오른쪽), 2=화면 아래) → 시트 방향(dir8: 0=화면 아래, 2=오른쪽)
export const heroDir = (p: number) => (10 - p) % 8;
// 피격·사망 칸이 있는 시트(16열): 피격 12, 사망 13-15. dead = 사망 후 남은 초(4→0). 시전 칸이 있으면(22열) 시전 16-21, castT = 남은 초(CAST_T→0)
// 3D 주인공: m·a = 걷기·공격 겹 시작 열(-1 없음), mn·an = 칸 수
export function heroCol(swing: number, mv: boolean, walk: number, time: number, hitT = 0, dead = 0, cols = 12, castT = 0, m = -1, mn = 8, a = -1, an = 8): number {
  if (cols >= 16 && dead > 0) return 13 + Math.min(2, Math.floor((4 - dead) / .25));
  if (cols >= 22 && castT > 0) return 16 + Math.min(5, Math.max(0, Math.floor((1 - castT / CAST_T) * 6)));
  if (cols >= 16 && hitT > 0 && swing <= 0) return 12;
  if (swing > 0) return a >= 0 ? a + Math.min(an - 1, Math.max(0, Math.floor((1 - swing / .35) * an))) : 8 + Math.min(3, Math.max(0, Math.floor((1 - swing / .35) * 4)));
  if (mv) return m >= 0 ? m + Math.floor(walk * mn / .4) % mn : 4 + Math.floor(walk * 10) % 4;   // 걷기 한 주기 = walk 0.4
  return Math.floor(time * 2) % 4;
}
