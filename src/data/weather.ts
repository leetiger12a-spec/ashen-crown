// 89 날씨: 구역마다 비(r)·눈(s)·재(a)·없음(.). 구역 번호 순서는 defs ZN. 비는 실제 시각 기준 4분 내리고 2분 갬(3D 입자·소리가 같은 시계를 씀)
export const WEATHER = '..r.a.r..a.s.r.r...a.r.......s.r...a.r.r.';
export type Weather = '' | 'rain' | 'snow' | 'ash';
export const WX = { cycle: 360, on: 240 };
export function weatherOf(z: number, sec: number): Weather {
  const k = WEATHER[z];
  if (k === 's') return 'snow'; if (k === 'a') return 'ash';
  if (k === 'r') return ((sec % WX.cycle) + WX.cycle) % WX.cycle < WX.on ? 'rain' : '';
  return '';
}
export const weatherNow = (z: number) => weatherOf(z, Date.now() / 1000);
