// 3D 연출(그림만, 게임 판정과 무관): 부활 때 일어서기, 보스 등장 때 카메라가 보스를 함께 비춤.
// 사망: 받아둔 Mixamo 사망 동작(MX_SET 의 die)으로 쓰러져 누운 채 머묾. 부활: 같은 동작을 거꾸로 재생해 일어섬 + 빛기둥.

/** 부활 일어서기 길이(초). 사망 동작을 거꾸로 이 시간에 맞춰 재생 */
export const RISE_T = 1.3;
/** 사망 동작 길이 → 거꾸로 재생 배율(음수). 너무 짧거나 긴 동작도 0.4~3배 안 */
export function riseRate(clipLen: number) { return -Math.max(.4, Math.min(3, clipLen / RISE_T)); }

/** 보스 등장 카메라: 보스가 처음 알아채고 포효할 때 한 번 */
export const BOSS_CAM = { t: 2.8, in: .5, out: .7, pull: .72, back: .32, near: 16, gap: 25, shake: 4 } as const;
const smooth = (u: number) => { const c = Math.max(0, Math.min(1, u)); return c * c * (3 - 2 * c); };
/** 연출 시작 뒤 t초의 세기(0~1): 들어가고·머물고·돌아옴 */
export function bossCamK(t: number) {
  const { t: T, in: a, out: b } = BOSS_CAM;
  if (t <= 0 || t >= T) return 0;
  return t < a ? smooth(t / a) : t > T - b ? smooth((T - t) / b) : 1;
}
/** 물러나는 정도: 멀리 있으면 둘 다 보이게 물러나고, 가까우면(6 m 안) 오히려 다가감 */
/** 244 키 큰 보스가 화면 위쪽에 설수록 1(물러남), 아래쪽이거나 멀면 0. dx·dy 는 보스까지의 칸 */
export const tallBack = (dx: number, dy: number) => { const up = -(dx + dy) * .7071, d = Math.hypot(dx, dy); return Math.max(0, Math.min(1, (up + 1) / 3)) * Math.max(0, Math.min(1, (11 - d) / 3)); };
export const bossBack = (d: number) => BOSS_CAM.back * Math.max(-.35, Math.min(1, (d - 9) / 5));
/** 카메라가 바라볼 곳: 주인공에서 보스 쪽으로 pull×k 만큼 */
export function bossFocus(hx: number, hz: number, bx: number, bz: number, k: number) {
  const w = BOSS_CAM.pull * k; return { x: hx + (bx - hx) * w, z: hz + (bz - hz) * w };
}
/** 연출을 할지: 살아 있는 보스가 막 쫓기 시작했고, 가깝고, 이 보스 생애에 아직 안 했고, 마지막 연출 뒤 gap초 지남 */
export function bossIntroDue(o: { boss: boolean; dead: boolean; chase: boolean; wasChase: boolean; done: boolean; d: number; since: number }) {
  return o.boss && !o.dead && o.chase && !o.wasChase && !o.done && o.d <= BOSS_CAM.near && o.since >= BOSS_CAM.gap;
}
