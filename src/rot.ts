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
/** 돌린 화면에서 창 끌어 내리기: 브라우저는 touch-action 을 돌리기 전 화면 축으로 판단해서(세로 끌기만 허용 → 돌린 창에선 옆으로 밀기)
 *  창이 손가락으로 안 내려갔음(3D v21 휴대폰, 2D 도 같음). 돌린 화면에선 브라우저 끌기를 끄고(css html.rot .panel) 손가락 이동을 게임 좌표로 바꿔 직접 굴림 */
export function rotScroll(el: HTMLElement) {
  let id = -1, eat = -1e9, x0 = 0, y0 = 0, lx = 0, ly = 0, lt = 0, vy = 0, vx = 0, drag = false, raf = 0;
  const glide = () => { vy *= .94; vx *= .94; el.scrollTop -= vy * 16; el.scrollLeft -= vx * 16; raf = Math.abs(vy) + Math.abs(vx) > .02 ? requestAnimationFrame(glide) : 0; };
  el.addEventListener('pointerdown', e => {
    if (!isRot() || e.pointerType === 'mouse') return; cancelAnimationFrame(raf); raf = 0;
    id = e.pointerId; x0 = lx = e.clientX; y0 = ly = e.clientY; lt = e.timeStamp; vx = vy = 0; drag = false;
  });
  el.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    if (!drag && Math.hypot(e.clientX - x0, e.clientY - y0) < 8) return;
    if (!drag) { drag = true; try { el.setPointerCapture(id); } catch { /* 무시 */ } }
    const gdx = e.clientY - ly, gdy = -(e.clientX - lx), dt = Math.max(1, e.timeStamp - lt);   // 게임 좌표 이동(gp 와 같은 돌림)
    el.scrollTop -= gdy; el.scrollLeft -= gdx; vy = vy * .5 + gdy / dt * .5; vx = vx * .5 + gdx / dt * .5;
    lx = e.clientX; ly = e.clientY; lt = e.timeStamp;
  });
  const up = (e: PointerEvent) => {
    if (e.pointerId !== id) return; id = -1;
    if (drag) { if (e.timeStamp - lt < 80) raf = requestAnimationFrame(glide); eat = e.timeStamp; drag = false; }
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('click', e => { if (e.timeStamp - eat < 350) { e.stopPropagation(); e.preventDefault(); } }, true);   // 끌고 뗀 손가락은 버튼 누름이 아님
}
