// 보스전 1회 추적: 10초마다 보스 체력·상태·집에서 거리·주인공 위치. 사용: CLS=archer BOSS=ignar LV=50 W=tide,8,2 A=obsp,5,2 node tests/sim/trace.ts
import { startServer, stopServer, launch, open, saveOf } from '../e2e/helpers.ts';
const [wi, we, wg] = (process.env.W || 'tide,8,2').split(','), [ai, ae, ag] = (process.env.A || 'obsp,5,2').split(',');
await startServer(); const b = await launch();
try {
  const { page } = await open(b, saveOf({ cls: process.env.CLS || 'archer', lv: +(process.env.LV || 50), wep: { id: wi, e: +we, g: +wg }, arm: { id: ai, e: +ae, g: +ag }, inv: { red: 500, blue: 500 }, opt: { hp: .5, ret: false } }));
  console.log(await page.evaluate((k) => {
    const { S } = (window as any).__game, P = S.P, m = S.mons.find((o: any) => o.key === k), out: string[] = [];
    P.x = m.x - 3; P.y = m.y + 3; P.hp = S.maxHp(); P.auto = true; P.tgt = m;
    for (let t = 0; t < 120; t += .05) { S.update(.05); if (Math.round(t * 20) % 100 === 0) out.push(`${t.toFixed(0)}s boss ${Math.round(m.hp)}/${m.mhp} ${m.st} home ${Math.hypot(m.x - m.sx, m.y - m.sy).toFixed(1)} d ${Math.hypot(m.x - P.x, m.y - P.y).toFixed(1)} P ${P.x.toFixed(1)},${P.y.toFixed(1)} hp ${Math.round(P.hp)} tgt ${P.tgt?.key ?? '-'} mobsNear ${S.mons.filter((o: any) => !o.dead && !o.d.boss && Math.hypot(o.x - P.x, o.y - P.y) < 6).length}`); if (P.dead || m.dead) { out.push(`end ${t.toFixed(1)} dead ${P.dead} bossDead ${m.dead}`); break; } }
    return out.join('\n');
  }, process.env.BOSS || 'ignar'));
} finally { await b.close(); await stopServer(); }
