// 270 멈춤 화면·내 계정(아이)·짝짓기 화면. 셈은 kid.ts
import './pair.css';
import { cleanCode, keysOf, type Keys } from './box.ts';
import { fixMails, meet, newKid, type Days, type Gift, type Halt, type Kid, type KidRec, type Mail, type View } from './kid.ts';
import type { Clock } from './clock.ts';
import { fixRule, hm, type Day as Lim1, type State } from './limit.ts';
import { IT } from '../data/defs'; import { CLS, GRADE, type ClsId } from '../data/content';
import { iconUrl } from '../render/icons'; import { rotScroll } from '../rot';
export { showCode } from './box.ts';
export const okPw = (p: string) => p.length >= 4 && p.length <= 30;
export const clockAt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const OPM = new URLSearchParams(location.search).has('op');   // 주소에 ?op 가 있으면 게임을 열지 않고 운영자 화면만(그때는 화면을 돌리지 않음)
export const esc = (s: unknown) => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const clsN = (c: string) => Object.hasOwn(CLS, c) ? CLS[c as ClsId].n : '모험가';
export const span = (sec: number) => { const m = Math.floor(sec / 60), h = Math.floor(m / 60); return h ? `${h}시간${m % 60 ? ` ${m % 60}분` : ''}` : `${m}분`; };
export const dateOf = (t: number) => new Date(t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Seoul' });
export const dayName = (d: string) => { const t = Date.UTC(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6)); return `${+d.slice(4, 6)}월 ${+d.slice(6)}일 (${'일월화수목금토'[new Date(t).getUTCDay()]})`; };

/** 화면 한 겹. 누른 단추의 data-c 로 부름 */
export function layer(id: string, html: string, on: (k: string, v: string, el: HTMLElement) => void): HTMLElement {
  let d = document.getElementById(id); if (!d) { d = document.createElement('div'); d.id = id; d.className = 'cl'; if (!OPM) rotScroll(d); d.addEventListener('submit', e => e.preventDefault()); (OPM ? document.body : document.getElementById('game')!).append(d); for (const ev of ['pointerdown', 'pointerup', 'keydown', 'keyup', 'wheel', 'touchstart'] as const) d.addEventListener(ev, e => e.stopPropagation()); }
  d.innerHTML = html; d.onclick = e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-c]'); if (b && !(b as HTMLButtonElement).disabled) on(b.dataset.c!, b.dataset.v ?? '', b); }; return d;
}
export const drop = (id: string) => document.getElementById(id)?.remove();
const X = '<button class="x" data-c="x" aria-label="닫기">✕</button>';

export const giftHtml = (g: Gift) => [...(g.gold ? [`<span><i style="background-image:url(${iconUrl('gold')})"></i>${g.gold.toLocaleString()} 골드</span>`] : []), ...g.items.filter(([k]) => IT[k]).map(([k, n]) => `<span><i style="background-image:url(${iconUrl(k)})"></i>${IT[k].n} ${n}</span>`), ...g.gear.filter(x => IT[x.id]).map(x => `<span style="color:${GRADE[x.g]?.c ?? '#ddd'}"><i style="background-image:url(${iconUrl(x.id)})"></i>${x.e ? `+${x.e} ` : ''}${IT[x.id].n}</span>`)].join('');
export function stopWord(w: Halt, s: State): [string, string] {
  return w === 'used' ? ['오늘 게임 시간을 다 썼어요', '캐릭터는 잘 저장했어요. 내일 또 만나요!'] : w === 'late' ? ['오늘은 여기까지예요', '캐릭터는 잘 저장했어요. 내일 또 만나요!'] : w === 'early' ? ['아직 게임 시간이 아니에요', `${hm(s.next)}부터 할 수 있어요.`]
    : w === 'net' ? ['인터넷에 한 번 이어 주세요', '새날이 되었는지 확인하면 바로 할 수 있어요.'] : ['지금은 쉬는 시간이에요', '캐릭터는 잘 저장했어요. 운영자가 풀어 주면 이어서 할 수 있어요.'];
}
export const view: View = {
  stop: (c, w) => { const [t, s] = stopWord(w, c.st); layer('clStop', `<div class="card"><i class="nite"></i><h1>${t}</h1><p>${s}</p>${w === 'used' || w === 'late' ? `<p class="tiny">오늘 ${span(c.played)} 했어요.</p>` : ''}<div class="row"><button class="go" data-c="again">다시 확인</button><button data-c="rec">내 기록</button></div></div>`, (k, _v, el) => { if (k === 'rec') openMine(c, 'rec'); else { (el as HTMLButtonElement).disabled = true; el.textContent = '확인 중…'; void c.again().finally(() => setTimeout(() => { (el as HTMLButtonElement).disabled = false; el.textContent = '다시 확인'; }, 2500)); } }); },
  clear: () => drop('clStop'),
};
/** 날마다 한 시간 막대와 켜고 끈 때. 운영자와 아이가 같은 것을 봄 */
export function daysHtml(D: Days, today: string): string {
  const L = Object.entries(D).sort((a, b) => a[0] < b[0] ? 1 : -1).slice(0, 14); if (!L.length) return '<p class="tiny">아직 기록이 없어요.</p>'; const top = Math.max(3600, ...L.map(([, d]) => d.s));
  return `<ul class="days">${L.map(([k, d]) => `<li><div class="dh"><b>${k === today ? '오늘' : dayName(k)}</b><i><u style="width:${Math.max(1, Math.round(d.s / top * 100))}%"></u></i><strong>${span(d.s)}</strong></div><small>${d.r.map(r => `${clockAt(r[0])}~${clockAt(r[1])}`).join(' · ')}</small></li>`).join('')}</ul>`;
}
const mailHtml = (x: Mail) => `<li><div><b>${esc(x.msg) || '운영자의 선물'}</b><p class="gift">${giftHtml(x.gift)}</p><small>${dateOf(x.at)}</small></div><button class="go" data-c="claim" data-v="${esc(x.id)}">받기</button></li>`;
const limWord = (d: Lim1) => `${d.min === null ? '제한 없음' : span(d.min * 60)}, ${hm(d.from)}~${d.to >= 1440 ? '24:00' : hm(d.to)}`, SEE = '켜고 끈 때, 하루에 한 시간, 캐릭터 레벨과 있는 곳';
/** 아이 폰: 우편, 남은 시간, 내 기록, 운영자가 보는 것 */
export function openMine(c: Kid, tab = c.mails.length ? 'mail' : 'rec') {
  let note = '', ask = false;
  const draw = () => {
    const l = c.rec.rule.lim?.on ? c.rec.rule.lim : null, left = c.st.left, body = tab === 'mail' ? c.mails.length ? `<ul class="mail">${c.mails.map(mailHtml).join('')}</ul>` : '<p class="tiny">받을 우편이 없어요.</p>' : tab === 'rec' ? daysHtml(c.rec.days, c.today())
      : `<ul class="set">${l ? `<li><div><b>내 게임 시간</b><small>평일 ${limWord(l.wd)}<br>주말 ${limWord(l.we)}</small></div></li>` : ''}<li><div><b>운영자가 볼 수 있는 것</b><small>${SEE}</small></div></li><li><div><b>짝 풀기</b><small>운영자 비밀번호가 있어야 해요</small></div>${ask ? '<input id="clFree" type="password" autocomplete="off" maxlength="30" placeholder="운영자 비밀번호" aria-label="운영자 비밀번호"><button data-c="free">풀기</button>' : '<button data-c="ask">풀기</button>'}</li></ul>`;
    layer('clAcct', `<div class="sheet"><header><h1>${esc(c.rec.nick)}</h1><p>${left === Infinity ? `오늘 ${span(c.played)} 했어요` : `오늘 ${span(c.played)} 했고, <b>${span(left)}</b> 남았어요`}</p>${X}</header><nav>${[['mail', `우편${c.mails.length ? ` ${c.mails.length}` : ''}`], ['rec', '내 기록'], ['me', '약속']].map(([k, n]) => `<button data-c="tab" data-v="${k}" class="${tab === k ? 'on' : ''}">${n}</button>`).join('')}</nav><p class="note" role="status">${esc(note)}</p>${body}</div>`, on);
  };
  const on = (k: string, v: string) => { if (k === 'x') { c.onChange = () => { }; drop('clAcct'); } else if (k === 'tab') { tab = v; note = ''; ask = false; draw(); } else if (k === 'claim') { note = c.claim(v) || '선물을 받았다! 가방을 열어 보자.'; draw(); } else if (k === 'ask') { ask = true; draw(); document.getElementById('clFree')?.focus(); } else if (k === 'free') { const p = (document.getElementById('clFree') as HTMLInputElement).value; note = '확인 중…'; void c.free(p).then(ok => { if (ok) drop('clAcct'); else { note = '비밀번호가 달라요.'; draw(); } }); } };
  c.onChange = () => { if (tab === 'mail' && document.getElementById('clAcct')) draw(); }; draw();
}
/** 처음 고르기: 이 폰이 부모 폰인지 아이 폰인지. 아이 폰이면 번호를 받아 짝을 지음 */
export function openStart(clock: Clock, look: () => { lv: number; cls: string }, asOp: () => void, asKid: (r: KidRec) => void, urls?: string[]) {
  let note = '', step = 0, k: Keys | null = null, v: Record<string, unknown> | null = null, code = '', busy = false; void look;
  const draw = () => layer('clAcct', step === 0 ? `<div class="card"><h1>가족 운영자</h1><p>부모님 폰에서 아이의 게임 시간을 정하고, 선물을 보내고, 기록을 볼 수 있어요. 가입은 없어요.</p><div class="row"><button class="go" data-c="op">이 폰은 운영자 폰</button><button data-c="kid">이 폰은 아이 폰</button></div><button class="sub" data-c="x">닫기</button></div>`
    : step === 1 ? `<div class="card"><h1>짝짓기 번호</h1><p>운영자 폰에 나온 열여섯 자리 숫자를 적어 주세요.</p><form class="f wide mid1"><input id="clCode" class="codein" inputmode="numeric" autocomplete="off" maxlength="22" placeholder="0000 0000 0000 0000" value="${esc(code)}" aria-label="짝짓기 번호"><button class="go" data-c="pair">짝짓기</button></form><p class="note" id="clNote" role="status">${esc(note)}</p><button class="sub" data-c="x">닫기</button></div>`
      : `<div class="card"><h1>${esc(newKid(k!, v!, 0).nick)} 폰으로 짝지을까요?</h1><p>운영자가 게임 시간을 정하고 선물을 보낼 수 있어요.<br>운영자가 볼 수 있는 것: ${SEE}</p>${fixRule(v!.r).lim?.on ? '<p class="tiny">시간 제한이 켜져 있어요.</p>' : ''}${fixMails(v!.m).length ? '<p class="tiny">기다리는 우편이 있어요.</p>' : ''}<div class="row"><button class="go" data-c="yes">짝짓기</button><button data-c="x">그만두기</button></div></div>`, on);
  const on = (a: string) => { if (busy) return; if (a === 'x') drop('clAcct'); else if (a === 'op') { drop('clAcct'); asOp(); } else if (a === 'kid') { step = 1; draw(); document.getElementById('clCode')?.focus(); } else if (a === 'yes') { drop('clAcct'); asKid(newKid(k!, v!, clock.now())); }
    else if (a === 'pair') { const c = cleanCode(code = (document.getElementById('clCode') as HTMLInputElement).value); if (c.length !== 16) { note = '숫자 열여섯 자리를 모두 적어 주세요.'; return draw(); } busy = true; note = '운영자 폰을 찾는 중…'; draw(); void (async () => { k = await keysOf(c); const r = await meet(k, clock, urls); busy = false; if (typeof r === 'string') { note = r === 'net' ? '인터넷에 이을 수 없어요. 와이파이를 확인해 주세요.' : '이 번호를 찾지 못했어요. 숫자를 다시 보고, 운영자 폰에서 번호 화면을 켜 두세요.'; return draw(); } v = r.v; step = 2; draw(); })(); } };
  draw();
}
