// 219 가족 보스 레이드 설정
import { MD } from './defs.ts';
/** wait = 모이는 시간(초) */
export const FAM = { time: 600, wait: 10 };
const BL = Object.entries(MD).filter(([, d]) => d.boss && d.hi === undefined && d.lv >= 20).sort((a, b) => a[1].lv - b[1].lv);
export const famOk = (k: unknown): k is string => typeof k === 'string' && BL.some(b => b[0] === k);
/** 254 함께 도전: 기다리는 초, 한 사람 늘 때마다 느는 적의 체력, 초대받은 가족이 들어올 수 있는 레벨 */
export const CO = { wait: 12, hp: .8, lv: 20 };
