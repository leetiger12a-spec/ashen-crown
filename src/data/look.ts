/** 282 옷장 기록. wep·arm 은 고른 모습의 이름표(활·지팡이는 id~모양), 빈 글은 낀 장비 그대로. got 은 가졌던 무기·갑옷 */
export interface LookRec { wep: string; arm: string; got: string[] }
export const newLook = (): LookRec => ({ wep: '', arm: '', got: [] });
