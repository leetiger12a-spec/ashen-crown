// 주인공 렌더 시트(tools/art/hero.py): 겹(몸·갑옷·무기) 3장을 장비 색으로 물들여 한 장의 그림 모음(아틀라스)으로 굽는다
// 시트가 없거나 불러오기 실패면 null → 기존 코드 그림(bakeKnight) 사용
import { wepLayer, tileAt, MAX_TEX, TILE } from './dir';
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

/** 구운 뒤 원본 시트를 GPU에서 푼다(다음 heroLayers 가 다시 부름) */
export function releaseHero(cls: string, store: Record<string, HeroLayers>) {
  if (!store[cls]) return; const raw = Object.values(store[cls]).map(t => t.source?.resource as { close?: () => void } | undefined); delete store[cls]; asked.delete(cls);
  void Assets.unload(Object.entries(URLS).filter(([p]) => p.includes(`/${cls}_`)).map(([, u]) => u)).then(() => { for (const r of raw) r?.close?.(); });   // 풀린 그림(ImageBitmap)은 직접 닫아야 바로 비워짐
}

// fr[방향 dir8][열 0..11] (대기 0-3, 걷기 4-7, 공격 8-11) + x겹이 있으면 12..15 (피격 12, 사망 13-15) + c겹이 있으면 16..21 (시전) + m겹(걷기 N칸)·a겹(공격 N칸, 3D 주인공)
// 큰 칸(640)은 시트를 조각 파일(<겹>-r<행>c<열>: 4방향 × 6칸 = 3840×2560)로 나눠 휴대폰 최대 텍스처 4096px 안에 둔다. 조각마다 따로 굽는다
export interface HeroBake { tex: Texture[]; fr: Texture[][]; k: number; ay: number; m: number; mn: number; a: number; an: number }   // m·a: 걷기·공격 겹 시작 열(-1 없음), mn·an: 칸 수
/** glowOnly: 무기 겹만 빛 색으로 구움(11 맥동 빛 덧씌우기용, 가산 혼합은 그리는 쪽에서) */
export function bakeHero(r: Renderer, ly: HeroLayers, L: HeroLook, glowOnly = false): HeroBake {
  const wk = wepLayer(L, ly);
  const keys = Object.keys(ly), b0 = ly.body ?? ly['body-r0c0'];
  const CELL = Math.round(ly.body ? b0.height / 8 : b0.height / TILE.rows), hi = CELL > BASE;   // 3D 주인공: 큰 칸·넓은 카메라(HI_OS) → 그릴 때 축소. 갑옷 색은 덧칠하지 않음(원래 판금 색 유지)
  const has = (p: string) => !!ly[p + 'body'] || !!ly[p + 'body-r0c0'];
  const parts: [string, number][] = [['', COLS]]; if (has('x')) parts.push(['x', XCOLS]); if (has('x') && has('c')) parts.push(['c', CCOLS]); if (has('m')) parts.push(['m', 0]); if (has('a')) parts.push(['a', 0]);
  const tex: Texture[] = [], fr: Texture[][] = Array.from({ length: 8 }, () => []);
  let m = -1, mn = 0, a = -1, an = 0;
  for (const [p, want] of parts) {
    const f8: Texture[][] = Array.from({ length: 8 }, () => []);
    for (const bk of keys.filter(k => tileAt(k).base === p + 'body')) {
      const sfx = bk.slice(p.length + 4), bt = ly[bk], w = bt.width, h = bt.height, { d0, c0 } = tileAt(bk);
      if (w > MAX_TEX || h > MAX_TEX) console.warn('주인공 시트 조각이 최대 텍스처보다 큼', bk, w, h);
      const c = new Container();
      const add = (t: Texture | undefined, tint?: string) => { if (!t) return; const s = new Sprite(t); if (tint) s.tint = tint; c.addChild(s); };
      if (glowOnly) { if (wk && L.glow) add(ly[p + wk + sfx], L.glow); }
      else { add(bt); add(ly[p + 'armor' + sfx], hi ? undefined : L.armor); if (wk) add(ly[p + wk + sfx], L.weapon); }
      const t = r.generateTexture({ target: c, frame: new Rectangle(0, 0, w, h), resolution: hi ? .5 : 1 }); c.destroy(); tex.push(t);   // 640칸은 화면에서 140px 안팎: 절반으로 구워 그래픽 메모리 629MB → 157MB(2D 는 약한 기기의 대체 화면)
      for (let d = 0; d < Math.round(h / CELL); d++) for (let k = 0; k < Math.round(w / CELL); k++) f8[d0 + d][c0 + k] = new Texture({ source: t.source, frame: new Rectangle(k * CELL, d * CELL, CELL, CELL) });
    }
    const got = f8[0].length, n = want || got;   // 칸이 모자라면(640 기본 시트는 대기 4칸만) 앞 칸을 되풀이
    if (p === 'm') { m = fr[0].length; mn = n; } if (p === 'a') { a = fr[0].length; an = n; }
    for (let d = 0; d < 8; d++) for (let k = 0; k < n; k++) fr[d].push(f8[d][k] ?? f8[d][k % got]);
  }
  const os = hi ? HI_OS / 2.9 : 1;
  return { tex, fr, k: BASE / CELL * os, ay: .5 + (HERO.ay - .5) / os, m, mn, a, an };
}
