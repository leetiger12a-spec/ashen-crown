// 몬스터 몸 굽기: node tools/art/k3d/flesh.ts [이름…] → src/assets/flesh/<이름>_{h,l}.bin (h 촘촘, l 가벼움). 몸 코드(ghoul3d·leech3d·imp3d·gob3d·anat3d·sculpt3d)를 고치면 다시 돌림
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import type * as THREE from 'three';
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
import { carveWyrm } from '../../../src/render3d/wyrm3d.ts';
import { pack, type FleshId } from '../../../src/render3d/flesh3d.ts';
export const CARVE: Record<FleshId, (lite: boolean) => THREE.BufferGeometry> = { ghoul: l => carveBog(0, l), leech: l => carveBog(1, l), scale: l => carveBog(2, l), crystal: l => carveBog(3, l), imp: carveImp, gob: l => carveGob(0, l), stgob: l => carveGob(1, l), wolf: l => carveWolf(0, l), frwolf: l => carveWolf(1, l), vhound: l => carveWolf(2, l), ashhd: l => carveWolf(3, l), rat: ratCarve, wyrm: l => carveWyrm(0, l), ignar: l => carveWyrm(1, l), nyx: l => carveWyrm(2, l), eil: l => carveWyrm(3, l), priest: carvePriest, wraith: carveWraith, queen: carveQueen, lich: l => carveLich(true, l), lichm: l => carveLich(false, l), dknight: l => carveDknight(l), golem: carveGolem, skel: l => carveSkel(0, l), glskel: l => carveSkel(1, l), drown: carveDrown };
/** 몸 코드의 지문: 코드만 고치고 굽지 않으면 시험이 알려 줌 */
export const stamp = () => { const h = createHash('sha1'); for (const f of ['sculpt3d', 'anat3d', 'ghoul3d', 'leech3d', 'imp3d', 'gob3d', 'bog3d', 'knight3d', 'wolf3d', 'fur3d', 'rat3d', 'wyrm3d', 'cloth3d', 'priest3d', 'wraith3d', 'queen3d', 'bone3d', 'lich3d', 'dknight3d', 'golem3d', 'skel3d', 'drown3d']) h.update(readFileSync(`src/render3d/${f}.ts`)); return h.digest('hex').slice(0, 12); };
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const only = process.argv.slice(2); mkdirSync('src/assets/flesh', { recursive: true }); for (const [id, f] of Object.entries(CARVE)) if (!only.length || only.includes(id)) for (const l of [true, false]) { const g = f(l), b = pack(g); writeFileSync(`src/assets/flesh/${id}_${l ? 'l' : 'h'}.bin`, b); console.log(id, l ? '가벼움' : '촘촘', '면', g.index!.count / 3, '정점', g.attributes.position.count, Math.round(b.length / 1024) + 'KB'); }
  writeFileSync('src/assets/flesh/stamp.txt', stamp() + '\n');
}
