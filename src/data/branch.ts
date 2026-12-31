// 259 스킬 갈래: 스킬마다 둘 중 하나로 키움. 갈래의 힘은 쓸수록 다섯 단계로 오름. 값과 이름은 모두 여기
import { type SkillDef } from './content.ts';

/** 갈래의 종류: 힘 k(0~1)로 바뀌는 칸과 설명 */
export type Arch = 'pow' | 'fast' | 'wide' | 'many' | 'dot' | 'stun' | 'slow' | 'weak' | 'long' | 'heal' | 'spl' | 'drain' | 'cheap' | 'far';
const p0 = (v: number) => `${Math.round(v * 100)}%`, s1 = (v: number) => `${+v.toFixed(1)}초`;
export const ARCH: Record<Arch, { f: (s: SkillDef, k: number) => Partial<SkillDef>; d: (s: SkillDef, k: number) => string }> = {
  pow: { f: (s, k) => ({ mul: s.mul * (1 + .25 * k) }), d: (_s, k) => `피해 +${p0(.25 * k)}` },
  fast: { f: (s, k) => ({ cd: +(s.cd * (1 - .22 * k)).toFixed(2) }), d: (_s, k) => `재사용 −${p0(.22 * k)}` },
  wide: { f: (s, k) => ({ r: +(s.r! * (1 + .28 * k)).toFixed(2), mul: s.mul * (1 + .1 * k) }), d: (_s, k) => `범위 +${p0(.28 * k)} · 피해 +${p0(.1 * k)}` },
  many: { f: (s, k) => ({ cnt: s.cnt! + (k >= .7 ? 2 : 1), mul: s.mul * (1 + .06 * k) }), d: (_s, k) => `대상 +${k >= .7 ? 2 : 1} · 피해 +${p0(.06 * k)}` },
  dot: { f: (s, k) => ({ dot: s.dot ? [s.dot[0] * (1 + .45 * k), s.dot[1]] : [.7 * k * Math.min(1.6, Math.max(.6, s.cd / 7)), 5] }), d: (s, k) => s.dot ? `이어지는 피해 +${p0(.45 * k)}` : `5초 동안 ${p0(.7 * k * Math.min(1.6, Math.max(.6, s.cd / 7)))} 더` },
  stun: { f: (s, k) => ({ stun: +((s.stun ?? .3) + .9 * k).toFixed(2), mul: s.mul * (1 + .12 * k) }), d: (s, k) => `${s.stun ? `기절 +${s1(.9 * k)}` : `기절 ${s1(.3 + .9 * k)}`} · 피해 +${p0(.12 * k)}` },
  slow: { f: (s, k) => ({ slow: +((s.slow ?? 1) + 2.5 * k).toFixed(2), mul: s.mul * (1 + .1 * k) }), d: (s, k) => `둔화 ${s1((s.slow ?? 1) + 2.5 * k)} · 피해 +${p0(.1 * k)}` },
  weak: { f: (s, k) => ({ weak: +((s.weak ?? 2) + 5 * k).toFixed(2), mul: s.mul * (1 + .1 * k) }), d: (s, k) => `적 공격 20% 약화 ${s1((s.weak ?? 2) + 5 * k)} · 피해 +${p0(.1 * k)}` },
  long: { f: (s, k) => s.mark ? { mark: +(s.mark * (1 + .4 * k)).toFixed(1) } : s.kind === 'field' ? { dur: Math.round(s.dur! * (1 + .25 * k)), mul: s.mul * (1 + .06 * k) } : { dur: +(s.dur! * (1 + .4 * k)).toFixed(1) }, d: (s, k) => s.kind === 'field' ? `지속 +${p0(.25 * k)} · 피해 +${p0(.06 * k)}` : `지속 +${p0(.4 * k)}` },
  heal: { f: (s, k) => ({ mul: s.mul * (1 + .25 * k) }), d: (_s, k) => `회복 +${p0(.25 * k)}` },
  spl: { f: (s, k) => ({ spl: s.spl ? [s.spl[0] + .6 * k, +(s.spl[1] * (1 + .3 * k)).toFixed(2)] : [1.9, +(.24 * k).toFixed(2)] }), d: (s, k) => s.spl ? `여파 +${p0(.3 * k)} · 범위 +${(.6 * k).toFixed(1)}칸` : `둘레 1.9칸에 ${p0(.24 * k)} 여파` },
  drain: { f: (s, k) => ({ drain: +((s.drain ?? 0) + .07 * k).toFixed(3), mul: s.mul * (1 + .1 * k) }), d: (_s, k) => `마나 ${p0(.07 * k)} 회복 · 피해 +${p0(.1 * k)}` },
  cheap: { f: (s, k) => ({ mp: Math.max(1, Math.round(s.mp * (1 - .5 * k))), cd: +(s.cd * (1 - .08 * k)).toFixed(2) }), d: (_s, k) => `마나 −${p0(.5 * k)} · 재사용 −${p0(.08 * k)}` },
  far: { f: (s, k) => ({ len: +(s.len! + 3 * k).toFixed(1), r: +(s.r! * (1 + .4 * k)).toFixed(2) }), d: (_s, k) => `길이 +${(3 * k).toFixed(1)}칸 · 폭 +${p0(.4 * k)}` },
};
/** 스킬 → 두 갈래 [이름, 종류] */
export const BRANCH: Record<string, [[string, Arch], [string, Arch]]> = {
  strike: [['파쇄', 'stun'], ['연타', 'fast']], charge: [['충격파', 'spl'], ['질주', 'fast']], spin: [['폭풍', 'wide'], ['칼끝', 'pow']], block: [['철벽', 'long'], ['응수', 'fast']], bash: [['혼절', 'stun'], ['강철', 'pow']], rend: [['깊은 상처', 'dot'], ['가르기', 'pow']], quake: [['지진', 'wide'], ['불붙은 틈', 'dot']], taunt: [['위세', 'wide'], ['굴욕', 'weak']], guard: [['맹약', 'long'], ['되새김', 'fast']], counter: [['앙갚음', 'long'], ['날선 눈', 'fast']], judge: [['단죄', 'pow'], ['즉결', 'fast']], kingblade: [['제왕', 'wide'], ['섬광', 'pow']], shbreak: [['분쇄', 'stun'], ['여진', 'spl']], bstorm: [['칼바람', 'wide'], ['끝없는 춤', 'long']], lionheart: [['포효', 'wide'], ['맹수', 'pow']],
  pierce: [['꿰뚫기', 'pow'], ['속사', 'fast']], volley: [['산탄', 'many'], ['집중', 'pow']], rain: [['소나기', 'wide'], ['가시비', 'dot']], wind: [['깊은 숨', 'heal'], ['잔바람', 'fast']], trap: [['올가미', 'stun'], ['가시밭', 'wide']], venom: [['맹독', 'dot'], ['독니', 'pow']], gust: [['돌풍', 'many'], ['칼바람 살', 'pow']], prey: [['추적', 'long'], ['재촉', 'fast']], evade: [['잔상', 'long'], ['날쌤', 'fast']], focus: [['몰입', 'long'], ['번뜩임', 'fast']], starrain: [['별무리', 'wide'], ['별불', 'dot']], skyshot: [['하늘살', 'many'], ['일점', 'pow']], split: [['열 갈래', 'many'], ['굵은 가지', 'pow']], hawk: [['매 떼', 'long'], ['발톱', 'pow']], starpierce: [['은하', 'far'], ['초신성', 'pow']],
  bolt: [['응축', 'pow'], ['연사', 'fast']], frost: [['한기', 'slow'], ['얼음송곳', 'pow']], meteor: [['운석군', 'wide'], ['잔불', 'dot']], vow: [['큰 서약', 'heal'], ['작은 서약', 'fast']], swift: [['순풍', 'long'], ['가벼운 발', 'cheap']], nova: [['빙결', 'stun'], ['눈보라', 'wide']], ember: [['업화', 'dot'], ['불씨', 'fast']], chain: [['전격망', 'many'], ['고압', 'pow']], blink: [['흐려짐', 'long'], ['연속 도약', 'fast']], mshield: [['두꺼운 막', 'long'], ['되감기', 'fast']], firewall: [['꺼지지 않는 불', 'long'], ['불바다', 'wide']], storm: [['별비', 'wide'], ['잿불', 'dot']], siphon: [['갈증', 'drain'], ['역류', 'pow']], rebirth: [['불사조', 'heal'], ['불꽃 고리', 'fast']], cage: [['영구 동토', 'stun'], ['창살 숲', 'wide']], gravity: [['사건의 지평', 'wide'], ['특이점', 'pow']], skyfall: [['하늘 끝', 'wide'], ['종말', 'pow']],
  royal: [['위엄', 'spl'], ['왕도', 'pow']], cry: [['긴 외침', 'long'], ['잦은 외침', 'fast']], gale: [['회오리', 'wide'], ['날선 바람', 'pow']], banner: [['넉넉한 품', 'heal'], ['빠른 깃발', 'fast']], awe: [['공포', 'weak'], ['눈빛', 'stun']], execute: [['처형', 'pow'], ['심문', 'fast']], march: [['돌격', 'spl'], ['행군', 'fast']], rally: [['은총', 'long'], ['부름', 'fast']], aegis: [['불굴', 'long'], ['불멸', 'fast']], domain: [['넓은 영토', 'wide'], ['긴 통치', 'long']], crown: [['군림', 'wide'], ['낙인', 'dot']], kingflag: [['대군기', 'wide'], ['선봉', 'pow']], crchain: [['속박', 'stun'], ['황금 가시', 'pow']], legion: [['근위대', 'pow'], ['상비군', 'long']], reckon: [['천벌', 'spl'], ['왕명', 'fast']],
};
/** 숙련 점수(쓴 스킬의 재사용 초를 더한 것): 단계마다의 문턱과 갈래의 힘. 문턱은 쉬지 않고 쓸 때 10분·1시간·4시간·12시간 */
export const BR = { lv: 20, step: [0, 600, 3600, 14400, 43200], k: [.4, .55, .7, .85, 1] };
export const brTier = (pts: number) => { let t = 0; while (t + 1 < BR.step.length && pts >= BR.step[t + 1]) t++; return t; };
/** [고른 갈래(0 없음 · 1 · 2), 첫째 숙련, 둘째 숙련] */
export type BrRec = Record<string, [number, number, number]>;
const nn = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? Math.min(1e7, Math.max(0, Math.round(v * 10) / 10)) : 0;
export function fixBranch(v?: unknown): BrRec { const o: BrRec = {}; if (v && typeof v === 'object') for (const [k, a] of Object.entries(v)) if (k in BRANCH && Array.isArray(a)) o[k] = [a[0] === 1 || a[0] === 2 ? a[0] : 0, nn(a[1]), nn(a[2])]; return o; }
/** 갈래를 입힌 스킬. base 는 원래 것 */
export function branched(s: SkillDef, r?: [number, number, number]): SkillDef { if (!r || !r[0]) return s; const b = BRANCH[s.id][r[0] - 1]; return { ...s, ...ARCH[b[1]].f(s, BR.k[brTier(r[r[0]])]), base: s }; }
export const brText = (s: SkillDef, i: 0 | 1, t: number) => ARCH[BRANCH[s.id][i][1]].d(s, BR.k[t]);

