// 12-12 3D 빈 곳 채우기: 장비 색(갑옷·무기), 궁수 칼·활 강화 빛, 첫 로딩 모델 그림 줄이기
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tintVals, satOf, ARM_TINT, WEP_TINT } from '../../src/render3d/tint3d.ts';
import { IT } from '../../src/data/defs.ts';

test('갑옷 색: 갑옷이 있으면 섞고 없으면 그대로, 무기 색은 진한 무기만', () => {
  assert.equal(tintVals().armK, 0);
  assert.equal(tintVals(IT.leather.col).armK, ARM_TINT.k);
  for (const id of ['dagger', 'sword', 'great']) assert.equal(tintVals(undefined, IT[id].col).wepK, 0, id);   // 쇠 색 칼은 원래 그림
  for (const id of ['ember', 'tide', 'ignw']) assert.equal(tintVals(undefined, IT[id].col).wepK, WEP_TINT.k, id);
  assert.ok(satOf('#ffffff') === 0 && satOf('#ff0000') === 1);
});

test('궁수 강화 빛: 쥔 칼·활에 빛을 붙이고 주인공 빛(bl)으로 씀', () => {
  const mx = readFileSync('src/render3d/mx3d.ts', 'utf8'), sc = readFileSync('src/render3d/scene3d.ts', 'utf8');
  assert.match(mx, /return \{ o, tip: .*, gl, bm \};/);
  assert.match(mx, /g, gl, wm, face:/);
  assert.match(sc, /u\.bl = u\.bow\?\.gl \?\? u\.held\?\.gl/);
  assert.match(sc, /me\.ht = heroTint\(this\.me\.o\)/);
});

/** WebP 가로·세로(VP8·VP8L·VP8X) */
function webpSize(b: Buffer): [number, number] {
  const f = b.toString('ascii', 12, 16);
  if (f === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (f === 'VP8L') { const v = b.readUInt32LE(21); return [1 + (v & 0x3fff), 1 + ((v >> 14) & 0x3fff)]; }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}
test('첫 로딩: 기본 화질(_lo) 모델 그림은 1024 이하, _mid 는 원래 크기', () => {
  for (const n of ['knight_lo', 'dknight_lo', 'archer_lo', 'knight_mid']) {
    const b = readFileSync(`public/lab/3d/${n}.glb`), l = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + l).toString()), bin = b.subarray(20 + l + 8);
    for (const im of j.images) {
      const v = j.bufferViews[im.bufferView], [w, h] = webpSize(bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength));
      if (n.endsWith('_lo')) assert.ok(w <= 1024 && h <= 1024, `${n} ${w}x${h}`); else assert.ok(w > 1024, `${n} ${w}`);
    }
  }
});
