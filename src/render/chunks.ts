// 바닥 청크 스트리밍 계획 (pixi 없이 테스트 가능)
// 화면에 걸친 청크는 바로 굽고, 화면 둘레(RING)는 프레임마다 조금씩, 둘레 + 1청크 밖은 내려놓아 메모리를 묶는다
export interface ChunkSt { cx: number; cy: number; done: boolean; busy?: boolean }
export const RING = { x: 1.5, y: 1 };   // 둘레(청크 단위): 걷기 최고 속도(가로 약 176px/초, 세로 약 88px/초)보다 먼저 굽도록
const hit = (k: ChunkSt, ch: number, x: number, y: number, ex: number, ey: number) =>
  (k.cx + 1) * ch > x - ex && k.cx * ch < x + ex && (k.cy + 1) * ch > y - ey && k.cy * ch < y + ey;
/** hw, hh = 화면 반폭·반높이(월드 px). pins = 순간이동 도착 화면 중심(마을·가까운 포털 도착점): 미리 굽고 해제하지 않음
 *  반환: 화면에 걸쳤는데 없는 청크, 다음에 구울 청크(굽던 것 → 둘레 가까운 순 → 도착점), 내려놓을 청크, 다음 청크가 화면 바로 옆인지 */
export function chunkPlan<T extends ChunkSt>(chunks: T[], camX: number, camY: number, hw: number, hh: number, ch: number, pins: { x: number; y: number }[] = []) {
  const visMissing: T[] = [], unload: T[] = [];
  let next: T | null = null, bd = Infinity;
  const rx = hw + RING.x * ch, ry = hh + RING.y * ch;
  for (const k of chunks) {
    if (hit(k, ch, camX, camY, hw, hh)) { if (!k.done) visMissing.push(k); continue; }
    const pin = pins.some(p => hit(k, ch, p.x, p.y, hw, hh));
    if (hit(k, ch, camX, camY, rx, ry) || pin) {
      if (!k.done) { const d = k.busy ? -1 : Math.hypot((k.cx + .5) * ch - camX, (k.cy + .5) * ch - camY) + (hit(k, ch, camX, camY, rx, ry) ? 0 : 1e7); if (d < bd) { bd = d; next = k; } }   // 굽던 청크를 먼저 끝냄(반쯤 구운 것 버리지 않게), 도착점은 둘레 다음
    } else if ((k.done || k.busy) && !hit(k, ch, camX, camY, rx + ch, ry + ch)) unload.push(k);
  }
  const near = !!next && hit(next, ch, camX, camY, hw + ch / 2, hh + ch / 2);
  return { visMissing, next, unload, near };
}
