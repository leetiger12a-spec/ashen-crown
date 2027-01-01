// 몬스터 몸 준비를 별도 스레드에서(3D v136): 받은 몸 파일을 풀고 털을 기르는 일(최대 0.14초)과 새·나무 거인·정령을 짓는 일(최대 0.26초)이
// 화면을 멈추던 것을 geo.worker.ts 로 옮김. 여기서는 빈 껍데기를 먼저 주고, 다 되면 그 안을 채움. 스레드를 못 쓰는 곳(시험·옛 기기)은 예전처럼 바로 지음.
import * as THREE from 'three';
import type { SlimKind } from './slim3d';

export type Kind = 'treant' | 'sprite' | 'bird';
export type Job = { k: 'flesh'; lite: boolean; url: string } | { k: Kind; n: number; lite: boolean; url?: string } | { k: 'loot'; key: string; low: boolean; url?: undefined } | { k: 'folk'; key: string; url?: undefined } | { k: 'slim'; idx: Uint32Array; pos: Float32Array; nor: Float32Array; target: number; kind: SlimKind; url?: undefined };
export interface Packed { at: [string, THREE.TypedArray, number, boolean][]; ix: Uint16Array | Uint32Array | null; fur?: unknown; /** 마을 사람: 쥔 손 구간, 줄인 면 구간(뒤에 붙은 면은 평소 안 그림) */ hands?: unknown; low?: { full: number } | null }
type Geo = THREE.BufferGeometry;

/** 몸 → 스레드 사이로 넘길 꼴. keep: 원본 배열을 남겨야 하면 베껴 넘김 */
export function dump(g: Geo): { p: Packed; move: ArrayBuffer[] } {
  const at = Object.entries(g.attributes).map(([k, a]) => [k, a.array as THREE.TypedArray, a.itemSize, a.normalized] as [string, THREE.TypedArray, number, boolean]), ix = g.index ? g.index.array as Uint16Array | Uint32Array : null;
  return { p: { at, ix, fur: g.userData.fur, hands: g.userData.hands, low: g.userData.low }, move: [...new Set([...at.map(a => a[1].buffer), ...(ix ? [ix.buffer] : [])])] as ArrayBuffer[] };
}
/** 껍데기를 채움. 그래픽 장치에 올라가 있던 옛 배열은 치움 */
export function fill(g: Geo, p: Packed) {
  g.dispose(); for (const k of Object.keys(g.attributes)) g.deleteAttribute(k);
  for (const [k, a, s, n] of p.at) g.setAttribute(k, new THREE.BufferAttribute(a, s, n));
  g.setIndex(p.ix ? new THREE.BufferAttribute(p.ix, 1) : null); if (p.fur) g.userData.fur = p.fur; else delete g.userData.fur;
  if (p.hands) g.userData.hands = p.hands; if (p.low !== undefined) { g.userData.low = p.low; if (p.low) g.setDrawRange(0, p.low.full); } return g;
}

let w: Worker | null | undefined, seq = 0; const wait = new Map<number, { ok: (p: Packed) => void; no: (e: Error) => void }>();
const drop = (why: string) => { w?.terminate(); w = null; const L = [...wait.values()]; wait.clear(); L.forEach(x => x.no(new Error(why))); };
/** 별도 스레드. 만들 수 없으면 null */
function worker() {
  if (w !== undefined) return w; if (typeof Worker === 'undefined' || typeof document === 'undefined') return w = null;
  try {
    w = new Worker(new URL('./geo.worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e: MessageEvent<{ id: number; p?: Packed; err?: string }>) => { const x = wait.get(e.data.id); wait.delete(e.data.id); if (e.data.p) x?.ok(e.data.p); else x?.no(new Error(e.data.err)); };
    w.onerror = e => { e.preventDefault(); drop(e.message || 'worker'); };   // 스레드 자체가 안 뜨면(옛 기기) 다시 쓰지 않음
  } catch { w = null; } return w;
}
export const canWork = () => !!worker();
export function ask(j: Job, move: ArrayBuffer[] = []): Promise<Packed> {
  const k = worker(); if (!k) return Promise.reject(new Error('no worker')); const id = ++seq;
  return new Promise((ok, no) => { wait.set(id, { ok, no }); k.postMessage({ id, j: j.url ? { ...j, url: new URL(j.url, document.baseURI).href } : j }, move); });
}

const empty = () => { const g = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['normal', 3], ['aC', 3], ['aM', 4], ['aQ', 2], ['skinWeight', 4]] as const) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * s), s)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(12), 4)); g.setIndex([0, 1, 2]); return g; };
const C = new Map<string, { g: Geo; p: Promise<void>; full: boolean }>();
/** 코드로 짓는 몸. build: 스레드를 못 쓸 때 바로 짓는 함수. 촘촘한 몸은 다 될 때까지 가벼운 몸의 모습 */
export function made(k: Kind, n: number, lite: boolean, build: () => Geo, url?: (lite: boolean) => string | undefined, buildLite?: () => Geo): { g: Geo; p: Promise<void>; full: boolean } {
  const key = `${k}${n}${lite}`, c = C.get(key); if (c) return c; if (!canWork()) return { g: build(), p: Promise.resolve(), full: true };
  const o = { g: empty(), full: false, p: Promise.resolve() }; C.set(key, o);
  o.p = ask({ k, n, lite, url: url?.(lite) }).catch(e => { console.warn('몸 짓기를 바로 함', key, e); return dump(build()).p; }).then(p => { fill(o.g, p); o.full = true; });
  if (!lite && buildLite) { const L = made(k, n, true, buildLite, url), take = () => { if (!o.full) fill(o.g, dump(L.g).p); }; if (L.full) take(); else void L.p.then(take); }
  return o;
}
