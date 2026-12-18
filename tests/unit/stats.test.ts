// 능력치 함수 단위 테스트: calcStats 를 설계서 공식을 그대로 옮긴 독립 구현과 비교하고, 세트 표를 숫자로 고정한다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcStats, setBonusOf, gearCompare, gearNums, gearValue, type Gear } from '../../src/data/stats.ts';
import { IT } from '../../src/data/defs.ts';
import { COLS, GRADE, CLS, SETS, SK, ACH, achTier } from '../../src/data/content.ts';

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

test('컬렉션 인덱스는 추가만 한다 (0~13 이름·요구 장비 고정: 저장본 P.col 보호)', () => {
  const FIXED = COLS_FIXED;
  assert.ok(COLS.length >= FIXED.length);
  FIXED.forEach((f, i) => assert.equal(`${COLS[i].n}|${COLS[i].req.map(r => r.join(':')).join(',')}`, f, `컬렉션 ${i}`));
});

// 2026-12-06 시점 컬렉션 0~13 (이름|요구 장비:등급). 바꾸면 기존 저장본의 등록 기록이 다른 컬렉션으로 옮겨진다
const COLS_FIXED: string[] = ["견습 기사의 첫걸음|dagger:0,leather:0","손때 묻은 무장|dagger:1,leather:1","기사단의 표식|sword:0,chain:0","푸른 광채|sword:2","강철 성벽|chain:2,plate:1","은빛 맹세|great:1","영웅의 증표|sword:3,chain:3","잿불의 계승자|ember:0","전설의 시작|great:4","기사단의 인장|ring1:0,neck1:0","은빛의 맹세|ring2:1,neck2:1","잿불의 갑주|ashen:0","불씨를 품은 손|ring3:0,neck3:0","전설의 장신구|ring2:4"];

test('37 직업 스킬 id 는 직업 안에서 겹치지 않는다(겹치면 useSkill 이 앞의 것을 씀 — 군주 banner 사고)', () => {
  const seen = new Set<string>();
  for (const s of SK) { const k = `${s.cls}:${s.id}`; assert.ok(!seen.has(k), `중복 ${k}`); seen.add(k); }
});

test('40 장비 비교: 착용 대비 수치 차이와 ▲▼ 판정', () => {
  const w = (id: string, e: number, g = 0): Gear => ({ id, e, g } as Gear);
  const cur = w('stormb', 5), better = w('stormb', 8), worse = w('stormb', 2);
  const d = gearNums(better).atk - gearNums(cur).atk;
  assert.equal(d, 6, '+3강 = 공격 +6');
  assert.match(gearCompare(better, cur), /▲ 착용 대비 공격 \+6/);
  assert.match(gearCompare(worse, cur), /▼ 착용 대비 공격 -6/);
  assert.match(gearCompare(cur, cur), /= 착용 대비 같음/);
  assert.match(gearCompare(better, null), /▲/, '빈 칸이면 무조건 좋음');
});

test('102 업적 분류: 모든 업적이 성장·사냥·콘텐츠·수집 중 하나', async () => {
  const { ACH, ACH_CATS, achCat } = await import('../../src/data/content.ts');
  const ids = ACH_CATS.map(c => c[0]).filter(c => c !== 'all');
  for (const a of ACH) assert.ok(ids.includes(achCat(a)), a.id);
  for (const c of ids) assert.ok(ACH.some(a => achCat(a) === c), c);
});

test('42 업적 단계: 칭호와 누적 보너스, 마지막 칭호까지 업적 수가 충분', () => {
  assert.equal(achTier(4).t, ''); assert.equal(achTier(5).t, '풋내기 모험가'); assert.equal(achTier(5).next?.c, 10);
  const all = achTier(ACH.length);
  assert.equal(all.t, '첫 씨앗의 계승자', `업적 ${ACH.length}개면 마지막 칭호`);
  assert.deepEqual([all.atk, all.def, all.hp].map(v => +v.toFixed(3)), [.03, .03, .03]); assert.equal(all.next, undefined);
});

test('51 Lv 110 직업 패시브: 109는 그대로, 110부터 직업별 배율', () => {
  const eq = { wep: { id: 'sunb', e: 5, g: 2 }, arm: { id: 'dawnp', e: 5, g: 2 } };   // 세트가 안 맞게(sun 무기 + dawn 갑옷)
  const r = (lv: number, c: keyof typeof CLS) => calcStats(lv, c, eq, []);
  const base = (c: keyof typeof CLS) => { const k = CLS[c], m = GRADE[2].m;
    return { atk: (6 + 110 * 2.2 + IT.sunb.atk! * m + 10) * k.atk, def: (110 * .6 + IT.dawnp.def! * m + 7.5) * k.def, hp: Math.round((80 + 110 * 22) * k.hp) }; };
  assert.deepEqual(r(109, 'knight').hp, Math.round((80 + 109 * 22) * CLS.knight.hp), '109 패시브 없음');
  const k = base('knight'), a = base('archer'), m = base('mage'), l = base('lord');
  assert.equal(r(110, 'knight').hp, Math.round(k.hp * 1.1)); assert.equal(r(110, 'knight').atk, k.atk);
  assert.ok(Math.abs(r(110, 'archer').atk - a.atk * 1.06) < 1e-9); assert.ok(Math.abs(r(110, 'mage').def - m.def * 1.15) < 1e-9);
  assert.ok(Math.abs(r(110, 'lord').atk - l.atk * 1.03) < 1e-9 && Math.abs(r(110, 'lord').def - l.def * 1.05) < 1e-9);
});

test('52 장신구 강화: 반지 공격·목걸이 방어·체력이 단계당 +8%', () => {
  const r0 = { id: 'ring14', e: 0, g: 2 }, n0 = { id: 'neck14', e: 0, g: 2 };
  const a = calcStats(50, 'knight', { ring: r0, neck: n0 }, []), b = calcStats(50, 'knight', { ring: { ...r0, e: 5 }, neck: { ...n0, e: 5 } }, []);
  const m = GRADE[2].m, k = CLS.knight;
  assert.ok(Math.abs((b.atk - a.atk) - (IT.ring14.atk || 0) * m * .4 * k.atk) < 1e-9, '반지 공격 +40%');
  assert.ok(Math.abs((b.def - a.def) - (IT.neck14.def || 0) * m * .4 * k.def) < 1e-9, '목걸이 방어 +40%');
  assert.ok(gearValue({ ...r0, e: 3 }) > gearValue(r0), '강화한 반지가 더 높게 평가');
});
