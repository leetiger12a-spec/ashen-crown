// 289 처음 한 시간(브라우저 없이, 게임 시간): 새 게임을 시작해 [자동 진행]만 켠 아이(easy)와, 장비 바꾸기·미션 받기까지 누르는 아이(care)의 60분.
// 분마다 레벨·퀘스트·죽음을 적고, 새 일(레벨·퀘스트·새 스킬·새 장비·새 콘텐츠)이 하나도 없던 가장 긴 동안을 잼
// 사용: node tests/sim/first.ts   (MIN=60 CLASS=knight,archer,mage,lord WHO=easy,care SEED=3 LOG=1 · FROM=15 Q=9 그 레벨·퀘스트부터)
import './tshook.mjs';
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), M: any = await import('../../src/world/map.ts'), C: any = await import('../../src/data/content.ts'), T: any = await import('../../src/data/tips.ts'), N: any = await import('../../src/game/nove.ts').catch(() => null);
const E = process.env, MIN = +(E.MIN || 60), WHO = (E.WHO || 'easy,care').split(','), CL = (E.CLASS || 'knight,archer,mage,lord').split(','); let sd = +(E.SEED || 3); Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P, T0 = JSON.stringify(P), M0 = S.mons.map((m: any) => ({ ...m }));
export interface First { who: string; cls: string; at: Record<number, number>; d15: number; dull: number; dullAt: number; dead: number; quests: number; lv: number; log: string[]; bored: string }
export function first(cls: string, who: string, seed: number): First {
  sd = seed; Object.assign(P, JSON.parse(T0)); S.mons.length = 0; S.mons.push(...M0.map((m: any) => ({ ...m }))); P.cls = cls; const w0 = C.CLS[cls].start?.[0] ?? P.wep?.id; if (w0 && P.wep) P.wep = { ...P.wep, id: w0 }; P.hp = S.maxHp(); P.mp = S.maxMp(); P.x = S.START.x; P.y = S.START.y; N?.startNove(); let nd = 0; if (E.FROM) { P.lv = +E.FROM; P.q.i = +(E.Q || 9); P.wep = { ...P.wep, id: 'great' }; P.arm = { id: 'chain', e: 0, g: 2 }; } S.startQuestAuto();
  const at: Record<number, number> = {}, log: string[] = []; let d15 = 0, last = 0, dull = 0, dullAt = 0, dead = 0, bored = '', lv = P.lv, qi = P.q.i, bw = '', now = ''; const news = (t: number, s: string) => { if (last < (at[15] ?? 1e9) * 60) d15 = Math.max(d15, t - last); if (t - last > dull) { dull = t - last; dullAt = last; bored = `${now} → ${s}`; } last = t; now = s; log.push(`${(t / 60).toFixed(1)}분 Lv ${P.lv} ${s}`); };
  const open = (l: number) => Object.values(T.TIPS as Record<string, { n: string; lv?: number }>).filter(x => x.lv === l).map(x => x.n), skill = (l: number) => (C.CLS[cls].sk as string[] ?? []).filter((k: string) => (C.SK[k]?.lv ?? 0) === l).map((k: string) => C.SK[k].n);
  for (let t = 0; t < MIN * 60; t += .05) {
    S.update(.05); if (P.dead) { dead++; news(t, '쓰러짐'); for (let i = 0; i < 400 && P.dead; i++) S.update(.05); if (P.dead) { P.dead = 0; P.hp = S.maxHp(); P.x = S.START.x; P.y = S.START.y; } S.startQuestAuto(); }
    if (P.lv !== lv) { lv = P.lv; at[lv] = +(t / 60).toFixed(1); news(t, ['레벨', ...skill(lv), ...open(lv)].join(' · ')); } if (P.q.i !== qi) { qi = P.q.i; news(t, `퀘스트 ${qi} 「${C.QUESTS[qi]?.n ?? ''}」`); }
    if (N && P.nv.d.length !== nd) { nd = P.nv.d.length; news(t, `첫걸음 ${P.nv.d.at(-1)} (잡은 수 ${P.kills})`); }
    if (Math.round(t * 20) % 100 === 0) { if (!P.auto || !P.qAuto) S.startQuestAuto(); if (who === 'care') { S.equipBest(); for (let i = 0; i < 12; i++) try { G.claimMission(i); } catch { /* 없음 */ } } const w = `${P.wep?.id}${P.arm?.id ?? ''}`; if (w !== bw) { if (bw) news(t, `장비 ${w}`); bw = w; } }
  }
  if (MIN * 60 - last > dull) { dull = MIN * 60 - last; dullAt = last; bored = `${now} → 끝`; }
  if (!at[15]) d15 = Math.max(d15, MIN * 60 - last);
  return { who, cls, at, d15: +(d15 / 60).toFixed(1), dull: +(dull / 60).toFixed(1), dullAt: +(dullAt / 60).toFixed(1), dead, quests: P.q.i, lv: P.lv, log, bored };
}
if (process.argv[1]?.endsWith('tests/sim/first.ts')) {
  const mk = [2, 3, 5, 8, 10, 15, 20, 25, 30]; console.log(`| 누구 | 직업 | ${mk.map(l => `Lv ${l}`).join(' | ')} | 60분 레벨 | 퀘스트 | 쓰러짐 | Lv 15 전 빈 동안 | 새 일 없던 가장 긴 동안 |\n|${'---|'.repeat(mk.length + 7)}`);
  for (const w of WHO) for (const c of CL) { const r = first(c, w, +(E.SEED || 3)); console.log(`| ${w} | ${C.CLS[c].n} | ${mk.map(l => r.at[l] ?? '-').join(' | ')} | ${r.lv} | ${r.quests} | ${r.dead} | ${r.d15}분 | ${r.dull}분(${r.dullAt}분부터: ${r.bored}) |`); if (E.LOG) console.log(r.log.join('\n')); }
}
