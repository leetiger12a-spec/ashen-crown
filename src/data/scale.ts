// 218 함께 사냥: 레벨 맞춤
import { MD, type MonDef } from './defs.ts';
/* 내 레벨에 맞추기: 너무 세거나 약한 몬스터는 내 레벨쯤 되는 몬스터의 힘·보상을 빌림(이름·모습·레벨 표시는 그대로) */
const LIST = Object.entries(MD).filter(([, d]) => !d.boss && d.hi === undefined && d.gd[1] > 0).sort((a, b) => a[1].lv - b[1].lv);
export function refOf(d: MonDef, my: number): string | null {
  if (d.hi !== undefined) return null; const want = d.lv > my + 4 ? my + 2 : d.lv < my - 8 ? my - 4 : 0; if (!want) return null;
  let b = LIST[0]; for (const e of LIST) if (Math.abs(e[1].lv - want) < Math.abs(b[1].lv - want)) b = e; return b[0];
}
/** 219 가족 보스 레이드: hp·atk = 내 레벨 보스 대비, more = 한 사람 늘 때 체력, wait = 모이는 시간(초) */
export const FAM = { hp: 2.2, atk: 1.05, time: 600, more: .8, wait: 10 };
const BL = Object.entries(MD).filter(([, d]) => d.boss && d.hi === undefined && d.lv >= 20).sort((a, b) => a[1].lv - b[1].lv);
export const famOk = (k: unknown): k is string => typeof k === 'string' && BL.some(b => b[0] === k);
/** 고른 보스(이름·모습·공격 방식)를 내 레벨의 힘으로. mul = 보스마다 따로 붙는 공격 배율을 맞바꿈 */
export function famDef(k: string, lv: number, mul: Record<string, number>): MonDef {
  let b = BL[0]; for (const e of BL) if (e[1].lv <= lv) b = e; const [rk, r] = b, q = Math.max(.1, lv / r.lv), d = MD[k];
  return { ...d, lv, hp: Math.round(r.hp * q * FAM.hp), atk: r.atk * q * FAM.atk * (mul[rk] || 1) / (mul[k] || 1), def: Math.round(r.def * q), xp: Math.round(r.xp * q), gd: [Math.round(r.gd[0] * q), Math.round(r.gd[1] * q)], n: '가족 레이드 ' + d.n };
}
