// 몸 굽기(여기 환경에는 three 가 없어 GitHub 에서): Screenshots → Run workflow, set=bake, mode=scarab,hourglass (비우면 208·243 몸 모두). 결과 .bin 과 stamp.txt 를 shots 브랜치에 올림 → src/assets/hi 로 옮겨 커밋
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
const [out = 'shots'] = process.argv.slice(2), all = (process.env.MODE || '').split(',').filter(Boolean), gear = all.filter(i => i.startsWith('gear-')).map(i => i.slice(5)), ids = all.filter(i => !i.startsWith('gear-')); mkdirSync(out, { recursive: true });
let log = '', ok = true; if (gear.length) try { log = execFileSync('node', ['tools/art/k3d/hiicons.ts', out], { encoding: 'utf8', env: { ...process.env, ONLY: gear.join() } }); } catch (e) { ok = false; log = String((e as any).stderr || e).slice(0, 3000); }   // gear-aeo: 장비 그림(투명 png) → hiicons.py 로 마무리
if (ids.length || !gear.length) try { log += execFileSync('node', ['tools/art/k3d/hiforms.ts', ...ids], { encoding: 'utf8' }); } catch (e) { ok = false; log = String((e as any).stdout || '') + String((e as any).stderr || e).slice(0, 3000); }
for (const f of readdirSync('src/assets/hi')) if (f === 'stamp.txt' || !ids.length || ids.some(i => f.startsWith(i + '_'))) copyFileSync('src/assets/hi/' + f, `${out}/${f}`);
writeFileSync(`${out}/log.json`, JSON.stringify({ ok, log: log.split('\n') }, null, 1)); console.log(log);
