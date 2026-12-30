// 238 무기 종류마다의 특기: 기본 공격에만 붙음(스킬은 그대로). 빠르기(heft TEMPO)로 이미 초당 피해가 같으므로, 특기의 이득도 종류마다 비슷하게(약 10~15%) 맞춤. 재기: tests/sim/trait.ts
import { shotKind, wepKind, type Shot, type ShotOf, type WepKind } from './heft.ts';
/** combo n 번째마다 두 번 더 · keen 같은 적을 이어 치면 치명이 오름 · parry 쳐내고 되베기 · sweep 앞의 여럿 · calm 제자리에서 쏠수록 세짐 · pierce 뒤까지 꿰뚫음 · flow 스킬이 빨리 돌아옴 · echo n 번째마다 한 번 더 울림 · blast 둘레로 번짐 */
export type TraitId = 'combo' | 'volley' | 'keen' | 'parry' | 'sweep' | 'calm' | 'pierce' | 'flow' | 'echo' | 'blast';
export interface Trait { n: string; d: string; /** n 번째마다 */ every?: number; /** 더하는 피해 배율 */ mul?: number; /** 더 때리는 횟수·마릿수 */ more?: number; /** 닿는 거리(칸) */ r?: number; /** 한 번에 쌓이는 양과 상한(번) */ step?: number; max?: number; /** 확률 */ p?: number; /** 받는 피해를 이만큼 줄임 */ cut?: number; /** 곁에 다른 적이 없을 때 이 적에게 더하는 배율 */ solo?: number }
export const TRAIT: Record<TraitId, Trait> = {
  combo: { n: '연타', d: '다섯 번째 찌르기마다 두 번 더 찌른다.', every: 5, more: 2, mul: .42 },
  keen: { n: '급소 베기', d: '같은 적을 이어서 벨수록 치명타가 잘 터진다.', step: .05, max: 6 },
  parry: { n: '쳐내기', d: '가끔 적의 공격을 쳐내 절반만 맞고 곧바로 되벤다.', p: .14, cut: .5, mul: .7, r: 2.6 },
  sweep: { n: '휩쓸기', d: '앞에 있는 적을 셋까지 함께 벤다. 적이 하나면 더 깊이 벤다.', more: 2, mul: .4, r: 2.3, solo: .1 },
  volley: { n: '연발', d: '다섯 번째 화살마다 두 대를 더 쏜다.', every: 5, more: 2, mul: .4 },
  calm: { n: '숨 고르기', d: '제자리에서 이어 쏠수록 화살이 세진다.', step: .04, max: 4 },
  pierce: { n: '꿰뚫기', d: '화살이 뒤에 선 적 둘까지 꿰뚫는다. 적이 하나면 더 깊이 박힌다.', more: 2, mul: .45, r: 3.2, solo: .1 },
  flow: { n: '마력 흐름', d: '마력탄이 맞을 때마다 쉬고 있는 스킬이 조금 빨리 돌아온다.', step: .1 },
  echo: { n: '메아리', d: '네 번째 마력탄마다 한 번 더 울린다.', every: 4, mul: .55 },
  blast: { n: '번짐', d: '마력탄이 터지며 둘레의 적 둘까지 휩쓴다. 적이 하나면 더 세게 터진다.', more: 2, mul: .4, r: 1.9, solo: .1 },
};
const SWORD: Record<WepKind, TraitId> = { dagger: 'combo', thin: 'keen', long: 'parry', great: 'sweep' }, SHOT: Record<ShotOf, Record<Shot, TraitId>> = { arrow: { light: 'volley', mid: 'calm', heavy: 'pierce' }, bolt: { light: 'flow', mid: 'echo', heavy: 'blast' } };
/** 낀 무기의 특기. of: 활(arrow)·지팡이(bolt)를 쓰는 직업, 없으면 칼 */
export const traitOf = (id?: string, of?: string): TraitId => of === 'arrow' || of === 'bolt' ? SHOT[of][shotKind(id, of)] : SWORD[wepKind(id)];
