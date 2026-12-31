// 254 두 폰 시험의 한 폰: 게임 규칙만 띄워 말을 주고받음(그림·연결 없음)
import '../sim/tshook.mjs';
import { parentPort, workerData } from 'node:worker_threads';
const RD = Date, at0 = RD.UTC(2026, 11, 30, 3) + (workerData.day ?? 0) * 864e5; (globalThis as any).Date = class extends RD { constructor(...a: any[]) { if (a.length) super(...a as [any]); else super(at0); } static now() { return at0; } };   // 주마다 다른 조건을 정해 놓고 시험
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), A: any = await import('../../src/game/arena.ts'), F: any = await import('../../src/game/fam.ts'), SH: any = await import('../../src/game/share.ts'), T: any = await import('../../src/game/trial.ts'), R: any = await import('../../src/game/rush.ts');
G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P, me = workerData.id as number, foe = me === 1 ? 2 : 1, out: unknown[] = []; Object.assign(P, { cls: workerData.cls, lv: workerData.lv, auto: false, tgt: null, path: [], dead: 0 }); S.applyClass(); P.hp = S.maxHp();
SH.SH.send = (to: number, m: unknown) => { if (to === foe) out.push(m); };
let pal: any = null;
parentPort!.on('message', (q: any) => {
  if (q.t === 'step') {
    pal = q.pal; for (const m of q.msgs) SH.onShare(foe, m); for (let i = 0; i < q.n; i++) { if (q.god) P.hp = S.maxHp(); SH.shareTick(.05, me, pal ? [{ id: foe, nick: '가족', x: pal.x, y: pal.y, dead: pal.dead }] : []); S.update(.05); }
    const live = S.mons.filter((m: any) => m.inst && !m.dead);
    parentPort!.postMessage({ msgs: JSON.parse(JSON.stringify(out.splice(0))), pos: { x: P.x, y: P.y, dead: P.dead > 0 }, mode: A.AR.mode, s: F.FR.s, peers: F.FR.peers.size, lead: F.famLead(), inv: F.coInv()?.co ?? null, room: T.TS.room, n: T.TS.n, streak: R.RS.n, trial: { ...P.trial }, xp: P.xp, lv: P.lv, atk: A.AR.t, mobs: live.map((m: any) => ({ j: m.co ?? 0, k: m.key, x: m.x, y: m.y, q: m.hp / m.mhp, hp: m.mhp, rem: m.rem > 0 })) });
  } else if (q.t === 'do') { const r = q.f === 'enter' ? A.enterCo(q.a) : q.f === 'leave' ? A.leave() : q.f === 'hit' ? S.mons.filter((m: any) => m.inst && !m.dead).slice(0, q.a.n ?? 99).forEach((m: any) => S.testHit(m, m.mhp * q.a.k)) : q.f === 'die' ? (P.hp = 1, P.dead = 9) : null; parentPort!.postMessage({ r: r ?? null }); }
});
parentPort!.postMessage('ok');
