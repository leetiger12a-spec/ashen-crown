// 끊김 기록(2026-12-24): 화면 한 장이 평소보다 두 배 넘게, 그리고 50ms 넘게 걸리면 한 번으로 셈. 설정 → '끊김 기록'에서 봄.
// 이 브라우저에만 남음(plog 과 함께 저장·복사). 창을 숨겼다 돌아온 틈과 시작 직후 3초는 세지 않음.
export const STALL = { min: 50, mid: 100, long: 250, max: 4000, over: 2.2, skip: 3, keep: 8 };
/** 지역마다 [50ms 넘음, 100ms 넘음, 250ms 넘음, 가장 긴 것 ms, 잰 시간(초)] */
export type StallZ = [number, number, number, number, number];
export interface StallLast { ms: number; z: number; why: string; t: number }
export interface StallRec { z: Record<string, StallZ>; last: StallLast[] }
export const freshStall = (): StallRec => ({ z: {}, last: [] });
export class StallWatch {
  /** 평소 한 장 걸리는 시간(ms) */ avg = 0; private from = 0; private zone = -1; private zoneAt = 0; private skip = true;
  /** 숨겼다 돌아옴: 다음 한 장은 세지 않음 */
  pause() { this.skip = true; }
  /** 화면 한 장. now 실제 시각(ms), ms 앞 장과의 사이. 끊겼으면 그 기록을 돌려줌 */
  frame(R: StallRec, now: number, ms: number, z: number, busy: { fight: boolean; panel: boolean }): StallLast | null {
    if (!this.from) this.from = now; if (z !== this.zone) { this.zone = z; this.zoneAt = now; }
    if (this.skip || ms > STALL.max || now - this.from < STALL.skip * 1000) { this.skip = false; if (ms < STALL.min) this.avg = this.avg ? this.avg * .95 + ms * .05 : ms; return null; }
    const q = R.z[z] ??= [0, 0, 0, 0, 0]; q[4] += ms / 1000; const hit = ms > STALL.min && ms > (this.avg || 16.7) * STALL.over; this.avg = this.avg ? this.avg * .95 + Math.min(ms, this.avg * 3) * .05 : ms; if (!hit) return null;
    q[0]++; if (ms > STALL.mid) q[1]++; if (ms > STALL.long) q[2]++; q[3] = Math.max(q[3], Math.round(ms));
    const e = { ms: Math.round(ms), z, why: now - this.zoneAt < 5000 ? '들어온 직후' : busy.panel ? '창 연 동안' : busy.fight ? '싸우는 중' : '걷거나 쉬는 중', t: Date.now() }; R.last.unshift(e); R.last.length = Math.min(R.last.length, STALL.keep); return e;
  }
}
/** 모두 더한 값: 횟수, 가장 긴 것, 잰 분, 분마다 몇 번 */
export function stallSum(R: StallRec) { const v = Object.values(R.z), n = v.reduce((a, q) => a + q[0], 0), min = v.reduce((a, q) => a + q[4], 0) / 60; return { n, mid: v.reduce((a, q) => a + q[1], 0), long: v.reduce((a, q) => a + q[2], 0), max: v.reduce((a, q) => Math.max(a, q[3]), 0), min, per: min > .5 ? n / min : 0 }; }
/** 한 줄 판정 */
export function stallWord(R: StallRec): string { const s = stallSum(R); return s.min < 1 ? '아직 재는 중 (1분 넘게 놀면 나옴)' : s.per < .5 && !s.long ? '부드러움' : s.per < 2 && s.long < 3 ? '가끔 멈칫함' : '자주 끊김 · 3D 화질을 보통이나 절약으로 낮춰 보세요'; }
