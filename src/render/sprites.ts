// 렌더링 시트(Blender로 만든 8방향 스프라이트). 시트가 없거나 실패하면 null → 기존 코드 그림 사용
import { Assets, Rectangle, Texture } from 'pixi.js';
import { LAY14, layCols, type Lay } from './dir';
export { COL, dir8, sheetCol, LAY14, type Lay } from './dir';

export interface DirSheet { fr: Texture[][]; ax: number; ay: number; scale: number; lay: Lay; parts?: Texture[] }  // fr[방향][프레임], parts: 폭을 나눈 조각(직접 해제)
export const MAX_TEX = 4096;   // 휴대폰 GPU 최소 보장 텍스처 크기. 넘는 시트(와이번 5376px)는 세로 띠로 나눠 올림
// 발 기준점(세로 비율): tools/art/creatures.py 의 meta.json
const AY = { jelly: .6039, rat: .6039, wolf: .6039, wraith: .8118, lich: .8118, imp: .6039, wyrm: .6039 };
// lay: 열 배치(없으면 LAY14 = 14열). 3D 몬스터 시트는 { idle, walk, atk, hit, die } 칸 수를 적는다
const SHEETS: Record<string, { url: string; cell: number; ax: number; ay: number; scale: number; lay?: Lay }> = {
  skel: { url: new URL('../assets/skel.webp', import.meta.url).href, cell: 160, ax: .5, ay: .7837, scale: .674 },
  jelly: { url: new URL('../assets/jelly.webp', import.meta.url).href, cell: 128, ax: .5, ay: AY.jelly, scale: .32 },
  rat: { url: new URL('../assets/rat.webp', import.meta.url).href, cell: 128, ax: .5, ay: AY.rat, scale: .5 },
  wolf: { url: new URL('../assets/wolf.webp', import.meta.url).href, cell: 160, ax: .5, ay: AY.wolf, scale: 0.58 },
  gob: { url: new URL('../assets/gob.webp', import.meta.url).href, cell: 160, ax: .5, ay: .7837, scale: 0.483 },
  ghoul: { url: new URL('../assets/ghoul.webp', import.meta.url).href, cell: 160, ax: .5, ay: .7837, scale: 0.958 },
  dknight: { url: new URL('../assets/dknight.webp', import.meta.url).href, cell: 160, ax: .5, ay: .7837, scale: .674 },
  wraith: { url: new URL('../assets/wraith.webp', import.meta.url).href, cell: 160, ax: .5, ay: .7837, scale: 0.51 },
  lich: { url: new URL('../assets/lich.webp', import.meta.url).href, cell: 160, ax: .5, ay: .7837, scale: .75 },
  imp: { url: new URL('../assets/imp.webp', import.meta.url).href, cell: 160, ax: .5, ay: .7837, scale: 0.406 },
  wyrm: { url: new URL('../assets/wyrm.webp', import.meta.url).href, cell: 384, ax: .5, ay: AY.wyrm, scale: 1.075 },
  // 03 2장 (skeleton.py 사람형 MH 몸)
  leech: { url: new URL('../assets/leech.webp', import.meta.url).href, cell: 160, ax: .5, ay: .7837, scale: .674 },
  golem: { url: new URL('../assets/golem.webp', import.meta.url).href, cell: 160, ax: .5, ay: .7837, scale: 0.848 },
  drown: { url: new URL('../assets/drown.webp', import.meta.url).href, cell: 160, ax: .5, ay: .7837, scale: .674 },
  priest: { url: new URL('../assets/priest.webp', import.meta.url).href, cell: 160, ax: .5, ay: .7837, scale: .674 },
  queen: { url: new URL('../assets/queen.webp', import.meta.url).href, cell: 160, ax: .5, ay: .7837, scale: .75 },
};

async function loadOne(k: string): Promise<DirSheet | null> {
  const s = SHEETS[k], lay = s.lay ?? LAY14, cols = layCols(lay);
  try {
    const base: Texture = await Assets.load(s.url);
    const fr: Texture[][] = [], per = Math.floor(MAX_TEX / s.cell), split = base.source.width > MAX_TEX;
    let parts: Texture[] | undefined;
    if (split) {   // 그림을 열 묶음마다 캔버스로 잘라 따로 올림(원본은 Assets 캐시에서 내림)
      parts = [];
      const img = base.source.resource as CanvasImageSource;
      for (let c0 = 0; c0 < cols; c0 += per) {
        const w = Math.min(per, cols - c0) * s.cell, cv = document.createElement('canvas'); cv.width = w; cv.height = base.source.height;
        cv.getContext('2d')!.drawImage(img, c0 * s.cell, 0, w, cv.height, 0, 0, w, cv.height);
        parts.push(Texture.from(cv));
      }
      await Assets.unload(s.url);
    }
    for (let d = 0; d < 8; d++) {
      fr.push([]);
      for (let c = 0; c < cols; c++) {
        const src = split ? parts![Math.floor(c / per)].source : base.source, x = split ? (c % per) * s.cell : c * s.cell;
        fr[d].push(new Texture({ source: src, frame: new Rectangle(x, d * s.cell, s.cell, s.cell) }));
      }
    }
    return { fr, ax: s.ax, ay: s.ay, scale: s.scale, lay, parts };
  } catch (e) { console.warn('시트 불러오기 실패, 코드 그림 사용:', k, e); return null; }
}

// 처음 화면에 보일 때 불러온다(첫 로딩 가볍게). 불러오는 동안은 undefined → 코드 그림
const asked = new Set<string>(), used = new Map<string, number>();
export function sheetFor(k: string, store: Record<string, DirSheet>): DirSheet | undefined {
  used.set(k, performance.now());
  if (store[k] || !SHEETS[k] || asked.has(k)) return store[k];
  asked.add(k); loadOne(k).then(r => { if (r) store[k] = r; });
  return undefined;
}

/** 한동안(idle ms) 화면에 안 나온 몬스터 시트를 GPU에서 내림 → 다음에 보이면 다시 불러옴. 내린 키 목록 반환 */
export function sweepSheets(store: Record<string, DirSheet>, idle = 60000, now = performance.now()): string[] {
  const out: string[] = [];
  for (const k of Object.keys(store)) {
    if (now - (used.get(k) ?? 0) < idle) continue;
    const sh = store[k]; delete store[k]; asked.delete(k); out.push(k);
    if (sh.parts) sh.parts.forEach(t => t.destroy(true)); else Assets.unload(SHEETS[k].url).catch(() => { /* 이미 내려감 */ });
  }
  return out;
}
