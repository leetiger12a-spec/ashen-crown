// 변신 전용 몸 굽기(201): node tools/art/k3d/forms.ts [출력 폴더] [이름…] → src/assets/forms/<이름>_{h,l}.bin. 몸 코드를 고치면 다시 돌림. 사냥터 몬스터 것(flesh.ts)과 따로 둠
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import type * as THREE from 'three';
import { carveLupin } from '../../../src/render3d/lupin3d.ts';
import { carveDrakon } from '../../../src/render3d/drakon3d.ts';
import { carveJotun } from '../../../src/render3d/jotun3d.ts';
import { carveAstral } from '../../../src/render3d/astral3d.ts';
import { carveInfern } from '../../../src/render3d/infern3d.ts';
import { carveOphan } from '../../../src/render3d/ophan3d.ts';
import { carveTerra } from '../../../src/render3d/terra3d.ts';
import { carveCervus } from '../../../src/render3d/cervus3d.ts';
import { carveFlora } from '../../../src/render3d/flora3d.ts';
import { carveFalcon } from '../../../src/render3d/falcon3d.ts';
import { carveTidal } from '../../../src/render3d/tidal3d.ts';
import { carveRaijin } from '../../../src/render3d/raijin3d.ts';
import { carveSeraph } from '../../../src/render3d/seraph3d.ts';
import { carveKyubi } from '../../../src/render3d/kyubi3d.ts';
import { carveCosmic, carveCount, carvePhoenix, carveReaper, carveShogun, carveSovereign, carveValkyr } from '../../../src/render3d/hiform3d.ts';
import { carveArgent, carveIron, carveObsidian } from '../../../src/render3d/human3d.ts';
import { carveChampion, carveWarden } from '../../../src/render3d/humanknight3d.ts';
import { carveEternal, carveMarshal, carvePrince, carveRegent, carveSquire } from '../../../src/render3d/humanlord3d.ts';
import { carveCelestial, carveScout, carveSilverleaf, carveStormwatch, carveStrider, carveSylvan } from '../../../src/render3d/humanelf3d.ts';
import { carveApprentice, carveArcanist, carveArchmage, carveMagus, carveScholar } from '../../../src/render3d/humanmage3d.ts';
import { asFem } from '../../../src/render3d/humansex3d.ts';
import { pack, type FormFlesh } from '../../../src/render3d/flesh3d.ts';
/** 이름 뒤 2 는 같은 몸의 두 손 자세라 굽지 않음 */
/** 같은 조각을 여자 몸으로 */
const fem = <T>(f: (lite: boolean) => T) => (lite: boolean) => asFem(() => f(lite));
export const FORM_CARVE: Record<Exclude<FormFlesh, `${string}2`>, (lite: boolean) => THREE.BufferGeometry> = { lupin: carveLupin, drakon: carveDrakon, jotun: carveJotun, astral: carveAstral, infern: carveInfern, ophan: carveOphan, terra: carveTerra, cervus: carveCervus, flora: carveFlora, falcon: carveFalcon, tidal: carveTidal, raijin: carveRaijin, angel: carveSeraph, kyubi: carveKyubi, countb: carveCount, valkyr: carveValkyr, reaper: carveReaper, shogun: carveShogun, sovereign: carveSovereign, phoenix: carvePhoenix, cosmic: carveCosmic, apprenf: fem(carveApprentice), runesf: fem(carveScholar), arcanf: fem(carveArcanist), bloodmf: fem(carveMagus), astrarf: fem(carveArchmage), scout: carveScout, sylvan: carveSylvan, strider: carveStrider, tempst: carveStormwatch, silvhi: carveSilverleaf, celest: carveCelestial, squire: carveSquire, marsh: carveMarshal, prince: carvePrince, regent: carveRegent, eternal: carveEternal, warden: carveWarden, champ: carveChampion, iron: carveIron, argent: carveArgent, obsidh: carveObsidian };
export const formStamp = () => { const h = createHash('sha1'); for (const f of ['sculpt3d', 'knight3d', 'cloth3d', 'queen3d', 'formkit3d', 'formlimb3d', 'lupin3d', 'drakon3d', 'jotun3d', 'astral3d', 'infern3d', 'ophan3d', 'terra3d', 'cervus3d', 'flora3d', 'falcon3d', 'tidal3d', 'raijin3d', 'seraph3d', 'kyubi3d', 'hiform3d', 'human3d', 'humankit3d', 'humanknight3d', 'humanlord3d', 'humanelf3d', 'humanmage3d', 'humansex3d']) h.update(readFileSync(`src/render3d/${f}.ts`)); return h.digest('hex').slice(0, 12); };
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [dir = 'src/assets/forms', ...only] = process.argv.slice(2); mkdirSync(dir, { recursive: true });
  for (const [id, f] of Object.entries(FORM_CARVE)) if (!only.length || only.includes(id)) for (const l of [true, false]) { const g = f(l), b = pack(g); writeFileSync(`${dir}/${id}_${l ? 'l' : 'h'}.bin`, b); console.log(id, l ? '가벼움' : '촘촘', '면', g.index!.count / 3, Math.round(b.length / 1024) + 'KB'); }
  writeFileSync(`${dir}/stamp.txt`, formStamp() + '\n');
}
