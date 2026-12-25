// 209 화면(HUD) 글자·단추 겹침 재기: 창이 아니라 늘 떠 있는 것들(상태창·퀘스트·알림·대상 줄·메뉴·미니맵·조이스틱·스킬·물약·경험치·성능 줄)이 서로 겹치는지 실제 자리로 잼. e2e 시험과 tools/shots/hud.ts 가 같이 씀
import type { Page } from 'playwright';
/** 화면 크기(CSS px). sl·sr = 카메라 구멍 때문에 비우는 왼쪽·오른쪽. 갤럭시·아이폰 가로와 주소창이 남은 낮은 화면 */
export interface Size { n: string; w: number; h: number; sl?: number; sr?: number }
export const SIZES: Size[] = [
  { n: '갤럭시 S 울트라(부장님 화면)', w: 832, h: 384, sl: 32 }, { n: '갤럭시 S', w: 780, h: 360, sl: 30 }, { n: '갤럭시 S 구멍 오른쪽', w: 780, h: 360, sr: 30 }, { n: '갤럭시 A', w: 915, h: 412, sl: 30 }, { n: '16:9 작은 화면', w: 640, h: 360 },
  { n: '아이폰 14', w: 844, h: 390, sl: 47, sr: 47 }, { n: '아이폰 주소창', w: 844, h: 340, sl: 47, sr: 47 }, { n: '아이폰 프로맥스', w: 932, h: 430, sl: 59, sr: 59 }, { n: '아이폰 SE', w: 667, h: 375 },
];
/** 세로로 든 휴대폰(게임이 돌아간 화면) · 마우스 화면 */
export const PORT: Size[] = [{ n: '세로 384', w: 384, h: 832 }, { n: '세로 412', w: 412, h: 839 }, { n: '세로 360', w: 360, h: 780 }], PC: Size[] = [{ n: 'PC 720', w: 1280, h: 720 }, { n: 'PC 1080', w: 1920, h: 1080 }, { n: 'PC 창', w: 1000, h: 640 }];
/** 걸릴 수 있는 버프를 모두(직업마다): 물약 둘 + 그 직업 기술 + 변신. slow 는 둔화까지 */
export const BUFS: Record<string, string[]> = { knight: ['h1', 'h2', 'grd', 'blk', 'form', 'ctr'], archer: ['h1', 'h2', 'form', 'fcs'], mage: ['h1', 'h2c', 'msh', 'form'], lord: ['h1', 'h2', 'cry', 'grd', 'form', 'ral'] };
export interface Hud { bufs?: string[]; slow?: boolean; tgt?: string; zone?: number; mode?: string; band?: number; streak?: number; banner?: [string, string, string]; intro?: string; log?: string[]; quest?: number; gold?: number }
export const LOGS = ['퀘스트 완료: 들판을 막는 거인 — 경험치 221,120,000 · 무기 강화 주문서 ×3', '새 퀘스트: 왕좌를 지키는 기사', '붉은 물약 획득', '전설 코스믹 소드 획득', '가방이 가득 찼다.'];
/** 게임 고리와 그리기를 세워 자리만 재기 좋게 */
export async function freeze(page: Page) {
  await page.addStyleTag({ content: '*,*::before,*::after{transition:none!important;animation:none!important}' });
  await page.evaluate(() => { const w = window as any, s = w.__game.scene; w.draw0 = s.app.ticker.draw; s.app.ticker.draw = () => { }; const P = w.__game.S.P; Object.assign(P, { auto: false, qAuto: false, tgt: null });
    const i = document.createElement('i'); i.id = 'again'; i.style.cssText = 'display:none!important'; document.body.append(i); });   // #again 이 있으면 게임 고리가 쉼(main.ts)
}
export async function resize(page: Page, z: Size) { await page.setViewportSize({ width: z.w, height: z.h }); await page.evaluate(z => { const s = document.documentElement.style; s.setProperty('--sl', `${z.sl ?? 0}px`); s.setProperty('--sr', `${z.sr ?? 0}px`); dispatchEvent(new Event('resize')); }, z); }
/** 상태를 만들고 바로(같은 순간에) 잼 → 겹친 쌍과 화면 밖으로 나간 것 */
export const look = (page: Page, h: Hud) => page.evaluate(h => {
  const g = (window as any).__game, { S, AR, BD } = g, P = S.P, $ = (id: string) => document.getElementById(id)!;
  P.bufs = {}; for (const [i, b] of (h.bufs ?? []).entries()) P.bufs[b] = b === 'form' ? 21 * 60 + 2 : 599 - i * 61; if (P.bufs.form && !P.form) P.form = 'giant'; P.slowT = h.slow ? 3 : 0;
  P.q = { i: h.quest ?? 158, c: 0 }; if (h.gold !== undefined) P.gold = h.gold;
  P.tgt = h.tgt ? S.mons.find((m: any) => m.key === h.tgt) : null; if (P.tgt) { P.tgt.dead = false; P.tgt.hp = P.tgt.mhp * .6; }
  Object.assign(AR.AR, { mode: h.mode ?? '', floor: 168, t: 118, next: h.mode === 'tower' ? 2 : 0, keys: ['ordion'], kills: 128 });
  BD.band.length = 0; for (let i = 0; i < (h.band ?? 0); i++) BD.band.push({ id: ['dorgan', 'ien', 'aris', 'dorgan'][i], d: { c: '#fff' }, down: 0, hp: 1, mhp: 1 });
  $('log').innerHTML = ''; for (const l of h.log ?? []) S.hooks.msg(l);
  $('zone').classList.remove('on'); if (h.zone !== undefined) S.hooks.zone(h.zone);
  $('bossB').className = 'bossB'; if (h.banner) g.banner(...h.banner, 9); const bn = document.querySelector<HTMLElement>('.bname'); if (bn) { bn.textContent = h.intro ?? ''; bn.style.setProperty('--n', String([...(h.intro ?? '')].length * 1.07)); bn.style.opacity = h.intro ? '1' : '0'; }
  const st = $('streak'); st.classList.toggle('on', !!h.streak); if (h.streak) { st.dataset.k = '5'; $('stN').textContent = String(h.streak); $('stL').textContent = '연속 처치 · 푸른 불길'; }
  g.hud(); for (const [id, n] of [['dMis', '12'], ['dCol', '1']]) { $(id).textContent = n; $(id).classList.add('on'); }
  const rot = document.documentElement.classList.contains('rot'), W = rot ? innerHeight : innerWidth, H = rot ? innerWidth : innerHeight, game = $('game');
  interface It { e: Element; n: string; l: number; t: number; r: number; b: number; c?: number }
  const it: It[] = [], R = (r: DOMRect) => rot ? { l: r.top, t: innerWidth - r.right, r: r.bottom, b: innerWidth - r.left } : { l: r.left, t: r.top, r: r.right, b: r.bottom };
  const seen = (e: Element | null) => { for (; e && e !== game; e = e.parentElement) { const c = getComputedStyle(e); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < .05) return false; } return true; };
  const name = (e: Element) => e.id ? '#' + e.id : (e.className && typeof e.className === 'string' ? '.' + e.className.replace(/ /g, '.') : e.tagName) + ((e as HTMLElement).dataset?.v ? `[${(e as HTMLElement).dataset.v}]` : '');
  const box = (sel: string, pad = 0, round = false) => game.querySelectorAll(sel).forEach(e => { if (!seen(e)) return; const q = R(e.getBoundingClientRect()); if (q.r - q.l < 1 || q.b - q.t < .5) return; it.push({ e, n: name(e), l: q.l - pad, t: q.t - pad, r: q.r + pad, b: q.b + pad, c: round ? (q.r - q.l) / 2 + pad : undefined }); });
  box('.sbox'); box('.crest', 4.5, true); box('.crest b'); box('.qcard'); box('.mmwrap'); box('.menu button'); box('.zoom button', 1); box('.qs:not(.auto)', 2.5); box('.qs.auto', 2.5, true); box('.sk', 2.5, true); box('.atk', 6, true); box('.jbase', 0, true); box('.tgt'); box('.arbar button'); box('.bandhud i', 2, true); box('.zone i'); box('.streak em');
  const tw = document.createTreeWalker(game, NodeFilter.SHOW_TEXT), rg = document.createRange();   // 글자: 줄마다 실제 자리(위아래 빈틈은 뺌)
  while (tw.nextNode()) { const x = tw.currentNode, e = x.parentElement!; if (!x.textContent!.trim() || !e.closest('.hud,.perf') || e.closest('kbd') || !seen(e)) continue;   // 땅 위 이름표(문·사람)는 화면 틀 뒤로 지나가는 것이라 뺌
    rg.selectNodeContents(x); const ls: ReturnType<typeof R>[] = []; for (const c of rg.getClientRects()) { const q = R(c); if (q.r - q.l > 1) ls.push(q); } for (const q of ls) { const p = (q.b - q.t) * .16; it.push({ e, n: `「${x.textContent!.trim().slice(0, 16)}」`, l: q.l, t: q.t + p, r: q.r, b: q.b - p }); } }
  const lap: string[] = [], out: string[] = [], own = (e: Element) => e.closest('button,.mmwrap') ?? e;
  for (const a of it) if (a.l < -.5 || a.t < -.5 || a.r > W + .5 || a.b > H + .5) out.push(`${a.n} ${[a.l, a.t, a.r, a.b].map(Math.round)}`);
  it.forEach((a, i) => it.slice(i + 1).forEach(b => {
    if (a.e.contains(b.e) || b.e.contains(a.e) || own(a.e) === own(b.e) && own(a.e).tagName === 'BUTTON' && !own(a.e).matches('.qcard')) return;   // 제 칸 안의 글자
    if (a.e.closest('.stat') && b.e.closest('.stat') && (a.e.closest('.crest') || b.e.closest('.crest')) && [a.e, b.e].some(e => e.matches('.sbox'))) return;   // 초상은 상태창 왼쪽 끝에 일부러 걸침
    const x = Math.min(a.r, b.r) - Math.max(a.l, b.l), y = Math.min(a.b, b.b) - Math.max(a.t, b.t); if (x <= .5 || y <= .5) return;
    const cd = (c: It, o: It) => { const cx = (c.l + c.r) / 2, cy = (c.t + c.b) / 2; return o.c ? c.c! + o.c - Math.hypot((o.l + o.r) / 2 - cx, (o.t + o.b) / 2 - cy) : c.c! - Math.hypot(Math.max(o.l - cx, 0, cx - o.r), Math.max(o.t - cy, 0, cy - o.b)); };
    const d = a.c ? cd(a, b) : b.c ? cd(b, a) : Math.min(x, y); if (d > .5) lap.push(`${a.n} × ${b.n} ${d.toFixed(1)}`);
  }));
  return { lap, out, n: it.length, tgt: $('tgN').textContent };
}, h);
/** 재 볼 상태들. 가장 붐비는 것 위주 */
export const states = (cls: string): [string, Hud][] => [
  ['버프 없음', { log: LOGS }], ['버프 모두·지역 이름', { bufs: BUFS[cls], slow: true, zone: 60, log: LOGS, gold: 36588837 }], ['긴 퀘스트', { bufs: BUFS[cls], slow: true, quest: 161, log: LOGS }], ['버프 넷', { bufs: BUFS[cls].slice(0, 4), log: LOGS, streak: 128 }],
  ['보스 대상', { bufs: BUFS[cls], tgt: 'bazelas', log: LOGS, streak: 128, gold: 9999999999 }], ['보스 등장 띠', { bufs: BUFS[cls].slice(0, 4), banner: ['프리즘 하이드라 바젤라스', '프리즘 필드의 주인', ''], log: LOGS }], ['보스 이름', { bufs: BUFS[cls].slice(0, 4), intro: '프리즘 하이드라 바젤라스', tgt: 'bazelas', log: LOGS }], ['엘리트 띠', { banner: ['엘리트 출현', '프리즘 하이드라', 'elite'], log: LOGS }],
  ['첨탑', { bufs: BUFS[cls].slice(0, 4), mode: 'tower', tgt: 'bazelas', log: LOGS }], ['강화 보스', { bufs: BUFS[cls].slice(0, 4), mode: 'hard', tgt: 'ordion', log: LOGS }], ['용병단', { bufs: BUFS[cls].slice(0, 4), mode: 'band', band: 3, tgt: 'bazelas', log: LOGS }],
];
