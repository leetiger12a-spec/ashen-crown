// 219 가족 보스 레이드 설정
import { MD } from './defs.ts';
/** wait = 모이는 시간(초) */
export const FAM = { time: 600, wait: 10 };
const BL = Object.entries(MD).filter(([, d]) => d.boss && d.hi === undefined && d.lv >= 20).sort((a, b) => a[1].lv - b[1].lv);
export const famOk = (k: unknown): k is string => typeof k === 'string' && BL.some(b => b[0] === k);
