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
import { femMore } from '../../../src/render3d/humankit3d.ts';
import { asFem } from '../../../src/render3d/humansex3d.ts';
import { pack, type FormFlesh } from '../../../src/render3d/flesh3d.ts';
/** 이름 뒤 2 는 같은 몸의 두 손 자세라 굽지 않음 */
/** 같은 조각을 여자 몸으로 */
const fem = (f: (lite: boolean) => THREE.BufferGeometry, o: Parameters<typeof femMore>[1] = {}) => (lite: boolean) => asFem(() => f(lite), F => femMore(F, o, lite));
export const FORM_CARVE: Record<Exclude<FormFlesh, `${string}2`>, (lite: boolean) => THREE.BufferGeometry> = { lupin: carveLupin, drakon: carveDrakon, jotun: carveJotun, astral: carveAstral, infern: carveInfern, ophan: carveOphan, terra: carveTerra, cervus: carveCervus, flora: carveFlora, falcon: carveFalcon, tidal: carveTidal, raijin: carveRaijin, angel: carveSeraph, kyubi: carveKyubi, countb: carveCount, valkyr: carveValkyr, reaper: carveReaper, shogun: carveShogun, sovereign: carveSovereign, phoenix: carvePhoenix, cosmic: carveCosmic, apprenf: fem(carveApprentice), runesf: fem(carveScholar), arcanf: fem(carveArcanist), bloodmf: fem(carveMagus), astrarf: fem(carveArchmage), scoutf: fem(carveScout), sylvanf: fem(carveSylvan, { hair: [0x9c9ea8, 1.3, 0.13] }), striderf: fem(carveStrider, { hair: [0x9c9ea8, 1.12, 0.12] }), tempstf: fem(carveStormwatch, { hair: [0x9c9ea8, 1.2, 0.13] }), silvhif: fem(carveSilverleaf, { hair: [0x9c9ea8, 1.05, 0.14] }), celestf: fem(carveCelestial, { hair: [0x9c9ea8, 1, .1, true] }), ironf: fem(carveIron, { hair: [0x6e2f18, 1.38, 0.1], gown: [0x4a4238, 0x6a5a44, 0.72, 0.12] }), wardenf: fem(carveWarden, { hair: [0x6e2f18, 1.3, 0.1] }), argentf: fem(carveArgent, { hair: [0x6e2f18, 1.2, 0.14], locks: true, gown: [0x3a4458, 0x8a7a54, 0.86, 0.16] }), champf: fem(carveChampion, { hair: [0x6e2f18, 1.25, 0.15], locks: true }), obsidhf: fem(carveObsidian, { hair: [0x6e2f18, 1, .1, true], locks: true, gown: [0x4a0f16, 0xa8823c, 0.98, 0.5, 1.12] }), squiref: fem(carveSquire, { hair: [0x9c9ea8, 1.35, 0.13], gown: [0x4a4a50, 0x7d7560, 0.8, 0.14] }), marshf: fem(carveMarshal, { hair: [0x9c9ea8, 1, .1, true] }), princef: fem(carvePrince, { hair: [0x9c9ea8, 1.1, 0.14], gown: [0x5c6474, 0xa99565, 0.92, 0.2] }), regentf: fem(carveRegent, { hair: [0x9c9ea8, 1, .1, true] }), eternalf: fem(carveEternal, { hair: [0x9c9ea8, 1.1, .1, true] }), scout: carveScout, sylvan: carveSylvan, strider: carveStrider, tempst: carveStormwatch, silvhi: carveSilverleaf, celest: carveCelestial, squire: carveSquire, marsh: carveMarshal, prince: carvePrince, regent: carveRegent, eternal: carveEternal, warden: carveWarden, champ: carveChampion, iron: carveIron, argent: carveArgent, obsidh: carveObsidian };
export const formStamp = () => { const h = createHash('sha1'); for (const f of ['sculpt3d', 'knight3d', 'cloth3d', 'queen3d', 'formkit3d', 'formlimb3d', 'lupin3d', 'drakon3d', 'jotun3d', 'astral3d', 'infern3d', 'ophan3d', 'terra3d', 'cervus3d', 'flora3d', 'falcon3d', 'tidal3d', 'raijin3d', 'seraph3d', 'kyubi3d', 'hiform3d', 'human3d', 'humankit3d', 'humanknight3d', 'humanlord3d', 'humanelf3d', 'humanmage3d', 'humansex3d']) h.update(readFileSync(`src/render3d/${f}.ts`)); return h.digest('hex').slice(0, 12); };
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [dir = 'src/assets/forms', ...only] = process.argv.slice(2); mkdirSync(dir, { recursive: true });
  for (const [id, f] of Object.entries(FORM_CARVE)) if (!only.length || only.includes(id)) for (const l of [true, false]) { const g = f(l), b = pack(g); writeFileSync(`${dir}/${id}_${l ? 'l' : 'h'}.bin`, b); console.log(id, l ? '가벼움' : '촘촘', '면', g.index!.count / 3, Math.round(b.length / 1024) + 'KB'); }
  writeFileSync(`${dir}/stamp.txt`, formStamp() + '\n');
}
