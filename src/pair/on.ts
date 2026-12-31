// 270 짝짓기: 게임 본체가 바로 아는 것은 이만큼. 짝지었거나 운영자일 때만 나머지를 받음
export const KID = 'ac.kid', OPK = 'ac.op';
const has = (k: string) => { try { return !!localStorage.getItem(k); } catch { return false; } };
export const isKid = () => has(KID), isOp = () => has(OPK);
/** 운영자가 켜 준 혜택(몬스터 경험치·떨어진 골드 배수). 짝짓지 않았으면 늘 1 */
export const OPB = { x: 1, g: 1 };
