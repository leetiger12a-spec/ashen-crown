// 247 건틀릿 시뮬: 직업마다 몇 마리까지 잇는지, 보스마다 걸린 시간. LV=620 CLASS=knight SET=mid|full N=1
import './tshook.mjs';
import { gearOf } from './towergear.ts';
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), A: any = await import('../../src/game/arena.ts'), R: any = await import('../../src/game/rush.ts'), C: any = await import('../../src/data/content.ts');
const E = process.env, LV = (E.LV || '620').split(',').map(Number), CL = (E.CLASS || 'knight,archer,mage,lord').split(','), F = E.SET === 'full', N = +(E.N || 1); let sd = +(E.SEED || 7); Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P, T0 = JSON.stringify(P), cols = C.COLS.flatMap((c: any, i: number) => (F || i % 2 === 0) && i < 72 ? c.req.map((_: any, j: number) => `${i}:${j}`) : []);
for (const lv of LV) for (const cls of CL) for (let q = 0; q < N; q++) {
  Object.assign(P, JSON.parse(T0)); const g = gearOf(lv), h = g[0].slice(0, 3); Object.assign(P, { cls, lv, xp: 0, hz: 0, zs: [], qAuto: false, dead: 0, tgt: null, path: [], wep: { id: g[0], e: F ? 10 : 8, g: F ? 3 : 2 }, arm: { id: g[1], e: F ? 8 : 6, g: F ? 3 : 2 }, inv: { red: 500, blue: 500 }, col: cols, pet: { lv: F ? 18 : 12, on: true }, ring: lv >= 300 ? { id: h + 'r', e: F ? 3 : 0, g: F ? 2 : 1 } : null, neck: lv >= 300 ? { id: h + 'n', e: F ? 3 : 0, g: F ? 2 : 1 } : null, doll: { lv: { dusk: F ? 2 : 1 }, cur: 'dusk' } });
  P.opt.hp = .5; P.opt.ret = false; S.applyClass(); S.hiSync(); P.hp = S.maxHp(); P.mp = S.maxMp(); A.enterRush(); P.auto = true; let t = 0, l0 = 0, n = 0, why = ''; const each: string[] = []; for (; t < 1500 && A.AR.mode; t += .05) { S.update(.05); if (R.RS.n > n) { n = R.RS.n; each.push(`${R.RS.list[(n - 1) % R.RS.list.length]}${Math.round(t - l0)}`); l0 = t; } why = P.dead ? '쓰러짐' : '시간'; }
  console.log(`${C.CLS[cls].n} Lv ${lv}: ${n}마리 ${Math.round(t)}초 (${why}) ${each.join(' ')}`);
}
