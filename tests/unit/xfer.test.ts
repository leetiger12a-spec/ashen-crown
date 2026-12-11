import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const SRC = readFileSync('tools/art/k3d/xfer.sh', 'utf8');

test('xfer.sh: 기록(line) 값에 공백이 있어도 멈추지 않음', () => {
  for (const l of SRC.split('\n').filter(s => /\bline id=/.test(s))) {
    const call = l.slice(l.indexOf('line id='), l.indexOf('>>'));
    assert.doesNotMatch(call, /=\$/, `따옴표 없는 값: ${call}`);
  }
  const fn = SRC.split('\n').find(s => s.startsWith('line() {'))!;
  const out = execFileSync('bash', ['-c', `${fn}\nline id=a concept="x y" note="p q"`], { encoding: 'utf8' });
  const d = JSON.parse(out);
  assert.equal(d.concept, 'x y');
  assert.equal(d.note, 'p q');
});
