// 치명타 짧은 멈춤(197): 게임은 원래 치명타에 0.075~0.12초 멈추는데(state.ts feel.stop) 그림은 계속 움직여 느껴지지 않았음 → 그 동안 그림도 같이 세움.
// 게임이 이미 서 있는 시간만 쓰므로 게임 시간·피해·자동 사냥 결과는 그대로. 화면 그리기는 계속해 끊김(stall.ts)으로 잡히지 않음.
export const CRIT = '#ffd24a';
export const CSTOP = {
  /** 한 번 세운 뒤 다음까지(초): 치명타가 몰려도 뚝뚝 끊기지 않게 */ gap: .6,
  /** 한 장이 이보다 오래 걸리면(초당 24장 아래) 세우지 않음: 이미 끊겨 보이는 기기 */ slow: 1 / 24,
  /** 세운 동안 불티·섬광은 이만큼만 천천히 */ fx: .3,
};
export class CritStop {
  private since = 9; private on = false;
  /** 이번 장에 그림이 흐를 시간. crit 이번 장에 치명타가 났나, left 게임이 더 서 있을 시간(초), off 연출 줄이기 */
  step(dt: number, crit: boolean, left: number, off: boolean): number {
    this.since += dt;
    if (this.on) { if (left > 0 && !off) return 0; this.on = false; this.since = 0; return dt; }
    if (crit && !off && left > 0 && dt <= CSTOP.slow && this.since >= CSTOP.gap) this.on = true;   // 때린 그 장은 그리고 다음 장부터 섬
    return dt;
  }
}
