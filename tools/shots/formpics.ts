// 변신 창 그림(235): tools/art/portraits_form.ts 를 GitHub 에서 돌려 shots 가지로 받음. 받은 뒤 python3 tools/art/packforms.py <폴더>
// GitHub: Screenshots → set=formpics, mode=변신 id 를 + 로(비우면 전부)
import { mkdirSync, writeFileSync } from 'node:fs';
const out = process.argv[2] ?? 'shots'; mkdirSync(out, { recursive: true }); if (process.env.MODE) process.argv[3] = process.env.MODE;
let err = ''; try { await import('../art/portraits_form.ts'); } catch (e) { err = String(e).slice(0, 800); }
writeFileSync(`${out}/log.json`, JSON.stringify({ at: new Date().toISOString(), err }));
