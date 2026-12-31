// 미리 깎아 둔 몸 불러오기(3D v96): sculpt3d 로 깎는 데 1~2초가 걸려, 굽는 도구(tools/art/k3d/flesh.ts)가 낸 압축 파일을 받아 씀.
// flesh() 는 바로 빈 껍데기를 주고, 받는 대로 그 안을 채움(쓰는 쪽은 기다릴 필요 없음). 몬스터는 fleshReady 로 다 받은 뒤 나타남.
import * as THREE from 'three';
import { grow } from './fur3d.ts';
import { dump, fill, type Packed } from './geowork.ts';
import { gunzipSync, gzipSync } from 'three/examples/jsm/libs/fflate.module.js';

/** 털 겹 수: 촘촘, 가벼움 */
export const LAY = [14, 5];
const PQ = 6000, QQ = 1000, SW = 1.6;
type Geo = THREE.BufferGeometry;
const planes = (a: Int16Array | Uint16Array, w: number) => { const n = a.length / w, o = new Uint8Array(a.length * 2); for (let c = 0; c < w; c++) { let p = 0; for (let i = 0; i < n; i++) { const v = a[i * w + c], d = (v - p) << 16 >> 16; p = v; const s = ((d << 1) ^ (d >> 31)) & 65535; o[c * n * 2 + i] = s & 255; o[c * n * 2 + n + i] = s >> 8; } } return o; };
const unplanes = (b: Uint8Array, at: number, n: number, w: number) => { const a = new Int32Array(n * w); for (let c = 0; c < w; c++) { let p = 0; const o = at + c * n * 2; for (let i = 0; i < n; i++) { const z = b[o + i] | b[o + n + i] << 8; p = (p + ((z >>> 1) ^ -(z & 1))) << 16 >> 16; a[i * w + c] = p; } } return a; };
const split = (a: Uint8Array, w: number) => { const n = a.length / w, o = new Uint8Array(a.length); for (let c = 0; c < w; c++) for (let i = 0; i < n; i++) o[c * n + i] = a[i * w + c]; return o; };
const join = (b: Uint8Array, at: number, n: number, w: number) => { const o = new Uint8Array(n * w); for (let c = 0; c < w; c++) for (let i = 0; i < n; i++) o[i * w + c] = b[at + c * n + i]; return o; };
/** 면에서 구한 정점 법선(0~255). 파일에는 실제 법선과의 차이만 담아 용량을 줄임(제곱근만 써서 어디서나 같은 값) */
function guess(P: ArrayLike<number>, I: ArrayLike<number>, n: number) {
  const a = new Float64Array(n * 3), o = new Uint8Array(n * 3); for (let i = 0; i < I.length; i += 3) { const p = I[i] * 3, q = I[i + 1] * 3, r = I[i + 2] * 3, x = P[q] - P[p], y = P[q + 1] - P[p + 1], z = P[q + 2] - P[p + 2], u = P[r] - P[p], v = P[r + 1] - P[p + 1], w = P[r + 2] - P[p + 2], A = y * w - z * v, B = z * u - x * w, C2 = x * v - y * u; for (const k of [p, q, r]) { a[k] += A; a[k + 1] += B; a[k + 2] += C2; } }
  for (let i = 0; i < n * 3; i += 3) { const l = Math.sqrt(a[i] * a[i] + a[i + 1] * a[i + 1] + a[i + 2] * a[i + 2]) || 1; for (let k = 0; k < 3; k++) o[i + k] = Math.round(a[i + k] / l * 127 + 128); } return o;
}
/** 몸 → 파일(굽는 도구가 씀) */
export function pack(g: Geo): Uint8Array {
  const A = g.attributes, n = A.position.count, f = (k: string) => A[k].array as Float32Array, ix = g.index!.array, cl = (x: number, a: number, b: number) => Math.min(b, Math.max(a, Math.round(x))), pal: number[][] = [], pk = new Map<string, number>(), mi = new Uint8Array(n * 2), M = f('aM');
  for (let i = 0; i < n; i++) { const r = [M[i * 4], M[i * 4 + 1], M[i * 4 + 2]].map(x => +x.toFixed(3)), k = r.join(); let q = pk.get(k); if (q === undefined) { q = pal.length; pk.set(k, q); pal.push(r); } mi[i * 2] = q; mi[i * 2 + 1] = cl(M[i * 4 + 3] / SW * 255, 0, 255); }
  if (pal.length > 256) throw new Error(`재질 묶음 ${pal.length} > 256`);
  const N = f('normal'), W = f('skinWeight'), sw = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { let s = 0; for (let k = 1; k < 4; k++) s += sw[i * 4 + k] = cl(W[i * 4 + k] * 255, 0, 255); sw[i * 4] = Math.max(0, 255 - s); }
  const vi: number[] = []; let p = 0; for (let i = 0; i < ix.length; i++) { let z = ix[i] - p; p = ix[i]; z = z < 0 ? -z * 2 - 1 : z * 2; while (z > 127) { vi.push(z & 127 | 128); z >>>= 7; } vi.push(z); }
  const ps = Int16Array.from(f('position'), x => cl(x * PQ, -32767, 32767)), gs = guess(ps, ix, n), parts = [planes(ps, 3), split(Uint8Array.from(N, (x, i) => cl(x * 127 + 128, 1, 255) - gs[i]), 3), split(Uint8Array.from(f('aC'), x => cl(Math.sqrt(Math.max(0, x)) * 220, 0, 255)), 3), split(mi, 2), planes(Int16Array.from(f('aQ'), x => cl(x * QQ, -32767, 32767)), 2), split(Uint8Array.from(A.skinIndex.array as Uint16Array), 4), split(sw, 4)];
  if (A.aW) parts.push(planes(Int16Array.from(f('aW'), x => cl(x * PQ, -32767, 32767)), 4)); parts.push(Uint8Array.from(vi));
  const h = new TextEncoder().encode(JSON.stringify({ n, ni: ix.length, pal, w: A.aW ? 1 : 0 })), o = new Uint8Array(4 + h.length + parts.reduce((a, b) => a + b.length, 0)); new DataView(o.buffer).setUint32(0, h.length, true); o.set(h, 4); let at = 4 + h.length; for (const q of parts) { o.set(q, at); at += q.length; } return gzipSync(o, { level: 9 });
}
/** 파일 → 몸. g 를 주면 그 안을 채움 */
export function unpack(z: Uint8Array, g: Geo = new THREE.BufferGeometry()): Geo {
  const b = gunzipSync(z), hl = new DataView(b.buffer, b.byteOffset).getUint32(0, true), { n, ni, pal, w } = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + hl))) as { n: number; ni: number; pal: number[][]; w: number }; let at = 4 + hl;
  const fl = (a: ArrayLike<number>, k: number) => { const o = new Float32Array(a.length); for (let i = 0; i < o.length; i++) o[i] = a[i] * k; return o; }, put = (k: string, a: THREE.TypedArray, s: number, nm = false) => g.setAttribute(k, new THREE.BufferAttribute(a, s, nm));
  const ps = unplanes(b, at, n, 3); put('position', fl(ps, 1 / PQ), 3); at += n * 6;
  const nq = join(b, at, n, 3); at += n * 3;
  { const q = join(b, at, n, 3), o = new Float32Array(n * 3); at += n * 3; for (let i = 0; i < o.length; i++) o[i] = (q[i] / 220) ** 2; put('aC', o, 3); }
  { const q = join(b, at, n, 2), o = new Float32Array(n * 4); at += n * 2; for (let i = 0; i < n; i++) { const r = pal[q[i * 2]]; o[i * 4] = r[0]; o[i * 4 + 1] = r[1]; o[i * 4 + 2] = r[2]; o[i * 4 + 3] = q[i * 2 + 1] / 255 * SW; } put('aM', o, 4); }
  put('aQ', fl(unplanes(b, at, n, 2), 1 / QQ), 2); at += n * 4; put('skinIndex', join(b, at, n, 4), 4); at += n * 4; put('skinWeight', join(b, at, n, 4), 4, true); at += n * 4; if (w) { put('aW', fl(unplanes(b, at, n, 4), 1 / PQ), 4); at += n * 8; }
  const I = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let p = 0; for (let i = 0; i < ni; i++) { let z2 = 0, s = 0, c; do { c = b[at++]; z2 |= (c & 127) << s; s += 7; } while (c & 128); p += z2 & 1 ? -((z2 + 1) >>> 1) : z2 >>> 1; I[i] = p; } g.setIndex(new THREE.BufferAttribute(I, 1));
  { const gs = guess(ps, I, n), o = new Float32Array(n * 3), c = (i: number) => (nq[i] + gs[i] & 255) - 128; for (let i = 0; i < n * 3; i += 3) { const x = c(i), y = c(i + 1), zz = c(i + 2), l = Math.hypot(x, y, zz) || 1; o[i] = x / l; o[i + 1] = y / l; o[i + 2] = zz / l; } put('normal', o, 3); }
  return g;
}
/** 몬스터 몸(뼈대 묶음 이름) → 그 몸을 쓰는 조각들 */
export const FLESH = { ghoul: ['ghoul'], leech: ['leech', 'scale', 'crystal'], imp: ['imp'], gob: ['gob', 'stgob'], wolf: ['wolf', 'frwolf', 'vhound', 'ashhd'], rat: ['rat'], wyrm: ['wyrm'], wyrmf: ['ignar', 'nyx', 'eil'], priest: ['priest'], wraith: ['wraith'], queen: ['queen'], lich: ['lich', 'lichm'], dknight2: ['dknight'], golem: ['golem'], skel2: ['skel', 'glskel'], drown: ['drown'], jelly: ['jelly'], scorp: ['scorp'], bat: ['bat'], sprite: ['spirit'], vargos: ['vargos'] } as const;
/** 변신 전용 몸(201, src/assets/forms, 굽기 tools/art/k3d/forms.ts): 변신할 때만 받음 */
export const FORM_FLESH = { lupin: ['lupin'], drakon: ['drakon'], jotun: ['jotun'], astral: ['astral'], infern: ['infern'], ophan: ['ophan'], terra: ['terra'], cervus: ['cervus'], flora: ['flora'], falcon: ['falcon'], tidal: ['tidal'], raijin: ['raijin'], angel: ['angel'], kyubi: ['kyubi'], countb: ['countb'], valkyr: ['valkyr'], reaper: ['reaper'], shogun: ['shogun'], sovereign: ['sovereign'], phoenix: ['phoenix'], cosmic: ['cosmic'], scout: ['scout'], sylvan: ['sylvan'], strider: ['strider'], tempst: ['tempst'], silvhi: ['silvhi'], celest: ['celest'], scoutf: ['scoutf'], sylvanf: ['sylvanf'], striderf: ['striderf'], tempstf: ['tempstf'], silvhif: ['silvhif'], celestf: ['celestf'], ironf: ['ironf'], ironf2: ['ironf'], wardenf: ['wardenf'], wardenf2: ['wardenf'], argentf: ['argentf'], argentf2: ['argentf'], champf: ['champf'], champf2: ['champf'], obsidhf: ['obsidhf'], obsidhf2: ['obsidhf'], squiref: ['squiref'], squiref2: ['squiref'], marshf: ['marshf'], marshf2: ['marshf'], princef: ['princef'], princef2: ['princef'], regentf: ['regentf'], regentf2: ['regentf'], eternalf: ['eternalf'], eternalf2: ['eternalf'], apprenf: ['apprenf'], runesf: ['runesf'], arcanf: ['arcanf'], bloodmf: ['bloodmf'], astrarf: ['astrarf'], squire: ['squire'], squire2: ['squire'], marsh: ['marsh'], marsh2: ['marsh'], prince: ['prince'], prince2: ['prince'], regent: ['regent'], regent2: ['regent'], eternal: ['eternal'], eternal2: ['eternal'], warden: ['warden'], warden2: ['warden'], champ: ['champ'], champ2: ['champ'], iron: ['iron'], iron2: ['iron'], argent: ['argent'], argent2: ['argent'], obsidh: ['obsidh'], obsidh2: ['obsidh'] /* 235 사람 같은 기사 */ } as const;
/** 208 고레벨 사냥터 몬스터·보스의 몸(src/assets/hi, 굽기 tools/art/k3d/hiforms.ts): 이름 = 몸 */
export const HI_FLESH = { mantid: ['mantid'], monolith: ['monolith'], prispider: ['prispider'], prismedusa: ['prismedusa'], centaur: ['centaur'], observer: ['observer'], tyrant: ['tyrant'], hydra: ['hydra'], emperor: ['emperor'], scarab: ['scarab'], hourglass: ['hourglass'], colossus: ['colossus'], chronarch: ['chronarch'], raptor: ['raptor'], viper: ['viper'], dragontooth: ['dragontooth'], dracolich: ['dracolich'], lootmimic: ['lootmimic'], peddler: ['peddler'], fallstar: ['fallstar'], horsea: ['horsea'], horseb: ['horseb'], horsec: ['horsec'], horsed: ['horsed'], drakeling: ['drakeling'], runeowl: ['runeowl'], irontort: ['irontort'] } as const;
export type HiFlesh = keyof typeof HI_FLESH;
export type FormFlesh = keyof typeof FORM_FLESH; export type OwnFlesh = FormFlesh | HiFlesh;
export type FleshId = typeof FLESH[keyof typeof FLESH][number] | OwnFlesh;
let urls: Record<string, string> = {}; const C = new Map<string, { g: Geo; p: Promise<void> }>();
/** 파일 주소표(scene3d 가 넣음; 시험에서는 비어 있어 껍데기만) */
export const fleshFrom = (u: Record<string, string>, v?: typeof via) => { urls = u; via = v; };
/** 파일 → 털까지 기른 몸 */
export const fleshOf = (b: Uint8Array, lite: boolean) => grow(unpack(b), lite ? LAY[1] : LAY[0]);
/** 별도 스레드로 푸는 길(없거나 undefined 를 주면 여기서 바로) */
let via: ((url: string, lite: boolean) => Promise<Packed> | undefined) | undefined;
function shell(): Geo { const g = new THREE.BufferGeometry(), z = (n: number) => new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(z(3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(z(3), 3)); g.setAttribute('aC', new THREE.BufferAttribute(z(3), 3)); g.setAttribute('aM', new THREE.BufferAttribute(z(4), 4)); g.setAttribute('aQ', new THREE.BufferAttribute(z(2), 2)); g.setAttribute('aW', new THREE.BufferAttribute(z(4), 4)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(12), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(12).map((_, i) => (i % 4 ? 0 : 255)), 4, true)); g.setIndex([0, 1, 2]); return g; }
function get(id: FleshId, lite: boolean) {
  const k = `${id}_${lite ? 'l' : 'h'}`; let c = C.get(k); if (c) return c; const g = shell(), u = Object.entries(urls).find(([n]) => n.endsWith(`/${k}.bin`))?.[1];
  const load = (t: number): Promise<void> => (via?.(u!, lite) ?? fetch(u!).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }).then(b => dump(fleshOf(new Uint8Array(b), lite)).p)).then(p => { if (!g.userData.full) { fill(g, p); g.userData.full = true; } }).catch(e => { if (t > 5) { console.warn('몸 조각 못 받음', k, e); return; } return new Promise<void>(r => setTimeout(r, 800 * t)).then(() => load(t + 1)); });
  C.set(k, c = { g, p: u ? load(1) : Promise.resolve() }); return c;
}
export const flesh = (id: FleshId, lite = false) => get(id, lite).g;
/** 파일 내용을 바로 넣음(시험·미리 보기용) */
export const fleshPut = (id: FleshId, lite: boolean, b: Uint8Array) => { const g = get(id, lite).g; if (g.userData.full) return; g.deleteAttribute('aW'); grow(unpack(b, g), lite ? LAY[1] : LAY[0]); g.userData.full = true; };
/** 이 몬스터가 쓸 몸을 모두 받으면 풀림(늑대는 늘 따라다니는 펫도 써서 첫 몸만 기다리고 나머지는 뒤에서 받음). 바탕(가벼운 몸)은 발 높이를 재는 데도 쓰여 꼭 받음 */
export const fleshReady = (mid: string, lite: boolean): Promise<unknown> => { const L = ({ ...FLESH, ...FORM_FLESH, ...HI_FLESH } as Record<string, readonly FleshId[]>)[mid] ?? []; const now = mid === 'wolf' ? 1 : 9; L.slice(now).forEach(i => void get(i, lite)); return Promise.all([...L.slice(0, 1).map(i => get(i, true).p), ...L.slice(0, now).map(i => get(i, lite).p)]); };
