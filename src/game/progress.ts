// 성장 시스템: 메인 퀘스트 자동 진행, 일일 미션, 출석, 오프라인 보상, 컬렉션
import { josa } from '../data/josa';
import { IT, MD } from '../data/defs';
import { QUESTS, MISSIONS, ATTEND, COLS, GRADE, ACH, ACH_TIER, type Reward, type AchDef } from '../data/content';
import { xpMul, OFFLINE, huntXpMin, huntGoldMin, BOUNTY, bountyReward, DEX, DEXC, TOWER, END9 } from '../data/balance';
import { later, P, fx, hooks, mons, gainXp, addGear, save, canSave, RUN, type Plan } from './state';
import { nvCheck } from './nove.ts';
import { questN, skipOld } from '../data/questfix.ts';

export const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export const quest = () => QUESTS[P.q.i] || null;
/** 111 퀘스트 장별 진행: 보스 처치 퀘스트가 장의 끝. 첫 두 구간(용·리치)은 1장. {ch: 장, n: 이 장에서 끝낸 수, of: 이 장 퀘스트 수} */
let qEnds: number[] = [];
export function questCh(i = P.q.i) {
  if (!qEnds.length) QUESTS.forEach((q, j) => { if (q.k === 'kill' && MD[q.t!]?.boss) qEnds.push(j); });
  if (i >= QUESTS.length) return null;
  const s = qEnds.findIndex(e => e >= i); if (s < 0) return null;
  const ch = Math.max(1, s), st = ch === 1 ? 0 : qEnds[s - 1] + 1, en = qEnds[ch === 1 ? Math.max(1, s) : s];
  return { ch, n: i - st, of: en - st + 1 };
}
export const questDone = () => { const q = quest(); return !!q && (q.k === 'level' ? P.lv >= q.c : P.q.c >= q.c); };

export function rewardText(r: Reward) {
  const a: string[] = [];
  if (r.xp) a.push(`경험치 ${qxp(r.xp).toLocaleString()}`); if (r.min) a.push(`경험치 ${minXp(r.min).toLocaleString()}`);
  if (r.gold) a.push(`${r.gold.toLocaleString()} 골드`);
  for (const k in r.items || {}) a.push(`${IT[k].n} ×${r.items![k]}`);
  if (r.gear) a.push(`[${GRADE[r.gear.g].n}] ${IT[r.gear.id].n}`);
  return a.join(' · ');
}
export function give(r: Reward) {
  if (r.gold) P.gold += r.gold;
  for (const k in r.items || {}) P.inv[k] = (P.inv[k] || 0) + r.items![k];
  if (r.gear) addGear(r.gear.id, r.gear.g);
  if (r.xp) gainXp(qxp(r.xp)); if (r.min) gainXp(minXp(r.min));
}
// 보상 경험치는 경험치 곡선 배율만큼 늘려 준다 (곡선이 바뀌어도 체감 유지)
export const qxp = (v: number) => Math.round(v * xpMul(P.lv));

/** 253 내 레벨에서 사냥 m 분어치 경험치 */
export const minXp = (m: number) => Math.round(huntXpMin(P.lv) * m);

/* ---------- 퀘스트 ---------- */
/** 253 7부 엔딩: 마지막 퀘스트를 마치면 한 번 */
function ending(e: 'end9') { if (P[e]) return; P[e] = 1; P.gold += END9.gold; P.inv.bsw = (P.inv.bsw || 0) + END9.bsw; P.inv.bsa = (P.inv.bsa || 0) + END9.bsa; hooks.msg('7부 「밤」을 마쳤다!', '#ffe0a8'); }
/** 253 지금까지 들은 7부 이야기(다시 보기) */
export const tales = () => { const n = QUESTS.slice(0, P.q.i); return n.filter(q => q.say).map(q => ({ n: q.n, say: q.say! })); };
function claimQuest() {
  const q = quest(); if (!q || !questDone()) return;
  give(q.r); hooks.msg(`퀘스트 완료: ${q.n} — ${rewardText(q.r)}`, '#ffd27a');
  fx.push({ k: 'quest', x: P.x, y: P.y }); fx.push({ k: 'num', x: P.x, y: P.y, s: '퀘스트 완료', c: '#ffd27a', big: true });
  P.q.i++; P.q.c = 0; skipOld(P.q, QUESTS); mission('quest'); if (q.say) hooks.tale(q.say); if (q.end) ending(q.end);
  const n = quest(); if (n) hooks.msg(`새 퀘스트: ${n.n}`, '#e8d6a8'); else { hooks.msg('모든 메인 퀘스트를 마쳤다. 잿빛 왕관의 주인이 되었다!', '#ffb070'); P.qAuto = false; }
  save(); hooks.dirty();
  if (questDone()) later(.9, claimQuest);
}
/* 188 수련: 퀘스트 자동 진행 중 보스에게 지면 레벨을 2 올린 뒤 다시 도전(같은 보스에게 끝없이 다시 가서 쓰러지던 문제) */
export const train = { i: -1, lv: 0 };
export function fell() {
  const q = quest(); if (!q || q.k !== 'kill' || !MD[q.t!].boss || !trainKey()) return;
  if (train.i === P.q.i && P.lv < train.lv) return;   // 수련하다 쓰러진 것은 세지 않음
  train.i = P.q.i; train.lv = P.lv + 2; hooks.msg(`${josa(MD[q.t!].n, '은')} 아직 버겁다. Lv ${train.lv}까지 사냥한다.`, '#ffd27a');
}
/** 다음 지역 포털이나 보스에 레벨이 모자랄 때: 그 레벨까지 수련 */
export function short(lv: number) {
  if (lv <= P.lv || !trainKey() || (train.i === P.q.i && train.lv >= lv)) return;
  train.i = P.q.i; train.lv = lv; hooks.msg(`「${quest()?.n}」은(는) Lv ${lv}부터. 그때까지 사냥한다.`, '#ffd27a');
}
/** 수련 상대: 지나온 퀘스트의 몬스터 중 내 레벨 이하에서 가장 센 것 */
function trainKey(): string | null {
  let best: string | null = null;
  for (const q of QUESTS.slice(0, P.q.i)) if (q.k === 'kill' && !MD[q.t!].boss && MD[q.t!].lv <= P.lv && (!best || MD[q.t!].lv >= MD[best].lv)) best = q.t!;
  return best;
}
// 자동 사냥에 넘기는 목표
export function plan(): Plan | null {
  const q = quest();
  if (!q) {   // 이야기 뒤: 오늘의 토벌 의뢰 → 다 끝나면 현상금이 남은 보스
    const i = bountyNext(); if (i >= 0) return { k: 'kill', key: P.bounty.list[i].k };
    const bk = bossNext(); return bk ? { k: 'kill', key: bk } : null;
  }
  if (q.k === 'talk') return { k: 'talk' };
  if (q.k === 'kill') {
    if (train.i === P.q.i && P.lv < train.lv) { const key = trainKey(); if (key) return { k: 'kill', key }; }
    return { k: 'kill', key: q.t! };
  }
  if (P.lv >= 20) { const key = trainKey(); if (key) return { k: 'kill', key }; }   // 188 뒤쪽 장의 「레벨 달성」: 늘 Lv 17 임프에게 가던 문제
  return { k: 'zone', z: P.lv < 5 ? 1 : P.lv < 10 ? 2 : P.lv < 16 ? 3 : 4 };
}

/* ---------- 일일 미션 ---------- */
function dailyReset() { const t = today(); if (P.daily.date !== t) P.daily = { date: t, prog: {}, got: {} }; }
function mission(ev: string) {
  dailyReset();
  for (const m of MISSIONS) {   // 121: 같은 사건을 세는 미션이 여럿일 수 있음(첨탑 1층·10층)
    if ((m.ev ?? m.id) !== ev) continue;
    const was = P.daily.prog[m.id] || 0; P.daily.prog[m.id] = was + 1;
    if (was < m.c && was + 1 >= m.c) hooks.msg(`일일 미션 달성: ${m.n} · 미션에서 받기`, '#9fe8ff');
  }
}
/* ---------- 29 몬스터 도감 ---------- */
export const dexTiers = (k: string) => MD[k].boss ? DEX.boss : DEX.tiers;
export function dexReward(k: string, t: number): Reward {
  const items: Record<string, number> = t === 0 ? { red: 10 } : t === 1 ? { [MD[k].lv % 2 ? 'sw' : 'sa']: 1 } : { [MD[k].lv % 2 ? 'bsw' : 'bsa']: 1 };
  return { gold: Math.round(MD[k].lv * DEX.gold * DEX.mul[t]), items };
}
export const dexCan = (k: string) => { const t = P.dexG[k] || 0; return t < 3 && (P.dex[k] || 0) >= dexTiers(k)[t]; };
export const dexReady = () => Object.keys(MD).filter(dexCan).length;
export function claimDex(k: string) {
  if (!dexCan(k)) return; const t = P.dexG[k] || 0, r = dexReward(k, t);
  P.dexG[k] = t + 1; give(r); hooks.msg(`도감 ${MD[k].n} ${t + 1}단계: ${rewardText(r)}`, '#9fe8ff'); hooks.sfx('quest'); save(); hooks.dirty();
}
/** 43 도감 구간: 보스마다 (이전 보스 지역, 이 보스 지역] 의 모든 종 */
export const dexChapters = () => { const bs = Object.keys(MD).filter(k => MD[k].boss && MD[k].z !== 8).sort((a, b) => MD[a].lv - MD[b].lv); return bs.map((b, i) => ({ b, keys: Object.keys(MD).filter(k => MD[k].z !== 8 && MD[k].z! <= MD[b].z! && (i === 0 || MD[k].z! > MD[bs[i - 1]].z!)).sort((x, y) => MD[x].lv - MD[y].lv) })); };
// 120 도감 장별 탭: 종 → 장 (그 종이 든 보스 구간의 보스 처치 퀘스트가 속한 장, 퀘스트 없으면 1장)
const mobChs: Record<string, number> = {};
export function mobCh(k: string) {
  if (!Object.keys(mobChs).length) for (const c of dexChapters()) { const qi = QUESTS.findIndex(q => q.k === 'kill' && q.t === c.b), ch = qi >= 0 ? questCh(qi)?.ch ?? 1 : 1; for (const m of c.keys) mobChs[m] = ch; }
  return mobChs[k] ?? 1;
}
const dexChNeed = (keys: string[]) => Math.min(...keys.map(k => P.dexG[k] || 0));   // 구간에서 가장 낮은 별 수
export const dexChCan = (b: string, keys: string[]) => { const g = P.dexC[b] || 0; return g < 2 && dexChNeed(keys) >= (g ? 3 : 1); };
export const dexChReward = (b: string, g: number): Reward => ({ gold: MD[b].lv * DEXC.gold[g], items: g ? { bsw: 1, bsa: 1 } : { sw: 1, sa: 1 } });
export const dexChReady = () => dexChapters().filter(c => dexChCan(c.b, c.keys)).length;
export function claimDexCh(b: string) {
  const c = dexChapters().find(x => x.b === b); if (!c || !dexChCan(b, c.keys)) return; const g = P.dexC[b] || 0, r = dexChReward(b, g);
  P.dexC[b] = g + 1; give(r); hooks.msg(`도감 ${MD[b].n} 구간 ${g ? '완전 ' : ''}완성: ${rewardText(r)}`, '#9fe8ff'); hooks.sfx('quest'); save(); hooks.dirty();
}
export const missionOpen = () => MISSIONS.filter(m => P.lv >= (m.lv || 0));   // 28
export const missionReady = () => { dailyReset(); return missionOpen().filter(m => (P.daily.prog[m.id] || 0) >= m.c && !P.daily.got[m.id]).length; };
export function claimMission(id: string) {
  dailyReset(); const m = MISSIONS.find(x => x.id === id)!;
  if ((P.daily.prog[id] || 0) < m.c || P.daily.got[id]) return;
  P.daily.got[id] = true; if (P.nv) P.nv.m = 1; give(m.r); hooks.msg(`미션 보상: ${rewardText(m.r)}`, '#9fe8ff'); save(); hooks.dirty();
}

/* ---------- 업적 ---------- */
export function achVal(a: AchDef): number {
  switch (a.k) {
    case 'kills': return P.kills; case 'lv': return P.lv; case 'boss': return P.boss; case 'maxE': return P.maxE;
    case 'col': return P.col.length; case 'q': return questN(P.q, QUESTS); case 'bestG': return Math.max(P.bestG, P.wep?.g || 0, P.arm?.g || 0);
    case 'dun': return P.dun ? 1 : 0; case 'lich': return P.bossK.lich || 0; case 'tower': return P.tower.best; case 'towerT': return P.tower.rec ? Math.max(0, TOWER.bossTime - P.tower.rec) : 0; case 'pet': return P.pet.lv;   // 112 towerT: 정상(150층) 남긴 초
    case 'minE': return Math.min(P.wep?.e || 0, P.arm?.e || 0); case 'bty': return P.bounty.n; case 'hard': return Object.keys(P.hard.clr || {}).length;
    case 'beacon': return P.beacon.n || 0; case 'dusk': return Math.floor((P.dusk.tot || 0) / 60); case 'raid': return P.raid.n || 0; case 'lgd': return Object.keys(P.lgd.n).length; case 'mimic': return P.roam.n.gob; case 'fstar': return P.roam.n.star; case 'pedl': return P.roam.n.mer; case 'dexc': return Object.values(P.dexC).filter(v => v > 0).length;   // 93
  }
}
export const achReady = () => ACH.filter(a => !P.ach.includes(a.id) && achVal(a) >= a.c).length;
export function claimAch(id: string) {
  const a = ACH.find(x => x.id === id); if (!a || P.ach.includes(id) || achVal(a) < a.c) return;
  P.ach.push(id); give(a.r); hooks.msg(`업적 달성 「${a.n}」 ${rewardText(a.r)}`, '#ffd27a'); { const t = ACH_TIER.find(x => x.c === P.ach.length); if (t) hooks.msg(`새 칭호 「${t.t}」를 얻었다. 가방의 옷장에서 달 수 있다.`, '#ffe9a0'); } hooks.sfx('quest'); save(); hooks.dirty();
}

/* ---------- 출석 ---------- */
export const attendReady = () => P.att.date !== today();
export function claimAttend() {
  if (!attendReady()) return;
  const r = ATTEND[P.att.day % 7]; P.att.day++; P.att.date = today();
  give(r); hooks.msg(`출석 ${P.att.day}일째 보상: ${rewardText(r)}`, '#ffd27a'); save(); hooks.dirty();
}

/* ---------- 오프라인 보상 ---------- */
// 게임이 마지막으로 돈 뒤 지난 시간(최대 OFFLINE.maxMin)만큼 경험치·골드. 1분 미만은 없음
// 191 받기 전에 저장되면 ts 가 지금으로 바뀌어 보상이 사라졌음 → 받지 않은 시간(분)을 rest 에 옮겨 두고 받을 때 비움
export function offline(): { min: number; xp: number; gold: number } | null {
  if (!P.ts) return null;
  const now = Date.now(), min = Math.min(OFFLINE.maxMin, Math.max(0, Math.floor(Number(P.rest) || 0)) + Math.max(0, Math.floor((now - P.ts) / 60000)));
  P.rest = min; P.ts = now;
  if (min < 1) return null;
  return { min, xp: Math.round(min * huntXpMin(P.lv) * OFFLINE.ratio), gold: Math.round(min * huntGoldMin(P.lv) * OFFLINE.ratio) };
}
/** 232 한 장면마다 부름. 1분 넘게 멈췄다 돌아왔으면(다른 앱·화면 꺼짐·잠자기) 그 시간을 휴식에 더해 돌려줌. 다른 창에 자리를 내준 창은 세지 않음(그 시간은 새 창이 이미 받음) */
export function wake() {
  const was = RUN.at, now = Date.now(); RUN.at = now;
  if (!was || now - was < 60e3 || !canSave()) return null;
  P.ts = was; return offline();
}
/** 받을 시간이 없으면 아무것도 주지 않음. rest 를 먼저 비움: gainXp 가 레벨을 올리며 저장하므로 */
export function claimOffline(o: { xp: number; gold: number }, mul: number) { if (!P.rest) return; P.rest = 0; P.gold += o.gold * mul; gainXp(o.xp * mul); save(); hooks.dirty(); }

/* ---------- 컬렉션 ---------- */
// 보관 장비 중 조건에 맞는 것을 찾는다(장착 중인 장비는 쓰지 않음)
export const findFor = (id: string, g: number) => P.gear.findIndex(x => x.id === id && x.g === g && x.e === 0);
export function register(ci: number, j: number) {
  const key = `${ci}:${j}`; if (P.col.includes(key)) return;
  const [id, g] = COLS[ci].req[j], i = findFor(id, g); if (i < 0) return;
  P.gear.splice(i, 1); P.col.push(key);
  const done = COLS[ci].req.every((_, k) => P.col.includes(`${ci}:${k}`));
  hooks.msg(done ? `컬렉션 완성: ${COLS[ci].n}!` : `컬렉션 등록: [${GRADE[g].n}] ${IT[id].n}`, done ? '#ffd27a' : GRADE[g].c);
  if (done) fx.push({ k: 'quest', x: P.x, y: P.y });
  save(); hooks.dirty();
}
export const colReady = () => COLS.reduce((n, c, ci) => n + c.req.filter(([id, g], j) => !P.col.includes(`${ci}:${j}`) && findFor(id, g) >= 0).length, 0);

/* ---------- 16 토벌 의뢰 · 보스 현상금 ---------- */
const strHash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
/** 의뢰 후보: 내 레벨 이하(+1) · range 레벨 안의 일반 몬스터(보스·소환수 제외), 높은 레벨부터 6종 */
export const bountyCands = (lv: number) => Object.keys(MD).filter(k => !MD[k].boss && MD[k].lv <= lv + 1 && MD[k].lv >= lv - BOUNTY.range).sort((a, b) => MD[b].lv - MD[a].lv).slice(0, 6);
const B_ITEM = ['sw', 'sa', 'haste2'];
export const bountyRewardOf = (i: number) => ({ ...bountyReward(P.lv, BOUNTY.min), item: B_ITEM[i % B_ITEM.length] });
/** 날이 바뀌면 오늘의 의뢰를 다시 뽑는다(날짜로 섞어 같은 날은 같은 목록) */
export function bountyReset() {
  const t = today(); if (P.bounty.date === t) return;
  const c = bountyCands(P.lv).sort((a, b) => strHash(t + a) - strHash(t + b)).slice(0, BOUNTY.n);
  P.bounty = { date: t, list: c.map(k => ({ k, c: BOUNTY.c, p: 0, got: false })), boss: {}, n: P.bounty.n || 0 };
}
/** 아직 다 못 잡은 첫 의뢰(없으면 -1) — 이야기 뒤 퀘스트 카드·자동 진행 대상 */
export const bountyNext = () => { bountyReset(); return P.bounty.list.findIndex(b => b.p < b.c); };
export const bountyReady = () => { bountyReset(); return P.bounty.list.filter(b => b.p >= b.c && !b.got).length; };
export function claimBounty(i: number) {
  bountyReset(); const b = P.bounty.list[i]; if (!b || b.got || b.p < b.c) return;
  const r = bountyRewardOf(i); b.got = true; P.bounty.n++; mission('bounty');
  P.gold += r.gold; P.inv[r.item] = (P.inv[r.item] || 0) + 1; gainXp(r.xp);
  hooks.msg(`토벌 의뢰 완료: ${MD[b.k].n} — 경험치 ${r.xp.toLocaleString()} · ${r.gold.toLocaleString()} 골드 · ${IT[r.item].n}`, '#9fe8ff'); hooks.sfx('quest'); save(); hooks.dirty();
}
/** 보스 현상금: 오늘 처음 잡은 보스마다 한 번(보스보다 gap 레벨 넘게 높으면 없음) */
export const bossBountyOk = (k: string) => !P.bounty.boss[k] && P.lv <= MD[k].lv + BOUNTY.gap;
/** 오늘 현상금이 남은 보스 중 지금 살아 있고 내 레벨이 보스 이상인 첫 보스(없으면 null) — 의뢰 뒤 자동 진행 대상 */
export const bossNext = () => Object.keys(MD).find(k => MD[k].boss && bossBountyOk(k) && P.lv >= MD[k].lv && mons.some(m => m.key === k && !m.dead && !m.inst && !m.tmp)) || null;
function bountyKill(k: string) {
  bountyReset();
  P.bounty.list.forEach((b, i) => {
    if (b.k !== k || b.got || b.p >= b.c) return;
    b.p++; if (b.p < b.c) return;
    if (P.qAuto) later(.9, () => claimBounty(i));   // 자동 진행 중이면 퀘스트처럼 바로 받음
    else hooks.msg(`토벌 의뢰 달성: ${MD[k].n} ${b.c}마리 · 도전 탭에서 받기`, '#9fe8ff');
  });
  if (MD[k]?.boss && bossBountyOk(k)) {
    const r = bountyReward(MD[k].lv, BOUNTY.boss); P.bounty.boss[k] = true;
    P.gold += r.gold; P.inv.sw = (P.inv.sw || 0) + 1; P.inv.sa = (P.inv.sa || 0) + 1; gainXp(r.xp);
    hooks.msg(`보스 현상금: ${MD[k].n} — 경험치 ${r.xp.toLocaleString()} · ${r.gold.toLocaleString()} 골드 · 강화 스크롤 2장`, '#ffb070'); save();
  }
}

/* ---------- 연결 ---------- */
export function initProgress() {
  dailyReset(); bountyReset();
  hooks.plan = plan; hooks.fell = fell; hooks.short = short;
  hooks.event = (k, key) => {
    const q = quest();
    if (q && ((k === 'kill' && q.k === 'kill' && q.t === key) || (k === 'talk' && q.k === 'talk'))) P.q.c = Math.min(q.c, P.q.c + 1);
    if (k === 'kill' || k === 'skill' || k === 'pot' || k === 'enchant' || k === 'tower' || k === 'rift' || k === 'hard' || k === 'beacon' || k === 'dusk' || k === 'raid') mission(k);
    if (k === 'kill' && key) bountyKill(key.replace('@', ''));
    if (questDone()) later(.4, claimQuest);   // 자동 완료
    nvCheck();   // 289 첫걸음
    hooks.dirty();
  };
  if (questDone()) claimQuest();
}
