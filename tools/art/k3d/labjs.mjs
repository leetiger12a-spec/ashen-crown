// src/data/heft.ts + src/render3d/motion3d.ts → public/lab/3d/motion/motion3d.js (타입만 지운 사본, 시험 페이지가 빌드 없이 씀)
import { stripTypeScriptTypes } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const strip = f => stripTypeScriptTypes(readFileSync(new URL('../../../src/' + f, import.meta.url), 'utf8'));
// heft.ts 를 앞에 붙이고 motion3d.ts 의 heft 가져오기·다시 내보내기 줄은 뺀다(한 파일로 빌드 없이 읽힘)
export const labCopy = () => strip('data/heft.ts') + '\n' + strip('render3d/motion3d.ts').split('\n').filter(l => !/from '\.\.\/data\/heft|^export \{ WEP/.test(l)).join('\n');
export const LAB = new URL('../../../public/lab/3d/motion/motion3d.js', import.meta.url);
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) { writeFileSync(LAB, labCopy()); console.log('wrote', LAB.pathname); }
