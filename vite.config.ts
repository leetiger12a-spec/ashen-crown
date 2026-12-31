import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { readConfig } from './tools/fbconfig.ts';
// 3D 파일마다 내용 표시(6자): 주소에 붙여 내용이 바뀐 파일만 다시 받게(예전엔 판 번호라 업데이트마다 전부 다시 받음, 12-23). 압축 도구가 바뀌면 모두 새 주소
const A3D: Record<string, string> = {}, salt = readFileSync('tools/glbpack.ts');
for (const f of readdirSync('public/lab/3d', { recursive: true, encoding: 'utf8' })) if (/\.(glb|webp)$|^motion\/clips\/.*\.json$/.test(f)) A3D['lab/3d/' + f] = createHash('md5').update(salt).update(readFileSync('public/lab/3d/' + f)).digest('hex').slice(0, 6);
// 270 로그인 연결 값: 배포할 때만 저장소 비밀 FIREBASE_CONFIG 로 들어옴. FIREBASE_EMU 는 시험용 흉내 서버
const FB = process.env.FIREBASE_EMU ? { apiKey: 'fake', authDomain: 'localhost', projectId: 'demo-ashen', emu: process.env.FIREBASE_EMU } : readConfig(process.env.FIREBASE_CONFIG);
console.log(FB ? '로그인: 켜짐' : process.env.FIREBASE_CONFIG ? '로그인: 꺼짐 — FIREBASE_CONFIG 를 읽지 못함' : '로그인: 꺼짐(연결 값 없음)');
// GitHub Pages serves from /<repo>/ ; relative base works for any repo name.
// assetsInlineLimit 0: 작은 그림·효과음을 JS 안에 base64로 넣지 않음(메인 JS 해석 시간 감소, 필요할 때만 받기, 브라우저 캐시 따로)
export default defineConfig({ base: './', define: { __A3D__: JSON.stringify(A3D), __FB__: JSON.stringify(FB) }, build: { assetsInlineLimit: 0 } });
