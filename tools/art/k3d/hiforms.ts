// 고레벨 사냥터 몬스터·보스의 몸 굽기(208): node tools/art/k3d/hiforms.ts [이름…] → src/assets/hi/<이름>_{h,l}.bin. 몸 코드를 고치면 다시 돌림
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import type * as THREE from 'three';
import { carveCentaur, carveMantid, carveMonolith, carveObserver, carvePrismedusa, carvePrispider } from '../../../src/render3d/himob3d.ts';
import { carveBazelas, carveOrdion, carveZarveth } from '../../../src/render3d/hiboss3d.ts';
import { carveChronarch, carveColossus, carveHourglass, carveScarab } from '../../../src/render3d/chrono3d.ts';
import { STEED_CARVE } from '../../../src/render3d/steed3d.ts';
import { BONE_CARVE } from '../../../src/render3d/boneyard3d.ts';
import { ROAM_CARVE } from '../../../src/render3d/roam3d.ts';
import { PET3_CARVE } from '../../../src/render3d/pets3d.ts';
import { pack, type HiFlesh } from '../../../src/render3d/flesh3d.ts';
export const HI_CARVE: Record<HiFlesh, (lite: boolean) => THREE.BufferGeometry> = { mantid: carveMantid, monolith: carveMonolith, prispider: carvePrispider, prismedusa: carvePrismedusa, centaur: carveCentaur, observer: carveObserver, tyrant: carveZarveth, hydra: carveBazelas, emperor: carveOrdion, scarab: carveScarab, hourglass: carveHourglass, colossus: carveColossus, chronarch: carveChronarch, ...STEED_CARVE, ...PET3_CARVE, ...BONE_CARVE, ...ROAM_CARVE };
export const hiStamp = () => { const h = createHash('sha1'); for (const f of ['sculpt3d', 'knight3d', 'cloth3d', 'formkit3d', 'formlimb3d', 'himob3d', 'hiboss3d', 'chrono3d', 'steed3d', 'pets3d', 'boneyard3d']) h.update(readFileSync(`src/render3d/${f}.ts`)); return h.digest('hex').slice(0, 12); };
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const only = process.argv.slice(2), dir = 'src/assets/hi'; mkdirSync(dir, { recursive: true });
  for (const [id, f] of Object.entries(HI_CARVE)) if (!only.length || only.includes(id)) for (const l of [true, false]) { const g = f(l), b = pack(g); writeFileSync(`${dir}/${id}_${l ? 'l' : 'h'}.bin`, b); console.log(id, l ? '가벼움' : '촘촘', '면', g.index!.count / 3, Math.round(b.length / 1024) + 'KB'); }
  writeFileSync(`${dir}/stamp.txt`, hiStamp() + '\n');
}
