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
