// 장비 무게감 → 게임 속도 규칙 (설계 docs/design/15-motion.md 3장). 그림과 게임이 같은 표를 쓴다.
// 새 장비는 WEP·ARM 표에 무게·길이·손잡이·갑옷 등급만 넣으면 공격 빠르기·이동 빠르기·동작이 저절로 정해진다.

/** 무기 특성: kg 무게, len 길이(m, 손잡이 포함), grip 1 한손 · 2 양손 */
export interface WepProps { kg: number; len: number; grip: 1 | 2 }
/** 갑옷 등급: 0 천·없음, 1 가죽, 2 사슬, 3 판금 */
export interface ArmProps { cls: 0 | 1 | 2 | 3 }

/** defs.ts 무기 id → 특성(잿불검·조류검은 한손, 불꽃검은 양손: 15 설계서 3장) */
export const WEP: Record<string, WepProps> = {
  none: { kg: .2, len: .1, grip: 1 },
  dagger: { kg: .45, len: .35, grip: 1 },
  sword: { kg: 1.4, len: .95, grip: 1 },
  great: { kg: 3.2, len: 1.45, grip: 2 },
  ember: { kg: 1.6, len: 1.0, grip: 1 },
  tide: { kg: 1.5, len: 1.0, grip: 1 },
  ignw: { kg: 3.4, len: 1.5, grip: 2 },
  rimeb: { kg: 1.6, len: 1.05, grip: 1 },
  stormb: { kg: 1.7, len: 1.08, grip: 1 },
  voidb: { kg: 1.8, len: 1.1, grip: 1 },
  starb: { kg: 1.8, len: 1.12, grip: 1 },
  originb: { kg: 1.9, len: 1.14, grip: 2 },
  silentb: { kg: 1.95, len: 1.16, grip: 1 },
  flameb: { kg: 2, len: 1.18, grip: 1 },
  dawnb: { kg: 2, len: 1.2, grip: 1 },
  sunb: { kg: 2, len: 1.22, grip: 1 },
  halob: { kg: 1.9, len: 1.2, grip: 1 },
  noerab: { kg: 1.9, len: 1.22, grip: 1 },
  iserb: { kg: 2, len: 1.24, grip: 1 },
  kairb: { kg: 2.1, len: 1.26, grip: 1 },
  veyb: { kg: 2.2, len: 1.28, grip: 1 },
  orwb: { kg: 2.3, len: 1.3, grip: 1 },
  eilb: { kg: 2.3, len: 1.35, grip: 1 },
  tesb: { kg: 2.4, len: 1.38, grip: 1 },
  urvb: { kg: 2.45, len: 1.4, grip: 1 },
  arvb: { kg: 2.5, len: 1.42, grip: 1 },
  hesb: { kg: 2.55, len: 1.44, grip: 2 },
  crmb: { kg: 2.6, len: 1.45, grip: 2 }, glab: { kg: 2.6, len: 1.46, grip: 1 }, phtb: { kg: 2.6, len: 1.47, grip: 1 }, drdb: { kg: 2.65, len: 1.48, grip: 2 }, drcb: { kg: 2.65, len: 1.49, grip: 2 }, phxb: { kg: 2.7, len: 1.5, grip: 1 }, csmb: { kg: 2.7, len: 1.5, grip: 2 }, aeob: { kg: 2.7, len: 1.5, grip: 1 }, immb: { kg: 2.75, len: 1.5, grip: 2 },   // 205
};
/** defs.ts 갑옷 id → 등급 */
export const ARM: Record<string, ArmProps> = {
  none: { cls: 0 }, leather: { cls: 1 }, chain: { cls: 2 }, plate: { cls: 3 }, ashen: { cls: 3 }, tidep: { cls: 3 }, obsp: { cls: 3 }, rimep: { cls: 3 }, stormp: { cls: 3 }, voidp: { cls: 3 }, starp: { cls: 3 }, originp: { cls: 3 }, silentp: { cls: 3 }, flamep: { cls: 3 }, dawnp: { cls: 3 }, sunp: { cls: 3 }, haloa: { cls: 3 }, noeraa: { cls: 3 }, isera: { cls: 3 }, kaira: { cls: 3 }, veya: { cls: 3 }, orwa: { cls: 3 }, eila: { cls: 3 }, tesa: { cls: 3 }, urvp: { cls: 3 }, arvp: { cls: 3 }, hesa: { cls: 3 }, crma: { cls: 3 }, glaa: { cls: 3 }, phta: { cls: 3 }, drda: { cls: 3 }, drca: { cls: 3 }, phxa: { cls: 3 }, csma: { cls: 3 }, aeoa: { cls: 3 }, imma: { cls: 3 },
};

/** 무게감(휘두르기 어려움): 무게 × (손에서 무게중심까지 길이 근사), 양손이면 두 팔이 나눠 듦 */
export const heftOf = (w: WepProps) => w.kg * (.4 + w.len) / (w.grip === 2 ? 1.7 : 1);
/** 무게감 h 인 무기의 칼질 한 번 자연 길이(초) = 들기+내려치기+멈춤+돌아오기 (motion3d.swingOf 합과 같음) */
export const natSwingT = (h: number) => .332 + .259 * h;

/** 239 활·지팡이의 모양: l 짧은 활·가벼운 지팡이, m 보통, h 긴 활·큰 지팡이. 장비(Gear.s)에 적고, 없으면 그 무기의 타고난 모양. 칼을 쓰는 직업에게는 뜻이 없음 */
export type Shape = 'l' | 'm' | 'h'; export const SHAPES: readonly Shape[] = ['l', 'm', 'h'];
/** 무기 이름표: 모양을 바꾼 것은 id~모양. 빠르기·특기·3D 모양·그림이 모두 이것을 받음 */
export const wepLook = (x?: { id: string; s?: string } | null): string | undefined => x ? x.s ? `${x.id}~${x.s}` : x.id : undefined;
export const baseId = (look?: string) => look?.split('~')[0];
/** 모양을 바꿀 수 있는 무기: 기본 네 단계를 뺀 보스·이야기 무기 */
export const canShape = (id?: string) => !!id && id in WEP && !['none', 'dagger', 'sword', 'great', 'ember'].includes(id);

/** 칼 종류(2026-12-30 사용자 "각 무기에 따라 칼속도도 달라지게"): 단검, 가는 날·휜 날(세검), 장검, 두 손 대검. 날 모양(sword3d SWORDS)과 같은 구분 */
export type WepKind = 'dagger' | 'thin' | 'long' | 'great';
const THIN = ['voidb', 'starb', 'silentb', 'phtb'];
export const wepKind = (look?: string): WepKind => { const id = baseId(look); return !id || id === 'none' || id === 'dagger' ? 'dagger' : WEP[id]?.grip === 2 ? 'great' : THIN.includes(id) ? 'thin' : 'long'; };
/** 종류 → 공격 주기 배율 k(재사용·동작 길이·판정 순간에 곱함). 한 번 피해에도 k 를 곱해 초당 피해는 무기마다 같음.
 *  예전(235 전)에는 무게로 정해 레벨이 높은 칼일수록 느려졌음(코스믹 소드 1.64배, 두 손 대검 1.33배보다 느림) */
export const TEMPO: Record<WepKind, number> = { dagger: .5, thin: .68, long: 1, great: 1.7 };
/** 활·지팡이도 종류마다(2026-12-31 사용자 "활속도 같은건?" → "알아서 좀 해봐"): 활은 활대 굽이(stick3d BEND: 깊은 반달은 짧은 활, 길고 완만하면 긴 활), 지팡이는 머리 크기 */
export type Shot = 'light' | 'mid' | 'heavy'; export type ShotOf = 'arrow' | 'bolt';
export const SHOTS: Record<ShotOf, { light: readonly string[]; heavy: readonly string[] }> = {
  arrow: { light: ['dagger', 'tide', 'voidb', 'halob', 'hesb', 'drcb', 'phxb', 'immb'], heavy: ['sword', 'silentb', 'starb', 'noerab', 'orwb', 'veyb', 'glab', 'csmb'] },
  bolt: { light: ['dagger', 'silentb', 'kairb', 'iserb', 'noerab', 'ignw', 'starb', 'originb', 'flameb'], heavy: ['great', 'dawnb', 'veyb', 'arvb', 'phxb', 'drdb', 'drcb', 'csmb', 'immb'] },
};
const SHAPE_KIND: Record<string, Shot> = { l: 'light', m: 'mid', h: 'heavy' };
export const shotKind = (look: string | undefined, of: ShotOf): Shot => { const [id, s] = (look ?? '').split('~'); return SHAPE_KIND[s] ?? born(id, of); };
const born = (id: string, of: ShotOf): Shot => id && SHOTS[of].light.includes(id) ? 'light' : id && SHOTS[of].heavy.includes(id) ? 'heavy' : 'mid';
/** 주기 배율. 활은 0.7초(짧은 활 0.5 · 긴 활 1.1), 지팡이는 1초(가벼운 0.7 · 큰 1.5)에 곱함. 한 발 피해에도 곱해 초당 피해는 같음 */
export const SHOT_TEMPO: Record<ShotOf, Record<Shot, number>> = { arrow: { light: .5 / .7, mid: 1, heavy: 1.1 / .7 }, bolt: { light: .7, mid: 1, heavy: 1.5 } };
/** 화살·마력탄이 나가기까지(초, 배율 1). 무거울수록 오래 당김: 배율의 제곱 */
export const SHOT_LEAD = { at: .12, T: .35 }; export const drawK = (k: number) => k > 1 ? k * k : k;
/** of: 활(arrow)·지팡이(bolt)를 쓰는 직업, 없으면 칼 */
export const wepTempo = (id?: string, of?: string): number => of === 'arrow' || of === 'bolt' ? SHOT_TEMPO[of][shotKind(id, of)] : TEMPO[wepKind(id)];
const KIND_N = { dagger: '단검', thin: '세검', long: '장검', great: '대검', arrow: { light: '짧은 활', mid: '활', heavy: '긴 활' }, bolt: { light: '가벼운 지팡이', mid: '지팡이', heavy: '큰 지팡이' } } as const;
/** 모양까지 넣은 이름: 보우 → 쇼트보우·롱보우, 스태프 → 라이트 스태프·그랜드 스태프 */
const SHAPE_N: Record<ShotOf, Record<Shot, string>> = { arrow: { light: '쇼트보우', mid: '보우', heavy: '롱보우' }, bolt: { light: '라이트 스태프', mid: '스태프', heavy: '그랜드 스태프' } };
export const shapeName = (n: string, look: string, of?: string): string => (of === 'arrow' || of === 'bolt') && canShape(baseId(look)) ? n.replace(of === 'arrow' ? /보우$/ : /스태프$/, SHAPE_N[of][shotKind(look, of)]) : n;
/** 화면에 적는 종류 이름 */
export const kindName = (id?: string, of?: string): string => of === 'arrow' || of === 'bolt' ? KIND_N[of][shotKind(id, of)] : KIND_N[wepKind(id)];
/** 갑옷 등급 → 이동 속도 배율(사슬 = 1). 무거울수록 느리고 가벼울수록 빠름 */
export const ARM_MOVE = [1.04, 1.02, 1, .97] as const;
/** 직업별 갑옷 등급 상한: 같은 칸이라도 궁수는 경갑, 마법사는 로브(content.ts CLS.arm 이름) */
export const ARM_CAP: Record<string, number> = { archer: 1, mage: 0 };
export const armClass = (id?: string, cls?: string) => Math.min((ARM[id || 'none'] ?? ARM.none).cls, ARM_CAP[cls || ''] ?? 3) as ArmProps['cls'];
export const armMove = (id?: string, cls?: string) => ARM_MOVE[armClass(id, cls)];
