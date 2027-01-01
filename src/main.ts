import { askInstall, chromeUrl, how, watchInstall } from './install.ts';
import { AURA } from './data/aura';
import { weatherText } from './data/weather';
import { BENCH, SPEED, SPEED_BACK, SPEED_GO, startBench } from './bench';
import type { Scene } from './render/scene';
import { CLASSIC_KEY, nightAt } from './render/dir';
import { COUNTS, IT, SHOP, ZN, ZC, MD } from './data/defs';
import { kindName, wepLook, baseId, canShape, shotKind, wepTempo, SHAPES, type ShotOf } from './data/heft'; import { TRAIT, traitOf } from './data/trait';
import { type SkillDef } from './data/content'; import { SK, GRADE, COLS, COL_TABS, colCh, type ColTab, ATTEND, CLS, ACH, ACH_CATS, ACH_TIER, achCat, type AchCat, achTier, SETS, type ClsId, type Reward } from './data/content';
import { gearText, gearCompare, SLOT_NAME, type Gear } from './data/stats';
import { FORM_SET, TOWER, TOWER_TOPS, RIFT, towerLv, towerGold, towerScroll, riftReward, riftPar, BOUNTY, bountyReward, PET, petMul, petCost, petPick, petTop, RAID, RSHOP, BEACON, beaconAt, DUSK, DEPTH, DOLLS, DOLL, dollCost, ENGRAVE, ENGRAVE_N, ENGRAVE2, ENGRAVE2_N, END2, END3, END4, END5, END6, END7, END8, END9, SALV, PASSIVE, ACC, OFFLINE } from './data/balance';
import { TR, TR_REW } from './data/trial';
import { TS, trialText, trialWeek } from './game/trial';
import { WAKE_N, monName } from './game/high'; import { ST as SST, autoCard, pickCard, seasonMonth, seasonNow } from './game/season'; import * as FE3 from './game/fest'; import * as CL from './game/closet'; import { titlePlate } from './data/titles'; import * as FU from './fishui'; import * as SDE from './game/side'; import { SIDE, SIDE_MAX } from './data/side'; import { FISH_BY, setTake as fishSet, fishHold, fishReady } from './game/fish'; import { paceMin, paceTick, paceWord } from './game/pace'; import { LK } from './game/closet'; import { FE, FESTS, FE_SHOP, festDays, type FestId } from './data/fest'; import { CARDS, RULES, SE as SEA, SE_REW, monthKey, type Card } from './data/season';
import { RU, RU_REW } from './data/rush';
import { RIDE, STEEDS } from './data/steed';
import * as SE from './game/steed';
import * as DUE from './game/duel';
import { RS, rushDay, rushList } from './game/rush';
import { TIPS, HELP_BASIC, HELP_CONT } from './data/tips';
import * as PE from './game/pet';
import * as DL from './game/doll';
import { showTick, SH } from './game/showfx';
import { FORM_SK } from './data/formskill';
import * as FDG from './game/formdex'; import { FD_LIST, FD_SET, FD_STEP, fdCount, fdHas } from './data/formdex';
import { BR, BRANCH, brTier, brText } from './data/branch'; import * as RO3 from './game/roam'; import { ROAM_N } from './data/roam'; import * as LGG from './game/legend'; import { LEGENDS, LG_BY, LG_STEP, legendWon } from './data/legend';
import { FLAMES, flameOf, ST, STREAK, streakKill, streakTick } from './game/streak';
import * as SO from './game/soul'; import { SOUL, SOUL_KS, soulP, soulStage, soulText, type SoulK } from './data/soul';
import { portrait, lookUrl, mercUrl, iconUrl, preloadIcons, skillUrl, uiUrl, heroArt } from './render/icons';
import { gp, grect, gsize, rotScroll } from './rot';
import { folk, map, zoneOf, W, H, GH, G2, G3, G4, G5, G6, G7, G8, G9, G10, G11, G12, G13, G14, G15, G16, G17, G18, G19, G20, G21, G22, G23, G24, G25, G26, G27, G28, G29, G30, G31, G32, Tl, portals, decos, lamps, torches, worldOf } from './world/map';
import { NOVE } from './data/nove.ts';
import * as NV from './game/nove.ts';
import * as S from './game/state';
import { decodeSave } from './game/savecode';
import { PlayTime, playWord } from './game/playtime.ts';
import { cleanNick, EMOTES, MAX, Room, showCode, type Go, type Net } from './net/room.ts';
import { MT } from './net/mates.ts';
import { hasFace } from './data/faces.ts'; import { canSex, lookId, SEX_N, SEXES, sexOf, type Sex } from './data/looks.ts';
import { josa } from './data/josa';
import { FR, coInv, coOn, famInv, teamOn } from './game/fam'; import { CO } from './data/scale';
import { onShare, SH as SHR, shareTick } from './game/share';
import { GEAR_MAX, isEmpty, ITEM_MAX, RECLAIM, Trade, type Offer } from './net/trade.ts';
import { canFile, handleStore, PhoneFile, pickNew, pickOld } from './phonefile.ts';
import * as AR from './game/arena';
import * as BD from './game/band';
import { VG, VMK } from './data/vargos';
import { SG, SMK } from './data/siege';
import * as SI from './game/siege';
import * as TO from './game/tomb';
import { TB, SEALS, TSHOP, litN, sealLit } from './data/tomb';
import * as VV from './game/vargos';
import { BAND, MERCS, EMBLEMS, DYES, mercOf, type MercId } from './data/band';
import * as DP from './game/depths';
import * as G from './game/progress';
import * as A from './audio/sound';
import { Q3D_KEY, Q3D_NAMES, readQ, isAutoQ, PERF_KEY, AUTO_KEY } from './render3d/parity3d';
import { Awake, awakeWord, browserEnv } from './game/awake';
import { plogTick, plogFeat, plogQuit, plogRate, plogSave, plogCode, lastRate, plog, plogFrame, plogPause, stallAvg, stallClear } from './game/playlog';
import { stallSum, stallWord } from './game/stall';
import { isKid, isOp } from './pair/on.ts';
import type { Kid } from './pair/kid.ts';
const classicNow = () => { try { return localStorage.getItem(CLASSIC_KEY) === '1'; } catch { return false; } };
const { P } = S;

const $ = (id: string) => document.getElementById(id)!;
const game = $('game'), panel = $('panel'), logEl = $('log');
rotScroll(panel);
// 기본은 실시간 3D(사용자 12-11 "바꿔이제"). ?2d 면 예전 2D. 3D 는 따로 묶음이라 2D 에서는 받지 않음
const Q3D = !new URLSearchParams(location.search).has('2d'), OPS = new URLSearchParams(location.search).has('op') && isOp();   // ?op: 게임 없이 운영자 화면만(270)
let scene = null as unknown as Scene;   // 251 그림 엔진은 쓰는 것만 받음: 3D 는 저장을 읽는 동안 미리, 2D 는 켰을 때만
const load3D = Q3D && !OPS ? import('./render3d/scene3d') : null, new2D = async () => new (await import('./render/scene')).Scene(); load3D?.catch(() => { /* 아래에서 2D 로 염 */ });

/* ---------- 화면 배율: 가로 화면 높이 기준 ---------- */
function fit() { const g = gsize(), u = Math.max(.72, Math.min(1.3, g.h / 440, g.w / 820)); document.documentElement.style.setProperty('--u', u.toFixed(3)); }
fit(); addEventListener('resize', () => { fit(); trimLog(); });
/** 209 글자 폭(글자 크기의 배수): 한글 1, 나머지 .6 + 자간. 좁은 칸에서 글자 크기를 정하는 css --n */
const fitN = (el: HTMLElement, t: string, gap = .08) => el.style.setProperty('--n', [...t].reduce((a, c) => a + (c > '\u2e80' ? 1 : .6) + gap, 0).toFixed(2));

/* ---------- 270 폰 짝짓기: 짝지었거나 운영자일 때만 나머지를 받음 ---------- */
let kid: Kid | null = null; const pairUi = () => import('./pair/boot.ts');
const pairRow = () => `<li><div><b>${kid ? '내 게임 시간' : '가족 운영자'}</b>${kid?.mails.length ? `<small>우편 ${kid.mails.length}통</small>` : ''}</div><button class="hl" data-a="pair">열기</button></li>`;

/* ---------- 알림 ---------- */
function msg(t: string, c = '#e9e3da') {
  const d = document.createElement('div'); d.textContent = t; d.style.color = c; logEl.appendChild(d);
  while (logEl.children.length > 5) logEl.firstChild!.remove();
  trimLog();
}
/** 209 알림이 조이스틱까지 내려가면 옛 줄부터 지움 */
function trimLog() { while (logEl.children.length > 1 && logEl.scrollHeight > logEl.clientHeight + 1) logEl.firstChild!.remove(); }
let clsPicked = false, slotPicked = false, delArm = -1;
let xIn = '', xMsg = '', xArm = false, bakArm = false;   // 저장 옮기기: 붙여 넣은 코드·안내·덮어쓰기 확인
let pmode: string | null = null, tab = '', acat: AchCat = 'all', ccat: ColTab = 'all', dcat: ColTab | 'lgd' | 'fdx' | 'fish' = 'all', fdSel = 0, fdSex: Sex | '' = '', resetArm = false, dirty = true, zoneTimer = 0;
const queue: string[] = [];
let off: { min: number; xp: number; gold: number } | null = null;
/** 232 쉬다 온 보상: 짧게 쉬었으면 한 줄로 알리고 바로 받음, 길면 창(다른 창이 열려 있으면 닫은 뒤에). 불러올 때는 창을 줄에만 세움 */
function restBack(o: typeof off, load = false) {
  if (!o) return; off = o;
  if (o.min < OFFLINE.quiet) { off = null; msg(`휴식 ${o.min}분: 경험치 ${o.xp.toLocaleString()} · ${o.gold.toLocaleString()} 골드`, '#ffd27a'); G.claimOffline(o, 1); return; }
  if (pmode === 'offline') renderPanel(); else if (load || pmode) { if (!queue.includes('offline')) queue.push('offline'); } else openPanel('offline');
}
S.hooks.msg = msg;
/** 253 이야기 한 토막: 한 줄씩 저절로 넘어가고(글 길이만큼), 누르면 바로 다음 줄. 싸움과 자동 진행을 멈추지 않음 */
const talk: [string, string][] = []; let talkT = 0;
function talkNext() { clearTimeout(talkT); talkT = 0; const l = talk.shift(), el = $('tale'); el.classList.toggle('on', !!l); if (!l) return; $('tlW').textContent = l[0]; $('tlS').textContent = l[1]; talkT = window.setTimeout(talkNext, 2200 + l[1].length * 75); }
S.hooks.roam = () => openPanel('roam'); S.hooks.fest = () => openPanel('fest'); S.hooks.tale = s => { talk.push(...s); if (!talkT) talkNext(); }; $('tale').addEventListener('click', e => { e.stopPropagation(); talkNext(); });
S.hooks.dirty = () => { dirty = true; };
S.hooks.shop = () => openPanel('shop');
const SKS = new Set(A.groups()), skSnd = (id: string) => SKS.has('sk_' + id) || SK.some(s => s.id === id && s.lv >= 200);
S.hooks.sfx = (k, v, mk, at) => { A.setEar(P.x, P.y, lookId(P.cls, P.sex)); A.sfx(k, v, mk, at); };
S.hooks.zone = z => { A.setZone(z); const el = $('zone'); $('zoneT').textContent = ZN[z]; fitN(el, ZN[z]); el.style.color = ZC[z]; el.classList.add('on'); clearTimeout(zoneTimer); zoneTimer = window.setTimeout(() => el.classList.remove('on'), 2800); };

/* ---------- 패널 ---------- */
/** 42 업적 탭 맨 위: 칭호·보너스·다음 칭호 */
const achLine = () => { const at = achTier(P.ach.length), pc = (v: number) => Math.round(v * 100); return `<p class="st"><b style="color:#ffd27a">${at.t || '칭호 없음'}</b>${qm('ach')}${P.ach.length}/${ACH.length} · 공격 +${pc(at.atk)}% · 방어 +${pc(at.def)}% · 체력 +${pc(at.hp)}%${Q3D && at.t ? ' <button data-a="ttgo">칭호 달기</button>' : ''}</p>${tip('ach')}`; };
const gtag = (g: number) => `<b style="color:${GRADE[g].c}">[${GRADE[g].n}]</b>`;
// id 가 있고 아이콘 파일이 있으면 그림 칸(ring: 등급 색 테두리), 없으면 색 상자
const ico = (col: string, id?: string, ring?: string) => { const u = id && iconUrl(id, P.cls); return u ? `<i class="ic" style="background:#1d1915 url(${u}) center/contain no-repeat${ring ? `;box-shadow:0 0 0 2px ${ring}` : ''}"></i>` : `<i style="background:${col}"></i>`; };
const row = (col: string, name: string, desc: string, btn: string, id?: string, ring?: string) => `<li>${ico(col, id, ring)}<div>${name}<small>${desc}</small></div>${btn}</li>`;
const picRow = (url: string, name: string, desc: string, btn: string, lk: boolean | 'hid' = false) => `<li><i class="ic${lk ? lk === 'hid' ? ' hid' : ' lk' : ''}" style="background:#1d1915 url(${url}) center/cover"></i><div>${name}<small>${desc}</small></div>${btn}</li>`;
/** 259 스킬 갈래: 이름 옆 단추와 펼친 칸 */
let brOpen = '';
const brChip = (s: SkillDef) => { const r = P.skb[s.id], b = r?.[0] || 0; return `<button data-a="brop" data-v="${s.id}" class="brt${b ? ' on' : ''}">${b ? `${BRANCH[s.id][b - 1][0]} ${brTier(r[b]) + 1}` : '갈래'}</button>`; };
const brBox = (s: SkillDef) => { const o = s.base ?? s, r = P.skb[s.id] ?? [0, 0, 0]; return `<li class="brb">${([0, 1] as const).map(i => { const pts = r[i + 1], t = brTier(pts), top = t >= BR.step.length - 1, w = top ? 100 : Math.floor((pts - BR.step[t]) / (BR.step[t + 1] - BR.step[t]) * 100); return `<button data-a="brpk" data-v="${s.id}:${i + 1}" class="${r[0] === i + 1 ? 'on' : ''}"><b>${BRANCH[s.id][i][0]}</b><small>${brText(o, i, t)}</small><i style="--v:${w}%"></i><em>숙련 ${t + 1}/${BR.step.length}${top ? '' : ` · 끝까지 키우면 ${brText(o, i, BR.step.length - 1)}`}</em></button>`; }).join('')}</li>`; };
const skRow = (id: string, name: string, desc: string, btn: string) => picRow(skillUrl(id), name, desc, btn);
const gstat = gearText;
/* ---- 202 글 줄이기: 설명은 data/tips.ts 에 모으고, 작은 ? 를 누르면 바로 아래에 펼침(다시 누르거나 창을 바꾸면 접힘) ---- */
let tipK = '';
/** 그때그때 다른 설명: 이름표가 '갈래:값' */
const DYN: Record<string, (v: string) => string> = {
  sk: v => { const s = S.mySkills().find(x => x.id === v); return s ? `${s.desc}. 마나 ${s.mp}, 재사용 ${s.cd}초.` : ''; },
  hz: v => S.huntZones().find(x => x.z === +v)?.keys.map(k => MD[k].n).join(' · ') ?? '',
  merc: v => mercOf(v as MercId).skd,
  trait: () => `${kindName(wepLook(P.wep), CLS[P.cls].proj)} 「${TRAIT[S.trait()].n}」: ${TRAIT[S.trait()].d} ${TIPS.trait.d}`,
  season: () => { const s = seasonNow(), L = seasonMonth().log; return `이달 규칙 「${RULES[s.r].n}」: ${RULES[s.r].d}. 카드 「${CARDS[s.c].n}」 강화. ${TIPS.season.d}${L.length ? ` 지난 기록: ${L.slice(0, 4).map(x => `${+x.m.slice(5)}월 ${x.f}층`).join(', ')}.` : ''}`; },
  engr: () => `${P.wep?.c === 1 ? `2단계: ${ENGRAVE2_N[P.cls]}. Lv ${ENGRAVE2.lv}, 무기 +${ENGRAVE2.minE}부터 새길 수 있다.` : `${ENGRAVE_N[P.cls][1]}.`} ${TIPS.engr.d}`,
  ach: () => { const n = achTier(P.ach.length).next; return `${n ? `다음 칭호는 「${n.t}」, 업적 ${n.c}개.` : ''} ${TIPS.ach.d}`; },
  hlog: () => { const h = S.HL; return `${Math.floor(h.t / 60)}분 동안 처치 ${h.kills.toLocaleString()} · 경험치 ${h.xp.toLocaleString()} · 골드 ${h.gold.toLocaleString()}`; },
  tower: () => TIPS.tower.d + TOWER_TOPS.filter(([, d]) => P.tower[d]).map(([f, d, r]) => `<br>${f}층 도달 · ${P.tower[d]}${P.tower[r] ? ` · 최고 기록 ${P.tower[r]}초` : ''}`).join(''),
};
const tipText = (k: string) => { const [a, v = ''] = k.split(':'); return DYN[a] ? DYN[a](v) : TIPS[k].d; };
/* ---------- 216 가족 방 ---------- */
const peer = async () => { try { return (await import('./net/peer.ts')).peerNet; } catch { throw navigator.onLine ? 'stale' : 'server'; } },   // 오래 켜 둔 폰은 새 판이 올라오면 옛 파일이 사라져 못 받음(261)
  net: Net = { host: async (...a) => (await peer()).host(...a), join: async (...a) => (await peer()).join(...a) };
let nick = (() => { try { return cleanNick(localStorage.getItem('ac.nick')); } catch { return '가족'; } })(), rcode = '', swN = 0, swP = 0;
let nickSet = (() => { try { return !!localStorage.getItem('ac.nick'); } catch { return false; } })(); const setNick = (v: string) => { nick = cleanNick(v); nickSet = true; try { localStorage.setItem('ac.nick', nick); } catch { /* 무시 */ } };
const gearOf = (g: Gear | null) => g ? { id: g.id, e: g.e || 0, g: g.g || 0, ...(g.s ? { s: g.s } : {}) } : null;
/** 몬스터 번호표가 같은 판인지(다르면 함께 사냥에서 엉뚱한 몬스터를 가리킴) */
const MONSIG = (() => { let h = 5381; for (const c of JSON.stringify(COUNTS)) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h.toString(36); })(), buildNo = () => (scene as unknown as { build?: number })?.build ?? 0;
const room = new Room(net, { who: () => ({ nick, cls: P.cls, lv: P.lv, pow: S.power(), wep: gearOf(LK.wep), arm: gearOf(LK.arm), bare: !!P.opt.bare, sex: sexOf(P.cls, P.sex), ...(CL.titleOn() ? { ttl: CL.titleOn() } : {}), b: buildNo(), ms: MONSIG }), pos: () => ({ x: P.x, y: P.y, mv: !!P.mv, dead: P.dead > 0, rd: RIDE.on ? 1 + STEEDS.findIndex(s => s.id === P.steed.cur) : 0, sw: swN, a: (scene as unknown as { yaw?: number }).yaw ?? 0, solo: !!AR.AR.mode && !teamOn() && AR.AR.mode !== 'duel' }) }, { cls: c => Object.hasOwn(CLS, c), item: i => Object.hasOwn(IT, i) });
room.onChange = () => { dirty = true; const b = $('famB'), n = room.asks.length; b.hidden = !room.on; b.textContent = n ? '가족이 기다림!' : DUE.DU.ph === 'asked' ? '대전 신청!' : famInv() && !AR.AR.mode ? '보스 레이드 초대!' : coInv() && !AR.AR.mode ? '도전 초대!' : room.st === 'lost' ? '가족 방 · 다시 잇는 중' : `가족 방 · ${room.mates.length + 1}명`; b.classList.toggle('ask', n > 0 || DUE.DU.ph === 'asked' || !!famInv() && !AR.AR.mode); if (trade.ph !== 'none') { b.dataset.v = 'trade'; if (!n) b.textContent = `${josa(trade.nick, '과')} 교환 중`; } else b.dataset.v = 'room'; };
room.onSay = (k, n, t) => {
  if (k === 'ask') { msg(`${n}: 가족 방에 들어오려고 한다.`, '#ffd27a'); A.sfx('quest'); if (panel.hidden) openPanel('room'); } else if (k === 'in') { msg(room.host ? `${n}: 가족 방에 들어왔다.` : `${n}의 방에 들어왔다.`, '#8fe0ff'); A.sfx('quest'); }
  else if (k === 'out') msg(`${n}: 가족 방에서 나갔다.`, '#a99fae'); else if (k === 'em') { msg(`${n}: ${t}`, '#fff2b8'); A.sfx('ui'); } else if (k === 'lost') msg('가족 방 연결이 끊겨 다시 잇는 중.', '#ff8a7a'); else if (k === 'back') msg('가족 방에 다시 이어졌다.', '#4fd1a5'); else if (k === 'ver') { msg(t ?? '', '#ff8a7a'); if (panel.hidden) openPanel('room'); } else if (k === 'end') msg('가족 방이 끝났다. 혼자 이어서 한다.', '#a99fae');
};
const DU = DUE.DU; let invOn = false, duS = 'none';
/** 235 가족 방 창에 보이는 가족의 상태(자리 비움·도전 중·레이드·지역). 바뀌면 창을 다시 그림: 첫 자리 소식이 창보다 늦으면 「곁으로」가 계속 꺼져 있었음 */
let mateSig = ''; const mateSigOf = () => room.on ? room.mates.map(m => `${m.id}:${m.pos ? `${room.away(m)}${m.pos.solo}${inRaid(m)}${zoneOf(m.pos.x, m.pos.y)}` : ''}`).join() : '';
const roomTick = () => { const ms = mateSigOf(); if (ms !== mateSig) { mateSig = ms; dirty = true; } if (P.swing > swP + 1e-4) swN = swN + 1 & 255; swP = P.swing; room.tick(); trade.tick(); if (invOn !== (!!(famInv() ?? coInv()) && !AR.AR.mode)) { invOn = !invOn; room.onChange(); } if (duS !== DU.ph) { duS = DU.ph; if (duS === 'on' && !panel.hidden) closePanel(); /* 신청한 폰도 상대가 받으면 창을 닫고 싸움터를 보여 줌 */ room.onChange(); } MT.list = room.on && (!AR.AR.mode || teamOn() || AR.AR.mode === 'duel') ? room.mates.filter(m => m.pos && !m.pos.solo && !room.away(m) && (!teamOn() || FR.peers.has(m.id)) && (AR.AR.mode !== 'duel' || m.id === DU.foe)) : []; };
const inRaid = (m: { pos: { x: number; y: number } | null }) => !!m.pos && zoneOf(m.pos.x, m.pos.y) === 8;
/** 254 가족과 함께 크루서블·건틀릿 */
const coRow = () => { const v = coInv(), C = v?.co, busy = !!AR.AR.mode, n = trialWeek().at, b = (k: 'trial' | 'rush', t: string, lv: number) => { const on = C?.k === k, low = P.lv < (on ? CO.lv : lv); return `<button class="go${on ? ' hl' : ''}" data-a="cogo" data-v="${k}" style="min-height:44px" ${busy || low || C && !on || !C && !room.mates.length ? 'disabled' : ''}>${on ? `${v!.n}의 ` : ''}${t}${on ? ' 함께하기' : ''}${low ? ` · Lv ${on ? CO.lv : lv}부터` : ''}</button>`; }; return `<h3 class="hq"><span>함께 도전</span>${qm('coop')}</h3>${tip('coop')}<div class="cogo">${b('trial', `크루서블 ${C?.k === 'trial' ? C.n : n}단계`, TR.lv)}${b('rush', '챔피언 건틀릿', RU.lv)}</div>`; };
const raidRow = () => { const v = famInv(), k = v?.b ?? AR.famBoss(), busy = !!AR.AR.mode; return `<h3 class="hq"><span>함께 보스 레이드</span>${qm('famraid')}</h3>${tip('famraid')}<button class="go${v ? ' hl' : ''}" data-a="rraid" style="min-height:44px" ${busy || !v && !room.mates.length ? 'disabled' : ''}>${busy ? '도전 중' : v ? `${v.n}의 레이드 함께하기` : '레이드 열기'} · ${MD[k].n} Lv ${AR.raidDef(k).lv}</button>`; };
/** 261 이음 단계 표: 이 화면 사진 한 장으로 어디서 막혔는지 알 수 있게 */
const sameMon = (w: { ms?: string }) => !w.ms || w.ms === MONSIG;
const wayHtml = () => { const d = room.diag, W: [string, Go][] = [['안내 서버', d.srv], ['방 찾기', d.room], ['직접 연결', d.dir], ['중계 연결', d.rel], ['방장 수락', d.ok], ['게임 판', d.ver]], L = W.filter(w => w[1]); return L.length ? `<p class="rway">${L.map(([n, g]) => `<span class="w-${g}">${g === 'ok' ? '✓' : g === 'no' ? '✗' : '…'} ${n}</span>`).join('')}<small>${[buildNo() ? 'v' + buildNo() : '', d.ice].filter(Boolean).join(' · ')}</small></p>` : ''; };
const roomHtml = () => {
  const st = room.st, busy = st === 'opening' || st === 'joining' || st === 'wait';
  let h = `<div class="ph"><h2>가족 방</h2>${X}</div>${room.why ? `<p class="rwhy">${room.why}</p>${room.on ? '' : wayHtml()}` : ''}`;
  if (busy) return h + `<div class="rbig"><small>${st === 'opening' ? '방을 만드는 중' : st === 'joining' ? '방을 찾는 중' : '방장이 수락하기를 기다리는 중'}</small>${st === 'opening' ? '' : `<b>${showCode(room.code)}</b>`}</div>${wayHtml()}<button class="go" data-a="rleave">그만두기</button>`;
  const pd = pendHtml(); if (pd) h += `<ul>${pd}</ul>`;
  if (!room.on) return h + `<h3 class="hq"><span>내 별명</span>${qm('room')}</h3>${tip('room')}<div class="rnick"><input type="text" id="rnick" maxlength="8" value="${nick}" aria-label="별명">${['아빠', '엄마', '아들', '딸'].map(n => `<button data-a="rnick" data-v="${n}" class="${nick === n ? 'hl' : ''}">${n}</button>`).join('')}</div>
    <h3>방 만들기</h3><button class="go" data-a="ropen">방 만들기</button>
    <h3>방 번호로 들어가기</h3><div class="rbig"><b>${showCode((rcode + '········').slice(0, 8))}</b></div><div class="rkey">${[...'1234567890'].map(n => `<button data-a="rkey" data-v="${n}">${n}</button>`).join('')}<button data-a="rkey" data-v="x">지움</button><button data-a="rjoin" class="${rcode.length === 8 ? 'hl' : ''}" ${rcode.length === 8 ? '' : 'disabled'}>들어가기</button></div>`;
  if (DU.ph === 'asked' || DU.ph === 'ask') h += `<ul class="rask"><li><div><b>${DU.nick}</b><small>${DU.ph === 'asked' ? `${CLS[DU.cls as ClsId].n} Lv ${DU.lv} · 1대1 대전을 청함` : '대답을 기다리는 중'}</small></div>${DU.ph === 'asked' ? '<button class="hl" data-a="dyes">받기</button>' : ''}<button data-a="dno">${DU.ph === 'asked' ? '다음에' : '그만두기'}</button></li></ul>`;   // 249
  if (famInv()) h += raidRow(); if (coInv()) h += coRow();   // 초대가 오면 맨 위에
  h += `<div class="rbig"><small>${room.host ? '가족에게 알려 줄 방 번호' : '방 번호'}</small><b>${showCode(room.code)}</b></div>${room.mates.length ? '' : wayHtml()}`;
  if (room.asks.length) h += `<ul class="rask">${room.asks.map(a => `<li><div><b>${a.who.nick}</b><small>${CLS[a.who.cls as ClsId].n} Lv ${a.who.lv} · 들어오려고 함</small></div><button class="hl" data-a="ryes" data-v="${a.id}">수락</button><button data-a="rno" data-v="${a.id}">거절</button></li>`).join('')}</ul>`;
  h += `<h3 class="hq"><span>함께 있는 가족 ${room.mates.length + 1}/${MAX}${P.duel.w + P.duel.l ? ` · 대전 ${P.duel.w}승 ${P.duel.l}패` : ''}</span>${qm('duel')}</h3>${tip('duel')}<ul>${room.mates.map(m => `<li><div><b>${m.who.nick}</b><small>${CLS[m.who.cls as ClsId].n} Lv ${m.who.lv} · 전투력 ${m.who.pow.toLocaleString()}${room.via(m.id) === 'r' ? ' · 중계' : ''}${sameMon(m.who) ? '' : ` · ${(m.who.b ?? 0) < buildNo() ? '예전 판' : '새 판'}(함께 사냥 쉼)`}${room.away(m) ? ' · 자리 비움' : m.pos?.solo ? ' · 도전 중' : inRaid(m) ? ' · 보스 레이드 중' : m.pos ? ' · ' + (ZN[zoneOf(m.pos.x, m.pos.y)] || '') : ''}</small><small>무기 ${S.gnOf(m.who.cls as ClsId, m.who.wep)} · 방어구 ${S.gnOf(m.who.cls as ClsId, m.who.arm)}</small></div><button class="hl" data-a="rgo" data-v="${m.id}" ${!m.pos || m.pos.solo || inRaid(m) || room.away(m) ? 'disabled' : ''}>곁으로</button><button data-a="task" data-v="${m.id}" ${room.away(m) ? 'disabled' : ''}>교환</button><button data-a="dask" data-v="${m.id}" ${room.away(m) || m.pos?.solo || inRaid(m) || AR.AR.mode || DU.ph !== 'none' ? 'disabled' : ''}>대전</button>${room.host ? `<button data-a="rkick" data-v="${m.id}">${kickArm === m.id ? '한 번 더' : '내보내기'}</button>` : ''}</li>`).join('') || '<li><small>아직 혼자. 번호를 알려 주세요.</small></li>'}</ul>${room.host ? '' : `<button class="${P.opt.fol !== false ? 'hl' : ''}" style="min-height:44px;width:100%" data-a="rfol">자동 사냥 때 방장 따라가기 · ${P.opt.fol !== false ? '켬' : '끔'}</button>`}${famInv() ? '' : raidRow()}${coInv() ? '' : coRow()}
    <h3>인사</h3><div class="rem">${EMOTES.map((e, i) => `<button data-a="rem" data-v="${i}">${e}</button>`).join('')}</div><button class="rout" data-a="rleave">${room.host ? '방 닫기' : '방 나가기'}</button>`;
  return h;
};
let kickArm = 0;
/* 217 교환·선물 */
const trade = new Trade((to, m) => room.sendTo(to, m), S.tradeBag); let trArm = false; room.ver = `5-${S.mons.length}`; room.proto = 5; room.build = buildNo;   /* 261 주고받는 말의 모양을 바꾸면 proto 를 올림(옛 폰은 새로고침 안내) */ SHR.send = (to, m) => room.sendTo(to, { sh: 1, ...m }); SHR.nick = i => room.mates.find(m => m.id === i)?.who.nick; room.onTo = (f, m) => { if (m && typeof m === 'object' && (m as { sh?: number }).sh === 1) onShare(f, m as Record<string, unknown>); else trade.on(f, m); }; trade.nameOf = i => room.mates.find(m => m.id === i)?.who.nick ?? '가족'; trade.ids = () => room.linked();
trade.onChange = () => { trArm = false; dirty = true; if (trade.ph === 'none' && !panel.hidden && pmode === 'trade') openPanel('room'); room.onChange(); };
const offTxt = (o: Offer) => [...o.gear.map(x => S.gn(x as Gear)), ...o.items.map(([i, n]) => `${IT[i].n} ${n}`), ...(o.gold ? [`${o.gold.toLocaleString()} 골드`] : [])];
trade.onSay = (k, n, o) => {
  if (k === 'ask') { msg(`${n}: 교환을 하자고 한다.`, '#ffd27a'); A.sfx('quest'); openPanel('trade'); } else if (k === 'open') { A.sfx('quest'); openPanel('trade'); }
  else if (k === 'done' || k === 'late') { A.sfx('gear'); msg(`${n}: 교환이 이루어졌다.`, '#4fd1a5'); for (const t of offTxt(o!)) msg(`${t} 받음`, '#ffd27a'); }
  else msg(k === 'no' ? `${n}: 지금은 교환할 수 없다.` : k === 'stop' ? `${n}: 교환을 그만두었다.` : k === 'back' ? '맡긴 물건이 가방으로 돌아왔다.' : k === 'short' ? '올린 물건이 가방에 없어 비웠다.' : `${n}: 연결이 끊겨 교환을 멈췄다.`, k === 'back' ? '#4fd1a5' : '#a99fae');
};
/** 한 번 더 묻는 비싼 물건: 영웅 등급부터, +7부터 */
const dear = () => trade.mine.gear.some(x => x.g >= 3 || x.e >= 7);
const tcell = (act: string, v: string, id: string, c: string, n: string, name: string, cls: ClsId = P.cls) => { const u = iconUrl(id, cls); return `<button data-a="${act}" data-v="${v}" title="${name}" style="--gc:${c};${u ? `--ic:url(${u})` : `background-color:${IT[id].col}`}"><em>${n}</em></button>`; };
const tradeHtml = () => {
  const T = trade, top = `<div class="ph"><h2>${T.ph === 'none' ? '교환·선물' : josa(T.nick, '과') + ' 교환'}</h2>${X}</div>`;
  if (T.ph === 'asking') return top + '<div class="rbig"><small>대답을 기다리는 중</small></div><button class="go" data-a="tstop">그만두기</button>';
  if (T.ph === 'asked') return top + `<div class="rbig"><small>${T.nick}: 교환을 하자고 함</small></div><button class="go" data-a="tyes">하기</button><button class="rout" data-a="tstop">안 하기</button>`;
  if (T.ph === 'none') return top + '<p class="st">지금 하는 교환이 없음</p>';
  const m = T.mine, o = T.offer(), edit = !T.held, gl = (L: Offer, act: string) => { const c = [...L.gear.map((x, i) => tcell(act, 'g:' + i, x.id, GRADE[x.g].c, x.e ? '+' + x.e : '', S.gn(x as Gear))), ...L.items.map(([i, n]) => tcell(act, 'i:' + i, i, '#7d6134', String(n), IT[i].n))].join(''); return `${c ? `<div class="cells">${c}</div>` : ''}<p class="toff">${offTxt(L).join(' · ') || '없음'}</p>`; };
  const bag = P.gear.map((x, i) => ({ x, i })).filter(({ x }) => !m.gear.includes(x) && S.tradable(x.id, 'gear')).sort((a, b) => b.x.g - a.x.g || IT[b.x.id].price - IT[a.x.id].price), inv = Object.keys(P.inv).filter(k => P.inv[k] - (m.items.get(k) || 0) > 0 && S.tradable(k, 'item'));
  const both = T.lock && T.pLock, st = T.held ? '상대가 누르기를 기다림' : both ? '둘 다 확인함' : T.lock ? '상대의 확인을 기다림' : T.pLock ? `${T.nick}: 확인함` : '물건을 고르고 확인';
  return top + `<p class="tst${both ? ' ok' : ''}">${st}</p><div class="tact">${T.held ? '' : both ? `<button class="hl" data-a="tdo">${trArm ? '비싼 물건! 한 번 더' : '교환하기'}</button>` : `<button class="hl" data-a="tok" ${T.lock || isEmpty(o) && isEmpty(T.theirs) ? 'disabled' : ''}>확인</button>`}<button data-a="tstop">그만두기</button></div><h3 class="hq"><span>내가 줄 것</span>${qm('trade')}</h3>${tip('trade')}${gl(o, 'tdel')}${edit ? `<div class="tgold">${[1000, 10000, 100000].map(n => `<button data-a="tgold" data-v="${n}" ${P.gold - m.gold >= n ? '' : 'disabled'}>+${n >= 1e4 ? n / 1e4 + '만' : '1천'}</button>`).join('')}<button data-a="tgold" data-v="0" ${m.gold ? '' : 'disabled'}>골드 빼기</button></div>` : ''}
    <h3>받을 것</h3>${gl(T.theirs, 'tnone')}
    ${edit ? `<h3>가방에서 고르기</h3><div class="cells">${bag.map(({ x, i }) => tcell('tadd', 'g:' + i, x.id, GRADE[x.g].c, x.e ? '+' + x.e : '', S.gn(x))).join('')}${inv.map(k => tcell('tadd', 'i:' + k, k, '#7d6134', String(P.inv[k] - (m.items.get(k) || 0)), IT[k].n)).join('')}</div>` : ''}`;
};
/** 끊겨서 아직 안 끝난 교환 */
const pendHtml = () => P.trd.pend.filter(p => p.tid !== trade.held).map(p => `<li><div><b>${josa(p.nick, '과')} 하던 교환</b><small>맡긴 물건: ${offTxt(p.give).join(' · ') || '없음'}</small><small>다시 만나면 저절로 끝남</small></div>${Date.now() - p.at > RECLAIM ? `<button data-a="tback" data-v="${p.tid}">되돌리기</button>` : ''}</li>`).join('');
/** 214 폰 파일 자동 저장 */
const pf = new PhoneFile({ can: canFile(), okCls: c => !!CLS[c as ClsId], now: () => Date.now(), store: handleStore(S.slot), live: () => !BENCH && clsPicked && S.canSave(), mine: () => { S.save(); return S.storedSave(); } });
let pfArm = false, pfAsked = false;
const pfWord = () => pf.st === 'no' ? '이 브라우저에서는 안 됨' : pf.st === 'off' ? '꺼짐' : pf.st === 'ask' ? '허용이 필요함' : pf.st === 'clash' ? '확인이 필요함' : pf.st === 'err' ? pf.why : `${pf.name}${pf.at ? ' · ' + new Date(pf.at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) : ''}`;
pf.onChange = st => { pfArm = false; dirty = true; if (st === 'clash') { if (panel.hidden) openPanel('pfile'); else if (pmode !== 'pfile') msg('폰 파일에 다른 저장이 있다. (설정)', '#ffd27a'); } else if (st === 'err') msg('폰 파일 저장이 멈췄다. (설정)', '#ff8a7a'); else if (st === 'on') msg('폰 파일에도 저장한다.', '#4fd1a5'); };
const pfPick = (f: () => Promise<Parameters<PhoneFile['link']>[0]>) => f().then(h => pf.link(h), (e: Error) => { if (e.name !== 'AbortError') msg('파일을 못 골랐다. 한 번 더 누르세요.', '#ff8a7a'); });
/** 213 설정 맨 위 「앱으로 설치」. 이미 앱으로 열었으면 안 보임 */
const appRow = () => { const w = how(); if (w === 'done') return ''; const [t, b] = w === 'chrome' ? ['저장 코드를 복사하고 크롬으로 엶', '크롬으로 열기'] : w === 'ready' ? ['홈 화면 아이콘으로 바로 가로 전체화면', '설치'] : ['브라우저 메뉴(⋮)의 「홈 화면에 추가」', '']; return `<h3>앱</h3><ul><li><div><b>앱으로 설치</b>${qm('app')}<small>${t}</small></div>${b ? `<button class="hl" data-a="app">${b}</button>` : ''}</li>${tl('app')}</ul>`; };
const qm = (k: string) => `<button class="q${tipK === k ? ' on' : ''}" data-a="tip" data-v="${k}" aria-label="${TIPS[k]?.n ?? ''} 설명"><i>?</i></button>`;
const tip = (k: string) => tipK === k ? `<p class="tip">${tipText(k)}</p>` : '';
const tl = (k: string) => tipK === k ? `<li class="tl">${tip(k)}</li>` : '';
const hd = (k: string, t: string) => `<h3 class="hq"><span>${t}</span>${qm(k)}</h3>${tip(k)}`;
/** 긴 목록 접기: 누르면 아래에 펼침 */
const fold = (k: string, t: string) => `<button class="fd" data-a="tip" data-v="${k}">${t} ${tipK === k ? '▴' : '▾'}</button>`;
/** 247 건틀릿 칸: 오늘의 첫 세 보스, 기록, 다음 보상 */
const rushCard = (busy: boolean) => { const R = rushDay(), open = P.lv >= RU.lv, nx = RU_REW.find(r => r.n > R.got), left = Math.max(0, RU.minMax - R.td); return `<div class="mcol"><div>${hd('rush', `챔피언 건틀릿${R.top ? ` · 최고 ${R.top}마리` : ''}`)}<ul><li><div><b>${MD[rushList()[0]].n}부터</b><small>오늘 ${R.td}마리${R.t10 ? `<br>${RU.mark}마리 ${Math.floor(R.t10 / 60)}분 ${R.t10 % 60}초` : ''}</small></div><button data-a="rush" class="${open && !busy && left ? 'hl' : ''}" ${!open || busy ? 'disabled' : ''}>${open ? '도전' : `Lv ${RU.lv}`}</button></li></ul></div><div>${nx ? `<h3 class="hq"><span>처음 ${nx.n}마리 연속 보상</span></h3><ul><li><div><small>${Object.entries(nx.items).map(([k, n]) => rc(k, n)).join('')}${nx.tok ? `<span class="rc">레이드 토큰 ${nx.tok}</span>` : ''}</small></div></li></ul>` : ''}${left ? `<p><small>하나 늘릴 때마다 ${xg(bountyReward(P.lv, RU.min))}</small></p>` : ''}</div></div>`; };
/** 246 크루서블 칸: 이번 주 조건, 다음 단계, 다음 보상 */
const trialCard = (busy: boolean) => { const T = trialWeek(), c = trialText(), open = P.lv >= TR.lv, end = T.wb >= TR.max, nx = TR_REW.find(r => r.n > T.wb); return `<div class="mcol"><div>${hd('trial', `엠버 크루서블 · ${T.wb} / ${TR.max}단계`)}<ul><li><div><b>${end ? '끝까지 넘음' : `${T.at}단계`}</b><small>${[c.a, ...(T.at >= TR.two ? [c.b] : [])].map(x => `<span style="color:#ff9a8a">${x.n}</span> ${x.d}`).join('<br>')}<br><span style="color:#8affc0">${c.g.n}</span> ${c.g.d}</small></div><button data-a="trial" class="${open && !busy && !end ? 'hl' : ''}" ${!open || busy || end ? 'disabled' : ''}>${open ? '도전' : `Lv ${TR.lv}`}</button></li></ul></div><div>${nx ? `<h3 class="hq"><span>${nx.n}단계 보상</span></h3><ul><li><div><small>${nx.min ? xg(bountyReward(P.lv, nx.min)) : ''}${Object.entries(nx.items ?? {}).map(([k, n]) => rc(k, n)).join('')}${nx.tok ? `<span class="rc">레이드 토큰 ${nx.tok}</span>` : ''}</small></div></li></ul>` : ''}${T.top ? `<p><small>역대 최고 ${T.top}단계</small></p>` : ''}</div></div>`; };
/** 260 시즌 타워 칸: 이달의 조건, 최고 층, 다음 보상, 지난달 기록 */
const seasonCard = (busy: boolean) => { const T = seasonMonth(), s = seasonNow(), open = P.lv >= SEA.lv, nx = SE_REW.find(r => r.n > T.best); return `<div class="mcol"><div>${hd('season', `시즌 타워 · ${+monthKey().slice(5)}월 ${s.n}`)}<ul><li><div><b>${T.best ? `이달 최고 ${T.best}층` : '이달 첫 도전'}</b><small>${T.best ? `${Math.floor(T.sec / 60)}분 ${T.sec % 60}초<br>` : ''}</small></div><button data-a="season" class="${open && !busy ? 'hl' : ''}" ${!open || busy ? 'disabled' : ''}>${open ? '도전' : `Lv ${SEA.lv}`}</button></li></ul></div><div>${nx ? `<h3 class="hq"><span>${nx.n}층 보상</span></h3><ul><li><div><small>${Object.entries(nx.items ?? {}).map(([k, n]) => rc(k, n)).join('')}${nx.tok ? `<span class="rc">레이드 토큰 ${nx.tok}</span>` : ''}</small></div></li></ul>` : ''}${T.top ? `<p><small>역대 최고 ${T.top}층</small></p>` : ''}</div></div>`; };
/** 세 층마다 뜨는 카드 셋 */
let seSig = '';
function seasonHud() { const b = $('seCards'), L = SST.on ? SST.offer : [], g = L.length ? L.map(c => c + (SST.cards[c] ?? 0)).join() : ''; if (g !== seSig) { seSig = g; b.hidden = !g; b.innerHTML = L.map(c => { const n = SST.cards[c] ?? 0, m = seasonNow().c === c; return `<button data-a="secard" data-v="${c}" class="${m ? 'hot' : ''}"><i style="background-image:url(${skillUrl(CARDS[c].ic)})"></i><b>${CARDS[c].n}</b><small>${CARDS[c].d}</small><u>${'●'.repeat(n)}${'○'.repeat(SEA.stack - n)}${m ? ' 이달' : ''}</u></button>`; }).join('') + '<em id="seT"></em>'; if (g) A.sfx('open'); } if (g) $('seT').textContent = `${Math.ceil(Math.max(0, SST.wait))}초 뒤 ${CARDS[autoCard(SST.offer)].n}`; }
/** 보상·비용 칸: 그림 + 수 */
const rc = (id: string, n: number | string) => { const u = iconUrl(id, P.cls), nm = id === 'gold' ? '골드' : IT[id]?.n ?? ''; return `<span class="rc" title="${nm}">${u ? `<i style="background-image:url(${u})"></i>` : `${nm} `}${n.toLocaleString()}</span>`; };
const xpc = (n: number) => `<span class="rc" title="경험치"><i class="xp">EXP</i>${n.toLocaleString()}</span>`;
const sealc = (n: number | string) => `<span class="rc" title="배너 씰"><i class="bseal"></i>${n}</span>`;
const xg = (r: { xp: number; gold: number }) => xpc(r.xp) + rc('gold', r.gold);
const both = (n: number) => rc('bsw', n) + rc('bsa', n);
const rwt = (r: Reward) => `${r.xp ? xpc(G.qxp(r.xp)) : ''}${r.gold ? rc('gold', r.gold) : ''}${Object.entries(r.items || {}).map(([k, n]) => rc(k, n)).join('')}${r.gear ? `<span class="rc">${gtag(r.gear.g)} ${IT[r.gear.id].n}</span>` : ''}`;
/** 스킬 효과를 숫자로(전체 설명은 ?) */
const skShort = (s: ReturnType<typeof S.mySkills>[number]) => { const m = `${Math.round(s.mul * 100)}%`, x = `${s.dot ? ` +${Math.round(s.dot[0] * 100)}%` : ''}${s.stun ? ` · 기절 ${s.stun}초` : ''}${s.slow ? ` · 둔화 ${s.slow}초` : ''}`;
  return s.weak || s.exec || s.drain ? s.desc.replace(/공격력 (?=\d)/, '') : s.kind === 'aoe' || s.kind === 'area' ? `범위 ${m}${x}` : s.kind === 'multi' ? `적 ${s.cnt} · ${m}` : s.kind === 'melee' || s.kind === 'dash' || s.kind === 'proj' ? `피해 ${m}${x}` : s.kind === 'heal' ? `체력 ${m} 회복` : s.desc; };
const gline = (x: Gear | null) => x ? `${gtag(x.g)} ${S.gn(x)}` : '<b>없음</b>';
/** 가방 칸(v86): 누르면 아래에 설명과 단추(bagInfo). sel 은 'i:소모품' 또는 'g:보관 장비 번호' */
let bagSel = '';
const cell = (sel: string, id: string, c: string, n: string, name: string) => { const u = iconUrl(id, P.cls); return `<button data-a="bag" data-v="${sel}" title="${name}" class="${bagSel === sel ? 'on' : ''}" style="--gc:${c};${u ? `--ic:url(${u})` : `background-color:${IT[baseId(id)!].col}`}"><em>${n}</em></button>`; };
const bagInfo = () => {
  const [t, v] = [bagSel[0], bagSel.slice(2)];
  if (t === 'i' && P.inv[v] > 0) return `<ul class="pick">${row(IT[v].col, `<b>${IT[v].n}</b> ×${P.inv[v]}`, encTxt(v) || IT[v].desc!, `<button class="hl" data-a="use" data-v="${v}">사용</button>`, v)}</ul>`;
  const x = t === 'g' ? P.gear[+v] : undefined; if (!x) return '';
  return `<ul class="pick">${row(GRADE[x.g].c, `${gtag(x.g)} <b>${S.gn(x)}</b>${S.tooLow(x) ? ` <small style="display:inline;color:#ff8a7a">Lv ${x.t}부터</small>` : ''}`, `${gstat(x)} · 분해 애쉬 더스트 ${S.dustOf(x)}<br>${IT[x.id].k === 'wep' ? `${kindName(wepLook(x), CLS[P.cls].proj)} · <b>${TRAIT[traitOf(wepLook(x), CLS[P.cls].proj)].n}</b>: ${TRAIT[traitOf(wepLook(x), CLS[P.cls].proj)].d}<br>` : ''}${gearCompare(x, P[IT[x.id].k as 'wep' | 'arm' | 'ring' | 'neck'])}`, `<button class="hl" data-a="eq" data-v="${v}">장착</button><button data-a="salv" data-v="${v}">분해</button>`, x.id, GRADE[x.g].c)}</ul>`;
};
/** 장비 칸 그림 */
const slotIco = (x: Gear | null) => { const u = x && iconUrl(wepLook(x)!, P.cls); return x && u ? `<i style="background:url(${u}) center/cover;box-shadow:0 0 0 1px #000,0 0 0 2px ${GRADE[x.g].c}"></i>` : '<i class="none"></i>'; };
const X = '<button data-a="close">닫기</button>';

// 세트 효과 한 줄: 착용 중인 세트와 지금 적용되는 보너스
function encTxt(k: string) {   // 27 강화 창: 쓰면 어떻게 되는지
  const f = S.enchInfo(k); if (!f) return '';
  const nm = f.slot === 'wep' ? '무기' : '갑옷';
  if (f.e < 0) return `장착한 ${nm} 없음`;
  if (f.p === 0) return `${nm} +${f.e} · 최대 강화`;
  return `${nm} +${f.e} → +${f.e + 1}${k[0] === 'g' ? `~${Math.min(15, f.e + 3)}` : ''} · 성공 ${Math.round(f.p * 100)}%${f.fail ? ` · 실패 시 <b style="color:${f.fail === '증발' ? '#ff8080' : '#ffcf7a'}">${f.fail}</b>` : ' · 안전'}`;
}
function encLog() {   // 27 강화 기록
  if (!P.elog?.length) return '';
  const R = { ok: ['성공', '#7fd0ff'], down: ['−1', '#ffcf7a'], gone: ['증발', '#ff8080'] } as const;
  return `<p class="st">${fold('elog', `강화 기록 · 최고 +${P.maxE}`)}</p>${tipK === 'elog' ? `<p class="tip">${P.elog.slice(0, 5).map(l => `${l.b ? '보호 ' : ''}${l.n} +${l.f} <b style="color:${R[l.r][1]}">${R[l.r][0]}</b>`).join(' · ')}</p>` : ''}`;
}
function craftLine() {   // 30 제작, 71 스타라이트 스크롤
  return `${hd('craft', `스크롤 제작 · 애쉬 더스트 ${P.dust.toLocaleString()}`)}<div class="crow">${(['bsw', 'bsa', 'gsw', 'gsa'] as const).map(k => `<button data-a="craft" data-v="${k}" ${P.dust < SALV.craft[k].dust || P.gold < SALV.craft[k].gold ? 'disabled' : ''}>${ico(IT[k].col, k)}<span><b>${{ bsw: '블레스드 웨폰', bsa: '블레스드 아머', gsw: '스타라이트 웨폰', gsa: '스타라이트 아머' }[k]}</b><small>애쉬 더스트 ${SALV.craft[k].dust.toLocaleString()}</small><small>${rc('gold', SALV.craft[k].gold)}</small></span></button>`).join('')}</div>`;
}
function accLine() {   // 52 장신구 강화
  const one = (k: 'ring' | 'neck') => { const x = P[k]; if (!x) return ''; const e = x.e || 0, top = e >= ACC.max;
    return row(GRADE[x.g].c, `<b>${S.gn(x)}</b>`, top ? '최대 강화' : `→ +${e + 1} · 성공 ${Math.round(ACC.p[e] * 100)}% · 애쉬 더스트 ${ACC.dust[e].toLocaleString()} ${rc('gold', ACC.gold[e])}`, top ? '' : `<button data-a="acc" data-v="${k}" ${P.dust < ACC.dust[e] || P.gold < ACC.gold[e] ? 'disabled' : ''}>강화</button>`, x.id, GRADE[x.g].c); };
  const r = one('ring') + one('neck'); return r ? `${hd('acc', '장신구 강화')}<ul>${r}</ul>` : '';
}
function shapeLine() {   // 239 활·지팡이 모양 바꾸기
  const of = CLS[P.cls].proj as ShotOf | undefined, w = P.wep; if (!of || !w || !canShape(w.id)) return ''; const now = shotKind(wepLook(w), of);
  return `${hd('shape', of === 'arrow' ? '활 모양' : '지팡이 모양')}<ul>${SHAPES.map(s => { const k = `${w.id}~${s}`, on = shotKind(k, of) === now; return row(IT[w.id].col, `<b>${kindName(k, of)}</b>`, `${(CLS[P.cls].cd * wepTempo(k, of) / S.spd().as).toFixed(2)}초 · ${TRAIT[traitOf(k, of)].n}`, `<button data-a="shape" data-v="${s}"${on ? ' disabled' : ''}>${on ? '사용 중' : `더스트 ${S.SHAPE_DUST}`}</button>`, k); }).join('')}</ul>`;
}
function engLine() {   // 24 직업 각인
  const [n, d] = ENGRAVE_N[P.cls], c = P.wep?.c || 0;
  if (!P.wep) return '';
  if (c >= 2) return `${hd('engr', `${n} II`)}<p class="st">${ENGRAVE2_N[P.cls]}</p>`;   // 38 각인 2단계
  const E = c ? { g: ENGRAVE2.gold, id: 'bsw', n: ENGRAVE2.bsw, a: 'engr2', b: '2단계', t: `${n} · ${d}` } : { g: ENGRAVE.gold, id: 'sw', n: ENGRAVE.sw, a: 'engr', b: '각인', t: d };
  return `${hd('engr', '무기 각인')}<ul><li><div><b>${E.t}</b><small>${c ? `II · Lv ${ENGRAVE2.lv} · 무기 +${ENGRAVE2.minE}부터 ` : ''}${rc('gold', E.g)}${rc(E.id, E.n)}</small></div><button data-a="${E.a}">${E.b}</button></li></ul>`;
}
/** 282 옷장: 가졌던 장비의 모습 고르기. 인형 그림은 화면의 캐릭터를 찍은 것이라 고르면 바로 바뀜 */
function lookPanel() {
  const X = '<button class="x" data-a="close" aria-label="닫기">✕</button>', of = CLS[P.cls].proj as ShotOf | undefined;
  const part = (k: 'wep' | 'arm') => { const cur = P.look[k], L = CL.closetList(k), worn = P[k], id = baseId(cur);
    return `${hd('look' + k, `${SLOT_NAME[k]} <small>모은 모습 ${L.length} / ${CL.closetAll(k)}</small>`)}<p class="st">${worn ? `낀 장비 <b>${S.gn(worn)}</b> · 보이는 모습 <b class="lkn">${cur ? IT[id!].n : '낀 장비 그대로'}</b>` : `${SLOT_NAME[k]}를 끼면 모습을 입힐 수 있다`}</p><div class="cells lk">${L.map(x => { const u = iconUrl(x === id ? cur : x, P.cls); return `<button data-a="look" data-v="${x}" title="${IT[x].n}" class="${x === id ? 'on' : ''}" style="--gc:${x === id ? '#ffd27a' : '#6d5632'};${u ? `--ic:url(${u})` : `background-color:${IT[x].col}`}"></button>`; }).join('')}</div>${k === 'wep' && of && id && canShape(id) ? `<div class="lks">${SHAPES.map(s => { const v = `${id}~${s}`; return `<button data-a="look" data-v="${v}" class="${cur === v || !cur.includes('~') && shotKind(v, of) === shotKind(id, of) ? 'on' : ''}">${kindName(v, of)}</button>`; }).join('')}</div>` : ''}${cur ? `<button data-a="lookoff" data-v="${k}">낀 장비 그대로 보이기</button>` : ''}`; };
  return `<div class="ph"><h2>가방</h2>${X}</div>${invTabs()}<div class="lkw"><i class="doll" style="background-image:url(${dollUrl || portrait(P.cls, lookId(P.cls, P.sex))})"></i><div><p>센 장비를 낀 채 마음에 드는 모습으로 보인다. ${qm('look')}</p><small>능력치·강화 빛·세트 효과는 낀 장비 그대로</small>${Q3D ? '<button data-a="photo">사진 찍기</button>' : ''}</div></div>${tip('look')}${Q3D ? titlePart() : ''}${part('wep')}${part('arm')}`;
}
/** 294 칭호 꾸미기: 얻은 칭호를 골라 머리 위에. 아직 못 얻은 것은 흐리게, 필요한 업적 수와 함께 */
function titlePart() {
  const n = P.ach.length, on = CL.titleOn();
  return `${hd('ttl', `칭호 <small>${ACH_TIER.filter(t => n >= t.c).length} / ${ACH_TIER.length}</small>`)}<div class="tts">${[...ACH_TIER.filter(t => n >= t.c).reverse(), ...ACH_TIER.filter(t => n < t.c)].map(t => { const ok = n >= t.c; return `<button data-a="ttl" data-v="${t.c}" class="${on === t.c ? 'on' : ''}" ${ok ? '' : 'disabled'}>${titlePlate(t.c).svg}<small>${on === t.c ? '달고 있음 · 누르면 뗌' : ok ? '달기' : `업적 ${n} / ${t.c}`}</small></button>`; }).join('')}</div>`;
}
const invTabs = () => `<div class="tabs"><button data-a="tab" data-v="" class="${tab === 'soul' || tab === 'look' ? '' : 'on'}">가방</button><button data-a="tab" data-v="look" class="${tab === 'look' ? 'on' : ''}">옷장</button><button data-a="tab" data-v="soul" class="${tab === 'soul' ? 'on' : ''}">스피릿 스톤 ${SOUL_KS.some(SO.canGrow) ? '<em>!</em>' : ''}</button></div>`;
let bandSel: MercId = 'dorgan';
const EM_SVG = ['M12 2c1 5 6 7 6 13a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 3 3 5 2-3 2-7 1-11z', 'M3 8l4 4 5-8 5 8 4-4-2 11H5z', 'M11 2h2v12h4v2h-4v4h2v2H9v-2h2v-4H7v-2h4z', 'M15 3a9 9 0 1 0 5 13A8 8 0 0 1 15 3z', 'M5 9l5-6 1 3 6-2-3 3c3 2 4 5 3 8-1 4-5 6-10 6 3-1 5-2 6-4-3 1-5 0-6-2l3-1c1 0 2-1 1-2-1-2-3-2-6-3zM17 9l4-1-2 3 2 2-4 1z'];
/** 182 일곱 봉인의 지하묘지: 봉인 일곱과 상인 */
function tombCard(busy: boolean) {
  TO.tombSync(); const T = P.tomb, open = TO.tombOpen(), n = litN(T), d = TO.tombDays(), c = P.inv.ocoin || 0, low = P.lv < TB.lv, inn = TO.TM.on, hex = (v: number) => '#' + v.toString(16).padStart(6, '0');
  return `<div class="tomb"><div class="tbh"><div><h3 class="hq"><span>세븐 카타콤</span>${qm('tomb')}</h3><em class="tbs${open ? ' op' : ''}">${low ? `Lv ${TB.lv}부터` : open ? `열림 · ${d}일 남음${n === 7 && !T.boss ? ' · 오르벤 등장' : ''}` : `${d}일 뒤 열림`}</em></div>
  <button data-a="tgo" class="${open && !busy && !inn && !low ? 'hl' : ''}" ${!open || busy || inn || low ? 'disabled' : ''}>${inn ? '묘지 안' : '입장'}</button></div>${tip('tomb')}
  <div class="seals">${SEALS.map((s, i) => { const k = Math.min(1, T.st[i] / TB.need), lit = sealLit(T, i); return `<button data-a="tpick" data-v="${i}" class="seal${lit ? ' lit' : ''}${T.pick === i && !lit ? ' pk' : ''}" style="--c:${hex(s.c)};--k:${k * 360}deg"><i><b>${s.n}</b></i><small>${lit ? s.room : `${T.st[i]}/${TB.need}`}</small></button>`; }).join('')}</div>
  <h4>머천트 네브 ${rc('ocoin', c)}${inn ? '' : '<small>묘지 안에서만</small>'}</h4>
  <div class="tshop">${TSHOP.map((s, i) => { const id = s.id === 'seal' ? 'dkey' : s.id, nm = s.id === 'seal' ? '배너 씰' : IT[id].n; return `<button data-a="tbuy" data-v="${i}" class="${TO.shopOk(i) ? 'hl' : ''}" ${TO.shopOk(i) ? '' : 'disabled'}>${s.id === 'seal' ? '<i class="bseal"></i>' : ico(IT[id].col, id)}<span><b>${nm} ${s.n}</b><small>${rc('ocoin', s.c)}${T.buy[i]}/${s.max}</small></span></button>`; }).join('')}</div></div>`;
}
function siegeCard(busy: boolean) {   // 181 공성전
  const k = AR.siegeNow(), mine = AR.siegeMine(), r = bountyReward(P.lv, SG.min), low = P.lv < SG.lv;
  return `<div class="bmis smis"><div><b>공성전 · 로웬 캐슬</b>${qm('siege')}<small>${low ? `Lv ${SG.lv}부터` : `Lv ${P.lv} · ${(k === 'def' ? SG.defTime : SG.time) / 60}분${P.siege.best ? ` · 최고 ${Math.floor(P.siege.best / 60)}분 ${P.siege.best % 60}초` : ''}`}</small><small>${k === 'done' ? '이번 주 보상 받음' : `주 1번 ${sealc(SG.seal)}${rc('sshard', SG.shard)}${both(SG.bs)}${xg(r)}`}</small>${tip('siege')}</div><span>${mine ? `<button data-a="stax" class="${AR.taxReady() ? 'hl' : ''}" ${AR.taxReady() ? '' : 'disabled'}>${AR.taxReady() ? `세금 상자 ${AR.taxGold().toLocaleString()}` : '세금 받음'}</button>` : ''}<button data-a="sgo" class="${!busy && k !== 'done' && !low ? 'hl' : ''}" ${busy || low ? 'disabled' : ''}>${k === 'def' ? '방어전' : k === 'done' ? '연습' : '공성'}</button></span></div>`;
}
function bandTab() {   // 179 용병단
  const B = P.band, busy = AR.AR.mode !== '', done = AR.bandDone(), rw = bountyReward(P.lv, BAND.min);
  if (P.lv < BAND.lv) return `${hd('band', `용병단 · Lv ${BAND.lv}부터`)}`;
  const S = mercOf(bandSel), g = BD.gradeOf(bandSel);
  return `<p class="st">배너 씰 ${sealc(B.seal)}임무 성공 ${B.win}번 ${qm('band')}</p>${tip('band')}
  <div class="bmis"><div><b>깃발 임무</b>${qm('bandm')}<small>Lv ${P.lv} · ${BAND.time / 60}분</small><small>${done ? '오늘 보상 받음' : `하루 1번 ${sealc(BAND.reward)}${xg(rw)}`}</small>${tip('bandm')}</div><button data-a="bgo" class="${!busy && B.p.length ? 'hl' : ''}" ${busy || !B.p.length ? 'disabled' : ''}>출정 (${B.p.length}명)</button></div>
  ${(() => { const has = P.inv[VG.token] || 0, vd = AR.vargosDone(), op = AR.vargosOpen(), vr = bountyReward(P.lv, VG.min); return `<div class="bmis vmis"><div><b>마운틴 드래곤 바르고스</b>${qm('vargos')}<small>Lv ${P.lv} · ${VG.time / 60}분 · ${rc(VG.token, has)}${P.vargos.n ? `격파 ${P.vargos.n}번 · 최고 ${Math.floor(P.vargos.best / 60)}:${String(P.vargos.best % 60).padStart(2, '0')}` : ''}</small><small>${vd ? '이번 주 보상 받음' : `주 1번 ${sealc(VG.seal)}${rc('sshard', VG.shard)}${both(VG.bs)}${xg(vr)}`}</small>${tip('vargos')}</div><button data-a="vgo" class="${!busy && op && !vd ? 'hl' : ''}" ${busy || !op ? 'disabled' : ''}>${vd ? '연습' : has ? '도전' : '스케일 필요'}</button></div>`; })()}
  ${siegeCard(busy)}
  <div class="mercs">${MERCS.map(m => { const j = BD.joined(m.id), on = B.p.includes(m.id), gr = BD.gradeOf(m.id), c = BD.upCost(m.id);
    return `<div class="merc ${on ? 'on' : ''} ${j ? '' : 'raw'}" style="--sc:${m.c}"><i data-a="bsel" data-v="${m.id}" style="background-image:url(${mercUrl(m.id)})"></i><b>${m.n} <small>${m.job}</small></b><u>${[1, 2, 3, 4, 5].map(i => `<s class="${j && i <= gr ? 'f' : ''}"></s>`).join('')}</u>
    <p>${j ? `<b>${m.sk}</b>${qm('merc:' + m.id)}${c ? `<small>승급 ${sealc(c.seal)}${rc('gold', Math.ceil(c.gold))}</small>` : ''}` : `임무 ${B.win}/${m.win}번 뒤 합류`}</p>${tip('merc:' + m.id)}<div>${j ? `<button data-a="bpick" data-v="${m.id}" ${busy ? 'disabled' : ''}>${on ? '쉬게 하기' : '데려가기'}</button><button data-a="bup" data-v="${m.id}" class="${BD.canUp(m.id) ? 'hl' : ''}" ${BD.canUp(m.id) ? '' : 'disabled'}>${c ? '승급' : '최고 등급'}</button>` : ''}</div></div>`; }).join('')}</div>
  <h3>깃발</h3><div class="bandtop"><svg viewBox="0 0 48 64" class="bflag"><path d="M4 2h40v52l-10-6-10 12-10-12-10 6z" fill="#${DYES[B.dye][1].toString(16).padStart(6, '0')}" stroke="#${DYES[B.dye][2].toString(16).padStart(6, '0')}" stroke-width="2"/><path d="${EM_SVG[B.em]}" transform="translate(9 11) scale(1.25)" fill="#${DYES[B.dye][2].toString(16).padStart(6, '0')}"/></svg>
  <div><span>${EMBLEMS.map((n, i) => `<button data-a="bem" data-v="${i}" class="${B.em === i ? 'on' : ''}" ${i === 4 && !P.vargos.n ? 'disabled title="바르고스를 이기면 열림"' : ''}>${n}</button>`).join('')}</span><span>${DYES.map((d, i) => `<button data-a="bdye" data-v="${i}" class="${B.dye === i ? 'on' : ''}">${d[0]}</button>`).join('')}</span></div></div>
  <p class="st">${fold('story', '단원 이야기')}</p>${tipK !== 'story' ? '' : `<div class="tabs">${MERCS.map(m => `<button data-a="bsel" data-v="${m.id}" class="${m.id === bandSel ? 'on' : ''}">${m.n}</button>`).join('')}</div><ol class="mstory">${S.story.map((t, i) => BD.joined(bandSel) && i < g ? `<li>${t}</li>` : `<li class="lock">${BD.joined(bandSel) ? `${i + 1}등급에 열림` : '아직 만나지 못했다'}</li>`).join('')}</ol>`}`;
}
function soulPanel() {   // 178 스피릿 스톤
  const s = P.soul, sh = P.inv.sshard || 0;
  return `<div class="ph"><h2>가방</h2>${X}</div>${invTabs()}<p class="st">${rc('sshard', sh)}${rc('gold', P.gold)}${qm('soul')}</p>${tip('soul')}
    <div class="souls">${SOUL_KS.map(k => { const l = s.lv[k], K = SOUL[k], on = s.on === k, max = l >= SOUL.max, need = !max && (sh < SOUL.cost[l] || P.gold < SOUL.gold[l] || P.lv < SOUL.lv);
      return `<div class="soul${on ? ' on' : ''}${l ? '' : ' raw'}" style="--sc:${K.css}"><i style="background-image:url(${iconUrl(`soul${k}${soulStage(l)}`)})"></i><div><b>${K.n}</b> <small>${l ? `${l}단계` : K.what}${on ? ' · 깃듦' : ''}</small><u>${Array.from({ length: SOUL.max }, (_, i) => `<s class="${i < l ? 'on' : ''}"></s>`).join('')}</u>
      <p>${l ? soulText(k, l) : ''}${max ? '' : `${l ? '<br>' : ''}<small>→ ${soulText(k, l + 1)}</small>`}</p>${max ? '<p><small>최고 단계</small></p>' : `<p>${rc('sshard', `${sh}/${SOUL.cost[l]}`)}${rc('gold', SOUL.gold[l])}<small>성공 ${Math.round(soulP(l, s.f[k]) * 100)}%${P.lv < SOUL.lv ? ` · Lv ${SOUL.lv}부터` : ''}</small></p>`}
      <span>${max ? '' : `<button data-a="soulg" data-v="${k}" ${need ? 'disabled' : 'class="hl"'}>${l ? '키우기' : '빚기'}</button>`}<button data-a="souls" data-v="${k}" ${l ? '' : 'disabled'}>${on ? '거두기' : '깃들이기'}</button></span></div></div>`; }).join('')}</div>`;
}
function setLine() {
  const n = S.setCount(), fx = (b: { atk?: number; def?: number; hp?: number }) => [b.atk && `공격 +${b.atk}`, b.def && `방어 +${b.def}`, b.hp && `체력 +${b.hp}`].filter(Boolean).join(' ');
  const rows = SETS.filter(s => n[s.id] > 0).map(s => { const c = n[s.id], on = c >= 4 ? s.b4 : c >= 2 ? s.b2 : null; return `<span class="${on ? 'on' : ''}"><b>${s.n} ${c}/4</b> ${on ? fx(on) : `2개면 ${fx(s.b2)}`}</span>`; });
  return `<p class="setl">${rows.join('') || '<span>세트 없음</span>'}${qm('set')}</p>${tip('set')}`;
}
/** 87 안내 창 탭: 기본 · 콘텐츠(어디서·몇 레벨부터) · 지역(장별 레벨·보스, 지금 위치 표시) */
const helpTabs = () => `<div class="tabs">${[['', '기본'], ['cont', '콘텐츠'], ['zone', '지역']].map(([v, n]) => `<button data-a="tab" data-v="${v}" class="${tab === v ? 'on' : ''}">${n}</button>`).join('')}</div>`;
/** 202 이름만 늘어놓고, 누른 것만 바로 아래에 펼침 */
const helpList = (ks: string[]) => `<div class="hlp">${ks.map(k => { const t = TIPS[k]; return `<button class="${tipK === k ? 'on' : ''}${P.lv < (t.lv || 0) ? ' low' : ''}" data-a="tip" data-v="${k}">${t.n}${t.lv ? `<small>Lv ${t.lv}</small>` : ''}</button>${tipK === k ? `<p class="tip">${t.at ? `<b>${t.at}</b><br>` : ''}${tipText(k)}</p>` : ''}`; }).join('')}</div>`;
const helpZones = () => `<ul class="help">${G.dexChapters().map(({ b, keys }) => {
  const zs = [...new Set(keys.map(k => MD[k].z!))], here = zs.includes(P.zone), lo = Math.min(...keys.map(k => MD[k].lv));
  return `<li${here ? ' style="color:var(--gold)"' : ''}><b>${zs.map(z => ZN[z]).join(' · ')}</b> Lv ${lo}~${MD[b].lv} · 보스 ${MD[b].n}${here ? ' · 지금 여기' : ''}</li>`; }).join('')}</ul>`;
/** 228 사냥터를 대표하는 몬스터: 그곳에서 레벨이 가장 높은 것(보스 빼고) */
const zoneMob = (z: number) => Object.keys(MD).filter(k => MD[k].z === z && !MD[k].boss).sort((a, b) => MD[b].lv - MD[a].lv)[0];
/** 05 동료 칸(스킬 창 아래) */
function petCard() {
  const lv = P.pet.lv, top = lv >= petTop(P.lv), c = petCost(lv), grow = lv === PET.max && P.lv < PET.growLv ? ` · Lv ${PET.growLv}에 2단계 성장` : '';
  if (lv < 1) return `${hd('pet', '동료')}<ul>${picRow(lookUrl('pet_1'), '<b>리틀 엠버 울프</b>', `Lv ${PET.joinLv}부터`, '', true)}</ul>`;
  const L = PE.PETS, own = P.pet.own, nx = L.find(d => !own.includes(d.id)), D = PE.petDef(), dmg = (l: number) => Math.round(petMul(l) * D.dmg * 100), pic = (d: typeof D) => lookUrl(d.id === 'wolf' ? lv > PET.max ? 'pet_2' : 'pet_1' : 'pet_' + d.id), nm = (d: typeof D) => d.id === 'wolf' && lv <= PET.max ? '리틀 엠버 울프' : d.n;
  return `${hd('pet', '동료')}<ul>${picRow(pic(D), `<b>${nm(D)}</b> ${lv}단계`, `피해 ${dmg(lv)}%${top ? '' : ` → ${dmg(lv + 1)}%`} · 줍기 ${petPick(lv)}칸${top ? (grow || ' · 최고 단계') : ''}`,
    `${top ? '' : `<button data-a="petUp" ${P.gold < c ? 'disabled' : ''}>${lv === PET.max ? '성장' : '강화'} ${c.toLocaleString()}G</button>`}<button data-a="petTog">${P.pet.on ? '쉬게 하기' : '부르기'}</button>${Q3D ? `<button data-a="dxp" data-v="${D.id}">보기</button>` : ''}`)}${L.filter(d => d !== D && (own.includes(d.id) || d === nx)).map(d => { const has = own.includes(d.id), low = P.lv < d.lv && !has, g = has ? 0 : PE.petPrice(d); return picRow(pic(d), `<b>${nm(d)}</b>`, `${d.d}${low ? ` · Lv ${d.lv}부터` : ''}`, has ? `<button data-a="petSet" data-v="${d.id}">함께하기</button>` : low ? '' : `<button data-a="petBuy" data-v="${d.id}" class="${P.gold >= g ? 'hl' : ''}" ${P.gold < g ? 'disabled' : ''}>${g.toLocaleString()}G</button>`, low); }).join('')}</ul>`;
}
/** 248 스티드 칸(스킬 창, 동료 아래): 가진 것과 다음 것 하나 */
function steedCard() {
  const own = P.steed.own, nx = STEEDS.find(s => !own.includes(s.id)), L = STEEDS.filter(s => own.includes(s.id) || s === nx);
  return `${hd('steed', '스티드')}<ul>${L.map(s => { const has = own.includes(s.id), cur = has && P.steed.cur === s.id && P.steed.on, c = SE.steedCost(s), low = P.lv < s.lv; return picRow(lookUrl('steed_' + s.id), `<b>${s.n}</b>${cur ? ' <em class="at">함께</em>' : ''}`, `${s.d} · 이동 +${Math.round(s.mv * 100)}%${low ? ` · Lv ${s.lv}부터` : ''}`, has ? `<button data-a="steedSet" data-v="${s.id}">${cur ? '쉬게 하기' : '부르기'}</button>` : low ? '' : `<button data-a="steedBuy" data-v="${s.id}" class="${P.gold >= c ? 'hl' : ''}" ${P.gold < c ? 'disabled' : ''}>${c.toLocaleString()}G</button>`, low); }).join('')}</ul>`;
}
/** 72 마법인형 칸(스킬 창, 동료 아래) */
function dollCard() {
  const pc = (v: number) => `${+(v * 100).toFixed(1)}%`, eff = (d: typeof DOLLS[number], l: number, up: boolean) => [['공격', d.atk], ['방어', d.def], ['체력', d.hp]].filter(([, v]) => v).map(([n, v]) => `${n} +${pc(+v! * l)}${up ? ` → ${pc(+v! * (l + 1))}` : ''}`).join(' · ');
  return `${hd('doll', '마법인형')}<ul>${DOLLS.map((d, i) => { const l = P.doll.lv[d.id] || 0, top = l >= DOLL.max, c = dollCost(i, l), lock = P.lv < d.lv, cur = P.doll.cur === d.id;
    return picRow(lookUrl('doll_' + d.id), `<b>${d.n}</b> ${l ? `${l}단계${cur ? ' · 함께' : ''}` : ''}`, lock ? `Lv ${d.lv}부터` : l ? `${eff(d, l, !top)}${top ? ' · 최고 단계' : ''}` : eff(d, 1, false),
      lock ? '' : `${top ? '' : `<button data-a="dollUp" data-v="${d.id}" ${P.gold < c ? 'disabled' : ''}>${l ? '강화' : '얻기'} ${c.toLocaleString()}G</button>`}${l ? `<button data-a="dollSet" data-v="${d.id}">${cur ? '넣어 두기' : '데리고 다니기'}</button>` : ''}`, !l); }).join('')}</ul>`;
}
/** 73 변신 칸(스킬 창, 마법인형 아래) */
function formCard() {
  const on = (P.bufs.form || 0) > 0, pc = (v: number) => v === 1 ? '' : `${v > 1 ? '+' : '−'}${Math.round(Math.abs(v - 1) * 100)}%`;
  const eff = (f: ReturnType<typeof S.formList>[number]) => [['이동', f.mv], ['공속', f.as], ['공격', f.atk], ['방어', f.def], ['체력', f.hp]].filter(([, v]) => v !== 1).map(([n, v]) => `<span style="white-space:nowrap">${n} ${pc(v as number)}</span>`).join(' ');
  return `${hd('form', `변신 ${rc('poly', P.inv.poly || 0)}${on ? `남은 ${Math.ceil(P.bufs.form / 60)}분 <button data-a="unform">풀기</button>` : ''}`)}<ul>${S.formList().map(f => { const lock = P.lv < f.lv, cur = S.curForm()?.id === f.id;
    return picRow(lookUrl('form_' + f.id + lookId(P.cls, P.sex).slice(P.cls.length)) || lookUrl('form_' + f.id) /* 235 고른 성별의 그림 */, `<b>${f.n}</b>${cur ? ' · 변신 중' : ''}`, lock ? `Lv ${f.lv}부터` : eff(f), lock || cur ? '' : `<button data-a="form" data-v="${f.id}" ${!on && !(P.inv.poly > 0) ? 'disabled' : ''}>${on ? '바꾸기' : '변신'}</button>`, lock); }).join('')}</ul>${P.lv >= 340 ? `<h3>변신 전용 스킬 <small>변신 중에만, 단추 하나로</small></h3><ul>${FORM_SK.filter(x => x.cls === P.cls).map(x => picRow(formUrl(formSet350(x.lv), P.cls), `<b>${x.n}</b>`, `${P.lv < x.lv ? `Lv ${x.lv}부터 · ` : ''}${x.d}. 공격력 ${Math.round(x.mul * 100)}% · ${x.cd}초`, '', P.lv < x.lv)).join('')}${P.lv >= 350 ? `<li><div><b>자동으로 쓰기</b><small>보스이거나 적이 둘 이상일 때</small></div><button data-a="skauto" data-v="form">${P.skOff.includes('form') ? '켜기' : '끄기'}</button></li>` : ''}</ul>` : ''}`;
}
const formSet350 = (lv: number) => [...FORM_SET[P.cls]].reverse().find(([l]) => l <= lv)![1];
/** 11 보스 등장·토벌·정예 띠, 검은 막, 흔들림, 보스전 곡 */
let bossT = 0, lboxT = 0;
function banner(name: string, sub: string, kind: '' | 'kill' | 'elite', sec: number) {
  const el = $('bossB'); el.className = 'bossB on ' + kind; $('bossN').textContent = name; fitN(el, name, .07); $('bossS').textContent = sub; clearTimeout(bossT); bossT = window.setTimeout(() => el.classList.remove('on'), sec * 1000);
}
let end2Q = false, end3Q = false, end4Q = false, end5Q = false, end6Q = false, end7Q = false, end8Q = false, end9Q = false;   // 25 2부 엔딩 창 예약(오르덴 처치 뒤, 다시 접속해도)
function show(dt: number) {
  if (P.end5 === 1 && !end5Q) { end5Q = true; window.setTimeout(() => { if (panel.hidden) openPanel('end5'); else queue.push('end5'); }, END5.delay * 1000); }
  if (P.end6 === 1 && !end6Q) { end6Q = true; window.setTimeout(() => { if (panel.hidden) openPanel('end6'); else queue.push('end6'); }, END6.delay * 1000); }
  if (P.end7 === 1 && !end7Q) { end7Q = true; window.setTimeout(() => { if (panel.hidden) openPanel('end7'); else queue.push('end7'); }, END7.delay * 1000); }
  if (P.end9 === 1 && !end9Q) { end9Q = true; window.setTimeout(() => { if (panel.hidden) openPanel('end9'); else queue.push('end9'); }, END9.delay * 1000); }
  if (P.end8 === 1 && !end8Q) { end8Q = true; window.setTimeout(() => { if (panel.hidden) openPanel('end8'); else queue.push('end8'); }, END8.delay * 1000); }
  if (P.end4 === 1 && !end4Q) { end4Q = true; window.setTimeout(() => { if (panel.hidden) openPanel('end4'); else queue.push('end4'); }, END4.delay * 1000); }
  if (P.end3 === 1 && !end3Q) { end3Q = true; window.setTimeout(() => { if (panel.hidden) openPanel('end3'); else queue.push('end3'); }, END3.delay * 1000); }
  if (P.end2 === 1 && !end2Q) { end2Q = true; window.setTimeout(() => { if (panel.hidden) openPanel('end2'); else queue.push('end2'); }, END2.delay * 1000); }
  for (const e of showTick(dt)) {
    const low = !!P.opt.lowFx;
    if (e.k === 'boss') {
      banner(e.m.d.n, ZN[Math.max(0, P.zone)] || '', '', 2.5); A.setBoss(true); A.sfx('roar', 0, e.m.key);
      if (!low) { $('lbox').classList.add('on'); clearTimeout(lboxT); lboxT = window.setTimeout(() => $('lbox').classList.remove('on'), 1500); scene.shake = Math.max(scene.shake, 8); }
    } else if (e.k === 'kill') { banner(e.m.d.n, '토 벌', 'kill', 2); A.setBoss(false); A.sfx('win'); }
    else if (e.k === 'end') A.setBoss(false);
    else if (e.k === 'elite') banner('엘리트 출현', e.m.d.n, 'elite', 1.5);
  }
}
/** 236 도감의 레전드 탭: 다음까지 남은 기척, 단계 보상, 21종 */
/** 240 변신 도감: 네 직업의 묶음과 받을 것. 한 줄을 누르면 돌려 보는 창 */
function formDexHtml() {
  const R = P.fdx, w = fdCount(R, P.lgd), st = FD_STEP[R.g], bn = (r: { atk?: number; def?: number; hp?: number }) => [r.atk && `공격 +${Math.round(r.atk * 100)}%`, r.def && `방어 +${Math.round(r.def * 100)}%`, r.hp && `체력 +${Math.round(r.hp * 100)}%`].filter(Boolean).join(' ');
  return `${hd('fdx', `변신 도감 ${w}/${FD_LIST.length}`)}${st ? `<ul><li><div><b>${st[0]}종 등록</b> <small style="display:inline">${Math.min(w, st[0])}/${st[0]}</small><small>${rc('bsw', st[1])}${rc('bsa', st[1])}${rc('poly', st[2])}</small></div>${FDG.fdStepCan() ? '<button data-a="fdg">받기</button>' : ''}</li></ul>` : ''}
    ${(Object.keys(FORM_SET) as ClsId[]).map(c => { const L = FD_LIST.filter(x => x.cls === c), done = R.c.includes(c); return `<h3>${CLS[c].n} ${fdCount(R, P.lgd, c)}/${L.length} <small>${bn(FD_SET[c])}${done ? ' 받음' : ''}</small></h3><ul>${FDG.fdSetCan(c) ? `<li><div><b>${CLS[c].n}의 모습을 모두 모음</b><small>${bn(FD_SET[c])}</small></div><button data-a="fdc" data-v="${c}">받기</button></li>` : ''}${L.map(x => { const has = fdHas(R, P.lgd, x.id); return picRow(formUrl(x.id, c), `<b>${x.f.n}</b> <small style="display:inline">Lv ${x.lv}</small>`, has ? '등록됨' : c === P.cls ? '한 번 변신하면 등록' : `레전드 「${LG_BY['lg_' + x.id].n}」 격파`, `<button data-a="fdv" data-v="${FD_LIST.indexOf(x)}">보기</button>`, !has); }).join('')}</ul>`; }).join('')}`;
}
const formUrl = (id: string, cls: string, sex: string = P.sex) => lookUrl('form_' + id + lookId(cls, sex).slice(cls.length)) || lookUrl('form_' + id);
function legendHtml() {
  const R = P.lgd, w = legendWon(R), st = LG_STEP[R.s], rw = (n: number) => rc('bsw', n) + rc('bsa', n);
  return `${hd('lgd', `레전드 ${w}/${LEGENDS.length}`)}<ul>${picRow(lookUrl('legend_' + (LEGENDS.find(l => !R.n[l.id] && l.lv <= P.lv) ?? LEGENDS[0]).id), R.off ? '<b>만나지 않음</b>' : `<b>기척 ${Math.floor(LGG.legendNear() * 100)}%</b>`, P.lv < LEGENDS[0].lv ? `Lv ${LEGENDS[0].lv}부터` : '가득 차면 나타남', `<button data-a="lgoff">${R.off ? '켜기' : '끄기'}</button>`)}
    ${st ? `<li><div><b>${st[0]}종 격파</b> <small style="display:inline">${Math.min(w, st[0])}/${st[0]}</small><small>${rw(st[1])}</small></div>${LGG.legendStep() ? '<button data-a="lgst">받기</button>' : ''}</li>` : ''}</ul>
    <ul>${LEGENDS.map(l => { const n = R.n[l.id] || 0; return picRow(lookUrl('legend_' + l.id), `<b>${n || l.lv <= P.lv ? l.n : '???'}</b> <small style="display:inline">Lv ${l.lv}부터</small>`, n ? `격파 ${n.toLocaleString()}` : l.lv <= P.lv ? '아직 못 만남' : '', '', n ? false : l.lv <= P.lv ? true : 'hid'); }).join('')}</ul>`;
}
/** 197 연속 처치 숫자: 가운데 아래. 바뀔 때만 글자를 고치고, 잡을 때 한 번 톡 커짐(연출 줄이기면 숫자만) */
let stN = 0, stBar = 0;
function streakHud(dt: number) {
  streakTick(dt, !!P.tgt && !P.tgt.dead && !!P.tgt.d.boss, P.dead > 0); if (!ST.n && !stN) return;
  const el = $('streak'), on = ST.n >= STREAK.show; if (on && ((stBar -= dt) <= 0 || ST.n !== stN)) { stBar = .1; $('stT').style.transform = `scaleX(${Math.max(0, ST.t / STREAK.win).toFixed(3)})`; }
  if (ST.n === stN) return; stN = ST.n; el.classList.toggle('on', on); if (!on) return;   // 끝나면 마지막 숫자 그대로 흐려짐
  const k = flameOf(ST.n), F = FLAMES[k - 1]; $('stN').textContent = String(ST.n); $('stL').textContent = F ? `연속 처치 · ${F.n}` : '연속 처치'; el.style.setProperty('--k', F?.c ?? '#e8dcc0'); el.dataset.k = String(k);
  if (!P.opt.lowFx) $('stN').animate([{ transform: `scale(${ST.up ? 1.7 : 1.12 + .04 * k})` }, { transform: 'none' }], { duration: ST.up ? 420 : 200, easing: 'ease-out' });
}
function renderPanel() {
  let h = '';
  if (pmode === 'end2') {   // 25 2부 엔딩
    P.end2 = 2; S.save();
    h = `<div class="ph"><h2>2부 「왕관 너머」 — 끝</h2>${X}</div><div class="story">
      <p>오리진 킹 오르덴이 재로 무너지자, 잿빛 하늘이 처음으로 갈라졌다.</p>
      <p>아우렐이 쓰던 왕관도, 녹스가 삼킨 별빛도, 엘리온이 지키던 신전도 — 모두 이 제단에서 시작된 하나의 저주였다.</p>
      <p>왕관은 이제 누구의 머리에도 오르지 않는다. 재가 내려앉은 땅 위로 첫 새싹이 고개를 든다.</p>
      <p>그러나 갈라진 하늘 너머, 아무도 건너 보지 못한 바다 저편에서 낯선 종소리가 울린다…</p>
      <p class="st" style="color:#ffd27a">2부 완료 보상: ${END2.gold.toLocaleString()} 골드 · 블레스드 웨폰 스크롤 ${END2.bsw} · 블레스드 아머 스크롤 ${END2.bsa}</p>
      <p><small>3부 「침묵의 바다」: 오르덴 공터 동쪽 포털 "코랄 베이로"(Lv 100)에서 이어집니다.</small></p></div>
      <button class="go" data-a="close">계속</button>`;
  }
  if (pmode === 'end9') {   // 253 7부 엔딩
    P.end9 = 2; S.save();
    h = `<div class="ph"><h2>7부 「밤」 — 끝</h2>${X}</div><div class="story">
      <p>에온 키퍼 크로노바스가 초침을 놓자, 멈춰 있던 시계가 네 번째 시각을 울렸다. 갈대밭 끝이 붉어지더니, 해가 떠올랐다.</p>
      <p>해를 가린 자르베스도, 빛을 나눈 바젤라스도, 별을 모은 오르디온도 — 모두 왕관이 다시 태어날 아침이 두려워 밤을 붙잡고 있었다.</p>
      <p>아침이 왔지만 왕관은 만들어지지 않았다. 아무도 그것을 원하지 않았기 때문이다.</p>
      <p>이벤은 언니의 등불을 껐다. 그리고 웃으며 말했다. “이제 밤에만 켜면 되겠다.”</p>
      <p class="st" style="color:#ffe0a8">7부 완료 보상: ${END9.gold.toLocaleString()} 골드 · 블레스드 웨폰 스크롤 ${END9.bsw} · 블레스드 아머 스크롤 ${END9.bsa}</p>
      <p><small>지난 이야기는 미션 창 아래 「7부 이야기 다시 보기」에서 볼 수 있어요.</small></p></div>
      <button class="go" data-a="close">계속</button>`;
  }
  if (pmode === 'end8') {   // 122 6부 엔딩
    P.end8 = 2; S.save();
    h = `<div class="ph"><h2>6부 「바람」 — 끝</h2>${X}</div><div class="story">
      <p>헤븐 브레스 아르벤이 마지막 바람이 되어 흩어지자, 왕좌 위로 구름 한 점 없는 하늘이 열렸다.</p>
      <p>에일의 날개도, 테스라의 폭풍도, 우르바의 천둥도 — 모두 이 하늘이 처음 숨을 쉰 날부터 불던 바람이었다.</p>
      <p>씨앗은 숲이 되었고, 숲 위로 바람이 지나간다. 이제 그 바람은 누구의 것도 아니다.</p>
      <p class="st" style="color:#e0eef8">6부 완료 보상: ${END8.gold.toLocaleString()} 골드 · 블레스드 웨폰 스크롤 ${END8.bsw} · 블레스드 아머 스크롤 ${END8.bsa}</p>
      <p><small>7부 「밤」이 이어집니다. 아르벤의 왕좌 동쪽 포털에서 선셋 필드로 갈 수 있어요.</small></p></div>
      <button class="go" data-a="close">계속</button>`;
  }
  if (pmode === 'end7') {   // 90 5부 엔딩
    P.end7 = 2; S.save();
    h = `<div class="ph"><h2>5부 「뿌리」 — 끝</h2>${X}</div><div class="story">
      <p>시드 킹 오르윈이 씨앗 속으로 잠들자, 제단 위에서 처음 보는 잎 하나가 하늘을 향해 펼쳐졌다.</p>
      <p>카이렌의 왕관도, 베이라의 뿌리도 — 모두 이 씨앗 하나가 땅에 묻힌 날부터 시작된 이야기였다.</p>
      <p>재는 거름이 되고, 잿빛 땅은 숲이 된다. 이제 누구도 왕관을 쓰지 않아도 된다.</p>
      <p class="st" style="color:#d8f0c8">5부 완료 보상: ${END7.gold.toLocaleString()} 골드 · 블레스드 웨폰 스크롤 ${END7.bsw} · 블레스드 아머 스크롤 ${END7.bsa}</p>
      <p><small>6부 「바람」이 이어집니다. Lv 200부터 오르윈 공터 동쪽 포털로 윈드 하이랜드에 갈 수 있어요.</small></p></div>
      <button class="go" data-a="close">계속</button>`;
  }
  if (pmode === 'end6') {   // 76 4부 2막 엔딩
    P.end6 = 2; S.save();
    h = `<div class="ph"><h2>4부 「먼 땅」 — 끝</h2>${X}</div><div class="story">
      <p>퍼스트 킹 카이렌이 재로 흩어지자, 무덤 위에 놓인 잿빛 왕관이 마지막 빛을 잃었다.</p>
      <p>모르반이 쓰던 왕관도, 아우렐과 솔렌이 지키던 왕좌도, 노에라가 엮은 고리도 — 모두 이 들판에서 처음 만든 한 왕관을 흉내 낸 것이었다.</p>
      <p>이제 왕관은 아무도 부르지 않는다. 잿빛 들 위로 바람이 불고, 재 아래에서 처음 보는 풀이 돋는다.</p>
      <p class="st" style="color:#e8dcc0">4부 완료 보상: ${END6.gold.toLocaleString()} 골드 · 블레스드 웨폰 스크롤 ${END6.bsw} · 블레스드 아머 스크롤 ${END6.bsa}</p>
      <p><small>5부 「뿌리」: 카이렌 공터 동쪽 포털 "그린 밸리로"(Lv 180)에서 이어집니다.</small></p></div>
      <button class="go" data-a="close">계속</button>`;
  }
  if (pmode === 'end5') {   // 60 4부 1막 엔딩
    P.end5 = 2; S.save();
    h = `<div class="ph"><h2>4부 1막 「빛고리」 — 끝</h2>${X}</div><div class="story">
      <p>링 메이커 노에라의 마지막 실이 끊어지자, 정점을 둘러싼 고리들이 하나씩 구름바다 위로 흩어졌다.</p>
      <p>솔렌의 왕좌에 남았던 작은 빛의 고리도, 세라핀이 지키던 성소의 고리도 모두 노에라가 엮은 한 줄의 실에서 나왔다.</p>
      <p>실이 풀린 하늘 아래, 구름 너머 먼 곳에 아직 아무도 닿지 못한 땅의 윤곽이 처음으로 드러난다.</p>
      <p class="st" style="color:#e0f0ff">4부 1막 완료 보상: ${END5.gold.toLocaleString()} 골드 · 블레스드 웨폰 스크롤 ${END5.bsw} · 블레스드 아머 스크롤 ${END5.bsa}</p>
      <p><small>4부 2막: 노에라 공터 동쪽 포털 "플로팅 아일랜드로"(Lv 160)에서 이어집니다.</small></p></div>
      <button class="go" data-a="close">계속</button>`;
  }
  if (pmode === 'end4') {   // 48 3부 2막 엔딩
    P.end4 = 2; S.save();
    h = `<div class="ph"><h2>3부 「선라이즈 쓰론」 — 끝</h2>${X}</div><div class="story">
      <p>선라이즈 로드 솔렌이 무릎을 꿇자, 왕좌 뒤 높은 창으로 처음 보는 빛이 쏟아졌다.</p>
      <p>아샤라의 불씨는 꺼지지 않고 리엘의 종소리를 타고 이곳까지 올라왔다. 재로 덮였던 왕국에 비로소 아침이 온다.</p>
      <p>왕좌 위에는 잿빛 왕관 대신, 아직 이름 없는 작은 빛의 고리가 놓여 있다.</p>
      <p class="st" style="color:#ffd060">3부 완료 보상: ${END4.gold.toLocaleString()} 골드 · 블레스드 웨폰 스크롤 ${END4.bsw} · 블레스드 아머 스크롤 ${END4.bsa}</p>
      <p><small>솔렌 공터 동쪽 포털로 4부 「헤일로 힐」(Lv 140)이 이어집니다.</small></p></div>
      <button class="go" data-a="close">계속</button>`;
  }
  if (pmode === 'end3') {   // 36 3부 1차 엔딩
    P.end3 = 2; S.save();
    h = `<div class="ph"><h2>3부 1막 「침묵의 바다」 — 끝</h2>${X}</div><div class="story">
      <p>퍼스트 플레임 아샤라가 잦아들자, 스카이 브리지 위로 바람이 멎었다.</p>
      <p>벨라스가 빼앗았던 목소리도, 탑의 꺼진 등불도 — 모두 이 옥좌에서 새어 나온 첫 불의 열기를 막으려던 것이었다.</p>
      <p>옥좌 아래, 아직 식지 않은 작은 불씨 하나가 조용히 숨을 쉰다. 그것은 재가 아니라 시작처럼 보였다.</p>
      <p class="st" style="color:#ffb070">3부 1막 완료 보상: ${END3.gold.toLocaleString()} 골드 · 블레스드 웨폰 스크롤 ${END3.bsw} · 블레스드 아머 스크롤 ${END3.bsa}</p>
      <p><small>3부 2막: 아샤라 공터 동쪽 포털 "버닝 가든으로"(Lv 120)에서 이어집니다.</small></p></div>
      <button class="go" data-a="close">계속</button>`;
  }
  if (pmode === 'help' && tab) h = `<div class="ph"><h2>잿빛 왕관</h2>${X}</div>${helpTabs()}${tab === 'cont' ? helpList(HELP_CONT) : helpZones()}`;   // 87 안내 창: 콘텐츠·지역 탭
  else if (pmode === 'help') h = `<div class="ph"><h2>잿빛 왕관</h2>${X}</div>${helpTabs()}<ul class="help h4k">
    <li><b>이동</b> 왼쪽 조이스틱</li><li><b>공격</b> 오른쪽 큰 칼</li><li><b>퀘스트</b> 왼쪽 카드를 누르면 자동 진행</li><li><b>AUTO</b> 자동 사냥</li></ul>
    ${helpList(HELP_BASIC)}
    <div class="lgd">${['bsw', 'bsa', 'sw', 'sa', 'sshard', 'poly', 'tpt', 'ret'].map(k => `<span>${rc(k, '')}${IT[k].n}</span>`).join('')}<span>${sealc('')}배너 씰</span></div>
    <button class="go" data-a="close">모험 시작</button>`;
  if (pmode === 'inv' && tab === 'soul') h = soulPanel(); else if (pmode === 'inv' && tab === 'look') h = lookPanel();
  else if (pmode === 'inv') {
    const st = Object.keys(P.inv).filter(k => P.inv[k] > 0);
    const gear = P.gear.map((x, i) => ({ x, i })).sort((a, b) => b.x.g - a.x.g || IT[b.x.id].price - IT[a.x.id].price);
    h = `<div class="ph"><h2>가방</h2>${X}</div>${invTabs()}
      <div class="eq">${(['wep', 'arm', 'ring', 'neck'] as const).map(k => `<div class="slot ${k === 'wep' || k === 'ring' ? 'l' : 'r'}">${slotIco(P[k])}<span><small>${SLOT_NAME[k]}</small>${gline(P[k])}</span></div>`).join('')}<i class="doll" style="background-image:url(${dollUrl || portrait(P.cls, lookId(P.cls, P.sex))})"></i><button class="hl" data-a="best">최고 장비 장착</button>${hasFace(lookId(P.cls, P.sex)) ? `<button class="bare" data-a="helm">${P.opt.bare ? '투구 쓰기' : '투구 벗기'}</button>` : ''}</div>
      ${setLine()}${hd('bag', `보관함 <small>소모품 ${st.length} · 장비 ${P.gear.length}</small>`)}
      <div class="cells">${st.map(k => cell('i:' + k, k, '#7d6134', P.inv[k] > 999 ? '999+' : String(P.inv[k]), IT[k].n)).join('')}${gear.map(({ x, i }) => cell('g:' + i, wepLook(x)!, GRADE[x.g].c, x.e ? '+' + x.e : '', S.gn(x))).join('')}${'<i></i>'.repeat(Math.max(0, 16 - st.length - gear.length))}</div>${bagInfo()}
      ${P.gear.some(x => (x.g || 0) <= 1 && !x.c && !x.e) ? '<button data-a="salvLow">일반·고급 장비 한꺼번에 분해</button>' : ''}
      <p class="st">${achTier(P.ach.length).t ? `<b style="color:#ffd27a">「${achTier(P.ach.length).t}」</b> · ` : ''}전투력 ${S.power().toLocaleString()} · 공격 ${Math.round(S.atk())} · ${kindName(wepLook(P.wep), CLS[P.cls].proj)} ${(CLS[P.cls].cd * S.wepK() / S.spd().as).toFixed(2)}초 · 특기 ${TRAIT[S.trait()].n}${qm('trait')} · 방어 ${S.def().toFixed(1)} · 체력 ${S.maxHp()} · ${P.gold.toLocaleString()} 골드</p>${tip('trait')}
      <div class="craft">${encLog()}${shapeLine()}${engLine()}${craftLine()}${accLine()}</div>`;
  }
  if (pmode === 'skill') h = `<div class="ph"><h2>스킬</h2>${X}</div><div class="skTop${skPick ? ' pick' : ''}"><p><span>${skPick ? (skPick[0] === '#' ? `<b>${+skPick.slice(1) + 3}번 칸</b> 바꿀 칸이나 「넣기」를 누르세요` : `<b>${S.mySkills().find(s => s.id === skPick)?.n}</b> 넣을 칸을 누르세요`) : `스킬 칸 ${qm('skbar')}`}</span>${skPick ? '<button data-a="pick" data-v="">취소</button>' : `<button data-a="barbest">${S.bestBar().join() === S.bar().join() ? '추천 배치 중' : '추천 배치'}</button>`}</p>${tip('skbar')}<div class="bar6">${S.bar().map((id, i) => `<button data-a="bar" data-v="${i}" class="${skPick === '#' + i || skPick === id ? 'on' : ''}" style="--ic:url(${skillUrl(id)})"><em>${i + 3}</em><span>${S.mySkills().find(x => x.id === id)?.n ?? '비어 있음'}</span></button>`).join('')}</div></div>
    <ul class="skl">${S.mySkills().map(s => { const at = S.bar().indexOf(s.id), off = P.skOff.includes(s.id), lk = P.lv < s.lv; return skRow(s.id, `<b>${s.n}</b>${qm('sk:' + s.id)}${at >= 0 ? ` <em class="at">${at + 3}번 칸</em>` : ''} ${P.lv >= Math.max(BR.lv, s.lv) ? brChip(s) : ''}${lk ? `<small style="display:inline;color:#ff8a7a">Lv ${s.lv} 필요</small>` : ''}`, `${skShort(s)} · 마나 ${s.mp} · ${s.cd}초`, `<button data-a="pick" data-v="${s.id}" class="${skPick === s.id ? 'on' : skPick[0] === '#' ? 'hl' : ''}">${skPick[0] === '#' ? '넣기' : '칸 지정'}</button><button data-a="skauto" data-v="${s.id}" class="${off ? '' : 'on'}">자동 ${off ? '끔' : '켬'}</button>`) + (brOpen === s.id ? brBox(s) : '') + tl('sk:' + s.id); }).join('')}</ul><p class="st">자동 스킬 ${qm('skauto')}</p>${tip('skauto')}<p class="st" style="color:${P.lv >= PASSIVE.lv ? '#ffd27a' : '#a99fae'}">패시브 · ${PASSIVE[P.cls].n}: ${PASSIVE[P.cls].d}${P.lv >= PASSIVE.lv ? '' : ` <small>Lv ${PASSIVE.lv}</small>`}</p>${petCard()}${P.lv >= STEEDS[0].lv - 20 ? steedCard() : ''}${dollCard()}${formCard()}`;
  if (pmode === 'col' && tab === 'dex') {   // 29 몬스터 도감
    const dt = COL_TABS.find(x => x[0] === dcat) ?? COL_TABS[0], inT = (k: string, t: readonly [string, string, number, number] = dt) => G.mobCh(k) >= t[2] && G.mobCh(k) <= t[3];   // 120 장별 탭
    const all = Object.keys(MD).sort((x, y) => MD[x].lv - MD[y].lv), ks = all.filter(k => inT(k)), dr = G.dexReady() + G.dexChReady() + LGG.legendStep() + FDG.fdReady() + fishReady();
    h = `<div class="ph"><h2>몬스터 도감</h2>${X}</div>
    <div class="tabs"><button data-a="tab" data-v="col">컬렉션</button><button data-a="tab" data-v="dex" class="on">도감 ${dr ? `<em>${dr}</em>` : ''}</button></div>
    <p class="st">발견 ${all.filter(k => P.dex[k]).length}/${all.length} ${qm('dex')}</p>${tip('dex')}
    <div class="tabs sub">${COL_TABS.map(t => { const r = all.filter(k => inT(k, t) && G.dexCan(k)).length + G.dexChapters().filter(c => inT(c.b, t) && G.dexChCan(c.b, c.keys)).length; return `<button data-a="dcat" data-v="${t[0]}" class="${dcat === t[0] ? 'on' : ''}">${t[1]}${r ? ` <em>${r}</em>` : ''}</button>`; }).join('')}<button data-a="dcat" data-v="fdx" class="${dcat === 'fdx' ? 'on' : ''}">변신${FDG.fdReady() ? ` <em>${FDG.fdReady()}</em>` : ''}</button><button data-a="dcat" data-v="lgd" class="${dcat === 'lgd' ? 'on' : ''}">레전드${LGG.legendStep() ? ' <em>1</em>' : ''}</button><button data-a="dcat" data-v="fish" class="${dcat === 'fish' ? 'on' : ''}">낚시${fishReady() ? ` <em>${fishReady()}</em>` : ''}</button></div>
    ${dcat === 'fish' ? FU.fishDex(hd, tip) : dcat === 'fdx' ? formDexHtml() : dcat === 'lgd' ? legendHtml() : `${hd('dexch', '구간 완성')}<ul>${G.dexChapters().filter(c => inT(c.b)).map(c => { const g = P.dexC[c.b] || 0, can = G.dexChCan(c.b, c.keys), lo = Math.min(...c.keys.map(k => P.dexG[k] || 0)), r = G.dexChReward(c.b, Math.min(g, 1));
      return picRow(lookUrl('mob_' + c.b), `<b>${MD[c.b].n} 구간</b> <small style="display:inline">${c.keys.length}종 · 최저 ★${lo}</small>`, g >= 2 ? '완전 완성' : `★${g ? 3 : 1} ${rwt(r)}`, can ? `<button data-a="dexc" data-v="${c.b}">받기</button>` : '', !P.dex[c.b]); }).join('')}</ul>
    <h3>종별</h3><ul>${ks.map(k => {
      const n = P.dex[k] || 0, t = P.dexG[k] || 0, tiers = G.dexTiers(k), seen = n > 0, d = MD[k];
      const goal = t < 3 ? tiers[t] : tiers[2], can = G.dexCan(k);
      return picRow(lookUrl('mob_' + k), seen ? `<b>${d.n}</b> <small style="display:inline">Lv ${d.lv}${d.boss ? ' · 보스' : ''}</small>` : `<b>???</b> <small style="display:inline">Lv ${d.lv}</small>`, `${'★'.repeat(t)}${'☆'.repeat(3 - t)} 처치 ${n.toLocaleString()}${t < 3 ? ` / ${goal.toLocaleString()}` : ' · 완료'}`, `${can ? `<button data-a="dex" data-v="${k}">받기</button>` : ''}${seen && Q3D ? `<button data-a="dxv" data-v="${k}">보기</button>` : ''}`, seen ? false : 'hid');
    }).join('')}</ul>`}`;
  }
  else if (pmode === 'col') {
    const b = S.colBonus(), dr = G.dexReady() + G.dexChReady() + LGG.legendStep() + FDG.fdReady() + fishReady();
    h = `<div class="ph"><h2>컬렉션</h2>${X}</div>
    <div class="tabs"><button data-a="tab" data-v="col" class="on">컬렉션</button><button data-a="tab" data-v="dex">도감 ${dr ? `<em>${dr}</em>` : ''}</button></div><p class="st">공격 +${b.atk} · 방어 +${b.def} · 체력 +${b.hp} · <span class="wr">등록한 장비는 사라짐</span> ${qm('col')}</p>${tip('col')}
    <div class="tabs sub">${COL_TABS.map(([v, n, lo, hi]) => { const r = COLS.filter((c, ci) => colCh(ci) >= lo && colCh(ci) <= hi && c.req.some(([id, g], j) => !P.col.includes(`${ci}:${j}`) && G.findFor(id, g) >= 0)).length; return `<button data-a="ccat" data-v="${v}" class="${ccat === v ? 'on' : ''}">${n}${r ? ` <em>${r}</em>` : ''}</button>`; }).join('')}</div>
    ${COLS.map((c, ci) => {
      const ct = COL_TABS.find(x => x[0] === ccat)!; if (colCh(ci) < ct[2] || colCh(ci) > ct[3]) return '';
      const done = c.req.every((_, j) => P.col.includes(`${ci}:${j}`));
      const eff = [c.b.atk && `공격 +${c.b.atk}`, c.b.def && `방어 +${c.b.def}`, c.b.hp && `체력 +${c.b.hp}`].filter(Boolean).join(' · ');
      return `<div class="col ${done ? 'done' : ''}"><header><b>${c.n}</b><small>${done ? '완성 · ' : ''}${eff}</small></header><div class="req">${c.req.map(([id, g], j) => {
        const lbl = `[${GRADE[g].n}] ${IT[id].n}`, st = `style="color:${GRADE[g].c}"`;
        if (P.col.includes(`${ci}:${j}`)) return `<span class="ok" ${st}>✓ ${lbl}</span>`;
        return G.findFor(id, g) >= 0 ? `<button class="ok" data-a="reg" data-v="${ci}:${j}" ${st}>등록 · ${lbl}</button>` : `<span class="no" ${st}>${lbl}</span>`;
      }).join('')}</div></div>`;
    }).join('')}`;
  }
  if (pmode === 'mission') {
    const ar = G.attendReady(), day = P.att.day % 7, t = tab || 'mis', an = G.achReady();
    h = `<div class="ph"><h2>${t === 'ach' ? '업적' : t === 'chal' ? '도전' : t === 'band' ? '용병단 「잿불 깃발」' : t === 'hunt' ? '사냥터 안내' : '일일 미션 · 출석'}</h2>${X}</div>
    <div class="tabs"><button data-a="tab" data-v="mis" class="${t === 'mis' ? 'on' : ''}">미션</button><button data-a="tab" data-v="chal" class="${t === 'chal' ? 'on' : ''}">도전 ${AR.riftLeft() + G.bountyReady() + AR.hardReady() + AR.raidReady() + AR.beaconReady() + AR.duskReady() ? `<em>${AR.riftLeft() + G.bountyReady() + AR.hardReady() + AR.raidReady() + AR.beaconReady() + AR.duskReady()}</em>` : ''}</button><button data-a="tab" data-v="band" class="${t === 'band' ? 'on' : ''}">용병단 ${AR.bandReady() || AR.vargosReady() || MERCS.some(m => BD.canUp(m.id)) ? '<em>!</em>' : ''}</button><button data-a="tab" data-v="ach" class="${t === 'ach' ? 'on' : ''}">업적 ${an ? `<em>${an}</em>` : ''}</button><button data-a="tab" data-v="hunt" class="${t === 'hunt' ? 'on' : ''}">사냥터</button></div>`;
    if (t === 'band') h += bandTab();
    if (t === 'hunt') {   // 26 사냥터 안내
      const hs = S.huntZones().sort((a, b) => +S.hzFit(b) - +S.hzFit(a)), hl = S.HL, hr = Math.max(hl.t, 60) / 3600, ph = (v: number) => Math.round(v / hr).toLocaleString();
      h += `<h3 class="hq"><span>사냥 기록 · ${Math.floor(hl.t / 60)}분</span>${qm('hlog')}<button data-a="hlr">초기화</button></h3>${tip('hlog')}<p class="st">시간당 ${xpc(+ph(hl.xp).replace(/,/g, ''))}${rc('gold', ph(hl.gold))}· 처치 ${hl.kills.toLocaleString()} · 장비 ${hl.gear.map((n: number, g: number) => n ? `<b style="color:${GRADE[g].c}">${GRADE[g].n} ${n}</b>` : '').filter(Boolean).join(' ') || '0'}</p>
      ${hd('hunt', '사냥터')}${(() => { const li = (x: typeof hs[number]) => {
        const fit = S.hzFit(x), on = P.hz === x.z;
        return picRow(lookUrl('mob_' + zoneMob(x.z)), `<b>${ZN[x.z]}</b> <small style="display:inline">Lv ${x.lo}–${x.hi}</small>${fit ? ' <em style="color:#7fffb0">추천</em>' : ''}${on ? ' <em style="color:#ffd27a">사냥 중</em>' : ''}${qm('hz:' + x.z)}`, '', `<span class="hzb">${S.hzKnown(x.z) ? `<button data-a="hzgo" data-v="${x.z}" class="${fit && !on && P.gold >= S.hzCost(x.z) ? 'hl' : ''}" ${P.lv < x.lo - 6 || P.gold < S.hzCost(x.z) || AR.AR.mode ? 'disabled' : ''}>바로 이동<small>${S.hzCost(x.z).toLocaleString()} G</small></button>` : '<small>가 본 곳만 이동</small>'}${on ? `<button data-a="hz" data-v="0">해제</button>` : `<button data-a="hz" data-v="${x.z}" ${P.lv < x.lo - 6 || AR.AR.mode ? 'disabled' : ''}>걸어가기</button>`}</span>`) + tl('hz:' + x.z);
      }, near = hs.filter(x => S.hzFit(x) || P.hz === x.z), far = hs.filter(x => !near.includes(x)).reverse(), all = tipK === 'zones' || far.some(x => tipK === 'hz:' + x.z);
        return `<ul>${near.map(li).join('')}</ul><p>${fold('zones', `다른 사냥터 ${far.length}`)}</p>${all ? `<ul>${far.map(li).join('')}</ul>` : ''}`; })()}`;
    }
    if (t === 'chal') {
      const f = AR.towerNext(), top = P.tower.best >= TOWER.floors, sc = towerScroll(f), rl = AR.riftLeft(), rr = riftReward(P.lv, riftPar(P.lv)), busy = AR.AR.mode !== '';
      { const D = P.depth, sh = P.inv.sshard || 0, dn = DP.DP.f; h += `<div class="mcol"><div>
      ${hd('depth', `지하던전 · 최고 지하 ${D.best}층`)}
      <ul><li><div><b>${P.lv < DEPTH.lv ? `Lv ${DEPTH.lv}부터` : D.at >= 0 ? `지하 ${Math.floor(D.at / 10) + 1}층 횃대부터` : '지하 1층부터'}</b></div>
      <button data-a="depth" class="${P.lv >= DEPTH.lv && !busy && dn < 0 ? 'hl' : ''}" ${P.lv < DEPTH.lv || busy || dn >= 0 ? 'disabled' : ''}>${dn >= 0 ? '탐험 중' : '입장'}</button></li></ul>
      <div class="flr">${DP.DEPTHS.slice(0, D.best + 1).map((f, i) => { const seen = D.best >= f.n, op = D.open >> i & 1; return `<div class="${seen ? '' : 'no'}${op ? ' op' : ''}"><b>${f.n}층</b><small>Lv ${DP.depthLv(i)}</small>${seen ? `<small>${op ? '문 열림' : '문 잠김'}</small><small>횃대 ${f.braz.filter((_, j) => DP.isLit(i, j)).length}/${f.braz.length}</small><small>상자 ${D.box >> i & 1 ? '✓' : '?'}</small>` : ''}</div>`; }).join('')}</div></div><div>
      ${hd('relic', `유물 바꾸기 ${rc('sshard', sh)}`)}
      ${(() => { const li = (i: number) => { const s = DEPTH.swap[i]; return `<li>${ico(IT[s.id].col, s.id)}<div><b>${IT[s.id].n} ×${s.n}</b><small>${s.c.map(([id, n]) => rc(id, `${P.inv[id] || 0}/${n}`)).join('')}</small></div><button data-a="dswap" data-v="${i}" ${DP.swapOk(i) ? 'class="hl"' : 'disabled'}>바꾸기</button></li>`; }, ix = DEPTH.swap.map((_, i) => i), ok = ix.filter(i => DP.swapOk(i)), no = ix.filter(i => !ok.includes(i));
        return `${ok.length ? `<ul>${ok.map(li).join('')}</ul>` : ''}${no.length ? `<p>${fold('swaps', `${ok.length ? '다른 물건' : '모든 물건'} ${no.length}`)}</p>${tipK === 'swaps' ? `<ul>${no.map(li).join('')}</ul>` : ''}` : ''}`; })()}</div></div>`; }
      h += tombCard(busy) + seasonCard(busy) + trialCard(busy) + rushCard(busy);
      h += `<div class="mcol"><div>
      ${hd('tower', `엠버 타워 · ${P.tower.best} / ${TOWER.floors}층`)}
      <ul><li><div><b>${top ? '정상 도달' : `다음 ${f}층 · 적 Lv ${towerLv(f)}`}</b><small>${top ? (P.tower.rec3 ? `${TOWER.floors}층 최고 기록 ${P.tower.rec3}초` : '') : `첫 돌파 ${rc('gold', towerGold(f))}${sc ? rc(sc, 1) : ''}`}</small></div>
      <button data-a="tower" class="${!top && !busy ? 'hl' : ''}" ${top || busy ? 'disabled' : ''}>도전</button></li>${P.tower.best >= TOWER.bossEvery ? `
      <li class="twr"><div><b>다시 오르기 ${rc('tpt', P.inv.tpt || 0)}</b>${qm('again')}</div>
      <span>${AR.towerStarts().filter(x => x > 1).slice(-4).map(x => `<button data-a="twf" data-v="${x}" ${busy || !(P.inv.tpt > 0) ? 'disabled' : ''}>${x}층</button>`).join('')}</span></li>${tl('again')}` : ''}</ul>${!top ? `<p><small>${TOWER_TOPS.filter(x => !P.tower[x[1]]).map(([f, , , R]) => `${f}층 첫 돌파 ${rc('gold', R.gold)}${both(R.bsw)}`).join('<br>')}</small></p>` : ''}</div><div>
      ${hd('rift', `엠버 리프트 · 오늘 ${rl} / ${RIFT.perDay}회`)}
      <ul><li><div><b>${riftPar(P.lv)}마리면 최대 보상</b><small>${xg(rr)}</small></div>
      <button data-a="rift" class="${rl && !busy ? 'hl' : ''}" ${!rl || busy ? 'disabled' : ''}>입장</button></li></ul>
      ${hd('dusk', `더스크 필드 · 경험치·골드 ×${DUSK.xp}`)}
      <ul><li><div><b>${AR.duskLeft() >= 60 ? `오늘 ${Math.floor(AR.duskLeft() / 60)} / ${DUSK.min}분` : '오늘 시간 다 씀'}</b></div>
      <button data-a="dusk" class="${AR.duskReady() && !busy ? 'hl' : ''}" ${!AR.duskReady() || busy ? 'disabled' : ''}>입장</button></li></ul></div></div>`;
      G.bountyReset(); const bosses = Object.keys(MD).filter(k => MD[k].boss && MD[k].lv <= P.lv + 5).sort((a, b) => MD[a].lv - MD[b].lv);
      h += `<div class="mcol"><div>
      ${hd('bounty', `토벌 의뢰 · 오늘 ${P.bounty.list.filter(b => b.got).length} / ${P.bounty.list.length}`)}
      <ul>${P.bounty.list.map((b, i) => { const v = Math.min(b.c, b.p), r = G.bountyRewardOf(i), ok = v >= b.c && !b.got;
        return `<li><div><b>${MD[b.k].n} 토벌</b> <small style="display:inline">${v}/${b.c}</small><div class="pbar"><i style="width:${v / b.c * 100}%"></i></div><small>${xg(r)}${rc(r.item, 1)}</small></div><button data-a="bty" data-v="${i}" class="${ok ? 'hl' : ''}" ${ok ? '' : 'disabled'}>${b.got ? '완료' : '받기'}</button></li>`; }).join('')}</ul></div><div>
      ${(() => { const live = bosses.filter(k => P.bounty.boss[k] || G.bossBountyOk(k)), old = bosses.length - live.length;
        const li = (k: string) => { const got = P.bounty.boss[k], ok = G.bossBountyOk(k); return `<li class="${got ? 'got' : ''}"><div><b>${MD[k].n}</b> <small style="display:inline">Lv ${MD[k].lv}</small><small>${got ? '오늘 받음' : ok ? xg(bountyReward(MD[k].lv, BOUNTY.boss)) : '현상금 없음'}</small></div></li>`; };
        return `${hd('bossb', '보스 현상금 · 하루 1번')}<ul>${live.map(li).join('') || '<li><div><small>지금 레벨에 맞는 보스 없음</small></div></li>'}</ul>${old ? `<p>${fold('oldb', `레벨이 낮은 보스 ${old}`)}</p>${tipK === 'oldb' ? `<ul>${bosses.filter(k => !live.includes(k)).map(li).join('')}</ul>` : ''}` : ''}`; })()}</div></div>`;
      const hl = AR.hardList();
      h += `<div class="mcol"><div>
      ${hd('hard', `하드 보스 · 오늘 ${hl.filter(k => AR.hardDone(k)).length} / ${hl.length}`)}
      ${(() => { const li = (k: string) => { const d = AR.hardDef(k), dn = AR.hardDone(k);
        return `<li class="${dn ? 'got' : ''}"><div><b>${d.n}</b> <small style="display:inline">Lv ${d.lv}${P.hard.clr[k] ? ' · 돌파' : ''}</small><small>${dn ? '오늘 받음' : `${xg(AR.hardReward(k))}블레스드 스크롤`}</small></div><button data-a="hard" data-v="${k}" class="${!dn && !busy ? 'hl' : ''}" ${busy ? 'disabled' : ''}>${dn ? '연습' : '도전'}</button></li>`; }, hi = hl.slice(-4).reverse(), lo = hl.slice(0, -4).reverse();
        return `<ul>${hi.map(li).join('') || '<li><div><small>보스를 한 번 쓰러뜨리면 열림</small></div></li>'}</ul>${lo.length ? `<p>${fold('hards', `다른 보스 ${lo.length}`)}</p>${tipK === 'hards' ? `<ul>${lo.map(li).join('')}</ul>` : ''}` : ''}`; })()}</div><div>`;
      const bk = AR.beaconBoss(), bd = bk ? AR.beaconDef(bk) : null, br = bk ? AR.beaconReward(bk) : null, bt = beaconAt(), bdn = AR.beaconDone();
      h += `
      ${hd('beacon', `봉화 보스 · ${bt.open ? `${bt.left}분 남음` : `다음 ${bt.next}:00`}`)}
      <ul>${bd && br ? `<li class="${bdn ? 'got' : ''}"><div><b>${bd.n}</b> <small style="display:inline">Lv ${bd.lv}</small><small>${bdn ? '이번 봉화 받음' : bt.open ? xg(br) + both(BEACON.bs) : '지금은 보상 없음'}</small></div><button data-a="beacon" class="${bt.open && !bdn && !busy ? 'hl' : ''}" ${busy ? 'disabled' : ''}>${bt.open && !bdn ? '도전' : '연습'}</button></li>` : '<li><div><small>보스를 한 번 쓰러뜨리면 열림</small></div></li>'}</ul>`;
      const rk = AR.raidBoss(), rd = rk ? AR.raidDef(rk) : null, wr = rk ? AR.raidReward(rk) : null, rdn = AR.raidDone();
      h += `
      ${hd('raid', `주간 레이드 · 누적 ${P.raid.n || 0}회`)}
      <ul>${rd && wr ? `<li class="${rdn ? 'got' : ''}"><div><b>${rd.n}</b> <small style="display:inline">Lv ${rd.lv}</small><small>${rdn ? '이번 주 받음' : `주 1번 ${xg(wr)}${both(RAID.bs)}<span class="rc">토큰 ${RAID.tok}</span>`}</small></div><button data-a="raid" class="${!rdn && !busy ? 'hl' : ''}" ${busy ? 'disabled' : ''}>${rdn ? '연습' : '도전'}</button></li>` : '<li><div><small>보스를 한 번 쓰러뜨리면 열림</small></div></li>'}</ul>
      ${AR.hardList().length > 1 ? `<p>${fold('rpick', '보스 바꾸기')}</p>${tipK === 'rpick' ? `<p class="rpick">${AR.hardList().map(k => `<button data-a="rpick" data-v="${k}" class="${k === rk ? 'hl' : ''}" ${busy ? 'disabled' : ''}>${MD[k].n}</button>`).join(' ')}</p>` : ''}` : ''}
      ${hd('rshop', `레이드 상점 · 토큰 ${P.raid.tok || 0}`)}
      ${(() => { const buy = (i: number) => (P.raid.tok || 0) >= RSHOP[i].c && !!AR.rshopId(RSHOP[i].id), li = (i: number) => { const r = RSHOP[i]; const id = AR.rshopId(r.id), it = id ? IT[id] : null, ok = !!it && (P.raid.tok || 0) >= r.c;
        return `<li><div><b>${it ? it.n : ({ ring: '레이드 보스 반지', neck: '레이드 보스 목걸이', wep: '레이드 보스 무기', arm: '레이드 보스 갑옷' } as Record<string, string>)[r.id] || r.id}</b>${r.g ? ` <small style="display:inline;color:${GRADE[r.g].c}">${GRADE[r.g].n}</small>` : ''}<small>토큰 ${r.c}${it ? '' : ' · 다른 보스에서'}</small></div><button data-a="rbuy" data-v="${i}" class="${ok ? 'hl' : ''}" ${ok ? '' : 'disabled'}>구입</button></li>`; }, ix = RSHOP.map((_, i) => i), yes = ix.filter(buy), no = ix.filter(i => !buy(i));
        return `${yes.length ? `<ul>${yes.map(li).join('')}</ul>` : ''}${no.length ? `<p>${fold('rshops', `${yes.length ? '다른 물건' : '파는 물건'} ${no.length}`)}</p>${tipK === 'rshops' ? `<ul>${no.map(li).join('')}</ul>` : ''}` : ''}`; })()}</div></div>`;
    }
    else if (t === 'ach') h += `${achLine()}<div class="tabs sub">${ACH_CATS.map(([v, n]) => { const r = ACH.filter(a => (v === 'all' || achCat(a) === v) && !P.ach.includes(a.id) && G.achVal(a) >= a.c).length; return `<button data-a="acat" data-v="${v}" class="${acat === v ? 'on' : ''}">${n}${r ? ` <em>${r}</em>` : ''}</button>`; }).join('')}</div>${(() => { const L = ACH.filter(a => acat === 'all' || achCat(a) === acat).sort((a, b) => +P.ach.includes(a.id) - +P.ach.includes(b.id) || +(G.achVal(b) >= b.c) - +(G.achVal(a) >= a.c)), old = L.filter(a => P.ach.includes(a.id)), li = (a: typeof L[number]) => {
      const v = Math.min(a.c, G.achVal(a)), got = P.ach.includes(a.id), ok = v >= a.c && !got;
      return `<li class="${got ? 'got' : ''}"><div><b>${a.n}</b> <small style="display:inline">${v.toLocaleString()}/${a.c.toLocaleString()}</small><div class="pbar"><i style="width:${v / a.c * 100}%"></i></div><small>${rwt(a.r)}</small></div><button data-a="ach" data-v="${a.id}" class="${ok ? 'hl' : ''}" ${ok ? '' : 'disabled'}>${got ? '완료' : '받기'}</button></li>`;
    }, later = (a: typeof L[number]) => G.achVal(a) < a.c && ACH.some(b => b.k === a.k && b.c < a.c && !P.ach.includes(b.id) && G.achVal(b) < b.c); return `<ul>${L.filter(a => !old.includes(a) && !later(a)).map(li).join('')}</ul>${old.length ? `<p>${fold('oldach', `받은 업적 ${old.length}`)}</p>${tipK === 'oldach' ? `<ul>${old.map(li).join('')}</ul>` : ''}` : ''}`; })()}`;
    else if (t === 'mis') h += `${nvPanel()}${FE3.FS.f ? `<button class="go fest" data-a="p" data-v="fest" style="--fc:${FE3.FS.f.col}">${FE3.FS.f.n} · ${festDays(FE3.FS.f)}일 남음${FE3.giftReady() ? ' · <b>선물</b>' : ''}</button>` : ''}<div class="mcol"><div>
    ${hd('mis', `출석 · 누적 ${P.att.day}일`)}
    <div class="att">${ATTEND.map((r, i) => `<div class="${i < day || (!ar && i === day - 1) ? 'got' : ''} ${ar && i === day ? 'now' : ''}"><b>${i + 1}일</b>${rwt(r)}</div>`).join('')}</div>
    <button class="go" data-a="att" ${ar ? '' : 'disabled'}>${ar ? `${day + 1}일째 받기` : '오늘 출석 완료'}</button></div><div>
    <h3>오늘의 미션</h3><ul>${G.missionOpen().map(m => {
      const v = Math.min(m.c, P.daily.prog[m.id] || 0), got = P.daily.got[m.id];
      return `<li><div><b>${m.n}</b> <small style="display:inline">${v}/${m.c}</small><div class="pbar"><i style="width:${v / m.c * 100}%"></i></div><small>${rwt(m.r)}</small></div><button data-a="mis" data-v="${m.id}" class="${v >= m.c && !got ? 'hl' : ''}" ${v < m.c || got ? 'disabled' : ''}>${got ? '완료' : '받기'}</button></li>`;
    }).join('')}</ul></div></div>`;
    if (t === 'mis') h += sideList(); if (t === 'mis') { const L = G.tales(); if (L.length) h += `<p>${fold('tales', `7부 이야기 다시 보기 ${L.length}`)}</p>${tipK === 'tales' ? `<div class="story">${L.map(q => `<p><b>${q.n}</b></p>${q.say.map(([w, x]) => `<p><small>${w}</small><br>${x}</p>`).join('')}`).join('')}</div>` : ''}`; }
  }
  if (pmode === 'shop') {
    const t = tab || 'buy';
    h = `<div class="ph"><h2>머천트 휴고</h2>${X}</div><p class="st">${rc('gold', P.gold)}</p>
    <div class="tabs"><button data-a="tab" data-v="buy" class="${t === 'buy' ? 'on' : ''}">구입</button><button data-a="tab" data-v="sell" class="${t === 'sell' ? 'on' : ''}">장비 판매</button></div>`;
    if (t === 'buy') h += `<ul>${SHOP.filter(k => !IT[k].cls || IT[k].cls === P.cls).map(k => { const it = IT[k]; return row(it.col, it.n, `${rc('gold', it.price)}${it.desc || (it.k === 'wep' ? '공격 +' + it.atk + ' · ' + kindName(k, CLS[P.cls].proj) + ' · ' + TRAIT[traitOf(k, CLS[P.cls].proj)].n : '방어 +' + it.def)}`, `<button data-a="buy" data-v="${k}" ${P.gold < it.price ? 'disabled' : ''}>구입</button>`, k); }).join('')}</ul>`;
    else h += `<div class="bulk"><span>일괄 판매 ${qm('bulk')}</span>${[0, 1, 2].map(g => `<button data-a="bulk" data-v="${g}" style="color:${GRADE[g].c}">${GRADE[g].n}${g ? ' 이하' : ''}</button>`).join('')}</div>${tip('bulk')}<ul>${P.gear.map((x, i) => row(GRADE[x.g].c, `${gtag(x.g)} ${S.gn(x)}`, `${rc('gold', S.sellVal(x))}${S.colNeed(x) ? '<b style="color:#9fe8ff">컬렉션 필요</b>' : ''}`, `<button data-a="sell" data-v="${i}">판매</button>`)).join('') || '<li><small>판매할 장비 없음</small></li>'}</ul>`;
  }
  if (pmode === 'side') h = sideHtml();
  if (pmode === 'fest') {   // 281 계절 축제
    const f = FE3.FS.f, R = P.fest, hat = (id: FestId) => FESTS.find(x => x.id === id)!; h = `<div class="ph"><h2>${f ? f.n : '축제'}</h2>${X}</div>`;
    if (f) { const got = FE3.festGot(), own = R.hats.includes(f.id), cost = (n: number) => `<span class="rc" style="color:${f.col}">${f.tok} ${n}</span>`;
      h += `<p class="st">${f.d}</p><div class="mcol"><div><h3 class="hq"><span>${f.tok} ${R.tok}</span>${qm('fest')}</h3>${tip('fest')}<ul><li><div><b>오늘 모은 수 ${got} / ${FE.cap}</b><div class="pbar"><i style="width:${got / FE.cap * 100}%"></i></div></div></li><li><div><b>오늘의 선물</b><small>${xg(bountyReward(P.lv, FE.gift))}${cost(FE.giftTok)}</small></div><button data-a="fgift" class="${FE3.giftReady() ? 'hl' : ''}" ${FE3.giftReady() ? '' : 'disabled'}>${P.lv < FE.lv ? `Lv ${FE.lv}` : FE3.giftReady() ? '받기' : '받음'}</button></li>
      <li><div><b>${f.hat}</b><small>동료가 쓰는 모자 · 보이는 모습만${own ? '' : `<br>${cost(FE.hat)}`}</small></div><button data-a="fbuy" data-v="hat" class="${!own && R.tok >= FE.hat ? 'hl' : ''}" ${own || R.tok < FE.hat ? 'disabled' : ''}>${own ? '가짐' : '교환'}</button></li></ul></div>
      <div><h3>교환</h3><ul>${FE_SHOP.map(s => { const n = R.buy[s.id] ?? 0, out = n >= s.max; return `<li><div><small>${s.item ? rc(s.item, s.n!) : xg(bountyReward(P.lv, s.min!))}<br>${cost(s.cost)} ${n} / ${s.max}</small></div><button data-a="fbuy" data-v="${s.id}" ${out || R.tok < s.cost ? 'disabled' : ''}>${out ? '다 바꿈' : '교환'}</button></li>`; }).join('')}</ul></div></div><p class="st">${festDays(f)}일 남음. 끝나면 남은 조각은 골드가 된다.</p>`; } else h += '<p class="st">지금은 열린 축제가 없다.</p>';
    if (R.hats.length) h += `<h3>동료 모자</h3><div class="hats">${R.hats.map(id => `<button data-a="fhat" data-v="${id}" class="${R.hat === id ? 'hl' : ''}">${hat(id).hat}${R.hat === id ? ' · 쓰는 중' : ''}</button>`).join('')}</div>`;
  }
  if (pmode === 'roam') {   // 258 떠돌이 페들러
    const R = RO3.RS, on = R.k === 'mer'; h = `<div class="ph"><h2>${ROAM_N.mer}</h2>${X}</div><p class="st">${rc('gold', P.gold)}</p>${on ? `<p class="st">먼 길에서 가져온 물건 셋. 하나씩만 판다.</p><ul>${R.goods.map((g, i) => { const it = IT[g.id], use = it.k === 'use'; return row(use ? it.col : GRADE[g.g].c, use ? `${it.n} ×${g.n}` : `${gtag(g.g)} ${it.n}`, `${rc('gold', g.cost)}${use ? it.desc : it.atk ? '공격 +' + it.atk : '방어 +' + (it.def || 0)}`, `<button data-a="rmbuy" data-v="${i}" ${g.sold || P.gold < g.cost ? 'disabled' : ''}>${g.sold ? '팔림' : '구입'}</button>`, g.id); }).join('')}</ul>` : '<p class="st">페들러는 길을 떠났다.</p>'}`;
  }
  if (pmode === 'cls') {
    const c = CLS[clsSel], st = (n: string, v: number) => `<li><span>${n}</span><i style="--v:${Math.round(Math.min(1, v) * 100)}%"></i></li>`;
    h = `<div class="full cs"><div class="hero" style="background-image:url(${heroArt(lookId(clsSel, sexSel))})"></div>
      <div class="cinfo"><small>${CLS_TAG[clsSel]}</small><h2>${c.n}</h2><p>${c.desc}</p><ul class="cst">${st('체력', c.hp / 1.25)}${st('공격', c.atk / 1.4)}${st('사거리', c.range ? .95 : .3)}</ul>
        <div class="csk">${SK.filter(s => s.cls === clsSel).slice(0, 6).map(s => `<i title="${s.n}" style="background-image:url(${skillUrl(s.id)})"></i>`).join('')}</div></div>
      <div class="cpick">${Q3D && canSex(clsSel) ? `<div class="sx">${SEXES[clsSel].map(s => `<button data-a="xsel" data-v="${s}" class="${sexOf(clsSel, sexSel) === s ? 'on' : ''}">${SEX_N[s]}</button>`).join('')}</div>` : ''}${(Object.keys(CLS) as ClsId[]).map(id => `<button data-a="csel" data-v="${id}" class="${id === clsSel ? 'on' : ''}" style="--ic:url(${uiUrl('atk_' + id)})"><i></i><b>${CLS[id].n}</b></button>`).join('')}</div>
      <div class="cgo"><button class="go" data-a="cls" data-v="${clsSel}">모험 시작</button><small class="warn">직업은 나중에 바꿀 수 없습니다</small></div><button data-a="cfile" class="cf">저장 파일 불러오기</button></div>`;
  }
  if (pmode === 'sound') {
    const sl = (k: 'bgm' | 'sfx' | 'amb', n: string) => `<li><div><b>${n}</b><input type="range" min="0" max="100" value="${Math.round(A.vol[k] * 100)}" data-vol="${k}"></div><span class="vv">${Math.round(A.vol[k] * 100)}</span></li>`;
    const hp = Math.round(P.opt.hp * 100), opt = (k: string, n: string, a: string, on: boolean, sm = '') => `<li><div><b>${n}</b>${qm(k)}${sm}</div><button data-a="${a}" class="${on ? 'hl' : ''}">${on ? '켜짐' : '꺼짐'}</button></li>${tl(k)}`;
    h = `<div class="ph"><h2>설정</h2>${X}</div>
      <h3>가족</h3><ul><li><div><b>가족 방</b>${qm('room')}<small>${room.on ? `${room.mates.length + 1}명이 함께 있음` : '번호로 만나기'}</small></div><button class="hl" data-a="p" data-v="room">열기</button></li>${tl('room')}${pairRow()}</ul>${appRow()}<h3>캐릭터</h3><ul><li><div><b>슬롯 ${S.slot + 1} · ${CLS[P.cls].n} Lv ${P.lv}</b>${qm('save')}</div><button data-a="p" data-v="slot">캐릭터 선택</button></li>${tl('save')}${Q3D && canSex(P.cls) ? `<li><div><b>모습</b><small>${SEX_N[sexOf(P.cls, P.sex)]}</small></div><button data-a="xset">${SEX_N[sexOf(P.cls, P.sex) === 'm' ? 'f' : 'm']}로 바꾸기</button></li>` : ''}
      ${Q3D ? '<li><div><b>사진 모드</b></div><button data-a="photo">열기</button></li>' : ''}<li><div><b>저장 옮기기</b>${qm('mvsave')}</div><button data-a="p" data-v="xfer">열기</button></li>${tl('mvsave')}<li><div><b>폰 파일 자동 저장</b>${qm('pfile')}<small id="pfw">${pfWord()}</small></div>${pf.st === 'no' ? '' : `<button data-a="p" data-v="pfile" class="${pf.st === 'on' ? 'hl' : ''}">${pf.st === 'on' ? '켜짐' : '열기'}</button>`}</li>${tl('pfile')}${(() => { const bk = S.backupInfo(); return `<li><div><b>자동 백업</b>${qm('bak')}<small>${bk ? `${CLS[bk.cls].n} Lv ${bk.lv} · ${new Date(bk.ts).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}` : '아직 없음'}</small></div><button data-a="bak" ${bk ? '' : 'disabled'} class="${bakArm ? 'hl' : ''}">${bakArm ? '한 번 더' : '되돌리기'}</button></li>${tl('bak')}`; })()}</ul>
      <h3>플레이 기록</h3><ul><li><div><b>이번 판 별점</b>${qm('rate')}</div></li>${tl('rate')}<li class="rate">${[1, 2, 3, 4, 5].map(n => `<button data-a="rate" data-v="${n}" class="${lastRate() === n ? 'hl' : ''}">${n}</button>`).join('')}</li>
      <li><div><b>기록 보내기</b>${qm('playrec')}</div><button data-a="p" data-v="plog">열기</button></li>${tl('playrec')}</ul><button class="reset" data-a="reset">${resetArm ? '한 번 더 누르면 모든 진행이 초기화됩니다' : '처음부터 다시 시작'}</button>
      <h3>소리</h3><ul class="snd">${sl('bgm', '배경음')}${sl('sfx', '효과음')}${sl('amb', '지역 소리')}</ul><p class="st">녹음 출처 ${qm('credit')}</p>${tip('credit')}
      <h3>자동 사냥</h3><ul class="snd"><li><div><b>레드 포션 기준</b><input type="range" min="10" max="80" step="5" value="${hp}" data-opt="hp"></div><span class="vv">${hp}%</span></li>
      ${opt('oret', '포션 떨어지면 귀환', 'oret', !!P.opt.ret)}
      ${opt('orefill', '포션 채우고 사냥터 복귀', 'orefill', P.opt.refill !== false)}
      ${opt('ohaste', '가속 포션 자동', 'ohaste', !!P.opt.haste)}
      ${opt('owake', '화면 켜 두기', 'owake', awake.on, `<small id="awk">${awakeWord(awake.state)}</small>`)}
      ${opt('olow', '연출 줄이기', 'olow', !!P.opt.lowFx)}${Q3D ? `<li><div><b style="flex:none">아우라</b>${qm('oaura')}</div><button data-a="oaura">${['끄기', '약하게', '켜기'][P.opt.aura ?? 2]}</button></li>${tl('oaura')}
      <li><div><b style="flex:none">3D 화질</b>${qm('oq3d')}</div><button data-a="oq3d">${isAutoQ(localStorage) ? `자동(${Q3D_NAMES[(scene as unknown as { q?: number } | null)?.q ?? 0]})` : Q3D_NAMES[readQ(localStorage)]}</button></li>
      ${tl('oq3d')}${opt('operf', '성능 표시', 'operf', localStorage.getItem(PERF_KEY) === '1')}
      <li><div><b>속도 재기</b><small>마을·사냥터·보스를 1분 반쯤 돌며 잼</small></div><button data-a="speed">시작</button></li><li><div><b>끊김 기록</b>${qm('lag')}<small>${stallWord(plog().stall)}</small></div><button data-a="p" data-v="stall">열기</button></li>${tl('lag')}` : ''}</ul>
${Q3D ? '' : `
      <h3>화면</h3><ul class="snd">${opt('ocls', '고전 도트 화면', 'ocls', classicNow())}</ul>`}`;
  }
  if (pmode === 'stall') {
    const R = plog().stall, s = stallSum(R), av = stallAvg(), rows = Object.entries(R.z).filter(([, q]) => q[0] > 0).sort((a, b) => b[1][0] / Math.max(1, b[1][4]) - a[1][0] / Math.max(1, a[1][4])).slice(0, 6);
    h = `<div class="ph"><h2>끊김 기록</h2>${X}</div>
      <h3>${stallWord(R)}</h3><ul><li><div><b>지금 ${av ? Math.round(1000 / av) : '-'} FPS</b><small>잰 시간 ${s.min < 1 ? '1분 안 됨' : `${Math.round(s.min)}분`} · 1분에 ${s.per.toFixed(1)}번</small></div></li></ul>
      <table class="stl"><tr><th>길이</th><th>0.05초 넘음</th><th>0.1초 넘음</th><th>0.25초 넘음</th><th>가장 긴 것</th></tr><tr><td>모두</td><td>${s.n}</td><td>${s.mid}</td><td>${s.long}</td><td>${(s.max / 1000).toFixed(2)}초</td></tr>${rows.map(([z, q]) => `<tr><td>${ZN[+z] ?? z}</td><td>${q[0]}</td><td>${q[1]}</td><td>${q[2]}</td><td>${(q[3] / 1000).toFixed(2)}초</td></tr>`).join('')}</table>
      <h3>최근</h3>${R.last.length ? `<table class="stl"><tr><th>때</th><th>곳</th><th>길이</th><th>무엇을 하던 중</th></tr>${R.last.map(e => `<tr><td>${new Date(e.t).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}</td><td>${ZN[e.z] ?? e.z}</td><td>${(e.ms / 1000).toFixed(2)}초</td><td>${e.why}</td></tr>`).join('')}</table>` : '<p class="sub">끊긴 적이 없습니다.</p>'}
      <ul><li><div><b>기록 보내기</b></div><button data-a="p" data-v="plog">열기</button></li><li><div><b>지우고 다시 재기</b></div><button data-a="stclr">지우기</button></li></ul>`;
  }
  if (pmode === 'plog') {
    h = `<div class="ph"><h2>기록 보내기</h2>${X}</div>
      <h3>플레이 기록 코드</h3><ul class="xfer"><li><textarea id="xout" readonly rows="3">${plogCode()}</textarea></li><li><div><small>복사해서 대화창에 붙여 넣기</small></div><button data-a="pcopy">복사</button></li></ul>`;
  }
  if (pmode === 'room') h = roomHtml();
  if (pmode === 'trade') h = tradeHtml();
  if (pmode === 'pfile') {
    const o = pf.other, on = pf.st === 'on', link = pf.st === 'off' || pf.st === 'err';
    h = `<div class="ph"><h2>폰 파일 자동 저장</h2>${X}</div><ul><li><div><b>슬롯 ${S.slot + 1} · ${CLS[P.cls].n} Lv ${P.lv}</b>${qm('pfile')}<small>${pfWord()}</small></div>${on || pf.st === 'ask' || pf.st === 'clash' ? '<button data-a="pfoff">끄기</button>' : ''}</li>${tl('pfile')}
      ${pf.st === 'ask' ? '<li><div><b>다시 켜기</b><small>「허용」을 누르면 이어서 저장</small></div><button class="hl" data-a="pfres">켜기</button></li>' : ''}
      ${link ? '<li><div><b>새 파일 만들기</b><small>처음 쓸 때</small></div><button class="hl" data-a="pfnew">만들기</button></li><li><div><b>있는 파일 쓰기</b><small>전에 저장한 파일이 있을 때</small></div><button data-a="pfold">고르기</button></li>' : ''}</ul>
      ${pf.st === 'clash' && o ? `<h3>어느 캐릭터로 할까요?</h3><ul><li><div><b>파일: ${CLS[o.cls as ClsId].n} Lv ${o.lv}</b><small>${o.ts ? new Date(o.ts).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}</small></div><button class="hl" data-a="pfread">이걸로 하기</button></li><li><div><b>지금: ${CLS[P.cls].n} Lv ${P.lv}</b><small>파일의 캐릭터는 사라짐</small></div><button data-a="pfmine">${pfArm ? '한 번 더' : '이걸로 하기'}</button></li></ul>` : ''}`;
  }
  if (pmode === 'xfer') {
    const code = S.exportSave();
    h = `<div class="ph"><h2>저장 옮기기</h2>${X}</div>
      <h3>내보내기 · 이 브라우저의 슬롯 ${S.slot + 1} (${CLS[P.cls].n} Lv ${P.lv})</h3><ul class="xfer"><li><textarea id="xout" readonly rows="3">${code}</textarea></li><li><div><small>다른 기기의 「불러오기」에 붙여 넣기</small></div><button data-a="xcopy">복사</button><button data-a="xfile">파일로 저장</button></li></ul>
      <h3>불러오기 · 이 브라우저의 슬롯 ${S.slot + 1} 을 덮어씀</h3><ul class="xfer"><li><textarea id="xin" rows="3" placeholder="AC1- 로 시작하는 코드를 붙여 넣기">${xIn.replace(/</g, '&lt;')}</textarea></li><li><div><small>${xMsg || '지금 슬롯의 진행이 사라지고 코드의 캐릭터로 바뀜'}</small></div><button data-a="xopen">파일 열기</button><button data-a="xin" class="${xArm ? 'hl' : ''}">${xArm ? '한 번 더 눌러 덮어쓰기' : '불러오기'}</button></li></ul><input type="file" id="xfilein" accept=".txt,text/plain" hidden>`;
  }
  if (pmode === 'slot') {
    const at = (i: number) => i === S.slot && clsPicked ? { cls: P.cls, sex: P.sex, lv: P.lv, ts: Date.now(), q: P.q.i } : S.slotInfo(i), o = at(slotSel), cur = slotSel === S.slot, L = slotLook(slotSel), gear = (x: Gear | null | undefined) => x && IT[x.id] ? `<span style="--gc:${GRADE[x.g]?.c ?? '#ddd'}"><i style="background-image:url(${iconUrl(x.id, o?.cls)})"></i>${S.gn(x)}</span>` : '';
    h = `<div class="full sl${o ? '' : ' none'}"><div class="hero" style="${o ? `background-image:url(${heroArt(lookId(o.cls, o.sex))})` : ''}"></div><div class="fhd"><h2>캐릭터 선택</h2></div>${slotPicked ? X : ''}
      <div class="spick">${[0, 1, 2].map(i => { const q = at(i); return `<button data-a="ssel" data-v="${i}" class="${i === slotSel ? 'on' : ''}" style="${q ? `--ic:url(${uiUrl('atk_' + q.cls)})` : ''}"><i>${q ? '' : '<u>+</u>'}</i><span><b>${q ? `Lv ${q.lv} ${CLS[q.cls].n}` : '빈 자리'}</b>${q ? `<small>${i === S.slot ? '접속 중' : agoText(q.ts)}</small>` : ''}</span></button>`; }).join('')}</div>
      <div class="sinfo">${o ? `<small>${CLS_TAG[o.cls]}</small><h3><em>Lv ${o.lv}</em> ${CLS[o.cls].n}</h3><div class="sgear">${gear(L?.wep)}${gear(L?.arm)}</div>` : '<h3>빈 자리</h3>'}
        <button class="go" data-a="slot" data-v="${slotSel}">${!o ? '새 캐릭터' : cur ? '이어서 하기' : '이 캐릭터로 하기'}</button>${o && !cur ? `<button class="del" data-a="sdel" data-v="${slotSel}">${delArm === slotSel ? '한 번 더 누르면 삭제' : '삭제'}</button>` : ''}</div></div>`;
  }
  if (pmode === 'fdv') {   // 240 변신 돌려 보기
    const x = FD_LIST[fdSel], c = x.cls as ClsId, has = fdHas(P.fdx, P.lgd, x.id), sx = sexOf(c, fdSex || P.sex);
    h = `<div class="full fv"><div class="hero" style="background-image:url(${formUrl(x.id, c, sx)})"></div><div class="fhd"><h2>변신 도감</h2></div>${X}
      <div class="fvi"><small>${CLS[c].n} · ${fdSel + 1}/${FD_LIST.length}</small><h3>${x.f.n}</h3><p>Lv ${x.lv}부터<br>${has ? '<b class="ok">등록됨</b>' : c === P.cls ? '한 번 변신하면 등록' : `레전드 「${LG_BY['lg_' + x.id].n}」 격파`}</p>${canSex(c) ? `<div class="sx">${SEXES[c].map(s => `<button data-a="fvs" data-v="${s}" class="${sx === s ? 'on' : ''}">${SEX_N[s]}</button>`).join('')}</div>` : ''}</div>
      <button class="fvp" data-a="fvn" data-v="-1" aria-label="앞 모습">‹</button><button class="fvn" data-a="fvn" data-v="1" aria-label="다음 모습">›</button><div class="fvb"><button data-a="fvl">목록</button></div></div>`;
  }
  if (pmode === 'dxv') {   // 283 몬스터·보스·동료 돌려 보기
    const L = dxList(), i = Math.max(0, L.indexOf(dxSel)), pet = dxPet ? PE.PET_BY[dxSel] : null, d = MD[dxSel], n = P.dex[dxSel] || 0, st = P.dexG[dxSel] || 0;
    h = `<div class="full fv dx"><div class="hero" style="background-image:url(${lookUrl(pet ? pet.id === 'wolf' ? 'pet_2' : 'pet_' + pet.id : 'mob_' + dxSel)})"></div><div class="fhd"><h2>${pet ? '동료' : '3D 도감'}</h2></div>${X}
      <div class="fvi"><small>${pet ? '동료' : d.boss ? '보스' : '몬스터'} · ${i + 1}/${L.length}</small><h3 id="dxt">${pet ? pet.n : d.n}</h3><p>${pet ? pet.d : `Lv ${d.lv} · 체력 ${d.hp.toLocaleString()}<br>처치 ${n.toLocaleString()} <b class="ok">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</b>`}<br><span id="dxh"></span></p><div class="sx">${[['walk', '걷기'], ['atk', '공격'], ['roar', '포효'], ['die', '쓰러짐']].map(([a, t]) => `<button data-a="dxa" data-v="${a}"${a === 'roar' ? ' id="dxr" hidden' : ''}>${t}</button>`).join('')}<button data-a="dxa" data-v="wake" id="dxw" hidden>둘째 모습</button></div></div>
      <button class="fvp" data-a="dxn" data-v="-1" aria-label="앞">‹</button><button class="fvn" data-a="dxn" data-v="1" aria-label="다음">›</button><div class="fvb"><button data-a="dxl">목록</button></div></div>`;
  }
  if (pmode === 'offline' && off) {
    const hh = Math.floor(off.min / 60), mm = off.min % 60;
    h = `<div class="off"><i class="moon"></i><h2>휴식 보상</h2><p>${hh ? hh + '시간 ' : ''}${mm}분 동안 사냥</p>
      <strong class="offr"><span><i class="xp">EXP</i><b>${off.xp.toLocaleString()}</b></span><span><i style="background-image:url(${iconUrl('gold')})"></i><b>${off.gold.toLocaleString()}<small>골드</small></b></span></strong>
      <button class="go" data-a="offx">보상 받기</button></div>`;
  }
  if (h === lastPanel) return;   // 63 같은 내용이면 다시 그리지 않음(누르는 중인 단추가 사라지지 않게)
  lastPanel = h; panel.innerHTML = h; requestAnimationFrame(moreHint);
}
// 아래에 내용이 더 있으면 창 아래를 흐리게(스크롤 가능 표시)
let lastPanel = '', panelPress = false;   // 63 휴대폰: 누르는 사이 창을 다시 그리면 click 이 사라져 스킬 칸 바꾸기 등이 안 먹음
panel.addEventListener('pointerdown', () => { panelPress = true; }, { capture: true });
addEventListener('pointerup', () => { setTimeout(() => { panelPress = false; }, 0); }, { capture: true }); addEventListener('pointercancel', () => { panelPress = false; }, { capture: true });
function moreHint() { panel.classList.toggle('more', panel.scrollHeight - panel.scrollTop - panel.clientHeight > 4); }
let skPick = '';   // 55 스킬 창에서 단축 칸에 넣으려고 고른 스킬
/** 직업 선택 화면(v88)에서 보고 있는 직업, 한 줄 성격 */
let clsSel: ClsId = 'knight', /** 231 직업 고르기에서 누른 남녀(직업을 바꿔도 이어짐) */ sexSel: Sex | '' = ''; const CLS_TAG: Record<ClsId, string> = { knight: '방패의 전사', archer: '숲의 명사수', mage: '원소의 지배자', lord: '왕관의 지휘관' };
/** 205 캐릭터 선택에서 보고 있는 자리와 그 자리의 장비 */
let slotSel = 0; const slotLook = (i: number) => i === S.slot && clsPicked ? { wep: LK.wep, arm: LK.arm } : S.slotGear(i);
const agoText = (ts: number) => { const m = Math.max(1, Math.round((Date.now() - ts) / 60000)); return m < 60 ? `${m}분 전` : m < 1440 ? `${Math.round(m / 60)}시간 전` : `${Math.round(m / 1440)}일 전`; };
/** 직업 선택 무대에서 입고 나오는 차림(직업이 가장 돋보이는 것) */
const SHOW: Record<ClsId, [string, string]> = { knight: ['starb', 'starp'], archer: ['sunb', 'sunp'], mage: ['rimeb', 'rimep'], lord: ['kairb', 'kaira'] };
/** 205 창이 캐릭터·직업 선택이면 3D 무대에 그 캐릭터를 세움. 모델이 오기 전(그리고 2D 화면)에는 창 안의 그림이 대신 보임 */
type StageApi = { showStage?: (L: { cls: ClsId; sex: Sex; wep: Gear | null; arm: Gear | null; key: string; none?: boolean; form?: string; mon?: string; pet?: boolean } | null) => Promise<void>; stageAct: (a: string) => void; stageWake: boolean; stageCan: boolean; stageTall: number; stageRoar: boolean; stageDrew: number; stageSide: number; stageTurn: (d: number) => void; stage: unknown };
let stgKey = '';
function stageSync() {
  const s3 = scene as unknown as StageApi | null; if (!s3?.showStage) return; const on = !panel.hidden && (pmode === 'cls' || pmode === 'slot' || pmode === 'fdv' || pmode === 'dxv'); let key = '', L: Parameters<NonNullable<StageApi['showStage']>>[0] = null;
  if (on && pmode === 'cls') { const [w, a] = SHOW[clsSel]; key = 'c:' + lookId(clsSel, sexSel); L = { cls: clsSel, sex: sexOf(clsSel, sexSel), wep: { id: w, e: 0, g: 4 }, arm: { id: a, e: 0, g: 4 }, key }; s3.stageSide = .06; }
  else if (on && pmode === 'fdv') { const x = FD_LIST[fdSel], c = x.cls as ClsId, sx = sexOf(c, fdSex || P.sex), wp = c === P.cls && P.wep ? P.wep : { id: x.lv >= 600 ? 'csmb' : x.lv >= 350 ? 'glab' : x.lv >= 240 ? 'hesb' : x.lv >= 150 ? 'orwb' : x.lv >= 80 ? 'voidb' : 'sword', e: 0, g: 3 }; key = `f:${fdSel}:${sx}`; L = { cls: c, sex: sx, wep: wp, arm: null, key, form: x.f.mon }; s3.stageSide = 0; }
  else if (on && pmode === 'dxv') { key = `d:${dxPet}:${dxSel}`; L = { cls: P.cls, sex: sexOf(P.cls, P.sex), wep: null, arm: null, key, mon: dxPet ? PE.PET_BY[dxSel].body : dxSel, pet: dxPet }; s3.stageSide = 0; }
  else if (on) { const o = slotSel === S.slot && clsPicked ? P : S.slotInfo(slotSel), g = slotLook(slotSel); key = `s:${slotSel}:${o ? lookId(o.cls, o.sex) : ''}`; L = { cls: o?.cls ?? 'lord', sex: sexOf(o?.cls ?? 'lord', o?.sex), wep: g?.wep ?? null, arm: g?.arm ?? null, key, none: !o }; s3.stageSide = 0; }
  if (key !== stgKey) { stgKey = key; void s3.showStage(L); } panel.classList.toggle('stage', on && s3.stageDrew > 0); panel.classList.toggle('live', on && s3.stageDrew > 1);
  if (on && pmode === 'dxv') { const e = document.getElementById('dxh'), t = s3.stageTall > 0 && s3.stageDrew > 1 ? tallText(s3.stageTall) : ''; if (e && e.innerHTML !== t) e.innerHTML = t; const r = document.getElementById('dxr'); if (r && r.hidden === s3.stageRoar) r.hidden = !s3.stageRoar; const w = document.getElementById('dxw'); if (w) { if (w.hidden === s3.stageCan) w.hidden = !s3.stageCan; if (s3.stageCan && w.classList.contains('on') !== s3.stageWake) { w.classList.toggle('on', s3.stageWake); document.getElementById('dxt')!.textContent = s3.stageWake ? WAKE_N[dxSel] : MD[dxSel].n; } } }
}
/** 283 3D 도감: 보고 있는 것과 넘겨 볼 목록(발견한 몬스터, 또는 동료) */
let photoOn = false;
/** 284 사진 모드 열기(창 코드는 그때 받음). 가족 대전·쓰러져 있을 때는 안 됨 */
/** 293 휴대폰 속도 재기: 저장하고, 저장이 잠긴 채로 다시 엶. 끝나면 보통 게임으로 */
function speedGo() {
  if (AR.AR.mode) { msg('도전이 끝난 뒤에 잴 수 있다.', '#a99fae'); return; }
  try { sessionStorage.setItem(SPEED_GO, '1'); } catch { msg('이 브라우저에서는 잴 수 없다.', '#ff8a7a'); return; }
  S.save(); plogSave(); location.href = `${location.pathname}?speed`;
}
function speedBack() { try { sessionStorage.removeItem(SPEED_GO); sessionStorage.setItem(SPEED_BACK, String(Date.now())); } catch { /* 무시 */ } location.href = location.pathname; }
async function photoOpen() {
  if (photoOn || !Q3D) return; if (AR.AR.mode === 'duel' || P.dead > 0) { S.hooks.msg('지금은 사진을 찍을 수 없습니다.', '#ff9a8a'); return; }
  try { const m = await import('./photo'); closePanel(); const s3 = scene as unknown as Parameters<typeof m.openPhoto>[0]; photoOn = m.openPhoto(s3, game, { name: () => `${CLS[P.cls].n} Lv ${P.lv}`, place: () => ZN[Math.max(0, P.zone)] ?? '', sfx: k => A.sfx(k as 'ui'), done: () => { photoOn = false; } }); } catch { S.hooks.msg('사진 모드를 받지 못했습니다. 다시 눌러 주세요.', '#ff9a8a'); }
}
let dxSel = 'wolf', dxPet = false; const MAN = 1.8;
const tallText = (m: number) => `키 <b>${m < 10 ? m.toFixed(1) : Math.round(m)} m</b><br>${m >= MAN * 1.25 ? `사람의 ${(m / MAN).toFixed(1)}배` : m <= MAN * .8 ? `사람의 ${Math.round(m / MAN * 100)}%` : '사람만 함'}`;
const dxList = () => dxPet ? PE.PETS.filter(d => P.pet.own.includes(d.id)).map(d => d.id) : Object.keys(MD).filter(k => P.dex[k]).sort((a, b) => MD[a].lv - MD[b].lv);
{ let id = -1, x = 0; panel.addEventListener('pointerdown', e => { if (!(e.target as HTMLElement).closest('.full .hero')) return; id = e.pointerId; x = gp(e.clientX, e.clientY).x; }); addEventListener('pointermove', e => { if (e.pointerId !== id) return; const n = gp(e.clientX, e.clientY).x; (scene as unknown as StageApi | null)?.stageTurn?.((n - x) * .011); x = n; }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { id = -1; }); }   // 밀어서 돌려 보기
/** 전체 화면 창(직업·캐릭터 선택): 뒤의 게임 단추를 숨김 */
const fullPane = () => { const on = !panel.hidden && (pmode === 'cls' || pmode === 'slot' || pmode === 'fdv' || pmode === 'dxv'); game.classList.toggle('fullp', on); panel.classList.toggle('fp', on); stageSync(); sideView(); };
/** 202 컬렉션·도감은 처음 열 때 지금 레벨의 장부터 보임 */
let catSet = false;
/** 288 마을 사람 이야기 창 */
let sideWho = '';
/** 그 사람 곁이면 카메라가 다가가고 창은 아래로 내려감 */
function sideView() { const f = pmode === 'side' && !panel.hidden ? folk.find(f => f.n === sideWho) : undefined, near = f && Math.hypot(f.x - P.x, f.y - P.y) < 12 ? f : null; (scene as unknown as { talkAt: { x: number; y: number } | null }).talkAt = near; panel.classList.toggle('tk', !!near); }
let nvH = '';
/** 289 미션 창 안의 첫걸음 목록: 새로 시작한 캐릭터만, 다 채우면 사라짐 */
function nvPanel(): string {
  const L = NV.nvList().filter((g, i, A) => g.k !== 'kill' || A.find(x => x.k === 'kill') === g).sort((a, b) => +(b.k === 'kill') - +(a.k === 'kill')), nx = P.nv ? NOVE.find(g => g.lv > P.lv) : null; if (!L.length && !nx) return '';
  return `<div id="nvL">${hd('nove', `첫걸음 ${NV.nvDone()}/${NOVE.length}`)}</div><ul>${L.map(g => { const v = NV.nvN(g); return `<li><div><b>${g.n}</b> ${g.c > 1 ? `<small style="display:inline">${v}/${g.c}</small>` : ''}${g.c > 1 ? `<div class="pbar"><i style="width:${v / g.c * 100}%"></i></div>` : ''}<small>${g.how}</small><small>${NV.nvReward(g).t}</small></div>${g.go && g.go !== 'mission' ? `<button data-a="p" data-v="${g.go}" class="hl">열기</button>` : ''}</li>`; }).join('')}</ul>${nx ? `<p><small>다음 첫걸음은 Lv ${nx.lv}에 열린다.</small></p>` : ''}`;
}
function sideHtml(): string {
  const er = SDE.errandFor(sideWho), q = SDE.sideOf(sideWho); if (!q) return ''; const s = q.s, c = q.c, head = `<div class="ph"><h2>${sideWho}</h2>${qm('side')}${X}</div>${tip('side')}`, dots = `<em class="sdd">${s.ch.map((_, i) => `<i class="${i < q.i || q.st === 'end' ? 'ok' : i === q.i ? 'on' : ''}"></i>`).join('')}</em>`;
  const box = (t: string, L: string[], rest: string) => `${head}<div class="sd"><div><h3>${t}</h3>${L.map(x => `<p>${x}</p>`).join('')}</div><div class="sdk">${rest}</div></div>`;
  if (er) { const ec = er.ch[SDE.doneOf(er)]; return box(`${er.who}의 부탁`, ['…이 글씨. 잠깐, 잠깐만 앉겠소.', '이건 내 형이 쓴 거요. 십 년 전에.'], `<button class="go" data-a="sderr">「${ec.n}」 전하기</button>`); }
  if (!c) return box(`「${s.title}」 끝`, s.later, dots); const t = `${dots}<small>${s.title}</small>${c.n}`, r = SDE.sideReward(q.i), rew = `<p class="sdr">${xg(r)}${Object.entries(r.items).map(([k, n]) => rc(k, n)).join('')}</p>`, z = SDE.goalZone(c), bar = `<div class="sdg"><b>${SDE.goalText(c)}</b> <em>${q.n} / ${c.g.c}</em><div class="pbar"><i style="width:${q.n / c.g.c * 100}%"></i></div></div>`;
  if (q.st === 'wait') return box(t, ['지금은 할 이야기가 없는 듯하다.'], `<p class="no">${q.why}</p>`); if (q.st === 'ok') return box(t, c.end, `${rew}<button class="go" data-a="sdtake">보상 받기</button>`);
  return box(t, c.ask, `${bar}${rew}${q.st === 'new' ? '<button class="go" data-a="sdgo">부탁 들어주기</button>' : z > 0 ? `<button class="go" data-a="sdhunt" data-v="${z}">사냥터로 가기</button>` : c.g.k === 'fish' ? '<button class="go" data-a="bank">물가로 가기</button>' : z < 0 ? `<p class="no">${ZN[-z]}에 먼저 가 봐야 한다</p>` : ''}`);
}
/** 미션 창의 이야기 목록 */
function sideList(): string {
  const n = SDE.sideDone(), L = SIDE.map(s => ({ s, q: SDE.sideOf(s.who)! })), hot = L.filter(x => x.q.st === 'ok').length; return `<p>${fold('sides', `마을 사람 이야기 ${n} / ${SIDE_MAX}${hot ? ` <em>${hot}</em>` : ''}`)}</p>${tipK === 'sides' ? `<ul class="sdl">${L.map(({ s, q }) => `<li><div><b>${s.who}</b><small>${q.st === 'end' ? `「${s.title}」 끝` : q.st === 'wait' ? q.why : q.st === 'new' ? '새 이야기' : `${q.c!.n} ${q.n} / ${q.c!.g.c}`}</small></div>${q.st === 'on' || q.st === 'ok' || q.st === 'end' ? `<button data-a="sdsee" data-v="${s.who}" class="${q.st === 'ok' ? 'hl' : ''}">${q.st === 'ok' ? '받기' : '보기'}</button>` : ''}</li>`).join('')}</ul>` : ''}`;
}
function myCat() { if (catSet) return; catSet = true; const k = Object.keys(MD).filter(k => MD[k].lv <= P.lv).sort((a, b) => MD[b].lv - MD[a].lv)[0], c = k ? G.mobCh(k) : 1; ccat = dcat = (COL_TABS.slice(1).find(t => c >= t[2] && c <= t[3]) ?? COL_TABS[0])[0]; }
function openPanel(m: string) { if (m === 'col') myCat(); if (m === 'cls' && !Q3D) for (const id of Object.keys(CLS)) new Image().src = heroArt(id);   // 직업을 바꿔 볼 때 깜박이지 않게(3D 는 무대가 보이므로 미리 안 받음)
  if (m === 'slot') { slotSel = S.slot; delArm = -1; }
  if (panel.hidden) A.sfx('open'); pmode = m; skPick = ''; bagSel = ''; tab = ''; tipK = ''; resetArm = false; bakArm = false; xIn = ''; xMsg = ''; xArm = false; renderPanel(); panel.hidden = false; panel.scrollTop = 0; fullPane(); moreHint(); game.classList.add('pop'); }
panel.addEventListener('scroll', moreHint, { passive: true });
/** 194 강화 스크롤을 고르면 주인공이 창 옆에 보이게: 3D 화면을 옆으로 밀고, 창이 가운데를 다 가리는 화면에서는 창을 오른쪽에 붙임. 마지막 장을 쓴 뒤에도 연출이 끝날 때까지 */
let encKey = '', encAt = -1e9;
function encView() {
  const id = bagSel.slice(2), open = !panel.hidden && pmode === 'inv' && tab !== 'soul' && tab !== 'look', on = Q3D && open && (/^i:[bg]?s[wa]$/.test(bagSel) && P.inv[id] > 0 || encKey !== '' && performance.now() - encAt < 1500), key = on ? `${innerWidth}x${innerHeight}` : ''; if (key === encKey) return; encKey = key;
  const s3 = scene as unknown as { side: number }; panel.classList.remove('ench'); if (!on) { s3.side = 0; return; }
  const g = grect(game), free = () => grect(panel).left - g.left; if (free() < 200 && g.width >= 600) panel.classList.add('ench'); const f = free(); s3.side = f >= 180 ? Math.round((g.width - f) / 2) : 0; moreHint();
}
function closePanel() { if ((pmode === 'cls' && !clsPicked) || (pmode === 'slot' && !slotPicked)) return; if (pmode === 'offline' && off) { G.claimOffline(off, 1); off = null; } pmode = null; panel.hidden = true; A.sfx('close'); game.classList.remove('pop'); fullPane(); const n = queue.shift(); if (n) openPanel(n); }
function act(a: string, v?: string) {
  plogFeat(a === 'p' && v ? `p:${v}` : a);
  if (pmode === 'cls' && !clsPicked && a !== 'cls' && a !== 'csel' && a !== 'xsel' && a !== 'cfile') return;
  if (pmode === 'slot' && !slotPicked && a !== 'slot' && a !== 'sdel' && a !== 'ssel') return;
  if (a === 'pair') { const k = kid; void pairUi().then(u => k ? u.openMine(k) : isOp() ? u.ops(() => { dirty = true; }) : u.start(() => ({ lv: P.lv, cls: P.cls }))).catch(() => msg('인터넷을 확인하고 다시 눌러 주세요.', '#ff8a7a')); return; }
  if (a === 'use') S.useItem(v!);
  else if (a === 'sk') { if (v) S.useSkill(v); }
  else if (a === 'fsk') S.useFormSkill();
  else if (a === 'bag') bagSel = bagSel === v ? '' : v!;   // 가방 칸 고르기
  else if (a === 'pick') { if (v && skPick[0] === '#') { S.setBar(+skPick.slice(1), v); skPick = ''; S.save(); } else skPick = skPick === v ? '' : v!; }
  else if (a === 'barbest') { P.bar = S.bestBar(); S.save(); }   // 187 배운 스킬로 여섯 칸 채우기
  else if (a === 'skauto') { P.skOff = P.skOff.includes(v!) ? P.skOff.filter(x => x !== v) : [...P.skOff, v!]; S.save(); }   // 55 스킬 창: 단축 칸에 넣을 스킬 고르기
  else if (a === 'bar') { if (skPick) { if (skPick !== '#' + v) S.setBar(+v!, skPick[0] === '#' ? S.bar()[+skPick.slice(1)] : skPick); skPick = ''; S.save(); } else skPick = '#' + v; }
  else if (a === 'attack') S.attackNearest();
  else if (a === 'auto') S.toggleAuto();
  else if (a === 'qauto') { if (P.qAuto) { P.qAuto = false; msg('퀘스트 자동 진행 중지', '#a99fae'); } else if (G.quest() || G.bountyNext() >= 0 || G.bossNext()) S.startQuestAuto(); dirty = true; }
  else if (a === 'p') { if (pmode === v) closePanel(); else openPanel(v!); return; }
  else if (a === 'tab') { tab = v!; tipK = ''; }
  else if (a === 'tip') tipK = tipK === v ? '' : v!;   // 202 설명 펼치기·접기
  else if (a === 'acat') acat = v as AchCat;
  else if (a === 'ccat') ccat = v as ColTab;   // 106 컬렉션 장별 탭
  else if (a === 'dcat') dcat = v as ColTab;   // 120 도감 장별 탭
  else if (a === 'hlr') S.hlReset();
  else if (a === 'close') { closePanel(); return; }
  else if (a === 'eq') { S.equip(+v!); bagSel = ''; } else if (a === 'buy') S.buy(v!); else if (a === 'sell') S.sell(+v!);
  else if (a === 'reg') { const [c, j] = v!.split(':').map(Number); G.register(c, j); }
  else if (a === 'mis') G.claimMission(v!); else if (a === 'bty') G.claimBounty(+v!); else if (a === 'att') G.claimAttend();
  else if (a === 'tgo') { if (TO.enterTomb()) { closePanel(); return; } } else if (a === 'tpick') TO.tombPick(+v!); else if (a === 'tbuy') TO.tombBuy(+v!);
  else if (a === 'bsel') bandSel = v as MercId; else if (a === 'bpick') { BD.mercPick(v as MercId); bandSel = v as MercId; } else if (a === 'bup') { BD.mercUp(v as MercId); bandSel = v as MercId; } else if (a === 'bem') BD.flagSet('em', +v!); else if (a === 'bdye') BD.flagSet('dye', +v!); else if (a === 'vgo') { if (AR.enterVargos()) { closePanel(); return; } } else if (a === 'sgo') { if (AR.enterSiege()) { closePanel(); return; } } else if (a === 'stax') AR.siegeTax(); else if (a === 'bgo') { if (AR.enterBand()) { closePanel(); return; } }
  else if (a === 'soulg') SO.soulGrow(v as SoulK); else if (a === 'souls') SO.soulSet(v as SoulK);
  else if (a === 'shape') S.reshape(v as 'l');
  else if (a === 'photo') { void photoOpen(); return; }
  else if (a === 'sdgo') { if (SDE.sideStart(sideWho)) A.sfx('ui'); } else if (a === 'sdtake') SDE.sideTake(sideWho); else if (a === 'sderr') { const s = SDE.errandDone(sideWho); if (s) sideWho = s.who; sideView(); } else if (a === 'sdhunt') { S.setHunt(+v!); closePanel(); return; } else if (a === 'sdsee') { sideWho = v!; openPanel('side'); return; }
  else if (a === 'fish') { FU.startFish(nightAt(scene.time).night > .5); return; } else if (a === 'bank') { if (FU.goBank()) closePanel(); } else if (a === 'fset') fishSet(v as 'ice');
  else if (a === 'ttl') { if (CL.titlePick(+v!)) A.sfx('equip'); } else if (a === 'ttgo') { openPanel('inv'); tab = 'look'; renderPanel(); { const q = panel.querySelector<HTMLElement>('.tts'); if (q) panel.scrollTop = Math.max(0, q.offsetTop - 34); } moreHint(); return; }
  else if (a === 'look') CL.closetPick(v!); else if (a === 'lookoff') CL.closetOff(v as 'wep');
  else if (a === 'engr') S.engrave();
  else if (a === 'engr2') S.engrave2();
  else if (a === 'salv') { S.salvage(+v!); bagSel = ''; } else if (a === 'salvLow') { S.salvageLow(); bagSel = ''; } else if (a === 'craft') S.craft(v!); else if (a === 'acc') S.accEnchant(v as 'ring' | 'neck');
  else if (a === 'dex') G.claimDex(v!);
  else if (a === 'dexc') G.claimDexCh(v!); else if (a === 'lgst') LGG.claimLegend(); else if (a === 'rmbuy') RO3.buyRoam(+v!); else if (a === 'brop') { brOpen = brOpen === v ? '' : v!; dirty = true; } else if (a === 'brpk') { const [id, b] = v!.split(':'); S.setBranch(id, +b as 1 | 2); } else if (a === 'lgoff') LGG.legendOff(!P.lgd.off);
  else if (a === 'hzgo') { if (S.hzGo(+v!)) { closePanel(); return; } }
  else if (a === 'hz') { S.setHunt(+v!); if (+v!) { closePanel(); return; } }
  else if (a === 'petUp') PE.petUp();
  else if (a === 'dollUp') DL.dollUp(v || '');
  else if (a === 'form') S.transform(v || '');
  else if (a === 'unform') S.untransform();
  else if (a === 'dollSet') DL.dollSet(v || '');
  else if (a === 'petTog') PE.petToggle();
  else if (a === 'petBuy') PE.petBuy(v || '');
  else if (a === 'petSet') PE.petSet(v || '');
  else if (a === 'steedBuy') SE.steedBuy(v || '');
  else if (a === 'steedSet') SE.steedSet(v || '');
  else if (a === 'hard') { if (AR.enterHard(v!)) { closePanel(); return; } }
  else if (a === 'raid') { if (AR.enterRaid()) { closePanel(); return; } }
  else if (a === 'rpick') AR.raidPick(v || '');
  else if (a === 'rush') { if (AR.enterRush()) { closePanel(); return; } }
  else if (a === 'fgift') FE3.festGift(); else if (a === 'fbuy') FE3.festBuy(v!); else if (a === 'fhat') FE3.festHat(v as FestId);
  else if (a === 'season') { if (AR.enterSeason()) { closePanel(); return; } }
  else if (a === 'secard') { pickCard(v as Card); seasonHud(); return; }
  else if (a === 'trial') { if (AR.enterTrial()) { closePanel(); return; } }
  else if (a === 'dusk') { if (AR.enterDusk()) { closePanel(); return; } }
  else if (a === 'beacon') { if (AR.enterBeacon(true)) { closePanel(); return; } }
  else if (a === 'rbuy') AR.raidBuy(+(v || 0));
  else if (a === 'depth') { if (DP.enterDepth()) { closePanel(); return; } }
  else if (a === 'dswap') DP.relicSwap(+(v || 0));
  else if (a === 'twf') { if (AR.enterTower(+(v || 0))) { closePanel(); return; } }
  else if (a === 'tower' || a === 'rift') { if (a === 'tower' ? AR.enterTower() : AR.enterRift()) { closePanel(); return; } }
  else if (a === 'leave') { if (AR.AR.mode) AR.leave(); else { S.toTown(); msg('마을로 돌아왔다. 횃대에서 이어 갈 수 있다.', '#c8a8ff'); } return; }
  else if (a === 'offx') { closePanel(); return; }
  else if (a === 'csel') { clsSel = v as ClsId; A.sfx('open'); }
  else if (a === 'fdg') FDG.claimFdStep(); else if (a === 'fdc') FDG.claimFdSet(v!);   // 240 변신 도감
  else if (a === 'dxv' || a === 'dxp') { dxPet = a === 'dxp'; dxSel = v!; openPanel('dxv'); return; } else if (a === 'dxn') { const L = dxList(); dxSel = L[(L.indexOf(dxSel) + +v! + L.length) % L.length]; A.sfx('open'); } else if (a === 'dxa') (scene as unknown as StageApi | null)?.stageAct?.(v!); else if (a === 'dxl') { openPanel(dxPet ? 'skill' : 'col'); if (!dxPet) tab = 'dex'; renderPanel(); return; }
  else if (a === 'fdv') { fdSel = +v!; fdSex = ''; openPanel('fdv'); return; } else if (a === 'fvn') { fdSel = (fdSel + +v! + FD_LIST.length) % FD_LIST.length; A.sfx('open'); } else if (a === 'fvs') { fdSex = v as Sex; A.sfx('open'); } else if (a === 'fvl') { openPanel('col'); tab = 'dex'; dcat = 'fdx'; renderPanel(); return; }
  else if (a === 'xsel') { sexSel = v as Sex; A.sfx('open'); }
  else if (a === 'xset') S.setSex(sexOf(P.cls, P.sex) === 'm' ? 'f' : 'm');
  else if (a === 'nvgo') { openPanel('mission'); return; }
  else if (a === 'cls') { clsPicked = true; const fresh = P.lv === 1 && !P.kills; S.setClass(v as ClsId, canSex(v!) ? sexOf(v!, sexSel) : ''); msg(`${CLS[v as ClsId].n}로 모험을 시작한다.`, '#ffd27a'); if (fresh) NV.startNove(); closePanel(); return; }
  else if (a === 'helm') { P.opt.bare = !P.opt.bare; S.save(); msg(P.opt.bare ? '투구를 벗었다. 능력치는 그대로다.' : '투구를 썼다.', '#ffd27a'); dirty = true; }
  else if (a === 'best') S.equipBest(); else if (a === 'bulk') S.sellBulk(+v!);
  else if (a === 'ach') G.claimAch(v!);
  else if (a === 'oret') { P.opt.ret = !P.opt.ret; S.save(); }
  else if (a === 'orefill') { P.opt.refill = P.opt.refill === false; S.save(); }
  else if (a === 'ohaste') { P.opt.haste = !P.opt.haste; S.save(); }
  else if (a === 'owake') awake.toggle();
  else if (a === 'oaura') { P.opt.aura = ((P.opt.aura ?? 2) + 2) % 3; S.save(); }   // 켜기 → 약하게 → 끄기
  else if (a === 'olow') { P.opt.lowFx = !P.opt.lowFx; S.save(); }
  else if (a === 'speed') { speedGo(); return; }
  else if (a === 'operf') { const on = localStorage.getItem(PERF_KEY) !== '1', s3 = scene as unknown as { setPerf?: (b: boolean) => void }; if (s3.setPerf) s3.setPerf(on); else localStorage.setItem(PERF_KEY, on ? '1' : '0'); }
  else if (a === 'oq3d') {   // 자동 → 높음 → 보통 → 절약 → 가볍게 → 가장 빠르게 → 자동
    const s3 = scene as unknown as { setQuality?: (q: number) => void; setAutoQ?: () => void }, q = isAutoQ(localStorage) ? 0 : readQ(localStorage) + 1;
    if (q >= Q3D_NAMES.length) { if (s3.setAutoQ) s3.setAutoQ(); else localStorage.removeItem(Q3D_KEY); } else if (s3.setQuality) s3.setQuality(q); else localStorage.setItem(Q3D_KEY, String(q)); }
  else if (a === 'ocls') { try { localStorage.setItem(CLASSIC_KEY, classicNow() ? '0' : '1'); } catch { /* 무시 */ } S.save(); location.reload(); return; }
  else if (a === 'ssel') { if (slotSel !== +v!) A.sfx('open'); slotSel = +v!; delArm = -1; renderPanel(); stageSync(); return; }
  else if (a === 'slot') { const i = +v!; if (i === S.slot) { slotPicked = true; closePanel(); return; } S.save(); S.lockSave(); S.setSlot(i); location.reload(); return; }
  else if (a === 'sdel') { const i = +v!; if (delArm !== i) { delArm = i; renderPanel(); return; } S.deleteSlot(i); delArm = -1; msg(`슬롯 ${i + 1}의 캐릭터를 삭제했다.`, '#ff8a7a'); }
  else if (a === 'xfile') {   // 44 파일로 내보내기
    const u = URL.createObjectURL(new Blob([S.exportSave()], { type: 'text/plain' })), l = document.createElement('a');
    l.href = u; l.download = `ashen-crown-slot${S.slot + 1}-${P.cls}-Lv${P.lv}.txt`; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000);
    msg('저장 파일을 내려받았다.', '#4fd1a5'); return;
  }
  else if (a === 'xopen') { (document.getElementById('xfilein') as HTMLInputElement)?.click(); return; }
  else if (a === 'stclr') { stallClear(); }
  else if (a === 'rate') { plogRate(+v!, P.lv); msg(`별점 ${v}점, 고마워요.`, '#4fd1a5'); }
  else if (a === 'pcopy') { const t = document.getElementById('xout') as HTMLTextAreaElement; t.select(); (navigator.clipboard?.writeText(t.value) ?? Promise.reject()).then(() => msg('기록 코드를 복사했다.', '#4fd1a5'), () => { try { document.execCommand('copy'); msg('기록 코드를 복사했다.', '#4fd1a5'); } catch { msg('복사가 안 돼요. 코드를 길게 눌러 직접 복사하세요.', '#ff8a7a'); } }); return; }
  else if (a === 'app') {
    if (how() === 'chrome') { S.save(); (navigator.clipboard?.writeText(S.exportSave()) ?? Promise.reject()).then(() => { msg('코드 복사됨. 크롬의 「저장 옮기기」에 붙여 넣으세요.', '#4fd1a5'); location.href = chromeUrl(location.href); }, () => msg('복사가 안 돼요. 「저장 옮기기」에서 복사하세요.', '#ff8a7a')); }
    else askInstall().then(ok => { if (ok) msg('설치 중. 홈 화면 아이콘으로 여세요.', '#4fd1a5'); S.hooks.dirty(); }, () => S.hooks.dirty());
    return;
  }
  else if (a === 'rnick') setNick(v!);
  else if (a === 'dask') { const m = room.mates.find(x => x.id === +v!); if (m) DUE.duelAsk(m.id, m.who.nick); } else if (a === 'dyes') { if (DUE.duelYes()) { closePanel(); return; } } else if (a === 'dno') DUE.duelNo();
  else if (a === 'task') { const m = room.mates.find(x => x.id === +v!); if (trade.ph !== 'none') openPanel('trade'); else if (m && trade.ask(m.id, m.who.nick)) openPanel('trade'); return; }
  else if (a === 'tyes') { trade.accept(); return; } else if (a === 'tstop') { trade.stop(); return; } else if (a === 'tok') { trade.confirm(); return; }
  else if (a === 'tdo') { if (dear() && !trArm) trArm = true; else { trade.finish(); return; } }
  else if (a === 'tnone') return; else if (a === 'tback') { trade.reclaim(v!); return; }
  else if (a === 'tgold') { trade.edit(m => { m.gold = +v! ? Math.min(P.gold, m.gold + +v!) : 0; }); return; }
  else if (a === 'tdel') { trade.edit(m => { const k = v!.slice(2); if (v![0] === 'g') m.gear.splice(+k, 1); else m.items.delete(k); }); return; }
  else if (a === 'tadd') { const k = v!.slice(2), m = trade.mine; if (v![0] === 'g') { const x = P.gear[+k]; if (!x || m.gear.includes(x)) return; if (m.gear.length >= GEAR_MAX) { msg(`장비는 ${GEAR_MAX}개까지 올린다.`, '#a99fae'); return; } trade.edit(q => { q.gear.push(x); }); } else { if (!m.items.has(k) && m.items.size >= ITEM_MAX) { msg(`소모품은 ${ITEM_MAX}가지까지 올린다.`, '#a99fae'); return; } const n = m.items.get(k) || 0; if (n < P.inv[k]) trade.edit(q => { q.items.set(k, Math.min(P.inv[k], n + (n >= 10 ? 10 : 1))); }); } return; }
  else if (a === 'ropen') { void room.open(); return; }
  else if (a === 'rkey') { room.why = ''; rcode = v === 'x' ? rcode.slice(0, -1) : (rcode + v).slice(0, 8); }
  else if (a === 'rjoin') { if (rcode.length === 8) void room.join(rcode); return; }
  else if (a === 'rleave') { room.leave(); return; }
  else if (a === 'ryes' || a === 'rno') { room.answer(+v!, a === 'ryes'); return; }
  else if (a === 'rkick') { if (kickArm !== +v!) kickArm = +v!; else { kickArm = 0; room.kick(+v!); return; } }
  else if (a === 'rem') { if (room.emote(+v!)) msg(`나: ${EMOTES[+v!]}`, '#fff2b8'); return; }
  else if (a === 'rfol') { P.opt.fol = P.opt.fol === false; S.save(); dirty = true; return; }
  else if (a === 'cogo') { if (AR.enterCo(v as 'trial' | 'rush')) closePanel(); else if (AR.AR.mode) msg('지금 하는 도전을 마친 뒤에 할 수 있다.', '#ff8a7a'); return; }
  else if (a === 'rraid') { if (AR.enterFam(famInv()?.b ?? AR.famBoss())) closePanel(); else msg('지금은 레이드를 할 수 없다.', '#ff8a7a'); return; }
  else if (a === 'rgo') { const m = room.mates.find(x => x.id === +v!); if (!m?.pos) return; const w = S.warpTo(m.pos.x, m.pos.y); if (w) msg(`${m.who.nick}: ${w}`, '#ff8a7a'); else { msg(`${m.who.nick} 곁으로 왔다.`, '#8fe0ff'); closePanel(); } return; }
  else if (a === 'pfnew') { pfPick(() => pickNew(`잿빛왕관-${S.slot + 1}.txt`)); return; }
  else if (a === 'pfold') { pfPick(pickOld); return; }
  else if (a === 'pfres') { pfAsked = true; pf.resume(); return; }
  else if (a === 'pfoff') { pf.unlink(); return; }
  else if (a === 'pfmine') { if (!pfArm) pfArm = true; else pf.keepMine(); }
  else if (a === 'pfread') { if (pf.other && S.importSave(pf.other.code)) location.reload(); else msg('불러오지 못했다. 지금 저장은 그대로다.', '#ff8a7a'); return; }
  else if (a === 'cfile') {   // 직업 고르기에서 바로: 아직 잃을 캐릭터가 없으니 묻지 않고 불러옴
    const use = (t: string) => { if (S.importSave(t.trim())) location.reload(); else msg('게임 저장 파일이 아니다.', '#ff8a7a'); };
    if (pf.st !== 'no') pfPick(pickOld).then(() => { if (pf.other) use(pf.other.code); });
    else { const i = document.createElement('input'); i.type = 'file'; i.accept = '.txt,text/plain'; i.onchange = () => { i.files?.[0]?.text().then(use); }; i.click(); }
    return;
  }
  else if (a === 'xcopy') { const t = document.getElementById('xout') as HTMLTextAreaElement; t.select(); (navigator.clipboard?.writeText(t.value) ?? Promise.reject()).then(() => msg('저장 코드를 복사했다.', '#4fd1a5'), () => { try { document.execCommand('copy'); msg('저장 코드를 복사했다.', '#4fd1a5'); } catch { msg('복사가 안 돼요. 코드를 길게 눌러 직접 복사하세요.', '#ff8a7a'); } }); return; }
  else if (a === 'xin') {
    const t = document.getElementById('xin') as HTMLTextAreaElement | null, code = (t?.value ?? xIn).trim();
    if (code !== xIn.trim()) xArm = false;
    xIn = code; const d = decodeSave(code, c => !!CLS[c as ClsId]);
    if (!d) { xArm = false; xMsg = code ? '코드가 올바르지 않아요. 끝까지 빠짐없이 복사했는지 확인하세요. 지금 저장은 그대로예요.' : '코드를 먼저 붙여 넣으세요.'; }
    else if (!xArm) { xArm = true; xMsg = `코드: ${CLS[d.cls as ClsId].n} Lv ${d.lv}. 지금 슬롯(${CLS[P.cls].n} Lv ${P.lv})을 덮어씁니다.`; }
    else if (S.importSave(code)) { location.reload(); return; }
    else { xArm = false; xMsg = '저장하지 못했어요(브라우저 저장 공간). 지금 저장은 그대로예요.'; }
  }
  else if (a === 'full') toggleFull();
  else if (a === 'zin') scene.zoom = Math.min(3, scene.zoom + .15); else if (a === 'zout') scene.zoom = Math.max(.6, scene.zoom - .15);
  else if (a === 'bak') { if (!bakArm) { bakArm = true; renderPanel(); return; } if (S.restoreBackup()) { location.reload(); return; } bakArm = false; }
  else if (a === 'reset') { if (!resetArm) { resetArm = true; renderPanel(); return; } S.resetSave(); location.reload(); }
  if (pmode) renderPanel();
}
document.addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-a]'); if (b) { if (!['attack', 'sk', 'use'].includes(b.dataset.a!)) A.sfx('ui'); act(b.dataset.a!, b.dataset.v); b.blur(); } });
panel.addEventListener('change', e => {   // 44 파일 열기: 내용을 불러오기 칸에 채움(덮어쓰기는 기존처럼 두 번 확인)
  const el = e.target as HTMLInputElement; if (el.id !== 'xfilein' || !el.files?.[0]) return;
  el.files[0].text().then(t => { xIn = t.trim(); xArm = false; xMsg = '파일을 읽었어요. 불러오기를 누르세요.'; renderPanel(); });
});
panel.addEventListener('input', e => {
  const el = e.target as HTMLInputElement; if (el.id === 'rnick') { setNick(el.value); return; } if (el.id === 'xin') { xIn = el.value; xArm = false; return; }
  if (el.dataset.opt) { P.opt.hp = +el.value / 100; (el.closest('li')!.querySelector('.vv') as HTMLElement).textContent = el.value + '%'; return; }
  if (!el.dataset.vol) return;
  A.setVol(el.dataset.vol as 'bgm' | 'sfx' | 'amb', +el.value / 100); (el.closest('li')!.querySelector('.vv') as HTMLElement).textContent = el.value;
  if (el.dataset.vol === 'sfx') A.sfx('coin');
});
// 브라우저 정책: 첫 터치·키 입력 뒤에만 소리를 켤 수 있다
addEventListener('pointerdown', () => A.unlock(), { capture: true }); addEventListener('keydown', () => A.unlock(), { capture: true });
addEventListener('visibilitychange', () => A.pause(document.hidden));
// 203 화면 켜 두기: 열 때·돌아올 때·터치할 때, 그리고 5초마다(화면이 꺼지는 가장 짧은 시간 15초보다 짧게) 켜져 있는지 봄
const awake = new Awake(browserEnv()); awake.onChange = () => { const e = document.getElementById('awk'); if (e) e.textContent = awakeWord(awake.state); };
void awake.want(); setInterval(() => void awake.want(), 5000); addEventListener('visibilitychange', () => void awake.want()); addEventListener('pointerdown', () => void awake.want(), { capture: true });
// 장면 이펙트에 맞춰 효과음
function fxSound(f: S.Fx) {
  if (f.k === 'flash') { const g = $('game'); g.classList.remove('flash'); void g.offsetWidth; g.classList.add('flash'); return; }
  A.setEar(P.x, P.y); if (f.k === 'warn') { A.sfx('ui'); return; }
  if (f.k === 'hit') A.sfx(f.c === '#ffd24a' ? 'crit' : 'hit', f.big ? 0 : P.cls === 'archer' ? 1 : P.cls === 'mage' ? 2 : 0, f.mk, f);   // 닿은 무기: 칼 0 · 화살 1 · 마법 2
  else if (f.k === 'die') { A.sfx('die', 0, f.mk, f); const ak = f.ak ?? f.mk; if (ak && AURA[ak]) A.sfx('bossout', 0, ak, f); }
  else if ((f.k === 'boom' || f.k === 'zap') && f.mk && AURA[f.mk]) A.sfx('bhit', (f.r ?? 0) > 2 ? 1 : 0, f.mk, f);
  else if (f.k === 'boom' && f.mk && SMK.has(f.mk)) A.sfx(f.mk === 'sward' ? 'zap' : 'hit', 0, 'dknight', f);
  else if (f.k === 'boom' && f.mk && VMK.has(f.mk)) { if (f.mk === 'vfire' && Math.random() < .3) A.sfx('hit', 0, 'imp', f); }   // 180 소리는 몸짓이 맡음
  else if (f.k === 'skill') { if (skSnd(f.id)) A.sfx('sk_' + f.id, 0, '', ['firewall', 'trap', 'venom', 'prey', 'ember', 'cage', 'gravity', 'skyfall', 'hawk', 'reckon'].includes(f.id) ? { x: f.tx, y: f.ty } : f); }   // 187 스킬마다 제 소리
  else if (f.k === 'pet') A.sfx('pt_' + f.id, 0, '', f);   // 255
  else if (f.k === 'fskill') A.sfx('fs_' + f.id, f.t, '', f);   // 241 변신 전용 스킬
  else if (f.k === 'trait') A.sfx('tr_' + f.id, 0, '', f);   // 238 무기 특기
  else if (f.k === 'field') { if (f.id !== 'firewall') A.sfx('sk_domt', 0, '', f); }
  else if (f.k === 'slash' && f.id === 'ctr') A.sfx('sk_ctr', 0, '', f);
  else if ((f.k === 'slash' || f.k === 'spin' || f.k === 'lvl') && f.id && skSnd(f.id)) { /* 'skill' 이 냄 */ }
  else if (f.k === 'boom' || f.k === 'slash' || f.k === 'spin' || f.k === 'heal' || f.k === 'quest' || f.k === 'warp') A.sfx(f.k, 0, '', f);
  else if (f.k === 'form') { if (f.how !== 'out') A.nearForm(f.mon); A.sfx('form', f.how === 'out' ? 1 : f.how === 'swap' ? 2 : 0, f.mon, f); }   // 199 새 몸의 목소리
  else if (f.k === 'lvl') A.sfx(f.c ? 'heal' : 'lvl');   // 색이 있으면 용병이 일어남
  else if (f.k === 'enchant') A.sfx(f.ok ? 'enchantOk' : 'enchantNo');
}

/* ---------- 전체화면 · 가로 고정 ---------- */
type FsDoc = Document & { webkitFullscreenElement?: Element };
function toggleFull() {
  if (document.fullscreenElement || (document as FsDoc).webkitFullscreenElement) { fullOff = true; document.exitFullscreen?.().catch(() => { }); return; }
  fullOff = false; goFull(true);
}
function goFull(loud: boolean) {
  // 212 게임 칸이 아니라 문서 전체를: 전체화면이 된 요소는 브라우저가 돌림(transform)을 없애서, 가로로 못 잠그는 곳(카카오톡 안 브라우저 등)에서 세로로 풀리고 단추가 겹쳤음
  const p = document.documentElement.requestFullscreen?.({ navigationUI: 'hide' });
  if (!p) { if (loud) msg('이 브라우저에서는 전체화면을 지원하지 않습니다.', '#a99fae'); return; }
  p.then(() => { (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape')?.catch(() => { }); }, () => { if (loud) msg('전체화면으로 전환하지 못했습니다.', '#a99fae'); });   // 가로 잠금을 못 해도 화면을 돌려 보여 주므로(rot.ts) 알리지 않음
}
const touchDev = matchMedia('(pointer: coarse)').matches;
/** 단추로 직접 나갔으면 이번에는 다시 켜지 않음 */
let fullOff = false, fullAt = -1e9;
/** 189 터치 기기: 설치한 앱은 켜자마자 전체화면(manifest), 브라우저는 첫 터치에. 손을 뗄 때만 허락되므로 pointerup 이며(댈 때 요청해 늘 거절되던 문제), 거절되거나 앱을 오가며 풀리면 다음 터치에 다시 */
addEventListener('pointerup', () => {
  const covers = Math.min(innerWidth, innerHeight) >= Math.min(screen.width, screen.height) - 2, typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? '');
  if (SPEED || !touchDev || fullOff || covers || typing || document.fullscreenElement || (document as FsDoc).webkitFullscreenElement || performance.now() - fullAt < 3000) return;
  fullAt = performance.now(); goFull(false);
}, { capture: true });

/* ---------- HUD ---------- */
const skBtn = [0, 1, 2, 3, 4, 5].map(i => document.querySelector<HTMLElement>(`.sk.s${i}`)!);   // 55 단축 6칸(S.bar())
let lastQ = '', lastBuf = '';
/** 14b 버프 표시(남은 분:초) */
const BUF_N: Record<string, [string, string]> = { h1: ['가속', '#c9d6a0'], h2: ['공속', '#ff9a6a'], h2c: ['시전', '#b0a0ff'], cry: ['함성', '#ff8a6a'], msh: ['보호막', '#8ab8ff'], grd: ['수호', '#ffe08a'], blk: ['막기', '#9fc8ff'], form: ['변신', '#e0a0ff'], ctr: ['반격', '#d8e4ff'], fcs: ['집중', '#ffe08a'], ral: ['가호', '#8affc0'], star: ['별의 기운', '#ffe6a0'] };
const slowTxt = () => P.slowT > 0 ? `<span style="color:#9fe8ff">둔화 ${Math.ceil(P.slowT)}</span>` : '';
document.querySelectorAll<HTMLElement>('[data-ui]').forEach(e => e.style.setProperty('--ic', `url(${uiUrl(e.dataset.ui!)})`)); document.querySelectorAll<HTMLElement>('[data-ic]').forEach(e => e.style.setProperty('--ic', `url(${iconUrl(e.dataset.ic!)})`));
/** 지금 입은 모습 사진(v86): 직업·무기·갑옷이 바뀌면 조금 뒤(3D 가 새 모양을 입은 다음) 다시 찍어 초상·가방·캐릭터 선택에 씀. 2D 화면은 그림 초상 */
let dollUrl = '', dollKey = '', dollAt = 0;
function dollTick() {
  const k = `${lookId(P.cls, P.sex)}|${wepLook(LK.wep)}|${LK.arm?.id}|${!!(scene as unknown as { faceOn?: boolean } | null)?.faceOn}`; if (k !== dollKey) { dollKey = k; dollAt = performance.now() + 700; dollUrl = ''; $('hPor').style.backgroundImage = `url(${portrait(P.cls, lookId(P.cls, P.sex))})`; document.querySelector<HTMLElement>('.atk')!.style.setProperty('--ic', `url(${uiUrl('atk_' + P.cls)})`); }
  if (!dollAt || performance.now() < dollAt) return;   // 실제 시간으로 잼: 느린 기기에서 화면 수로 세면 몇십 초 걸렸음
  const s3 = scene as unknown as { shot?: (w: number, h: number, bust: boolean) => string | null } | null; if (!s3?.shot) return;
  const b = s3.shot(96, 96, true); if (!b) { dollAt = performance.now() + 500; return; } dollAt = 0;
  $('hPor').style.backgroundImage = `url(${b})`; dollUrl = s3.shot(190, 250, false) ?? ''; if (pmode === 'inv' || pmode === 'slot') dirty = true;
}
/** 215 5분마다 크게 떴다가 위로 올라가며 사라짐. 누르기를 막지 않음 */
const playPop = (t: string, k = '게임한 시간') => { document.querySelector('.ptpop')?.remove(); const d = document.createElement('div'); d.className = 'ptpop'; d.innerHTML = `<small>${k}</small><b>${t}</b>`; d.onanimationend = e => { if (e.target === d) d.remove(); }; game.append(d); A.sfx('quest'); };
/** 215 게임 경과 시간 */ const play = new PlayTime(Date.now(), (() => { try { return localStorage; } catch { return undefined; } })());
function hud() {
  if (play.tick(Date.now())) playPop(playWord(play.ms));
  const mh = S.maxHp(), mp = S.maxMp(), nx = S.need(P.lv); P.hp = Math.min(P.hp, mh);
  $('hLv').textContent = String(P.lv); $('hCls').textContent = S.cls().n; $('hGold').textContent = `${P.gold.toLocaleString()} G`; $('hPow').textContent = S.power().toLocaleString();
  $('bHp').style.width = P.hp / mh * 100 + '%'; $('tHp').textContent = `${Math.ceil(P.hp)} / ${mh}`;
  $('bMp').style.width = P.mp / mp * 100 + '%'; $('tMp').textContent = `${Math.floor(P.mp)} / ${mp}`;
  paceTick(); const pw = P.auto ? paceWord(paceMin()) : ''; $('bXp').style.width = P.xp / nx * 100 + '%'; $('tXp').textContent = `Lv ${P.lv}  ·  ${(P.xp / nx * 100).toFixed(2)}%  ·  ${pw ? `다음 레벨 ${pw}  ·  ` : ''}플레이 ${playWord(play.ms)}${kid && kid.st.left < Infinity ? `  ·  ${Math.max(0, Math.ceil(kid.st.left / 60))}분 남음` : ''}`; $('mailB').hidden = !kid?.mails.length;
  $('cRed').textContent = String(P.inv.red || 0); $('cBlue').textContent = String(P.inv.blue || 0); $('cRet').textContent = String(P.inv.ret || 0);
  const bufTxt = Object.entries(BUF_N).filter(([k]) => (P.bufs[k] || 0) > 0).map(([k, [n, c]]) => `<span style="color:${c}">${n} ${Math.floor(P.bufs[k] / 60)}:${String(Math.floor(P.bufs[k] % 60)).padStart(2, '0')}</span>`).join('') + slowTxt();
  if (bufTxt !== lastBuf) { const n = $('hBuf').children.length; lastBuf = bufTxt; $('hBuf').innerHTML = bufTxt; if ($('hBuf').children.length > n) trimLog(); }
  $('bAuto').classList.toggle('on', P.auto); A.setBattle(P.cT > 0); if (P.lv >= 15) A.nearForm((S.formList().find(f => f.id === P.form && P.lv >= f.lv) ?? S.formList().filter(f => P.lv >= f.lv).at(-1))?.mon ?? ''); A.setNight(nightAt(scene.time).night); A.near(S.mons.filter(m => !m.dead && Math.hypot(m.x - P.x, m.y - P.y) < 16).map(m => m.key));
  dollTick();
  const bar = S.bar(), my = S.mySkills();
  skBtn.forEach((b, i) => { const s = my.find(x => x.id === bar[i]); b.hidden = !s; if (!s) return;
    const lock = P.lv < s.lv, cd = Math.max(0, P.scd[s.id] || 0);
    if (b.dataset.id !== s.id) { b.dataset.v = s.id; b.dataset.id = s.id; b.dataset.n = s.n.replace(/[ ·].*$/, '').slice(0, 2); b.style.setProperty('--sc', s.col); b.style.setProperty('--ic', `url(${skillUrl(s.id)})`); }   // data-id 기준(기사는 index.html data-v 가 처음부터 같아 아이콘이 안 붙던 버그)
    b.classList.toggle('lock', lock); b.classList.toggle('nomp', !lock && P.mp < s.mp);
    b.style.setProperty('--c', (cd / s.cd * 100).toFixed(1) + '%');
    b.querySelector('em')!.textContent = lock ? `Lv${s.lv}` : cd > 0 ? Math.ceil(cd) + '' : '';
    b.title = `${s.n} — ${s.desc} (마나 ${s.mp})`;
  });
  {   // 241 변신 전용 스킬 단추: 변신 중에만
    const b = $('bForm') as HTMLButtonElement, s = S.formSkNext(); b.hidden = !s; if (s) { const c = Math.max(0, P.scd[s.id] || 0), k = s.id + P.form; if (b.dataset.id !== k) { b.dataset.id = k; b.title = `${s.n} · ${s.d}`; b.style.setProperty('--sc', s.col); b.style.setProperty('--ic', `url(${formUrl(S.curForm()?.id ?? P.form, P.cls)})`); } b.classList.toggle('nomp', P.mp < s.mp); b.style.setProperty('--c', (c / s.cd * 100).toFixed(1) + '%'); b.querySelector('em')!.textContent = c > 0 ? Math.ceil(c) + '' : ''; }
  }
  // 퀘스트 카드
  const q = G.quest(), card = $('qCard');
  card.classList.toggle('on', P.qAuto); card.classList.toggle('done', G.questDone());
  const bi = q ? -1 : G.bountyNext(), bl = P.bounty.list, bb = bl[bi]; let bk: string | null = null;
  const qc = q ? G.questCh() : null;   // 111 장별 진행
  const qs = (qc ? ` · ${qc.ch}장 ${qc.n + 1}/${qc.of}` : '') + '|' + (q ? `${q.n}|${q.d}|${q.k === 'level' ? `Lv ${P.lv} / ${q.c}` : `${P.q.c} / ${q.c}`}`
    : bb ? `토벌 의뢰: ${MD[bb.k].n}|오늘의 의뢰 ${bl.filter(b => b.p >= b.c).length + 1} / ${bl.length}|${bb.p} / ${bb.c}`
    : (bk = G.bossNext()) ? `보스 현상금: ${MD[bk].n}|오늘의 의뢰 끝|`
    : '모든 퀘스트 완료|내일 새 의뢰|');
  if (qs !== lastQ) { lastQ = qs; const [c, n, d, p] = qs.split('|'); $('qC').textContent = c; $('qN').textContent = n; $('qD').textContent = d; $('qP').textContent = p; trimLog(); }
  { const b = $('nvB'), a = NV.nvNow(), y = NV.nvTry(), k = !a && !y ? '' : `<small>첫걸음 ${NV.nvDone()}/${NOVE.length}</small>${[y !== a ? y : null, a].map(g => g ? `<b>${g.n}${g.c > 1 ? `<i>${NV.nvN(g)}/${g.c}</i>` : ''}</b>` : '').join('')}`; b.hidden = !k; if (nvH !== k) { nvH = k; b.innerHTML = k; } }   // 289 첫걸음
  // 알림 배지
  const mis = G.missionReady() + (G.attendReady() ? 1 : 0) + G.achReady() + G.bountyReady() + (FE3.giftReady() ? 1 : 0), col = G.colReady();
  $('dMis').textContent = String(mis); $('dMis').classList.toggle('on', mis > 0);
  $('dCol').textContent = String(col); $('dCol').classList.toggle('on', col > 0);
  const m = P.tgt, tg = $('tgt');
  if (m && !m.dead) { tg.classList.add('on'); $('tgN').textContent = `${monName(m)} · Lv ${m.d.lv}`; tg.classList.toggle('wk', !!m.ph2); $('tgB').style.width = Math.max(0, m.hp) / m.mhp * 100 + '%'; } else tg.classList.remove('on');
  { const bh = $('bandHud'), k = BD.band.map(u => u.id).join(); if (bh.dataset.k !== k) { bh.dataset.k = k; bh.innerHTML = BD.band.map(u => `<span style="--sc:${u.d.c}"><i style="background-image:url(${mercUrl(u.id)})"></i><b><s></s></b></span>`).join(''); } BD.band.forEach((u, i) => { const e = bh.children[i] as HTMLElement; e.classList.toggle('down', u.down > 0); (e.querySelector('s') as HTMLElement).style.width = `${Math.round((u.down ? 1 - u.down / BAND.down : u.hp / u.mhp) * 100)}%`; }); }   // 179 용병 체력
  seasonHud(); const ab = $('arBar'), am = AR.AR.mode, dn = DP.DP.f; ab.classList.toggle('on', !!am || dn >= 0);
  if (!am && dn >= 0) $('arT').textContent = `지하 ${dn + 1}층${innerWidth < 860 ? '' : ' ' + DP.floorName(dn)} · ${P.depth.open >> dn & 1 ? '문 열림' : P.inv.dkey > 0 ? '던전 키 있음' : '던전 키 없음'}`;
  if (am) $('arT').textContent = coOn() && !FR.s ? `가족을 기다리는 중 ${Math.max(0, Math.ceil(FR.wait))} · ${FR.peers.size + 1}명` : am === 'tower' ? (AR.AR.next > 0 ? `타워 ${AR.AR.floor}층 돌파 · 다음 층 준비` : `타워 ${AR.AR.floor}층 · ${Math.ceil(AR.AR.t)}초`) : am === 'duel' ? (DU.res ? (DU.res === 'win' ? '승리!' : DU.res === 'lose' ? '패배' : '무승부') : DU.wait > 0 ? `대전 시작 ${Math.ceil(DU.wait)}` : `나 ${Math.ceil(DU.hp * 100)}% · ${DU.nick} ${Math.ceil(DU.eh * 100)}% · ${Math.max(0, Math.ceil(AR.AR.t))}초`) : am === 'rush' ? `${coOn() ? '함께 ' : ''}건틀릿 ${RS.n}마리 연속 · ${Math.max(0, Math.ceil(AR.AR.t))}초` : am === 'season' ? `시즌 ${SST.f}층 · ${Math.max(0, Math.ceil(AR.AR.t))}초` : am === 'trial' ? `${coOn() ? '함께 ' : ''}크루서블 ${TS.n}단계 · 방 ${TS.room}/3 · ${Math.floor(AR.AR.t / 60)}:${String(Math.floor(AR.AR.t % 60)).padStart(2, '0')}` : am === 'band' ? `깃발 임무 ${AR.AR.floor > BAND.waves ? '밴딧 캡틴' : `${AR.AR.floor}/${BAND.waves}`} · ${Math.ceil(AR.AR.t)}초` : am === 'vargos' ? `바르고스 · ${Math.floor(AR.AR.t / 60)}:${String(Math.floor(AR.AR.t % 60)).padStart(2, '0')}` : am === 'siege' ? `${SI.siegeLine()} · ${Math.floor(AR.AR.t / 60)}:${String(Math.floor(AR.AR.t % 60)).padStart(2, '0')}` : am === 'hard' ? `강화 ${MD[AR.AR.keys[0]].n} · ${Math.ceil(AR.AR.t)}초` : am === 'fam' ? `가족 레이드 · ${FR.peers.size + 1}명 · ${Math.floor(AR.AR.t / 60)}:${String(Math.floor(AR.AR.t % 60)).padStart(2, '0')}` : am === 'raid' ? `레이드 ${MD[AR.AR.keys[0]].n} · ${Math.ceil(AR.AR.t)}초` : am === 'beacon' ? `봉화 ${MD[AR.AR.keys[0]].n} · ${Math.ceil(AR.AR.t)}초` : am === 'dusk' ? `더스크 필드 · ${Math.floor(AR.AR.t / 60)}:${String(Math.floor(AR.AR.t % 60)).padStart(2, '0')} · ${AR.AR.kills}마리` : `엠버 리프트 · ${Math.ceil(AR.AR.t)}초 · ${AR.AR.kills}마리`;
  const ph = (scene.time / 240) % 1; $('clock').textContent = P.zone === 5 || P.zone === 7 || P.zone === 8 || P.zone === 10 || P.zone === 12 || P.zone === 14 || P.zone === 16 || P.zone === 18 || P.zone === 20 || P.zone === 22 || P.zone === 24 || P.zone === 26 || P.zone === 28 || P.zone === 30 || P.zone === 32 || P.zone === 34 || P.zone === 36 || P.zone === 38 || P.zone === 40 || P.zone === 42 || P.zone === 44 || P.zone === 46 || P.zone >= 48 && P.zone < 56 || P.zone === 57 || P.zone === 59 ? '지하' : ph > .55 && ph < .96 ? '밤' : ph > .45 ? '해질녘' : '낮'; { const wt = weatherText(P.zone, Date.now() / 1000); if (wt) $('clock').textContent += ` · ${wt}`; }   // 94 날씨 표시
  if (dirty && pmode && pmode !== 'help' && pmode !== 'offline' && pmode !== 'xfer' && document.activeElement?.id !== 'rnick') { if (panelPress) return; renderPanel(); } dirty = false; encView();   // 63 누르는 중이면 다음 프레임으로 미룸
}
/* ---------- 미니맵(아이소 다이아몬드) ---------- */
const mm = $('mm') as HTMLCanvasElement, mg = mm.getContext('2d')!;
// 지상과 지하를 따로 그려 두고, 플레이어가 있는 층을 보여 준다
const MC: Record<number, string> = { [Tl.G]: '#4e7a3a', [Tl.PA]: '#9a8458', [Tl.WA]: '#2c6a96', [Tl.TR]: '#25461f', [Tl.ST]: '#8a8278', [Tl.WL]: '#5d5751', [Tl.DK]: '#2f4d2c', [Tl.AS]: '#5a4038', [Tl.FO]: '#7cc8ff', [Tl.RK]: '#2a201e', [Tl.HS]: '#a8473a', [Tl.VD]: '', [Tl.DF]: '#6a6080', [Tl.DW]: '#2a2434' };
function mmBase(y0: number, y1: number) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 170; const g = c.getContext('2d')!, off = y0 === 0 ? 0 : y0 === GH ? 20 : y0 === G3 ? 40 : 10;   // G2·G4(60행)는 10
  for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) { const col = MC[map[y * W + x]]; if (!col) continue; g.fillStyle = col; g.beginPath(); const cx = 160 + (x - (y - y0)) * 2, cy = 5 + off + (x + y - y0); g.moveTo(cx, cy); g.lineTo(cx + 2, cy + 1); g.lineTo(cx, cy + 2); g.lineTo(cx - 2, cy + 1); g.fill(); }
  return c;
}
const bases = [mmBase(0, GH), mmBase(GH, G2), mmBase(G2, G3), mmBase(G3, G4), mmBase(G4, G5), mmBase(G5, G6), mmBase(G6, G7), mmBase(G7, G8), mmBase(G8, G9), mmBase(G9, G10), mmBase(G10, G11), mmBase(G11, G12), mmBase(G12, G13), mmBase(G13, G14), mmBase(G14, G15), mmBase(G15, G16), mmBase(G16, G17), mmBase(G17, G18), mmBase(G18, G19), mmBase(G19, G20), mmBase(G20, G21), mmBase(G21, G22), mmBase(G22, G23), mmBase(G23, G24), ...DP.DEPTHS.map(f => mmBase(f.y0, f.y0 + 60)), mmBase(G25, G26), mmBase(G26, G27), mmBase(G27, G28), mmBase(G28, G29), mmBase(G29, G30), mmBase(G30, G31), mmBase(G31, G32), mmBase(G32, H)];
const Y0 = [0, GH, G2, G3, G4, G5, G6, G7, G8, G9, G10, G11, G12, G13, G14, G15, G16, G17, G18, G19, G20, G21, G22, G23, ...DP.DEPTHS.map(f => f.y0), G25, G26, G27, G28, G29, G30, G31, G32], OFF = [0, 20, 10, 40, ...Array(35).fill(10)];   // 층별 미니맵 시작 행·세로 여백
// 미니맵을 누르면 그 지점으로 걸어감 (pt의 역변환)
mm.addEventListener('pointerdown', e => {
  e.stopPropagation(); const r = grect(mm), q = gp(e.clientX, e.clientY), w = worldOf(P.y), y0 = Y0[w], off = OFF[w];
  const X = (q.x - r.left) / r.width * 320, Y = (q.y - r.top) / r.height * 170, a = (X - 160) / 2, b = Y - 5 - off;
  const x = (a + b) / 2, y = (b - a) / 2 + y0;
  if (x < 0 || x >= W || worldOf(y) !== w || y < 0 || y >= H) return;
  P.qAuto = false; P.tgt = null; P.npc = false;
  // 막힌 칸이면 주변에서 걸을 수 있는 칸을 찾음
  for (let rr = 0; rr < 4; rr++) for (let k = 0; k < 12; k++) { const tx = x + Math.cos(k / 12 * 6.28) * rr, ty = y + Math.sin(k / 12 * 6.28) * rr; if (S.walkTo(tx, ty)) { msg('미니맵 지점으로 이동', '#a99fae'); dirty = true; return; } }
  msg('그곳으로는 갈 수 없다.', '#a99fae');
});
function drawMini() {
  const w = worldOf(P.y), y0 = Y0[w], off = OFF[w];
  mg.clearRect(0, 0, 320, 170); mg.drawImage(bases[w], 0, 0);
  const pt = (x: number, y: number) => [160 + (x - (y - y0)) * 2, 5 + off + (x + y - y0)];
  const q = G.quest(), qk = q?.k === 'kill' ? q.t : '';
  for (const m of S.mons) { if (m.dead || worldOf(m.y) !== w) continue; const [x, y] = pt(m.x, m.y); mg.fillStyle = m.d.boss ? '#ff3b2f' : m.key === qk ? '#ffd27a' : '#ff7070cc'; const r = m.d.boss ? 7 : m.key === qk ? 3.5 : 2.5; mg.fillRect(x - r / 2, y - r / 2, r, r); }
  for (const po of portals) if (worldOf(po.y) === w) { const [x, y] = pt(po.x, po.y); mg.fillStyle = '#c8a0ff'; mg.beginPath(); mg.arc(x, y, 4, 0, 7); mg.fill(); }
  if (DP.DP.f >= 0) { const f = DP.DEPTHS[DP.DP.f], i = DP.DP.f, dot = (p: { x: number; y: number }, c: string, r: number) => { const [x, y] = pt(p.x, p.y); mg.fillStyle = c; mg.fillRect(x - r / 2, y - r / 2, r, r); };   // 지하던전: 횃대·잠긴 문·열린 숨은 방
    f.braz.forEach((b, j) => dot(b, DP.isLit(i, j) ? '#ffa040' : '#6a5a50', 6)); if (!(P.depth.open >> i & 1)) for (const p of f.gate) dot({ x: p.x + .5, y: p.y + .5 }, '#ff5038', 4); if (P.depth.sec >> i & 1 && !(P.depth.box >> i & 1)) dot(f.chest, '#ffe070', 6); }
  if (SI.SS.on) { const g = SI.siegeGoal(), [x, y] = pt(g.x, g.y); mg.strokeStyle = '#ffd27a'; mg.lineWidth = 2; mg.beginPath(); mg.arc(x, y, 7, 0, 7); mg.stroke(); }   // 181 다음 목표
  if (!w) { const [nx, ny] = pt(S.NPC.x, S.NPC.y); mg.fillStyle = '#e8c15a'; mg.fillRect(nx - 2.5, ny - 2.5, 5, 5); }
  if (RO3.RS.k && worldOf(RO3.RS.y) === w) { const [x, y] = pt(RO3.RS.x, RO3.RS.y); mg.save(); mg.translate(x, y); mg.rotate(Math.PI / 4); mg.fillStyle = '#ffd23c'; mg.strokeStyle = '#3a2400'; mg.lineWidth = 2; mg.fillRect(-5, -5, 10, 10); mg.strokeRect(-5, -5, 10, 10); mg.restore(); }   // 258
  for (const m of MT.list) if (worldOf(m.pos!.y) === w) { const [x, y] = pt(m.pos!.x, m.pos!.y); mg.fillStyle = '#5fd0ff'; mg.beginPath(); mg.arc(x, y, 5, 0, 7); mg.fill(); mg.strokeStyle = '#000'; mg.lineWidth = 1.5; mg.stroke(); }   // 216 가족
  const [px, py] = pt(P.x, P.y); mg.fillStyle = '#fff'; mg.beginPath(); mg.arc(px, py, 4, 0, 7); mg.fill(); mg.strokeStyle = '#000'; mg.lineWidth = 1.5; mg.stroke();
}

/* ---------- 입력: 키보드 ---------- */
const K: Record<string, boolean> = {};
const joy = { on: false, x: 0, y: 0 };
const axis = () => {
  if (joy.on) { S.input.kx = joy.x; S.input.ky = joy.y; return; }
  S.input.kx = (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0); S.input.ky = (K.s || K.arrowdown ? 1 : 0) - (K.w || K.arrowup ? 1 : 0);
};
FU.fishInit(game, $('fishB'), () => { openPanel('col'); tab = 'dex'; dcat = 'fish'; renderPanel(); });
addEventListener('keyup', e => { if (e.key === ' ' && FU.FS.ph) fishHold(false); });
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || /^(TEXTAREA|SELECT)$/.test((e.target as HTMLElement)?.tagName ?? '') || (e.target as HTMLInputElement)?.type === 'text') return;   // 190 글자를 치거나 복사(Ctrl+C)할 때 단축키가 먹던 문제
  const k = e.key.toLowerCase();
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { K[k] = true; axis(); if (k.startsWith('arrow')) e.preventDefault(); return; }
  const sk = ['3', '4', '5', '6', '7', '8'].indexOf(k);
  if (sk >= 0) { const id = S.bar()[sk]; if (id) S.useSkill(id); }
  else if (k === '1') S.useItem('red'); else if (k === '2') S.useItem('blue'); else if (k === 'r') S.useItem('ret');
  else if (k === ' ') { e.preventDefault(); if (FU.FS.ph) { if (!e.repeat) fishHold(true); } else S.attackNearest(); }
  else if (k === 'f') act('auto'); else if (k === 'i') act('p', 'inv'); else if (k === 'k') act('p', 'skill'); else if (k === 'c') act('p', 'col'); else if (k === 'm') act('p', 'mission'); else if (k === 'h') act('p', 'help');
  else if (k === '9') act('fsk');
  else if (k === 'escape') closePanel(); else if (k === '=' || k === '+') act('zin'); else if (k === '-') act('zout');
});
addEventListener('keyup', e => { K[e.key.toLowerCase()] = false; axis(); });
addEventListener('blur', () => { for (const k in K) K[k] = false; joy.on = false; axis(); S.input.hold = null; });

/* ---------- 입력: 가상 조이스틱 ---------- */
{
  const el = $('joy'), baseEl = $('jbase'), knob = $('jknob'); let id = -1;
  const move = (e: PointerEvent) => {
    const r = grect(baseEl), R = r.width / 2, cx = r.left + R, cy = r.top + R, q = gp(e.clientX, e.clientY);
    let dx = q.x - cx, dy = q.y - cy; const d = Math.hypot(dx, dy), lim = R * .78;
    if (d > lim) { dx *= lim / d; dy *= lim / d; }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    const k = Math.hypot(dx, dy) / lim; joy.on = k > .18; joy.x = joy.on ? dx / lim : 0; joy.y = joy.on ? dy / lim : 0; axis();
  };
  el.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; try { el.setPointerCapture(id); } catch { /* 무시 */ } el.classList.add('on'); if (!panel.hidden && pmode !== 'help') closePanel(); move(e); });
  el.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); });
  const end = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; el.classList.remove('on'); knob.style.transform = ''; joy.on = false; joy.x = joy.y = 0; axis(); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}

/* ---------- 입력: 화면 터치·클릭 ---------- */
const clampZ = (z: number) => Math.max(.6, Math.min(3, z));
function bindCanvas(cv: HTMLCanvasElement) {
  const pts = new Map<number, { x: number; y: number }>();
  let pinch: { d: number; z: number } | null = null;
  const spread = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown', e => {
    if (e.button > 0) return; e.preventDefault();
    pts.set(e.pointerId, gp(e.clientX, e.clientY)); try { cv.setPointerCapture(e.pointerId); } catch { /* 합성 이벤트 등 */ }
    if (pts.size === 2) { pinch = { d: spread(), z: scene.zoom }; S.input.hold = null; return; }   // 두 손가락: 확대/축소만
    if (pts.size > 2) return;
    if (!panel.hidden && pmode !== 'help') { closePanel(); return; } if (P.dead) return;
    const pk = scene.pick(e.clientX, e.clientY, e.pointerType === 'touch');
    if (P.qAuto) { P.qAuto = false; dirty = true; }       // 직접 조작하면 퀘스트 자동 진행만 멈춤
    if (pk.mon) { S.tapMon(pk.mon); return; }
    if ('roam' in pk && pk.roam) { RO3.tapRoam(); return; } if ('fest' in pk && pk.fest && !pk.mon) { FE3.tapFest(); return; } if (pk.npc) { S.clickNpc(); return; }
    if (pk.folk >= 0) { const who = folk[pk.folk].n, st = SDE.sideOf(who)?.st; scene.talk(pk.folk); A.sfx('talk'); if (st && st !== 'end' && st !== 'wait' || SDE.errandFor(who)) { sideWho = who; openPanel('side'); } return; }
    S.clickGround(pk.tile.x, pk.tile.y); S.input.hold = pk.tile; S.input.holdT = .3;
  });
  cv.addEventListener('pointermove', e => {
    if (pts.has(e.pointerId)) pts.set(e.pointerId, gp(e.clientX, e.clientY));
    if (pinch && pts.size === 2) { scene.zoom = clampZ(pinch.z * spread() / pinch.d); return; }
    const pk = scene.pick(e.clientX, e.clientY, e.pointerType === 'touch');
    if (e.pointerType !== 'touch') { scene.hover = pk.mon; game.classList.toggle('onmon', !!pk.mon); }
    if (S.input.hold) S.input.hold = pk.tile;
  });
  const up = (e: PointerEvent) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) S.input.hold = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); scene.zoom = clampZ(scene.zoom * (e.deltaY > 0 ? .9 : 1.1)); }, { passive: false });
}

/* ---------- 시작 ---------- */
watchInstall(() => { dirty = true; });
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => { /* 지원 안 함 */ }));
(async () => {
  try { await Promise.all([document.fonts.load('20px "Black Han Sans"'), document.fonts.load('15px "Gowun Dodum"'), document.fonts.load('700 20px "Noto Serif KR"'), document.fonts.load('500 15px "Noto Sans KR"')]); } catch { /* 글꼴 없이 진행 */ }
  if (OPS) { $('loading').remove(); await (await pairUi()).ops(() => { location.href = location.pathname; }); return; }
  if (!SPEED && isKid()) kid = await (await pairUi()).gate(() => { const s = S.slotInfo(S.slot); return { lv: s?.lv ?? 0, cls: s?.cls ?? '', z: 0 }; });   // 270 짝지은 아이 폰: 지금 해도 되는 때인지 먼저 봄
  if (!BENCH) S.claimLive();   // 저장을 읽기 전에(190): 읽은 뒤 알리면, 불러오는 동안 먼저 연 창이 얻은 것을 이 창이 덮어 버림
  const was = S.storedSave(), had = S.load();
  if (!SPEED) try { if (Date.now() - Number(sessionStorage.getItem(SPEED_BACK) || 0) < 6e5) P.ts = Date.now(); sessionStorage.removeItem(SPEED_BACK); sessionStorage.removeItem(SPEED_GO); } catch { /* 무시 */ }   // 293 속도를 재고 온 시간은 휴식 보상으로 치지 않음(재기 전과 똑같게)
  off = had ? G.offline() : null;
  G.initProgress();
  const prog = (p: number, m: string) => { $('ldBar').style.width = p * 100 + '%'; $('ldMsg').textContent = m; };
  if (Q3D) {
    try { const s3 = new (await load3D!).Scene3D(); await s3.init(game, prog); scene = s3 as unknown as Scene; }
    catch (e) { console.error(e); game.querySelector('canvas')?.remove(); scene = await new2D(); await scene.init(game, prog); msg('3D 화면을 켜지 못해 2D 로 열었다: ' + ((e as Error).message || e), '#ff8a7a'); }
  } else { scene = await new2D(); await scene.init(game, prog); }
  bindCanvas(scene.app.canvas); if (Q3D) (scene as unknown as { myName: () => string }).myName = () => nickSet ? nick : CLS[P.cls].n;
  const again = (t: string, b: string) => { if ($('again')) return; const d = document.createElement('div'); d.id = 'again'; d.innerHTML = `<p>${t}</p><button>${b}</button>`; d.querySelector('button')!.onclick = () => location.reload(); document.body.append(d); };   // 저장하지 않고 다시 읽음: 다른 창에서 더 나아간 저장을 덮지 않게
  // 189 그래픽 장치가 끊기면(메모리 부족 등) 화면이 하얘진 채 남던 문제: 저장하고 가벼운 화질로 다시 엶. 5분에 세 번 넘으면 2D 로
  if (Q3D) (scene as unknown as { onLost: () => void }).onLost = () => {
    S.save(); localStorage.removeItem(Q3D_KEY); localStorage.setItem(AUTO_KEY, '3'); const L = (JSON.parse(sessionStorage.getItem('ac.lost') || '[]') as number[]).filter(t => Date.now() - t < 3e5); L.push(Date.now()); sessionStorage.setItem('ac.lost', JSON.stringify(L));
    const go = () => { if (document.hidden) { addEventListener('visibilitychange', go, { once: true }); return; } if (L.length > 3) location.search = '?2d'; else location.reload(); }; setTimeout(go, 600);
  };
  if (Q3D && (scene as unknown as { lost?: boolean }).lost) (scene as unknown as { onLost: () => void }).onLost();   // 불러오는 중에 이미 끊겼으면
  { const hf = scene.handleFx.bind(scene); scene.handleFx = (f: S.Fx) => { if (f.k === 'enchant' && f.r) encAt = performance.now(); if (f.k === 'die') streakKill(); fxSound(f); hf(f); }; }
  if (gsize().h < 500) scene.zoom = 1;   // 휴대폰 가로: 조금 더 넓게
  // 297 첫 그림 몇 장(그래픽 장치가 재질을 준비하느라 가장 오래 멈추는 때)을 로딩 화면 뒤에서 그리고 나서 엶. 게임 계산은 아직 안 돎. 오래 걸려도 8초까지만
  if (Q3D && !document.hidden) { prog(1, '들판으로 나서는 중'); const tk = (scene as unknown as { app: { ticker: { ready: () => boolean } } }).app.ticker, t0 = performance.now(); for (let n = 0; performance.now() - t0 < 8000 && !document.hidden;) { scene.update(.016); await new Promise<void>(r => { const t = setTimeout(r, 1000); requestAnimationFrame(() => { clearTimeout(t); r(); }); }); if (tk.ready() && ++n > 5) break; } }
  const ld = $('loading'); ld.classList.add('go'); setTimeout(() => ld.remove(), 1000);   // 205 해 속으로 빨려 들어가며 들판이 열림(css .go)
  if (import.meta.env.PROD) setTimeout(preloadIcons, 5000);   // 작은 아이콘은 JS에 넣지 않으므로(vite.config) 설치 앱 오프라인용으로 미리 받아 캐시
  msg(had ? `돌아온 것을 환영한다, Lv ${P.lv} ${CLS[P.cls].n}여.` : '로아 빌리지에서 모험이 시작된다. 왼쪽 퀘스트 카드를 눌러 보자.', '#4fd1a5');
  if (Q3D) { const s3 = scene as unknown as { autoQ: boolean; q: number; onAutoQ: (q: number) => void }, say = (q: number) => msg(`화질을 「${Q3D_NAMES[q]}」로 맞췄다. (설정)`, '#a99fae'); s3.onAutoQ = say; if (s3.autoQ && s3.q > 0) say(s3.q); }
  const q = G.quest(); if (q) msg(`퀘스트: ${q.n}`, '#e8d6a8');
  clsPicked = had; if ([0, 1, 2].some(i => i !== S.slot && S.slotInfo(i))) queue.push('slot'); else slotPicked = true;
  if (!had) queue.push('cls', 'help');
  restBack(off, true);
  if (G.attendReady()) queue.push('mission');
  const first = SPEED ? undefined : queue.shift(); if (first) openPanel(first);
  if (!BENCH) pf.start(was);
  setInterval(() => { pf.save(); }, 20000); setInterval(NV.nvCheck, 1000); addEventListener('visibilitychange', () => { if (document.hidden) pf.save(); });
  // 허용이 풀렸으면 한 번만, 다음에 누를 때 물어봄(브라우저는 손으로 누른 순간에만 물을 수 있음)
  document.addEventListener('click', () => { if (pfAsked || pf.st !== 'ask' || !navigator.userActivation?.isActive) return; pfAsked = true; pf.resume(); });
  setInterval(() => { S.save(); plogSave(); }, 8000); addEventListener('visibilitychange', () => { plogPause(); if (document.hidden) { S.save(); plogQuit(P.zone ?? 0, P.lv); } });
  addEventListener('pagehide', () => { room.leave(); S.save(); plogQuit(P.zone ?? 0, P.lv); });
  if (kid) { kid.onGone = () => { kid = null; dirty = true; }; kid.start({ msg, save: S.save, look: () => ({ lv: P.lv, cls: P.cls, z: Math.max(0, Math.floor(P.zone ?? 0)) }), dirty: () => { dirty = true; }, warn: m => { playPop(`${m}분`, '남은 게임 시간'); msg(`게임 시간이 ${m}분 남았다. 끝나면 저장하고 멈춘다.`, '#ffd27a'); A.sfx('quest'); },
    busy: () => !!AR.AR.mode || S.mons.some(m => !m.dead && m.d.boss && m.st === 'chase'), give: g => { S.tradeBag.give({ gold: g.gold, items: g.items.filter(([k]) => Object.hasOwn(IT, k)), gear: g.gear.filter(x => Object.hasOwn(IT, x.id)) } as Offer, true); A.sfx('quest'); } }); }
  else if (!SPEED && isOp()) setTimeout(() => void pairUi().then(u => u.sync()).catch(() => { /* 다음에 */ }), 20000);
  let acc = 0, liveT = 1500, wasHalt = false;
  scene.app.ticker.add(t => {
    if ((liveT -= t.deltaMS) < 0) { liveT = 1500; if (!BENCH && !S.isLive()) again('다른 창에서 게임을 열었습니다. 저장이 겹치지 않게 이 창은 멈췄습니다.', '여기서 이어 하기'); }
    if (!!kid?.halted !== wasHalt) A.pause(wasHalt = !wasHalt); if ($('again') || wasHalt) return;
    restBack(G.wake()); const dt = Math.min(.05, t.deltaMS / 1000);
    if (photoOn) { roomTick(); scene.update(dt); return; }   // 284 사진 모드: 게임은 멈춤
    shareTick(dt, room.id, (room.on ? room.mates.filter(m => m.pos && !m.pos.solo && !room.away(m)) : []).map(m => ({ id: m.id, nick: m.who.nick, x: m.pos!.x, y: m.pos!.y, dead: m.pos!.dead, same: sameMon(m.who) }))); S.update(dt); roomTick(); scene.update(dt); stageSync(); FU.fishFrame(); show(dt); streakHud(dt); plogTick(dt, P.zone ?? 0); plogFrame(performance.now(), P.zone ?? 0, { fight: P.cT > 0, panel: !panel.hidden });
    acc += dt; if (acc > .1) { acc = 0; hud(); drawMini(); FU.fishBtn(!panel.hidden || S.P.dead > 0); }
  });
  if (SPEED) void import('./speed').then(m => m.runSpeed(scene, { open: openPanel, close: closePanel, back: speedBack }));
  else if (BENCH) startBench(scene.app.ticker);
  hud();
  (window as unknown as { __game: unknown }).__game = { kid, S, G, SE, DUE, RO3, FE3, CL, FU, folk, fishBy: FISH_BY, dxAll: () => Object.keys(MD), LG: LGG, LG_BY, A, AR, PE, BD, VS: VV, SI, TO, DL, SH, ST, streakHud, show, hud, banner, scene, awake, DP, room, MT, trade, SHR, FR, M: { map, W, Tl, portals, decos, lamps, torches } };
})();
