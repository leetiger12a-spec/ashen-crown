// 변신 전용 몸 굽기(200): node tools/art/k3d/forms.ts [출력 폴더] [이름…] → src/assets/forms/<이름>_{h,l}.bin. 몸 코드를 고치면 다시 돌림. 사냥터 몬스터 것(flesh.ts)과 따로 둠
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import type * as THREE from 'three';
import { carveDrakon } from '../../../src/render3d/drakon3d.ts';
import { carveInfern } from '../../../src/render3d/infern3d.ts';
import { carveSeraph } from '../../../src/render3d/seraph3d.ts';
import { pack, type FormFlesh } from '../../../src/render3d/flesh3d.ts';
export const FORM_CARVE: Record<FormFlesh, (lite: boolean) => THREE.BufferGeometry> = { drakon: carveDrakon, infern: carveInfern, seraph: carveSeraph };
export const formStamp = () => { const h = createHash('sha1'); for (const f of ['sculpt3d', 'knight3d', 'cloth3d', 'queen3d', 'formkit3d', 'drakon3d', 'infern3d', 'seraph3d']) h.update(readFileSync(`src/render3d/${f}.ts`)); return h.digest('hex').slice(0, 12); };
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [dir = 'src/assets/forms', ...only] = process.argv.slice(2); mkdirSync(dir, { recursive: true });
  for (const [id, f] of Object.entries(FORM_CARVE)) if (!only.length || only.includes(id)) for (const l of [true, false]) { const g = f(l), b = pack(g); writeFileSync(`${dir}/${id}_${l ? 'l' : 'h'}.bin`, b); console.log(id, l ? '가벼움' : '촘촘', '면', g.index!.count / 3, Math.round(b.length / 1024) + 'KB'); }
  writeFileSync(`${dir}/stamp.txt`, formStamp() + '\n');
}
