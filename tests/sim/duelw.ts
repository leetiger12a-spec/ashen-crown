// 249 대전 시뮬의 한쪽 폰(워커). 말과 자리만 주고받음
import './tshook.mjs';
import { parentPort, workerData } from 'node:worker_threads';
import { gearOf } from './towergear.ts';
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), A: any = await import('../../src/game/arena.ts'), D: any = await import('../../src/game/duel.ts'), H: any = await import('../../src/game/share.ts');
const { id, cls, lv, seed } = workerData; let sd = seed; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647; G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P, g = gearOf(lv);
Object.assign(P, { cls, lv, xp: 0, dead: 0, tgt: null, path: [], wep: { id: g[0], e: 8, g: 2 }, arm: { id: g[1], e: 6, g: 2 }, inv: { red: 9, blue: 500 }, pet: { lv: 5, on: true } }); S.applyClass(); S.hiSync(); P.hp = S.maxHp(); P.mp = S.maxMp(); P.x = 50 + id; P.y = 20;
let box: unknown[] = []; H.SH.send = (_: number, m: unknown) => box.push(JSON.parse(JSON.stringify(m)));
parentPort!.on('message', (q: any) => { if (q.act === 'ask') D.duelAsk(q.to, 'B'); if (q.ko) { D.DU.hp = .01; H.onShare(q.from, { k: 'Dh', q: q.ko }); } for (const m of q.in ?? []) H.onShare(q.from, m); if (q.act === 'yes') D.duelYes(); if (A.AR.mode === 'duel' && !P.auto && !D.DU.res && D.DU.wait <= 0 && !q.idle) P.auto = true; if (q.dt) { H.shareTick(q.dt, id, q.gone ? [] : [q.pal]); S.update(q.dt); }
  parentPort!.postMessage({ out: box, pos: { id, nick: 'P' + id, x: P.x, y: P.y, dead: P.dead > 0 }, ph: D.DU.ph, res: D.DU.res, hp: D.DU.hp, eh: D.DU.eh, mode: A.AR.mode, t: A.AR.t, w: P.duel.w, l: P.duel.l, red: P.inv.red, n: P.duel.n, orbs: D.DU.n }); box = []; });
