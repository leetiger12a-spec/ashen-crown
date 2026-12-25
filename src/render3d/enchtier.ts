// 무기 강화 빛 단계표(3D 193). three 없이 숫자만(시험에서 바로 부름). 강화 성공·증발 연출(194)의 색과 크기도 여기서 나옴. +5~10 의 색 줄기는 2D 표(render/glow.ts)와 같은 계열
import { ringOf } from '../render/glow.ts';
export interface Ench {
  n: string;                  // 빛 이름(성공 메시지)
  k: number;                  // 단계 번호(0.5 = 잿불 무기의 타고난 불씨, 1~6)
  core: number; rim: number;  // 안쪽 빛·가장자리 빛
  two?: [number, number];     // 둘째 안쪽·가장자리 빛: 있으면 무기를 따라 두 색이 천천히 흐름(오로라)
  w: number;                  // 번지는 폭(m, 칼날 축에서 한쪽)
  halo: number; skin: number; // 번지는 빛·무기 겉면 빛의 세기
  vein: number; sweep: number; // 겉면을 흐르는 빛줄기, 밑동에서 끝으로 훑는 빛
  wisp: number;               // 가장자리가 불꽃처럼 일렁이는 정도(0 = 고른 빛)
  flow: number;               // 흐르는 빠르기
  pulse: number;              // 숨쉬는 주기(초, 0 = 없음)
  mote: number; mc: number;   // 초당 떨어져 나오는 알갱이 수와 색
  trail: number;              // 휘두를 때 남는 궤적의 짙기
}
const T: [number, Ench][] = [
  [15, { n: '오로라 빛', k: 6, core: 0x7dffd8, rim: 0x00c48c, two: [0xff9ad8, 0xff2f98], w: .3, halo: 1.1, skin: .7, vein: 1, sweep: 1, wisp: .8, flow: 1.7, pulse: 1.1, mote: 26, mc: 0x8fffe0, trail: 1.15 }],
  [12, { n: '보랏빛', k: 5, core: 0xe0a0ff, rim: 0x7a22f0, w: .23, halo: .96, skin: .68, vein: .95, sweep: .85, wisp: .75, flow: 1.4, pulse: 1.3, mote: 18, mc: 0xffc860, trail: 1 }],
  [10, { n: '금빛', k: 4, core: 0xffc65a, rim: 0xff7a10, w: .2, halo: .88, skin: .65, vein: .85, sweep: .7, wisp: .65, flow: 1.25, pulse: 1.5, mote: 14, mc: 0xffc060, trail: .9 }],
  [9, { n: '붉은빛', k: 3, core: 0xff7a3d, rim: 0xe02408, w: .17, halo: .84, skin: .64, vein: .8, sweep: .4, wisp: .7, flow: 1.5, pulse: 1.8, mote: 9, mc: 0xff8a3d, trail: .8 }],
  [7, { n: '푸른빛', k: 2, core: 0x78d0ff, rim: 0x1f60ff, w: .15, halo: .76, skin: .62, vein: .6, sweep: .5, wisp: .3, flow: .7, pulse: 2.6, mote: 4, mc: 0x9fe0ff, trail: .65 }],
  [5, { n: '은백빛', k: 1, core: 0xf4ecd8, rim: 0xa9b8d8, w: .115, halo: .7, skin: .62, vein: .2, sweep: .8, wisp: 0, flow: .5, pulse: 0, mote: 0, mc: 0xf4ecd8, trail: .45 }],
];
/** 잿불검은 강화하지 않아도 옅은 불씨 */
const EMBER: Ench = { n: '잿불빛', k: .5, core: 0xff9a50, rim: 0xe03a10, w: .1, halo: .3, skin: .16, vein: .3, sweep: 0, wisp: .5, flow: .9, pulse: 2.6, mote: 1.5, mc: 0xff8a3d, trail: .25 };
/** 강화 e 의 빛. 같은 단계 안에서도 강화가 오르면 조금씩 세짐 */
export function enchOf(e: number, id = ''): Ench | null {
  const i = T.findIndex(([at]) => e >= at); if (i < 0) return id === 'ember' ? EMBER : null;
  const [at, t] = T[i], up = T[i - 1]; if (!up || e === at) return t;
  const f = (e - at) / (up[0] - at) * .7, n = up[1], mix = (k: 'w' | 'halo' | 'skin' | 'vein' | 'mote' | 'trail') => t[k] + (n[k] - t[k]) * f;   // 색은 그대로, 세기만 다음 단계 쪽으로
  return { ...t, w: mix('w'), halo: mix('halo'), skin: mix('skin'), vein: mix('vein'), mote: mix('mote'), trail: mix('trail') };
}
/** 궤적: 칼끝이 몸에 견주어 움직인 빠르기(m/s) → 짙기. 걷거나 숨쉴 때의 흔들림에는 안 남음 */
export const trailK = (speed: number) => { const k = Math.min(1, Math.max(0, (speed - 3) / 5)); return k * k * (3 - 2 * k); };

/** 강화 연출(194)의 색·크기. k 0(+4 까지) ~ 6(+15). 무기는 새 무기 빛, 갑옷은 발밑 고리 빛깔을 따르고 크기는 같은 단계표 */
export interface Burst { k: number; a: number; b: number; two?: [number, number]; n: string }
export function burstOf(e: number, slot: 'wep' | 'arm' = 'wep', id = ''): Burst {
  const t = enchOf(e, id), k = Math.floor(t?.k ?? 0);
  if (slot === 'arm') { const c = ringOf(e); return { k, a: c ?? PLAIN.a, b: c ?? PLAIN.b, n: c === ringOf(7) ? '푸른빛' : c ? '은백빛' : PLAIN.n }; }
  return t ? { k, a: t.core, b: t.rim, two: t.two, n: t.n } : PLAIN;
}
const PLAIN: Burst = { k: 0, a: 0xdfe8f4, b: 0x8fa6c8, n: '옅은 빛' };
