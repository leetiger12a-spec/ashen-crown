// 180 잠든 산 바르고스: 대형 용 레이드의 수치(놀이와 3D 동작이 함께 읽음)
export const VG = {
  lv: 40, token: 'vscale', time: 600, depth: 6 /* 증표를 주는 지하던전 층(0부터) */,
  size: 2.2, sz: 80, body: 1.75, turn: .6, arc: 1.05, reach: 2.75,
  hp: 4.84, atk: 1.6, def: 1,
  roar: 2.4, gap: [1.7, 1.45, 1.25, .75], fast: 1.22,
  /** 동작: dur 전체 초, hit 땅에 닿는 순간, mul 공격력 배수 */
  act: {
    bite: { dur: 1.2, hit: .62, mul: .8 }, pawL: { dur: 1.9, hit: 1.1, mul: 1.45 }, pawR: { dur: 1.9, hit: 1.1, mul: 1.45 }, tailL: { dur: 2.2, hit: 1.3, mul: 1.35 }, tailR: { dur: 2.2, hit: 1.3, mul: 1.35 }, wing: { dur: 2.1, hit: 1.15, mul: .9 },
    breath: { dur: 3.6, hit: 1.3, end: 2.9, sweep: .75, mul: .55 }, crack: { dur: 2.4, hit: 1.4, mul: 1.05 },
  },
  phase: [.7, .4, .15], pups: 3, pupHp: 2, pupAtk: .31,
  seal: 10, shard: 20, bs: 2, min: 40,
} as const;
export type VAct = keyof typeof VG.act;
export interface VargosSave { wk: string; done: boolean; n: number; best: number }
export const newVargos = (): VargosSave => ({ wk: '', done: false, n: 0, best: 0 });
const int = (v: unknown) => Math.max(0, Math.min(1e6, Math.floor(Number(v)) || 0));
export const fixVargos = (v?: Partial<VargosSave> | null): VargosSave => ({ wk: typeof v?.wk === 'string' ? v.wk : '', done: !!v?.done, n: int(v?.n), best: int(v?.best) });
/** 쉬는 자세의 감긴 꼬리(마디별 옆 굽힘) */
export const CURL = [.3, .38, .46, .5];
/** 바르고스의 치는 자리(그림·소리를 따로 냄) */
export const VMK = new Set(['vbite', 'vpaw', 'vtail', 'vwing', 'vfire', 'vcrack']);
/** 알 자리(용 기준): 새끼가 깨어나는 곳 */
export const EGGS: [number, number][] = [[-5.4, 1.2], [5.5, 1.6], [-4.6, 4.2]];
