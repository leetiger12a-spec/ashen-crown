// 렌더링 시트(Blender로 만든 8방향 스프라이트). 시트가 없거나 실패하면 null → 기존 코드 그림 사용
import { Assets, Rectangle, Texture } from 'pixi.js';
export { COL, dir8, sheetCol } from './dir';

export interface DirSheet { fr: Texture[][]; ax: number; ay: number; scale: number }  // fr[방향][프레임]
// 발 기준점(세로 비율): tools/art/creatures.py 의 meta.json
const AY = { jelly: .6039, rat: .6039, wolf: .6039, wraith: .8118, lich: .8118, imp: .6039, wyrm: .6039 };
const SHEETS: Record<string, { url: string; cell: number; cols: number; ax: number; ay: number; scale: number }> = {
  skel: { url: new URL('../assets/skel.webp', import.meta.url).href, cell: 160, cols: 14, ax: .5, ay: .7837, scale: .674 },
  jelly: { url: new URL('../assets/jelly.webp', import.meta.url).href, cell: 128, cols: 14, ax: .5, ay: AY.jelly, scale: .32 },
  rat: { url: new URL('../assets/rat.webp', import.meta.url).href, cell: 128, cols: 14, ax: .5, ay: AY.rat, scale: .5 },
  wolf: { url: new URL('../assets/wolf.webp', import.meta.url).href, cell: 160, cols: 14, ax: .5, ay: AY.wolf, scale: 0.58 },
  gob: { url: new URL('../assets/gob.webp', import.meta.url).href, cell: 160, cols: 14, ax: .5, ay: .7837, scale: 0.483 },
  ghoul: { url: new URL('../assets/ghoul.webp', import.meta.url).href, cell: 160, cols: 14, ax: .5, ay: .7837, scale: 0.958 },
  dknight: { url: new URL('../assets/dknight.webp', import.meta.url).href, cell: 160, cols: 14, ax: .5, ay: .7837, scale: .674 },
  wraith: { url: new URL('../assets/wraith.webp', import.meta.url).href, cell: 160, cols: 14, ax: .5, ay: .7837, scale: 0.51 },
  lich: { url: new URL('../assets/lich.webp', import.meta.url).href, cell: 160, cols: 14, ax: .5, ay: .7837, scale: .75 },
  imp: { url: new URL('../assets/imp.webp', import.meta.url).href, cell: 160, cols: 14, ax: .5, ay: .7837, scale: 0.406 },
  wyrm: { url: new URL('../assets/wyrm.webp', import.meta.url).href, cell: 384, cols: 14, ax: .5, ay: AY.wyrm, scale: 1.075 },
  // 03 2장 (skeleton.py 사람형 MH 몸)
  leech: { url: new URL('../assets/leech.webp', import.meta.url).href, cell: 160, cols: 14, ax: .5, ay: .7837, scale: .674 },
  golem: { url: new URL('../assets/golem.webp', import.meta.url).href, cell: 160, cols: 14, ax: .5, ay: .7837, scale: 0.848 },
  drown: { url: new URL('../assets/drown.webp', import.meta.url).href, cell: 160, cols: 14, ax: .5, ay: .7837, scale: .674 },
  priest: { url: new URL('../assets/priest.webp', import.meta.url).href, cell: 160, cols: 14, ax: .5, ay: .7837, scale: .674 },
  queen: { url: new URL('../assets/queen.webp', import.meta.url).href, cell: 160, cols: 14, ax: .5, ay: .7837, scale: .75 },
};

async function loadOne(k: string): Promise<DirSheet | null> {
  const s = SHEETS[k];
  try {
    const base: Texture = await Assets.load(s.url);
    const fr: Texture[][] = [];
    for (let d = 0; d < 8; d++) {
      fr.push([]);
      for (let c = 0; c < s.cols; c++) fr[d].push(new Texture({ source: base.source, frame: new Rectangle(c * s.cell, d * s.cell, s.cell, s.cell) }));
    }
    return { fr, ax: s.ax, ay: s.ay, scale: s.scale };
  } catch (e) { console.warn('시트 불러오기 실패, 코드 그림 사용:', k, e); return null; }
}

// 처음 화면에 보일 때 불러온다(첫 로딩 가볍게). 불러오는 동안은 undefined → 코드 그림
const asked = new Set<string>();
export function sheetFor(k: string, store: Record<string, DirSheet>): DirSheet | undefined {
  if (store[k] || !SHEETS[k] || asked.has(k)) return store[k];
  asked.add(k); loadOne(k).then(r => { if (r) store[k] = r; });
  return undefined;
}
