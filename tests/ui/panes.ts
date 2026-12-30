// 202 창 목록과 재는 법(tools/shots/words.ts 와 e2e 시험이 같이 씀)
import type { Page } from 'playwright';
/** k 이름표, n 표시 이름, v 메뉴, t 탭, sel 먼저 누를 것, cap 설명 글자 수 상한(202: 잰 값의 1.25배쯤. 스킬·업적·도감처럼 줄이 늘어나는 창은 콘텐츠를 더할 때 올려도 됨) */
export interface Pane { k: string; n: string; v: string; t?: string; sel?: string; cap: number }
export const PANES: Pane[] = [
  { k: 'mis', n: '미션·출석', v: 'mission', t: 'mis', cap: 120 }, { k: 'chal', n: '도전', v: 'mission', t: 'chal', cap: 300 }, { k: 'band', n: '용병단', v: 'mission', t: 'band', cap: 260 },
  { k: 'ach', n: '업적', v: 'mission', t: 'ach', cap: 1150 }, { k: 'hunt', n: '사냥터', v: 'mission', t: 'hunt', cap: 70 }, { k: 'col', n: '컬렉션', v: 'col', cap: 330 }, { k: 'dex', n: '도감', v: 'col', t: 'dex', cap: 1000 },
  { k: 'skill', n: '스킬·변신·인형', v: 'skill', cap: 1150 }, { k: 'inv', n: '가방', v: 'inv', cap: 130 }, { k: 'inv2', n: '가방(강화 고름)', v: 'inv', sel: '.cells [data-v="i:sw"]', cap: 150 }, { k: 'soul', n: '스피릿 스톤', v: 'inv', t: 'soul', cap: 140 },
  { k: 'shop', n: '상점', v: 'shop', cap: 240 }, { k: 'sell', n: '상점 판매', v: 'shop', t: 'sell', cap: 45 }, { k: 'sound', n: '설정', v: 'sound', cap: 60 }, { k: 'help', n: '도움말', v: 'help', cap: 55 },
];
type G = Record<string, unknown>;
export const richSave = (saveOf: (o: object) => object): G => saveOf({ lv: 246, cls: 'knight', gold: 98765432, dust: 4321, wep: { id: 'hesb', e: 8, g: 3, c: 1 }, arm: { id: 'hesa', e: 7, g: 3 }, inv: { red: 50, blue: 50, sw: 12, sa: 9, bsw: 4, bsa: 3, ret: 5, poly: 6, tpt: 9, sshard: 24, haste: 8 },
  gear: [{ id: 'sword', e: 0, g: 1 }, { id: 'leather', e: 0, g: 0 }, { id: 'hesa', e: 0, g: 2 }], tower: { best: 162, top: '2026-12-18', rec: 85 } }) as G;
/** 콘텐츠를 두루 한 저장본(긴 창 끝까지 볼 때) */
export const longSave = (saveOf: (o: object) => object): G => { const s = richSave(saveOf); return { ...s, inv: { ...(s.inv as object), rcoin: 14, rmedal: 3, vscale: 1, ocoin: 40 }, ring: { id: 'ring25', e: 2, g: 3 }, neck: { id: 'neck25', e: 1, g: 3 }, pet: { lv: 12, on: true }, depth: { best: 3 }, bossK: { lich: 3, queen: 2, tesra: 2, urva: 2, arven: 1, hesrin: 1 }, band: { g: { dorgan: 2 }, p: ['dorgan', 'ien', 'aris'], seal: 9, win: 4, day: '', em: 1, dye: 2 }, soul: { on: 'r', lv: { r: 3, b: 1, g: 0 }, f: { r: 0, b: 0, g: 0 }, day: '', bs: [] }, doll: { lv: { ember: 2 }, cur: 'ember' } }; };
export async function openPane(page: Page, p: Pane) {
  await page.evaluate(({ v, t, sel }) => {
    const q = (s: string) => document.querySelector<HTMLElement>(s), pn = q('#panel')!;
    for (let i = 0; i < 5 && !pn.hidden; i++) (q('#panel [data-a=close]') || q('#panel [data-a=offx]'))?.click();
    if (v === 'shop') (window as any).__game.S.hooks.shop(); else q(`.menu button[data-v="${v}"]`)!.click();
    if (t) q(`#panel .tabs button[data-a=tab][data-v="${t}"]`)?.click(); if (sel) q('#panel ' + sel)?.click(); pn.scrollTop = 0;
  }, { v: p.v, t: p.t, sel: p.sel }); await page.waitForTimeout(350);
}
/** 창 안에서 실행: 글자 수(공백 빼고)와 넘침. 설명 = p·small·.help li 안 글자(단추·제목·이름 빼고) */
export const measure = () => {
  const p = document.getElementById('panel')!, n = (s: string) => s.replace(/\s/g, '').length, vis = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  let all = 0, exp = 0; const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const e = w.currentNode.parentElement!; if (!vis(e)) continue; const c = n(w.currentNode.textContent!); all += c; if (!e.closest('button,h2,h3,h4') && e.closest('p,small,.help li')) exp += c; }
  const q = p.getBoundingClientRect(), rot = document.getElementById('game')!.getBoundingClientRect().height > document.getElementById('game')!.clientHeight + 1 || q.width !== p.offsetWidth, over: string[] = [];
  if (p.scrollWidth > p.clientWidth + 1) over.push(`창 가로 ${p.scrollWidth}>${p.clientWidth}`);
  p.querySelectorAll<HTMLElement>('*').forEach(e => { if (!vis(e) || !n(e.textContent || '')) return; if (e.tagName !== 'TEXTAREA' && e.scrollWidth > e.clientWidth + 2 && e.clientWidth) over.push(`${e.tagName}.${e.className} ${e.scrollWidth}>${e.clientWidth} 「${e.textContent!.trim().slice(0, 14)}」`); });
  const bs = [...p.querySelectorAll<HTMLElement>('button')].filter(vis).map(e => ({ r: e.getBoundingClientRect(), t: `${e.className}:${e.dataset.v ?? e.dataset.a}` })), lap: string[] = [];   // 단추끼리 겹침(누르는 자리). 스크롤에 붙어 있는 스킬 칸·고른 물건 칸은 뺌
  const stick = new Set([...p.querySelectorAll('.skTop button, .pick button')]), el = [...p.querySelectorAll<HTMLElement>('button')].filter(vis);
  bs.forEach((a, i) => bs.slice(i + 1).forEach((c, j) => { if (stick.has(el[i]) !== stick.has(el[i + 1 + j])) return; if (a.r.left < c.r.right - 1 && c.r.left < a.r.right - 1 && a.r.top < c.r.bottom - 1 && c.r.top < a.r.bottom - 1) lap.push(`${a.t} × ${c.t}`); }));
  return { lap, all, exp, pages: +(p.scrollHeight / p.clientHeight).toFixed(1), h: p.scrollHeight, w: p.clientWidth, rot, over };
};
