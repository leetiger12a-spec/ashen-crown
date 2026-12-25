// 던전 홀마다 다른 모습(3D v121): 불빛·바닥 무늬·벽 색·세간. 지도 데이터(길·벽)는 그대로 두고 3D 겉모습만 정함.
export type Fit = 'tomb' | 'urn' | 'candle' | 'obelisk' | 'armil' | 'shelf' | 'root' | 'nest' | 'rod';
export interface Hall {
  /** 불빛 색 */ c: number;
  /** 늘 어두운 층: 하늘빛에 곱함(없으면 1). 벽등도 드문드문 */ dim?: number;
  /** 바닥 박음 장식 색 */ a: number;
  /** 바닥 돌 색 */ base: number;
  /** 벽 돌 색 */ wall: number;
  /** 바닥 무늬 0 마름모 두 색, 1 긴 판석, 2 육각, 3 막돌, 4 팔각+점 */ f: number;
  /** 박음 장식이 빛나는 정도 */ glow: number;
  /** 벽등: 불꽃 / 수정 */ lamp: 'flame' | 'gem';
  /** 어두운 하늘빛(없으면 푸른 밤빛) */ sky?: number;
  /** 깃발 색(없으면 안 걺), 무늬 0 왕관 1 별 */ flag?: [number, 0 | 1];
  /** 벽가 세간과 비중 */ fit: [Fit, number][];
}
export const HALL: Record<number, Hall> = {
  10: { c: 0xff6a28, a: 0xff5a18, base: 0x6a5a54, wall: 0x5c4a46, f: 3, glow: 1, lamp: 'flame', fit: [['obelisk', 1], ['urn', 1]] },
  12: { c: 0x7cc8ff, a: 0x9cc4dc, base: 0x7c8a98, wall: 0x66727e, f: 1, glow: 0, lamp: 'flame', fit: [['tomb', 4], ['urn', 2], ['candle', 1]] },
  14: { c: 0xffb050, a: 0xc89a48, base: 0x787078, wall: 0x686270, f: 0, glow: 0, lamp: 'flame', flag: [0x4a2458, 0], fit: [['candle', 2], ['urn', 2]] },
  16: { c: 0xa060ff, a: 0x9050f0, base: 0x625a74, wall: 0x564e68, f: 2, glow: 1, lamp: 'gem', fit: [['obelisk', 3], ['urn', 1]] },
  18: { c: 0x8ab0ff, a: 0x7c9cf0, base: 0x707a94, wall: 0x646c84, f: 4, glow: .7, lamp: 'gem', flag: [0x24346c, 1], fit: [['armil', 3], ['shelf', 1]] },
  20: { c: 0xff8a3a, a: 0xd87a30, base: 0x7c6a60, wall: 0x6c5a52, f: 2, glow: .7, lamp: 'flame', fit: [['obelisk', 2], ['candle', 2], ['urn', 1]] },
  22: { c: 0x9adcc0, a: 0x7a9c90, base: 0x6c787a, wall: 0x5e6a6e, f: 1, glow: 0, lamp: 'gem', fit: [['shelf', 5], ['candle', 1], ['armil', 1]] },
  24: { c: 0xff9a40, a: 0xe08a30, base: 0x80685c, wall: 0x70564e, f: 0, glow: .5, lamp: 'flame', flag: [0x7a1c18, 0], fit: [['candle', 3], ['obelisk', 1]] },
  26: { c: 0xffd890, a: 0xd0a850, base: 0x94897a, wall: 0x827868, f: 4, glow: 0, lamp: 'flame', flag: [0xb09a68, 1], fit: [['candle', 4], ['shelf', 1]] },
  28: { c: 0xffc860, a: 0xdca840, base: 0x8c7c62, wall: 0x7c6c54, f: 0, glow: .2, lamp: 'flame', flag: [0x8a5c18, 0], fit: [['candle', 2], ['urn', 2], ['tomb', 1]] },
  30: { c: 0xfff0b8, a: 0xe0cc80, base: 0x8e8a78, wall: 0x7e7a6a, f: 2, glow: .6, lamp: 'gem', fit: [['obelisk', 3], ['candle', 2]] },
  32: { c: 0xa8d8ff, a: 0x90b8e0, base: 0x7c8898, wall: 0x6e7888, f: 4, glow: .7, lamp: 'gem', fit: [['armil', 2], ['obelisk', 2]] },
  34: { c: 0x8cf0b0, a: 0x70c890, base: 0x6e8278, wall: 0x607268, f: 1, glow: .7, lamp: 'gem', flag: [0x1e5438, 1], fit: [['obelisk', 3], ['urn', 1]] },
  36: { c: 0xffb468, a: 0xb09060, base: 0x857a68, wall: 0x746a5a, f: 1, glow: 0, lamp: 'flame', flag: [0x5a4a34, 0], fit: [['tomb', 5], ['urn', 3], ['candle', 1]] },
  38: { c: 0xa8f088, a: 0x4c7a34, base: 0x6c6650, wall: 0x5a5848, f: 3, glow: 0, lamp: 'gem', fit: [['root', 6]] },
  40: { c: 0xd0f080, a: 0x90a848, base: 0x767860, wall: 0x646850, f: 2, glow: .3, lamp: 'gem', fit: [['root', 3], ['urn', 2], ['obelisk', 1]] },
  42: { c: 0xb8f0ff, a: 0x90b8c4, base: 0x7e8c94, wall: 0x707e86, f: 0, glow: .2, lamp: 'gem', flag: [0xa8bcc4, 1], fit: [['armil', 1], ['shelf', 1], ['urn', 1]] },
  44: { c: 0x88b8ff, a: 0x6c8cc0, base: 0x687488, wall: 0x5c6678, f: 3, glow: .5, lamp: 'gem', fit: [['nest', 4], ['rod', 2]] },
  46: { c: 0xffe878, a: 0xe0c040, base: 0x7e7862, wall: 0x6e6854, f: 4, glow: .8, lamp: 'gem', fit: [['rod', 4], ['obelisk', 2]] },
  49: { c: 0xff8a3c, a: 0x6a5840, base: 0x6a5a48, wall: 0x54483c, f: 3, glow: 0, lamp: 'flame', dim: 1, fit: [['urn', 3], ['candle', 1], ['root', 1]] },
  50: { c: 0xff7a34, a: 0x7a4a34, base: 0x68605c, wall: 0x5a504c, f: 1, glow: 0, lamp: 'flame', dim: .92, flag: [0x5c1c1a, 0], fit: [['urn', 1], ['candle', 1]] },
  51: { c: 0x8ad8c0, a: 0x4c6a62, base: 0x54646a, wall: 0x46565c, f: 1, glow: 0, lamp: 'flame', dim: .88, fit: [['urn', 1]] },
  52: { c: 0xc8f060, a: 0x4c5a2c, base: 0x565038, wall: 0x48442f, f: 3, glow: 0, lamp: 'flame', dim: .92, fit: [['root', 3]] },
  53: { c: 0x8ad4ff, a: 0x8cc0e0, base: 0x7c94a6, wall: 0x6a8296, f: 1, glow: 0, lamp: 'gem', dim: .98, fit: [['candle', 1]] },
  54: { c: 0xff6a28, a: 0xff5a18, base: 0x625248, wall: 0x5e4e44, f: 3, glow: .16, lamp: 'flame', dim: .92, fit: [['urn', 1]] },
  57: { c: 0xffd08a, a: 0xb09868, base: 0x6e675c, wall: 0x5e574e, f: 2, glow: .1, lamp: 'flame', dim: 1.2, sky: 0xb49c80, fit: [['urn', 2], ['candle', 1]] },
  55: { c: 0xffcf8a, a: 0xb08a48, base: 0x5c5664, wall: 0x524c5c, f: 4, glow: .12, lamp: 'flame', dim: .95, flag: [0x3c1a4c, 0], fit: [['candle', 2], ['urn', 1]] },
  59: { c: 0xffb070, a: 0xd08848, base: 0x86706a, wall: 0x745e5c, f: 0, glow: .35, lamp: 'flame', sky: 0xa87c68, flag: [0x5c2850, 1], fit: [['candle', 4], ['urn', 1]] },
  48: { c: 0xc8e4ff, a: 0xa8c4e8, base: 0x8c98a8, wall: 0x7e8898, f: 4, glow: .6, lamp: 'gem', flag: [0x3a64a0, 0], fit: [['armil', 3], ['candle', 2]] },
};
