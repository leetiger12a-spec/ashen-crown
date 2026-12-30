// 182 「일곱 봉인의 지하묘지」 수치. 두 주가 한 바퀴: 홀수 주(주 번호)는 봉인석 모으기, 이어지는 짝수 주는 묘지가 열림
export const TB = {
  lv: 30, need: 40, /** 봉인석이 나올 확률(모으는 주 / 열린 주) */ p: [.09, .045], under: 12 /* 내 레벨보다 이만큼 낮은 몬스터까지 */,
  hp: 1.05, atk: 1, xp: 1, gold: 1.05, resp: 24, /** 올드 코인: 처치마다 확률, 봉인 하나를 켤 때마다 더 */ coin: .28, coinUp: .02,
  boss: { hp: 1.3, atk: 1, xp: 45, gold: 30, coin: 25, resp: 1500, min: 30, shard: 12 },
  spikeDmg: .08,
} as const;
/** 봉인 일곱: 이름·빛깔·켰을 때 열리는 방 */
export const SEALS = [
  { n: '재', c: 0xff8a4a, room: '엠버 크립트' }, { n: '피', c: 0xe04848, room: '블러드 챔버' }, { n: '서리', c: 0x86c8ff, room: '프로스트 챔버' }, { n: '뿌리', c: 0x86d06a, room: '루트 그레이브' },
  { n: '속삭임', c: 0xb48aff, room: '위스퍼 라이브러리' }, { n: '별', c: 0xfff0b0, room: '스타 챔버' }, { n: '왕관', c: 0xffc24a, room: '오르벤 챔버' },
] as const;
/** 떠돌이 상인 네브의 물건: 올드 코인 값과 한 바퀴에 살 수 있는 수 */
export const TSHOP = [
  { id: 'sshard', n: 5, c: 18, max: 8 }, { id: 'bsw', n: 1, c: 35, max: 3 }, { id: 'bsa', n: 1, c: 35, max: 3 }, { id: 'seal', n: 3, c: 24, max: 5 }, { id: 'haste2', n: 2, c: 12, max: 6 }, { id: 'tpt', n: 1, c: 45, max: 2 },
] as const;
export interface TombSave { /** 바퀴 번호 */ cy: string; /** 봉인마다 모은 봉인석 */ st: number[]; /** 먼저 채울 봉인 */ pick: number; /** 물건마다 산 수 */ buy: number[]; /** 이번 바퀴에 대사제를 쓰러뜨림 */ boss: boolean; /** 모두 켠 바퀴 수·대사제를 쓰러뜨린 수 */ all: number; n: number }
export const newTomb = (): TombSave => ({ cy: '', st: Array(7).fill(0), pick: 0, buy: TSHOP.map(() => 0), boss: false, all: 0, n: 0 });
const int = (v: unknown, m = 1e6) => Math.max(0, Math.min(m, Math.floor(Number(v)) || 0));
export const fixTomb = (v?: Partial<TombSave> | null): TombSave => ({ cy: typeof v?.cy === 'string' ? v.cy : '', st: Array.from({ length: 7 }, (_, i) => int(v?.st?.[i], TB.need)), pick: int(v?.pick, 6), buy: TSHOP.map((s, i) => int(v?.buy?.[i], s.max)), boss: v?.boss === true, all: int(v?.all), n: int(v?.n) });
/** 주 번호 → 몇 바퀴째인지, 묘지가 열린 주인지 */
export const tombWeek = (wk: string) => { const w = +wk || 0; return { cy: String((w + 1) >> 1), open: w % 2 === 0 }; };
export const sealLit = (t: TombSave, i: number) => t.st[i] >= TB.need;
export const litN = (t: TombSave) => t.st.filter(v => v >= TB.need).length;
/** 봉인석 하나를 넣음: 고른 봉인부터, 다 찼으면 앞에서부터. 새로 켜진 봉인 번호, 넣었으면 -1, 더 넣을 곳이 없으면 -2 */
export function putStone(t: TombSave): number { const i = t.st[t.pick] < TB.need ? t.pick : t.st.findIndex(v => v < TB.need); if (i < 0) return -2; return ++t.st[i] >= TB.need ? i : -1; }
