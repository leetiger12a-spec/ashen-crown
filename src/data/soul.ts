// 스피릿 스톤(178): 셋 가운데 하나만 무기에 깃들임. 돌은 캐릭터가 지녀 무기를 바꾸거나 잃어도 남음. 1~10단계, 실패해도 단계 유지
export type SoulK = 'r' | 'b' | 'g';
export interface SoulState { on: SoulK | ''; lv: Record<SoulK, number>; /** 이어진 실패(성공률에 더함) */ f: Record<SoulK, number>; /** 오늘 조각을 준 지역 보스 */ day: string; bs: string[] }
export const SOUL_KS: SoulK[] = ['r', 'b', 'g'];
export const newSoul = (): SoulState => ({ on: '', lv: { r: 0, b: 0, g: 0 }, f: { r: 0, b: 0, g: 0 }, day: '', bs: [] });
export const SOUL = {
  lv: 20, max: 10, /** 실패할 때마다 다음 성공률 */ pity: .1, /** 지역 보스가 하루 한 번 주는 조각 */ boss: 1,
  cost: [5, 8, 12, 16, 22, 30, 40, 52, 66, 82], gold: [2e3, 5e3, 1e4, 2e4, 4e4, 8e4, 15e4, 25e4, 4e5, 6e5], p: [1, 1, 1, .9, .8, .7, .6, .5, .4, .3],
  r: { n: '엠버 스피릿 스톤', what: '치명', c: 0xff4a2c, css: '#ff8a70', cr: .01, dmg: .02 },
  b: { n: '타이드 스피릿 스톤', what: '마나 회복', c: 0x3c8cff, css: '#80b8ff', re: .08, p: .15, mp: [.004, .0006] },
  g: { n: '게일 스피릿 스톤', what: '공격 속도', c: 0x40dc78, css: '#80f0a8', as: .01 },
};
/** 성공률(이어진 실패를 더함) */
export const soulP = (lv: number, f: number) => lv >= SOUL.max ? 0 : Math.min(1, SOUL.p[lv] + f * SOUL.pity);
/** 겉모습 단계 1~3(그림·3D 모양) */
export const soulStage = (lv: number) => lv < 4 ? 1 : lv < 8 ? 2 : 3;
/** lv 단계에서의 효과 글 */
export const soulText = (k: SoulK, lv: number) => k === 'r' ? `치명 +${Math.round(lv * SOUL.r.cr * 100)}% · 치명 피해 +${Math.round(lv * SOUL.r.dmg * 100)}%` : k === 'g' ? `공격 속도 +${Math.round(lv * SOUL.g.as * 100)}%` : `마나 회복 +${Math.round(lv * SOUL.b.re * 100)}% · 타격(${Math.round(SOUL.b.p * 100)}%) +${((SOUL.b.mp[0] + SOUL.b.mp[1] * lv) * 100).toFixed(1)}%`;
/** 저장본 읽기: 빠진 칸 채우고 범위 밖 값 바로잡기 */
export function fixSoul(s: Partial<SoulState> | undefined): SoulState {
  const o = newSoul(); if (!s) return o; const n = (v: unknown, m: number) => typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(m, Math.floor(v))) : 0;
  for (const k of SOUL_KS) { o.lv[k] = n(s.lv?.[k], SOUL.max); o.f[k] = n(s.f?.[k], 10); }
  o.on = s.on && SOUL_KS.includes(s.on) && o.lv[s.on] > 0 ? s.on : ''; if (typeof s.day === 'string') o.day = s.day; if (Array.isArray(s.bs)) o.bs = s.bs.filter(x => typeof x === 'string'); return o;
}
