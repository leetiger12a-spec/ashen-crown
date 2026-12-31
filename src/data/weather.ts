// 89 날씨: 구역마다 비(r)·눈(s)·재(a)·없음(.). 구역 번호 순서는 defs ZN. 비는 실제 시각 기준 4분 내리고 2분 갬(3D 입자·소리가 같은 시계를 씀)
export const WEATHER = '..r.a.r..a.s.r.r...a.r.......s.r...a.r.r.r.r.r...................';
export type Weather = '' | 'rain' | 'snow' | 'ash';
export const WX = { cycle: 360, on: 240 };
export function weatherOf(z: number, sec: number): Weather {
  const k = WEATHER[z];
  if (k === 's') return 'snow'; if (k === 'a') return 'ash';
  if (k === 'r') return ((sec % WX.cycle) + WX.cycle) % WX.cycle < WX.on ? 'rain' : '';
  return '';
}
export const weatherNow = (z: number) => weatherOf(z, Date.now() / 1000);
/** 94 화면 표시: 지금 날씨와 바뀔 때까지 남은 초(비 구역만, 그 밖은 -1) */
export function weatherLeft(z: number, sec: number): number {
  if (WEATHER[z] !== 'r') return -1;
  const ph = ((sec % WX.cycle) + WX.cycle) % WX.cycle;
  return Math.ceil(ph < WX.on ? WX.on - ph : WX.cycle - ph);
}
/** 94 미니맵 아래 글자: "비 2:31"(그칠 때까지) · "갬 1:05"(비 올 때까지) · "눈" · "재" · 없으면 빈 글자 */
export function weatherText(z: number, sec: number): string {
  const w = weatherOf(z, sec), l = weatherLeft(z, sec), mm = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  if (w === 'snow') return '눈'; if (w === 'ash') return '재';
  if (l < 0) return '';
  return `${w === 'rain' ? '비' : '갬'} ${mm(l)}`;
}
