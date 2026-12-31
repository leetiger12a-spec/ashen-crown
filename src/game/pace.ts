// 285 다음 레벨까지 남은 시간: 지난 5분 사냥 경험치의 빠르기로 어림(퀘스트·선물처럼 한꺼번에 들어온 것은 빼고, 1분 넘게 사냥해야 나옴)
import { P, HL, need } from './state.ts';
const STEP = 15, KEEP = 20; let Q: { t: number; xp: number }[] = [];
export function paceTick() { const e = Q.at(-1); if (e && (HL.t < e.t || HL.xp < e.xp)) Q = []; if (!Q.length || HL.t - Q.at(-1)!.t >= STEP) { Q.push({ t: HL.t, xp: HL.xp }); if (Q.length > KEEP + 1) Q.shift(); } }
/** 분. 모르면 0 */
export function paceMin(): number { const a = Q[0]; if (!a || HL.t - a.t < 60) return 0; const r = (HL.xp - a.xp) / (HL.t - a.t) * 60; return r > 0 ? Math.max(0, need(P.lv) - P.xp) / r : 0; }
export const paceWord = (m: number) => m <= 0 || m >= 6000 ? '' : m < 1 ? '곧' : m < 60 ? `${Math.ceil(m)}분` : `${Math.floor(m / 60)}시간${m < 600 && Math.floor(m % 60) ? ` ${Math.floor(m % 60)}분` : ''}`;
