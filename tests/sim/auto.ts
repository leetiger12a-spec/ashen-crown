// 자동 사냥 점검(브라우저 없음, 몇 초): 사냥터별 자동 사냥 + 퀘스트 자동 진행을 게임 시간으로 돌려
// 처치 수, 가장 긴 '처치 없음' 시간(gap), 움직이려는데 못 움직인 시간(stuck)을 잰다. 사용: node tests/sim/auto.ts
import './tshook.mjs';
export type Row = { name: string; kills: number; gap: number; stuck: number; deaths: number; note: string };
export async function runAuto(min = 3, seed = 1): Promise<Row[]> {
  let sd = seed; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), M: any = await import('../../src/world/map.ts');
  G.initProgress(); S.hooks.shop = () => { }; const P = S.P, rows: Row[] = [];
  const run = (name: string, setup: () => void, mins: number, quest = false): Row => {
    S.load(); P.lv = 1; P.q.i = 0; P.q.c = 0; P.kills = 0; P.inv.red = 3000; P.inv.blue = 3000; P.path = []; P.tgt = null; P.dead = 0; P.npc = false; P.auto = false; P.qAuto = false; P.wep = { id: 'dagger', e: 0, g: 0 }; P.arm = null;
    setup(); P.hp = S.maxHp(); P.mp = S.maxMp();
    const sx = P.x, sy = P.y; if (quest) S.startQuestAuto(); else S.toggleAuto();
    let lastK = 0, kT = 0, gap = 0, stuck = 0, deaths = 0, wx = P.x, wy = P.y, wT = 0, busyT = 0; const tr = process.env.TRACE === name, lg: string[] = []; let worst: string[] = [];
    for (let t = 0; t < mins * 60; t += .05) {
      S.update(.05);
      if (P.dead) { deaths++; P.dead = 0; P.hp = S.maxHp(); P.x = sx; P.y = sy; if (quest) S.startQuestAuto(); else { P.auto = false; S.toggleAuto(); } }
      if (P.kills !== lastK) { lastK = P.kills; kT = t; lg.length = 0; } if (t - kT > gap) { gap = t - kT; if (tr) worst = [...lg]; }
      if (tr && Math.floor(t * 20) % 40 === 0) lg.push(` t${Math.round(t)} ${P.x.toFixed(1)},${P.y.toFixed(1)} z${M.zoneOf(P.x, P.y)} tgt ${P.tgt ? `${P.tgt.key} d${Math.hypot(P.tgt.x - P.x, P.tgt.y - P.y).toFixed(1)} ${P.tgt.st}${P.tgt.dead ? ' dead' : ''}` : '-'} path${P.path.length}${P.path.length ? '→' + P.path.at(-1).x.toFixed(0) + ',' + P.path.at(-1).y.toFixed(0) : ''} npc${+P.npc} plan ${JSON.stringify(quest ? S.hooks.plan() : null)}`);
      if (P.path.length) busyT += .05;
      wT += .05; if (wT >= 1.5) { if (busyT > 1.2 && Math.hypot(P.x - wx, P.y - wy) < .3) stuck += wT; wx = P.x; wy = P.y; wT = 0; busyT = 0; }
    }
    if (tr) console.log(worst.join('\n'));
    return { name, kills: P.kills, gap: Math.round(gap), stuck: Math.round(stuck), deaths, note: quest ? `quest ${P.q.i} lv${P.lv}` : `lv${P.lv} z${M.zoneOf(P.x, P.y)}` };
  };
  const ZP: [number, number][] = [[S.START.x, S.START.y], [30.5, 40.5], [46.5, 40.5], [50.5, 18.5], [66.5, 72.5]];
  for (const lv of [1, 6, 12, 18, 25]) for (let z = 0; z < ZP.length; z++) rows.push(run(`lv${lv} z${z}`, () => { P.lv = lv; [P.x, P.y] = ZP[z]; }, min));
  // 장비는 tests/sim/sim.ts 의 구간 가정과 같음(맨몸이면 2장부터 사냥 대신 죽기만 함)
  const GEAR: Record<string, [string, number, number, string, number, number]> = { ghoul: ['great', 6, 1, 'plate', 3, 1], leech: ['ember', 6, 2, 'tidep', 3, 1], drown: ['ember', 7, 2, 'tidep', 4, 1], scale: ['tide', 6, 2, 'tidep', 5, 2], pyre: ['tide', 8, 2, 'obsp', 5, 2] };
  for (const [k, [w, we, wg, a, ae, ag]] of Object.entries(GEAR)) { const m = S.mons.find((o: any) => o.key === k); rows.push(run(k, () => { P.lv = m.d.lv + 1; P.x = m.sx; P.y = m.sy; P.wep = { id: w, e: we, g: wg }; P.arm = { id: a, e: ae, g: ag }; }, min)); }
  rows.push(run('quest q0', () => { P.x = S.START.x; P.y = S.START.y; }, min * 6, true));
  return rows;
}
if (process.argv[1]?.endsWith("tests/sim/auto.ts")) {
  const rows = await runAuto(+(process.env.MIN || 3), +(process.env.SEED || 1));
  for (const r of rows) console.log(`${r.name.padEnd(10)} kills ${String(r.kills).padStart(3)} gap ${String(r.gap).padStart(4)}s stuck ${String(r.stuck).padStart(3)}s deaths ${r.deaths} ${r.note}`);
}
