// 11 연출: 강화 빛 단계 (순수 계산, pixi 없음) — docs/design/11-presentation.md 3-1
export interface Glow { c: string | null; pulse: number; sparks: 0 | 1 | 2 }
/** 무기 강화 빛: 색·맥동 주기(초, 0 = 없음)·불티 양 */
export function glowOf(e: number, id = ''): Glow {
  if (e >= 10) return { c: '#ffb040', pulse: 1, sparks: 2 };
  if (e >= 9) return { c: '#ff7a3d', pulse: 1.4, sparks: 1 };
  if (e >= 7) return { c: '#7fd0ff', pulse: 2, sparks: 0 };
  if (e >= 5) return { c: '#f4ecd8', pulse: 0, sparks: 0 };
  return { c: id === 'ember' ? '#ff7a3d' : null, pulse: 0, sparks: 0 };
}
/** 갑옷 발밑 빛 고리 색 (+5 이상). 색 줄기는 3D 갑옷 빛(196, enchtier 의 단계 색)과 같음. 3D 에서는 변신해 갑옷이 안 보일 때만 씀 */
export const ringOf = (e: number): number | null => e >= 15 ? 0x7dffd8 : e >= 12 ? 0xe0a0ff : e >= 10 ? 0xffc65a : e >= 9 ? 0xff7a3d : e >= 7 ? 0x7fd0ff : e >= 5 ? 0xf4ecd8 : null;
/** 맥동 밝기 0.55~1 (주기 0이면 1) */
export const pulseK = (t: number, period: number) => period > 0 ? .775 + .225 * Math.sin(t * Math.PI * 2 / period) : 1;
