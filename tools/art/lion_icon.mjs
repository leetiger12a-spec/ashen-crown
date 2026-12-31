// 295 라이언 하트 사자 보기·스킬 그림 굽기.  node tools/art/lion_icon.mjs <여섯 방향 png>   → src/assets/skill/lionheart.webp 도 새로 씀
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { build } from 'rolldown';
const o = await build({ input: 'tools/art/lion_view.ts', write: false, output: { format: 'iife' } }), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1500, height: 1000 } });
p.on('pageerror', e => console.log(e.message)); await p.setContent('<body style="margin:0"></body>'); await p.addScriptTag({ content: o.output[0].code }); await p.waitForFunction(() => window.ok); console.log(JSON.stringify(await p.evaluate(() => window.info)));
await p.screenshot({ path: process.argv[2] ?? 'lion.png' }); writeFileSync('src/assets/skill/lionheart.webp', Buffer.from((await p.evaluate(() => window.icon())).split(',')[1], 'base64')); await b.close();
