// 배경음 악보(94-소리): 지역마다 화성·빠르기 표(MOODS)와, 그 표로 주제 가락·구성을 짓는 compose. 순수 계산
export const SC = { maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10], phr: [0, 1, 3, 5, 7, 8, 10] };
export interface Mood { root: number; sc: number[]; prog: number[]; bpm: number; mel: number; lead: OscillatorType; drum: 0 | 1 | 2; pad: number }
export const MOODS: Mood[] = [
  { root: 48, sc: SC.maj, prog: [0, 4, 5, 3], bpm: 80, mel: .45, lead: 'triangle', drum: 0, pad: 1100 },   // 마을: 따뜻한 장조
  { root: 55, sc: SC.maj, prog: [0, 3, 0, 4], bpm: 92, mel: .5, lead: 'triangle', drum: 0, pad: 1400 },    // 바람 언덕: 밝게
  { root: 45, sc: SC.min, prog: [0, 5, 2, 6], bpm: 74, mel: .3, lead: 'sine', drum: 0, pad: 800 },         // 검은 숲: 단조, 드문 선율
  { root: 50, sc: SC.min, prog: [0, 3, 0, 4], bpm: 62, mel: .22, lead: 'sine', drum: 1, pad: 600 },        // 성채: 어둡고 느리게
  { root: 40, sc: SC.phr, prog: [0, 1, 0, 6], bpm: 100, mel: .35, lead: 'sawtooth', drum: 2, pad: 700 },   // 잿불 협곡: 긴장감, 북
  { root: 38, sc: SC.phr, prog: [0, 5, 1, 0], bpm: 56, mel: .18, lead: 'sine', drum: 1, pad: 500 },        // 지하 성채: 느리고 음산하게
  { root: 43, sc: SC.min, prog: [0, 6, 5, 4], bpm: 66, mel: .28, lead: 'sine', drum: 0, pad: 900 },        // 가라앉은 왕도: 물에 잠긴 쓸쓸함
  { root: 41, sc: SC.phr, prog: [0, 1, 5, 0], bpm: 60, mel: .2, lead: 'triangle', drum: 1, pad: 650 },     // 왕궁: 장엄하고 차갑게
  { root: 38, sc: SC.min, prog: [0, 1, 5, 4], bpm: 118, mel: .4, lead: 'sawtooth', drum: 2, pad: 900 },    // 8 보스전 (11): 빠른 북, 낮은 단조
  { root: 40, sc: SC.phr, prog: [0, 1, 6, 0], bpm: 104, mel: .3, lead: 'sawtooth', drum: 2, pad: 750 },    // 9 잿불 전장 (11): 긴장된 프리지안
  { root: 37, sc: SC.phr, prog: [0, 6, 1, 0], bpm: 84, mel: .26, lead: 'sawtooth', drum: 1, pad: 600 },    // 10 잿불의 근원 (12): 낮고 뜨거운 맥박
  { root: 45, sc: SC.min, prog: [0, 5, 3, 4], bpm: 60, mel: .22, lead: 'triangle', drum: 0, pad: 1100 },   // 11 잿눈 설원 (16): 차갑고 넓게
  { root: 42, sc: SC.phr, prog: [0, 1, 4, 0], bpm: 96, mel: .3, lead: 'sawtooth', drum: 2, pad: 800 },   // 12 폭풍 절벽·왕좌 (17): 몰아치는 북, 마지막 장
  { root: 36, sc: SC.phr, prog: [0, 6, 1, 5], bpm: 58, mel: .2, lead: 'sine', drum: 1, pad: 500 },   // 13 공허 해안·성소 (20): 낮고 텅 빈 울림
  { root: 50, sc: SC.maj, prog: [0, 5, 3, 4], bpm: 72, mel: .3, lead: 'triangle', drum: 1, pad: 1300 },   // 14 유리 사막·별빛 신전 (21): 밝고 아득하게
  { root: 45, sc: SC.min, prog: [0, 3, 5, 4], bpm: 66, mel: .35, lead: 'sawtooth', drum: 1, pad: 900 },   // 15 잿하늘 고원·근원의 제단 (23): 무겁고 장엄하게
  { root: 43, sc: SC.min, prog: [0, 5, 3, 6], bpm: 60, mel: .3, lead: 'triangle', drum: 1, pad: 1100 },   // 16 재빛 해협·침묵의 탑 (35): 고요하고 차갑게
  { root: 47, sc: SC.min, prog: [0, 4, 5, 3], bpm: 72, mel: .4, lead: 'sawtooth', drum: 1, pad: 1000 },   // 17 부서진 하늘길·첫 불의 옥좌 (36): 높고 뜨겁게
  { root: 50, sc: SC.maj, prog: [0, 5, 3, 4], bpm: 66, mel: .35, lead: 'triangle', drum: 1, pad: 1400 },   // 18 불씨의 정원·새벽의 대성당 (47): 밝고 장엄하게
  { root: 52, sc: SC.maj, prog: [0, 3, 4, 0], bpm: 70, mel: .4, lead: 'triangle', drum: 1, pad: 1600 },   // 19 빛바랜 성벽 길·여명의 왕좌 (48): 밝고 웅장하게
  { root: 50, sc: SC.maj, prog: [0, 5, 3, 4], bpm: 64, mel: .35, lead: 'sine', drum: 0, pad: 2000 },   // 20 빛고리 고원·고리의 성소 (58): 고요하고 넓게
  { root: 52, sc: SC.min, prog: [0, 5, 3, 4], bpm: 60, mel: .3, lead: 'sine', drum: 0, pad: 2200 },   // 21 운해의 계단·고리의 정점 (60): 높고 아득하게
  { root: 53, sc: SC.maj, prog: [0, 4, 5, 3], bpm: 62, mel: .32, lead: 'sine', drum: 0, pad: 2400 },   // 22 떠도는 하늘섬·먼 땅의 관문 (74): 트이고 낯설게
  { root: 50, sc: SC.min, prog: [0, 5, 3, 4], bpm: 58, mel: .3, lead: 'sine', drum: 0, pad: 2000 },   // 23 잿빛 왕관의 들·첫 왕관의 무덤 (76): 쓸쓸하고 무겁게
  { root: 53, sc: SC.maj, prog: [0, 3, 4, 5], bpm: 60, mel: .32, lead: 'triangle', drum: 0, pad: 1900 },   // 24 잿풀 골짜기·첫 뿌리의 굴 (82): 조용히 새로 돋게
  { root: 55, sc: SC.maj, prog: [0, 4, 5, 3], bpm: 62, mel: .34, lead: 'triangle', drum: 0, pad: 2000 },   // 25 첫 잎의 숲·첫 씨앗의 제단 (90): 맑게 끝맺기
  { root: 57, sc: SC.maj, prog: [0, 5, 3, 4], bpm: 66, mel: .36, lead: 'sine', drum: 0, pad: 2300 },   // 26 바람 잎 고원·첫 바람의 탑 (98): 바람 타고 새로 떠나기
  { root: 55, sc: SC.min, prog: [0, 3, 5, 4], bpm: 72, mel: .4, lead: 'triangle', drum: 1, pad: 2100 },   // 27 구름 바람 협곡·첫 폭풍의 둥지 (107): 몰려오는 먹구름
  { root: 52, sc: SC.min, prog: [0, 5, 4, 3], bpm: 76, mel: .42, lead: 'sawtooth', drum: 1, pad: 2200 },   // 28 번개 구름 고개·첫 천둥의 제단 (115): 천둥이 울리는 고개
  { root: 57, sc: SC.maj, prog: [0, 3, 4, 0], bpm: 70, mel: .38, lead: 'triangle', drum: 0, pad: 3000 },   // 29 맑은 하늘 들판·첫 하늘의 왕좌 (122): 비 갠 하늘
];
/** 구역 → 분위기 번호 (11: 구역 8 전장은 9번 곡, 보스전 중에는 8번 곡) */
export const MOOD_BOSS = 8;
export const moodOf = (z: number, boss = false) => boss ? MOOD_BOSS : z === 8 ? 9 : z >= 47 ? 29 : z >= 45 ? 28 : z >= 43 ? 27 : z >= 41 ? 26 : z >= 39 ? 25 : z >= 37 ? 24 : z >= 35 ? 23 : z >= 33 ? 22 : z >= 31 ? 21 : z >= 29 ? 20 : z >= 27 ? 19 : z >= 25 ? 18 : z >= 23 ? 17 : z >= 21 ? 16 : z >= 19 ? 15 : z >= 17 ? 14 : z >= 15 ? 13 : z >= 13 ? 12 : z >= 11 ? 11 : z >= 9 ? 10 : Math.max(0, Math.min(7, z));
/* ---------- 작곡: 분위기 번호로 늘 같은 주제 가락을 짓는다(무작위 음이 아님) ---------- */
/** 음 하나: b 시작 박(곡 처음부터), l 길이(박), n 음계 자리, v 세기 0~1, w 맡는 악기 */
export interface Note { b: number; l: number; n: number; v: number; w: 'lead' | 'low' | 'harp' | 'pad' | 'bass' }
export interface Song { bars: number; prog: number[]; notes: Note[] }
export type Style = 'warm' | 'sad' | 'dark' | 'war' | 'holy';
/** 곡 결: 북 치는 곡 war, 프리지안 dark, 장조 sine(높은 하늘·성소) holy, 장조 warm, 단조 sad */
export const styleOf = (m: Mood): Style => m.drum === 2 ? 'war' : m.sc === SC.phr ? 'dark' : m.sc === SC.maj ? (m.lead === 'sine' || m.pad >= 1800 ? 'holy' : 'warm') : 'sad';
/** 구성(마디 수): 여는 말 4 · 주제 8 · 주제와 받쳐 주는 가락 8 · 다른 가락 8 · 주제 8 · 쉼 4 */
export const FORM = [['I', 4], ['A', 8], ['H', 8], ['B', 8], ['H', 8], ['R', 4]] as const;
const CELLS: Record<Style, number[][]> = {
  warm: [[2, 1, 1], [1.5, .5, 2], [1, 1, 2], [3, 1], [1, .5, .5, 2]], sad: [[3, 1], [2, 2], [1.5, .5, 2], [2, 1, 1]], dark: [[4], [3, 1], [2, 2], [1, 3]],
  war: [[1.5, .5, 1, 1], [1, .5, .5, 2], [1, 1, 1, 1], [1.5, .5, 2]], holy: [[4], [2, 2], [3, 1], [2, 1, 1]] };
export function compose(i: number): Song {
  const md = MOODS[i], st = styleOf(md); let s = (i * 7919 + 1301) >>> 0; const R = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pick = <T>(a: T[]) => a[Math.floor(R() * a.length)], near = (n: number, deg: number) => { let b = n, bd = 99; for (let k = n - 4; k <= n + 4; k++) { const r = ((k - deg) % 7 + 7) % 7; if ((r === 0 || r === 2 || r === 4) && Math.abs(k - n) < bd) { b = k; bd = Math.abs(k - n); } } return b; };
  /** 두 마디 말마디: 리듬 둘과 오르내림 */
  const motif = () => { const rh = [pick(CELLS[st]), pick(CELLS[st])], up: number[] = []; let lastLeap = 0; for (const c of rh) for (const _ of c) { let d = lastLeap ? -Math.sign(lastLeap) : pick([1, 1, -1, -1, 2, -2, 0, 3, -3]); if (Math.abs(d) >= 3) lastLeap = d; else lastLeap = 0; up.push(d); } return { rh, up }; };
  const a = motif(), b = motif(), c = motif(), e = motif(), P = md.prog, PB = [P[2], P[3], P[0], P[1]];
  /** 여덟 마디: 말마디 넷을 화음에 맞춰 앉힘. 강박은 화음 안의 음, 4마디 끝은 열어 두고 8마디 끝은 으뜸음으로 닫음 */
  const phrase = (ms: ReturnType<typeof motif>[], prog: number[], from: number, base: number, gap: number): Note[] => { const out: Note[] = []; let n = base; ms.forEach((m, q) => { let k = 0; m.rh.forEach((cell, h) => { let at = 0; const bar = q * 2 + h, deg = bar === 7 ? 0 : prog[bar % 4]; cell.forEach((l, j) => { const last = j === cell.length - 1; n += m.up[k++]; if (n > base + 6) n -= 3; if (n < base - 4) n += 3; if (at % 2 === 0 || l >= 2) n = near(n, deg); if (last && bar === 7) n = near(base, 0); const hush = last && h === 1 && gap; out.push({ b: from + bar * 4 + at, l: hush ? Math.max(.5, l - gap) : l, n, v: (at === 0 ? 1 : .8) * (bar === 7 && last ? .85 : 1), w: 'lead' }); at += l; }); }); }); return out; };
  const notes: Note[] = [], prog: number[] = [], base = st === 'dark' ? 3 : st === 'holy' ? (md.root >= 50 ? 3 : 7) : md.root >= 55 ? 3 : 5; let bar = 0; const theme = phrase([a, b, a, c], P, 0, base, st === 'dark' ? 1 : .5), other = phrase([e, e, c, b], PB, 0, base + 3, .5);
  for (const [k, n] of FORM) { const from = bar * 4;
    for (let q = 0; q < n; q++) { const deg = q === 7 ? 0 : (k === 'B' ? PB : P)[q % 4], v = k === 'R' ? .6 : k === 'I' ? .75 : 1, t = (bar + q) * 4; prog.push(deg);
      for (const x of [0, 4, 9]) notes.push({ b: t, l: 4, n: near(x, deg) + (x === 0 ? deg - near(0, deg) : 0), v, w: 'pad' });
      notes.push({ b: t, l: st === 'war' ? 2 : 4, n: deg, v, w: 'bass' }); if (st === 'war') notes.push({ b: t + 2, l: 2, n: deg + (q % 4 === 3 ? 4 : 0), v: .8, w: 'bass' });
      if (k !== 'R' && !(k === 'A' && st !== 'holy') && st !== 'war') { const pt = st === 'dark' ? [[0, 0], [2.5, 4]] : st === 'holy' ? [[0, 0], [.5, 4], [1, 7], [1.5, 9], [2, 11], [3, 9]] : [[0, 0], [.5, 4], [1, 7], [1.5, 9], [2, 7], [2.5, 4], [3, 9], [3.5, 7]]; for (const [x, y] of pt) notes.push({ b: t + x, l: 1, n: deg + y, v: v * (x === 0 ? 1 : .72) * (k === 'I' ? .8 : 1), w: 'harp' }); } }
    const mel = k === 'A' || k === 'H' ? theme : k === 'B' ? other : [];
    for (const m of mel) { notes.push({ ...m, b: m.b + from }); if (k === 'H' && m.l >= 1) notes.push({ ...m, b: m.b + from, n: near(m.n - 3, prog[bar + Math.floor(m.b / 4)]), v: m.v * .6, w: 'low' }); }
    bar += n; }
  return { bars: bar, prog, notes: notes.sort((x, y) => x.b - y.b) };
}
export function pitch(md: Mood, deg: number, oct: number) { const n = md.sc.length, o = Math.floor(deg / n); return md.root + oct * 12 + o * 12 + md.sc[((deg % n) + n) % n]; }
