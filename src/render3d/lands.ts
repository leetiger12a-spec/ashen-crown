// 후반 야외 지역마다 다른 풀·나무·햇빛·기념물(3D v122). 색은 곱하는 값(빨강, 초록, 파랑). 지도 데이터는 그대로.
import { map, W, H, Tl, zoneAt } from '../world/map.ts';

export type Mon = 'menhir' | 'drum' | 'swords' | 'stump' | 'streamer' | 'spire' | 'strike' | 'lamp';
export type RGB = [number, number, number];
export interface Land {
  /** 풀밭 바탕색(선형) */ grass: RGB;
  /** 나뭇잎 색 */ tree: RGB;
  /** 소나무 비율, 마른 나무 비율 */ pine: number; dead?: number;
  /** 한낮 햇빛 색과 세기 */ sun: number; k?: number;
  /** 벽 안쪽에 떨어져 있는 막힌 칸을 대신하는 기념물과 빛·천 색 */ mon: Mon; c: number;
  /** 바위·맨땅 색 */ rock: number;
  /** 208 낮밤 없이 늘 같은 하늘: 안개색, 하늘빛, 밤 정도 */ air?: { fog: number; sky: number; nk: number };
}
export const LAND: Record<number, Land> = {
  25: { grass: [.86, .46, .2], tree: [2.1, .62, .34], pine: .1, sun: 0xffe2bc, mon: 'stump', c: 0xffa040, rock: 0xa87850 },
  27: { grass: [.74, .6, .34], tree: [1.4, 1, .62], pine: .3, sun: 0xfff0d0, mon: 'swords', c: 0x8a6a3c, rock: 0xa08460 },
  29: { grass: [.86, .66, .22], tree: [1.75, 1.18, .42], pine: .15, sun: 0xfff2c4, mon: 'menhir', c: 0xffd870, rock: 0xb4a478 },
  31: { grass: [.5, .62, .58], tree: [1.35, 1.3, 2.3], pine: .5, sun: 0xe2eeff, mon: 'drum', c: 0xc8e4ff, rock: 0x949aa2 },
  33: { grass: [.3, .6, .5], tree: [.62, 1.08, 1.5], pine: .35, sun: 0xe4fff8, mon: 'menhir', c: 0x70f0e0, rock: 0x7e9890 },
  35: { grass: [.74, .52, .4], tree: [1.9, 1.02, .5], pine: .2, dead: .25, sun: 0xffd4a8, mon: 'swords', c: 0x7a2a24, rock: 0x8c6650 },
  37: { grass: [.66, .6, .8], tree: [1.2, 1.02, 1.9], pine: .55, dead: .2, sun: 0xdfe2e6, k: .88, mon: 'spire', c: 0xc0c8d0, rock: 0x9c988e },
  39: { grass: [.4, .74, .2], tree: [.95, 1.3, .7], pine: 0, sun: 0xf6ffe2, mon: 'stump', c: 0xc0ff80, rock: 0x8a9270 },
  41: { grass: [.72, .72, .2], tree: [2.15, .95, .34], pine: .1, sun: 0xfff2d2, mon: 'streamer', c: 0xc8483a, rock: 0xb08e64 },
  43: { grass: [.4, .5, .6], tree: [.6, .84, 1.25], pine: .95, sun: 0xc8d6f0, k: .9, mon: 'spire', c: 0xa0c0e0, rock: 0x7c8896 },
  45: { grass: [.46, .42, .38], tree: [1.3, .92, .7], pine: .4, dead: .55, sun: 0xa6aac4, k: .72, mon: 'strike', c: 0xffe070, rock: 0x746a66 },
  47: { grass: [.5, .68, .44], tree: [2.9, 1.3, 2.5], pine: .12, sun: 0xffffff, k: 1.05, mon: 'drum', c: 0xe0f0ff, rock: 0xb4b8bc },
  58: { grass: [1.3, .68, .22], tree: [2.3, .74, .3], pine: .04, dead: .12, sun: 0xffc890, k: .94, mon: 'lamp', c: 0xffa848, rock: 0x9c7a5c },
  56: { grass: [.9, .56, .34], tree: [1.3, .9, .5], pine: .3, dead: .35, sun: 0xffe8cc, mon: 'swords', c: 0x34507c, rock: 0xa89c84 },   // 로웬 성 들판: 짓밟힌 마른 풀
  // 208 고레벨 사냥터: 바닥과 기념물은 hiland3d 가 그림(여기서는 햇빛과 하늘만)
  60: { grass: [.3, .2, .5], tree: [.7, .5, 1.6], pine: 0, sun: 0xd8c4ff, k: .72, mon: 'spire', c: 0xa060ff, rock: 0x4a4260, air: { fog: 0x1a0f30, sky: 0x9a86d8, nk: .5 } },
  61: { grass: [.4, .6, .8], tree: [1.2, 1.7, 2.2], pine: 0, sun: 0xf2f6ff, k: .95, mon: 'spire', c: 0x8cf0ff, rock: 0x8cb4d0, air: { fog: 0x6c9cc8, sky: 0xc8e4ff, nk: .05 } },
  64: { grass: [.52, .8, .66], tree: [.7, 1.5, 1.15], pine: 0, sun: 0xeaf6e4, k: .9, mon: 'drum', c: 0x54f0b0, rock: 0x7c8470, air: { fog: 0x0c2c26, sky: 0xa8ecd2, nk: .3 } },
  63: { grass: [.9, .66, .34], tree: [1.6, 1.1, .5], pine: 0, sun: 0xffdca4, k: .92, mon: 'drum', c: 0xffc060, rock: 0xa08050, air: { fog: 0x4c3214, sky: 0xffd8a0, nk: .24 } },
  62: { grass: [.4, .4, .7], tree: [.9, .9, 2.4], pine: 0, sun: 0xf4ecff, k: .85, mon: 'drum', c: 0xa0c4ff, rock: 0x8c90b0, air: { fog: 0x0a1030, sky: 0x9cb0ff, nk: .42 } },
};
/** 벽 테두리와 떨어진 작은 막힌 덩어리(칸 번호) */
export const blocks: ReadonlySet<number> = (() => {
  const out = new Set<number>(), seen = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) { const z = map[i] === Tl.DW && !seen[i] ? zoneAt(i % W, Math.floor(i / W)) : -1; if (!LAND[z]) continue;
    const q = [i]; seen[i] = 1; for (let k = 0; k < q.length; k++) { const x = q[k] % W, y = Math.floor(q[k] / W); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = (y + dy) * W + x + dx; if (x + dx >= 0 && x + dx < W && map[j] === Tl.DW && !seen[j]) { seen[j] = 1; q.push(j); } } }
    if (q.length <= 14 || z >= 60) q.forEach(j => out.add(j)); }
  return out;
})();
export const isBlock = (x: number, y: number) => blocks.has(y * W + x);
/** 바위 그림(갈색 돌)에 곱해 그 지역 돌빛으로. 지역 표가 없으면 null */
export const rockHue = (z: number): RGB | null => { const L = LAND[z]; if (!L) return null; const f = (s: number, b: number) => (((L.rock >> s) & 255) / b) ** 2.2, c = [f(16, 0xa0), f(8, 0x88), f(0, 0x6c)], l = .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; return c.map(v => l + (v - l) * .45) as unknown as RGB; };   // 색조는 45%만: 그대로 곱하면 회색 돌이 새파래졌음(18·21·22장, v136)
