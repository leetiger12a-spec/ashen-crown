// 주인공 렌더 시트(tools/art/hero.py): 겹(몸·갑옷·무기) 3장을 장비 색으로 물들여 한 장의 그림 모음(아틀라스)으로 굽는다
// 시트가 없거나 불러오기 실패면 null → 기존 코드 그림(bakeKnight) 사용
import { wepLayer } from './dir';
export { heroCol, heroDir } from './dir';
import { Assets, Container, Rectangle, Sprite, Texture, type Renderer } from 'pixi.js';

const URLS = import.meta.glob('../assets/hero/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const BASE = 128, COLS = 12, XCOLS = 4, CCOLS = 6, HI_OS = 3.7;   // HI_OS: 3D 주인공 렌더 카메라 폭(tools/art/k3d rig.py OS, 옛 렌더 2.9)   // 덧붙임 시트(x겹): 피격 1 + 사망 3, 시전 시트(c겹, 마법사·궁수만): 6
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

// fr[방향 dir8][열 0..11] (대기 0-3, 걷기 4-7, 공격 8-11) + x겹이 있으면 12..15 (피격 12, 사망 13-15) + c겹이 있으면 16..21 (시전) + m겹(걷기 N칸)·a겹(공격 N칸, 3D 주인공)
// 겹마다 텍스처를 따로 구움(320칸 × 12열 = 3840px, 휴대폰 최대 텍스처 4096px 안)
export interface HeroBake { tex: Texture[]; fr: Texture[][]; k: number; ay: number; m: number; mn: number; a: number; an: number }   // m·a: 걷기·공격 겹 시작 열(-1 없음), mn·an: 칸 수
/** glowOnly: 무기 겹만 빛 색으로 구움(11 맥동 빛 덧씌우기용, 가산 혼합은 그리는 쪽에서) */
export function bakeHero(r: Renderer, ly: HeroLayers, L: HeroLook, glowOnly = false): HeroBake {
  const wk = wepLayer(L, ly);
  const CELL = Math.round(ly.body.width / COLS), hi = CELL > BASE;   // 3D 주인공: 256칸·넓은 카메라(HI_OS) → 그릴 때 축소. 갑옷 색은 덧칠하지 않음(원래 판금 색 유지)
  const ext = !!ly.xbody, cast = ext && !!ly.cbody, mn = ly.mbody ? Math.round(ly.mbody.width / CELL) : 0, an = ly.abody ? Math.round(ly.abody.width / CELL) : 0;
  const parts: [string, number][] = [['', COLS]]; if (ext) parts.push(['x', XCOLS]); if (cast) parts.push(['c', CCOLS]); if (mn) parts.push(['m', mn]); if (an) parts.push(['a', an]);
  const tex: Texture[] = [], fr: Texture[][] = Array.from({ length: 8 }, () => []);
  for (const [p, n] of parts) {
    const c = new Container();
    const add = (t: Texture, tint?: string) => { const s = new Sprite(t); if (tint) s.tint = tint; c.addChild(s); };
    if (glowOnly) { if (wk && ly[p + wk] && L.glow) add(ly[p + wk], L.glow); }
    else { add(ly[p + 'body']); if (ly[p + 'armor']) add(ly[p + 'armor'], hi ? undefined : L.armor); if (wk && ly[p + wk]) add(ly[p + wk], L.weapon); }
    const t = r.generateTexture({ target: c, frame: new Rectangle(0, 0, CELL * n, CELL * 8), resolution: 1 }); c.destroy(); tex.push(t);
    for (let d = 0; d < 8; d++) for (let k = 0; k < n; k++) fr[d].push(new Texture({ source: t.source, frame: new Rectangle(k * CELL, d * CELL, CELL, CELL) }));
  }
  const os = hi ? HI_OS / 2.9 : 1;
  const n = fr[0].length;
  return { tex, fr, k: BASE / CELL * os, ay: .5 + (HERO.ay - .5) / os, m: mn ? n - an - mn : -1, mn, a: an ? n - an : -1, an };
}

