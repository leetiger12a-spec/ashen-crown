// 236 레전드: 예전 변신 21종(201·208 의 몸)이 사냥터에 나타나는 떠돌이 보스. 표는 MD 와 따로 둠(도전판·타워·도감 목록에 섞이지 않게).
import { MD, type MonDef } from './defs.ts';
import { BOSS, bountyReward } from './balance.ts';
import { HI } from './high.ts';

export type Move = 'blink' | 'dash' | 'chase' | 'fan' | 'quake' | 'lanes' | 'nova' | 'rain' | 'spiral' | 'rings' | 'spokes' | 'cage' | 'wall' | 'shards' | 'pull' | 'checker' | 'cross' | 'orbs' | 'drum';
export interface Legend { /** 몬스터 열쇠(lg_ 로 시작) */ k: string; id: string; n: string; /** 이 레벨부터 만남 */ lv: number; body: string; c: string; sz: number; spd: number; /** 차례로 쓰는 공격 셋. 첫째가 간판 */ mv: [Move, Move, Move]; /** 나타날 때 */ say: string }
const L = (id: string, n: string, lv: number, body: string, c: string, sz: number, spd: number, mv: Legend['mv'], say: string): Legend => ({ k: 'lg_' + id, id, n, lv, body, c, sz, spd, mv, say });
/** 레벨 순서. 뒤로 갈수록 몸집이 크고 화려함 */
export const LEGENDS: Legend[] = [
  L('wolf', '섀도우 팽', 15, 'lupin', '#9aa8d8', 30, 2, ['blink', 'dash', 'chase'], '달빛이 흐려지고 발톱 소리가 다가온다'),
  L('guard', '드라칸 워리어', 30, 'drakon', '#e0603a', 31, 1.7, ['fan', 'dash', 'quake'], '비늘 갑옷이 부딪는 소리가 들린다'),
  L('giant', '프로스트 타이탄', 55, 'jotun', '#a8dcff', 34, 1.45, ['quake', 'lanes', 'nova'], '발밑이 하얗게 얼어붙는다'),
  L('star', '아스트랄 레인저', 85, 'astral', '#b8c4ff', 31, 1.7, ['rain', 'lanes', 'blink'], '낮은 하늘에 별자리가 그려진다'),
  L('flame', '인페르노 로드', 117, 'infern', '#ff6a2a', 34, 1.55, ['spiral', 'quake', 'chase'], '땅이 갈라지며 불길이 솟는다'),
  L('halo', '루미너스 세이지', 140, 'ophan', '#ffe8a0', 32, 1.5, ['rings', 'spokes', 'cage'], '큰 빛고리가 천천히 돈다'),
  L('isle', '가이아 콜로서스', 165, 'terra', '#b8c890', 36, 1.35, ['wall', 'quake', 'shards'], '산이 걸어오는 소리가 난다'),
  L('root', '와일드 엘더', 180, 'cervus', '#8ed070', 34, 1.55, ['cage', 'lanes', 'pull'], '나무뿌리가 길을 막는다'),
  L('seed', '로즈 엠프레스', 195, 'flora', '#ff90b0', 34, 1.4, ['spiral', 'cage', 'pull'], '장미 향이 짙어진다'),
  L('wind', '템페스트 호크', 205, 'falcon', '#c8ecf4', 32, 1.9, ['dash', 'fan', 'rain'], '높은 곳에서 날개 소리가 내려온다'),
  L('storm', '어비스 서펀트', 215, 'tidal', '#50c8d8', 34, 1.6, ['wall', 'pull', 'spokes'], '깊은 물소리가 땅 위로 차오른다'),
  L('thunder', '썬더 워로드', 225, 'raijin', '#ffe060', 35, 1.6, ['checker', 'chase', 'nova'], '북소리와 함께 번개가 친다'),
  L('sky', '아크엔젤', 235, 'angel', '#fff4d0', 34, 1.6, ['cross', 'rain', 'rings'], '여섯 날개의 그림자가 드리운다'),
  L('dusk', '블레이즈 나인테일', 245, 'kyubi', '#ffb050', 34, 1.8, ['orbs', 'blink', 'fan'], '아홉 갈래 불꽃이 춤춘다'),
  L('count', '크림슨 카운트', 300, 'countb', '#e04058', 33, 1.7, ['blink', 'pull', 'shards'], '붉은 박쥐 떼가 해를 가린다'),
  L('valk', '글레이셜 발키리', 350, 'valkyr', '#a0e4ff', 34, 1.8, ['lanes', 'dash', 'rain'], '얼음 창끝이 반짝인다'),
  L('reap', '팬텀 리퍼', 400, 'reaper', '#90f0c0', 35, 1.6, ['fan', 'pull', 'nova'], '낫 끄는 소리가 등 뒤에서 난다'),
  L('shog', '드레드 쇼군', 450, 'shogun', '#ff5040', 33, 1.6, ['drum', 'cross', 'dash'], '전쟁 북이 세 번 울린다'),
  L('sovr', '드라코닉 소버린', 500, 'sovereign', '#ffc040', 33, 1.6, ['wall', 'fan', 'quake'], '황금 날개가 바람을 일으킨다'),
  L('phnx', '피닉스 모나크', 550, 'phoenix', '#ff9038', 33, 1.7, ['spiral', 'nova', 'orbs'], '재 속에서 불새가 깨어난다'),
  L('cosm', '코스믹 오버로드', 600, 'cosmic', '#c0a0ff', 33, 1.6, ['checker', 'rings', 'pull'], '하늘이 열리고 별들이 내려다본다'),
];
export const LG_BY: Record<string, Legend> = Object.fromEntries(LEGENDS.map(l => [l.k, l]));
export const isLegend = (k: string) => k in LG_BY;
export const LG = {
  /** 내 레벨보다 이만큼 낮은 몬스터까지 기척이 참 */ under: 10, /** 이만큼 잡으면 나타남 */ need: 100, /** 레전드에게 쓰러지면 다음까지 */ fear: 2, /** 머무는 시간(초) */ stay: 240, warn: 3,
  /** 같은 레벨 보스에 견준 세기: Lv 250 까지와 262 위(고레벨 보스는 체력 4배·공격 1.6배라 따로) */ hp: [1.7, .5], atk: [.65, .45], def: .9, /** 보상: 사냥 몇 분어치 */ min: 2, /** 첫 격파 */ first: 20, gear: .25, scroll: .3, /** 피닉스가 한 번 되살아나는 체력 */ reborn: .25,
};
/** 받은 격파 단계 보상: 서로 다른 레전드 수 → 블레스드 스크롤 수 */
export const LG_STEP = [[3, 1], [7, 2], [12, 3], [17, 4], [21, 6]] as const;
export type LegendRec = { /** 격파 수 */ n: Record<string, number>; /** 기척(잡은 수) */ m: number; /** 다음까지 필요한 수의 배율 */ w: number; /** 받은 단계 */ s: number; off: boolean };
export const newLegend = (): LegendRec => ({ n: {}, m: 0, w: 1, s: 0, off: false });
const nn = (v: unknown, hi: number) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(0, Math.floor(v))) : 0;
export function fixLegend(v: unknown): LegendRec {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<LegendRec>, n: Record<string, number> = {}; for (const l of LEGENDS) { const c = nn((o.n as Record<string, number> | undefined)?.[l.id], 1e9); if (c) n[l.id] = c; }
  return { n, m: nn(o.m, LG.need * LG.fear), w: o.w === LG.fear ? LG.fear : 1, s: nn(o.s, LG_STEP.length), off: o.off === true };
}
/** 레벨 lv 의 보스 세기: 이야기 보스 사이를 잇고, 262 위는 고레벨 보스 식 그대로(표가 내 레벨을 따라 바뀌므로 처음 값을 적어 둠) */
const PTS: [number, number, number, number][] = [...Object.entries(MD).filter(([, d]) => d.boss && d.hi === undefined).map(([k, d]) => [d.lv, d.hp * (BOSS.hpMul[k] || 1), d.atk * (BOSS.atkMul[k] || 1), d.def] as [number, number, number, number]).sort((a, b) => a[0] - b[0]), [262, 72000 * BOSS.hpMul.zarveth, 640 * BOSS.atkMul.zarveth, 190]];
export function bossAt(lv: number): { hp: number; atk: number; def: number } {
  const a = PTS[0], z = PTS.at(-1)!;
  if (lv <= a[0]) { const r = lv / a[0]; return { hp: a[1] * r ** 1.6, atk: a[2] * r ** 1.2, def: a[3] * r }; }
  if (lv >= z[0]) { const r = lv / z[0]; return { hp: z[1] * r ** HI.hp, atk: z[2] * r ** HI.atk, def: z[3] * r ** HI.def }; }
  const i = PTS.findIndex(p => p[0] > lv), p = PTS[i - 1], q = PTS[i], u = (lv - p[0]) / (q[0] - p[0]), m = (j: 1 | 2 | 3) => p[j] + (q[j] - p[j]) * u; return { hp: m(1), atk: m(2), def: m(3) };
}
export function legendDef(l: Legend, lv: number): MonDef {
  const b = bossAt(lv), r = bountyReward(lv, LG.min), u = Math.min(1, Math.max(0, (lv - 250) / 12)), k = (a: number[]) => a[0] + (a[1] - a[0]) * u;
  return { n: l.n, lv, hp: Math.round(b.hp * k(LG.hp)), atk: Math.round(b.atk * k(LG.atk)), def: Math.round(b.def * LG.def), xp: r.xp, gd: [Math.round(r.gold * .9), Math.round(r.gold * 1.1)], spd: l.spd, sz: l.sz, col: l.c, agg: true, z: 0, boss: true, gb: 3, hi: 0, sh: 'dknight' /* 2D 화면의 대역 */ };
}
/** 만날 차례: 아직 못 이긴 것 가운데 레벨이 낮은 것부터, 다 이겼으면 가장 적게 이긴 것 가운데서 */
export function legendNext(rec: LegendRec, lv: number, rnd = Math.random): Legend | null {
  const S = LEGENDS.filter(l => l.lv <= lv); if (!S.length) return null; const nw = S.find(l => !rec.n[l.id]); if (nw) return nw;
  const lo = Math.min(...S.map(l => rec.n[l.id])), P = S.filter(l => rec.n[l.id] === lo); return P[Math.floor(rnd() * P.length)];
}
export const legendWon = (rec: LegendRec) => Object.keys(rec.n).length;
