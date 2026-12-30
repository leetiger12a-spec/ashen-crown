// 240 변신 도감의 보상 받기. 등록은 state.ts transform 이 하고(내 직업), 다른 직업의 모습은 레전드 기록을 봄
import { FORM_SET } from '../data/balance.ts'; import { FD_LIST, FD_SET, FD_STEP, fdCount } from '../data/formdex.ts'; import { IT } from '../data/defs.ts'; import { CLS } from '../data/content.ts';
import { P, hooks, save } from './state.ts';
export const fdSetCan = (cls: string) => cls in FD_SET && !P.fdx.c.includes(cls) && fdCount(P.fdx, P.lgd, cls) >= FORM_SET[cls].length;
export const fdStepCan = () => { const s = FD_STEP[P.fdx.g]; return !!s && fdCount(P.fdx, P.lgd) >= s[0]; };
/** 받을 것 수(빨간 점) */
export const fdReady = () => Object.keys(FD_SET).filter(fdSetCan).length + (fdStepCan() ? 1 : 0);
export function claimFdSet(cls: string): boolean { if (!fdSetCan(cls)) return false; P.fdx.c.push(cls); hooks.msg(`변신 도감: ${CLS[cls as 'knight'].n}의 모습 ${FD_LIST.filter(x => x.cls === cls).length}종 완성`, '#ffd27a'); hooks.sfx('quest'); save(); hooks.dirty(); return true; }
export function claimFdStep(): boolean { if (!fdStepCan()) return false; const [c, n, p] = FD_STEP[P.fdx.g++]; for (const [k, v] of [['bsw', n], ['bsa', n], ['poly', p]] as const) P.inv[k] = (P.inv[k] || 0) + v; hooks.msg(`변신 도감 ${c}종: ${IT.bsw.n}·${IT.bsa.n} ${n}장, ${IT.poly.n} ${p}장`, '#ffd27a'); hooks.sfx('quest'); save(); hooks.dirty(); return true; }
