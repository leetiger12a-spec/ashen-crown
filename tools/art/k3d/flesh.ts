// 몬스터 몸 굽기: node tools/art/k3d/flesh.ts [이름…] → src/assets/flesh/<이름>_{h,l}.bin (h 촘촘, l 가벼움). 몸 코드(ghoul3d·leech3d·imp3d·gob3d·anat3d·sculpt3d)를 고치면 다시 돌림
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { MeshoptEncoder as ME, MeshoptSimplifier as MS } from 'meshoptimizer';
import { carveBog } from '../../../src/render3d/bog3d.ts';
import { carveImp } from '../../../src/render3d/imp3d.ts';
import { carveGob } from '../../../src/render3d/gob3d.ts';
import { ratCarve } from '../../../src/render3d/beast3d.ts';
import { carveWolf } from '../../../src/render3d/wolf3d.ts';
import { carvePriest } from '../../../src/render3d/priest3d.ts';
import { carveWraith } from '../../../src/render3d/wraith3d.ts';
import { carveQueen } from '../../../src/render3d/queen3d.ts';
import { carveLich } from '../../../src/render3d/lich3d.ts';
import { carveDknight } from '../../../src/render3d/dknight3d.ts';
import { carveGolem } from '../../../src/render3d/golem3d.ts';
import { carveSkel } from '../../../src/render3d/skel3d.ts';
import { carveDrown } from '../../../src/render3d/drown3d.ts';
import { carveJelly } from '../../../src/render3d/jelly3d.ts';
import { carveScorp } from '../../../src/render3d/scorp3d.ts';
import { carveBat } from '../../../src/render3d/bat3d.ts';
import '../../../src/render3d/wing3d.ts';   // 박쥐 뼈 번호를 등록(없으면 모두 0번 뼈에 붙음)
import { carveSpirit } from '../../../src/render3d/sprite3d.ts';
import { carveWyrm } from '../../../src/render3d/wyrm3d.ts';
import { carveVargos } from '../../../src/render3d/vargos3d.ts';
import { pack, type FleshId } from '../../../src/render3d/flesh3d.ts';
export const CARVE: Record<FleshId, (lite: boolean) => THREE.BufferGeometry> = { ghoul: l => carveBog(0, l), leech: l => carveBog(1, l), scale: l => carveBog(2, l), crystal: l => carveBog(3, l), imp: carveImp, gob: l => carveGob(0, l), stgob: l => carveGob(1, l), wolf: l => carveWolf(0, l), frwolf: l => carveWolf(1, l), vhound: l => carveWolf(2, l), ashhd: l => carveWolf(3, l), rat: ratCarve, vargos: carveVargos, wyrm: l => carveWyrm(0, l), ignar: l => carveWyrm(1, l), nyx: l => carveWyrm(2, l), eil: l => carveWyrm(3, l), priest: carvePriest, wraith: carveWraith, queen: carveQueen, lich: l => carveLich(true, l), lichm: l => carveLich(false, l), dknight: l => carveDknight(l), golem: carveGolem, skel: l => carveSkel(0, l), glskel: l => carveSkel(1, l), drown: carveDrown, jelly: carveJelly, scorp: carveScorp, bat: carveBat, spirit: carveSpirit };
/** 곱게 깎은 뒤 줄일 면 수(촘촘, 가벼움): 평평한 곳의 면부터 없애 알갱이·날은 남김. 눈(빛·어둠)과 털 뿌리는 안 건드리고, 점은 옮기지 않아 색·뼈 무게가 그대로 */
const FACES: Partial<Record<FleshId, [number, number]>> = { vargos: [118000, 34000], jelly: [110000, 26000], scorp: [118000, 30000], drown: [118000, 30000], bat: [104000, 30000], spirit: [66000, 13000], leech: [112000, 27000], crystal: [116000, 27500], imp: [110000, 25000], gob: [114000, 26500], stgob: [114000, 26500] };
/** 이웃한 세모끼리 모은 차례(점 번호는 그대로) */
function order(ix: Uint32Array) { const [re] = ME.reorderMesh(ix.slice(), true, true), back = new Uint32Array(re.length); ix.forEach(v => { if (re[v] !== 0xffffffff) back[re[v]] = v; }); const t = ix.slice(); ME.reorderMesh(t, true, true); return t.map(i => back[i]); }
async function slim(g: THREE.BufferGeometry, faces: number) {
  if (g.index!.count / 3 <= faces) return g; await MS.ready; await ME.ready; const n = g.attributes.position.count, at = new Float32Array(n * 6), N = g.attributes.normal, K = g.attributes.aC, Z = g.attributes.aM, lock = Uint8Array.from({ length: n }, (_, i) => +[5, 8, 10].includes(Z.getZ(i))); for (let i = 0; i < n; i++) at.set([N.getX(i), N.getY(i), N.getZ(i), K.getX(i), K.getY(i), K.getZ(i)], i * 6);
  const P = new Float32Array(g.attributes.position.array), [ix] = MS.simplifyWithAttributes(new Uint32Array(g.index!.array), P, 3, at, 6, [.9, .9, .9, .15, .15, .15], lock, faces * 3, 1, ['LockBorder']); for (let a = 0, b; a < ix.length; a = b) { const k = Z.getZ(ix[a]); for (b = a + 3; b < ix.length && Z.getZ(ix[b]) === k;) b += 3; ix.set(order(ix.slice(a, b)), a); }   // 재질 차례(속 → 겉)는 두고 그 안에서만 이웃끼리 모아 파일을 줄임
  const map = new Int32Array(n).fill(-1), keep: number[] = [], I = Array.from(ix, i => map[i] < 0 ? (map[i] = keep.push(i) - 1) : map[i]), o = new THREE.BufferGeometry(); o.setIndex(I);
  for (const [k, a] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) { const z = a.itemSize, b = new (a.array.constructor as Float32ArrayConstructor)(keep.length * z); keep.forEach((v, i) => { for (let j = 0; j < z; j++) b[i * z + j] = a.array[v * z + j]; }); o.setAttribute(k, new THREE.BufferAttribute(b, z, a.normalized)); }
  return o;
}
/** 깎고 줄여 구울 몸 */
export const make = async (id: FleshId, lite: boolean) => { const g = CARVE[id](lite), k = FACES[id]; return k ? slim(g, k[lite ? 1 : 0]) : g; };
/** 몸 코드의 지문: 코드만 고치고 굽지 않으면 시험이 알려 줌 */
export const stamp = () => { const h = createHash('sha1'); for (const f of ['sculpt3d', 'anat3d', 'ghoul3d', 'leech3d', 'imp3d', 'gob3d', 'bog3d', 'knight3d', 'wolf3d', 'fur3d', 'rat3d', 'wyrm3d', 'cloth3d', 'priest3d', 'wraith3d', 'queen3d', 'bone3d', 'lich3d', 'dknight3d', 'golem3d', 'skel3d', 'drown3d', 'jelly3d', 'scorp3d', 'bat3d', 'sprite3d', 'vargos3d']) h.update(readFileSync(`src/render3d/${f}.ts`)); return h.digest('hex').slice(0, 12); };
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const only = process.argv.slice(2); mkdirSync('src/assets/flesh', { recursive: true }); for (const id of Object.keys(CARVE)) if (!only.length || only.includes(id)) for (const l of [true, false]) { const g = await make(id as FleshId, l), b = pack(g); writeFileSync(`src/assets/flesh/${id}_${l ? 'l' : 'h'}.bin`, b); console.log(id, l ? '가벼움' : '촘촘', '면', g.index!.count / 3, '정점', g.attributes.position.count, Math.round(b.length / 1024) + 'KB'); }
  writeFileSync('src/assets/flesh/stamp.txt', stamp() + '\n');
}
