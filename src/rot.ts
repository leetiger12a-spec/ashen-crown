// 세로로 든 휴대폰: 게임 전체를 90° 돌려 가로 화면으로 보여 줌 (iOS 등 화면 회전 잠금이 안 되는 기기 포함)
const mq = matchMedia('(orientation: portrait) and (max-width: 820px)');
export const isRot = () => mq.matches;
const sync = () => document.documentElement.classList.toggle('rot', mq.matches);
sync(); mq.addEventListener('change', sync);
/** 화면 좌표 → 게임(돌리기 전) 좌표 */
export function gp(x: number, y: number) { return isRot() ? { x: y, y: innerWidth - x } : { x, y }; }
/** 요소의 게임 좌표 사각형 */
export function grect(el: Element) {
  const r = el.getBoundingClientRect();
  return isRot() ? { left: r.top, top: innerWidth - r.right, width: r.height, height: r.width } : { left: r.left, top: r.top, width: r.width, height: r.height };
}
/** 게임 화면 크기 */
export const gsize = () => isRot() ? { w: innerHeight, h: innerWidth } : { w: innerWidth, h: innerHeight };
