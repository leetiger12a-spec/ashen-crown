// 게임 경과 시간(215). 화면을 보고 있던 시간만, 5분 단위로(12-30 사용자 "5분마다 뜨게", 처음엔 10분). 새로고침해도 이어지고 10분 넘게 쉬면 처음부터.
// 게임 안 시간(dt)은 느린 폰에서 한 장면 0.05초로 잘려 실제보다 적게 가므로 시계로 잼.
export const STEP = 300e3, REST = 600e3, KEY = 'ac.play';
type LS = Pick<Storage, 'getItem' | 'setItem'>;
export const playWord = (ms: number) => { const m = Math.floor(ms / STEP) * (STEP / 60e3), h = Math.floor(m / 60), r = m % 60; return h ? `${h}시간${r ? ` ${r}분` : ''}` : `${r}분`; };
export class PlayTime {
  ms = 0; private at: number; private kept = 0; private ls?: LS;
  constructor(now: number, ls?: LS) {
    this.at = now; this.ls = ls;
    try { const [ms, at] = JSON.parse(ls?.getItem(KEY) || '[]'); if (ms >= 0 && now >= at && now - at < REST) this.ms = this.kept = ms; } catch { /* 처음부터 */ }
  }
  /** 자주 부름. 5분을 막 넘겼으면 참 */
  tick(now: number): boolean {
    const d = now - this.at, was = Math.floor(this.ms / STEP); this.at = now;
    if (d >= REST) this.ms = this.kept = 0; else if (d > 0 && d <= 5000) this.ms += d;   // 5초 넘게 비면 화면을 벗어났던 것
    if (this.ms - this.kept >= 10e3) { this.kept = this.ms; try { this.ls?.setItem(KEY, JSON.stringify([this.ms, now])); } catch { /* 무시 */ } }
    return Math.floor(this.ms / STEP) > was;
  }
}
