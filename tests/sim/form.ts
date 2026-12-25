// 201 변신 난이도 시뮬레이션(브라우저 없이): 변신 안 함 · 예전 배율 · 지금 배율을 네 직업의 사냥·보스·첨탑에서 견줌
// 그 레벨에서 쓸 수 있는 가장 높은 변신을 켜고, 장비는 그 레벨 무기 +8 · 갑옷 +6(희귀), 반지·목걸이 고급, 동료 12단계, 컬렉션 절반(첨탑 시뮬의 "보통" 차림과 같음)
// 사용: node tests/sim/form.ts   (WHAT=hunt,boss,hard,tower · CLASS=mage · N=시행 횟수 · MIN=사냥 분)
import './tshook.mjs';
import { gearOf } from './towergear.ts';
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), A: any = await import('../../src/game/arena.ts'), B: any = await import('../../src/data/balance.ts'), C: any = await import('../../src/data/content.ts'), D: any = await import('../../src/data/defs.ts');
const WHAT = (process.env.WHAT || 'hunt,boss,hard,tower').split(','), N = +(process.env.N || 3), MIN = +(process.env.MIN || 4), CLSS = Object.keys(C.CLS).filter(c => !process.env.CLASS || process.env.CLASS.split(',').includes(c));
/** v172 까지의 배율(이동·공속·공격·방어·체력) */
const OLD: Record<string, number[]> = { wolf: [1.2, 1, .95, 1, 1], guard: [1, 1.1, 1, 1.05, 1], giant: [.92, 1, 1, 1.08, 1.1], star: [1.05, 1.08, 1.06, 1, 1], flame: [1.08, 1.1, 1.08, 1, 1], halo: [1.12, 1.12, 1.1, 1.02, 1], isle: [1, 1.1, 1.12, 1.1, 1.12], root: [1.04, 1.12, 1.14, 1.12, 1.1], seed: [1.05, 1.14, 1.16, 1.14, 1.12], wind: [1.06, 1.15, 1.18, 1.15, 1.13], storm: [1.07, 1.16, 1.2, 1.16, 1.14], thunder: [1.08, 1.17, 1.2, 1.17, 1.15], sky: [1.09, 1.18, 1.2, 1.18, 1.16], dusk: [1.12, 1.19, 1.2, 1.18, 1.16] };
const K = ['mv', 'as', 'atk', 'def', 'hp'], NEW = Object.fromEntries(B.FORMS.map((f: any) => [f.id, K.map(k => f[k])])), use = (T: Record<string, number[]>) => B.FORMS.forEach((f: any) => K.forEach((k, i) => { f[k] = T[f.id][i]; }));
const MODES = ['none', 'old', 'new'], formOf = (lv: number) => B.FORMS.filter((f: any) => f.lv <= lv).at(-1).id;
const colOf = (lv: number) => { const have = new Set(Object.keys(D.DROP).filter(k => D.MD[k] && D.MD[k].lv <= lv).flatMap(k => D.DROP[k].map((x: any) => x[0]))); return C.COLS.flatMap((c: any, i: number) => i % 2 === 0 && c.req.every((r: any) => have.has(r[0]) || !/\d|[bpa]$/.test(r[0])) ? c.req.map((_: any, j: number) => `${i}:${j}`) : []); };
const med = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : NaN; };
let sd = 7; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P, T0 = JSON.stringify(P);
const ALL = [...S.mons], only = (x: number, y: number) => { S.mons.length = 0; S.mons.push(...ALL.filter((m: any) => Math.hypot(m.sx - x, m.sy - y) < 26)); };   // 먼 몬스터는 셈에서 빼 빠르게(결과에 영향 없음)
const setup = (cls: string, lv: number, mode: string) => {
  if (A.AR.mode) A.leave(); S.mons.length = 0; use(mode === 'old' ? OLD : NEW); const g = gearOf(lv), n = Math.min(24, Math.floor(lv / 10) - 1), d = B.DOLLS.filter((x: any) => x.lv <= lv).at(-1); Object.assign(P, JSON.parse(T0));
  Object.assign(P, { cls, lv, xp: 0, hz: 0, zs: [], qAuto: false, dead: false, tgt: null, path: [], wep: { id: g[0], e: 8, g: 2 }, arm: { id: g[1], e: 6, g: 2 }, inv: { red: 900, blue: 900 }, ring: { id: 'ring' + n, e: 0, g: 1 }, neck: { id: 'neck' + n, e: 0, g: 1 }, col: colOf(lv - 5), pet: { lv: 12, on: true }, ...(d ? { doll: { lv: { [d.id]: 1 }, cur: d.id } } : {}) }, mode === 'none' ? { form: '' } : { form: formOf(lv) });
  P.bufs = mode === 'none' ? {} : { form: 1e6 }; P.opt.hp = .5; P.opt.ret = false; P.hp = S.maxHp(); P.mp = S.maxMp();
  P.x = 50.5; P.y = 50.5; for (let i = 0; i < 80; i++) S.update(.05); P.hp = S.maxHp(); P.mp = S.maxMp(); P.inv.red = 900;   // 앞 판의 남은 예약(날아가던 투사체 따위)을 흘려보냄
};
const run = (label: string, unit: string, rows: [string, number][], f: (k: string, lv: number, cls: string) => { v: number; dead: number; pot: number; lo: number }) => {
  console.log(`\n### ${label}\n| 대상 | Lv | 직업 | 변신 안 함 | 예전 | 지금 | 예전 대비 | 안 함 대비 | 쓰러짐(안 함/예전/지금) | 물약 | 최저 체력 |\n|---|---|---|---|---|---|---|---|---|---|---|`);
  const up: number[] = []; for (const [k, lv] of rows) for (const cls of CLSS) {
    const R = MODES.map(m => { const X = Array.from({ length: label === '사냥' ? 1 : N }, (_, i) => { sd = 7 + i * 101; setup(cls, lv, m); return f(k, lv, cls); }); return { v: med(X.map(x => x.v)), dead: X.reduce((a, x) => a + x.dead, 0), pot: med(X.map(x => x.pot)), lo: med(X.map(x => x.lo)) }; });
    const pc = (a: number, b: number) => { const x = (a / b - 1) * 100; return (x >= 0 ? '+' : '') + x.toFixed(0) + '%'; }; up.push(R[2].v / R[1].v);
    console.log(`| ${D.MD[k]?.n ?? k + '층'} | ${lv} | ${C.CLS[cls].n} | ${R.map(r => Math.round(r.v)).join(' | ')} | ${pc(R[2].v, R[1].v)} | ${pc(R[2].v, R[0].v)} | ${R.map(r => r.dead).join('/')} | ${R.map(r => r.pot).join('/')} | ${R.map(r => Math.round(r.lo * 100) + '%').join('/')} |`);
  } console.log(`가운뎃값 예전 대비 ${((med(up) - 1) * 100).toFixed(1)}% (${unit})`);
};
const fight = (end: () => boolean, lim: number) => { let t = 0, lo = 1, dead = 0; for (; t < lim; t += .05) { S.update(.05); lo = Math.min(lo, P.hp / S.maxHp()); if (P.dead) { dead = 1; break; } if (end()) break; } return { v: t, dead, pot: 900 - P.inv.red, lo }; };
if (WHAT.includes('hunt')) run('사냥', '분당 경험치, 클수록 빠름', [['yeti', 57], ['husk', 95], ['ashtr', 125], ['clgol', 155], ['mossg', 185], ['cliffg', 205], ['passg', 225], ['reedg', 246]], k => {
  S.mons.push(...ALL); { const h = S.mons.find((m: any) => m.key === k); only(h.sx, h.sy); } const home = () => S.mons.find((m: any) => m.key === k); P.x = home().sx; P.y = home().sy; P.auto = true; const lv0 = P.lv; let xp = 0, dead = 0, lo = 1;
  for (let t = 0; t < MIN * 60; t += .05) { const bl = S.mons.filter((m: any) => m.d?.boss && !m.dead), x0 = P.xp; S.update(.05); let g = P.xp - x0; if (P.lv > lv0) { g += S.need(lv0); P.lv = lv0; } if (!bl.some((m: any) => m.dead)) xp += g; lo = Math.min(lo, P.hp / S.maxHp()); if (P.dead) { dead++; S.revive?.(); P.dead = false; P.hp = S.maxHp(); P.x = home().sx; P.y = home().sy; P.auto = true; } }
  return { v: xp / MIN, dead, pot: 900 - P.inv.red, lo };
});
const BO: [string, number][] = [['halv', 60], ['elion', 90], ['ashara', 120], ['seraph', 150], ['kairen', 180], ['orwin', 200], ['tesra', 220], ['hesrin', 250]];
for (const [w, l] of [['boss', '보스'], ['hard', '하드 보스']]) if (WHAT.includes(w)) run(l, '처치 초, 작을수록 빠름', BO, k => { S.mons.length = 0; if (w === 'boss') S.mons.push(...ALL); if (w === 'hard') { P.bossK = { [k]: 1 }; A.enterHard(k); } const b = S.mons.find((m: any) => m.key === k && (w === 'boss' ? !m.inst : m.inst && !m.dead)); if (!b) return { v: NaN, dead: 0, pot: 0, lo: 1 }; if (w === 'boss') only(b.sx, b.sy); b.x = b.sx; b.y = b.sy; b.dead = false; b.hp = b.mhp; b.rage = false; b.dot = undefined; b.stun = b.weak = b.mk = b.slow = 0; P.x = b.x - 3; P.y = b.y + 3; P.auto = true; P.tgt = b; return fight(() => b.dead, 360); });
if (WHAT.includes('tower')) run('첨탑', '돌파 초, 작을수록 빠름', [60, 100, 140, 150, 160, 170, 180].map(f => [String(f), B.towerLv(f)] as [string, number]), k => { P.tower.best = +k - 1; A.enterTower(); P.auto = true; return fight(() => P.tower.best >= +k || !A.AR.mode, 200); });
