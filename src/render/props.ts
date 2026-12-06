// Blender로 렌더링한 나무·바위 그림(tools/art/props.py). 불러오기 실패 시 기존 코드 그림 유지
import { Assets, Texture } from 'pixi.js';
import type { Art } from './art';
import meta from '../assets/props/meta.json';

const urls = import.meta.glob('../assets/props/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

export async function loadProps(): Promise<Record<string, Art>> {
  const out: Record<string, Art> = {};
  await Promise.all(Object.entries(urls).map(async ([path, url]) => {
    const k = path.split('/').pop()!.replace('.webp', ''), m = (meta as Record<string, { ax: number; ay: number }>)[k];
    if (!m) return;
    try {
      const raw: Texture = await Assets.load(url);
      raw.source.resolution = 2;   // 렌더는 논리 크기의 2배
      out[k] = { tex: new Texture({ source: raw.source }), ax: m.ax, ay: m.ay };
    } catch (e) { console.warn('소품 그림 불러오기 실패:', k, e); }
  }));
  return out;
}
