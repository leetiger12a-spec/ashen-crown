// 사냥 시뮬레이션: 직업 3 × 사냥터 8 = 24조합, 각 MIN분(게임 시간) 자동 사냥 → 분당 경험치 ÷ 계산값의 중앙값 = SIM_FACTOR 후보
// 사용: npm run build && npm run sim   (환경 변수 MIN=5 기본, 약 10분 소요)
// 장비·컬렉션 가정은 tools/balance.ts 의 구간별 가정과 같다. 02-equipment.md 8-2 의 측정 방법.
import { MD, CPOT } from '../../src/data/defs.ts';
import { CLS, COLS } from '../../src/data/content.ts';
import { calcStats, type Gear } from '../../src/data/stats.ts';
import { SIM_FACTOR } from '../../src/data/balance.ts';
import { startServer, stopServer, launch, open, saveOf, formSave } from '../e2e/helpers.ts';

type G = [string, number, number] | null;
const TIER: Record<string, number> = { dagger: 1, leather: 1, sword: 2, chain: 2, ring1: 2, neck1: 2, great: 3, plate: 3, ring2: 3, neck2: 3, ember: 4, ashen: 4, ring3: 4, neck3: 4, tide: 5, tidep: 5, ring4: 5, neck4: 5, ignw: 6, obsp: 6, ring5: 6, neck5: 6, rimeb: 7, rimep: 7, ring6: 7, neck6: 7, stormb: 8, stormp: 8, ring7: 8, neck7: 8, voidb: 9, voidp: 9, ring8: 9, neck8: 9, starb: 10, starp: 10, ring9: 10, neck9: 10, originb: 11, originp: 11, ring11: 12, neck11: 12, silentb: 12, silentp: 12, ring10: 11, neck10: 11, silentb: 12, silentp: 12, ring11: 12, neck11: 12, flameb: 13, flamep: 13, ring12: 13, neck12: 13, dawnb: 14, dawnp: 14, ring13: 14, neck13: 14, sunb: 15, sunp: 15, ring14: 15, neck14: 15, halob: 16, haloa: 16, ring15: 16, neck15: 16, noerab: 17, noeraa: 17, ring16: 17, neck16: 17, iserb: 18, isera: 18, ring17: 18, neck17: 18, kairb: 19, kaira: 19, ring18: 19, neck18: 19, veyb: 20, veya: 20, ring19: 20, neck19: 20, orwb: 21, orwa: 21, ring20: 21, neck20: 21, eilb: 22, eila: 22, ring21: 22, neck21: 22, tesb: 23, tesa: 23, ring22: 23, neck22: 23, urvb: 24, urvp: 24, ring23: 24, neck23: 24, arvb: 25, arvp: 25, ring24: 25, neck24: 25, hesb: 26, hesa: 26, ring25: 26, neck25: 26 };
const colOf = (t: number) => COLS.flatMap((c, i) => c.req.every(([id, g]) => TIER[id] <= t && g <= 1) ? c.req.map((_, j) => `${i}:${j}`) : []);
const g = (x: G): Gear | null => x && { id: x[0], e: x[1], g: x[2] };
// 05 동료 A/B: PET=0(기본, 동료 쉬게 함) · PET=10(최고 단계)
const PET_LV = +(process.env.PET || 0), PET_SAVE = PET_LV ? { lv: PET_LV, on: true } : { lv: 1, on: false };
const BANDS: [string, number, G, G, G, G][] = [
  ['rat', 4, ['dagger', 0, 0], ['leather', 0, 0], null, null],
  ['wolf', 7, ['sword', 0, 0], ['leather', 2, 0], null, null],
  ['gob', 10, ['sword', 2, 0], ['leather', 3, 0], null, null],
  ['skel', 13, ['sword', 4, 1], ['chain', 2, 0], ['ring1', 0, 0], ['neck1', 0, 0]],
  ['wraith', 16, ['great', 3, 1], ['chain', 3, 0], ['ring1', 0, 0], ['neck1', 0, 0]],
  ['imp', 19, ['great', 4, 1], ['chain', 4, 1], ['ring1', 0, 1], ['neck1', 0, 1]],
  ['ghoul', 22, ['great', 6, 1], ['plate', 3, 1], ['ring2', 0, 0], ['neck2', 0, 0]],
  ['dknight', 25, ['great', 6, 2], ['plate', 4, 1], ['ring2', 0, 1], ['neck2', 0, 1]],
  // 2장(가라앉은 왕도): tools/balance.ts 구간 가정과 같음. 기본 실행에서는 빠짐(ONLY=drown,priest 로 지정)
  ['drown', 35, ['ember', 7, 2], ['tidep', 4, 1], ['ring3', 0, 2], ['neck3', 0, 2]],
  ['priest', 38, ['ember', 8, 2], ['tidep', 5, 2], ['ring4', 0, 1], ['neck4', 0, 1]],
  // 3장(잿불의 근원, 12): 기본 실행에서 빠짐(ONLY=pilgr,pyre)
  ['scale', 41, ['tide', 6, 2], ['tidep', 5, 2], ['ring4', 0, 2], ['neck4', 0, 2]],
  ['obsid', 44, ['tide', 7, 2], ['tidep', 6, 2], ['ring5', 0, 1], ['neck5', 0, 1]],
  ['pilgr', 47, ['tide', 7, 2], ['obsp', 4, 1], ['ring5', 0, 1], ['neck5', 0, 1]],
  ['pyre', 49, ['tide', 8, 2], ['obsp', 5, 2], ['ring5', 0, 2], ['neck5', 0, 2]],
  // 4~8장 대표 사냥터 1곳씩(33 재측정, tools/balance.ts BAND4~8 가운데 구간과 같은 장비): 기본 실행에서 빠짐(ONLY=yeti,stgol,vgiant,mirage,husk)
  ['yeti', 55, ['ignw', 7, 2], ['obsp', 6, 2], ['ring6', 0, 1], ['neck6', 0, 1]],
  ['stgol', 65, ['rimeb', 7, 2], ['rimep', 6, 2], ['ring7', 0, 1], ['neck7', 0, 1]],
  ['vgiant', 75, ['stormb', 7, 2], ['stormp', 6, 2], ['ring8', 0, 1], ['neck8', 0, 1]],
  ['mirage', 85, ['voidb', 7, 2], ['voidp', 6, 2], ['ring9', 0, 1], ['neck9', 0, 1]],
  ['husk', 95, ['starb', 7, 2], ['starp', 6, 2], ['ring10', 0, 1], ['neck10', 0, 1]],
  // 9~12장 대표 사냥터 1곳씩(next10-3 9번, tools/balance.ts BAND9~12 가운데 구간과 같은 장비, Lv 90 스킬·Lv 110 패시브 포함): 기본 실행에서 빠짐(ONLY=reefg,skygol,ashtr,brgol)
  ['reefg', 105, ['originb', 7, 2], ['originp', 6, 2], ['ring11', 0, 1], ['neck11', 0, 1]],
  ['skygol', 115, ['silentb', 7, 2], ['silentp', 6, 2], ['ring12', 0, 1], ['neck12', 0, 1]],
  ['ashtr', 125, ['flameb', 7, 2], ['flamep', 6, 2], ['ring13', 0, 1], ['neck13', 0, 1]],
  ['brgol', 135, ['dawnb', 7, 2], ['dawnp', 6, 2], ['ring14', 0, 1], ['neck14', 0, 1]],
  ['crgol', 145, ['sunb', 7, 2], ['sunp', 6, 2], ['ring15', 0, 1], ['neck15', 0, 1]],
  ['clgol', 155, ['halob', 7, 2], ['haloa', 6, 2], ['ring16', 0, 1], ['neck16', 0, 1]],
  ['islgol', 165, ['noerab', 7, 2], ['noeraa', 6, 2], ['ring17', 0, 1], ['neck17', 0, 1]],
  ['ashgnt', 175, ['iserb', 7, 2], ['isera', 6, 2], ['ring18', 0, 1], ['neck18', 0, 1]],
  ['mossg', 185, ['kairb', 7, 2], ['kaira', 6, 2], ['ring19', 0, 1], ['neck19', 0, 1]],   // 17장(82)
  ['barkg', 195, ['veyb', 7, 2], ['veya', 6, 2], ['ring20', 0, 1], ['neck20', 0, 1]],   // 18장(90)
  ['cliffg', 205, ['orwb', 7, 2], ['orwa', 6, 2], ['ring21', 0, 1], ['neck21', 0, 1]],   // 19장(98)
  ['canyg', 215, ['eilb', 7, 2], ['eila', 6, 2], ['ring22', 0, 1], ['neck22', 0, 1]],   // 20장(107)
  ['passg', 225, ['tesb', 7, 2], ['tesa', 6, 2], ['ring23', 0, 1], ['neck23', 0, 1]],   // 21장(115)
  ['meadg', 235, ['urvb', 7, 2], ['urvp', 6, 2], ['ring24', 0, 1], ['neck24', 0, 1]],   // 22장(122)
  ['reedg', 245, ['arvb', 7, 2], ['arvp', 6, 2], ['ring25', 0, 1], ['neck25', 0, 1]],   // 23장(198)
];
// 14 이동 속도 A/B: SPD=3.9 (기본 3.5)
const SPDQ = process.env.SPD ? `?spd=${process.env.SPD}` : '';
// 14b 가속 A/B: HASTE=0(없음) · 1(1단 물약 자동) · 2(1단+직업 2단 자동)
const HST = +(process.env.HASTE || 0), hasteInv = (cls: string): Record<string, number> => HST ? { haste2: 20, ...(HST > 1 ? { [CPOT[cls]]: 40 } : {}) } : {};
/** ONLY 에 form 을 넣으면 레벨에 맞는 변신을 켠 채로(201) */
const ONLY = process.env.ONLY?.split(','), CH2 = ['drown', 'priest', 'scale', 'obsid', 'pilgr', 'pyre', 'yeti', 'stgol', 'vgiant', 'mirage', 'husk', 'reefg', 'skygol', 'ashtr', 'brgol', 'crgol', 'clgol', 'islgol', 'ashgnt', 'mossg', 'barkg', 'cliffg', 'canyg', 'passg', 'meadg', 'reedg'];
const MIN = +(process.env.MIN || 5), MOVE = 3, CRIT = 1.06;
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

await startServer();
const b = await launch(), rows: { cls: string; k: string; sim: number; calc: number; ratio: number; stuck: number; deaths: number; red: number; why: string[]; errs: number }[] = [];
try {
  for (const cls of (Object.keys(CLS) as (keyof typeof CLS)[]).filter(c => !process.env.CLASS || process.env.CLASS.split(',').includes(c))) for (const [k, lv, w, a, r, n] of BANDS.filter(x => ONLY ? ONLY.includes(x[0]) : !CH2.includes(x[0]))) {
    const col = colOf(Math.max(TIER[w![0]], TIER[a![0]])), eq = { wep: g(w), arm: g(a), ring: g(r), neck: g(n) };
    const s = calcStats(lv, cls, eq, col), m = MD[k], hits = Math.ceil(m.hp / (Math.max(1, s.atk - m.def) * CRIT));
    const calc = m.xp * 60 / (hits * CLS[cls].cd + MOVE);
    // 02 측정(sim24)과 같은 저장본: 물약 500, 일일·출석 미완료 상태, 밸런스 버전 1
    const { page, errs } = await open(b, saveOf({ bv: 1, cls, lv, ...eq, col, inv: { red: 500, blue: 500, ...hasteInv(cls) }, daily: { date: '', prog: {}, got: {} }, att: { day: 2, date: 'x' }, opt: { hp: .5, ret: false, haste: HST > 0 }, pet: PET_SAVE, ...formSave(!!ONLY?.includes('form'), lv) }), false, SPDQ);
    const res = await page.evaluate(async ([k, MIN]) => {
      const { S } = (window as any).__game, P = S.P, home = () => S.mons.find((m: any) => m.key === k);
      P.x = home().sx; P.y = home().sy; P.hp = S.maxHp(); P.mp = S.maxMp(); P.auto = true;
      const lv0 = P.lv, xp0 = P.xp; let bossXp = 0, dead = false, deaths = 0, stuck = 0, last = 0, lastT = 0; const why: string[] = [];
      for (let t = 0; t < (MIN as number) * 60; t += .05) {
        const bl = S.mons.filter((m: any) => m.d?.boss && !m.dead), xb = P.xp, lb = P.lv, kb = P.kills; S.update(.05);
        const bk = bl.find((m: any) => m.dead); if (bk) { const gx = P.xp - xb + (P.lv > lb ? S.need(lb) : 0); bossXp += gx; why.push(`보스 ${bk.key} 처치 +${Math.round(gx)} (제외)`); }
        if (P.kills !== last) { last = P.kills; lastT = t; }
        if (t - lastT > 60) { stuck++; lastT = t; why.push(`t${Math.round(t)} dead=${!!P.dead} auto=${P.auto} q=${P.qAuto} pos=${P.x.toFixed(1)},${P.y.toFixed(1)} tgt=${P.tgt ? P.tgt.key + (P.tgt.dead ? '(죽음)' : '') : '-'} path=${P.path.length} lv=${P.lv}`); }
        if (P.dead && !dead) { dead = true; deaths++; }
        if (!P.dead && dead) { dead = false; P.x = home().sx; P.y = home().sy; P.auto = true; }
        if (Math.round(t * 20) % 200 === 0) await new Promise(r => setTimeout(r, 0));
      }
      let xp = P.xp - xp0; for (let l = lv0; l < P.lv; l++) xp += S.need(l);
      xp -= bossXp;   // 33: 사냥터 안 보스(와이번 등)를 잡은 경험치는 사냥 속도가 아니라 제외(5~8배로 튀던 칸)
      return { xpMin: xp / (MIN as number), stuck, deaths, red: P.inv.red, why };
    }, [k, MIN] as const);
    rows.push({ cls, k, sim: Math.round(res.xpMin), calc: Math.round(calc), ratio: +(res.xpMin / calc).toFixed(2), stuck: res.stuck, deaths: res.deaths, red: res.red, why: res.why, errs: errs.length });
    console.error(JSON.stringify(rows.at(-1)));
    await page.context().close();
  }
} finally { await b.close(); stopServer(); }

console.log('\n| 직업 | 사냥터 | 시뮬 분당 경험치 | 계산값 | 비율 | 멈춤 | 사망 | 남은 물약 | 오류 |\n|---|---|---|---|---|---|---|---|---|');
for (const r of rows) console.log(`| ${CLS[r.cls as 'knight'].n} | ${MD[r.k].n} | ${r.sim} | ${r.calc} | ${r.ratio} | ${r.stuck} | ${r.deaths} | ${r.red} | ${r.errs} |`);
for (const r of rows) for (const w of r.why) console.log(`기록 ${r.cls}/${r.k}: ${w}`);
const all = rows.map(r => r.ratio);
console.log(`\n중앙값 ${median(all).toFixed(2)} (현재 SIM_FACTOR ${SIM_FACTOR}) · 평균 ${(all.reduce((a, x) => a + x, 0) / all.length).toFixed(2)} · 범위 ${Math.min(...all)}~${Math.max(...all)}`);
for (const c of Object.keys(CLS)) console.log(`${CLS[c as 'knight'].n} 중앙값 ${median(rows.filter(r => r.cls === c).map(r => r.ratio)).toFixed(2)}`);
