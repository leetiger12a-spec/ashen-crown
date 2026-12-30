// 칼 종류의 빠르기(heft TEMPO)가 사냥 속도를 바꾸는지: 같은 무기·같은 레벨로 배율만 바꿔 자동 사냥 처치 수를 견줌(235). 사용: [CLS=archer] [KIND=mid] node tests/sim/tempo.ts [분] [씨앗 수] [몬스터,…]
import './tshook.mjs';
const [min = 4, seeds = 2, only = ''] = process.argv.slice(2);
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), H: any = await import('../../src/data/heft.ts'), P = S.P; G.initProgress(); S.hooks.shop = () => { };
const GEAR: Record<string, [string, number, number, string, number, number]> = { wolf: ['sword', 2, 0, 'leather', 2, 0], ghoul: ['great', 6, 1, 'plate', 3, 1], leech: ['ember', 6, 2, 'tidep', 3, 1], scale: ['tide', 6, 2, 'tidep', 5, 2], reedg: ['hesb', 7, 2, 'hesa', 7, 2], lantk: ['hesb', 9, 2, 'hesa', 9, 2], meadg: ['hesb', 9, 2, 'hesa', 9, 2] };
const cls = process.env.CLS || 'knight', T: Record<string, number> = cls === 'archer' ? H.SHOT_TEMPO.arrow : cls === 'mage' ? H.SHOT_TEMPO.bolt : H.TEMPO;   // CLS=archer·mage 면 활·지팡이
const K = { ...T }, out: Record<string, Record<string, number>> = {};
for (const [key, [w, we, wg, a, ae, ag]] of Object.entries(GEAR)) { if (only && !only.split(',').includes(key)) continue; const m = S.mons.find((o: any) => o.key === key); if (!m) { console.log('없음', key); continue; } out[key] = {};
  for (const [kind, k] of Object.entries(K)) { if (process.env.KIND && !process.env.KIND.split(",").includes(kind)) continue; let kills = 0, dead = 0; for (let s = 1; s <= +seeds; s++) { let sd = s * 7919; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (const i in T) T[i] = k;
      S.load(); Object.assign(P, { cls, sex: '', lv: m.d.lv + 1, kills: 0, path: [], tgt: null, dead: 0, npc: false, auto: false, qAuto: false, wep: { id: w, e: we, g: wg }, arm: { id: a, e: ae, g: ag }, x: m.sx, y: m.sy }); S.applyClass(); P.inv.red = P.inv.blue = 9000; P.hp = S.maxHp(); P.mp = S.maxMp(); S.toggleAuto();
      for (let t = 0; t < +min * 60; t += .05) { S.update(.05); if (P.dead) { dead++; P.dead = 0; P.hp = S.maxHp(); P.x = m.sx; P.y = m.sy; P.auto = false; S.toggleAuto(); } } kills += P.kills; }
    out[key][kind] = +(kills / +seeds / +min).toFixed(1); if (dead) out[key][kind + ' 쓰러짐'] = dead; } console.log(key.padEnd(7), `Lv${m.d.lv} hp${m.d.hp}`, JSON.stringify(out[key])); }
