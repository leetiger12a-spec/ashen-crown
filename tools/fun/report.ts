// 재미 대리 지표 4가지 (자기개선 루프 v2 ① 측정). 브라우저 없이 게임 로직(state.ts)을 게임 시간으로 돌린다.
// 사용: node tools/fun/report.ts            → 표 출력 (약 2분)
//       node tools/fun/report.ts --write    → docs/loop/state.md 의 '재미 지표' 칸을 숫자로 갱신
//       PLOG=<기록 코드 파일> node tools/fun/report.ts   → 게임 '기록 보내기' 코드(PL1-…)도 요약
// 기준 범위는 tools/fun/ranges.ts (루프가 고치지 않음). 시드 고정이라 같은 코드면 같은 숫자.
import '../../tests/sim/tshook.mjs';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { RANGE } from './ranges.ts';

let sd = 1; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), M: any = await import('../../src/world/map.ts');
const { MD } = await import('../../src/data/defs.ts'), { QUESTS, SK, CLS } = await import('../../src/data/content.ts'), B = await import('../../src/data/balance.ts');
const { decodeLog, summarize } = await import('../../src/game/playlog.ts');
G.initProgress(); S.hooks.shop = () => { };
const P = S.P, med = (a: number[]) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : 0; };
const t0 = Date.now();

// 1) 보상 간격 + 반복도: 새 캐릭터(기사) 퀘스트 자동 60분
const QMIN = +(process.env.QMIN || 60);
S.load(); S.setClass('knight'); P.lv = 1; P.q.i = 0; P.q.c = 0; P.kills = 0; P.inv.red = 3000; P.inv.blue = 3000; P.path = []; P.tgt = null; P.dead = 0; P.npc = false; P.auto = false; P.qAuto = false;
P.x = S.START.x; P.y = S.START.y; P.hp = S.maxHp(); P.mp = S.maxMp();
let drops = 0; const msg0 = S.hooks.msg; S.hooks.msg = (t: string, c?: string) => { if (/획득/.test(t) && !/물약/.test(t)) drops++; msg0(t, c); };   // 물약 줍기는 보상으로 안 침
const byKey: Record<string, number> = {}, seen = new Set<number>([M.zoneOf(P.x, P.y)]);
let lvUps = 0, zones = 0, lv = P.lv, kills = 0, deaths = 0;
S.startQuestAuto();
for (let t = 0; t < QMIN * 60; t += .05) {
  const alive = new Set(S.mons.filter((m: any) => !m.dead)); S.update(.05);
  if (P.kills !== kills) { kills = P.kills; for (const m of S.mons) if (m.dead && alive.has(m)) byKey[m.key] = (byKey[m.key] || 0) + 1; }
  if (P.lv > lv) { lvUps += P.lv - lv; lv = P.lv; }
  const z = M.zoneOf(P.x, P.y); if (!seen.has(z)) { seen.add(z); zones++; }
  if (P.dead) { deaths++; P.dead = 0; P.hp = S.maxHp(); P.x = S.START.x; P.y = S.START.y; S.startQuestAuto(); }
}
S.hooks.msg = msg0;
const rewards = lvUps + drops + zones, rewardGap = rewards ? QMIN / rewards : QMIN;
const kTot = Object.values(byKey).reduce((a, b) => a + b, 0), top = Object.entries(byKey).sort((a, b) => b[1] - a[1])[0] || ['-', 0];
const repeatTop = kTot ? top[1] / kTot : 1;

// 1b) 보상 간격(후반): 10레벨 구간별 1레벨당 사냥 시간 = need ÷ 분당 경험치 (balance.ts 공식 그대로)
const lvBands: { a: number; min: number }[] = [];
for (let a = 1; a < 230; a += 10) { let s = 0; for (let l = a; l < a + 10; l++) s += B.need(l) / B.huntXpMin(l); lvBands.push({ a, min: s / 10 }); }

// 2) 난이도 띠: 보스 6종 × 4직업, 실제 전투 로직 (장비는 tests/sim/boss.ts 표와 같음)
type Gr = [string, number, number];
const BOSSES: [string, number, Gr, Gr][] = [['wyrm', 22, ['great', 6, 1], ['plate', 3, 1]], ['queen', 40, ['ember', 8, 2], ['tidep', 5, 2]], ['aurel', 70, ['rimeb', 8, 2], ['stormp', 5, 2]], ['orden', 100, ['starb', 8, 2], ['originp', 5, 2]], ['solen', 140, ['dawnb', 8, 2], ['sunp', 5, 2]], ['eil', 210, ['orwb', 8, 2], ['eila', 5, 2]], ['urva', 230, ['tesb', 8, 2], ['urvp', 5, 2]]];
const bossRows: { k: string; t: number; deaths: number; n: number }[] = [];
for (const [k, blv, w, a] of BOSSES) {
  const T: number[] = []; let dN = 0;
  for (const c of Object.keys(CLS)) {
    S.load(); S.setClass(c); P.lv = blv; P.wep = { id: w[0], e: w[1], g: w[2] }; P.arm = { id: a[0], e: a[1], g: a[2] }; P.inv.red = 500; P.inv.blue = 500; P.opt.hp = .5; P.opt.ret = false; P.dead = 0; P.path = []; P.qAuto = false;
    const boss = S.mons.find((m: any) => m.key === k); if (!boss) continue;
    boss.dead = false; boss.hp = boss.mhp ?? boss.d.hp; P.x = boss.x - 3; P.y = boss.y + 3; P.hp = S.maxHp(); P.mp = S.maxMp(); P.auto = true; P.tgt = boss;
    let t = 0; for (; t < 300; t += .05) { S.update(.05); if (P.dead || boss.dead) break; }
    if (P.dead) dN++; else if (boss.dead) T.push(t); else T.push(300);
  }
  bossRows.push({ k, t: Math.round(med(T)), deaths: dN, n: Object.keys(CLS).length });
}
const bossKill = med(bossRows.map(r => r.t)), bossDeath = bossRows.reduce((s, r) => s + r.deaths, 0) / bossRows.reduce((s, r) => s + r.n, 0);

// 3) 할 거리: 10레벨 구간마다 새로 열리는 몬스터 종·보스·퀘스트·직업당 스킬
const nCls = Object.keys(CLS).length, content: { a: number; n: number; mon: number; boss: number; q: number; sk: number }[] = [];
for (let a = 1; a <= 221; a += 10) {   // 119: 21장까지(구간 221~230)
  const inB = (l: number) => l >= a && l < a + 10, mds = Object.values(MD) as any[];
  const mon = mds.filter(m => !m.boss && inB(m.lv)).length, boss = mds.filter(m => m.boss && inB(m.lv)).length;
  const q = (QUESTS as any[]).filter(x => x.t && MD[x.t] && inB(MD[x.t].lv)).length, sk = Math.round((SK as any[]).filter(s => inB(s.lv)).length / nCls);
  content.push({ a, mon, boss, q, sk, n: mon + boss + q + sk });
}
const thin = content.filter(c => c.n < RANGE.contentPerBand.min);

// 판정
const ok = (v: number, r: { min?: number; max?: number }) => (r.min === undefined || v >= r.min) && (r.max === undefined || v <= r.max);
const slowLv = lvBands.filter(b => b.min > RANGE.lvUpMin.max);
const M4 = [
  ['보상 간격(초반 60분)', `${rewardGap.toFixed(2)}분 (레벨업 ${lvUps}·드롭 ${drops}·새 장소 ${zones}, 사망 ${deaths})`, ok(rewardGap, RANGE.rewardGapMin), `≤ ${RANGE.rewardGapMin.max}분`],
  ['보상 간격(1레벨당 사냥)', `최대 ${Math.round(Math.max(...lvBands.map(b => b.min)))}분 (기준 밖 구간 ${slowLv.length}: ${slowLv.map(b => `Lv${b.a}~`).join(' ') || '없음'})`, !slowLv.length, `≤ ${RANGE.lvUpMin.max}분`],
  ['난이도 띠: 보스 처치', `중앙값 ${bossKill}초`, ok(bossKill, RANGE.bossKillSec), `${RANGE.bossKillSec.min}~${RANGE.bossKillSec.max}초`],
  ['난이도 띠: 보스 사망률', `${Math.round(bossDeath * 100)}%`, ok(bossDeath, RANGE.bossDeath), `≤ ${RANGE.bossDeath.max * 100}%`],
  ['반복도', `${Math.round(repeatTop * 100)}% (${MD[top[0]]?.n || top[0]} ${top[1]}/${kTot})`, ok(repeatTop, RANGE.repeatTop), `≤ ${RANGE.repeatTop.max * 100}%`],
  ['할 거리', `기준 밖 구간 ${thin.length}/${content.length}${thin.length ? ' (' + thin.map(c => `Lv${c.a}~ ${c.n}`).join(', ') + ')' : ''}`, !thin.length, `구간당 ≥ ${RANGE.contentPerBand.min}`],
] as const;
const out: string[] = ['| 지표 | 값 | 기준 | 판정 |', '|---|---|---|---|', ...M4.map(([n, v, g, r]) => `| ${n} | ${v} | ${r} | ${g ? '안' : '**밖**'} |`)];
out.push('', '보스별(4직업): ' + bossRows.map(r => `${MD[r.k].n} ${r.t}초 사망 ${r.deaths}/${r.n}`).join(' · '));
out.push('1레벨당 사냥(분): ' + lvBands.map(b => `${b.a}~ ${Math.round(b.min)}`).join(' · '));
out.push('구간별 할 거리(몬스터+보스+퀘스트+스킬): ' + content.map(c => `${c.a}~ ${c.n}`).join(' · '));
const pf = process.env.PLOG;
if (pf && existsSync(pf)) { const l = decodeLog(readFileSync(pf, 'utf8')); out.push('', l ? '플레이 기록: ' + summarize(l, readFileSync(new URL('../../src/main.ts', import.meta.url), 'utf8')) : '플레이 기록: 코드가 틀림'); }
else out.push('', '플레이 기록: 받은 코드 없음 (게임 설정 → 기록 보내기 코드를 PLOG 파일로)');
out.push(`측정 ${Math.round((Date.now() - t0) / 1000)}초, 범위 밖 ${M4.filter(m => !m[2]).length}개`);
console.log(out.join('\n'));

if (process.argv.includes('--write')) {
  const f = new URL('../../docs/loop/state.md', import.meta.url), s = readFileSync(f, 'utf8'), A = '<!-- fun:start -->', Z = '<!-- fun:end -->';
  const i = s.indexOf(A), j = s.indexOf(Z); if (i < 0 || j < 0) throw new Error('state.md 에 fun 표시가 없음');
  writeFileSync(f, s.slice(0, i + A.length) + '\n' + out.join('\n') + '\n' + s.slice(j));
}
