// 237 사람 모습 변신의 등장: 직업 갈래와 레벨 단계마다의 시간. 그림(render3d/arrive3d)과 소리(audio/sfx)가 같은 때를 씀.
import { FORMS, FORM_SET } from './balance.ts';
/** plate 갑옷(기사·군주): 판이 발부터 차례로 잠기고 쿵 내려섬 · leaf 숲(엘프): 바람과 잎에 실려 가볍게 · rune 마법(마법사): 문양이 올라오고 떠 있다가 천천히 내려앉음 */
export type Kin = 'plate' | 'leaf' | 'rune';
export interface Arrive { kin: Kin; /** 0~4: Lv 15 · 85 · 165~195 · 245~400 · 600 */ tier: number; crown: boolean; /** 초: 모임, 떨어짐(내려앉음), 처음 높이(m) */ in: number; fall: number; lift: number }
const KIN: Record<string, Kin> = { knight: 'plate', lord: 'plate', archer: 'leaf', mage: 'rune' };
const tierOf = (lv: number) => lv >= 600 ? 4 : lv >= 240 ? 3 : lv >= 150 ? 2 : lv >= 80 ? 1 : 0;
export function arriveOf(mon: string): Arrive | null {
  const id = FORMS.find(f => f.mon === mon)?.id; for (const [cls, L] of Object.entries(FORM_SET)) for (const [lv, i] of L) if (i === id) {
    const kin = KIN[cls], t = tierOf(lv); return { kin, tier: t, crown: cls === 'lord', in: { plate: .3, leaf: .24, rune: .3 }[kin] + .035 * t, fall: { plate: .13, leaf: .2, rune: .34 }[kin], lift: { plate: .34 + .06 * t, leaf: .3, rune: .34 + .03 * t }[kin] };
  }
  return null;
}
/** 다른 모습으로 바꿀 때는 이만큼 짧게 */
export const SWAP_K = .6;
