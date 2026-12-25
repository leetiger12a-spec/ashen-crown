// 첫 화면 무대(205)의 표와 모양 계산: 직업마다 다른 빛깔·문양·알갱이·자세, 둥근 돌판. 그리기는 stage3d.ts
export type StageCls = 'knight' | 'archer' | 'mage' | 'lord';
export interface Theme { /** 배경을 물들일 빛깔과 정도 */ tint: number; mix: number; /** 뒤에서 비추는 빛 */ rim: number; /** 바닥 문양·빛 */ glow: number; /** 알갱이: 0 잉걸·불티 위로, 1 잎·반딧불, 2 얼음 가루, 3 금가루 */ mote: 0 | 1 | 2 | 3; mc: [number, number]; /** 문양: [겹별 꼭짓점 수, 건너뛰는 수] */ star: [number, number]; /** 몸을 튼 정도 */ yaw: number; /** 카메라 높이·거리 배율 */ cam: [number, number] }
export const THEME: Record<StageCls, Theme> = {
  knight: { tint: 0x6f9cff, mix: .78, rim: 0x86b4ff, glow: 0x7fb2ff, mote: 3, mc: [0xbcd6ff, 0xffffff], star: [4, 1], yaw: -.42, cam: [.8, 1.02] },
  archer: { tint: 0x6fd08a, mix: .8, rim: 0xb6ffb0, glow: 0x8cf0a0, mote: 1, mc: [0xa8e070, 0xf2ffb0], star: [6, 1], yaw: -1, cam: [1.05, 1] },
  mage: { tint: 0xa07cff, mix: .8, rim: 0x90dcff, glow: 0x9fd8ff, mote: 2, mc: [0xbfe8ff, 0xd8c0ff], star: [7, 3], yaw: -.22, cam: [.95, 1.06] },
  lord: { tint: 0xff7038, mix: .3, rim: 0xffa860, glow: 0xffb45a, mote: 0, mc: [0xff8a3a, 0xffd890], star: [5, 2], yaw: .34, cam: [.7, 1.04] },
};
/** 둥글게 놓인 돌판 한 바퀴: 판마다 조금씩 다른 높이·밝기, 모서리를 깎음. r0 0 이면 가운데 둥근 판 */
export function ringSlabs(r0: number, r1: number, n: number, y: number, h: number, seed: number, P: number[], C: number[]) {
  const rnd = (i: number) => { const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return x - Math.floor(x); }, gap = .009, bv = .02;
  for (let i = 0; i < n; i++) {
    const a0 = (i + .5 * (seed % 2)) / n * Math.PI * 2, a1 = a0 + Math.PI * 2 / n, k = .72 + .5 * rnd(i), yy = y - .012 * rnd(i + 50), S = Math.max(3, Math.ceil(46 / n)), at = (r: number, a: number, q: number): [number, number, number] => [Math.sin(a) * r, q, Math.cos(a) * r];
    const edge = (inr: number, out: number, q: number) => { const L: [number, number, number][] = [], g = n === 1 ? 0 : 1; for (let j = 0; j <= S; j++) { const t = j / S, w = g * out / r1; L.push(at(r1 - out, a0 + w + (a1 - a0 - 2 * w) * t, q)); } if (r0 > 0) for (let j = S; j >= 0; j--) { const t = j / S, w = g * inr / r0; L.push(at(r0 + inr, a0 + w + (a1 - a0 - 2 * w) * t, q)); } return L; };
    const T = edge(gap + bv, gap + bv, yy), M = edge(gap, gap, yy - bv), B = edge(gap, gap, yy - h), put = (...v: [number, number, number][]) => { for (const p of v) { P.push(...p); C.push(k, k, k); } };
    if (r0 > 0) for (let j = 0; j < S; j++) { const m = T.length - 1; put(T[j], T[j + 1], T[m - j], T[j + 1], T[m - j - 1], T[m - j]); } else for (let j = 0; j < S; j++) put([0, yy, 0], T[j], T[j + 1]);
    const E = T.length; for (let j = 0; j < E - (n === 1 ? 1 : 0); j++) { const b = (j + 1) % E; put(M[j], M[b], T[j], M[b], T[b], T[j]); put(B[j], B[b], M[j], B[b], M[b], M[j]); }
  }
}
