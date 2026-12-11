// src/render3d/motion3d.ts → public/lab/3d/motion/motion3d.js (타입만 지운 사본, 시험 페이지가 빌드 없이 씀)
import { stripTypeScriptTypes } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
export const labCopy = () => stripTypeScriptTypes(readFileSync(new URL('../../../src/render3d/motion3d.ts', import.meta.url), 'utf8'));
export const LAB = new URL('../../../public/lab/3d/motion/motion3d.js', import.meta.url);
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) { writeFileSync(LAB, labCopy()); console.log('wrote', LAB.pathname); }
