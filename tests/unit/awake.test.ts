// 203 화면 켜 두기: 가짜 wakeLock 으로 요청·재요청·끄기·실패
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Awake, awakeWord, AWAKE_KEY, type Lock } from '../../src/game/awake.ts';

const tick = () => new Promise(r => setTimeout(r, 0));
function rig(init: Record<string, string> = {}) {
  const w = { hidden: false, t: 0, n: 0, live: 0, bad: false, none: false, hold: null as null | (() => void)[], store: { ...init } as Record<string, string>, last: null as null | (() => void) };
  const make = (): Lock => { let f = () => { }; const l: Lock = { released: false, addEventListener: (_k, g) => { f = g; }, release: async () => { if (l.released) return; l.released = true; w.live--; f(); } }; w.live++; w.last = () => void l.release(); return l; };
  const a = new Awake({ api: () => w.none ? undefined : { request: async () => { w.n++; if (w.hold) await new Promise<void>(r => w.hold!.push(r)); if (w.bad || w.hidden) throw new Error('NotAllowedError'); return make(); } }, hidden: () => w.hidden, now: () => w.t, ls: { getItem: k => w.store[k] ?? null, setItem: (k, v) => { w.store[k] = v; } } });
  return { w, a };
}
test('203 처음부터 켜져 있고, 켜진 뒤에는 여러 번 불러도 한 번만 요청', async () => {
  const { w, a } = rig(); assert.equal(a.on, true); await a.want(); assert.equal(a.state, 'on'); await a.want(); await a.want(); assert.equal(w.n, 1); assert.equal(w.live, 1);
});
test('203 다른 앱에 다녀오면 다시 켬. 가려진 동안에는 요청하지 않음', async () => {
  const { w, a } = rig(); await a.want(); w.hidden = true; w.last!(); assert.equal(a.state, 'wait'); await a.want(); assert.equal(w.n, 1); w.hidden = false; await a.want(); assert.equal(a.state, 'on'); assert.equal(w.n, 2); assert.equal(w.live, 1);
});
test('203 실패하면 오류 없이 두고, 절전 모드가 풀리면 다음 번에 켬', async () => {
  const { w, a } = rig(); w.bad = true; await a.want(); assert.equal(a.state, 'fail'); assert.ok(awakeWord(a.state)); await a.want(); assert.equal(w.n, 2); w.bad = false; await a.want(); assert.equal(a.state, 'on'); assert.equal(awakeWord(a.state), '');
});
test('203 지원하지 않는 브라우저: 오류 없이 한마디만', async () => { const { w, a } = rig(); w.none = true; await a.want(); await a.want(); assert.equal(a.state, 'no'); a.toggle(); a.toggle(); await tick(); assert.equal(a.state, 'no'); });
test('203 끄면 바로 풀고 기억하며, 켜기 전에는 요청하지 않음', async () => {
  const { w, a } = rig(); await a.want(); a.toggle(); await tick(); assert.equal(w.live, 0); assert.equal(a.state, 'off'); assert.equal(w.store[AWAKE_KEY], '0'); await a.want(); assert.equal(w.n, 1);
  const b = rig(w.store); assert.equal(b.a.on, false); await b.a.want(); assert.equal(b.w.n, 0); b.a.toggle(); await tick(); assert.equal(b.a.state, 'on'); assert.equal(b.w.store[AWAKE_KEY], '1');
});
test('203 기다리는 사이에 끄면 늦게 온 것도 풀고, 답이 없으면 10초 뒤 다시 요청해도 하나만 남음', async () => {
  const { w, a } = rig(); w.hold = []; const p = a.want(); a.toggle(); w.hold[0](); await p; await tick(); assert.equal(w.live, 0); assert.equal(a.state, 'off');
  const r = rig(); r.w.hold = []; const p1 = r.a.want(); void r.a.want(); await tick(); assert.equal(r.w.n, 1); r.w.t = 10001; const p2 = r.a.want(); await tick(); assert.equal(r.w.n, 2); r.w.hold.forEach(f => f()); await p1; await p2; await tick(); assert.equal(r.w.live, 1); assert.equal(r.a.state, 'on');
});
