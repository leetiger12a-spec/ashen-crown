// 주인공 렌더 시트(tools/art/hero.py): 겹(몸·갑옷·무기) 3장을 장비 색으로 물들여 한 장의 그림 모음(아틀라스)으로 굽는다
// 시트가 없거나 불러오기 실패면 null → 기존 코드 그림(bakeKnight) 사용
import { wepLayer } from './dir';
export { heroCol, heroDir } from './dir';
import { Assets, Container, Rectangle, Sprite, Texture, type Renderer } from 'pixi.js';

const URLS = import.meta.glob('../assets/hero/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const BASE = 128, COLS = 12, XCOLS = 4, CCOLS = 6;   // 덧붙임 시트(x겹): 피격 1 + 사망 3, 시전 시트(c겹, 마법사·궁수만): 6
export const HERO = { ax: .5, ay: .7837, scale: .84 };
export type HeroLayers = Record<string, Texture>;   // body, armor, w0..w3
export interface HeroLook { cls: string; armor: string; weapon: string; wlen: number; glow: string | null }

const asked = new Set<string>();
export function heroLayers(cls: string, store: Record<string, HeroLayers>): HeroLayers | undefined {
  if (store[cls] || asked.has(cls)) return store[cls];
  asked.add(cls);
  const ent = Object.entries(URLS).filter(([p]) => p.includes(`/${cls}_`));
  if (!ent.length) return undefined;
  Promise.all(ent.map(async ([p, u]) => [p.slice(p.lastIndexOf('_') + 1, -5), await Assets.load(u) as Texture] as const))
    .then(r => { store[cls] = Object.fromEntries(r); })
    .catch(e => console.warn('주인공 시트 실패, 코드 그림 사용:', cls, e));
  return undefined;
}

// fr[방향 dir8][열 0..11] (대기 0-3, 걷기 4-7, 공격 8-11) + x겹이 있으면 12..15 (피격 12, 사망 13-15) + c겹이 있으면 16..21 (시전)
/** glowOnly: 무기 겹만 빛 색으로 구움(11 맥동 빛 덧씌우기용, 가산 혼합은 그리는 쪽에서) */
export function bakeHero(r: Renderer, ly: HeroLayers, L: HeroLook, glowOnly = false): { tex: Texture; fr: Texture[][]; k: number } {
  const c = new Container(), wk = wepLayer(L, ly);
  const CELL = Math.round(ly.body.width / COLS), hi = CELL > BASE;   // 3D 주인공은 2배 해상도(256칸) → 그릴 때 k 배로 축소. 갑옷 색은 덧칠하지 않음(원래 판금 색 유지)
  const add = (t: Texture, tint?: string, glow = false, x = 0) => { const s = new Sprite(t); s.x = x; if (tint) s.tint = tint; if (glow) { s.blendMode = 'add'; s.alpha = .55; } c.addChild(s); };
  const ext = !!ly.xbody, cast = ext && !!ly.cbody, cols = COLS + (ext ? XCOLS : 0) + (cast ? CCOLS : 0);
  const parts: [string, number][] = [['', 0]]; if (ext) parts.push(['x', CELL * COLS]); if (cast) parts.push(['c', CELL * (COLS + XCOLS)]);
  for (const [p, x] of parts) {
    if (glowOnly) { if (wk && ly[p + wk] && L.glow) add(ly[p + wk], L.glow, false, x); continue; }
    add(ly[p + 'body'], undefined, false, x); if (ly[p + 'armor']) add(ly[p + 'armor'], hi ? undefined : L.armor, false, x);
    if (wk && ly[p + wk]) add(ly[p + wk], L.weapon, false, x);
  }
  const W = CELL * cols, H = CELL * 8;
  const tex = r.generateTexture({ target: c, frame: new Rectangle(0, 0, W, H), resolution: 1 });
  c.destroy();
  const fr: Texture[][] = [];
  for (let d = 0; d < 8; d++) { fr.push([]); for (let k = 0; k < cols; k++) fr[d].push(new Texture({ source: tex.source, frame: new Rectangle(k * CELL, d * CELL, CELL, CELL) })); }
  return { tex, fr, k: BASE / CELL };
}

