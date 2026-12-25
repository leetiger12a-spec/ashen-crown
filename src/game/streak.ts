// 연속 처치(196): 이어서 잡은 수를 세기만 함. 경험치·골드·능력치에는 아무 영향 없음, 저장하지 않음. 그림은 streakfx3d.ts, 숫자는 main.ts streakHud
export const STREAK = {
  /** 다음 처치까지 이어지는 시간(초). 자동 사냥 처치 간격이 2~8초(Lv 5~226 측정)라 사냥이 이어지면 안 끊기게 */ win: 10,
  /** 이 수부터 숫자를 보임 */ show: 3,
  /** 불길이 커지는 처치 수 */ tiers: [5, 10, 20, 40, 80],
  /** 가장 높은 단계 뒤에는 이만큼마다 한 번 */ again: 100,
};
/** 단계 이름과 빛깔: 뜨거울수록 붉은 불 → 푸른 불 */
export const FLAMES = [{ n: '불씨', c: '#ff6a48' }, { n: '잿불', c: '#ff9238' }, { n: '불길', c: '#ffc850' }, { n: '흰 불길', c: '#fff0d0' }, { n: '푸른 불길', c: '#86ccff' }];
/** n 이어진 수, t 남은 시간, up 방금 처치로 오른 단계(1~5, 아니면 0) */
export const ST = { n: 0, t: 0, up: 0 };
export const flameOf = (n: number) => STREAK.tiers.filter(k => n >= k).length;
/** 한 마리 잡음 */
export function streakKill() {
  ST.n++; ST.t = STREAK.win; const i = STREAK.tiers.indexOf(ST.n);
  ST.up = i >= 0 ? i + 1 : ST.n > STREAK.tiers[STREAK.tiers.length - 1] && ST.n % STREAK.again === 0 ? STREAK.tiers.length : 0;
}
/** 시간이 흐름. hold: 보스와 싸우는 동안은 줄지 않음, end: 쓰러지면 바로 끝 */
export function streakTick(dt: number, hold: boolean, end: boolean) {
  if (!ST.n) return; if (end) ST.t = 0; else if (!hold) ST.t -= dt;
  if (ST.t <= 0) { ST.n = 0; ST.t = 0; ST.up = 0; }
}
