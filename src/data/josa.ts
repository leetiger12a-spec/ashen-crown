/** 이름 뒤에 받침에 맞는 조사를 붙임: josa('섀도우 팽', '으로') → 섀도우 팽으로. 한글로 끝나지 않으면 받침 없는 쪽 */
const PAIR = { 은: '는', 이: '가', 을: '를', 과: '와', 으로: '로' } as const;
export const josa = (w: string, j: keyof typeof PAIR): string => { const c = w.charCodeAt(w.length - 1) - 0xac00, b = c >= 0 && c < 11172 ? c % 28 : 0; return w + (b && !(j === '으로' && b === 8) ? j : PAIR[j]); };
