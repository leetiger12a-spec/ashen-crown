// 210 자동 사냥이 누른 자리 근처에 머무는지·퀘스트 보스가 없을 때 서 있지 않는지 재기(브라우저 없음). 사용: node tests/sim/near.ts   (MIN=분 · LV=20,614 · CLASS=knight,mage · Z=1,3,60)
import './tshook.mjs';
let sd = +(process.env.SEED || 7); Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;   // 몬스터 자리도 같게: 불러오기 전에
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), M: any = await import('../../src/world/map.ts'), D: any = await import('../../src/data/defs.ts'), C: any = await import('../../src/data/content.ts'), H: any = await import('../../src/data/high.ts');
G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P, T0 = JSON.stringify(P), ALL = [...S.mons];
export const env = { S, G, M, D, C, P };
/** 새 캐릭터처럼 되돌리고 몬스터를 모두 살려 제자리로 */
export function reset(cls: string, lv: number, x: number, y: number, seed = 7) {
  sd = seed; if (P.auto) S.toggleAuto(); Object.assign(P, JSON.parse(T0), { cls, lv, xp: 0, hz: 0, zs: [], dex: {}, qAuto: false, auto: false, dead: 0, tgt: null, path: [], npc: false, x, y, gold: 0 }); P.inv.red = 500; P.inv.blue = 500; const T = lv >= 300 ? H.tierIds(H.tierOf(lv)) : null; if (T) { P.wep = { id: T[0], e: 8, g: 2 }; P.arm = { id: T[1], e: 6, g: 2 }; } G.train.i = -1;
  S.loots.length = 0; S.mons.length = 0; S.mons.push(...ALL.filter((m: any) => M.worldOf(m.sy) === M.worldOf(y)));   // 빠르게: 같은 지도 것만
  for (const m of S.mons) { m.dead = m.tmp || m.inst || false; m.die = 9; m.resp = m.dead ? 1e9 : 0; m.x = m.sx; m.y = m.sy; m.hp = m.mhp; m.st = 'idle'; m.tx = m.ty = null; m.rage = false; } S.update(.05);
}
export type Near = { far: number; avg: number; out: number; kills: number; still: number; world: boolean; dead: number; end: number };
/** 다치지 않게 하고 sec 초 돌리며 (cx, cy) 에서 멀어진 거리와 가장 오래 가만히 선 시간을 잼 */
export function run(sec: number, cx: number, cy: number, lv = P.lv, each?: (t: number) => void): Near {
  const k0 = P.kills, w = M.worldOf(cy); let far = 0, sum = 0, n = 0, out = 0, still = 0, dead = 0, mx = 0, x = P.x, y = P.y, world = true;
  for (let t = 0; t < sec; t += .05) {
    if (P.dead) { dead++; break; } P.hp = S.maxHp(); P.lv = lv; P.xp = 0; each?.(t); S.update(.05); const d = Math.hypot(P.x - cx, P.y - cy); if (M.worldOf(P.y) !== w) world = false; else far = Math.max(far, d); sum += Math.min(d, 99); n++; if (d > 30) out++;
    if (Math.hypot(P.x - x, P.y - y) > .3 || (P.tgt && !P.tgt.dead && P.tgt.hp < P.tgt.mhp)) { x = P.x; y = P.y; still = 0; } else mx = Math.max(mx, still += .05);
  }
  return { far, avg: sum / n, out: out / n, kills: P.kills - k0, still: mx, world, dead, end: M.zoneOf(P.x, P.y) };
}
/** 구역 z 에서 사냥감 옆 자리들(시험용 누를 자리) */
export const spots = (z: number, n = 2) => { const L = ALL.filter((m: any) => m.d.z === z && !m.d.boss && !m.inst && !m.tmp); return Array.from({ length: n }, (_, i) => L[Math.floor(i * L.length / n)]).filter(Boolean).map((m: any) => ({ x: m.sx, y: m.sy })); };
if (process.argv[1]?.endsWith('tests/sim/near.ts')) {
  const E = process.env, MIN = +(E.MIN || 6), zs = E.Z ? E.Z.split(',').map(Number) : S.huntZones().map((h: any) => h.z), cl = (E.CLASS || 'knight,mage').split(','); const tot = { n: 0, bad: 0, port: 0, kills: 0, still: 0 };
  for (const z of zs) for (const lv0 of (E.LV || 'fit,614').split(',')) for (const cls of cl) for (const s of spots(z)) {
    const h = S.huntZones().find((q: any) => q.z === z), lv = lv0 === 'fit' ? (z >= 60 ? 300 : h.hi) : +lv0; reset(cls, lv, s.x, s.y); S.toggleAuto(); const r = run(MIN * 60, s.x, s.y);
    tot.n++; tot.kills += r.kills; if (r.out > .02 || !r.world) tot.bad++; if (!r.world) tot.port++; tot.still = Math.max(tot.still, r.still);
    if (!E.SUM) console.log(`z${z} ${D.ZN[z]} lv${lv} ${cls}: 가장 멀리 ${r.far.toFixed(0)} 평균 ${r.avg.toFixed(0)} 30칸 밖 ${(r.out * 100).toFixed(0)}% 처치 ${r.kills} 멈춤 ${r.still.toFixed(0)}초${r.dead ? ' 쓰러짐' : ''}${r.world ? '' : ' 다른 지역으로 넘어감 → z' + r.end}`);
  }
  console.log(JSON.stringify(tot));
}
