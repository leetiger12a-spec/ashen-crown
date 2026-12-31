// 286 낚시: 물고기 28종과 규칙. 몸의 생김새는 render3d/fishgeo3d.ts
export type Water = 'river' | 'swamp' | 'ice' | 'void' | 'sea';
export const WATERS: Record<Water, { n: string; z: number[]; at: string }> = {
  river: { n: '강', z: [0, 1, 2], at: '마을 동쪽 강, 블랙 포레스트' }, swamp: { n: '늪과 지하 물길', z: [6, 7, 51, 52], at: '선큰 스웜프, 선큰 팰리스, 워터 프리즌' }, ice: { n: '얼음 물', z: [11], at: '스노우 필드' }, void: { n: '보이드 바다', z: [15], at: '보이드 코스트' }, sea: { n: '먼바다', z: [21, 58], at: '코랄 베이, 선셋 필드' } };
/** r 귀함 0 흔함 1 가끔 2 귀함 3 아주 귀함 4 전설, cm [작은 것, 큰 것], night 1 밤에만 -1 낮에만, df 힘(0~1) */
export interface FishDef { id: string; n: string; w: Water; r: 0 | 1 | 2 | 3 | 4; cm: [number, number]; night?: 1 | -1; df: number }
const f = (id: string, n: string, w: Water, r: FishDef['r'], a: number, b: number, df: number, night?: 1 | -1): FishDef => ({ id, n, w, r, cm: [a, b], df, ...(night ? { night } : {}) });
export const FISH: FishDef[] = [
  f('dace', '리버 대스', 'river', 0, 9, 24, .1), f('trout', '브룩 트라우트', 'river', 0, 18, 48, .25), f('perch', '스트라이프 퍼치', 'river', 0, 14, 38, .2, -1), f('carp', '선셋 카프', 'river', 1, 35, 85, .4), f('pike', '리드 파이크', 'river', 1, 45, 110, .5), f('catfish', '위스커 캣', 'river', 2, 60, 150, .6, 1), f('koi', '문라이트 코이', 'river', 3, 45, 90, .65, 1), f('king', '골든 리버킹', 'river', 4, 120, 210, .85),
  f('goby', '머드 구비', 'swamp', 0, 6, 17, .15), f('tetra', '고스트 테트라', 'swamp', 0, 4, 9, .2), f('eel', '보그 일', 'swamp', 1, 50, 130, .45), f('puffer', '톡신 퍼퍼', 'swamp', 1, 15, 40, .4), f('angler', '랜턴 앵글러', 'swamp', 2, 30, 95, .6), f('gar', '아머 가르', 'swamp', 3, 90, 220, .75),
  f('smelt', '글래스 스멜트', 'ice', 0, 8, 18, .2), f('char', '프로스트 차르', 'ice', 1, 30, 75, .45), f('horn', '아이스혼', 'ice', 2, 50, 120, .6), f('sturgeon', '글레이셔 스터전', 'ice', 4, 180, 340, .85),
  f('wisp', '보이드 테일', 'void', 0, 15, 40, .3), f('ray', '스타더스트 레이', 'void', 2, 60, 170, .6), f('moon', '이클립스 문피쉬', 'void', 3, 110, 260, .7), f('levia', '리프트 서펀트', 'void', 4, 260, 520, .9),
  f('tang', '코랄 탱', 'sea', 0, 12, 30, .25), f('snapper', '선라이즈 스내퍼', 'sea', 1, 35, 90, .45), f('flyer', '윈드 플라이어', 'sea', 1, 20, 45, .5, -1), f('sail', '스톰 세일핀', 'sea', 2, 150, 320, .7), f('shark', '블레이드 샤크', 'sea', 3, 180, 420, .8), f('dragon', '오리진 드래곤피쉬', 'sea', 4, 200, 460, .92)];
export const FISH_BY = Object.fromEntries(FISH.map(x => [x.id, x])) as Record<string, FishDef>;
/** p 귀함마다 나올 무게, min 사냥 몇 분어치, first 처음 낚은 종의 스피릿 샤드, full 하루 제값 마리 수(그 뒤 rest 배), set 물가 하나를 다 모은 보상(무기·갑옷 블레스드 스크롤 각) */
export const FI = { lv: 5, near: 2.6, p: [55, 28, 12, 4, 1], min: [.11, .22, .7, 2, 5], first: [1, 2, 4, 8, 20], full: 40, rest: .25, set: 2,
  cast: .9, wait: [2.5, 7] as [number, number], bite: 1.15, /** 끌어올리기: 손 놓으면 떨어지는 힘, 당기면 오르는 힘, 초록 칸 크기, 차는 속도·빠지는 속도 */ g: 1.5, up: 2.1, zone: .34, fill: .17, drain: .15, start: .35 };
export const RARE_N = ['흔함', '가끔', '귀함', '아주 귀함', '전설'] as const, RARE_C = ['#c8c0b0', '#7fd08a', '#6fb4ff', '#c98aff', '#ffc84a'] as const;
export const waterOf = (z: number): Water | null => (Object.keys(WATERS) as Water[]).find(w => WATERS[w].z.includes(z)) ?? null;
/** 이 물에서 지금 낚일 수 있는 것 */
export const canBite = (w: Water, night: boolean) => FISH.filter(x => x.w === w && (!x.night || (x.night === 1) === night));
/** 하나 고름. auto 는 귀한 것(2 부터)이 안 나옴 */
export function rollFish(w: Water, night: boolean, auto: boolean, rnd = Math.random): FishDef { const L = canBite(w, night).filter(x => !auto || x.r < 2), W = L.map(x => FI.p[x.r] / L.filter(y => y.r === x.r).length); let k = rnd() * W.reduce((a, b) => a + b, 0); for (let i = 0; i < L.length; i++) if ((k -= W[i]) <= 0) return L[i]; return L[0]; }
/** 크기(cm): 가운데가 흔하고 아주 큰 것은 드묾 */
export const rollCm = (d: FishDef, rnd = Math.random) => Math.round((d.cm[0] + (d.cm[1] - d.cm[0]) * ((rnd() + rnd() + rnd()) / 3) ** 1.15) * 10) / 10;
/** n 종마다 [마리, 가장 큰 cm], day·got 오늘 낚은 수, set 다 모은 물가 */
export interface FishRec { n: Record<string, [number, number]>; day: string; got: number; set: Water[] }
export const newFish = (): FishRec => ({ n: {}, day: '', got: 0, set: [] });
export function fixFish(v?: Partial<FishRec> | null): FishRec { const n: FishRec['n'] = {}; if (v?.n && typeof v.n === 'object') for (const [k, q] of Object.entries(v.n)) if (FISH_BY[k] && Array.isArray(q) && q[0] > 0) n[k] = [Math.floor(q[0]), Math.min(FISH_BY[k].cm[1], Math.max(0, +q[1] || 0))]; return { n, day: typeof v?.day === 'string' ? v.day : '', got: Math.max(0, Math.floor(v?.got || 0)), set: Array.isArray(v?.set) ? (Object.keys(WATERS) as Water[]).filter(w => v!.set!.includes(w)) : [] }; }
