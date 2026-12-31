// 285 처음부터 Lv 700 까지, 레벨 하나에 드는 사냥 시간(분). 추천 사냥터에서 그 레벨이 갖췄을 법한 차림(그 레벨까지 떨어지는 가장 좋은 무기·갑옷 +7·+5)으로 자동 사냥
// 사용: node tests/sim/pace.ts   (LV=20,60,… · CLASS=knight · MIN=사냥 분 · ZN=2 견줄 사냥터 수)
import './tshook.mjs';
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), B: any = await import('../../src/data/balance.ts'), C: any = await import('../../src/data/content.ts'), D: any = await import('../../src/data/defs.ts'), H: any = await import('../../src/data/high.ts').catch(() => null);
const E = process.env, LV = (E.LV || '10,20,30,40,60,80,100,120,140,160,180,200,220,240,260,280,300,340,380,420,460,500,550,600,650,700').split(',').map(Number), CL = (E.CLASS || 'knight,archer,mage,lord').split(','), MIN = +(E.MIN || 2.5), NZ = +(E.ZN || 2);
let sd = 7; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647; G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P, T0 = JSON.stringify(P), ALL = [...S.mons];
/** 그 레벨까지의 몬스터가 떨어뜨리는 가장 센 것 */
const best = (k: string, lv: number, cls: string) => { let r = '', v = -1; for (const [m, L] of Object.entries(D.DROP as Record<string, [string, number][]>)) { const d = D.MD[m]; if (!d || d.lv > lv || H?.tierOf && lv >= 300) continue; for (const [id] of L) { const x = D.IT[id]; if (x?.k === k && (!x.cls || x.cls === cls) && (x.atk ?? 0) + (x.def ?? 0) > v) { v = (x.atk ?? 0) + (x.def ?? 0); r = id; } } } return r; };
const gear = (lv: number, cls: string) => { if (lv >= 300) { const t = H.tierIds(Math.max(0, H.tierOf(lv) - (lv % 50 === 0 ? 1 : 0))); if (t) return t; } return ['wep', 'arm', 'ring', 'neck'].map(k => best(k, lv - 4, cls)); };
const cols = (lv: number) => C.COLS.flatMap((c: any, i: number) => i % 2 === 0 && i < lv / 3.5 ? c.req.map((_: any, j: number) => `${i}:${j}`) : []);
console.log('| 내 Lv | ' + CL.map(c => C.CLS[c].n).join(' | ') + ' | 가운데(분) | 곳 | 차림 |\n|' + '---|'.repeat(CL.length + 4)); const out: number[] = [];
for (const lv of LV) { const row: string[] = [], T: number[] = []; let where = '', gs = '';
  for (const cls of CL) { let bt = 1e9;
    const zs = S.huntZones().filter((z: any) => { const lo = z.lo; return lo <= lv + 3; }).sort((a: any, b: any) => (b.lo === b.hi ? 0 : b.lo) - a.lo).slice(0, NZ);
    for (const z of zs) { S.mons.length = 0; S.mons.push(...ALL); Object.assign(P, JSON.parse(T0)); const s = gear(lv, cls); gs = s[0]; const g = (id: string, e: number, q: number) => id ? { id, e, g: q } : null;
      Object.assign(P, { cls, lv, xp: 0, hz: 0, zs: [], qAuto: false, dead: 0, tgt: null, path: [], wep: g(s[0], Math.min(7, 2 + lv / 20 | 0), 2), arm: g(s[1], Math.min(5, 1 + lv / 25 | 0), 2), ring: g(s[2], 0, 1), neck: g(s[3], 0, 1), inv: { red: 9000, blue: 9000 }, col: cols(lv), pet: { ...P.pet, lv: Math.min(12, lv / 12 | 0), on: lv > 20 } }); P.opt.hp = .5; P.opt.ret = false; P.bufs.star = 0; P.roam.m = -1e9;   // 떨어진 별 같은 뜻밖의 일(258)은 빼고 잼
      const L = ALL.filter((m: any) => m.d.z === z.z && !m.d.boss && m.d.lv <= lv + 6); if (!L.length) continue; for (const m of ALL) Object.assign(m, { x: m.sx, y: m.sy, hp: m.mhp ?? m.d.hp, dead: false, die: 0, resp: 0, st: 'idle', dot: undefined, stun: 0, slow: 0 }); const h = L.reduce((a: any, m: any) => Math.abs(m.d.lv - lv) < Math.abs(a.d.lv - lv) ? m : a, L[0]);
      P.x = h.sx; P.y = h.sy; for (let i = 0; i < 40; i++) S.update(.05); S.mons.splice(0, S.mons.length, ...ALL.filter((m: any) => Math.hypot(m.sx - h.sx, m.sy - h.sy) < 24)); P.x = h.sx; P.y = h.sy; P.hp = S.maxHp(); P.mp = S.maxMp(); P.auto = true; let xp = 0;
      for (let t = 0; t < MIN * 60; t += .05) { const x0 = P.xp, l0 = P.lv; S.update(.05); let q = P.xp - x0; if (P.lv !== l0) { q += S.need(l0); P.lv = l0; } if (q > 0) xp += q; if (P.dead) { P.dead = 0; P.hp = S.maxHp(); P.x = h.sx; P.y = h.sy; P.auto = true; } }
      const m = S.need(lv) / Math.max(1, xp / MIN); if (m < bt) { bt = m; where = D.ZN[z.z]; } }
    T.push(bt); row.push(bt.toFixed(0)); }
  const s = [...T].sort((a, b) => a - b), md = (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2; out.push(md); console.log(`| ${lv} | ${row.join(' | ')} | **${md.toFixed(0)}** | ${where} | ${gs ? D.IT[gs].n : '-'} |`); }
let sum = 0; for (let i = 1; i < LV.length; i++) sum += (out[i] + out[i - 1]) / 2 * (LV[i] - LV[i - 1]); console.log(`\nLv ${LV[0]} → ${LV.at(-1)}: ${(sum / 60).toFixed(0)}시간`);
