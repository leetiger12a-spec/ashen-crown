// 175 지하던전 지도: 층마다 길·문·숨은 방·함정이 서로 막히지 않음
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import * as M from '../../src/world/map.ts';
import { DEPTHS, DEPTH_ROWS, DEPTH_ZONE, shut, peril, hole } from '../../src/world/depths.ts';
import { DEPTH } from '../../src/data/balance.ts';
import { AURA } from '../../src/data/aura.ts';
import { MD, IT } from '../../src/data/defs.ts';
const W = M.W, id = (x: number, y: number) => Math.floor(y) * W + Math.floor(x);
/** 시작에서 걸어 닿는 칸. gate/sec 를 열린 것으로 칠지 */
function flood(F: (typeof DEPTHS)[number], gate: boolean, sec: boolean) {
  const free = new Set<number>([...(gate ? F.gate : []), ...(sec ? F.secret : [])].map(p => id(p.x, p.y))), seen = new Set<number>([id(F.start.x, F.start.y)]), q = [...seen];
  while (q.length) { const k = q.pop()!; for (const d of [1, -1, W, -W]) { const n = k + d, y = Math.floor(n / W); if (seen.has(n) || y < F.y0 || y >= F.y0 + DEPTH_ROWS) continue; if (free.has(n)) { const s = shut[n]; shut[n] = 0; const b = M.blocked(n % W, y); shut[n] = s; if (b) continue; } else if (M.blocked(n % W, y)) continue; seen.add(n); q.push(n); } } return seen;
}
const by = (s: Set<number>, p: { x: number; y: number }) => [0, 1, -1, W, -W, W + 1].some(d => s.has(id(p.x, p.y) + d));
test('층마다: 문이 잠기면 내려가는 계단에 못 가고 열면 감, 숨은 상자는 벽을 부숴야 감', () => {
  assert.equal(DEPTHS.length, 7); for (const F of DEPTHS) { const shutAll = flood(F, false, false), open = flood(F, true, false), all = flood(F, true, true), n = F.name;
    assert.equal(M.zoneAt(F.start.x, F.start.y), DEPTH_ZONE + F.n - 1, n); assert.ok(shutAll.has(id(F.elite.x, F.elite.y)), `${n} 열쇠지기는 문 앞쪽`); assert.ok(!by(shutAll, F.down), `${n} 문이 막음`); assert.ok(by(open, F.down), `${n} 계단`); assert.ok(by(shutAll, F.up), `${n} 올라가는 계단`);
    assert.ok(!by(open, F.chest), `${n} 상자는 숨음`); assert.ok(by(all, F.chest), `${n} 상자 길`); assert.ok(F.gate.length && F.secret.length && F.braz.length >= 2, n);
    for (const b of F.braz) assert.ok(by(open, b), `${n} 횃대`); for (const m of F.mobs) assert.ok(shutAll.has(id(m.x, m.y)) || open.has(id(m.x, m.y)), `${n} ${m.k} 벽 속`); }
});
test('함정은 바닥 위에만, 무너지는 칸 밑은 아래층이 있음, 계단 구멍은 늘 막힘', () => {
  for (const F of DEPTHS) { const all = flood(F, true, true); for (const p of [...F.spikes, ...F.pits, ...F.vents, ...F.trig]) assert.ok(all.has(id(p.x, p.y)), `${F.name} 함정 ${p.x},${p.y}`); for (const p of F.spikes) assert.equal(peril[id(p.x, p.y)], 1); for (const p of F.pits) { assert.equal(peril[id(p.x, p.y)], 2); assert.ok(hole[id(p.x, p.y)]); assert.ok(DEPTHS[F.n], `${F.name}: 떨어질 아래층`); } for (const p of F.well) assert.ok(M.blocked(p.x, p.y)); assert.ok(!peril[id(F.start.x, F.start.y)], '시작 칸은 안전'); assert.equal(!!F.trig.length, !!DEPTH.trig[F.n - 1], `${F.name} 터지는 것`); assert.equal(!!F.boss, !!DEPTH.boss[F.n - 1], `${F.name} 보스`); if (F.boss) { const shutAll = flood(F, false, false), open = flood(F, true, false); assert.ok(open.has(id(F.boss.x, F.boss.y)) && !shutAll.has(id(F.boss.x, F.boss.y)), `${F.name} 보스는 문 뒤`); const b = DEPTH.boss[F.n - 1]; assert.ok(MD[b.key]?.boss && MD[b.mini] && AURA[b.mk]); } }
});
test('층 몬스터는 모두 이름과 원본이 있고, 유물·바꿀 물건은 아이콘과 바닥 그림이 있음', () => {
  for (const F of DEPTHS) for (const m of F.mobs) { assert.ok(MD[m.k], m.k); assert.ok(DEPTH.look[`${F.n - 1}:${m.k}`], `${F.n - 1}:${m.k}`); }
  for (const k of ['sshard', 'dkey', ...DEPTH.relic]) { assert.ok(IT[k], k); assert.ok(existsSync(`src/assets/icons/${k}.webp`) && existsSync(`src/assets/loot/${k}.webp`), k); } for (const s of DEPTH.swap) { assert.ok(IT[s.id]); for (const [k] of s.c) assert.ok(IT[k]); }
});
test('맨 아래층은 계단 구멍 없이 지상으로 나가는 문이 있음', () => {
  const F = DEPTHS[DEPTHS.length - 1]; assert.equal(F.well.length, 0); for (const G of DEPTHS.slice(0, -1)) assert.ok(G.well.length); const p = M.portals.find(q => q.x === F.down.x && q.y === F.down.y); assert.ok(p && p.to.y < 80 && !M.blocked(Math.floor(p.to.x), Math.floor(p.to.y)));
});
