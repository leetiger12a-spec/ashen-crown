// 플레이 기록 (자기개선 루프 v2, 2026-12-18): 이 브라우저에만 남는 로컬 기록. 저장본과 따로(키 ac-plog), 서버로 보내지 않음.
// 남기는 것: 지역별 머문 시간, 누른 기능 수, 끈 시점(지역·레벨·시각), 사용자가 준 별점 1~5.
// 설정 → '기록 보내기' 에서 PL1- 코드로 복사 → 사용자가 붙여넣으면 tools/fun/report.ts 가 요약
import { freshStall, stallSum, StallWatch, type StallRec } from './stall';
import { encodeCode, decodeCode } from './savecode';

export interface PLog { v: 1; t0: number; play: number; zone: Record<string, number>; feat: Record<string, number>; quits: { t: number; z: number; lv: number; play: number }[]; rate: { t: number; r: number; lv: number }[]; stall: StallRec }
const KEY = 'ac-plog', PRE = 'PL1-', KEEP = 30;
const fresh = (): PLog => ({ v: 1, t0: Date.now(), play: 0, zone: {}, feat: {}, quits: [], rate: [], stall: freshStall() });
let L: PLog = fresh(), lastQuit = 0;
try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o?.v === 1) L = { ...fresh(), ...o }; } catch { /* 새 기록 */ }
export const plog = () => L;
export function plogSave() { try { localStorage.setItem(KEY, JSON.stringify(L)); } catch { /* 무시 */ } }
/** 매 프레임: 지역별 머문 시간(초) */
export function plogTick(dt: number, z: number) { L.play += dt; L.zone[z] = (L.zone[z] || 0) + dt; }
/** 끊김 기록(stall.ts) */
const watch = new StallWatch(); let lastAt = 0;
export function plogFrame(now: number, z: number, busy: { fight: boolean; panel: boolean }) { if (lastAt) watch.frame(L.stall, now, now - lastAt, z, busy); lastAt = now; }
export const plogPause = () => { watch.pause(); lastAt = 0; };
export const stallAvg = () => watch.avg;
export function stallClear() { L.stall = freshStall(); plogSave(); }
/** 버튼·창 사용 횟수 */
export function plogFeat(k: string) { L.feat[k] = (L.feat[k] || 0) + 1; }
/** 창을 닫거나 숨길 때: 끈 시점. 1분 안에 다시 숨기면 하나로 친다 */
export function plogQuit(z: number, lv: number) {
  if (L.play - lastQuit < 60 && L.quits.length) { const q = L.quits[L.quits.length - 1]; q.t = Date.now(); q.z = z; q.lv = lv; q.play = Math.round(L.play); }
  else L.quits.push({ t: Date.now(), z, lv, play: Math.round(L.play) });
  lastQuit = L.play; L.quits = L.quits.slice(-KEEP); plogSave();
}
export function plogRate(r: number, lv: number) { L.rate.push({ t: Date.now(), r: Math.max(1, Math.min(5, Math.round(r))), lv }); L.rate = L.rate.slice(-KEEP); plogSave(); }
export const lastRate = () => L.rate[L.rate.length - 1]?.r || 0;
export function plogCode() { plogSave(); return encodeCode(PRE, JSON.stringify(L)); }
export function decodeLog(code: string): PLog | null { const j = decodeCode(PRE, code); if (!j) return null; try { const o = JSON.parse(j); return o?.v === 1 ? { ...fresh(), ...o } : null; } catch { return null; } }
/** 한 줄 요약(루프 측정용). src 를 주면 그 안의 data-a 버튼 중 한 번도 안 누른 것도 센다 */
export function summarize(l: PLog, src = ''): string {
  const zs = Object.entries(l.zone).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([z, s]) => `지역${z} ${Math.round(s / 60)}분`).join(', ');
  const all = new Set([...src.matchAll(/data-a="([a-z0-9]+)"(?: data-v="([a-z0-9]+)")?/g)].map(m => m[1] === 'p' && m[2] ? `p:${m[2]}` : m[1]));
  const unused = [...all].filter(k => !l.feat[k]);
  const r = l.rate.map(x => x.r), avg = r.length ? (r.reduce((a, b) => a + b, 0) / r.length).toFixed(1) : '-';
  const q = l.quits.slice(-3).map(x => `지역${x.z} Lv${x.lv}`).join(', ');
  const s = stallSum(l.stall);
  return `총 ${Math.round(l.play / 60)}분 · 오래 머문 곳 ${zs || '-'} · 끈 곳(최근) ${q || '-'} · 안 쓴 기능 ${unused.length}/${all.size}${unused.length ? ' (' + unused.slice(0, 8).join(' ') + ')' : ''} · 끊김 ${s.n}번(최대 ${s.max}ms) · 별점 평균 ${avg} (${r.length}회)`;
}
