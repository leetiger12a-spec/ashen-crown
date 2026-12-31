// 281 계절 축제: 날짜로 저절로 열리는 네 축제. 마을 장식·축제 조각(사냥)·하루 선물·교환. 조각이 남으면 끝난 뒤 골드로 바뀜
export type FestId = 'star' | 'bloom' | 'fire' | 'crop';
/** from·to 는 [달, 날](끝 날 포함). star 는 해를 넘김 */
export interface Fest { id: FestId; n: string; tok: string; col: string; from: [number, number]; to: [number, number]; d: string; hat: string }
export const FESTS: Fest[] = [
  { id: 'star', n: '스타라이트 페스티벌', tok: '스타 오너먼트', col: '#ffd070', from: [12, 24], to: [1, 14], d: '한 해가 저물고 새해가 온다. 광장에 별나무가 섰다.', hat: '스타라이트 모자' },
  { id: 'bloom', n: '블로섬 페스티벌', tok: '블로섬 페탈', col: '#ffa8cc', from: [4, 1], to: [4, 18], d: '벚꽃이 마을을 덮었다.', hat: '블로섬 화관' },
  { id: 'fire', n: '랜턴 페스티벌', tok: '랜턴 심지', col: '#ffa050', from: [7, 20], to: [8, 10], d: '여름밤, 종이등 수백 개에 불을 켰다.', hat: '랜턴 삿갓' },
  { id: 'crop', n: '하베스트 페스티벌', tok: '하베스트 콘', col: '#ff9a40', from: [10, 18], to: [11, 5], d: '거둔 곡식과 웃는 호박이 광장에 가득하다.', hat: '펌킨 모자' }];
/** p 한 마리에서 조각이 나올 확률, cap 하루에 모으는 수, gift 하루 선물(분어치·조각), left 남은 조각 하나 값(사냥 분) */
export const FE = { lv: 10, under: 8, p: .05, cap: 60, gift: 20, giftTok: 10, left: .25, hat: 150 };
const num = (m: number, d: number) => m * 100 + d;
export function festOf(d = new Date()): Fest | null { const n = num(d.getMonth() + 1, d.getDate()); return FESTS.find(f => { const a = num(...f.from), b = num(...f.to); return a <= b ? n >= a && n <= b : n >= a || n <= b; }) ?? null; }
/** 이번 축제의 열쇠: 해를 넘기는 축제는 시작한 해로 */
export const festKey = (f: Fest, d = new Date()) => `${f.id}-${d.getFullYear() - (num(d.getMonth() + 1, d.getDate()) < num(...f.from) ? 1 : 0)}`;
/** 끝까지 남은 날(오늘 포함) */
export function festDays(f: Fest, d = new Date()) { const y = d.getFullYear() + (num(...f.to) < num(d.getMonth() + 1, d.getDate()) ? 1 : 0); return Math.round((Date.UTC(y, f.to[0] - 1, f.to[1]) - Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5) + 1; }
/** 교환. max 는 축제마다 살 수 있는 수, min 은 사냥 분어치 경험치·골드 */
export const FE_SHOP: { id: string; cost: number; max: number; item?: string; n?: number; min?: number }[] = [
  { id: 'gsw', cost: 90, max: 2, item: 'gsw', n: 1 }, { id: 'gsa', cost: 90, max: 2, item: 'gsa', n: 1 }, { id: 'bsw', cost: 25, max: 6, item: 'bsw', n: 1 }, { id: 'bsa', cost: 25, max: 6, item: 'bsa', n: 1 },
  { id: 'shard', cost: 15, max: 10, item: 'sshard', n: 2 }, { id: 'haste', cost: 8, max: 20, item: 'haste', n: 1 }, { id: 'exp', cost: 20, max: 15, min: 25 }];
/** key 이번 축제, tok 가진 조각, day·got 오늘 모은 수, gift 선물 받은 날, buy 산 수, hats 가진 모자, hat 쓴 모자 */
export interface FestRec { key: string; tok: number; day: string; got: number; gift: string; buy: Record<string, number>; hats: FestId[]; hat: FestId | '' }
export const newFest = (): FestRec => ({ key: '', tok: 0, day: '', got: 0, gift: '', buy: {}, hats: [], hat: '' });
const nn = (v: unknown, hi = 9999) => typeof v === 'number' && v > 0 ? Math.min(hi, Math.floor(v)) : 0, st = (v: unknown) => typeof v === 'string' ? v : '';
export function fixFest(v?: Partial<FestRec> | null): FestRec { const ids = FESTS.map(f => f.id), hats = Array.isArray(v?.hats) ? ids.filter(i => v!.hats!.includes(i)) : [], hat = hats.includes(v?.hat as FestId) ? v!.hat as FestId : '', b = v?.buy && typeof v.buy === 'object' ? v.buy : {}; return { key: st(v?.key), tok: nn(v?.tok), day: st(v?.day), got: nn(v?.got), gift: st(v?.gift), buy: Object.fromEntries(FE_SHOP.filter(s => nn(b[s.id])).map(s => [s.id, nn(b[s.id])])), hats, hat }; }
