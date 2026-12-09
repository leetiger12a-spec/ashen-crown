// 성장 시스템: 메인 퀘스트 자동 진행, 일일 미션, 출석, 오프라인 보상, 컬렉션
import { IT } from '../data/defs';
import { QUESTS, MISSIONS, ATTEND, COLS, GRADE, ACH, type Reward, type AchDef } from '../data/content';
import { xpMul, OFFLINE, huntXpMin, huntGoldMin } from '../data/balance';
import { later, P, fx, hooks, gainXp, addGear, save, type Plan } from './state';

export const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export const quest = () => QUESTS[P.q.i] || null;
export const questDone = () => { const q = quest(); return !!q && (q.k === 'level' ? P.lv >= q.c : P.q.c >= q.c); };

export function rewardText(r: Reward) {
  const a: string[] = [];
  if (r.xp) a.push(`경험치 ${qxp(r.xp).toLocaleString()}`);
  if (r.gold) a.push(`${r.gold.toLocaleString()} 골드`);
  for (const k in r.items || {}) a.push(`${IT[k].n} ×${r.items![k]}`);
  if (r.gear) a.push(`[${GRADE[r.gear.g].n}] ${IT[r.gear.id].n}`);
  return a.join(' · ');
}
export function give(r: Reward) {
  if (r.gold) P.gold += r.gold;
  for (const k in r.items || {}) P.inv[k] = (P.inv[k] || 0) + r.items![k];
  if (r.gear) addGear(r.gear.id, r.gear.g);
  if (r.xp) gainXp(qxp(r.xp));
}
// 보상 경험치는 경험치 곡선 배율만큼 늘려 준다 (곡선이 바뀌어도 체감 유지)
export const qxp = (v: number) => Math.round(v * xpMul(P.lv));

/* ---------- 퀘스트 ---------- */
function claimQuest() {
  const q = quest(); if (!q || !questDone()) return;
  give(q.r); hooks.msg(`퀘스트 완료: ${q.n} — ${rewardText(q.r)}`, '#ffd27a');
  fx.push({ k: 'quest', x: P.x, y: P.y }); fx.push({ k: 'num', x: P.x, y: P.y, s: '퀘스트 완료', c: '#ffd27a', big: true });
  P.q.i++; P.q.c = 0; mission('quest');
  const n = quest(); if (n) hooks.msg(`새 퀘스트: ${n.n} — ${n.d}`, '#e8d6a8'); else { hooks.msg('모든 메인 퀘스트를 마쳤다. 잿빛 왕관의 주인이 되었다!', '#ffb070'); P.qAuto = false; }
  save(); hooks.dirty();
  if (questDone()) later(.9, claimQuest);
}
// 자동 사냥에 넘기는 목표
export function plan(): Plan | null {
  const q = quest(); if (!q) return null;
  if (q.k === 'talk') return { k: 'talk' };
  if (q.k === 'kill') return { k: 'kill', key: q.t! };
  return { k: 'zone', z: P.lv < 5 ? 1 : P.lv < 10 ? 2 : P.lv < 16 ? 3 : 4 };
}

/* ---------- 일일 미션 ---------- */
function dailyReset() { const t = today(); if (P.daily.date !== t) P.daily = { date: t, prog: {}, got: {} }; }
function mission(id: string) {
  dailyReset(); const m = MISSIONS.find(x => x.id === id); if (!m) return;
  const was = P.daily.prog[id] || 0; P.daily.prog[id] = was + 1;
  if (was < m.c && was + 1 >= m.c) hooks.msg(`일일 미션 달성: ${m.n} — 메뉴에서 보상을 받자`, '#9fe8ff');
}
export const missionReady = () => { dailyReset(); return MISSIONS.filter(m => (P.daily.prog[m.id] || 0) >= m.c && !P.daily.got[m.id]).length; };
export function claimMission(id: string) {
  dailyReset(); const m = MISSIONS.find(x => x.id === id)!;
  if ((P.daily.prog[id] || 0) < m.c || P.daily.got[id]) return;
  P.daily.got[id] = true; give(m.r); hooks.msg(`미션 보상: ${rewardText(m.r)}`, '#9fe8ff'); save(); hooks.dirty();
}

/* ---------- 업적 ---------- */
export function achVal(a: AchDef): number {
  switch (a.k) {
    case 'kills': return P.kills; case 'lv': return P.lv; case 'boss': return P.boss; case 'maxE': return P.maxE;
    case 'col': return P.col.length; case 'q': return P.q.i; case 'bestG': return Math.max(P.bestG, P.wep?.g || 0, P.arm?.g || 0);
    case 'dun': return P.dun ? 1 : 0; case 'lich': return P.bossK.lich || 0; case 'tower': return P.tower.best; case 'pet': return P.pet.lv;
  }
}
export const achReady = () => ACH.filter(a => !P.ach.includes(a.id) && achVal(a) >= a.c).length;
export function claimAch(id: string) {
  const a = ACH.find(x => x.id === id); if (!a || P.ach.includes(id) || achVal(a) < a.c) return;
  P.ach.push(id); give(a.r); hooks.msg(`업적 달성 「${a.n}」 ${rewardText(a.r)}`, '#ffd27a'); hooks.sfx('quest'); save(); hooks.dirty();
}

/* ---------- 출석 ---------- */
export const attendReady = () => P.att.date !== today();
export function claimAttend() {
  if (!attendReady()) return;
  const r = ATTEND[P.att.day % 7]; P.att.day++; P.att.date = today();
  give(r); hooks.msg(`출석 ${P.att.day}일째 보상: ${rewardText(r)}`, '#ffd27a'); save(); hooks.dirty();
}

/* ---------- 오프라인 보상 ---------- */
// 마지막 저장 이후 지난 시간(최대 8시간)만큼 경험치·골드. 1분 미만은 없음
export function offline(): { min: number; xp: number; gold: number } | null {
  if (!P.ts) return null;
  const min = Math.min(OFFLINE.maxMin, Math.floor((Date.now() - P.ts) / 60000));
  if (min < 1) return null;
  return { min, xp: Math.round(min * huntXpMin(P.lv) * OFFLINE.ratio), gold: Math.round(min * huntGoldMin(P.lv) * OFFLINE.ratio) };
}
export function claimOffline(o: { xp: number; gold: number }, mul: number) { P.gold += o.gold * mul; gainXp(o.xp * mul); save(); hooks.dirty(); }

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

/* ---------- 연결 ---------- */
export function initProgress() {
  dailyReset();
  hooks.plan = plan;
  hooks.event = (k, key) => {
    const q = quest();
    if (q && ((k === 'kill' && q.k === 'kill' && q.t === key) || (k === 'talk' && q.k === 'talk'))) P.q.c = Math.min(q.c, P.q.c + 1);
    if (k === 'kill' || k === 'skill' || k === 'pot' || k === 'enchant') mission(k);
    if (questDone()) later(.4, claimQuest);   // 자동 완료
    hooks.dirty();
  };
  if (questDone()) claimQuest();
}
