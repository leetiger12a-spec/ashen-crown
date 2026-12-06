// 렌더링 시트(Blender로 만든 8방향 스프라이트). 시트가 없거나 실패하면 null → 기존 코드 그림 사용
import { Assets, Rectangle, Texture } from 'pixi.js';
export { COL, dir8, sheetCol } from './dir';

export interface DirSheet { fr: Texture[][]; ax: number; ay: number; scale: number }  // fr[방향][프레임]
const SHEETS: Record<string, { url: string; cell: number; cols: number; ax: number; ay: number; scale: number }> = {
  skel: { url: new URL('../assets/skel.webp', import.meta.url).href, cell: 128, cols: 14, ax: .5, ay: .7837, scale: .64 },
};

export async function loadSheets(): Promise<Record<string, DirSheet>> {
  const out: Record<string, DirSheet> = {};
  for (const k in SHEETS) {
    const s = SHEETS[k];
    try {
      const base: Texture = await Assets.load(s.url);
      const fr: Texture[][] = [];
      for (let d = 0; d < 8; d++) {
        fr.push([]);
        for (let c = 0; c < s.cols; c++) fr[d].push(new Texture({ source: base.source, frame: new Rectangle(c * s.cell, d * s.cell, s.cell, s.cell) }));
      }
      out[k] = { fr, ax: s.ax, ay: s.ay, scale: s.scale };
    } catch (e) { console.warn('시트 불러오기 실패, 코드 그림 사용:', k, e); }
  }
  return out;
}
