// 200 첨탑 시뮬레이션(브라우저 없이): 직업 4 × 층, 실제 게임 로직 자동 전투. 몇 초면 끝남
// 차림(SET): bare 무기·갑옷만(보스 시뮬 기준) · mid 반지·목걸이(고급)와 컬렉션 절반·동료 12단계·인형 1단계 · full 반지·목걸이(희귀 +3)와 그 레벨까지의 컬렉션 전부·동료 18단계·인형 2단계. 변신·스피릿 스톤·용병·업적은 빼고 재므로 실제보다 조금 약함
// 사용: node tests/sim/tower.ts   (SET=bare,mid,full · FLOORS=150,160 · N=시행 횟수 · LV=고정 레벨(비우면 층 레벨) · GLV=장비 레벨(비우면 LV) · E=무기 강화,갑옷 강화)
import './tshook.mjs';
import { gearOf } from './towergear.ts';
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), A: any = await import('../../src/game/arena.ts'), B: any = await import('../../src/data/balance.ts'), C: any = await import('../../src/data/content.ts'), D: any = await import('../../src/data/defs.ts');
const FL = (process.env.FLOORS || '150,155,160,165,170,175,180').split(',').map(Number), N = +(process.env.N || 5), E = (process.env.E || '8,6').split(',').map(Number);
/** 그 레벨까지의 몬스터가 떨구는 물건으로 채울 수 있는 컬렉션 */
const colOf = (lv: number) => { const have = new Set(Object.keys(D.DROP).filter(k => D.MD[k] && D.MD[k].lv <= lv).flatMap(k => D.DROP[k].map((x: any) => x[0]))); return C.COLS.flatMap((c: any, i: number) => c.req.every((r: any) => have.has(r[0]) || !/\d|[bpa]$/.test(r[0])) ? c.req.map((_: any, j: number) => `${i}:${j}`) : []); };
const setOf = (k: string, lv: number) => {
  if (k === 'bare') return {}; const F = k === 'full', n = Math.min(24, Math.floor(lv / 10) - 1), d = B.DOLLS.filter((x: any) => x.lv <= lv).at(-1), col = colOf(lv - 5);
  const h = lv >= 300 ? gearOf(lv)[0].slice(0, 3) : ''; return { ring: { id: h ? h + 'r' : 'ring' + n, e: F ? 3 : 0, g: F ? 2 : 1 }, neck: { id: h ? h + 'n' : 'neck' + n, e: F ? 3 : 0, g: F ? 2 : 1 }, col: F ? col : col.filter((c: string) => +c.split(':')[0] % 2 === 0), pet: { lv: F ? 18 : 12, on: true }, doll: { lv: { [d.id]: F ? 2 : 1 }, cur: d.id } };
}, SETS = (process.env.SET || 'mid').split(','), SN: Record<string, string> = { bare: '맨몸', mid: '보통', full: '다 갖춤' };
const med = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : NaN; };
let sd = 7; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P, T0 = JSON.stringify(P);
console.log('| 층 | 적 Lv | 수호자 | 내 Lv | 차림 | 직업 | 돌파 초(가운뎃값) | 돌파 | 쓰러짐 | 물약 | 최저 체력 |\n|---|---|---|---|---|---|---|---|---|---|---|');
for (const set of SETS) for (const f of FL) for (const cls of Object.keys(C.CLS).filter(c => !process.env.CLASS || process.env.CLASS.split(',').includes(c))) {
  const lv = +(process.env.LV || B.towerLv(f)), g = gearOf(+(process.env.GLV || lv)), R: { t: number; ok: boolean; dead: boolean; pot: number; lo: number }[] = [];
  for (let i = 0; i < N; i++) {
    if (A.AR.mode) A.leave(); Object.assign(P, JSON.parse(T0)); Object.assign(P, { cls, lv, xp: 0, hz: 0, zs: [], qAuto: false, dead: false, tgt: null, path: [], wep: { id: g[0], e: E[0], g: 2 }, arm: { id: g[1], e: E[1], g: 2 }, inv: { red: 500, blue: 500 } }, setOf(set, lv));
    P.opt.hp = .5; P.opt.ret = false; P.tower.best = f - 1; S.hiSync(); P.hp = S.maxHp(); P.mp = S.maxMp(); A.enterTower(); P.auto = true; let t = 0, dead = false, lo = 1;
    for (; t < 200; t += .05) { S.update(.05); lo = Math.min(lo, P.hp / S.maxHp()); if (P.dead) { dead = true; break; } if (P.tower.best >= f || !A.AR.mode) break; }
    R.push({ t, ok: P.tower.best >= f, dead, pot: 500 - P.inv.red, lo });
  }
  console.log(`| ${f} | ${B.towerLv(f)} | ${f % 10 ? '' : D.MD[A.towerBoss(f)].n} | ${lv} | ${SN[set]} | ${C.CLS[cls].n} | ${Math.round(med(R.filter(r => r.ok).map(r => r.t)))} | ${R.filter(r => r.ok).length}/${N} | ${R.filter(r => r.dead).length} | ${med(R.map(r => r.pot))} | ${Math.round(med(R.map(r => r.lo)) * 100)}% |`);
}
