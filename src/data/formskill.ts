// 241 변신 전용 스킬: 변신 중에만 쓰는 큰 기술. 직업마다 Lv 350 · 600 에 하나씩. 단추 하나로, 준비된 것 가운데 센 것부터 나감
export interface FormSkill { id: string; cls: string; lv: number; n: string; d: string; mul: number; r: number; cd: number; mp: number; col: string; /** 누구 둘레에: 나 · 대상 */ at: 'me' | 'tgt'; /** 닿기까지(초) */ lead: number; /** 기절(초, 보스는 둔화) */ stun?: number; /** 최대 체력에서 되찾는 비율 */ heal?: number }
const F = (id: string, cls: string, lv: number, n: string, d: string, mul: number, r: number, cd: number, mp: number, col: string, at: 'me' | 'tgt', lead: number, x: Partial<FormSkill> = {}): FormSkill => ({ id, cls, lv, n, d, mul, r, cd, mp, col, at, lead, ...x });
export const FORM_SK: readonly FormSkill[] = [
  F('stomp', 'knight', 350, '워 스톰프', '땅을 굴러 둘레의 적을 치고 1.5초 기절시킨다', 3.2, 3.6, 30, 60, '#ffb070', 'me', .35, { stun: 1.5 }),
  F('dragon', 'knight', 600, '드라코닉 버스트', '용의 불길이 둘레를 휩쓴다', 5, 4.4, 60, 90, '#ffc040', 'me', .45),
  F('tempest', 'archer', 350, '윈드 템페스트', '대상 둘레에 칼바람을 일으킨다', 3.2, 3.2, 30, 60, '#c8f0a0', 'tgt', .35),
  F('valkyrie', 'archer', 600, '발키리 레인', '하늘에서 빛의 창이 쏟아진다', 5, 3.8, 60, 90, '#ffe8a8', 'tgt', .55),
  F('harvest', 'mage', 350, '소울 하비스트', '대상 둘레의 영혼을 거두고 체력 8%를 되찾는다', 3, 3.4, 30, 60, '#90f0d0', 'tgt', .4, { heal: .08 }),
  F('cosmic', 'mage', 600, '코스믹 노바', '별이 모였다가 터진다', 5.2, 4, 60, 90, '#c0a8ff', 'tgt', .6),
  F('judgment', 'lord', 350, '스카이 저지먼트', '번개의 기둥이 대상 둘레에 내리꽂힌다', 3.2, 3.4, 30, 60, '#a8d0ff', 'tgt', .4),
  F('phoenix', 'lord', 600, '피닉스 라이즈', '불새가 솟아 둘레를 태우고 체력 15%를 되찾는다', 4.6, 4.2, 60, 90, '#ff9038', 'me', .5, { heal: .15 }),
];
/** 이 직업·레벨에서 쓸 수 있는 것(센 것부터) */
export const formSkills = (cls: string, lv: number) => FORM_SK.filter(s => s.cls === cls && lv >= s.lv).sort((a, b) => b.lv - a.lv);
