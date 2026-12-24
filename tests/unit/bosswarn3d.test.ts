// 보스 공격 예고(3D v139): 기운마다 다르고, 알림 원은 늘 다치는 크기, 터진 뒤 모두 사라짐
import { test } from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three'; import { readFileSync } from 'node:fs';
import { AURA } from '../../src/render3d/bossfx3d.ts'; import { warnIn, warnOut } from '../../src/render3d/bosswarn3d.ts'; import { Shapes } from '../../src/render3d/fxshape3d.ts';
test('모든 보스: 알림 원이 먼저 다치는 크기로 그려지고, 여럿이 겹쳐도 칸이 넘치지 않음', () => {
  for (const key of Object.keys(AURA)) for (const [N, r, t] of [[7, 1.25, 1.8], [1, 3, 2.2]] as const) {
    const S = new Shapes(new THREE.Scene()), D: unknown[][] = [], disk = S.disk.bind(S); S.disk = (...a: Parameters<Shapes['disk']>) => { D.push(a); disk(...a); }; for (let i = 0; i < N; i++) warnIn(S, key, 0x80a0ff, i * 2, 0, r, t); assert.deepEqual(D[0], ['warn', 0, 0, 0x80a0ff, 0, r, t, 1]); assert.equal(D.filter(d => d[0] === 'warn').length, N);
    assert.ok(S.live() > N * 4, key); assert.ok(S.live() < 420, `${key} 차오름 ${S.live()}`); S.update(t); for (let i = 0; i < N; i++) warnOut(S, key, 0x80a0ff, i * 2, 0, r); assert.ok(S.live() < 900, `${key} 터짐 ${S.live()}`); S.update(5); assert.equal(S.live(), 0, key);
  }
});
test('보스가 아닌 알림은 원만, 게임 규칙 파일이 보스 이름을 넘겨줌', () => {
  const S = new Shapes(new THREE.Scene()); warnIn(S, '', 0xffffff, 0, 0, 1, 1); assert.equal(S.live(), 1); warnOut(S, '', 0xffffff, 0, 0, 1); assert.equal(S.live(), 1);
  const s = readFileSync('src/game/state.ts', 'utf8'); assert.equal(s.match(/c, mk: m\.key \}\); fx\.push\(\{ k: 'warn'/g)?.length, 3); assert.equal(s.match(/mk: h\.mk, r: h\.r/g)?.length, 2);
});
