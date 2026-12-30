// 15 설계서: 무기 무게감 → 공격 빠르기, 갑옷 무게 → 이동 빠르기 (게임 규칙)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WEP, heftOf, natSwingT, TEMPO, wepKind, wepTempo, armMove, armClass, ARM_MOVE, SHOTS, SHOT_TEMPO, shotKind, drawK, SHOT_LEAD, kindName } from '../../src/data/heft.ts';
import { BEND, BOSS_STICK, bossBow, bossStaff } from '../../src/render3d/stick3d.ts';
import { CLS } from '../../src/data/content.ts';
import { swingOf, swingTotal } from '../../src/render3d/motion3d.ts';

test('칼 종류마다 빠르기가 다름: 단검 < 세검 < 장검 < 대검, 장검은 배율 1', () => {
  assert.equal(wepTempo('sword'), 1); assert.ok(TEMPO.dagger < TEMPO.thin && TEMPO.thin < TEMPO.long && TEMPO.long < TEMPO.great);
  assert.deepEqual(['dagger', 'sword', 'great', 'starb', 'phtb', 'csmb', 'kairb', undefined].map(wepKind), ['dagger', 'long', 'great', 'thin', 'thin', 'great', 'long', 'dagger']);
});
test('레벨이 높은 칼이라고 느려지지 않음: 같은 종류면 같은 빠르기', () => { assert.equal(wepTempo('phxb'), wepTempo('sword')); assert.equal(wepTempo('csmb'), wepTempo('great')); });
test('자연 칼질 길이 공식이 동작 4토막 합과 같음', () => {
  for (const w of Object.values(WEP)) assert.ok(Math.abs(natSwingT(heftOf(w)) - swingTotal(swingOf(w))) < 1e-9);
});
test('초당 피해 유지: 주기 ×k, 한 번 피해 ×k', () => {
  const dps = (k: number) => (100 * k) / (.85 * k);
  for (const id of Object.keys(WEP)) assert.ok(Math.abs(dps(wepTempo(id)) - dps(1)) < 1e-9);
});
test('갑옷이 무거울수록 느림, 궁수·마법사는 이름처럼 가벼운 옷', () => {
  assert.ok(armMove('leather') > armMove('chain') && armMove('chain') > armMove('plate'));
  assert.equal(armMove('chain'), 1); assert.equal(armMove(undefined), ARM_MOVE[0]);
  assert.equal(armClass('plate', 'mage'), 0); assert.equal(armClass('plate', 'archer'), 1); assert.equal(armClass('plate', 'lord'), 3);
});
test('활·지팡이도 종류마다 빠르기가 다름: 짧은 활 .5초 · 활 .7초 · 긴 활 1.1초, 가벼운 지팡이 .7초 · 지팡이 1초 · 큰 지팡이 1.5초', () => {
  const sec = (c: 'archer' | 'mage', id: string) => +(CLS[c].cd * wepTempo(id, CLS[c].proj)).toFixed(2);
  assert.deepEqual(['dagger', 'great', 'sword'].map(i => sec('archer', i)), [.5, .7, 1.1]); assert.deepEqual(['dagger', 'sword', 'great'].map(i => sec('mage', i)), [.7, 1, 1.5]);
  assert.equal(kindName('csmb', 'arrow'), '긴 활'); assert.equal(wepTempo('csmb'), TEMPO.great);
  for (const c of ['arrow', 'bolt'] as const) { const ids = [...SHOTS[c].light, ...SHOTS[c].heavy]; assert.equal(new Set(ids).size, ids.length); for (const id of ids) assert.ok(WEP[id], id); assert.ok(Object.keys(WEP).some(id => shotKind(id, c) === 'mid')); }
});
test('활 빠르기는 활 모양과 맞음: 깊은 반달은 짧은 활, 길고 완만하면 긴 활', () => { for (const id in BOSS_STICK) assert.equal(shotKind(id, 'arrow'), ({ deep: 'light', long: 'heavy' } as Record<string, string>)[BEND[id]] ?? 'mid', id); });
test('지팡이 빠르기는 머리 크기와 맞음: 가벼운 것은 모두 큰 것보다 작음', () => {
  const size = (id: string) => { const a = bossStaff(id, -1, .6); let x = 0, y = 0; for (const g of [a.trim, a.gem]) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > .5) { x = Math.max(x, Math.abs(p.getX(i))); y = Math.max(y, p.getY(i) - .6); } } return x * y; }, of = (k: string) => Object.keys(BOSS_STICK).filter(id => shotKind(id, 'bolt') === k).map(size);
  assert.ok(Math.max(...of('light')) < Math.min(...of('heavy')), `${of('light').map(v => v.toFixed(3))} / ${of('heavy').map(v => v.toFixed(3))}`);
});
test('화살은 다음 쏘기 전에 나감, 무거울수록 오래 당김', () => { for (const [c, of] of [['archer', 'arrow'], ['mage', 'bolt']] as const) for (const k of Object.values(SHOT_TEMPO[of])) assert.ok(SHOT_LEAD.T * drawK(k) < CLS[c].cd * k, `${of} ${k}`); assert.ok(drawK(1.5) > drawK(1) && drawK(.7) < 1); });
import { canShape, shapeName, SHAPES, wepLook, baseId } from '../../src/data/heft.ts'; import { TRAIT, traitOf } from '../../src/data/trait.ts';
test('239 활·지팡이의 세 모양: 어느 레벨의 무기든 셋 다 되고, 빠르기·특기·이름이 갈리며, 칼에는 뜻이 없음', () => {
  const ids = Object.keys(BOSS_STICK); assert.ok(ids.length >= 27); for (const id of ids) { assert.ok(canShape(id), id); for (const p of ['arrow', 'bolt'] as const) { const K = SHAPES.map(s => shotKind(`${id}~${s}`, p)); assert.deepEqual(K, ['light', 'mid', 'heavy']); assert.equal(new Set(SHAPES.map(s => traitOf(`${id}~${s}`, p))).size, 3); assert.ok(TRAIT[traitOf(id, p)]); } for (const s of SHAPES) { assert.equal(wepKind(`${id}~${s}`), wepKind(id)); assert.equal(wepTempo(`${id}~${s}`), wepTempo(id)); } }
  assert.deepEqual([wepLook({ id: 'tide' }), wepLook({ id: 'tide', s: 'h' }), wepLook(null), baseId('tide~h')], ['tide', 'tide~h', undefined, 'tide']); assert.ok(!canShape('sword') && !canShape('none'));
  assert.deepEqual([shapeName('세르벨 타이드 보우', 'tide', 'arrow'), shapeName('세르벨 타이드 보우', 'tide~h', 'arrow'), shapeName('세르벨 타이드 스태프', 'tide~l', 'bolt'), shapeName('세르벨 타이드 소드', 'tide~h')], ['세르벨 타이드 쇼트보우', '세르벨 타이드 롱보우', '세르벨 타이드 라이트 스태프', '세르벨 타이드 소드']);
});
test('239 모양마다 크기가 뚜렷이 다름: 활 길이는 짧음 < 보통 < 긺, 지팡이 머리는 가벼움 < 보통 < 큼', () => {
  const box = (g: { attributes: { position: { count: number; getX(i: number): number; getY(i: number): number } } }, x0 = -9) => { const p = g.attributes.position; let lo = 9, hi = -9, w = 0; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < x0) continue; lo = Math.min(lo, y); hi = Math.max(hi, y); w = Math.max(w, Math.abs(p.getX(i))); } return { h: hi - lo, w, hi }; };
  for (const id in BOSS_STICK) { const B = SHAPES.map(s => { const b = bossBow(`${id}~${s}`, 1.8); return box(b.limb as never).h; }); assert.ok(B[1] > B[0] * 1.1 && B[2] > B[1] * 1.1, `${id} 활 ${B}`);
    const T = SHAPES.map(s => { const a = bossStaff(`${id}~${s}`, -.9, 1), g = box(a.gem as never, .5), t = box(a.trim as never, .5); return Math.max(g.hi, t.hi) - .5 + Math.max(g.w, t.w); }); assert.ok(T[0] < T[1] && T[1] < T[2], `${id} 지팡이 ${T}`); }
});
