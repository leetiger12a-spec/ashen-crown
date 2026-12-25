// 205 고레벨 구간 시뮬레이션(브라우저 없이): 레벨 × 네 직업의 사냥터·보스·지하던전 분당 경험치와 난이도
// 차림: GEAR=old 헤스린 세트(Lv 250) · fit 그 레벨에서 바로 앞 단계 세트. 무기 +8·갑옷 +6(희귀), 반지·목걸이 고급, 컬렉션 절반, 동료 12단계, 인형 1단계(첨탑 시뮬의 "보통"과 같음)
// 사용: node tests/sim/high.ts   (WHAT=field,boss,depth,ref · LV=260,300,496 · CLASS=knight · MIN=사냥 분 · N=보스 시행 수 · GEAR=old,fit · FORM=1 변신 켬)
import './tshook.mjs';
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), A: any = await import('../../src/game/arena.ts'), B: any = await import('../../src/data/balance.ts'), C: any = await import('../../src/data/content.ts'), D: any = await import('../../src/data/defs.ts'), DP: any = await import('../../src/game/depths.ts'), H: any = await import('../../src/data/high.ts').catch(() => null);
const E = process.env, WHAT = (E.WHAT || 'field,boss,depth').split(','), LV = (E.LV || '260,300,350,400,450,496,550,600').split(',').map(Number), MIN = +(E.MIN || 6), N = +(E.N || 3), GEAR = (E.GEAR || 'fit').split(','), CL = Object.keys(C.CLS).filter(c => !E.CLASS || E.CLASS.split(',').includes(c));
const med = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : NaN; };
let sd = 7; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P, T0 = JSON.stringify(P), ALL = [...S.mons];
const OLD = ['hesb', 'hesa', 'ring25', 'neck25'], setAt = (lv: number, g: string) => g === 'old' || !H || lv < 300 ? OLD : H.tierIds(Math.max(0, H.tierOf(lv) - (lv % 50 === 0 ? 1 : 0))) ?? OLD;   // 단계 레벨에 막 닿았을 때는 앞 단계 차림
const cols = C.COLS.flatMap((c: any, i: number) => i % 2 === 0 && i < 72 ? c.req.map((_: any, j: number) => `${i}:${j}`) : []);
const setup = (cls: string, lv: number, g: string) => {
  if (A.AR.mode) A.leave(); S.mons.length = 0; S.mons.push(...ALL); Object.assign(P, JSON.parse(T0)); const s = setAt(lv, g);
  Object.assign(P, { cls, lv, xp: 0, hz: 0, zs: [], qAuto: false, dead: false, tgt: null, path: [], wep: { id: s[0], e: 8, g: 2 }, arm: { id: s[1], e: 6, g: 2 }, ring: { id: s[2], e: 0, g: 1 }, neck: { id: s[3], e: 0, g: 1 }, inv: { red: 9000, blue: 9000 }, col: cols, pet: { lv: 12, on: true }, doll: { lv: { dusk: 1 }, cur: 'dusk' }, bufs: {}, form: '' });
  if (E.FORM) { const f = B.FORMS.filter((x: any) => x.lv <= lv).at(-1); P.form = f.id; P.bufs = { form: 1e6 }; }
  P.opt.hp = .5; P.opt.ret = false; P.x = 15.5; P.y = 42.5; for (let i = 0; i < 60; i++) S.update(.05); P.hp = S.maxHp(); P.mp = S.maxMp(); P.inv.red = 9000; S.hiSync?.();
};
/** 제자리 가까이만 셈해 빠르게 */
const only = (x: number, y: number) => { const L = S.mons.filter((m: any) => m.inst || Math.hypot(m.sx - x, m.sy - y) < 26); S.mons.length = 0; S.mons.push(...L); };
const hunt = (home: { x: number; y: number }, lv: number, rise?: () => void) => {
  P.x = home.x; P.y = home.y; P.auto = true; let xp = 0, dead = 0, lo = 1, kills = 0; const k0 = P.kills;
  for (let t = 0; t < MIN * 60; t += .05) { const x0 = P.xp, l0 = P.lv; S.update(.05); let g = P.xp - x0; if (P.lv !== l0) { g += S.need(l0); P.lv = l0; } if (g > 0) xp += g; lo = Math.min(lo, P.hp / S.maxHp()); if (P.dead) { dead++; P.dead = false; P.hp = S.maxHp(); P.x = home.x; P.y = home.y; rise?.(); P.auto = true; } }
  kills = P.kills - k0; return { xp: xp / MIN, dead, lo, kills: kills / MIN, pot: (9000 - P.inv.red) / MIN };
};
const row = (w: string, lv: number, g: string, cls: string, r: any) => console.log(`| ${w} | ${lv} | ${g === 'old' ? 'Lv 250 세트' : '앞 단계 세트'} | ${C.CLS[cls].n} | ${Math.round(r.xp / 1000).toLocaleString()}천 | ${(r.xp / B.huntXpMin(lv)).toFixed(2)} | ${(S.need(lv) / r.xp).toFixed(0)}분 | ${r.kills.toFixed(1)} | ${r.pot.toFixed(1)} | ${r.dead} | ${Math.round(r.lo * 100)}% |`);
const head = '| 곳 | 내 Lv | 차림 | 직업 | 분당 경험치 | 기준식 대비 | 1레벨 | 분당 처치 | 분당 물약 | 쓰러짐 | 최저 체력 |\n|---|---|---|---|---|---|---|---|---|---|---|';
if (WHAT.includes('ref')) { console.log(head); for (const cls of CL) { setup(cls, 246, 'old'); Object.assign(P, { wep: { id: 'arvb', e: 8, g: 2 }, arm: { id: 'arvp', e: 6, g: 2 } }); const h = ALL.find((m: any) => m.key === 'reedg'); only(h.sx, h.sy); row('노을 갈대 벌판', 246, 'old', cls, hunt({ x: h.sx, y: h.sy }, 246)); } }
if (WHAT.includes('field') && H) for (const z of (E.Z || '60,61,62').split(',').map(Number)) { console.log(`\n### ${D.ZN[z]}\n${head}`); for (const lv of LV) for (const g of GEAR) for (const cls of CL) { sd = 7; setup(cls, lv, g); const L = ALL.filter((m: any) => m.d.z === z && !m.d.boss), h = L[L.length >> 1]; only(h.sx, h.sy); row(D.ZN[z], lv, g, cls, hunt({ x: h.sx, y: h.sy }, lv)); } }
if (WHAT.includes('depth')) { console.log('\n### 지하던전 1층\n' + head); for (const lv of LV) for (const g of GEAR) for (const cls of CL) { sd = 7; setup(cls, lv, g); S.mons.length = 0; DP.enterDepth(); const s = { x: P.x, y: P.y }; row('지하던전 1층', lv, g, cls, hunt(s, lv)); } }
if (WHAT.includes('boss') && H) { console.log('\n### 보스\n| 보스 | 내 Lv | 차림 | 직업 | 처치 초 | 처치 | 쓰러짐 | 물약 | 최저 체력 |\n|---|---|---|---|---|---|---|---|---|'); for (const k of (E.BOSS || Object.keys(D.MD).filter(k => D.MD[k].boss && D.MD[k].hi !== undefined).join()).split(',')) for (const lv of LV) for (const g of GEAR) for (const cls of CL) {
  const R = Array.from({ length: N }, (_, i) => { sd = 7 + i * 101; setup(cls, lv, g); const b = ALL.find((m: any) => m.key === k)!; only(b.sx, b.sy); if (b.dead) { b.dead = false; } Object.assign(b, { x: b.sx, y: b.sy, hp: b.d.hp * (B.BOSS.hpMul[k] || 1), mhp: b.d.hp * (B.BOSS.hpMul[k] || 1), st: 'idle', rage: false, dot: undefined, stun: 0, weak: 0, mk: 0, slow: 0, sl: 0, sp: 4, rd: false }); P.x = b.x; P.y = b.y + 5; P.auto = true; P.tgt = b; let t = 0, lo = 1, dead = 0; for (; t < 400; t += .05) { S.update(.05); lo = Math.min(lo, P.hp / S.maxHp()); if (P.dead) { dead = 1; break; } if (b.dead) break; } return { t, ok: b.dead, dead, lo, pot: 9000 - P.inv.red }; });
  console.log(`| ${D.MD[k].n} | ${lv} | ${g} | ${C.CLS[cls].n} | ${Math.round(med(R.filter(r => r.ok).map(r => r.t)))} | ${R.filter(r => r.ok).length}/${N} | ${R.filter(r => r.dead).length} | ${med(R.map(r => r.pot))} | ${Math.round(med(R.map(r => r.lo)) * 100)}% |`); } }
