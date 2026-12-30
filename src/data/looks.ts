// 직업마다 고를 수 있는 남녀 모습(231). 보이는 것만 다르고 능력치·스킬·장비는 같음. 저장에는 P.sex('' 이면 그 직업의 처음 모습)
export type Sex = 'm' | 'f';
/** 처음부터 있던 모습 */
export const OWN: Record<string, Sex> = { knight: 'm', lord: 'm', archer: 'f', mage: 'f' };
/** 지금 고를 수 있는 모습. 다 된 것만 넣음(남자 엘프·마법사는 몸이 오면 추가) */
export const SEXES: Record<string, readonly Sex[]> = { knight: ['m', 'f'], lord: ['m', 'f'], archer: ['f'], mage: ['f'] };
export const SEX_N: Record<Sex, string> = { m: '남자', f: '여자' };
export const isSex = (v: unknown): v is Sex => v === 'm' || v === 'f';
/** 실제로 보일 모습: 없는 것을 골랐으면 처음 모습 */
export const sexOf = (cls: string, sex?: string | null): Sex => (SEXES[cls]?.find(s => s === sex) ?? OWN[cls] ?? 'm');
export const canSex = (cls: string) => (SEXES[cls]?.length ?? 0) > 1;
/** 얼굴·그림·목소리 이름: 처음 모습은 직업 이름 그대로, 반대 모습은 뒤에 _f·_m */
export const lookId = (cls: string, sex?: string | null) => { const s = sexOf(cls, sex); return s === OWN[cls] ? cls : `${cls}_${s}`; };
