// 첨탑 시뮬 장비표(arena.ts·tower.ts 공용). 70: Lv50 이후는 사냥 시뮬과 같은 장비 단계(레벨 10마다 무기·갑옷 한 단계), 200: Lv 160~250
export const HI: [number, string, string][] = [[50, 'tide', 'obsp'], [60, 'ignw', 'rimep'], [70, 'rimeb', 'stormp'], [80, 'stormb', 'voidp'], [90, 'voidb', 'starp'], [100, 'starb', 'originp'], [110, 'originb', 'silentp'], [120, 'silentb', 'flamep'], [130, 'flameb', 'dawnp'], [140, 'dawnb', 'sunp'], [150, 'sunb', 'haloa'],
  [160, 'halob', 'noeraa'], [170, 'noerab', 'isera'], [180, 'iserb', 'kaira'], [190, 'kairb', 'veya'], [200, 'veyb', 'orwa'], [210, 'orwb', 'eila'], [220, 'eilb', 'tesa'], [230, 'tesb', 'urvp'], [240, 'urvb', 'arvp'], [250, 'arvb', 'hesa']];
/** 그 레벨에서 입고 있을 무기·갑옷 */
export const gearOf = (lv: number): [string, string] => { const h = HI.filter(x => lv >= x[0]).at(-1) ?? HI[0]; return [h[1], h[2]]; };
