import '../sim/tshook.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), D = await import('../../src/data/side.ts'), X = await import('../../src/game/side.ts'), { MD, ZN, IT } = await import('../../src/data/defs.ts'), { folk } = await import('../../src/world/map.ts');
// 288 마을 사람 곁가지 이야기
G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P;
test('아홉 사람 세 장씩: 사람·지역·보스가 모두 있고, 그 레벨에 할 수 있는 일이며, 뒤 장일수록 높은 레벨', () => {
  assert.deepEqual(D.SIDE.map(s => s.who).sort(), folk.map(f => f.n).sort()); assert.equal(new Set(D.SIDE.map(s => s.id)).size, 9); assert.equal(D.SIDE_MAX, 27);
  for (const s of D.SIDE) for (const [i, c] of s.ch.entries()) {
    const at = `${s.who} ${i + 1}`; assert.ok(c.ask.length && c.end.length && s.later.length, at); for (const x of [...c.ask, ...c.end, ...s.later]) assert.ok(x.length <= 70, `${at} ${x.length}자`); if (i) assert.ok(c.lv >= s.ch[i - 1].lv, at);
    if (c.g.k === 'zone') { const z = c.g.z, L = Object.values(MD).filter(d => d.z === z && !d.boss).map(d => d.lv); assert.ok(L.length && ZN[z], at); const lo = z >= 60 ? 0 : Math.min(...L); assert.ok(lo <= c.lv + 6, `${at} ${ZN[z]} Lv ${lo} > ${c.lv}`); assert.ok(c.g.c >= 15 && c.g.c <= 60); }
    if (c.g.k === 'boss') assert.ok(MD[c.g.t].boss && MD[c.g.t].lv <= c.lv, at); if (c.g.k === 'talk') assert.ok(folk.some(f => f.n === (c.g as { t: string }).t), at); if (c.after) assert.ok(D.SIDE.some(q => q.id === c.after));
  }
  for (const r of D.SIDE_REW) for (const k of Object.keys(r.items)) assert.ok(IT[k], k); assert.ok(D.SIDE.some(s => s.ch.some(c => c.lv >= 500)) && D.SIDE.some(s => s.ch[0].lv <= 5), '처음부터 끝까지');
});
test('이야기 진행: 듣기 → 그 뒤에 잡은 것만 셈 → 받기 → 다음 장. 전하기와 앞 이야기 조건', () => {
  P.lv = 2; P.side = {}; assert.equal(X.sideOf('파머 한나')!.st, 'wait'); P.lv = 700; P.dex.rat = 100; assert.equal(X.sideMark('파머 한나'), '!'); assert.ok(!X.sideTake('파머 한나')); assert.ok(X.sideStart('파머 한나')); assert.equal(X.sideOf('파머 한나')!.n, 0, '전에 잡은 것은 안 셈');
  P.dex.rat += 10; assert.equal(X.sideOf('파머 한나')!.st, 'on'); P.dex.jelly = (P.dex.jelly || 0) + 5; assert.equal(X.sideMark('파머 한나'), '?'); const g = P.gold, s = P.inv.sshard || 0; assert.ok(X.sideTake('파머 한나')); assert.ok(P.gold > g && P.inv.sshard === s + 3); assert.equal(X.sideOf('파머 한나')!.i, 1); assert.ok(!X.sideTake('파머 한나'));
  P.side.celine = [2, 0, 0]; assert.equal(X.sideOf('스토어키퍼 오스윈')!.st, 'new'); assert.ok(X.sideStart('셀린')); assert.equal(X.sideMark('셀린'), ''); assert.equal(X.sideMark('스토어키퍼 오스윈'), '!'); assert.equal(X.errandFor('스토어키퍼 오스윈')!.id, 'celine'); X.errandDone('스토어키퍼 오스윈'); assert.equal(X.errandFor('스토어키퍼 오스윈'), null); assert.equal(X.sideMark('셀린'), '?');
  P.side.oswin = [1, 0, 0]; assert.equal(X.sideOf('스토어키퍼 오스윈')!.st, 'wait'); assert.match(X.sideOf('스토어키퍼 오스윈')!.why, /물에 띄운 편지/); X.sideTake('셀린'); assert.equal(X.sideOf('스토어키퍼 오스윈')!.st, 'new'); assert.ok(X.sideLater('셀린').length >= 2);
  assert.equal(X.sideDone(), 1 + 3 + 1);
});
test('보스 이야기는 실제로 쓰러뜨려야 넘어가고, 저장본이 깨져 있어도 고쳐 읽음', () => {
  P.side = { faye: [0, 0, 0] }; X.sideStart('빌리저 페이'); const m = S.mons.find((q: any) => q.key === 'ignar' && !q.inst); m.dead = false; m.hp = 1; m.st = 'chase'; P.x = m.x; P.y = m.y + 1; P.hp = 1e9; P.tgt = m; S.killMon?.(m); for (let i = 0; i < 80 && !m.dead; i++) { P.hp = 1e9; S.attackNearest(); S.update(.05); } assert.ok(m.dead); assert.equal(X.sideOf('빌리저 페이')!.st, 'ok');
  assert.deepEqual(D.fixSide({ hanna: [9, 1, 5], kyle: 'x', bron: [1, 1, -4], zzz: [1, 0, 0] }), { hanna: [3, 0, 5], bron: [1, 1, 0] }); assert.deepEqual(D.fixSide(undefined), {});
});
