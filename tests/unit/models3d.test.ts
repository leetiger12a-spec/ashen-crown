// 변환 모델 표(hookup.sh 가 채움): 이름이 게임 직업·몬스터와 맞고, 파일 2벌이 있고, 동작 5개 이상이 들어 있는지
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { RIGGED, modelOf } from '../../src/render3d/models3d.ts';
import { CLS } from '../../src/data/content.ts';
import { MD } from '../../src/data/defs.ts';
import { STILL } from '../../src/render3d/assets3d.ts';

const clips = (f: string) => { const b = readFileSync(f), n = b.readUInt32LE(12); return (JSON.parse(b.subarray(20, 20 + n).toString()).animations ?? []).map((a: { name: string }) => a.name); };

test('변환 모델 표: 직업·몬스터 이름, lo·mid 파일, 동작', () => {
  for (const id of Object.keys(RIGGED)) {
    assert.ok(id in CLS || id in MD, `게임에 없는 이름: ${id}`);
    for (const q of ['lo', 'mid']) {
      const f = `public/lab/3d/${id}_${q}.glb`; assert.ok(existsSync(f), `파일 없음: ${f}`);
      const c = clips(f); for (const a of ['idle', 'walk', 'atk', 'hit', 'die']) assert.ok(c.includes(a), `${f} 에 ${a} 동작 없음`);
      if (id in CLS && CLS[id as keyof typeof CLS].proj) assert.ok(c.includes('cast'), `${f}: 활·마법 직업은 cast 동작 필요`);
    }
  }
  assert.equal(modelOf('없는것', 'dknight'), 'dknight');
});

test('소품 표(STILL) 파일이 있음', () => {
  for (const [id, d] of Object.entries(STILL)) assert.ok(existsSync(`public/${d.url}`), `파일 없음: ${id} ${d.url}`);
});

test('hookup.sh 가 줄을 더할 자리가 있음', () => {
  for (const f of ['src/render3d/models3d.ts', 'src/render3d/assets3d.ts']) assert.ok(readFileSync(f, 'utf8').includes('// hookup: 여기 위에 추가'), f);
});
