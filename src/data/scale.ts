// 218 함께 사냥: 레벨 맞춤
import { MD, type MonDef } from './defs.ts';
/* 내 레벨에 맞추기: 너무 세거나 약한 몬스터는 내 레벨쯤 되는 몬스터의 힘·보상을 빌림(이름·모습·레벨 표시는 그대로) */
const LIST = Object.entries(MD).filter(([, d]) => !d.boss && d.hi === undefined && d.gd[1] > 0).sort((a, b) => a[1].lv - b[1].lv);
export function refOf(d: MonDef, my: number): string | null {
  if (d.hi !== undefined) return null; const want = d.lv > my + 4 ? my + 2 : d.lv < my - 8 ? my - 4 : 0; if (!want) return null;
  let b = LIST[0]; for (const e of LIST) if (Math.abs(e[1].lv - want) < Math.abs(b[1].lv - want)) b = e; return b[0];
}
