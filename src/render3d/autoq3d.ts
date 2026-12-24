// 자동 화질(3D v128): 화면이 느린 기기에서 화질을 스스로 낮춤. 사용자가 설정에서 직접 고른 뒤에는 쓰지 않음.
// 다시 올리지는 않음(높였다 낮췄다 깜빡이지 않게). 새로 들어오면 처음부터 다시 잼.
export const AUTO_Q = { grace: 1500, fast: 8, slow: 45, bad: 160, poor: 45 };
const mid = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];
export class AutoQ {
  private f: number[] = []; private t = 0;
  /** ms: 지난 화면과의 간격, q: 지금 화질. 낮춰야 하면 새 화질, 아니면 null */
  push(ms: number, q: number): number | null {
    if (q >= 3) return null; this.t += ms; if (this.t < AUTO_Q.grace) return null; this.f.push(ms); const n = this.f.length;
    if (n >= AUTO_Q.fast && mid(this.f.slice(-AUTO_Q.fast)) > AUTO_Q.bad) { this.reset(); return 3; }   // 초당 6장도 안 됨 → 바로 가볍게
    if (n >= AUTO_Q.slow) { const m = mid(this.f); this.f = this.f.slice(AUTO_Q.slow / 3 | 0); if (m > AUTO_Q.poor) { this.reset(); return q + 1; } }   // 초당 22장 아래가 이어짐 → 한 단계
    return null;
  }
  /** 화면을 벗어났다 오거나 지역을 새로 받을 때 처음부터 다시 잼 */
  reset() { this.f = []; this.t = 0; }
}
