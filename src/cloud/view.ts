// 270 로그인·멈춤·저장 고르기·내 계정 화면. 셈은 acct.ts
import './cloud.css';
import { Fb, FbErr, cleanId, mailOf, type FbCfg } from './rest.ts';
import type { Cloud, DayRec, Gift, Halt, Mail, Me, View } from './acct.ts';
import { cleanName } from './acct.ts';
import { hm, type State } from './limit.ts';
import { googleReady, googleWhy } from './google.ts';
import { chromeUrl, inApp } from '../install.ts';
import { IT } from '../data/defs'; import { CLS, GRADE, type ClsId } from '../data/content';
import { iconUrl } from '../render/icons'; import { rotScroll } from '../rot';

export const OPM = new URLSearchParams(location.search).has('op');   // 주소에 ?op 가 있으면 게임을 열지 않고 운영자 화면만(그때는 화면을 돌리지 않음)
export const esc = (s: unknown) => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const clsN = (c: string) => CLS[c as ClsId]?.n ?? '모험가';
export const span = (sec: number) => { const m = Math.floor(sec / 60), h = Math.floor(m / 60); return h ? `${h}시간${m % 60 ? ` ${m % 60}분` : ''}` : `${m}분`; };
export const clockOf = (t: number) => new Date(t).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Seoul' });
export const dateOf = (t: number) => new Date(t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Seoul' });
export const dayName = (d: string) => { const t = Date.UTC(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6)); return `${+d.slice(4, 6)}월 ${+d.slice(6)}일 (${'일월화수목금토'[new Date(t).getUTCDay()]})`; };

/** 화면 한 겹. 누른 단추의 data-c 로 부름 */
export function layer(id: string, html: string, on: (k: string, v: string, el: HTMLElement) => void): HTMLElement {
  let d = document.getElementById(id); if (!d) { d = document.createElement('div'); d.id = id; d.className = 'cl'; if (!OPM) rotScroll(d); (OPM ? document.body : document.getElementById('game')!).append(d); for (const ev of ['pointerdown', 'pointerup', 'keydown', 'keyup', 'wheel', 'touchstart'] as const) d.addEventListener(ev, e => e.stopPropagation()); }
  d.innerHTML = html; d.onclick = e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-c]'); if (b && !(b as HTMLButtonElement).disabled) on(b.dataset.c!, b.dataset.v ?? '', b); }; return d;
}
export const drop = (id: string) => document.getElementById(id)?.remove();
const X = '<button class="x" data-c="x" aria-label="닫기">✕</button>';

export const giftHtml = (g: Gift) => [...(g.gold ? [`<span><i style="background-image:url(${iconUrl('gold')})"></i>${g.gold.toLocaleString()} 골드</span>`] : []), ...g.items.filter(([k]) => IT[k]).map(([k, n]) => `<span><i style="background-image:url(${iconUrl(k)})"></i>${IT[k].n} ${n}</span>`), ...g.gear.filter(x => IT[x.id]).map(x => `<span style="color:${GRADE[x.g]?.c ?? '#ddd'}"><i style="background-image:url(${iconUrl(x.id)})"></i>${x.e ? `+${x.e} ` : ''}${IT[x.id].n}</span>`)].join('');
export function stopWord(w: Halt, s: State): [string, string] {
  return w === 'used' ? ['오늘 게임 시간을 다 썼어요', '캐릭터는 잘 저장했어요. 내일 또 만나요!'] : w === 'late' ? ['오늘은 여기까지예요', '캐릭터는 잘 저장했어요. 내일 또 만나요!'] : w === 'early' ? ['아직 게임 시간이 아니에요', `${hm(s.next)}부터 할 수 있어요.`]
    : w === 'stop' ? ['지금은 쉬는 시간이에요', '캐릭터는 잘 저장했어요. 운영자가 풀어 주면 이어서 할 수 있어요.'] : w === 'net' ? ['인터넷이 끊겨 있어요', '저장은 이 폰에 잘 있어요. 인터넷이 이어지면 바로 이어서 할 수 있어요.'] : w === 'other' ? ['다른 기기에서 하고 있어요', '한 번에 한 곳에서만 할 수 있어요.'] : ['로그인이 풀렸어요', '저장은 이 폰에 잘 있어요. 다시 로그인해 주세요.'];
}
const err = (e: unknown) => { const x = e as FbErr, c = x.code ?? ''; return x.kind === 'off' ? '인터넷 연결을 확인해 주세요.' : /TOO_MANY/.test(c) ? '여러 번 틀려서 잠깐 막혔어요. 조금 뒤에 다시 해 주세요.' : /INVALID_LOGIN|EMAIL_NOT_FOUND|INVALID_PASSWORD/.test(c) ? '아이디나 비밀번호가 달라요.' : /OPERATION_NOT_ALLOWED|PASSWORD_LOGIN_DISABLED/.test(c) ? '파이어베이스에서 이메일/비밀번호 로그인이 꺼져 있어요.' : /API_KEY|INVALID_ARGUMENT/.test(c) ? '연결 값이 맞지 않아요.' : `지금은 로그인할 수 없어요. (${esc(c)})`; };

/** 로그인한 계정이 누구인지. 운영자면 op, 이어진 가족이면 그 사람, 아니면 null */
async function whoAmI(fb: Fb): Promise<Me | null> {
  const s = fb.s!; try { const [o] = await fb.get(['members/op']); return { m: 'op', nick: cleanName(String(o?.d.nick ?? '')) || '운영자', op: true, uid: s.uid, rt: s.rt }; } catch (e) { if ((e as FbErr).kind !== 'deny') throw e; }
  const [l] = await fb.get([`links/${s.uid}`]), m = l?.d.m; if (typeof m !== 'string') return null; const [x] = await fb.get([`members/${m}`]); return x ? { m, nick: cleanName(String(x.d.nick ?? '')) || '모험가', op: false, uid: s.uid, rt: s.rt } : null;
}

export function makeView(cfg: FbCfg): View {
  let g: Promise<() => Promise<{ uid: string; refreshToken: string; email: string | null }>> | null = null;
  return {
    login: (fb, note) => new Promise<Me>(ok => {
      const app = inApp(navigator.userAgent); g ??= cfg.emu ? null : googleReady(cfg); g?.catch(() => { g = null; }); let busy = false, mail = '';
      const say = (t: string) => { const e = document.getElementById('clNote'); if (e) e.textContent = t; }, done = (me: Me) => { drop('clIn'); ok(me); };
      const join = () => layer('clIn', `<div class="card"><h1>초대 번호</h1><p>${esc(mail)} 계정은 아직 가족으로 등록되지 않았어요.</p><form class="f"><input id="clCode" maxlength="8" autocapitalize="none" autocomplete="off" placeholder="초대 번호 여덟 글자" aria-label="초대 번호"><button class="go" data-c="join">들어가기</button></form><p id="clNote" class="note"></p><button class="sub" data-c="back">다른 방법으로 로그인</button></div>`, on);
      const draw = () => layer('clIn', `<div class="card"><h1>잿빛 왕관</h1><p id="clNote" class="note" role="status">${esc(note)}</p><div class="two"><form class="f"><h2>아이디로 로그인</h2><input id="clId" autocapitalize="none" autocomplete="username" placeholder="아이디" aria-label="아이디"><input id="clPw" type="password" autocomplete="current-password" placeholder="비밀번호" aria-label="비밀번호"><button class="go" data-c="id">로그인</button></form><div class="f"><h2>구글로 로그인</h2>${app ? '<p>이 앱 안에서는 구글 로그인이 안 돼요. 크롬에서 열어 주세요.</p><button data-c="chrome">크롬으로 열기</button>' : '<button data-c="g">구글 계정 고르기</button>'}</div></div><p class="tiny">아이디는 운영자가 만들어 줘요. 이름, 생일, 메일은 묻지 않아요.</p></div>`, on);
      const run = async (f: () => Promise<void>) => { if (busy) return; busy = true; say('확인 중…'); try { await f(); } catch (e) { say(e instanceof FbErr ? err(e) : googleWhy(e)); } finally { busy = false; } };
      const on = (k: string) => {
        if (k === 'chrome') location.href = chromeUrl(location.href); else if (k === 'back') { fb.s = null; note = ''; draw(); }
        else if (k === 'id') void run(async () => { const id = cleanId((document.getElementById('clId') as HTMLInputElement).value), pw = (document.getElementById('clPw') as HTMLInputElement).value; if (!id || !pw) return say('아이디와 비밀번호를 모두 적어 주세요.'); await fb.signIn(await mailOf(id, pw), pw); const me = await whoAmI(fb); if (me) done(me); else { fb.s = null; say('운영자가 이 계정을 뺐어요.'); } });
        else if (k === 'g') void run(async () => { g ??= googleReady(cfg); let go; try { go = await g; } catch { g = null; return say('구글 로그인을 불러오지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.'); } const u = await go(); fb.adopt(u.uid, u.refreshToken); await fb.token(); mail = u.email ?? '이'; const me = await whoAmI(fb); if (me) done(me); else join(); });
        else if (k === 'join') void run(async () => { const code = (document.getElementById('clCode') as HTMLInputElement).value.trim().toLowerCase(); if (!/^[a-z0-9]{8}$/.test(code)) return say('초대 번호는 여덟 글자예요.'); const [v] = await fb.get([`invites/${code}`]); if (!v) return say('없는 번호예요. 운영자에게 다시 물어보세요.'); try { await fb.commit([{ path: `links/${fb.s!.uid}`, d: { m: v.d.m, code }, exists: false }, { path: `invites/${code}`, del: true }]); } catch (e) { if ((e as FbErr).kind === 'deny') return say('기한이 지난 번호예요. 운영자에게 새로 받아 주세요.'); throw e; } const me = await whoAmI(fb); if (me) done(me); });
      };
      draw(); document.getElementById('clIn')!.addEventListener('submit', e => { e.preventDefault(); });
    }),
    adopt: (nick, list) => new Promise(ok => { layer('clAsk', `<div class="card"><h1>이 폰의 캐릭터</h1><ul class="who">${list.map(x => `<li><b>${clsN(x.cls)} Lv ${x.lv}</b><small>${x.ts ? dateOf(x.ts) : ''}</small></li>`).join('')}</ul><p>${esc(nick)} 계정으로 옮길까요? 이 폰의 저장도 그대로 남아요.</p><div class="row"><button class="go" data-c="y">옮기기</button><button data-c="n">내 캐릭터가 아니에요</button></div></div>`, k => { drop('clAsk'); ok(k === 'y'); }); }),
    pick: (slot, p, a) => new Promise(ok => { const c = (t: string, x: typeof p, k: string) => `<li><b>${t}</b><strong>${clsN(x.cls)} Lv ${x.lv}</strong><small>${x.ts ? dateOf(x.ts) : ''}</small><button class="go" data-c="${k}">이걸로 하기</button></li>`; layer('clAsk', `<div class="card"><h1>어느 저장으로 할까요?</h1><p>슬롯 ${slot + 1}의 저장이 폰과 계정에서 서로 달라요. 고르지 않은 쪽도 「내 계정」에 남겨 둬요.</p><ul class="pick">${c('이 폰', p, 'phone')}${c('계정', a, 'acct')}</ul></div>`, k => { drop('clAsk'); ok(k as 'phone' | 'acct'); }); }),
    stop: (c, w) => { const [t, s] = stopWord(w, c.st); layer('clStop', `<div class="card"><i class="moon"></i><h1>${t}</h1><p>${s}</p>${w === 'used' || w === 'late' ? `<p class="tiny">오늘 ${span(c.played)} 했어요.</p>` : ''}<div class="row">${w === 'other' ? '<button class="go" data-c="take">여기서 하기</button>' : w === 'out' ? '<button class="go" data-c="in">다시 로그인</button>' : '<button class="go" data-c="again">다시 확인</button>'}<button data-c="rec">내 기록</button></div></div>`, (k, _v, el) => { if (k === 'take' || k === 'in') { if (k === 'in') void c.logout(); else c.takeOver(); } else if (k === 'rec') openAcct(c); else { (el as HTMLButtonElement).disabled = true; el.textContent = '확인 중…'; c.knock?.(); void c.again().finally(() => { (el as HTMLButtonElement).disabled = false; el.textContent = '다시 확인'; }); } }); },
    clear: () => { drop('clStop'); drop('clBusy'); }, busy: t => { layer('clBusy', `<p class="wait">${t}</p>`, () => { }); },
  };
}

/** 날마다 한 시간 막대와 켜고 끈 때. 운영자와 본인이 같은 것을 봄 */
export function daysHtml(L: DayRec[], today: string): string {
  if (!L.length) return '<p class="tiny">아직 기록이 없어요.</p>'; const top = Math.max(3600, ...L.map(d => d.sec));
  return `<ul class="days">${L.map(d => `<li><div class="dh"><b>${d.d === today ? '오늘' : dayName(d.d)}</b><i><u style="width:${Math.max(1, Math.round(d.sec / top * 100))}%"></u></i><strong>${span(d.sec)}</strong></div><small>${d.runs.map(r => `${clockOf(r.a)}~${clockOf(r.b)}`).join(' · ')}</small></li>`).join('')}</ul>`;
}
const mailHtml = (x: Mail) => `<li class="${x.got ? 'got' : ''}"><div><b>${esc(x.msg) || '운영자의 선물'}</b><p class="gift">${giftHtml(x.gift)}</p><small>${x.got ? `${dateOf(x.got)} 받음` : dateOf(x.at)}</small></div>${x.got ? '' : `<button class="go" data-c="claim" data-v="${esc(x.id)}">받기</button>`}</li>`;
/** 내 계정: 우편, 남은 시간, 내 기록, 운영자가 보는 것 */
export function openAcct(c: Cloud, tab = 'mail') {
  let days: DayRec[] | null = null, note = '', spare: { i: number; d: string }[] | null = null; const lim = c.rule.lim?.on ? c.rule.lim : null;
  const draw = () => {
    const left = c.st.left, body = tab === 'mail' ? c.mails.length ? `<ul class="mail">${c.mails.slice(0, 30).map(mailHtml).join('')}</ul>` : '<p class="tiny">받은 우편이 없어요.</p>'
      : tab === 'rec' ? days ? daysHtml(days, days[0]?.d && c.today() === days[0].d ? days[0].d : '') : '<p class="tiny">불러오는 중…</p>'
        : `<ul class="set"><li><div><b>${esc(c.me.nick)}</b><small>${c.me.op ? '운영자' : '가족'}</small></div><button data-c="out">로그아웃</button></li>${c.me.op ? '' : `<li><div><b>운영자가 볼 수 있는 것</b><small>켜고 끈 때, 하루에 한 시간, 캐릭터 레벨과 있는 곳</small></div></li>`}${lim ? `<li><div><b>내 게임 시간</b><small>평일 ${lim.wd.min === null ? '제한 없음' : span(lim.wd.min * 60)}, ${hm(lim.wd.from)}~${lim.wd.to >= 1440 ? '24:00' : hm(lim.wd.to)}<br>주말 ${lim.we.min === null ? '제한 없음' : span(lim.we.min * 60)}, ${hm(lim.we.from)}~${lim.we.to >= 1440 ? '24:00' : hm(lim.we.to)}</small></div></li>` : ''}${(spare ?? []).map(x => { const o = JSON.parse(x.d); return `<li><div><b>남겨 둔 저장 · 슬롯 ${x.i + 1}</b><small>${clsN(o.cls)} Lv ${o.lv} · ${o.ts ? dateOf(o.ts) : ''}</small></div><button data-c="spare" data-v="${x.i}">이걸로 바꾸기</button></li>`; }).join('')}</ul>`;
    const d = layer('clAcct', `<div class="sheet"><header><h1>${esc(c.me.nick)}</h1><p>${c.me.op || left === Infinity ? `오늘 ${span(c.played)} 했어요` : `오늘 ${span(c.played)} 했고, <b>${span(left)}</b> 남았어요`}</p>${X}</header><nav>${[['mail', `우편${c.fresh ? ` ${c.fresh}` : ''}`], ['rec', '내 기록'], ['me', '계정']].map(([k, n]) => `<button data-c="tab" data-v="${k}" class="${tab === k ? 'on' : ''}">${n}</button>`).join('')}</nav><p class="note" role="status">${esc(note)}</p>${body}</div>`, on); d.scrollTop = 0;
  };
  const load = () => { note = ''; draw(); if (tab === 'rec') c.days().then(x => { days = x; draw(); }, () => { note = '기록을 불러오지 못했어요.'; draw(); }); if (tab === 'me' && !spare) c.spare().then(x => { spare = x; draw(); }, () => { /* 없음 */ }); };
  let arm = '';
  const on = (k: string, v: string, el: HTMLElement) => {
    if (k === 'x') drop('clAcct'); else if (k === 'tab') { tab = v; arm = ''; load(); } else if (k === 'claim') { if (!c.host || c.halted) { note = '게임을 하는 중에 받을 수 있어요.'; return draw(); } (el as HTMLButtonElement).disabled = true; el.textContent = '받는 중…'; void c.claim(v).then(t => { note = t || '선물을 받았다! 가방을 열어 보자.'; draw(); }); }
    else if (k === 'out' || k === 'spare') { if (arm !== k + v) { arm = k + v; el.textContent = '한 번 더'; el.classList.add('go'); return; } if (k === 'out') void c.logout(); else { const x = spare?.find(q => q.i === +v); if (x) void c.swapSpare(x.i, x.d).then(t => { if (t) { note = t; draw(); } }); } }
  };
  load();
}
