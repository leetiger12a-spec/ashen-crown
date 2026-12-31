// 208 고레벨 보스 셋의 공격. 셋 다 바닥 경고(hazard)를 쓰되 피하는 법이 서로 다름:
//  243 크로노바스 = 도는 바늘 따라 돌기 · 되감기는 발자국에서 벗어나기 · 홀짝 시각 번갈아 서기 · 모래시계(밖으로 나갔다 안으로)
//  256 모르디락스 = 따라 뿜는 숨결을 옆으로 걸어 흘리기 · 조여 오는 뼈 울타리의 뚫린 쪽 · 지나가는 그림자 줄 사이 · 빨아들이는 소용돌이에서 걸어 나오기
//  287 다섯 모두 체력 절반에서 둘째 모습으로 바뀜(아래 WAKE)
//  자르베스 = 안으로 붙기·갈라지는 틈 비켜서기·따라오는 검은 해 끌고 다니기 / 바젤라스 = 부채꼴 숨결을 거슬러 달리기·돌아가는 빛줄기 / 오르디온 = 좁혀 오는 칼 고리의 틈·순간 이동 베기·바둑판
import { solidAt } from '../world/map.ts';
import { P, fx, hazard, hooks, later, type Mon } from './state.ts';

export const HI_SAY: Record<string, string> = { zarveth: '둠 타이런트 자르베스가 무너졌다! 가려졌던 해가 드러난다.', bazelas: '프리즘 하이드라 바젤라스가 산산이 부서졌다! 협곡에 일곱 빛깔이 흩어진다.', ordion: '스텔라 엠퍼러 오르디온이 별빛으로 흩어졌다! 시타델의 별자리가 다시 돈다.', chronov: '에온 키퍼 크로노바스의 바늘이 멈췄다! 폐허의 시간이 다시 흐른다.', mordrx: '드라코리치 모르디락스의 혼불이 꺼졌다! 골짜기의 뼈들이 다시 잠든다.' };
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
function mordrx(m: Mon, n: number, a0: number, rg: number) {
  const q = n % 4;
  if (q === 0) {   // 혼불 숨결: 그때그때 내가 선 쪽으로 세 번(화가 나면 네 번) 뿜음 → 멈추지 말고 옆으로
    hooks.msg('모르디락스가 혼불을 들이켠다! 옆으로 계속 걸어라', m.d.col);
    for (let k = 0; k < 3 + rg; k++) later(.02 + k * .9, alive(m, () => { const a = Math.atan2(P.y - m.y, P.x - m.x); hooks.sfx('breath'); for (const [d, w] of [[1.8, 1], [3.3, 2], [5, 3], [6.8, 3]]) for (let i = 0; i < w; i++) at(m, a + (i - (w - 1) / 2) * .26, d, .72 + .07 * d, .95, 1.2); })); return;
  }
  if (q === 1) {   // 뼈 울타리: 나를 둘러 세 겹으로 조여 옴. 한쪽만 뚫려 있음
    const x = P.x, y = P.y, g = Math.random() * TAU; hooks.msg('뼈 울타리가 조여 온다! 뚫린 쪽으로 나가라', m.d.col);
    for (const [k, d] of [[0, 4.1], [1, 2.7], [2, 1.3]]) { const c = [15, 10, 6][k]; for (let i = 0; i < c; i++) { const u = i / c * TAU; if (Math.min(u, TAU - u) < .62) continue; put(m, x + Math.cos(g + u) * d, y + Math.sin(g + u) * d, .86, 1.35 + k * (.62 - .1 * rg), 1.2); } } put(m, x, y, 1.1, 1.35 + 2.3 * (.62 - .1 * rg), 1.5); return;
  }
  if (q === 2) {   // 내리꽂는 그림자: 줄 셋이 번갈아 지나감. 바깥 둘 → 가운데 → (화가 나면) 바깥 둘
    const a = a0 + (Math.random() - .5), ux = Math.cos(a), uy = Math.sin(a); hooks.msg('날개 그림자가 지나간다! 줄 사이로 비켜 서라', m.d.col); hooks.sfx('roar', 0, m.key, m);
    for (let k = 0; k < 2 + rg; k++) for (const o of k % 2 ? [0] : [-3.6, 3.6]) for (let i = -4; i <= 4; i++) put(m, m.x + ux * i * 1.75 - uy * o, m.y + uy * i * 1.75 + ux * o, 1.5, 1.25 + k * 1 + (i + 4) * .045, 1.35); return;
  }
  hooks.msg('혼불이 빨아들인다! 멀리 걸어 나가라', m.d.col); hooks.sfx('roar', 0, m.key, m); put(m, m.x, m.y, 4.3, 2.3 - .2 * rg, 2);   // 혼불 소용돌이: 조금씩 끌려가다 한가운데가 터짐
  for (let i = 0; i < 38; i++) later(.05 * i, alive(m, () => { const dx = m.x - P.x, dy = m.y - P.y, d = Math.hypot(dx, dy); if (d < .9 || d > 8) return; const s = .05 * (1.05 + .25 * rg), x = P.x + dx / d * s, y = P.y + dy / d * s; if (!solidAt(x, y)) { P.x = x; P.y = y; } }));
  if (rg) for (let i = 0; i < 8; i++) at(m, a0 + (i + .5) / 8 * TAU, 6.6, .95, 2.9, 1.1);
}
function chronov(m: Mon, n: number, a0: number, rg: number) {
  const q = n % 4;
  if (q === 0) {   // 시곗바늘: 긴 바늘이 내 뒤쪽에서 출발해 한 바퀴 가까이 돌고(함께 걸어 돌면 안 맞음), 화가 나면 짧은 바늘이 거꾸로 돎
    const s = Math.random() < .5 ? 1 : -1, c = 11; hooks.msg('시곗바늘이 돈다! 바늘을 따라 돌아라', m.d.col);
    for (let i = 0; i < c; i++) { for (const d of [1.7, 3.1, 4.6, 6.2]) at(m, a0 + s * (.75 + i * .46), d, .62 + .06 * d, 1.05 + i * .26, 1.2); if (rg) at(m, a0 - s * (1.4 + i * .3), 2.3, .85, 1.05 + i * .26, 1.1); } return;
  }
  if (q === 1) {   // 되감기: 지나온 자리를 외워 두었다가 끝에서부터 거꾸로 터뜨림
    const L: [number, number][] = [], c = 6 + rg * 2; hooks.msg('시간이 되감긴다! 지나온 길에서 벗어나라', m.d.col); for (let i = 0; i < c; i++) later(.02 + i * .3, () => { L.push([P.x, P.y]); });
    later(.1 + c * .3, alive(m, () => L.reverse().forEach(([x, y], i) => put(m, x, y, 1.2, .95 + i * .17, i ? 1 : 1.4)))); return;
  }
  if (q === 2) { for (let k = 0; k < 2 + rg; k++) for (let i = 0; i < 6; i++) for (const d of [2, 3.7, 5.6]) at(m, a0 + (i * 2 + k % 2) / 12 * TAU, d, .5 + .16 * d, 1.25 + k * .95, 1.15); return; }   // 열두 시 종: 홀수 시각과 짝수 시각이 번갈아 울림
  hooks.msg('모래시계가 뒤집힌다! 밖으로 나갔다가 안으로', m.d.col); hooks.sfx('roar', 0, m.key, m); put(m, m.x, m.y, 3.5, 1.55, 1.7);   // 모래시계: 한가운데가 먼저, 이어서 바깥 고리
  for (const [d, c] of [[4.9, 15], [6.9, 19]]) for (let i = 0; i < c; i++) at(m, a0 + i / c * TAU, d, 1.2, 2.75 - .2 * rg, 1.5);
}
// ── 287 둘째 모습: 체력이 절반 아래로 내려가면 한 번 바뀜. 바뀌는 동안(WAKE.t초)은 서로 피해가 없고, 그 뒤로 WAKE.every 번에 한 번 새 큰 기술
export const WAKE = { hp: .5, t: 2.6, every: 4 };
export const WAKE_N: Record<string, string> = { zarveth: '이클립스 자르베스', bazelas: '프리즘 오버로드 바젤라스', ordion: '슈퍼노바 오르디온', chronov: '타임브레이커 크로노바스', mordrx: '소울 스톰 모르디락스' };
export const monName = (m: Mon) => m.ph2 && WAKE_N[m.key] || m.d.n;
export function wakeSay(m: Mon) { hooks.msg(`${m.d.n}, 둘째 모습! 「${WAKE_N[m.key]}」`, m.d.col); hooks.sfx('roar', 0, m.key, m); fx.push({ k: 'num', x: m.x, y: m.y, s: '둘째 모습', c: m.d.col, big: true }); }
/** 둘째 모습으로 바뀌어야 하면 바꿈. 바뀌는 순간에만 true */
export function hiWake(m: Mon): boolean {
  if (m.ph2 || m.look || !WAKE_N[m.key] || m.hp <= 0 || m.hp >= m.mhp * WAKE.hp) return false;
  m.ph2 = 1; m.s2 = 0; m.roar = WAKE.t; m.sp = .5; m.dot = undefined; m.stun = 0; wakeSay(m); return true;
}
/** 둘째 모습의 큰 기술 */
const SECOND: Record<string, (m: Mon, a0: number, rg: number) => void> = {
  zarveth(m, _a, rg) {   // 토털 이클립스: 사방이 어두워지고 빛 기둥 자리만 안전 → 빛으로 뛰어들기
    const x = P.x, y = P.y, L: [number, number][] = []; for (let k = 0; k < 24 && L.length < 2; k++) { const a = Math.random() * TAU, d = 2.6 + Math.random() * 1.1, q = x + Math.cos(a) * d, w = y + Math.sin(a) * d; if (!solidAt(q, w) && Math.hypot(q - m.sx, w - m.sy) < 9 && L.every(o => Math.hypot(o[0] - q, o[1] - w) > 3.4)) L.push([q, w]); }
    hooks.msg('토털 이클립스! 빛이 남은 자리로 들어가라', m.d.col); for (const [q, w] of L) fx.push({ k: 'heal', x: q, y: w, c: '#ffe8a0' });
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const q = x + (i + (j & 1) * .5) * 1.75, w = y + j * 1.52; if (Math.hypot(q - x, w - y) < 6.6 && L.every(o => Math.hypot(o[0] - q, o[1] - w) > 1.95)) put(m, q, w, 1.05, 2.35 - .2 * rg, 1.7); }
  },
  bazelas(m, a0, rg) {   // 프리즘 스톰: 일곱 빛줄기가 별처럼 뻗고, 이어서 그 사이가 뻗음 → 줄 사이에 섰다가 옆 줄 자리로
    hooks.msg('프리즘 스톰! 빛줄기 사이로, 그다음은 빛이 지나간 자리로', m.d.col); hooks.sfx('breath');
    for (let k = 0; k < 2 + rg; k++) for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) at(m, a0 + (j + k % 2 * .5) / 7 * TAU, 1.5 + i * 1.4, .5 + .13 * i, 1.4 + k * 1, 1.35);
  },
  ordion(m, a0, rg) {   // 슈퍼노바: 별 여덟이 차례로 터지며 나를 가둔 뒤 한가운데가 크게 터짐 → 먼저 터진 별 쪽으로 빠져나가기
    const x = P.x, y = P.y, s = Math.random() < .5 ? 1 : -1; hooks.msg('슈퍼노바! 먼저 터진 별 쪽으로 빠져나가라', m.d.col);
    for (let i = 0; i < 8; i++) { const a = a0 + s * i / 8 * TAU; put(m, x + Math.cos(a) * 3.3, y + Math.sin(a) * 3.3, 1.25, 1 + i * .2, 1.1); } put(m, x, y, 2.9, 3 - .3 * rg, 2.2);
  },
  chronov(m, a0, rg) {   // 타임 스톱: 발이 무거워지고 멈춘 칼날이 나를 두름. 비어 있는 쪽 하나로 걸어 나감 → 뒤늦게 한꺼번에 터짐
    const x = P.x, y = P.y, g = a0 + PI2 * (1 + Math.floor(Math.random() * 3)); hooks.msg('타임 스톱! 비어 있는 쪽으로 천천히 걸어 나가라', m.d.col); hooks.sfx('bladesin', 0, undefined, m); P.slowT = Math.max(P.slowT, .9);
    put(m, x, y, 1.3, 2.9 - .25 * rg, 1.8); for (const [d, c] of [[2.2, 9], [4, 15]]) for (let i = 0; i < c; i++) { const u = (i + .5) / c * TAU; if (Math.min(u, TAU - u) < (d < 3 ? .62 : .42)) continue; put(m, x + Math.cos(g + u) * d, y + Math.sin(g + u) * d, .82, 2.9 - .25 * rg, 1.4); }
  },
  mordrx(m, _a, rg) {   // 소울 다이브: 날아올라 내 자리로 내리꽂힘. 세 번(화가 나면 네 번) → 그림자가 뜨면 바로 벗어나기
    hooks.msg('소울 다이브! 그림자가 뜨면 바로 벗어나라', m.d.col); const n = 3 + rg; m.roar = Math.max(m.roar ?? 0, .4 + n * 1.5);
    for (let i = 0; i < n; i++) later(.05 + i * 1.5, alive(m, () => { const x = P.x, y = P.y; hazard(m, x, y, 2.15, 1.4, 1.45 * K); fx.push({ k: 'warp', x: m.x, y: m.y }); later(1.25, alive(m, () => { if (!solidAt(x, y) && Math.hypot(x - m.sx, y - m.sy) < 9) { m.x = x; m.y = y; } hooks.sfx('roar', 0, m.key, m); })); }));
  },
};
const PI2 = Math.PI / 2;
/** 고레벨 보스의 한 번 공격 */
export function hiSpecial(m: Mon) {
  if (m.ph2) { m.s2 = (m.s2 || 0) + 1; if (m.s2 % WAKE.every === 1) { SECOND[m.key](m, Math.atan2(P.y - m.y, P.x - m.x), m.rage ? 1 : 0); return; } }
  const n = m.sl = (m.sl || 0) + 1, a0 = Math.atan2(P.y - m.y, P.x - m.x), rg = m.rage ? 1 : 0;
  ({ zarveth, bazelas, ordion, chronov, mordrx } as Record<string, typeof zarveth>)[m.key](m, n, a0, rg);
}
