// 직업 고르기 그림의 원본(230): tools/art/title_heroes.ts 를 GitHub 에서 돌려 shots 브랜치로 받음. MODE = '<직업> <무기:갑옷:돌림:동작:초,…>'
import { execFileSync } from 'node:child_process'; import { mkdirSync, writeFileSync } from 'node:fs';
const out = process.argv[2] ?? 'shots', [cls = 'mage', list = 'rimeb:rimep:.8:atk:.12'] = (process.env.MODE || '').split(' ').filter(Boolean); mkdirSync(out, { recursive: true });
execFileSync('node', ['tools/art/title_heroes.ts', out, cls, list], { stdio: 'inherit' }); writeFileSync(`${out}/log.json`, JSON.stringify({ at: new Date().toISOString(), cls, list }));
