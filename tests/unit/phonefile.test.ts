import test from 'node:test';
import assert from 'node:assert/strict';
import { fileAhead, lookOf, PhoneFile, type Env, type FH } from '../../src/phonefile.ts';
import { encodeSave } from '../../src/game/savecode.ts';
const sv = (lv: number, ts: number, cls = 'mage') => encodeSave(JSON.stringify({ cls, lv, ts }));
function rig(file: string, mine: string, perm: 'granted' | 'prompt' = 'granted') {
  const d = { file, mine, perm: perm as 'granted' | 'prompt' | 'denied', live: true, n: 0, bad: '', stored: null as FH | null };
  const h: FH = { name: 'a.txt', getFile: async () => { if (d.bad) throw Object.assign(new Error(), { name: d.bad }); return { text: async () => d.file }; }, createWritable: async () => { let t = ''; return { write: async x => { t = x; }, close: async () => { d.file = t; d.n++; } }; }, queryPermission: async () => d.perm, requestPermission: async () => d.perm = 'granted' };
  d.stored = h; const e: Env = { can: true, okCls: c => c === 'mage' || c === 'knight', now: () => 5, store: { get: async () => d.stored, set: async x => { d.stored = x; }, del: async () => { d.stored = null; } }, live: () => d.live, mine: () => d.mine };
  return { d, h, p: new PhoneFile(e) };
}
test('214 켤 때: 파일이 뒤처졌으면 이어서 적고, 더 나아갔거나 다른 직업이면 덮지 않고 물어봄', async () => {
  let r = rig(sv(8, 1000), sv(9, 5000)); await r.p.start(r.d.mine); assert.equal(r.p.st, 'on'); assert.equal(lookOf(r.d.file)!.lv, 9);
  for (const f of [sv(10, 1000), sv(9, 9000), sv(3, 1000, 'knight')]) { r = rig(f, sv(9, 5000)); await r.p.start(r.d.mine); assert.equal(r.p.st, 'clash'); await r.p.save(); assert.equal(r.d.file, f); assert.equal(r.d.n, 0); }
  r = rig(sv(40, 1000), sv(1, 9000)); await r.p.start(''); assert.equal(r.p.st, 'clash', '브라우저 저장이 지워진 뒤'); assert.equal(fileAhead(lookOf(sv(1, 1))!, null), true);
});
test('214 하는 중: 다른 브라우저가 파일을 바꾸면 멈추고, 지금 것을 고르면 다시 적음. 막힌 창은 안 적음', async () => {
  const { d, p } = rig('', sv(9, 5000)); await p.start(d.mine); assert.equal(d.n, 1); await p.save(); assert.equal(d.n, 1, '같으면 안 적음');
  d.mine = sv(9, 6000); d.live = false; await p.save(); assert.equal(d.n, 1); d.live = true; await p.save(); assert.equal(d.n, 2);
  d.file = sv(12, 7000); d.mine = sv(9, 8000); await p.save(); assert.equal(p.st, 'clash'); assert.equal(p.other!.lv, 12); await p.keepMine(); assert.equal(p.st, 'on'); assert.equal(lookOf(d.file)!.lv, 9);
});
test('214 허용·다른 파일·없어진 파일·잇기·끊기', async () => {
  let r = rig(sv(8, 1), sv(9, 5000), 'prompt'); await r.p.start(r.d.mine); assert.equal(r.p.st, 'ask'); await r.p.save(); assert.equal(r.d.n, 0); await r.p.resume(); assert.equal(r.p.st, 'on'); assert.equal(r.d.n, 1);
  r = rig('장보기 목록', sv(9, 5000)); await r.p.start(''); assert.equal(r.p.st, 'err'); assert.equal(r.d.file, '장보기 목록', '남의 글 파일을 덮지 않음');
  r = rig('', sv(9, 5000)); await r.p.start(''); r.d.bad = 'NotFoundError'; await r.p.save(); assert.equal(r.p.st, 'err');
  r = rig(sv(2, 1), sv(9, 5000)); await r.p.link(r.h); assert.equal(r.p.st, 'clash', '손으로 이을 때는 늘 물어봄'); await r.p.unlink(); assert.equal(r.p.st, 'off'); assert.equal(r.d.stored, null);
  const n = new PhoneFile({ can: false } as Env); await n.start(''); assert.equal(n.st, 'no');
});
