// 휴대폰 속도 재기(293)의 셈과 글: 화면 없이 시험할 수 있게 따로 둠. 결과는 이 화면에만 보이고 어디로도 보내지 않음.
export interface Shot { n: string; /** 그린 장면 사이의 시간(ms) */ gap: number[]; /** 게임 계산(ms) */ sim: number[]; /** 그리기 주문(ms) */ draw: number[]; calls: number; tri: number; mons: number }
export interface Row { n: string; fps: number; /** 느린 5% 때 초당 장수 */ low: number; /** 가장 긴 멈춤(ms) */ max: number; /** 한 장에 프로세서가 쓴 시간(ms) */ cpu: number; calls: number; tri: number; mons: number }
export interface Info { ver: number; at: string; dev: string; gpu: string; scr: string; q: string; cap: number; /** 화면이 낼 수 있는 초당 장수 */ hz: number; plain: string; why: string }
const avg = (a: number[]) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
export function rowOf(s: Shot): Row {
  const g = [...s.gap].sort((a, b) => a - b), k = Math.max(1, Math.round(g.length * .05)), worst = g.slice(-k);
  return { n: s.n, fps: g.length ? Math.round(1000 / avg(g)) : 0, low: g.length ? Math.round(1000 / avg(worst)) : 0, max: Math.round(g.at(-1) ?? 0), cpu: +(avg(s.sim) + avg(s.draw)).toFixed(1), calls: s.calls, tri: s.tri, mons: s.mons };
}
/** 0 부드러움, 1 조금 느림, 2 느림. 화질이 30장으로 묶여 있으면 그 기준으로 */
export const grade = (r: Pick<Row, 'fps'>, cap: number) => { const top = cap || 60; return r.fps >= top * .8 ? 0 : r.fps >= top * .5 ? 1 : 2; };
export const GRADE_W = ['부드러움', '조금 느림', '느림'];
export const slowest = (R: Row[]) => R.reduce((a, b) => b.fps < a.fps ? b : a);
/** 가장 느린 장면을 해상도 절반으로 다시 재어 까닭을 가름. 반으로 줄여 크게 빨라지면 그래픽, 아니면 계산 */
export function whyOf(slow: Row, half: number, cap: number, again: Row = slow): string {
  if (!grade(slow, cap)) return '느린 장면 없음';
  if (!grade(again, cap)) return `처음 들어갈 때 준비하느라 느림(다시 재면 ${again.fps}장)`;   // 296: 한 번 더 재면 멀쩡한데 해상도 덕으로 잘못 읽던 것
  slow = again; if (half >= Math.max(1, slow.fps) * 1.25) return `그래픽 쪽(해상도를 반으로 줄이면 ${half}장)`;
  return slow.cpu >= 1000 / Math.max(1, slow.fps) * .6 ? `계산 쪽(한 장에 ${slow.cpu}ms, 해상도를 줄여도 ${half}장)` : `해상도와 상관없음(줄여도 ${half}장)`;
}
/** 첫 장면(마을)을 끝에 다시 재어 뜨거워져 느려졌는지 */
export const hotWord = (a: Row, b: Row) => b.fps < a.fps * .85 ? `뜨거워지면 느려짐(${a.fps}→${b.fps}장)` : '';
/** 화면이 낼 수 있는 장수가 40도 안 되면 절전 모드일 수 있음 */
export const saverWord = (hz: number) => hz < 40 ? '화면이 초당 40장도 못 냄: 절전 모드인지 확인' : '';
export function speedText(i: Info, R: Row[]): string {
  return [`속도 재기 v${i.ver} ${i.at}`, `기기 ${i.dev} · ${i.gpu}`, `화면 ${i.scr} · 최고 ${i.hz}장`, `화질 ${i.q}${i.cap ? ` (${i.cap}장 제한)` : ''}`,
    ...R.map(r => `${r.n} ${r.fps}/${r.low}장 멈춤${(r.max / 1000).toFixed(2)}초 계산${r.cpu}ms 그림${r.calls}·${Math.round(r.tri / 1000)}천 몹${r.mons}`), `까닭 ${i.why}`, ...(i.plain ? [i.plain] : [])].join('\n');
}
/** 그래픽 장치 이름만 짧게 */
export const gpuShort = (s0: string, s = s0.replace(/ ?\((TM|R)\)/gi, '')) => (s.match(/(Adreno[^,)]*\d+|Mali-[A-Z]\d+[^,)]*|Xclipse \d+|Apple [A-Z]\d*[^,)]*|Apple GPU|Immortalis-[A-Z]\d+|PowerVR[^,)]*|SwiftShader)/i)?.[0] ?? s).trim().slice(0, 40) || '알 수 없음';
