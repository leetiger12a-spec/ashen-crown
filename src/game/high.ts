// 205 고레벨 보스 셋의 공격. 셋 다 바닥 경고(hazard)를 쓰되 피하는 법이 서로 다름:
//  자르베스 = 안으로 붙기·갈라지는 틈 비켜서기·따라오는 검은 해 끌고 다니기 / 바젤라스 = 부채꼴 숨결을 거슬러 달리기·돌아가는 빛줄기 / 오르디온 = 좁혀 오는 칼 고리의 틈·순간 이동 베기·바둑판
import { solidAt } from '../world/map.ts';
import { P, fx, hazard, hooks, later, type Mon } from './state.ts';

export const HI_SAY: Record<string, string> = { zarveth: '이클립스 타이런트 자르베스가 무너졌다! 가려졌던 해가 드러난다.', bazelas: '프리즘 하이드라 바젤라스가 산산이 부서졌다! 협곡에 일곱 빛깔이 흩어진다.', ordion: '스텔라 엠퍼러 오르디온이 별빛으로 흩어졌다! 시타델의 별자리가 다시 돈다.' };
/** 바닥 공격 피해 배율 */
const K = 1.35;
const TAU = Math.PI * 2, put = (m: Mon, x: number, y: number, r: number, t: number, k: number) => { if (!solidAt(x, y) || r > 1.5) hazard(m, x, y, r, t, k * K); };
const at = (m: Mon, a: number, d: number, r: number, t: number, k: number) => put(m, m.x + Math.cos(a) * d, m.y + Math.sin(a) * d, r, t, k);
const alive = (m: Mon, f: () => void) => () => { if (!m.dead && m.st === 'chase' && !P.dead) f(); };

function zarveth(m: Mon, n: number, a0: number, rg: number) {
  if (n % 3 === 0) {   // 일식: 자르베스 둘레만 안전. 바깥 고리가 두 겹으로 터짐 → 안으로 붙어야 함
    hooks.msg('자르베스가 해를 가린다! 곁으로 파고들라', m.d.col); hooks.sfx('roar', 0, m.key, m);
    for (const [d, c, t] of [[4.1, 12, 2], [6.5, 17, 2.25]]) for (let i = 0; i < c; i++) at(m, a0 + i / c * TAU, d, 1.35, t, 1.9); return;
  }
  if (n % 3 === 1) { for (const q of rg ? [-.7, -.23, .23, .7] : [-.5, 0, .5]) for (let i = 0; i < 6; i++) at(m, a0 + q + .1 * Math.sin(i * 2), 1.6 + i * 1.25, .82, 1.1 + i * .16, 1.2); return; }   // 땅 가르기: 발밑에서 갈래로 뻗는 틈
  for (let i = 0; i < 4 + rg * 2; i++) later(.05 + i * .62, alive(m, () => hazard(m, P.x, P.y, 1.25, 1.05, 1.15 * K)));   // 검은 해: 내가 있던 자리마다 뒤따라 떨어짐
}
function bazelas(m: Mon, n: number, a0: number, rg: number) {
  if (n % 3 === 0) { const s = Math.random() < .5 ? 1 : -1, w = 1.25 + .25 * rg, c = 9; hooks.sfx('breath'); for (let i = 0; i < c; i++) for (const d of [2, 3.9, 5.9]) at(m, a0 + s * (i / (c - 1) * 2 - 1) * w, d, .72 + .11 * d, 1 + i * .17, 1.35); return; }   // 쓸어내는 숨결: 한쪽 끝에서 다른 쪽으로
  if (n % 3 === 1) { const q = a0 + .5, turn = rg ? 3 : 2; for (let k = 0; k < turn; k++) for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) at(m, q + k * .7 + j / 3 * TAU, 1.7 + i * 1.35, .85, 1.25 + k * .85, 1.25); return; }   // 세 머리의 빛줄기가 돌아감
  const x = P.x, y = P.y; put(m, x, y, 1.3, 1.15, 1.2); later(1.15, alive(m, () => { for (let i = 0; i < 6; i++) { const a = a0 + (i + .5) / 6 * TAU; put(m, x + Math.cos(a) * 2.5, y + Math.sin(a) * 2.5, .95, .95, 1.05); if (rg) put(m, x + Math.cos(a + .5) * 4.4, y + Math.sin(a + .5) * 4.4, .95, 1.4, 1.05); } }));   // 수정 폭탄: 터진 자리에서 여섯 조각이 튐
}
function ordion(m: Mon, n: number, a0: number, rg: number) {
  if (n % 3 === 0) {   // 별 걸음: 등 뒤로 옮겨 와 크게 벰
    const a = Math.atan2(P.y - m.y, P.x - m.x); let x = P.x + Math.cos(a) * 1.7, y = P.y + Math.sin(a) * 1.7; if (solidAt(x, y) || Math.hypot(x - m.sx, y - m.sy) > 8.5) { x = m.x; y = m.y; }
    fx.push({ k: 'warp', x: m.x, y: m.y }); m.x = x; m.y = y; m.roar = 1.3; fx.push({ k: 'warp', x, y }); hooks.sfx('bladesin', 0, undefined, m); hazard(m, x, y, 2.7, 1.45 - .2 * rg, 2 * K); return;
  }
  if (n % 3 === 1) { const g = Math.random() * TAU, x = P.x, y = P.y; for (let k = 0; k < 3; k++) { const d = 3.9 - k * 1.45, c = [14, 9, 1][k]; for (let i = 0; i < c; i++) { const a = g + i / c * TAU; if (k < 2 && i < 2) continue; put(m, x + Math.cos(a) * (k < 2 ? d : 0), y + Math.sin(a) * (k < 2 ? d : 0), k < 2 ? .85 : 1.5, 1.2 + k * .5, 1.15); } } return; }   // 칼 고리: 바깥에서 안으로 좁혀 옴. 한쪽 틈으로 빠져나감
  const x = P.x, y = P.y; for (let k = 0; k < 2 + rg; k++) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if ((i + j + k & 1) === 0) put(m, x + i * 1.55, y + j * 1.55, .74, 1.15 + k * .95, 1.1);   // 별자리 바둑판: 흰 칸과 검은 칸이 번갈아 터짐
}
/** 고레벨 보스의 한 번 공격 */
export function hiSpecial(m: Mon) {
  const n = m.sl = (m.sl || 0) + 1, a0 = Math.atan2(P.y - m.y, P.x - m.x), rg = m.rage ? 1 : 0;
  ({ zarveth, bazelas, ordion } as Record<string, typeof zarveth>)[m.key](m, n, a0, rg);
}
