// 254 함께 도전: 두 폰(일꾼 둘)이 말을 주고받으며 크루서블과 건틀릿을 함께 넘음
import test, { after } from 'node:test'; import assert from 'node:assert/strict'; import { Worker } from 'node:worker_threads'; import { once } from 'node:events';
const mk = async (id: number, lv: number, cls: string, day: number) => { const w = new Worker(new URL('../fixtures/phone.ts', import.meta.url), { workerData: { id, lv, cls, day } }); await once(w, 'message'); const o: any = { w, st: null, box: [] as unknown[], ask: async (q: object) => { w.postMessage(q); return (await once(w, 'message'))[0]; } }; return o; };
const all: any[] = []; after(async () => { await Promise.all(all.map(o => o.w.terminate())); });
const pair = async (la: number, lb: number, day = 0) => { const L = await Promise.all([mk(1, la, 'knight', day), mk(2, lb, 'archer', day)]); all.push(...L); return L; };
/** 게임 시간 sec 초를 함께 흘림(말은 한 묶음 늦게 닿음) */
const run = async (A: any, B: any, sec: number, god = true, until?: () => boolean) => { for (let t = 0; t < sec; t += .1) { const [a, b] = await Promise.all([A.ask({ t: 'step', n: 2, god, pal: B.st?.pos ?? { x: 0, y: 0, dead: false }, msgs: A.box.splice(0) }), B.ask({ t: 'step', n: 2, god, pal: A.st?.pos ?? { x: 0, y: 0, dead: false }, msgs: B.box.splice(0) })]); A.st = a; B.st = b; A.box.push(...b.msgs); B.box.push(...a.msgs); if (until?.()) return true; } return !until; };
const act = (o: any, f: string, a?: unknown) => o.ask({ t: 'do', f, a });
test('크루서블: 초대 → 함께 시작, 같은 식구·자리·체력, 체력은 사람 수만큼, 셋째 방까지 함께 넘어 저마다 기록', async () => {
  const [A, B] = await pair(300, 70, 14); await run(A, B, .4); assert.equal((await act(A, 'enter', 'trial')).r, true); assert.ok(await run(A, B, 3, true, () => !!B.st.inv)); assert.equal(B.st.inv.k, 'trial'); assert.equal(A.st.s, 0); assert.equal((await act(B, 'enter', 'trial')).r, true);
  assert.ok(await run(A, B, 9, true, () => A.st.s === 1 && B.st.s === 1), '둘이 모이면 일찍 시작'); await run(A, B, 1.2); assert.deepEqual([A.st.lead, B.st.lead, A.st.peers, B.st.peers], [true, false, 1, 1]);
  const pairs = () => A.st.mobs.map((m: any) => [m, B.st.mobs.find((x: any) => x.j === m.j)]); assert.equal(A.st.mobs.length, 4); for (const [a, b] of pairs()) { assert.equal(a.k, b.k); assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1.5, `${a.x},${a.y} ${b.x},${b.y}`); assert.ok(b.rem && !a.rem); }
  await act(B, 'hit', { k: .4, n: 1 }); await run(A, B, .8); assert.equal(A.st.mobs.filter((m: any) => m.q < .75).length, 1, '손님의 피해가 닿음 ' + JSON.stringify([A.st.mobs, B.st.mobs].map(l => l.map((m: any) => [m.j, +m.q.toFixed(3), m.hp])))) ; for (const [a, b] of pairs()) assert.ok(Math.abs(a.q - b.q) < .06, `${a.q} ${b.q}`);
  for (let r = 1; r < 3; r++) { await act(r % 2 ? A : B, 'hit', { k: 2 }); assert.ok(await run(A, B, 6, true, () => A.st.s === r + 1 && B.st.s === r + 1), `방 ${r + 1} ${A.st.s} ${B.st.s}`); await run(A, B, .6); assert.deepEqual(A.st.mobs.map((m: any) => m.k), B.st.mobs.map((m: any) => m.k)); }
  assert.equal(A.st.mobs.length, 1); await act(B, 'hit', { k: .5 }); await run(A, B, .6); assert.ok(A.st.mobs[0].q < .55); await act(A, 'hit', { k: 2 }); assert.ok(await run(A, B, 4, true, () => !A.st.mode && !B.st.mode)); assert.deepEqual([A.st.trial.wb, B.st.trial.wb], [1, 1]);
});
test('건틀릿: 같은 보스를 잇달아, 연 사람이 나가면 남은 사람이 이어 감', async () => {
  const [A, B] = await pair(300, 200); await run(A, B, .4); await act(A, 'enter', 'rush'); await run(A, B, 3, true, () => !!B.st.inv); await act(B, 'enter', 'rush'); assert.ok(await run(A, B, 9, true, () => A.st.s === 1 && B.st.s === 1));
  for (let i = 1; i <= 2; i++) { await run(A, B, .6); assert.equal(A.st.mobs[0].k, B.st.mobs[0].k); await act(i % 2 ? B : A, 'hit', { k: 2 }); assert.ok(await run(A, B, 6, true, () => A.st.s === i + 1 && B.st.s === i + 1), `${A.st.s} ${B.st.s}`); } assert.deepEqual([A.st.streak, B.st.streak], [2, 2]);
  await act(A, 'leave'); assert.ok(await run(A, B, 5, true, () => B.st.lead && B.st.peers === 0)); await run(A, B, 3); assert.equal(B.st.mode, 'rush'); await act(B, 'hit', { k: 2 }); assert.ok(await run(A, B, 6, true, () => B.st.s === 4), '혼자 이어 감');
});
test('아무도 안 오면 혼자 시작하고, 한 사람이 쓰러져도 끝나지 않으며, 모두 쓰러지면 끝', async () => {
  const [A, B] = await pair(300, 300); await run(A, B, .4); await act(A, 'enter', 'trial'); assert.ok(await run(A, B, 14, true, () => A.st.s === 1)); const solo = A.st.mobs[0].hp; await act(B, 'enter', 'trial'); assert.ok(await run(A, B, 3, true, () => B.st.s === 1), '늦게 와도 지금 방으로'); assert.ok(solo > 0);
  await act(B, 'die'); await run(A, B, 1); assert.equal(A.st.mode, 'trial'); assert.equal(B.st.mode, 'trial'); await act(A, 'die'); assert.ok(await run(A, B, 8, false, () => !A.st.mode && !B.st.mode), `${A.st.mode} ${B.st.mode}`);
});
test('여덟 주의 조건 모두: 갈라진 적까지 함께 잡고 셋째 방을 넘음', async () => {
  await Promise.all([0, 2, 4, 6].map(async i => { for (const w of [i, i + 1]) { const [A, B] = await pair(300, 120, w * 7); await run(A, B, .4); await act(A, 'enter', 'trial'); await run(A, B, 3, true, () => !!B.st.inv); await act(B, 'enter', 'trial'); let n = 0; for (; n < 60 && !(n > 9 && !A.st.mode && !B.st.mode); n++) { await run(A, B, .8); await act(n % 2 ? A : B, 'hit', { k: 1.2 }); } assert.deepEqual([A.st.mode, B.st.mode, A.st.trial.wb, B.st.trial.wb], ['', '', 1, 1], `${w}주 ${n}`); await Promise.all([A.w.terminate(), B.w.terminate()]); } }));
});
