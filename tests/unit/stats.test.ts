// 능력치 함수 단위 테스트: calcStats 를 설계서 공식을 그대로 옮긴 독립 구현과 비교하고, 세트 표를 숫자로 고정한다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcStats, setBonusOf, type Gear } from '../../src/data/stats.ts';
import { IT } from '../../src/data/defs.ts';
import { COLS, GRADE, CLS, SETS } from '../../src/data/content.ts';

// 결정적 난수(매번 같은 200개)
let seed = 12345;
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)];
const ids = (k: string) => Object.keys(IT).filter(id => IT[id].k === k);
const gear = (k: string, enchant: boolean): Gear | null => rnd() < .15 ? null : { id: pick(ids(k)), e: enchant ? Math.floor(rnd() * 10) : 0, g: Math.floor(rnd() * 5) };

/** 독립 구현: docs/design/02-equipment.md 의 공식 (stats.ts 를 쓰지 않음) */
function indep(lv: number, cls: keyof typeof CLS, w: Gear | null, a: Gear | null, r: Gear | null, n: Gear | null, col: string[]) {
  const k = CLS[cls], m = (x: Gear) => GRADE[x.g].m;
  let ca = 0, cd = 0, ch = 0;
  COLS.forEach((cc, i) => { if (cc.req.every((_, j) => col.includes(`${i}:${j}`))) { ca += cc.b.atk || 0; cd += cc.b.def || 0; ch += cc.b.hp || 0; } });
  let sa = 0, sd = 0, sh = 0;
  for (const s of SETS) {
    const cnt = [w, a, r, n].filter(x => x && s.pieces.includes(x.id)).length;
    const b: { atk?: number; def?: number; hp?: number } = cnt >= 4 ? s.b4 : cnt >= 2 ? s.b2 : {};
    sa += b.atk || 0; sd += b.def || 0; sh += b.hp || 0;
  }
  const atk = (6 + lv * 2.2 + (w ? IT[w.id].atk! * m(w) + w.e * 2 : 0) + (r ? IT[r.id].atk! * m(r) : 0)) * k.atk + ca + sa;
  const def = (lv * .6 + (a ? IT[a.id].def! * m(a) + a.e * 1.5 : 0) + (n ? IT[n.id].def! * m(n) : 0)) * k.def + cd + sd;
  const hp = Math.round((80 + lv * 22) * k.hp) + ch + sh + (n ? Math.round(IT[n.id].hp! * m(n)) : 0);
  return { atk, def, hp };
}

test('calcStats 가 독립 구현과 200개 조합에서 완전히 같다', () => {
  const allCol = COLS.flatMap((c, i) => c.req.map((_, j) => `${i}:${j}`));
  for (let i = 0; i < 200; i++) {
    const lv = 1 + Math.floor(rnd() * 30), cls = pick(Object.keys(CLS) as (keyof typeof CLS)[]);
    const w = gear('wep', true), a = gear('arm', true), r = gear('ring', false), n = gear('neck', false);
    const col = allCol.filter(() => rnd() < .5);
    const got = calcStats(lv, cls, { wep: w, arm: a, ring: r, neck: n }, col), exp = indep(lv, cls, w, a, r, n, col);
    assert.deepEqual(got, exp, `조합 ${i}: ${JSON.stringify({ lv, cls, w, a, r, n })}`);
  }
});

// 3-2 세트 표 (02-equipment.md) 를 숫자로 고정
const TABLE: Record<string, { pcs: string[]; b2: number[]; b4: number[] }> = {
  guard: { pcs: ['sword', 'chain', 'ring1', 'neck1'], b2: [2, 0, 0], b4: [3, 2, 30] },
  silver: { pcs: ['great', 'plate', 'ring2', 'neck2'], b2: [3, 1, 0], b4: [4, 3, 60] },
  ashen: { pcs: ['ember', 'ashen', 'ring3', 'neck3'], b2: [6, 2, 40], b4: [12, 5, 100] },
};
for (const [id, t] of Object.entries(TABLE)) test(`세트 ${id}: 1·2·3·4개 착용 보너스가 표와 같다`, () => {
  const g = (i: number) => ({ id: t.pcs[i], e: 0, g: 0 });
  const v = (n: number) => { const b = setBonusOf({ wep: n > 0 ? g(0) : null, arm: n > 1 ? g(1) : null, ring: n > 2 ? g(2) : null, neck: n > 3 ? g(3) : null }); return [b.atk, b.def, b.hp]; };
  assert.deepEqual(v(1), [0, 0, 0]);
  assert.deepEqual(v(2), t.b2);
  assert.deepEqual(v(3), t.b2);
  assert.deepEqual(v(4), t.b4);
});

test('컬렉션 인덱스는 추가만 한다 (기존 0~13 이름 고정)', () => {
  const names = ['기사단의 인장', '은빛의 맹세', '잿불의 갑주', '불씨를 품은 손', '전설의 장신구'];
  assert.ok(COLS.length >= 14);
  names.forEach((n, i) => assert.equal(COLS[9 + i].n, n));
});
