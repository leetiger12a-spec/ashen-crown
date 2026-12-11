// 동작 비교 페이지 점검: public/ 를 띄우고 세 보기(칼질·걷기·이어짐)를 열어 오류·FPS 를 적고, 보기마다 그림 1장(/tmp/motion-<보기>.png)
// 사용: node tools/art/k3d/motioncheck.mjs [추가 주소 꼬리, 예 &src=data]
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
const PORT = +(process.env.PORT || 4188), tail = process.argv[2] || '';
const srv = spawn('python3', ['-m', 'http.server', String(PORT), '-d', 'public'], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let bad = 0;
for (const mode of ['atk', 'walk', 'flow']) {
  const p = await b.newPage({ viewport: { width: 900, height: 600 } }), err = [];
  p.on('pageerror', e => err.push(e.message)); p.on('console', m => m.type() === 'error' && err.push(m.text()));
  await p.goto(`http://localhost:${PORT}/lab/3d/motion.html?mode=${mode}${tail}`); await p.waitForTimeout(4000);
  const hud = await p.evaluate(() => document.getElementById('hud').innerText.replace(/\n/g, ' | ') + ' || ' + [...document.querySelectorAll('.tag')].map(t => t.innerText.replace(/\n/g, ' ')).join(' / ') + ' || ' + document.getElementById('msg').textContent);
  await p.screenshot({ path: `/tmp/motion-${mode}.png` });
  console.log(mode, err.length ? '오류 ' + err.join(' ; ') : '오류 없음', '\n ', hud); bad += err.length; await p.close();
}
await b.close(); srv.kill(); process.exit(bad ? 1 : 0);
