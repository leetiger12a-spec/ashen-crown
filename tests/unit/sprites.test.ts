import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dir8, sheetCol, COL, heroDir, heroCol, wepLayer, tileAt, TILE, MAX_TEX } from '../../src/render/dir.ts';

test('dir8: 월드 이동 → 화면 8방향', () => {
  assert.equal(dir8(1, 1, 5), 0);    // 화면 아래
  assert.equal(dir8(1, -1, 5), 2);   // 화면 오른쪽
  assert.equal(dir8(-1, -1, 5), 4);  // 화면 위
  assert.equal(dir8(-1, 1, 5), 6);   // 화면 왼쪽
  assert.equal(dir8(1, 0, 5), 1);    // 오른쪽 아래
  assert.equal(dir8(0, 0, 5), 5);    // 정지면 이전 방향 유지
});

test('sheetCol: 상태별 열', () => {
  const m = { dead: false, die: 0, atkA: 0, hit: 0, anim: 0 };
  assert.equal(sheetCol(m, false), COL.idle);
  assert.equal(sheetCol({ ...m, anim: .2 }, true), COL.walk + 1);
  assert.equal(sheetCol({ ...m, atkA: .25 }, true), COL.atk);
  assert.equal(sheetCol({ ...m, atkA: .1 }, true), COL.atk + 1);
  assert.equal(sheetCol({ ...m, hit: .1 }, false), COL.hit);
  assert.equal(sheetCol({ ...m, dead: true, die: .9 }, false), COL.die + 2);
  for (let a = 0; a < 3; a += .01) assert.ok(sheetCol({ ...m, anim: a }, true) < 14);
});

test('주인공 시트: 방향 변환·열·무기 겹', () => {
  // dirOf 0=동(화면 오른쪽) → dir8 2, 2=화면 아래 → 0, 6=위 → 4, 4=왼쪽 → 6
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map(heroDir), [2, 1, 0, 7, 6, 5, 4, 3]);
  assert.equal(heroCol(0, false, 0, 0), 0); assert.equal(heroCol(0, true, .585, 0), 8 - 4);
  assert.equal(heroCol(.35, false, 0, 0), 8); assert.equal(heroCol(.001, false, 0, 0), 11);
  // 시전: 22열 시트만(6칸 × 0.1초), 사망 다음·공격보다 먼저. 16열 시트는 시전 무시(공격 칸)
  assert.equal(heroCol(.3, false, 0, 0, 0, 0, 22, .6), 16); assert.equal(heroCol(.3, false, 0, 0, 0, 0, 22, .35), 18); assert.equal(heroCol(0, false, 0, 0, 0, 0, 22, .01), 21);
  assert.equal(heroCol(.35, false, 0, 0, 0, 0, 40, 0, 16, 12, 28, 12), 28); assert.equal(heroCol(.001, false, 0, 0, 0, 0, 40, 0, 16, 12, 28, 12), 39); assert.equal(heroCol(0, true, .585, 0, 0, 0, 40, 0, 16, 12, 28, 12), 16 + 1); assert.equal(heroCol(0, false, 0, 0, 0, 2, 40, 0, 16, 12, 28, 12), 13 + 2);   // 3D 기사: 기본 12 + x 4 + 걷기 12 + 공격 12
  assert.equal(heroCol(.35, false, 0, 0, 0, 0, 16, .6), 8);
  // 3D 궁수·마법사: 기본 12 + x 4 + c 6 + m 16 = 38열, m 은 22부터 (시전 16-21 은 그대로)
  assert.equal(heroCol(.3, false, 0, 0, 0, 0, 46, .6, 22, 12, 34, 12), 16); assert.equal(heroCol(.35, false, 0, 0, 0, 0, 46, 0, 22, 12, 34, 12), 34); assert.equal(heroCol(0, true, .585, 0, 0, 0, 46, 0, 22, 12, 34, 12), 23); assert.equal(heroCol(0, false, 0, 0, 0, 2, 46, 0, 22, 12, 34, 12), 15); assert.equal(heroCol(0, false, 0, 0, .2, 0, 46, 0, 22, 12, 34, 12), 12);
  const ly = { w0: 1, w1: 1, w2: 1, w3: 1 };
  assert.equal(wepLayer({ cls: 'knight', wlen: 1 }, ly), null); assert.equal(wepLayer({ cls: 'knight', wlen: 18 }, ly), 'w0');
  assert.equal(wepLayer({ cls: 'knight', wlen: 34 }, ly), 'w3'); assert.equal(wepLayer({ cls: 'mage', wlen: 26 }, { w0: 1 }), 'w0');
});

// 원근(크기) 기준: 해골·근위병은 주인공과 같은 px/단위 (06-graphics 17-3). 나머지는 원작 대비 키 비율로 정함(stylesim, 2026-12-07)
test('해골·근위병 크기 = 주인공 기준(±3%)', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../../src/render/sprites.ts', import.meta.url), 'utf8');
  const hero = readFileSync(new URL('../../src/render/dir.ts', import.meta.url), 'utf8');   // 251 HERO 는 dir.ts 로 옮김
  const hs = +hero.match(/HERO = \{[^}]*scale: ([\d.]+)/)![1], heroPx = 128 / 2.9 * hs;
  for (const k of ['skel', 'dknight']) {
    const m = src.match(new RegExp(`${k}: \\{[^}]*cell: (\\d+)[^}]*scale: ([\\d.]+)(, lay)?`))!;
    const px = +m[1] / (m[3] ? 3.7 : 2.9) * +m[2];   // lay 가 있으면 3D 시트(카메라 폭 3.7m, tools/art/k3d swapmon.py), 없으면 옛 시트(2.9m)
    assert.ok(Math.abs(px / heroPx - 1) < .03, `${k}: ${px.toFixed(1)} px/단위, 주인공 ${heroPx.toFixed(1)}`);
  }
});

test('아이템 아이콘: 금화 + 모든 아이템에 렌더 아이콘(64px)이 있고 icons.json 과 일치', async () => {
  const { IT } = await import('../../src/data/defs.ts');
  const fs = await import('node:fs');
  const ids = ['gold', ...Object.keys(IT)];
  const js = JSON.parse(fs.readFileSync('tools/art/icons.json', 'utf8'));
  assert.deepEqual(Object.keys(js).sort(), [...ids].sort());
  for (const id of ids) {
    const b = fs.readFileSync(`src/assets/icons/${id}.webp`);
    assert.equal(b.toString('ascii', 8, 12), 'WEBP', id);
  }
});

test('640 주인공 시트 조각: 이름 → 시작 방향·열, 조각 크기 4096 안', () => {
  assert.deepEqual(tileAt('mbody-r1c1'), { base: 'mbody', d0: 4, c0: 6 });
  assert.deepEqual(tileAt('aw0-r0c1'), { base: 'aw0', d0: 0, c0: 6 });
  assert.deepEqual(tileAt('xbody'), { base: 'xbody', d0: 0, c0: 0 });   // 조각 없는 한 장 시트
  assert.ok(TILE.cols * 640 <= MAX_TEX && TILE.rows * 640 <= MAX_TEX);
  assert.equal(wepLayer({ cls: 'knight', wlen: 30 }, { 'w0-r0c0': 1 }), 'w0');
});
test('근접 공격: 피해 순간(ATK.HIT)은 12칸 중 가장 낮게 내려친 칸(8)', async () => {
  const { heroCol, ATK } = await import('../../src/render/dir.ts');
  assert.equal(heroCol(ATK.T - ATK.HIT - .001, false, 0, 0, 0, 0, 40, 0, -1, 8, 16, 12, ATK.T) - 16, 8);
  assert.equal(heroCol(ATK.T - .01, false, 0, 0, 0, 0, 40, 0, -1, 8, 16, 12, ATK.T) - 16, 0);
});

test('몬스터 열 배치(Lay): 기본 14열은 예전 결과와 같고, 3D용 큰 배치도 범위 안', async () => {
  const { LAY14, layCols, MON_ATK_T } = await import('../../src/render/dir.ts');
  assert.equal(layCols(LAY14), 14);
  const m = { dead: false, die: 0, atkA: 0, hit: 0, anim: 0 };
  const old = (x: typeof m, mov: boolean) => x.dead ? 11 + Math.min(2, Math.floor(x.die * 6)) : x.atkA > 0 ? (x.atkA > .15 ? 8 : 9) : x.hit > 0 ? 10 : mov ? 4 + Math.floor(x.anim * 8) % 4 : Math.floor(x.anim * 3) % 4;
  for (let a = 0; a < 3; a += .013) for (const mov of [true, false]) assert.equal(sheetCol({ ...m, anim: a }, mov), old({ ...m, anim: a }, mov));
  for (let t = .01; t <= MON_ATK_T; t += .01) assert.equal(sheetCol({ ...m, atkA: t }, false), old({ ...m, atkA: t }, false));
  for (let d = 0; d < 2; d += .01) assert.equal(sheetCol({ ...m, dead: true, die: d }, false), old({ ...m, dead: true, die: d }, false));
  const L = { idle: 8, walk: 12, atk: 10, hit: 2, die: 6 }, n = layCols(L);
  const seen = new Set<number>();
  for (let a = 0; a < 3; a += .01) for (const x of [{ ...m, anim: a }, { ...m, atkA: Math.max(.001, MON_ATK_T - a / 10) }, { ...m, dead: true, die: a }, { ...m, hit: .14 - a / 25 }]) for (const mov of [true, false]) { const c = sheetCol(x, mov, L); assert.ok(c >= 0 && c < n); seen.add(c); }
  assert.equal(seen.size, n, '모든 칸이 쓰임');
});
