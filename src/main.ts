import { AURA } from './data/aura';
import { weatherText } from './data/weather';
import { BENCH, startBench } from './bench';
import { Scene, CLASSIC_KEY } from './render/scene';
import { IT, SHOP, ZN, ZC, MD } from './data/defs';
import { SK, GRADE, COLS, COL_TABS, colCh, type ColTab, ATTEND, CLS, ACH, ACH_CATS, achCat, type AchCat, achTier, QUESTS, SETS, type ClsId } from './data/content';
import { gearText, gearCompare, SLOT_NAME } from './data/stats';
import { TOWER, TOWER_TOP, TOWER_TOP2, RIFT, towerLv, towerGold, towerScroll, riftReward, riftPar, BOUNTY, bountyReward, PET, petMul, petCost, petPick, petTop, HARD, RAID, RSHOP, BEACON, beaconAt, DUSK, DEPTH, DOLLS, DOLL, dollCost, FORMS, ENGRAVE, ENGRAVE_N, ENGRAVE2, ENGRAVE2_N, END2, END3, END4, END5, END6, END7, END8, SALV, PASSIVE, ACC } from './data/balance';
import * as PE from './game/pet';
import * as DL from './game/doll';
import { showTick, SH } from './game/showfx';
import { FLAMES, flameOf, ST, STREAK, streakKill, streakTick } from './game/streak';
import { portrait } from './render/chars';
import * as SO from './game/soul'; import { SOUL, SOUL_KS, soulP, soulStage, soulText, type SoulK } from './data/soul';
import { mercUrl, iconUrl, preloadIcons, skillUrl, uiUrl, heroArt } from './render/icons';
import { gp, grect, gsize, rotScroll } from './rot';
import { map, W, H, GH, G2, G3, G4, G5, G6, G7, G8, G9, G10, G11, G12, G13, G14, G15, G16, G17, G18, G19, G20, G21, G22, G23, G24, G25, G26, G27, Tl, portals, decos, lamps, torches, worldOf } from './world/map';
import * as S from './game/state';
import { decodeSave } from './game/savecode';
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
import { dayPhase } from './render3d/daynight';
import { Q3D_KEY, Q3D_NAMES, readQ, isAutoQ, PERF_KEY, AUTO_KEY } from './render3d/parity3d';
import { plogTick, plogFeat, plogQuit, plogRate, plogSave, plogCode, lastRate, plog, plogFrame, plogPause, stallAvg, stallClear } from './game/playlog';
import { stallSum, stallWord } from './game/stall';
const classicNow = () => { try { return localStorage.getItem(CLASSIC_KEY) === '1'; } catch { return false; } };
const { P } = S;

const $ = (id: string) => document.getElementById(id)!;
const game = $('game'), panel = $('panel'), logEl = $('log');
rotScroll(panel);
// 기본은 실시간 3D(사용자 12-11 "바꿔이제"). ?2d 면 예전 2D. 3D 는 따로 묶음이라 2D 에서는 받지 않음
const Q3D = !new URLSearchParams(location.search).has('2d');
let scene: Scene = Q3D ? (null as unknown as Scene) : new Scene();

/* ---------- 화면 배율: 가로 화면 높이 기준 ---------- */
function fit() { const g = gsize(), u = Math.max(.72, Math.min(1.3, g.h / 440, g.w / 820)); document.documentElement.style.setProperty('--u', u.toFixed(3)); }
fit(); addEventListener('resize', fit);

/* ---------- 알림 ---------- */
function msg(t: string, c = '#e9e3da') {
  const d = document.createElement('div'); d.textContent = t; d.style.color = c; logEl.appendChild(d);
  while (logEl.children.length > 5) logEl.firstChild!.remove();
}
let clsPicked = false, slotPicked = false, delArm = -1;
let xIn = '', xMsg = '', xArm = false, bakArm = false;   // 저장 옮기기: 붙여 넣은 코드·안내·덮어쓰기 확인
let pmode: string | null = null, tab = '', acat: AchCat = 'all', ccat: ColTab = 'all', dcat: ColTab = 'all', resetArm = false, dirty = true, zoneTimer = 0;
const queue: string[] = [];
let off: { min: number; xp: number; gold: number } | null = null;
S.hooks.msg = msg;
S.hooks.dirty = () => { dirty = true; };
S.hooks.shop = () => openPanel('shop');
const SKS = new Set(A.groups()), skSnd = (id: string) => SKS.has('sk_' + id);
S.hooks.sfx = (k, v, mk, at) => { A.setEar(P.x, P.y, P.cls); A.sfx(k, v, mk, at); };
S.hooks.zone = z => { A.setZone(z); const el = $('zone'); $('zoneT').textContent = ZN[z]; el.style.color = ZC[z]; el.classList.add('on'); clearTimeout(zoneTimer); zoneTimer = window.setTimeout(() => el.classList.remove('on'), 2800); };

/* ---------- 패널 ---------- */
/** 42 업적 탭 맨 위: 칭호·보너스·다음 칭호 */
const achLine = () => { const at = achTier(P.ach.length), pc = (v: number) => Math.round(v * 100); return `<p class="st">칭호 <b style="color:#ffd27a">${at.t || '없음'}</b> · 업적 보너스 공격 +${pc(at.atk)}% · 방어 +${pc(at.def)}% · 체력 +${pc(at.hp)}%${at.next ? ` · 다음 칭호 「${at.next.t}」 업적 ${at.next.c}개` : ''}</p>`; };
const gtag = (g: number) => `<b style="color:${GRADE[g].c}">[${GRADE[g].n}]</b>`;
// id 가 있고 아이콘 파일이 있으면 그림 칸(ring: 등급 색 테두리), 없으면 색 상자
const ico = (col: string, id?: string, ring?: string) => { const u = id && iconUrl(id, P.cls); return u ? `<i class="ic" style="background:#1d1915 url(${u}) center/contain no-repeat${ring ? `;box-shadow:0 0 0 2px ${ring}` : ''}"></i>` : `<i style="background:${col}"></i>`; };
const row = (col: string, name: string, desc: string, btn: string, id?: string, ring?: string) => `<li>${ico(col, id, ring)}<div>${name}<small>${desc}</small></div>${btn}</li>`;
const skRow = (id: string, name: string, desc: string, btn: string) => `<li><i class="ic" style="background:url(${skillUrl(id)}) center/cover"></i><div>${name}<small>${desc}</small></div>${btn}</li>`;
const gstat = gearText;
const gline = (x: S.Gear | null) => x ? `${gtag(x.g)} ${S.gn(x)}` : '<b>없음</b>';
/** 가방 칸(v86): 누르면 아래에 설명과 단추(bagInfo). sel 은 'i:소모품' 또는 'g:보관 장비 번호' */
let bagSel = '';
const cell = (sel: string, id: string, c: string, n: string, name: string) => { const u = iconUrl(id, P.cls); return `<button data-a="bag" data-v="${sel}" title="${name}" class="${bagSel === sel ? 'on' : ''}" style="--gc:${c};${u ? `--ic:url(${u})` : `background-color:${IT[id].col}`}"><em>${n}</em></button>`; };
const bagInfo = () => {
  const [t, v] = [bagSel[0], bagSel.slice(2)];
  if (t === 'i' && P.inv[v] > 0) return `<ul class="pick">${row(IT[v].col, `<b>${IT[v].n}</b> ×${P.inv[v]}`, encTxt(v) || IT[v].desc!, `<button class="hl" data-a="use" data-v="${v}">사용</button>`, v)}</ul>`;
  const x = t === 'g' ? P.gear[+v] : undefined; if (!x) return '';
  return `<ul class="pick">${row(GRADE[x.g].c, `${gtag(x.g)} <b>${S.gn(x)}</b>`, `${gstat(x)} · 분해 시 잿가루 ${S.dustOf(x)}<br>${gearCompare(x, P[IT[x.id].k as 'wep' | 'arm' | 'ring' | 'neck'])}`, `<button class="hl" data-a="eq" data-v="${v}">장착</button><button data-a="salv" data-v="${v}">분해</button>`, x.id, GRADE[x.g].c)}</ul>`;
};
/** 장비 칸 그림 */
const slotIco = (x: S.Gear | null) => { const u = x && iconUrl(x.id, P.cls); return x && u ? `<i style="background:url(${u}) center/cover;box-shadow:0 0 0 1px #000,0 0 0 2px ${GRADE[x.g].c}"></i>` : '<i class="none"></i>'; };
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
  return `<p class="st"><small>강화 기록 (최고 +${P.maxE}): ${P.elog.slice(0, 5).map(l => `${l.b ? '보호 ' : ''}${l.n} +${l.f} <b style="color:${R[l.r][1]}">${R[l.r][0]}</b>`).join(' · ')}</small></p>`;
}
function craftLine() {   // 30 제작, 71 별빛 주문서
  const cost = (k: string) => `${SALV.craft[k].dust.toLocaleString()}+${(SALV.craft[k].gold / 1e4).toLocaleString()}만`;
  return `<p class="st">잿가루 ${P.dust.toLocaleString()} <small>제작(잿가루+골드): 축복 ${cost('bsw')} · 별빛 ${cost('gsw')}</small> ${(['bsw', 'bsa', 'gsw', 'gsa'] as const).map(k => `<button data-a="craft" data-v="${k}" ${P.dust < SALV.craft[k].dust || P.gold < SALV.craft[k].gold ? 'disabled' : ''}>${IT[k].n}</button>`).join('')}</p>`;
}
function accLine() {   // 52 장신구 강화
  const row = (k: 'ring' | 'neck') => { const x = P[k]; if (!x) return ''; const e = x.e || 0;
    return e >= ACC.max ? `<span>${S.gn(x)} <small>최대</small></span>` : `<span>${S.gn(x)} <small>→ +${e + 1} · ${Math.round(ACC.p[e] * 100)}% · 잿가루 ${ACC.dust[e].toLocaleString()} + ${ACC.gold[e].toLocaleString()} 골드</small> <button data-a="acc" data-v="${k}" ${P.dust < ACC.dust[e] || P.gold < ACC.gold[e] ? 'disabled' : ''}>강화</button></span>`; };
  const r = row('ring') + row('neck'); return r ? `<p class="st">장신구 강화 <small>(단계당 +${ACC.per * 100}%, 실패해도 그대로)</small> ${r}</p>` : '';
}
function engLine() {   // 24 직업 각인
  const [n, d] = ENGRAVE_N[P.cls];
  if (!P.wep) return '';
  if ((P.wep.c || 0) >= 2) return `<p class="st" style="color:#ffd27a">${n} II: ${ENGRAVE2_N[P.cls]}</p>`;   // 38 각인 2단계
  if (P.wep.c) return `<p class="st" style="color:#ffd27a">${n}: ${d}</p><p class="st">${n} II <small>${ENGRAVE2_N[P.cls]} · Lv ${ENGRAVE2.lv}·+${ENGRAVE2.minE} 이상 · ${ENGRAVE2.gold.toLocaleString()} 골드 + 축복 무기 주문서 ${ENGRAVE2.bsw}장</small> <button data-a="engr2">2단계</button></p>`;
  return P.wep.c ? '' : `<p class="st">${n} <small>${d} · ${ENGRAVE.gold.toLocaleString()} 골드 + 무기 강화 주문서 ${ENGRAVE.sw}장</small> <button data-a="engr">각인</button></p>`;
}
const invTabs = () => `<div class="tabs"><button data-a="tab" data-v="" class="${tab === 'soul' ? '' : 'on'}">가방</button><button data-a="tab" data-v="soul" class="${tab === 'soul' ? 'on' : ''}">영혼석 ${SOUL_KS.some(SO.canGrow) ? '<em>!</em>' : ''}</button></div>`;
let bandSel: MercId = 'dorgan';
const EM_SVG = ['M12 2c1 5 6 7 6 13a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 3 3 5 2-3 2-7 1-11z', 'M3 8l4 4 5-8 5 8 4-4-2 11H5z', 'M11 2h2v12h4v2h-4v4h2v2H9v-2h2v-4H7v-2h4z', 'M15 3a9 9 0 1 0 5 13A8 8 0 0 1 15 3z', 'M5 9l5-6 1 3 6-2-3 3c3 2 4 5 3 8-1 4-5 6-10 6 3-1 5-2 6-4-3 1-5 0-6-2l3-1c1 0 2-1 1-2-1-2-3-2-6-3zM17 9l4-1-2 3 2 2-4 1z'];
/** 182 일곱 봉인의 지하묘지: 봉인 일곱과 상인 */
function tombCard(busy: boolean) {
  TO.tombSync(); const T = P.tomb, open = TO.tombOpen(), n = litN(T), d = TO.tombDays(), c = P.inv.ocoin || 0, low = P.lv < TB.lv, inn = TO.TM.on, hex = (v: number) => '#' + v.toString(16).padStart(6, '0');
  return `<div class="tomb"><div class="tbh"><div><h3>일곱 봉인의 지하묘지 <em class="${open ? 'op' : ''}">${open ? `열린 주 · ${d}일 남음` : `봉인석 모으는 주 · ${d}일 뒤 열림`}</em></h3>
  <p>${low ? `Lv ${TB.lv}부터 봉인석이 보인다.` : open ? `켜진 봉인의 방이 열려 있다. 몬스터에게서 옛 은화를 얻어 떠돌이 상인 네브에게 쓴다. ${n === 7 ? (T.boss ? '대사제 첫 승리 보상은 받음.' : '북쪽 깊은 방에 대사제 오르벤이 있다. 자동 사냥은 그 방에 스스로 들어가지 않는다.') : ''}` : '사냥터 어디서든 몬스터가 봉인석을 지니고 있다. 봉인을 누르면 그 봉인부터 채운다.'}</p></div>
  <button data-a="tgo" class="${open && !busy && !inn && !low ? 'hl' : ''}" ${!open || busy || inn || low ? 'disabled' : ''}>${inn ? '묘지 안' : '입장'}</button></div>
  <div class="seals">${SEALS.map((s, i) => { const k = Math.min(1, T.st[i] / TB.need), lit = sealLit(T, i); return `<button data-a="tpick" data-v="${i}" class="seal${lit ? ' lit' : ''}${T.pick === i && !lit ? ' pk' : ''}" style="--c:${hex(s.c)};--k:${k * 360}deg"><i><b>${s.n}</b></i><small>${lit ? s.room : `${T.st[i]}/${TB.need}`}</small></button>`; }).join('')}</div>
  <h4>떠돌이 상인 네브 · 옛 은화 <b>${c}</b>개${inn ? '' : ' <small>(묘지 안에서만 살 수 있음)</small>'}</h4>
  <div class="tshop">${TSHOP.map((s, i) => { const id = s.id === 'seal' ? 'dkey' : s.id, nm = s.id === 'seal' ? '깃발 인장' : IT[id].n; return `<button data-a="tbuy" data-v="${i}" class="${TO.shopOk(i) ? 'hl' : ''}" ${TO.shopOk(i) ? '' : 'disabled'}>${s.id === 'seal' ? '<i class="bseal"></i>' : ico(IT[id].col, id)}<span><b>${nm} ${s.n}</b><small>은화 ${s.c} · ${T.buy[i]}/${s.max}</small></span></button>`; }).join('')}</div></div>`;
}
function siegeCard(busy: boolean) {   // 181 공성전
  const k = AR.siegeNow(), mine = AR.siegeMine(), r = bountyReward(P.lv, SG.min), low = P.lv < SG.lv;
  return `<div class="bmis smis"><div><b>공성전 · 로웬 성 <small>Lv ${P.lv} · ${(k === 'def' ? SG.defTime : SG.time) / 60}분</small></b><small>${low ? `Lv ${SG.lv}부터 성문 앞에 설 수 있다.` : k === 'def' ? '이번 주는 지키는 싸움: 안뜰의 깃대를 다섯 물결에서 지켜라.' : '성문을 부수고, 수호탑 셋을 무너뜨리고, 성주를 꺾어 왕좌에 깃발을 꽂아라.'} ${k === 'done' ? '이번 주 보상은 받음(연습 가능)' : `주 1번: 인장 ${SG.seal} · 영혼석 조각 ${SG.shard} · 축복 주문서 ${SG.bs}장씩 · 경험치 ${r.xp.toLocaleString()} · ${r.gold.toLocaleString()} 골드`}${P.siege.best ? ` · 최고 ${Math.floor(P.siege.best / 60)}분 ${P.siege.best % 60}초` : ''}</small></div><span>${mine ? `<button data-a="stax" class="${AR.taxReady() ? 'hl' : ''}" ${AR.taxReady() ? '' : 'disabled'}>${AR.taxReady() ? `세금 상자 ${AR.taxGold().toLocaleString()}` : '세금 받음'}</button>` : ''}<button data-a="sgo" class="${!busy && k !== 'done' && !low ? 'hl' : ''}" ${busy || low ? 'disabled' : ''}>${k === 'def' ? '방어전' : k === 'done' ? '연습' : '공성'}</button></span></div>`;
}
function bandTab() {   // 179 용병단
  const B = P.band, busy = AR.AR.mode !== '', done = AR.bandDone(), rw = bountyReward(P.lv, BAND.min);
  if (P.lv < BAND.lv) return `<h3>용병단 「잿불 깃발」</h3><p>Lv ${BAND.lv}부터 깃발을 들 수 있다. 단원 여섯 가운데 셋을 데리고 싸운다.</p>`;
  const S = mercOf(bandSel), g = BD.gradeOf(bandSel);
  return `<p class="st">단원 셋과 <b>깃발 임무</b>에 나선다(평소 사냥은 혼자). · 승급용 인장 <b style="color:#ffd27a">${B.seal}</b>개 · 임무 성공 ${B.win}번</p>
  <div class="bmis"><div><b>깃발 임무 · 적 Lv ${P.lv}</b><small>물결 ${BAND.waves}번 뒤 약탈대장 · ${BAND.time / 60}분 안에 · ${done ? '오늘 보상은 받음(다시 나서도 합류 횟수는 쌓임)' : `인장 ${BAND.reward} · 경험치 ${rw.xp.toLocaleString()} · ${rw.gold.toLocaleString()} 골드`}</small></div><button data-a="bgo" class="${!busy && B.p.length ? 'hl' : ''}" ${busy || !B.p.length ? 'disabled' : ''}>출정 (${B.p.length}명)</button></div>
  ${(() => { const has = P.inv[VG.token] || 0, vd = AR.vargosDone(), op = AR.vargosOpen(), vr = bountyReward(P.lv, VG.min); return `<div class="bmis vmis"><div><b>대형 용 · 잠든 산 바르고스 <small>Lv ${P.lv} · ${VG.time / 60}분</small></b><small>바닥에 뜨는 자리를 피하라. 체력 70%·40%·15%에서 싸움이 바뀐다. ${vd ? '이번 주 보상은 받음(연습 가능)' : `주 1번: 인장 ${VG.seal} · 영혼석 조각 ${VG.shard} · 축복 주문서 ${VG.bs}장씩 · 경험치 ${vr.xp.toLocaleString()} · ${vr.gold.toLocaleString()} 골드`}</small><small>증표 <b style="color:${has ? '#ffb050' : '#a08070'}">산의 비늘 ${has}</b>${has || vd ? '' : ' · 지하 왕릉 7층의 주인이 떨어뜨림'}${P.vargos.n ? ` · 격파 ${P.vargos.n}번 · 최고 ${Math.floor(P.vargos.best / 60)}:${String(P.vargos.best % 60).padStart(2, '0')}` : ''}</small></div><button data-a="vgo" class="${!busy && op && !vd ? 'hl' : ''}" ${busy || !op ? 'disabled' : ''}>${vd ? '연습' : '도전'}</button></div>`; })()}
  ${siegeCard(busy)}
  <div class="mercs">${MERCS.map(m => { const j = BD.joined(m.id), on = B.p.includes(m.id), gr = BD.gradeOf(m.id), c = BD.upCost(m.id);
    return `<div class="merc ${on ? 'on' : ''} ${j ? '' : 'raw'}" style="--sc:${m.c}"><i data-a="bsel" data-v="${m.id}" style="background-image:url(${mercUrl(m.id)})"></i><b>${m.n} <small>${m.job}</small></b><u>${[1, 2, 3, 4, 5].map(i => `<s class="${j && i <= gr ? 'f' : ''}"></s>`).join('')}</u>
    <p>${j ? `<b>${m.sk}</b> ${m.skd}` : `임무 ${m.win}번 성공하면 합류 (${B.win}/${m.win})`}</p><div>${j ? `<button data-a="bpick" data-v="${m.id}" ${busy ? 'disabled' : ''}>${on ? '쉬게 하기' : '데려가기'}</button><button data-a="bup" data-v="${m.id}" title="${c ? `${c.gold.toLocaleString()} 골드` : ''}" class="${BD.canUp(m.id) ? 'hl' : ''}" ${BD.canUp(m.id) ? '' : 'disabled'}>${c ? `승급 (${c.seal})` : '최고 등급'}</button>` : ''}</div></div>`; }).join('')}</div>
  <h3>깃발</h3><div class="bandtop"><svg viewBox="0 0 48 64" class="bflag"><path d="M4 2h40v52l-10-6-10 12-10-12-10 6z" fill="#${DYES[B.dye][1].toString(16).padStart(6, '0')}" stroke="#${DYES[B.dye][2].toString(16).padStart(6, '0')}" stroke-width="2"/><path d="${EM_SVG[B.em]}" transform="translate(9 11) scale(1.25)" fill="#${DYES[B.dye][2].toString(16).padStart(6, '0')}"/></svg>
  <div><span>${EMBLEMS.map((n, i) => `<button data-a="bem" data-v="${i}" class="${B.em === i ? 'on' : ''}" ${i === 4 && !P.vargos.n ? 'disabled title="바르고스를 이기면 열림"' : ''}>${n}</button>`).join('')}</span><span>${DYES.map((d, i) => `<button data-a="bdye" data-v="${i}" class="${B.dye === i ? 'on' : ''}">${d[0]}</button>`).join('')}</span></div></div>
  <h3>단원 이야기 · ${S.n}</h3><div class="tabs">${MERCS.map(m => `<button data-a="bsel" data-v="${m.id}" class="${m.id === bandSel ? 'on' : ''}">${m.n}</button>`).join('')}</div><ol class="mstory">${S.story.map((t, i) => BD.joined(bandSel) && i < g ? `<li>${t}</li>` : `<li class="lock">${BD.joined(bandSel) ? `${i + 1}등급에 열림` : '아직 만나지 못했다'}</li>`).join('')}</ol>`;
}
function soulPanel() {   // 178 영혼석
  const s = P.soul, sh = P.inv.sshard || 0;
  return `<div class="ph"><h2>가방</h2>${X}</div>${invTabs()}<p class="st">셋 가운데 하나만 무기에 깃들고, 무기를 바꿔도 따라간다. 실패해도 단계는 그대로.<br>영혼석 조각 <b style="color:#c8a8ff">${sh}</b>개 · ${P.gold.toLocaleString()} 골드</p>
    <div class="souls">${SOUL_KS.map(k => { const l = s.lv[k], K = SOUL[k], on = s.on === k, max = l >= SOUL.max, need = !max && (sh < SOUL.cost[l] || P.gold < SOUL.gold[l] || P.lv < SOUL.lv);
      return `<div class="soul${on ? ' on' : ''}${l ? '' : ' raw'}" style="--sc:${K.css}"><i style="background-image:url(${iconUrl(`soul${k}${soulStage(l)}`)})"></i><div><b>${K.n}</b> <small>${l ? `${l}단계` : '빚기 전'}${on ? ' · 무기에 깃듦' : ''}</small><u>${Array.from({ length: SOUL.max }, (_, i) => `<s class="${i < l ? 'on' : ''}"></s>`).join('')}</u>
      <p>${l ? soulText(k, l) : K.what}${max ? '' : `<br><small>${l ? '다음' : '1단계'}: ${soulText(k, l + 1)}</small>`}</p>${max ? '<p><small>다 자란 영혼석</small></p>' : `<p><small>조각 ${sh}/${SOUL.cost[l]} · ${SOUL.gold[l].toLocaleString()} 골드 · 성공 ${Math.round(soulP(l, s.f[k]) * 100)}%${P.lv < SOUL.lv ? ` · Lv ${SOUL.lv}부터` : ''}</small></p>`}
      <span>${max ? '' : `<button data-a="soulg" data-v="${k}" ${need ? 'disabled' : 'class="hl"'}>${l ? '키우기' : '빚기'}</button>`}<button data-a="souls" data-v="${k}" ${l ? '' : 'disabled'}>${on ? '거두기' : '깃들이기'}</button></span></div></div>`; }).join('')}</div>
    <p class="st"><small>조각 얻는 곳: 지하던전 열쇠지기·층 보스·숨은 상자, 유물 바꾸기, 지역 보스(보스마다 하루 한 번)</small></p>`;
}
function setLine() {
  const n = S.setCount(), fx = (b: { atk?: number; def?: number; hp?: number }) => [b.atk && `공격 +${b.atk}`, b.def && `방어 +${b.def}`, b.hp && `체력 +${b.hp}`].filter(Boolean).join(' ');
  const rows = SETS.filter(s => n[s.id] > 0).map(s => { const c = n[s.id], on = c >= 4 ? s.b4 : c >= 2 ? s.b2 : null; return `<span class="${on ? 'on' : ''}"><b>${s.n} ${c}/4</b> ${on ? fx(on) : `2개: ${fx(s.b2)} · 4개: ${fx(s.b4)}`}</span>`; });
  return `<p class="setl">${rows.join('') || '<span>같은 단계 장비를 2개 · 4개 맞추면 세트 효과 (기사단 · 은빛 맹세 · 잿불)</span>'}</p>`;
}
/** 87 안내 창 탭: 기본 · 콘텐츠(어디서·몇 레벨부터) · 지역(장별 레벨·보스, 지금 위치 표시) */
const helpTabs = () => `<div class="tabs">${[['', '기본'], ['cont', '콘텐츠'], ['zone', '지역']].map(([v, n]) => `<button data-a="tab" data-v="${v}" class="${tab === v ? 'on' : ''}">${n}</button>`).join('')}</div>`;
const HELP_CONT: [number, string, string][] = [
  [5, '동료', '스킬 창 → 동료. 골드로 강화, Lv 100부터 2단계 성장'],
  [40, '용 레이드', '미션 창 → 용병단 탭. 지하 왕릉 7층의 증표로 「잠든 산 바르고스」에 도전(주 1번)'],
  [40, '용병단', '미션 창 → 용병단 탭. 단원 셋을 데리고 깃발 임무에 나섬'],
  [20, '영혼석', '가방 창 → 영혼석 탭. 지하던전과 보스의 조각으로 키워 무기에 깃들임'],
  [15, '변신', '상점의 변신 주문서 → 스킬 창에서 모습 고르기(30분)'],
  [15, '잿불 첨탑 · 잿불 균열', '미션 메뉴 → 도전 탭'],
  [20, '마법인형', '스킬 창 → 동료 아래. 하나만 데리고 다님'],
  [20, '토벌 의뢰', '미션 메뉴. 하루 3개, 지역 몬스터·보스 사냥'],
  [27, '하드 모드 보스', '미션 메뉴 → 도전 탭. 잡아 본 보스를 강하게'],
  [30, '주간 레이드 · 레이드 상점', '도전 탭. 보스를 골라 도전, 보상은 주 1번, 증표로 상점 구입'],
  [40, '봉화 보스', '12·20·22시에 봉화가 오르면 60분 동안 도전 탭에서'],
  [40, '황혼 사냥터', '도전 탭. 하루 30분, 경험치·골드 2배'],
  [1, '몬스터 도감 · 업적 · 컬렉션', '메뉴에서 단계마다 보상과 영구 능력치'],
  [1, '일일 미션 · 출석', '미션 메뉴. 매일 자정 초기화'],
];
const helpCont = () => `<ul class="help">${HELP_CONT.map(([lv, n, d]) => `<li${P.lv < lv ? ' style="opacity:.55"' : ''}><b>${n}</b> ${lv > 1 ? `Lv ${lv}부터 · ` : ''}${d}</li>`).join('')}</ul>`;
const helpZones = () => `<ul class="help">${G.dexChapters().map(({ b, keys }) => {
  const zs = [...new Set(keys.map(k => MD[k].z!))], here = zs.includes(P.zone), lo = Math.min(...keys.map(k => MD[k].lv));
  return `<li${here ? ' style="color:var(--gold)"' : ''}><b>${zs.map(z => ZN[z]).join(' · ')}</b> Lv ${lo}~${MD[b].lv} · 보스 ${MD[b].n}${here ? ' · 지금 여기' : ''}</li>`; }).join('')}</ul>`;
/** 05 동료 칸(스킬 창 아래) */
function petCard() {
  const lv = P.pet.lv, top = lv >= petTop(P.lv), c = petCost(lv), nm = lv > PET.max ? '잿불 늑대' : '잿불 새끼늑대', grow = lv === PET.max && P.lv < PET.growLv ? ` · Lv ${PET.growLv}에 2단계 성장` : '';
  if (lv < 1) return `<h3>동료</h3><ul>${row('#ffb070', '<b>잿불 새끼늑대</b>', `Lv ${PET.joinLv}에 합류합니다. 따라다니며 같은 적을 물고 주변 전리품을 대신 줍습니다.`, '')}</ul>`;
  return `<h3>동료</h3><ul>${row('#ffb070', `<b>${nm}</b> ${lv}단계`, `주인 공격력의 ${Math.round(petMul(lv) * 100)}% 피해 · 줍기 반경 ${petPick(lv)}칸${top ? (grow || ' · 최고 단계') : ` · 다음 단계 ${Math.round(petMul(lv + 1) * 100)}%`}`,
    `${top ? '' : `<button data-a="petUp" ${P.gold < c ? 'disabled' : ''}>${lv === PET.max ? '성장' : '강화'} ${c.toLocaleString()}G</button>`}<button data-a="petTog">${P.pet.on ? '쉬게 하기' : '부르기'}</button>`)}</ul>`;
}
/** 72 마법인형 칸(스킬 창, 동료 아래) */
function dollCard() {
  const pc = (v: number) => `${+(v * 100).toFixed(1)}%`, eff = (d: typeof DOLLS[number], l: number) => [d.atk && `공격 +${pc(d.atk * l)}`, d.def && `방어 +${pc(d.def * l)}`, d.hp && `체력 +${pc(d.hp * l)}`].filter(Boolean).join(' · ');
  return `<h3>마법인형</h3><ul>${DOLLS.map((d, i) => { const l = P.doll.lv[d.id] || 0, top = l >= DOLL.max, c = dollCost(i, l), lock = P.lv < d.lv, cur = P.doll.cur === d.id;
    return row(d.col, `<b>${d.n}</b> ${l ? `${l}단계${cur ? ' · 함께' : ''}` : ''}`, lock ? `Lv ${d.lv}부터` : `${l ? eff(d, l) : eff(d, 1)}${top ? ' · 최고 단계' : ` · 다음 ${eff(d, l + 1)}`}`,
      lock ? '' : `${top ? '' : `<button data-a="dollUp" data-v="${d.id}" ${P.gold < c ? 'disabled' : ''}>${l ? '강화' : '얻기'} ${c.toLocaleString()}G</button>`}${l ? `<button data-a="dollSet" data-v="${d.id}">${cur ? '넣어 두기' : '데리고 다니기'}</button>` : ''}`); }).join('')}</ul>`;
}
/** 73 변신 칸(스킬 창, 마법인형 아래) */
function formCard() {
  const on = (P.bufs.form || 0) > 0, pc = (v: number) => v === 1 ? '' : `${v > 1 ? '+' : '−'}${Math.round(Math.abs(v - 1) * 100)}%`;
  const eff = (f: typeof FORMS[number]) => [['이동', f.mv], ['공속', f.as], ['공격', f.atk], ['방어', f.def], ['체력', f.hp]].filter(([, v]) => v !== 1).map(([n, v]) => `${n} ${pc(v as number)}`).join(' · ');
  return `<h3>변신 · 변신 주문서 ${P.inv.poly || 0}장${on ? ` · 남은 ${Math.ceil(P.bufs.form / 60)}분 <button data-a="unform">풀기</button>` : ''}</h3><ul>${FORMS.map(f => { const lock = P.lv < f.lv, cur = on && P.form === f.id;
    return row('#e0a0ff', `<b>${f.n}</b>${cur ? ' · 변신 중' : ''}`, lock ? `Lv ${f.lv}부터` : eff(f), lock || cur ? '' : `<button data-a="form" data-v="${f.id}" ${!on && !(P.inv.poly > 0) ? 'disabled' : ''}>${on ? '바꾸기' : '변신'}</button>`); }).join('')}</ul>`;
}
/** 11 보스 등장·토벌·정예 띠, 검은 막, 흔들림, 보스전 곡 */
let bossT = 0, lboxT = 0;
function banner(name: string, sub: string, kind: '' | 'kill' | 'elite', sec: number) {
  const el = $('bossB'); el.className = 'bossB on ' + kind; $('bossN').textContent = name; $('bossS').textContent = sub; clearTimeout(bossT); bossT = window.setTimeout(() => el.classList.remove('on'), sec * 1000);
}
let end2Q = false, end3Q = false, end4Q = false, end5Q = false, end6Q = false, end7Q = false, end8Q = false;   // 25 2부 엔딩 창 예약(오르덴 처치 뒤, 다시 접속해도)
function show(dt: number) {
  if (P.end5 === 1 && !end5Q) { end5Q = true; window.setTimeout(() => { if (panel.hidden) openPanel('end5'); else queue.push('end5'); }, END5.delay * 1000); }
  if (P.end6 === 1 && !end6Q) { end6Q = true; window.setTimeout(() => { if (panel.hidden) openPanel('end6'); else queue.push('end6'); }, END6.delay * 1000); }
  if (P.end7 === 1 && !end7Q) { end7Q = true; window.setTimeout(() => { if (panel.hidden) openPanel('end7'); else queue.push('end7'); }, END7.delay * 1000); }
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
    else if (e.k === 'elite') banner('정예 출현', e.m.d.n, 'elite', 1.5);
  }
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
      <p>근원의 왕 오르덴이 재로 무너지자, 잿빛 하늘이 처음으로 갈라졌다.</p>
      <p>아우렐이 쓰던 왕관도, 녹스가 삼킨 별빛도, 엘리온이 지키던 신전도 — 모두 이 제단에서 시작된 하나의 저주였다.</p>
      <p>왕관은 이제 누구의 머리에도 오르지 않는다. 재가 내려앉은 땅 위로 첫 새싹이 고개를 든다.</p>
      <p>그러나 갈라진 하늘 너머, 아무도 건너 보지 못한 바다 저편에서 낯선 종소리가 울린다…</p>
      <p class="st" style="color:#ffd27a">2부 완료 보상: ${END2.gold.toLocaleString()} 골드 · 축복 무기 주문서 ${END2.bsw} · 축복 갑옷 주문서 ${END2.bsa}</p>
      <p><small>3부 「침묵의 바다」: 오르덴 공터 동쪽 포털 "재빛 해협으로"(Lv 100)에서 이어집니다.</small></p></div>
      <button class="go" data-a="close">계속</button>`;
  }
  if (pmode === 'end8') {   // 122 6부 엔딩
    P.end8 = 2; S.save();
    h = `<div class="ph"><h2>6부 「바람」 — 끝</h2>${X}</div><div class="story">
      <p>첫 하늘의 숨 아르벤이 마지막 바람이 되어 흩어지자, 왕좌 위로 구름 한 점 없는 하늘이 열렸다.</p>
      <p>에일의 날개도, 테스라의 폭풍도, 우르바의 천둥도 — 모두 이 하늘이 처음 숨을 쉰 날부터 불던 바람이었다.</p>
      <p>씨앗은 숲이 되었고, 숲 위로 바람이 지나간다. 이제 그 바람은 누구의 것도 아니다.</p>
      <p class="st" style="color:#e0eef8">6부 완료 보상: ${END8.gold.toLocaleString()} 골드 · 축복 무기 주문서 ${END8.bsw} · 축복 갑옷 주문서 ${END8.bsa}</p>
      <p><small>7부 「밤」이 이어집니다. 아르벤의 왕좌 동쪽 포털에서 노을 갈대 벌판으로 갈 수 있어요.</small></p></div>
      <button class="go" data-a="close">계속</button>`;
  }
  if (pmode === 'end7') {   // 90 5부 엔딩
    P.end7 = 2; S.save();
    h = `<div class="ph"><h2>5부 「뿌리」 — 끝</h2>${X}</div><div class="story">
      <p>첫 씨앗의 왕 오르윈이 씨앗 속으로 잠들자, 제단 위에서 처음 보는 잎 하나가 하늘을 향해 펼쳐졌다.</p>
      <p>카이렌의 왕관도, 베이라의 뿌리도 — 모두 이 씨앗 하나가 땅에 묻힌 날부터 시작된 이야기였다.</p>
      <p>재는 거름이 되고, 잿빛 땅은 숲이 된다. 이제 누구도 왕관을 쓰지 않아도 된다.</p>
      <p class="st" style="color:#d8f0c8">5부 완료 보상: ${END7.gold.toLocaleString()} 골드 · 축복 무기 주문서 ${END7.bsw} · 축복 갑옷 주문서 ${END7.bsa}</p>
      <p><small>6부 「바람」이 이어집니다. Lv 200부터 오르윈 공터 동쪽 포털로 바람 잎 고원에 갈 수 있어요.</small></p></div>
      <button class="go" data-a="close">계속</button>`;
  }
  if (pmode === 'end6') {   // 76 4부 2막 엔딩
    P.end6 = 2; S.save();
    h = `<div class="ph"><h2>4부 「먼 땅」 — 끝</h2>${X}</div><div class="story">
      <p>첫 왕관을 쓴 자 카이렌이 재로 흩어지자, 무덤 위에 놓인 잿빛 왕관이 마지막 빛을 잃었다.</p>
      <p>모르반이 쓰던 왕관도, 아우렐과 솔렌이 지키던 왕좌도, 노에라가 엮은 고리도 — 모두 이 들판에서 처음 만든 한 왕관을 흉내 낸 것이었다.</p>
      <p>이제 왕관은 아무도 부르지 않는다. 잿빛 들 위로 바람이 불고, 재 아래에서 처음 보는 풀이 돋는다.</p>
      <p class="st" style="color:#e8dcc0">4부 완료 보상: ${END6.gold.toLocaleString()} 골드 · 축복 무기 주문서 ${END6.bsw} · 축복 갑옷 주문서 ${END6.bsa}</p>
      <p><small>5부 「뿌리」: 카이렌 공터 동쪽 포털 "잿풀 골짜기로"(Lv 180)에서 이어집니다.</small></p></div>
      <button class="go" data-a="close">계속</button>`;
  }
  if (pmode === 'end5') {   // 60 4부 1막 엔딩
    P.end5 = 2; S.save();
    h = `<div class="ph"><h2>4부 1막 「빛고리」 — 끝</h2>${X}</div><div class="story">
      <p>고리를 엮은 자 노에라의 마지막 실이 끊어지자, 정점을 둘러싼 고리들이 하나씩 구름바다 위로 흩어졌다.</p>
      <p>솔렌의 왕좌에 남았던 작은 빛의 고리도, 세라핀이 지키던 성소의 고리도 모두 노에라가 엮은 한 줄의 실에서 나왔다.</p>
      <p>실이 풀린 하늘 아래, 구름 너머 먼 곳에 아직 아무도 닿지 못한 땅의 윤곽이 처음으로 드러난다.</p>
      <p class="st" style="color:#e0f0ff">4부 1막 완료 보상: ${END5.gold.toLocaleString()} 골드 · 축복 무기 주문서 ${END5.bsw} · 축복 갑옷 주문서 ${END5.bsa}</p>
      <p><small>4부 2막: 노에라 공터 동쪽 포털 "떠도는 하늘섬으로"(Lv 160)에서 이어집니다.</small></p></div>
      <button class="go" data-a="close">계속</button>`;
  }
  if (pmode === 'end4') {   // 48 3부 2막 엔딩
    P.end4 = 2; S.save();
    h = `<div class="ph"><h2>3부 「여명의 왕좌」 — 끝</h2>${X}</div><div class="story">
      <p>여명의 군주 솔렌이 무릎을 꿇자, 왕좌 뒤 높은 창으로 처음 보는 빛이 쏟아졌다.</p>
      <p>아샤라의 불씨는 꺼지지 않고 리엘의 종소리를 타고 이곳까지 올라왔다. 재로 덮였던 왕국에 비로소 아침이 온다.</p>
      <p>왕좌 위에는 잿빛 왕관 대신, 아직 이름 없는 작은 빛의 고리가 놓여 있다.</p>
      <p class="st" style="color:#ffd060">3부 완료 보상: ${END4.gold.toLocaleString()} 골드 · 축복 무기 주문서 ${END4.bsw} · 축복 갑옷 주문서 ${END4.bsa}</p>
      <p><small>솔렌 공터 동쪽 포털로 4부 「빛고리 고원」(Lv 140)이 이어집니다.</small></p></div>
      <button class="go" data-a="close">계속</button>`;
  }
  if (pmode === 'end3') {   // 36 3부 1차 엔딩
    P.end3 = 2; S.save();
    h = `<div class="ph"><h2>3부 1막 「침묵의 바다」 — 끝</h2>${X}</div><div class="story">
      <p>첫 불꽃 아샤라가 잦아들자, 부서진 하늘길 위로 바람이 멎었다.</p>
      <p>벨라스가 빼앗았던 목소리도, 탑의 꺼진 등불도 — 모두 이 옥좌에서 새어 나온 첫 불의 열기를 막으려던 것이었다.</p>
      <p>옥좌 아래, 아직 식지 않은 작은 불씨 하나가 조용히 숨을 쉰다. 그것은 재가 아니라 시작처럼 보였다.</p>
      <p class="st" style="color:#ffb070">3부 1막 완료 보상: ${END3.gold.toLocaleString()} 골드 · 축복 무기 주문서 ${END3.bsw} · 축복 갑옷 주문서 ${END3.bsa}</p>
      <p><small>3부 2막: 아샤라 공터 동쪽 포털 "불씨의 정원으로"(Lv 120)에서 이어집니다.</small></p></div>
      <button class="go" data-a="close">계속</button>`;
  }
  if (pmode === 'help' && tab) h = `<div class="ph"><h2>잿빛 왕관</h2>${X}</div>${helpTabs()}${tab === 'cont' ? helpCont() : helpZones()}`;   // 87 안내 창: 콘텐츠·지역 탭
  else if (pmode === 'help') h = `<div class="ph"><h2>잿빛 왕관</h2>${X}</div>${helpTabs()}<ul class="help">
    <li><b>이동</b> 왼쪽 조이스틱 · 땅 터치 · PC는 WASD/방향키 또는 클릭</li>
    <li><b>공격</b> 오른쪽 아래 큰 칼 버튼(가장 가까운 적) · 몬스터를 직접 터치</li>
    <li><b>스킬</b> 공격 버튼 주위 6개. 레벨이 오르면 하나씩 열림. <b>AUTO</b> 중에는 알아서 사용</li>
    <li><b>퀘스트</b> 왼쪽 퀘스트 카드를 누르면 목표까지 자동으로 이동·사냥·완료</li>
    <li><b>장비 등급</b> 일반 → 고급 → 희귀 → 영웅 → 전설. 등급이 높을수록 능력치 배율이 큼</li>
    <li><b>컬렉션</b> 조건에 맞는 장비를 등록하면 영구 능력치. 등록한 장비는 사라짐</li>
    <li><b>동료</b> Lv 5에 잿불 새끼늑대가 합류. 같은 적을 공격하고 전리품을 대신 줍는다. 스킬 창에서 골드로 강화(10단계), Lv 100부터 잿불 늑대로 성장(20단계)</li>
    <li><b>변신</b> Lv 15부터 변신 주문서(상점)로 30분 동안 몬스터 모습이 된다. 모습마다 이동·공격 속도와 능력치가 다르다. 스킬 창에서 고르기·풀기</li>
    <li><b>마법인형</b> Lv 20부터 스킬 창(동료 아래)에서 골드로 얻는다. 싸우지 않고 데리고 다니면 공격·방어·체력이 % 로 오른다. 하나만 데리고 다닌다</li>
    <li><b>도전</b> 미션 메뉴의 도전 탭: 잿불 첨탑(${TOWER.floors}층, 층마다 ${TOWER.time}초)과 잿불 균열(하루 2회, 120초), 황혼 사냥터(하루 30분, 경험치·골드 2배), 봉화 보스(12·20·22시)</li>
    <li><b>미션·출석</b> 매일 자정에 초기화. 접속하지 않은 시간에도 최대 8시간 보상이 쌓임</li>
    <li><b>지하 성채</b> 무너진 성채 북쪽의 보랏빛 포털(Lv 18 이상). 구울·타락한 근위병, 가장 깊은 곳에 잿빛 왕 모르반. 장비 등급이 한 단계 높게 나옴</li>
    <li><b>강화</b> 무기 +6, 갑옷 +4까지 안전. 이후 성공률 34%, 실패하면 증발</li>
    <li><b>설정</b> 오른쪽 위 톱니 메뉴: 음량 · 자동 물약 기준 · 물약 소진 시 귀환 · 캐릭터 선택(슬롯 3개)</li>
    <li><b>PC 단축키</b> 1·2 물약 · 3~6 스킬 · Space 공격 · R 귀환 · F 자동 · I 가방 · K 스킬 · C 컬렉션 · M 미션</li></ul>
    <button class="go" data-a="close">모험 시작</button>`;
  if (pmode === 'inv' && tab === 'soul') h = soulPanel();
  else if (pmode === 'inv') {
    const st = Object.keys(P.inv).filter(k => P.inv[k] > 0);
    const gear = P.gear.map((x, i) => ({ x, i })).sort((a, b) => b.x.g - a.x.g || IT[b.x.id].price - IT[a.x.id].price);
    h = `<div class="ph"><h2>가방</h2>${X}</div>${invTabs()}
      <div class="eq">${(['wep', 'arm', 'ring', 'neck'] as const).map(k => `<div class="slot ${k === 'wep' || k === 'ring' ? 'l' : 'r'}">${slotIco(P[k])}<span><small>${SLOT_NAME[k]}</small>${gline(P[k])}</span></div>`).join('')}<i class="doll" style="background-image:url(${dollUrl || portrait(P.cls)})"></i><button class="hl" data-a="best">최고 장비 장착</button></div>
      ${setLine()}<h3>보관함 <small>소모품 ${st.length} · 장비 ${P.gear.length} — 칸을 누르면 설명과 단추가 나옵니다</small></h3>
      <div class="cells">${st.map(k => cell('i:' + k, k, '#7d6134', P.inv[k] > 999 ? '999+' : String(P.inv[k]), IT[k].n)).join('')}${gear.map(({ x, i }) => cell('g:' + i, x.id, GRADE[x.g].c, x.e ? '+' + x.e : '', S.gn(x))).join('')}${'<i></i>'.repeat(Math.max(0, 16 - st.length - gear.length))}</div>${bagInfo()}
      ${P.gear.some(x => (x.g || 0) <= 1 && !x.c && !x.e) ? '<button data-a="salvLow">일반·고급 장비 한꺼번에 분해</button>' : ''}
      <p class="st">${achTier(P.ach.length).t ? `<b style="color:#ffd27a">「${achTier(P.ach.length).t}」</b> · ` : ''}전투력 ${S.power().toLocaleString()} · 공격 ${Math.round(S.atk())} · 방어 ${S.def().toFixed(1)} · 체력 ${S.maxHp()} · ${P.gold.toLocaleString()} 골드</p>
      <h3>강화 · 각인 · 제작</h3><div class="craft">${engLine()}${encLog()}${craftLine()}${accLine()}</div>`;
  }
  if (pmode === 'skill') h = `<div class="ph"><h2>스킬</h2>${X}</div><div class="skTop${skPick ? ' pick' : ''}"><p><span>${skPick ? (skPick[0] === '#' ? `<b>${+skPick.slice(1) + 3}번 칸</b> 선택 — 바꿀 칸이나 아래 스킬의 「넣기」를 누르세요` : `<b>${S.mySkills().find(s => s.id === skPick)?.n}</b> — 넣을 칸을 누르세요`) : '칸을 누르고 다른 칸이나 스킬을 누르면 바뀝니다'}</span>${skPick ? '<button data-a="pick" data-v="">취소</button>' : `<button data-a="barbest">${S.bestBar().join() === S.bar().join() ? '추천 배치 중' : '추천 배치'}</button>`}</p><div class="bar6">${S.bar().map((id, i) => `<button data-a="bar" data-v="${i}" class="${skPick === '#' + i || skPick === id ? 'on' : ''}" style="--ic:url(${skillUrl(id)})"><em>${i + 3}</em><span>${S.mySkills().find(x => x.id === id)?.n ?? '비어 있음'}</span></button>`).join('')}</div></div>
    <ul class="skl">${S.mySkills().map(s => { const at = S.bar().indexOf(s.id), off = P.skOff.includes(s.id), lk = P.lv < s.lv; return skRow(s.id, `<b>${s.n}</b>${at >= 0 ? ` <em class="at">${at + 3}번 칸</em>` : ''} ${lk ? `<small style="display:inline;color:#ff8a7a">Lv ${s.lv} 필요</small>` : ''}`, `${s.desc} · 마나 ${s.mp} · 재사용 ${s.cd}초`, `<button data-a="pick" data-v="${s.id}" class="${skPick === s.id ? 'on' : skPick[0] === '#' ? 'hl' : ''}">${skPick[0] === '#' ? '넣기' : '칸 지정'}</button><button data-a="skauto" data-v="${s.id}" class="${off ? '' : 'on'}">자동 ${off ? '끔' : '켬'}</button>`); }).join('')}</ul><p class="st">자동 사냥 중에는 체력이 절반 아래면 회복, 적이 2마리 이상이면 범위 기술, 그 밖에는 공격 기술을 알아서 사용합니다. 쓰지 않을 스킬은 「자동 끔」으로 바꾸세요.</p><p class="st" style="color:${P.lv >= PASSIVE.lv ? '#ffd27a' : '#a99fae'}">패시브 · ${PASSIVE[P.cls].n}: ${PASSIVE[P.cls].d}${P.lv >= PASSIVE.lv ? '' : ` <small>(Lv ${PASSIVE.lv}에 열림)</small>`}</p>${petCard()}${dollCard()}${formCard()}`;
  if (pmode === 'col' && tab === 'dex') {   // 29 몬스터 도감
    const dt = COL_TABS.find(x => x[0] === dcat)!, inT = (k: string, t: readonly [string, string, number, number] = dt) => G.mobCh(k) >= t[2] && G.mobCh(k) <= t[3];   // 120 장별 탭
    const all = Object.keys(MD).sort((x, y) => MD[x].lv - MD[y].lv), ks = all.filter(k => inT(k)), dr = G.dexReady() + G.dexChReady();
    h = `<div class="ph"><h2>몬스터 도감</h2>${X}</div>
    <div class="tabs"><button data-a="tab" data-v="col">컬렉션</button><button data-a="tab" data-v="dex" class="on">도감 ${dr ? `<em>${dr}</em>` : ''}</button></div>
    <p class="st">종마다 처치 수 단계(일반 50·300·1500, 보스 1·5·20)를 채우면 보상. 소환수·도전 전장은 세지 않음 · 발견 ${all.filter(k => P.dex[k]).length}/${all.length}</p>
    <div class="tabs sub">${COL_TABS.map(t => { const r = all.filter(k => inT(k, t) && G.dexCan(k)).length + G.dexChapters().filter(c => inT(c.b, t) && G.dexChCan(c.b, c.keys)).length; return `<button data-a="dcat" data-v="${t[0]}" class="${dcat === t[0] ? 'on' : ''}">${t[1]}${r ? ` <em>${r}</em>` : ''}</button>`; }).join('')}</div>
    <h3>구간 완성 (보스까지 모든 종 ★1 → ★3)</h3><ul>${G.dexChapters().filter(c => inT(c.b)).map(c => { const g = P.dexC[c.b] || 0, can = G.dexChCan(c.b, c.keys), lo = Math.min(...c.keys.map(k => P.dexG[k] || 0)), r = G.dexChReward(c.b, Math.min(g, 1));
      return row(MD[c.b].col, `<b>${MD[c.b].n} 구간</b> <small>${c.keys.length}종 · 최저 ★${lo}</small>`, g >= 2 ? '완전 완성' : `${g ? '2단계(전부 ★3)' : '1단계(전부 ★1)'}: ${G.rewardText(r)}`, can ? `<button data-a="dexc" data-v="${c.b}">받기</button>` : ''); }).join('')}</ul>
    <h3>종별</h3><ul>${ks.map(k => {
      const n = P.dex[k] || 0, t = P.dexG[k] || 0, tiers = G.dexTiers(k), seen = n > 0, d = MD[k];
      const goal = t < 3 ? tiers[t] : tiers[2], can = G.dexCan(k);
      return row(seen ? d.col : '#555', seen ? `<b>${d.n}</b> <small>Lv ${d.lv}${d.boss ? ' · 보스' : ''}</small>` : `<b>???</b> <small>Lv ${d.lv}</small>`, `${'★'.repeat(t)}${'☆'.repeat(3 - t)} 처치 ${n.toLocaleString()}${t < 3 ? ` / ${goal.toLocaleString()}` : ' · 완료'}`, can ? `<button data-a="dex" data-v="${k}">받기</button>` : '');
    }).join('')}</ul>`;
  }
  else if (pmode === 'col') {
    const b = S.colBonus(), dr = G.dexReady() + G.dexChReady();
    h = `<div class="ph"><h2>컬렉션</h2>${X}</div>
    <div class="tabs"><button data-a="tab" data-v="col" class="on">컬렉션</button><button data-a="tab" data-v="dex">도감 ${dr ? `<em>${dr}</em>` : ''}</button></div><p class="st">완성 효과 합계: 공격 +${b.atk} · 방어 +${b.def} · 체력 +${b.hp} — 강화하지 않은 보관 장비만 등록할 수 있습니다</p>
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
    <div class="tabs"><button data-a="tab" data-v="mis" class="${t === 'mis' ? 'on' : ''}">미션 · 출석</button><button data-a="tab" data-v="chal" class="${t === 'chal' ? 'on' : ''}">도전 ${AR.riftLeft() + G.bountyReady() + AR.hardReady() + AR.raidReady() + AR.beaconReady() + AR.duskReady() ? `<em>${AR.riftLeft() + G.bountyReady() + AR.hardReady() + AR.raidReady() + AR.beaconReady() + AR.duskReady()}</em>` : ''}</button><button data-a="tab" data-v="band" class="${t === 'band' ? 'on' : ''}">용병단 ${AR.bandReady() || AR.vargosReady() || MERCS.some(m => BD.canUp(m.id)) ? '<em>!</em>' : ''}</button><button data-a="tab" data-v="ach" class="${t === 'ach' ? 'on' : ''}">업적 ${an ? `<em>${an}</em>` : ''} <small>${P.ach.length}/${ACH.length}</small></button><button data-a="tab" data-v="hunt" class="${t === 'hunt' ? 'on' : ''}">사냥터</button></div>`;
    if (t === 'band') h += bandTab();
    if (t === 'hunt') {   // 26 사냥터 안내
      const hs = S.huntZones().sort((a, b) => +S.hzFit(b) - +S.hzFit(a)), hl = S.HL, hr = Math.max(hl.t, 60) / 3600, ph = (v: number) => Math.round(v / hr).toLocaleString();
      h += `<h3>사냥 기록 · ${Math.floor(hl.t / 60)}분 <button data-a="hlr">초기화</button></h3><p class="st">처치 ${hl.kills.toLocaleString()} · 경험치 ${hl.xp.toLocaleString()} (시간당 ${ph(hl.xp)}) · 골드 ${hl.gold.toLocaleString()} (시간당 ${ph(hl.gold)}) · 장비 ${hl.gear.map((n: number, g: number) => n ? `<b style="color:${GRADE[g].c}">${GRADE[g].n} ${n}</b>` : '').filter(Boolean).join(' ') || '0'}</p>
      <p class="st">추천: 몬스터 레벨 −2 ~ +4. <b>바로 이동</b>은 가 본 곳만 골드를 내고 즉시, <b>걸어가기</b>는 무료지만 먼 곳은 몇 분 걸린다. 도착하면 자동 사냥</p><ul>${hs.map(x => {
        const fit = S.hzFit(x), on = P.hz === x.z;
        return row(ZC[x.z], `<b>${ZN[x.z]}</b> <small>Lv ${x.lo}–${x.hi}</small>${fit ? ' <em style="color:#7fffb0">추천</em>' : ''}${on ? ' <em style="color:#ffd27a">사냥 중</em>' : ''}`, x.keys.map(k => MD[k].n).join(' · '), `<span class="hzb">${S.hzKnown(x.z) ? `<button data-a="hzgo" data-v="${x.z}" class="${fit && !on && P.gold >= S.hzCost(x.z) ? 'hl' : ''}" ${P.lv < x.lo - 6 || P.gold < S.hzCost(x.z) || AR.AR.mode ? 'disabled' : ''}>바로 이동<small>${S.hzCost(x.z).toLocaleString()} G</small></button>` : '<small>처음 한 번은 걸어서</small>'}${on ? `<button data-a="hz" data-v="0">해제</button>` : `<button data-a="hz" data-v="${x.z}" ${P.lv < x.lo - 6 || AR.AR.mode ? 'disabled' : ''}>걸어가기</button>`}</span>`);
      }).join('')}</ul>`;
    }
    if (t === 'chal') {
      const f = AR.towerNext(), top = P.tower.best >= TOWER.floors, sc = towerScroll(f), rl = AR.riftLeft(), rr = riftReward(P.lv, riftPar(P.lv)), busy = AR.AR.mode !== '';
      { const D = P.depth, sh = P.inv.sshard || 0, dn = DP.DP.f; h += `<div class="mcol"><div>
      <h3>지하던전 「가라앉은 왕들의 길」 · 최고 지하 ${D.best}층</h3>
      <p>시간 제한 없이 걸어 내려가는 무덤. 층마다 <b>열쇠지기</b>를 쓰러뜨려 문을 열고, 횃대에 불을 붙이면 쓰러져도 거기서 일어난다. 가시·독 안개·금 간 바닥과 숨은 방을 조심히 살필 것.</p>
      <ul>${DP.DEPTHS.map((f, i) => `<li><div><b>지하 ${f.n}층 ${f.name} · 적 Lv ${DP.depthLv(i)}</b><small>${D.best < f.n ? '아직 내려가지 못했다' : `문 ${D.open >> i & 1 ? '열림' : '잠김'} · 횃대 ${f.braz.filter((_, j) => DP.isLit(i, j)).length}/${f.braz.length} · 숨은 상자 ${D.box >> i & 1 ? '찾음' : '?'}`}</small></div></li>`).join('')}
      <li><div><b>${P.lv < DEPTH.lv ? `Lv ${DEPTH.lv}부터` : D.at >= 0 ? `지하 ${Math.floor(D.at / 10) + 1}층 횃대에서 이어 가기` : '1층 입구부터'}</b><small>강 남쪽 돌바닥의 지하 계단으로 걸어 들어갈 수도 있다</small></div>
      <button data-a="depth" class="${P.lv >= DEPTH.lv && !busy && dn < 0 ? 'hl' : ''}" ${P.lv < DEPTH.lv || busy || dn >= 0 ? 'disabled' : ''}>${dn >= 0 ? '탐험 중' : '입장'}</button></li></ul></div><div>
      <h3>유물 바꾸기 · 영혼석 조각 ${sh}개</h3>
      <p>층마다 몬스터가 흘리는 유물을 모아 바꾼다. 영혼석 조각은 가방 창의 영혼석 탭에서 쓴다.</p>
      <ul>${DEPTH.swap.map((s, i) => `<li>${ico(IT[s.id].col, s.id)}<div><b>${IT[s.id].n} ${s.n}개</b><small>${s.c.map(([id, n]) => `${IT[id].n} ${P.inv[id] || 0}/${n}`).join(' · ')}</small></div><button data-a="dswap" data-v="${i}" ${DP.swapOk(i) ? 'class="hl"' : 'disabled'}>바꾸기</button></li>`).join('')}</ul></div></div>`; }
      h += tombCard(busy);
      h += `<div class="mcol"><div>
      <h3>잿불 첨탑 · 최고 ${P.tower.best} / ${TOWER.floors}층</h3>
      <p>층마다 ${TOWER.time}초 안에 모든 적을 쓰러뜨리면 다음 층으로. 5층마다 정예, ${TOWER.bossEvery}층마다 수호자(${TOWER.bossTime}초). 수호자 첫 돌파 때 이동 부적 ${TOWER.tpt}장.</p>
      <ul><li><div><b>${top ? `정상 도달${P.tower.top2 ? ` · ${P.tower.top2}` : ''}` : `다음 ${f}층 · 적 Lv ${towerLv(f)}`}</b><small>${top ? `모든 층을 돌파했다${P.tower.rec2 ? ` · ${TOWER.floors}층 최고 기록 ${P.tower.rec2}초` : ''} · 이동 부적으로 정상에 다시 올라 기록을 줄일 수 있다` : `첫 돌파 ${towerGold(f).toLocaleString()} 골드${sc ? ` · ${IT[sc].n} 1장` : ''}`}</small></div>
      <button data-a="tower" class="${!top && !busy ? 'hl' : ''}" ${top || busy ? 'disabled' : ''}>도전</button></li>${P.tower.best >= TOWER.bossEvery ? `
      <li class="twr"><div><b>다시 오르기 · 이동 부적 ${P.inv.tpt || 0}장</b><small>오른 수호자 층부터 다시. 이미 받은 층은 골드 ${Math.round(TOWER.recl * 100)}%${P.tower.best > TOWER.hi ? `, ${TOWER.hi}층 위 수호자는 경험치·골드 ${Math.round(TOWER.again * 100)}%` : ''}</small></div>
      <span>${AR.towerStarts().filter(x => x > 1).slice(-4).map(x => `<button data-a="twf" data-v="${x}" ${busy || !(P.inv.tpt > 0) ? 'disabled' : ''}>${x}층</button>`).join('')}</span></li>` : ''}</ul>${P.tower.top ? `<p><small>${TOWER.hi}층 도달 · ${P.tower.top}${P.tower.rec ? ` · 최고 기록 ${P.tower.rec}초` : ''}</small></p>` : ''}${!top ? `<p><small>${[[TOWER.hi, P.tower.top, TOWER_TOP], [TOWER.floors, P.tower.top2, TOWER_TOP2]].filter(x => !x[1]).map(x => { const R = x[2] as typeof TOWER_TOP; return `${x[0] === TOWER.floors ? `정상(${x[0]}층)` : `${x[0]}층`} 첫 돌파 ${R.gold.toLocaleString()} 골드 · 축복 주문서 무기·갑옷 ${R.bsw}장씩`; }).join('<br>')}</small></p>` : ''}</div><div>
      <h3>잿불 균열 · 오늘 ${rl} / ${RIFT.perDay}회</h3>
      <p>${RIFT.time}초 동안 내 레벨의 적이 계속 몰려온다. ${riftPar(P.lv)}마리 이상 쓰러뜨리면 최대 보상.</p>
      <ul><li><div><b>최대 보상</b><small>경험치 ${rr.xp.toLocaleString()} · ${rr.gold.toLocaleString()} 골드 (+ 처치 경험치)</small></div>
      <button data-a="rift" class="${rl && !busy ? 'hl' : ''}" ${!rl || busy ? 'disabled' : ''}>입장</button></li></ul>
      <h3>황혼 사냥터 · 오늘 ${Math.floor(AR.duskLeft() / 60)} / ${DUSK.min}분</h3>
      <p>하루 ${DUSK.min}분(나눠 써도 됨) 동안 내 레벨의 적이 ${DUSK.alive}마리씩 계속 채워진다. 처치 경험치·골드 ×${DUSK.xp}, 아이템은 떨어지지 않는다.</p>
      <ul><li><div><b>${AR.duskLeft() >= 60 ? `남은 ${Math.floor(AR.duskLeft() / 60)}분` : '오늘 시간 다 씀'}</b><small>나가기를 누르면 남은 시간은 그대로 남는다</small></div>
      <button data-a="dusk" class="${AR.duskReady() && !busy ? 'hl' : ''}" ${!AR.duskReady() || busy ? 'disabled' : ''}>입장</button></li></ul></div></div>`;
      G.bountyReset(); const bosses = Object.keys(MD).filter(k => MD[k].boss && MD[k].lv <= P.lv + 5).sort((a, b) => MD[a].lv - MD[b].lv);
      h += `<div class="mcol"><div>
      <h3>토벌 의뢰 · 오늘 ${P.bounty.list.filter(b => b.got).length} / ${P.bounty.list.length}</h3>
      <p>매일 내 레벨 근처 몬스터 ${BOUNTY.c}마리 의뢰 ${BOUNTY.n}개. 보상은 사냥 ${BOUNTY.min}분어치.</p>
      <ul>${P.bounty.list.map((b, i) => { const v = Math.min(b.c, b.p), r = G.bountyRewardOf(i), ok = v >= b.c && !b.got;
        return `<li><div><b>${MD[b.k].n} 토벌</b> <small style="display:inline">${v}/${b.c}</small><div class="pbar"><i style="width:${v / b.c * 100}%"></i></div><small>경험치 ${r.xp.toLocaleString()} · ${r.gold.toLocaleString()} 골드 · ${IT[r.item].n}</small></div><button data-a="bty" data-v="${i}" class="${ok ? 'hl' : ''}" ${ok ? '' : 'disabled'}>${b.got ? '완료' : '받기'}</button></li>`; }).join('')}</ul></div><div>
      <h3>보스 현상금 (보스마다 하루 1번)</h3>
      <p>오늘 처음 쓰러뜨리면 사냥 ${BOUNTY.boss}분어치 + 강화 주문서 2장. 보스보다 ${BOUNTY.gap}레벨 넘게 높으면 없음.</p>
      <ul>${bosses.map(k => { const got = P.bounty.boss[k], ok = G.bossBountyOk(k), r = bountyReward(MD[k].lv, BOUNTY.boss);
        return `<li class="${got ? 'got' : ''}"><div><b>${MD[k].n}</b> <small style="display:inline">Lv ${MD[k].lv}</small><small>${got ? '오늘 받음' : ok ? `경험치 ${r.xp.toLocaleString()} · ${r.gold.toLocaleString()} 골드` : '레벨 차이로 현상금 없음'}</small></div></li>`; }).join('')}</ul></div></div>`;
      const hl = AR.hardList();
      h += `<div class="mcol"><div style="flex:1">
      <h3>보스 하드 모드 · 오늘 ${hl.filter(k => AR.hardDone(k)).length} / ${hl.length}</h3>
      <p>한 번 잡은 보스의 강화판(레벨 +${HARD.lv}, 체력 ×${HARD.hp}, 공격 ×${HARD.atk})과 ${HARD.time}초 안에 싸운다. 보스마다 하루 1번 사냥 ${HARD.rewMin}분어치 + 축복받은 주문서(실패해도 증발 안 함), 첫 돌파는 1장 더.</p>
      <ul>${hl.length ? hl.map(k => { const d = AR.hardDef(k), r = AR.hardReward(k), dn = AR.hardDone(k);
        return `<li class="${dn ? 'got' : ''}"><div><b>${d.n}</b> <small style="display:inline">Lv ${d.lv}${P.hard.clr[k] ? ' · 돌파함' : ''}</small><small>${dn ? '오늘 받음 (보상 없이 연습 가능)' : `경험치 ${r.xp.toLocaleString()} · ${r.gold.toLocaleString()} 골드 · 축복 주문서`}</small></div><button data-a="hard" data-v="${k}" class="${!dn && !busy ? 'hl' : ''}" ${busy ? 'disabled' : ''}>도전</button></li>`; }).join('') : '<li><div><small>보스를 한 번 쓰러뜨리면 열린다</small></div></li>'}</ul></div></div>`;
      const bk = AR.beaconBoss(), bd = bk ? AR.beaconDef(bk) : null, br = bk ? AR.beaconReward(bk) : null, bt = beaconAt(), bdn = AR.beaconDone();
      h += `<div class="mcol"><div style="flex:1">
      <h3>봉화 보스 · ${bt.open ? `봉화 오름 (${bt.left}분 남음)` : `다음 봉화 ${bt.next}:00`}</h3>
      <p>누적 ${P.beacon.n || 0}회. 매일 ${BEACON.hours.map(x => x + ':00').join(' · ')}에 봉화가 오르면 ${BEACON.open}분 동안, 잡아 본 보스 중 내 레벨에 가장 가까운 보스의 봉화판(레벨 +${BEACON.lv}, 체력 ×${BEACON.hp}, 공격 ×${BEACON.atk})이 나온다. ${BEACON.time / 60}분 안에 잡으면 봉화마다 1번 사냥 ${BEACON.rewMin}분어치 + 축복 주문서 무기·갑옷 ${BEACON.bs}장씩. 봉화가 꺼져 있을 때는 보상 없이 연습.</p>
      <ul>${bd && br ? `<li class="${bdn ? 'got' : ''}"><div><b>${bd.n}</b> <small style="display:inline">Lv ${bd.lv}</small><small>${bdn ? '이번 봉화 받음 (보상 없이 연습 가능)' : bt.open ? `경험치 ${br.xp.toLocaleString()} · ${br.gold.toLocaleString()} 골드 · 축복 주문서 ${BEACON.bs * 2}장` : '봉화가 꺼져 있음 (연습만)'}</small></div><button data-a="beacon" class="${bt.open && !bdn && !busy ? 'hl' : ''}" ${busy ? 'disabled' : ''}>도전</button></li>` : '<li><div><small>보스를 한 번 쓰러뜨리면 열린다</small></div></li>'}</ul></div></div>`;
      const rk = AR.raidBoss(), rd = rk ? AR.raidDef(rk) : null, wr = rk ? AR.raidReward(rk) : null, rdn = AR.raidDone();
      h += `<div class="mcol"><div style="flex:1">
      <h3>주간 보스 레이드 · 누적 ${P.raid.n || 0}회</h3>
      <p>잡아 본 보스 중 고른 보스(처음엔 가장 높은 보스)의 레이드판(레벨 +${RAID.lv}, 체력 ×${RAID.hp}, 공격 ×${RAID.atk})과 ${RAID.time / 60}분 안에 싸운다. 주 1번(월요일 갱신) 사냥 ${RAID.rewMin}분어치 + 축복 주문서 무기·갑옷 ${RAID.bs}장씩 + 레이드 증표 ${RAID.tok}개(${RAID.time * (1 - RAID.fast) / 60}분 안에 잡으면 +${RAID.tokFast}).</p>
      <ul>${rd && wr ? `<li class="${rdn ? 'got' : ''}"><div><b>${rd.n}</b> <small style="display:inline">Lv ${rd.lv}</small><small>${rdn ? '이번 주 받음 (보상 없이 연습 가능)' : `경험치 ${wr.xp.toLocaleString()} · ${wr.gold.toLocaleString()} 골드 · 축복 주문서 ${RAID.bs * 2}장`}</small></div><button data-a="raid" class="${!rdn && !busy ? 'hl' : ''}" ${busy ? 'disabled' : ''}>도전</button></li>` : '<li><div><small>보스를 한 번 쓰러뜨리면 열린다</small></div></li>'}</ul>
      ${AR.hardList().length > 1 ? `<p class="rpick">보스 고르기: ${AR.hardList().map(k => `<button data-a="rpick" data-v="${k}" class="${k === rk ? 'hl' : ''}" ${busy ? 'disabled' : ''}>${MD[k].n}</button>`).join(' ')}</p>` : ''}
      <h3>레이드 상점 · 증표 ${P.raid.tok || 0}개</h3>
      <ul>${RSHOP.map((r, i) => { const id = AR.rshopId(r.id), it = id ? IT[id] : null, ok = !!it && (P.raid.tok || 0) >= r.c;
        return `<li><div><b>${it ? it.n : ({ ring: '레이드 보스 반지', neck: '레이드 보스 목걸이', wep: '레이드 보스 무기', arm: '레이드 보스 갑옷' } as Record<string, string>)[r.id] || r.id}</b>${r.g ? ` <small style="display:inline;color:${GRADE[r.g].c}">${GRADE[r.g].n}</small>` : ''}<small>증표 ${r.c}개${it ? '' : ' · 이 장비를 떨구는 보스부터'}</small></div><button data-a="rbuy" data-v="${i}" class="${ok ? 'hl' : ''}" ${ok ? '' : 'disabled'}>구입</button></li>`; }).join('')}</ul></div></div>`;
    }
    else if (t === 'ach') h += `${achLine()}<div class="tabs sub">${ACH_CATS.map(([v, n]) => { const r = ACH.filter(a => (v === 'all' || achCat(a) === v) && !P.ach.includes(a.id) && G.achVal(a) >= a.c).length; return `<button data-a="acat" data-v="${v}" class="${acat === v ? 'on' : ''}">${n}${r ? ` <em>${r}</em>` : ''}</button>`; }).join('')}</div><ul>${ACH.filter(a => acat === 'all' || achCat(a) === acat).sort((a, b) => +P.ach.includes(a.id) - +P.ach.includes(b.id) || +(G.achVal(b) >= b.c) - +(G.achVal(a) >= a.c)).map(a => {
      const v = Math.min(a.c, G.achVal(a)), got = P.ach.includes(a.id), ok = v >= a.c && !got;
      return `<li class="${got ? 'got' : ''}"><div><b>${a.n}</b> <small style="display:inline">${v.toLocaleString()}/${a.c.toLocaleString()}</small><div class="pbar"><i style="width:${v / a.c * 100}%"></i></div><small>${G.rewardText(a.r)}</small></div><button data-a="ach" data-v="${a.id}" class="${ok ? 'hl' : ''}" ${ok ? '' : 'disabled'}>${got ? '완료' : '받기'}</button></li>`;
    }).join('')}</ul>`;
    else if (t !== 'hunt') h += `<div class="mcol"><div>
    <h3>출석 보상 (7일 주기 · 누적 ${P.att.day}일)</h3>
    <div class="att">${ATTEND.map((r, i) => `<div class="${i < day || (!ar && i === day - 1) ? 'got' : ''} ${ar && i === day ? 'now' : ''}"><b>${i + 1}일</b>${G.rewardText(r)}</div>`).join('')}</div>
    <button class="go" data-a="att" ${ar ? '' : 'disabled'}>${ar ? `${day + 1}일째 출석 보상 받기` : '오늘 출석 완료 · 내일 다시'}</button></div><div>
    <h3>오늘의 미션</h3><ul>${G.missionOpen().map(m => {
      const v = Math.min(m.c, P.daily.prog[m.id] || 0), got = P.daily.got[m.id];
      return `<li><div><b>${m.n}</b> <small style="display:inline">${v}/${m.c}</small><div class="pbar"><i style="width:${v / m.c * 100}%"></i></div><small>${G.rewardText(m.r)}</small></div><button data-a="mis" data-v="${m.id}" class="${v >= m.c && !got ? 'hl' : ''}" ${v < m.c || got ? 'disabled' : ''}>${got ? '완료' : '받기'}</button></li>`;
    }).join('')}</ul></div></div>`;
  }
  if (pmode === 'shop') {
    const t = tab || 'buy';
    h = `<div class="ph"><h2>상인 오르덴</h2>${X}</div><p class="st">보유 ${P.gold.toLocaleString()} 골드</p>
    <div class="tabs"><button data-a="tab" data-v="buy" class="${t === 'buy' ? 'on' : ''}">구입</button><button data-a="tab" data-v="sell" class="${t === 'sell' ? 'on' : ''}">장비 판매</button></div>`;
    if (t === 'buy') h += `<ul>${SHOP.filter(k => !IT[k].cls || IT[k].cls === P.cls).map(k => { const it = IT[k]; return row(it.col, it.n, `${it.price.toLocaleString()} 골드 · ${it.desc || (it.k === 'wep' ? '공격 +' + it.atk : '방어 +' + it.def) + ' (일반 등급)'}`, `<button data-a="buy" data-v="${k}" ${P.gold < it.price ? 'disabled' : ''}>구입</button>`, k); }).join('')}</ul>`;
    else h += `<div class="bulk"><span>일괄 판매 (강화·컬렉션 필요 장비 제외)</span>${[0, 1, 2].map(g => `<button data-a="bulk" data-v="${g}" style="color:${GRADE[g].c}">${GRADE[g].n}${g ? ' 이하' : ''}</button>`).join('')}</div><ul>${P.gear.map((x, i) => row(GRADE[x.g].c, `${gtag(x.g)} ${S.gn(x)}`, `${S.sellVal(x).toLocaleString()} 골드${S.colNeed(x) ? ' · <b style="color:#9fe8ff">컬렉션 필요</b>' : ''}`, `<button data-a="sell" data-v="${i}">판매</button>`)).join('') || '<li><small>판매할 보관 장비가 없습니다</small></li>'}</ul>`;
  }
  if (pmode === 'cls') {
    const c = CLS[clsSel], st = (n: string, v: number) => `<li><span>${n}</span><i style="--v:${Math.round(Math.min(1, v) * 100)}%"></i></li>`;
    h = `<div class="full cs"><div class="fhd"><small>잿빛 왕관</small><h2>직업 선택</h2></div>
      <div class="cpick">${(Object.keys(CLS) as ClsId[]).map(id => `<button data-a="csel" data-v="${id}" class="${id === clsSel ? 'on' : ''}" style="--ic:url(${uiUrl('atk_' + id)})"><i></i><span><b>${CLS[id].n}</b><small>${CLS_TAG[id]}</small></span></button>`).join('')}</div>
      <div class="hero" style="background-image:url(${heroArt(clsSel)})"></div>
      <div class="cinfo"><small>${CLS_TAG[clsSel]} · ${c.range ? '원거리' : '근접'}</small><h3>${c.n}</h3><p>${c.desc}</p><ul class="cst">${st('체력', c.hp / 1.25)}${st('공격', c.atk / 1.4)}${st('사거리', c.range ? .95 : .3)}</ul>
        <div class="csk">${SK.filter(s => s.cls === clsSel).slice(0, 6).map(s => `<i title="${s.n}" style="background-image:url(${skillUrl(s.id)})"><em>${s.n}</em></i>`).join('')}</div>
        <button class="go" data-a="cls" data-v="${clsSel}">${c.n}로 모험 시작</button><small class="warn">시작한 뒤에는 직업을 바꿀 수 없습니다</small></div></div>`;
  }
  if (pmode === 'sound') {
    const sl = (k: 'bgm' | 'sfx' | 'amb', n: string) => `<li><div><b>${n}</b><input type="range" min="0" max="100" value="${Math.round(A.vol[k] * 100)}" data-vol="${k}"></div><span class="vv">${Math.round(A.vol[k] * 100)}</span></li>`;
    const hp = Math.round(P.opt.hp * 100);
    h = `<div class="ph"><h2>설정</h2>${X}</div>
      <h3>캐릭터</h3><ul><li><div><b>슬롯 ${S.slot + 1} · ${CLS[P.cls].n} Lv ${P.lv}</b><small>캐릭터는 3개까지 따로 저장됩니다</small></div><button data-a="p" data-v="slot">캐릭터 선택</button></li>
      <li><div><b>저장 옮기기</b><small>다른 브라우저·기기로 이 캐릭터를 옮길 때 (코드 복사 → 붙여넣기)</small></div><button data-a="p" data-v="xfer">열기</button></li>${(() => { const bk = S.backupInfo(); return `<li><div><b>자동 백업 되돌리기</b><small>${bk ? `${CLS[bk.cls].n} Lv ${bk.lv} · ${new Date(bk.ts).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })} 저장본 (30분마다 · 초기화·코드 붙여넣기 전에 자동, 지금 진행과 맞바꿈)` : '아직 백업 없음 (30분마다 자동)'}</small></div><button data-a="bak" ${bk ? '' : 'disabled'} class="${bakArm ? 'hl' : ''}">${bakArm ? '한 번 더' : '되돌리기'}</button></li>`; })()}</ul>
      <h3>플레이 기록</h3><ul><li><div><b>이번 판 별점</b><small>재미있었는지 1~5 (이 브라우저에만 기록)</small></div></li><li class="rate">${[1, 2, 3, 4, 5].map(n => `<button data-a="rate" data-v="${n}" class="${lastRate() === n ? 'hl' : ''}">${n}</button>`).join('')}</li>
      <li><div><b>기록 보내기</b><small>머문 곳·쓴 기능·끈 시점·별점 요약 코드 (게임 고칠 때 참고)</small></div><button data-a="p" data-v="plog">열기</button></li></ul><button class="reset" data-a="reset">${resetArm ? '한 번 더 누르면 모든 진행이 초기화됩니다' : '처음부터 다시 시작'}</button>
      <h3>소리</h3><ul class="snd">${sl('bgm', '배경음')}${sl('sfx', '효과음')}${sl('amb', '지역 소리 (바람·물·불)')}</ul><p class="sub">효과음·지역 소리 녹음: "Oculus Audio Pack 01" by Oculus VR, LLC (CC BY 4.0, 편집함) · Kenney · 그 밖의 CC0 녹음<br>배경음 악기 녹음: VSCO 2 Community Edition · Versilian Community Sample Library (CC0)</p>
      <h3>자동 사냥</h3><ul class="snd"><li><div><b>체력 물약 사용 기준</b><input type="range" min="10" max="80" step="5" value="${hp}" data-opt="hp"></div><span class="vv">${hp}%</span></li>
      <li><div><b>물약이 떨어지면 마을로 귀환</b><small>체력 30% 아래 · 귀환 주문서가 있을 때</small></div><button data-a="oret" class="${P.opt.ret ? 'hl' : ''}">${P.opt.ret ? '켜짐' : '꺼짐'}</button></li>
      <li><div><b>귀환하면 물약 보충 후 사냥터로 복귀</b><small>사냥터 지정·퀘스트 자동 중 · 골드 절반까지 빨간 물약 최대 100개 + 귀환 주문서</small></div><button data-a="orefill" class="${P.opt.refill !== false ? 'hl' : ''}">${P.opt.refill !== false ? '켜짐' : '꺼짐'}</button></li>
      <li><div><b>가속 물약 자동 사용</b><small>사냥터에서 가속이 끝나면 잿바람·직업 물약을 바로 마심</small></div><button data-a="ohaste" class="${P.opt.haste ? 'hl' : ''}">${P.opt.haste ? '켜짐' : '꺼짐'}</button></li>
      <li><div><b>연출 줄이기</b><small>보스 등장 흔들림·검은 막·빛 맥동·치명타 멈춤·연속 처치 불길 끄기</small></div><button data-a="olow" class="${P.opt.lowFx ? 'hl' : ''}">${P.opt.lowFx ? '켜짐' : '꺼짐'}</button></li>${Q3D ? `
      <li><div><b style="flex:none">3D 화질</b><small>자동: 기기에 맞춤 · 절약: 30 FPS·그림자 끔 · 가볍게: 태블릿·약한 폰 · 가장 빠르게: 3D 해상도 절반(흐리지만 부드러움)</small></div><button data-a="oq3d">${isAutoQ(localStorage) ? `자동(${Q3D_NAMES[(scene as unknown as { q?: number } | null)?.q ?? 0]})` : Q3D_NAMES[readQ(localStorage)]}</button></li>
      <li><div><b>성능 표시</b><small>왼쪽 아래에 FPS·몬스터 수·그리기 수·메모리 (끄면 판 번호만)</small></div><button data-a="operf" class="${localStorage.getItem(PERF_KEY) === '1' ? 'hl' : ''}">${localStorage.getItem(PERF_KEY) === '1' ? '켜짐' : '꺼짐'}</button></li>
      <li><div><b>끊김 기록</b><small>화면이 멈칫한 횟수와 길이 · ${stallWord(plog().stall)}</small></div><button data-a="p" data-v="stall">열기</button></li>` : ''}</ul>
${Q3D ? '' : `
      <h3>화면</h3><ul class="snd"><li><div><b>고전 도트 화면</b><small>옛 PC 게임처럼 도트가 보이는 질감 · 배터리 절약 (바꾸면 다시 불러옴)</small></div><button data-a="ocls" class="${classicNow() ? 'hl' : ''}">${classicNow() ? '켜짐' : '꺼짐'}</button></li></ul>`}`;
  }
  if (pmode === 'stall') {
    const R = plog().stall, s = stallSum(R), av = stallAvg(), rows = Object.entries(R.z).filter(([, q]) => q[0] > 0).sort((a, b) => b[1][0] / Math.max(1, b[1][4]) - a[1][0] / Math.max(1, a[1][4])).slice(0, 6);
    h = `<div class="ph"><h2>끊김 기록</h2>${X}</div>
      <h3>${stallWord(R)}</h3><ul><li><div><b>지금 ${av ? Math.round(1000 / av) : '-'} FPS</b><small>잰 시간 ${s.min < 1 ? '1분 안 됨' : `${Math.round(s.min)}분`} · 1분에 ${s.per.toFixed(1)}번</small></div></li></ul>
      <table class="stl"><tr><th>길이</th><th>0.05초 넘음</th><th>0.1초 넘음</th><th>0.25초 넘음</th><th>가장 긴 것</th></tr><tr><td>모두</td><td>${s.n}</td><td>${s.mid}</td><td>${s.long}</td><td>${(s.max / 1000).toFixed(2)}초</td></tr>${rows.map(([z, q]) => `<tr><td>${ZN[+z] ?? z}</td><td>${q[0]}</td><td>${q[1]}</td><td>${q[2]}</td><td>${(q[3] / 1000).toFixed(2)}초</td></tr>`).join('')}</table>
      <h3>최근</h3>${R.last.length ? `<table class="stl"><tr><th>때</th><th>곳</th><th>길이</th><th>무엇을 하던 중</th></tr>${R.last.map(e => `<tr><td>${new Date(e.t).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}</td><td>${ZN[e.z] ?? e.z}</td><td>${(e.ms / 1000).toFixed(2)}초</td><td>${e.why}</td></tr>`).join('')}</table>` : '<p class="sub">끊긴 적이 없습니다.</p>'}
      <ul><li><div><b>기록 보내기</b><small>이 표도 함께 들어갑니다</small></div><button data-a="p" data-v="plog">열기</button></li><li><div><b>지우고 다시 재기</b><small>화질을 바꾼 뒤 견줘 볼 때</small></div><button data-a="stclr">지우기</button></li></ul>`;
  }
  if (pmode === 'plog') {
    h = `<div class="ph"><h2>기록 보내기</h2>${X}</div>
      <h3>플레이 기록 코드</h3><ul class="xfer"><li><textarea id="xout" readonly rows="3">${plogCode()}</textarea></li><li><div><small>복사해서 대화창에 붙여 넣어 주세요. 저장본은 들어 있지 않아요</small></div><button data-a="pcopy">복사</button></li></ul>`;
  }
  if (pmode === 'xfer') {
    const code = S.exportSave();
    h = `<div class="ph"><h2>저장 옮기기</h2>${X}</div>
      <h3>내보내기 · 이 브라우저의 슬롯 ${S.slot + 1} (${CLS[P.cls].n} Lv ${P.lv})</h3><ul class="xfer"><li><textarea id="xout" readonly rows="3">${code}</textarea></li><li><div><small>코드를 복사해 다른 브라우저의 같은 메뉴 ‘불러오기’에 붙여 넣으세요</small></div><button data-a="xcopy">복사</button><button data-a="xfile">파일로 저장</button></li></ul>
      <h3>불러오기 · 이 브라우저의 슬롯 ${S.slot + 1} 을 덮어씀</h3><ul class="xfer"><li><textarea id="xin" rows="3" placeholder="AC1- 로 시작하는 코드를 붙여 넣기">${xIn.replace(/</g, '&lt;')}</textarea></li><li><div><small>${xMsg || '불러오면 지금 슬롯의 진행이 코드의 캐릭터로 바뀝니다'}</small></div><button data-a="xopen">파일 열기</button><button data-a="xin" class="${xArm ? 'hl' : ''}">${xArm ? '한 번 더 눌러 덮어쓰기' : '불러오기'}</button></li></ul><input type="file" id="xfilein" accept=".txt,text/plain" hidden>`;
  }
  if (pmode === 'slot') {
    h = `<div class="full sl"><div class="fhd"><small>잿빛 왕관</small><h2>캐릭터 선택</h2></div>${slotPicked ? X : ''}<div class="clsrow">${[0, 1, 2].map(i => {
      const o = i === S.slot && clsPicked ? { cls: P.cls, lv: P.lv, ts: Date.now(), q: P.q.i } : S.slotInfo(i), cur = i === S.slot;
      if (!o) return `<div class="clscard empty"><i class="plus">+</i><b>슬롯 ${i + 1}</b><small>비어 있음</small><button class="go" data-a="slot" data-v="${i}">새 캐릭터</button></div>`;
      const ago = cur ? '접속 중' : `${Math.max(1, Math.round((Date.now() - o.ts) / 60000)).toLocaleString()}분 전`;
      return `<div class="clscard ${cur ? 'cur' : ''}"><i class="hero" style="background-image:url(${heroArt(o.cls)})"></i><b><em>Lv ${o.lv}</em> ${CLS[o.cls].n}</b><small>슬롯 ${i + 1} · ${ago} · 퀘스트 ${o.q}/${QUESTS.length}</small>
        <button class="go" data-a="slot" data-v="${i}">${cur ? '이 캐릭터로 계속' : '선택'}</button>${cur ? '' : `<button class="del" data-a="sdel" data-v="${i}">${delArm === i ? '한 번 더 누르면 삭제' : '삭제'}</button>`}</div>`;
    }).join('')}</div></div>`;
  }
  if (pmode === 'offline' && off) {
    const hh = Math.floor(off.min / 60), mm = off.min % 60;
    h = `<div class="off"><h2>휴식 보상</h2><p>기사가 자리를 비운 ${hh ? hh + '시간 ' : ''}${mm}분 동안 홀로 사냥을 이어갔습니다 (최대 8시간)</p>
      <strong>경험치 ${off.xp.toLocaleString()} · ${off.gold.toLocaleString()} 골드</strong>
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
let clsSel: ClsId = 'knight'; const CLS_TAG: Record<ClsId, string> = { knight: '방패의 전사', archer: '숲의 명사수', mage: '원소의 지배자', lord: '왕관의 지휘관' };
/** 전체 화면 창(직업·캐릭터 선택): 뒤의 게임 단추를 숨김 */
const fullPane = () => { const on = !panel.hidden && (pmode === 'cls' || pmode === 'slot'); game.classList.toggle('fullp', on); panel.classList.toggle('fp', on); };
function openPanel(m: string) { if (m === 'cls') for (const id of Object.keys(CLS)) new Image().src = heroArt(id);   // 직업을 바꿔 볼 때 깜박이지 않게
  if (panel.hidden) A.sfx('open'); pmode = m; skPick = ''; bagSel = ''; tab = ''; resetArm = false; bakArm = false; xIn = ''; xMsg = ''; xArm = false; renderPanel(); panel.hidden = false; panel.scrollTop = 0; fullPane(); moreHint(); game.classList.add('pop'); }
panel.addEventListener('scroll', moreHint, { passive: true });
/** 194 강화 주문서를 고르면 주인공이 창 옆에 보이게: 3D 화면을 옆으로 밀고, 창이 가운데를 다 가리는 화면에서는 창을 오른쪽에 붙임. 마지막 장을 쓴 뒤에도 연출이 끝날 때까지 */
let encKey = '', encAt = -1e9;
function encView() {
  const id = bagSel.slice(2), open = !panel.hidden && pmode === 'inv' && tab !== 'soul', on = Q3D && open && (/^i:[bg]?s[wa]$/.test(bagSel) && P.inv[id] > 0 || encKey !== '' && performance.now() - encAt < 1500), key = on ? `${innerWidth}x${innerHeight}` : ''; if (key === encKey) return; encKey = key;
  const s3 = scene as unknown as { side: number }; panel.classList.remove('ench'); if (!on) { s3.side = 0; return; }
  const g = grect(game), free = () => grect(panel).left - g.left; if (free() < 200 && g.width >= 600) panel.classList.add('ench'); const f = free(); s3.side = f >= 180 ? Math.round((g.width - f) / 2) : 0; moreHint();
}
function closePanel() { if ((pmode === 'cls' && !clsPicked) || (pmode === 'slot' && !slotPicked)) return; if (pmode === 'offline' && off) { G.claimOffline(off, 1); off = null; } pmode = null; panel.hidden = true; A.sfx('close'); game.classList.remove('pop'); fullPane(); const n = queue.shift(); if (n) openPanel(n); }
function act(a: string, v?: string) {
  plogFeat(a === 'p' && v ? `p:${v}` : a);
  if (pmode === 'cls' && !clsPicked && a !== 'cls' && a !== 'csel') return;
  if (pmode === 'slot' && !slotPicked && a !== 'slot' && a !== 'sdel') return;
  if (a === 'use') S.useItem(v!);
  else if (a === 'sk') { if (v) S.useSkill(v); }
  else if (a === 'bag') bagSel = bagSel === v ? '' : v!;   // 가방 칸 고르기
  else if (a === 'pick') { if (v && skPick[0] === '#') { S.setBar(+skPick.slice(1), v); skPick = ''; S.save(); } else skPick = skPick === v ? '' : v!; }
  else if (a === 'barbest') { P.bar = S.bestBar(); S.save(); }   // 187 배운 스킬로 여섯 칸 채우기
  else if (a === 'skauto') { P.skOff = P.skOff.includes(v!) ? P.skOff.filter(x => x !== v) : [...P.skOff, v!]; S.save(); }   // 55 스킬 창: 단축 칸에 넣을 스킬 고르기
  else if (a === 'bar') { if (skPick) { if (skPick !== '#' + v) S.setBar(+v!, skPick[0] === '#' ? S.bar()[+skPick.slice(1)] : skPick); skPick = ''; S.save(); } else skPick = '#' + v; }
  else if (a === 'attack') S.attackNearest();
  else if (a === 'auto') S.toggleAuto();
  else if (a === 'qauto') { if (P.qAuto) { P.qAuto = false; msg('퀘스트 자동 진행 중지', '#a99fae'); } else if (G.quest() || G.bountyNext() >= 0 || G.bossNext()) S.startQuestAuto(); dirty = true; }
  else if (a === 'p') { if (pmode === v) closePanel(); else openPanel(v!); return; }
  else if (a === 'tab') tab = v!;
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
  else if (a === 'engr') S.engrave();
  else if (a === 'engr2') S.engrave2();
  else if (a === 'salv') { S.salvage(+v!); bagSel = ''; } else if (a === 'salvLow') { S.salvageLow(); bagSel = ''; } else if (a === 'craft') S.craft(v!); else if (a === 'acc') S.accEnchant(v as 'ring' | 'neck');
  else if (a === 'dex') G.claimDex(v!);
  else if (a === 'dexc') G.claimDexCh(v!);
  else if (a === 'hzgo') { if (S.hzGo(+v!)) { closePanel(); return; } }
  else if (a === 'hz') { S.setHunt(+v!); if (+v!) { closePanel(); return; } }
  else if (a === 'petUp') PE.petUp();
  else if (a === 'dollUp') DL.dollUp(v || '');
  else if (a === 'form') S.transform(v || '');
  else if (a === 'unform') S.untransform();
  else if (a === 'dollSet') DL.dollSet(v || '');
  else if (a === 'petTog') PE.petToggle();
  else if (a === 'hard') { if (AR.enterHard(v!)) { closePanel(); return; } }
  else if (a === 'raid') { if (AR.enterRaid()) { closePanel(); return; } }
  else if (a === 'rpick') AR.raidPick(v || '');
  else if (a === 'dusk') { if (AR.enterDusk()) { closePanel(); return; } }
  else if (a === 'beacon') { if (AR.enterBeacon(true)) { closePanel(); return; } }
  else if (a === 'rbuy') AR.raidBuy(+(v || 0));
  else if (a === 'depth') { if (DP.enterDepth()) { closePanel(); return; } }
  else if (a === 'dswap') DP.relicSwap(+(v || 0));
  else if (a === 'twf') { if (AR.enterTower(+(v || 0))) { closePanel(); return; } }
  else if (a === 'tower' || a === 'rift') { if (a === 'tower' ? AR.enterTower() : AR.enterRift()) { closePanel(); return; } }
  else if (a === 'leave') { if (AR.AR.mode) AR.leave(); else { S.toTown(); msg('무덤을 벗어나 마을로 돌아왔다. 불붙인 횃대에서 다시 이어 갈 수 있다.', '#c8a8ff'); } return; }
  else if (a === 'offx') { closePanel(); return; }
  else if (a === 'csel') { clsSel = v as ClsId; A.sfx('open'); }
  else if (a === 'cls') { clsPicked = true; S.setClass(v as ClsId); msg(`${CLS[v as ClsId].n}로 모험을 시작한다.`, '#ffd27a'); closePanel(); return; }
  else if (a === 'best') S.equipBest(); else if (a === 'bulk') S.sellBulk(+v!);
  else if (a === 'ach') G.claimAch(v!);
  else if (a === 'oret') { P.opt.ret = !P.opt.ret; S.save(); }
  else if (a === 'orefill') { P.opt.refill = P.opt.refill === false; S.save(); }
  else if (a === 'ohaste') { P.opt.haste = !P.opt.haste; S.save(); }
  else if (a === 'olow') { P.opt.lowFx = !P.opt.lowFx; S.save(); }
  else if (a === 'operf') { const on = localStorage.getItem(PERF_KEY) !== '1', s3 = scene as unknown as { setPerf?: (b: boolean) => void }; if (s3.setPerf) s3.setPerf(on); else localStorage.setItem(PERF_KEY, on ? '1' : '0'); }
  else if (a === 'oq3d') {   // 자동 → 높음 → 보통 → 절약 → 가볍게 → 가장 빠르게 → 자동
    const s3 = scene as unknown as { setQuality?: (q: number) => void; setAutoQ?: () => void }, q = isAutoQ(localStorage) ? 0 : readQ(localStorage) + 1;
    if (q >= Q3D_NAMES.length) { if (s3.setAutoQ) s3.setAutoQ(); else localStorage.removeItem(Q3D_KEY); } else if (s3.setQuality) s3.setQuality(q); else localStorage.setItem(Q3D_KEY, String(q)); }
  else if (a === 'ocls') { try { localStorage.setItem(CLASSIC_KEY, classicNow() ? '0' : '1'); } catch { /* 무시 */ } S.save(); location.reload(); return; }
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
  const el = e.target as HTMLInputElement; if (el.id === 'xin') { xIn = el.value; xArm = false; return; }
  if (el.dataset.opt) { P.opt.hp = +el.value / 100; (el.closest('li')!.querySelector('.vv') as HTMLElement).textContent = el.value + '%'; return; }
  if (!el.dataset.vol) return;
  A.setVol(el.dataset.vol as 'bgm' | 'sfx' | 'amb', +el.value / 100); (el.closest('li')!.querySelector('.vv') as HTMLElement).textContent = el.value;
  if (el.dataset.vol === 'sfx') A.sfx('coin');
});
// 브라우저 정책: 첫 터치·키 입력 뒤에만 소리를 켤 수 있다
addEventListener('pointerdown', () => A.unlock(), { capture: true }); addEventListener('keydown', () => A.unlock(), { capture: true });
addEventListener('visibilitychange', () => A.pause(document.hidden));
// 장면 이펙트에 맞춰 효과음
function fxSound(f: S.Fx) {
  if (f.k === 'flash') { const g = $('game'); g.classList.remove('flash'); void g.offsetWidth; g.classList.add('flash'); return; }
  A.setEar(P.x, P.y); if (f.k === 'warn') { A.sfx('ui'); return; }
  if (f.k === 'hit') A.sfx(f.c === '#ffd24a' ? 'crit' : 'hit', f.big ? 0 : P.cls === 'archer' ? 1 : P.cls === 'mage' ? 2 : 0, f.mk, f);   // 닿은 무기: 칼 0 · 화살 1 · 마법 2
  else if (f.k === 'die') { A.sfx('die', 0, f.mk, f); const ak = f.ak ?? f.mk; if (ak && AURA[ak]) A.sfx('bossout', 0, ak, f); }
  else if ((f.k === 'boom' || f.k === 'zap') && f.mk && AURA[f.mk]) A.sfx('bhit', (f.r ?? 0) > 2 ? 1 : 0, f.mk, f);
  else if (f.k === 'boom' && f.mk && SMK.has(f.mk)) A.sfx(f.mk === 'sward' ? 'zap' : 'hit', 0, 'dknight', f);
  else if (f.k === 'boom' && f.mk && VMK.has(f.mk)) { if (f.mk === 'vfire' && Math.random() < .3) A.sfx('hit', 0, 'imp', f); }   // 180 소리는 몸짓이 맡음
  else if (f.k === 'skill') { if (skSnd(f.id)) A.sfx('sk_' + f.id, 0, '', ['firewall', 'trap', 'venom', 'prey', 'ember'].includes(f.id) ? { x: f.tx, y: f.ty } : f); }   // 187 스킬마다 제 소리
  else if (f.k === 'field') { if (f.id === 'domain') A.sfx('sk_domt', 0, '', f); }
  else if (f.k === 'slash' && f.id === 'ctr') A.sfx('sk_ctr', 0, '', f);
  else if ((f.k === 'slash' || f.k === 'spin' || f.k === 'lvl') && f.id && skSnd(f.id)) { /* 'skill' 이 냄 */ }
  else if (f.k === 'boom' || f.k === 'slash' || f.k === 'spin' || f.k === 'heal' || f.k === 'quest' || f.k === 'warp') A.sfx(f.k, 0, '', f);
  else if (f.k === 'form') { if (f.how !== 'out') A.near([f.mon]); A.sfx('form', f.how === 'out' ? 1 : 0, f.mon, f); }   // 199 새 몸의 목소리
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
  const p = game.requestFullscreen?.({ navigationUI: 'hide' });
  if (!p) { if (loud) msg('이 브라우저에서는 전체화면을 지원하지 않습니다.', '#a99fae'); return; }
  p.then(() => (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape')).catch(() => { if (loud) msg('전체화면으로 전환하지 못했습니다.', '#a99fae'); });
}
const touchDev = matchMedia('(pointer: coarse)').matches;
/** 단추로 직접 나갔으면 이번에는 다시 켜지 않음 */
let fullOff = false, fullAt = -1e9;
/** 189 터치 기기: 설치한 앱은 켜자마자 전체화면(manifest), 브라우저는 첫 터치에. 손을 뗄 때만 허락되므로 pointerup 이며(댈 때 요청해 늘 거절되던 문제), 거절되거나 앱을 오가며 풀리면 다음 터치에 다시 */
addEventListener('pointerup', () => {
  const covers = Math.min(innerWidth, innerHeight) >= Math.min(screen.width, screen.height) - 2, typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? '');
  if (!touchDev || fullOff || covers || typing || document.fullscreenElement || (document as FsDoc).webkitFullscreenElement || performance.now() - fullAt < 3000) return;
  fullAt = performance.now(); goFull(false);
}, { capture: true });

/* ---------- HUD ---------- */
const skBtn = [0, 1, 2, 3, 4, 5].map(i => document.querySelector<HTMLElement>(`.sk.s${i}`)!);   // 55 단축 6칸(S.bar())
let lastQ = '', lastBuf = '';
/** 14b 버프 표시(남은 분:초) */
const BUF_N: Record<string, [string, string]> = { h1: ['가속', '#c9d6a0'], h2: ['공속', '#ff9a6a'], h2c: ['시전', '#b0a0ff'], cry: ['함성', '#ff8a6a'], msh: ['보호막', '#8ab8ff'], grd: ['수호', '#ffe08a'], blk: ['막기', '#9fc8ff'], form: ['변신', '#e0a0ff'], ctr: ['반격', '#d8e4ff'], fcs: ['집중', '#ffe08a'], ral: ['가호', '#8affc0'] };
const slowTxt = () => P.slowT > 0 ? `<span style="color:#9fe8ff">둔화 ${Math.ceil(P.slowT)}</span>` : '';
document.querySelectorAll<HTMLElement>('[data-ui]').forEach(e => e.style.setProperty('--ic', `url(${uiUrl(e.dataset.ui!)})`)); document.querySelectorAll<HTMLElement>('[data-ic]').forEach(e => e.style.setProperty('--ic', `url(${iconUrl(e.dataset.ic!)})`));
/** 지금 입은 모습 사진(v86): 직업·무기·갑옷이 바뀌면 조금 뒤(3D 가 새 모양을 입은 다음) 다시 찍어 초상·가방·캐릭터 선택에 씀. 2D 화면은 그림 초상 */
let dollUrl = '', dollKey = '', dollAt = 0;
function dollTick() {
  const k = `${P.cls}|${P.wep?.id}|${P.arm?.id}`; if (k !== dollKey) { dollKey = k; dollAt = performance.now() + 700; dollUrl = ''; $('hPor').style.backgroundImage = `url(${portrait(P.cls)})`; document.querySelector<HTMLElement>('.atk')!.style.setProperty('--ic', `url(${uiUrl('atk_' + P.cls)})`); }
  if (!dollAt || performance.now() < dollAt) return;   // 실제 시간으로 잼: 느린 기기에서 화면 수로 세면 몇십 초 걸렸음
  const s3 = scene as unknown as { shot?: (w: number, h: number, bust: boolean) => string | null } | null; if (!s3?.shot) return;
  const b = s3.shot(96, 96, true); if (!b) { dollAt = performance.now() + 500; return; } dollAt = 0;
  $('hPor').style.backgroundImage = `url(${b})`; dollUrl = s3.shot(190, 250, false) ?? ''; if (pmode === 'inv' || pmode === 'slot') dirty = true;
}
function hud() {
  const mh = S.maxHp(), mp = S.maxMp(), nx = S.need(P.lv); P.hp = Math.min(P.hp, mh);
  $('hLv').textContent = String(P.lv); $('hCls').textContent = S.cls().n; $('hGold').textContent = `${P.gold.toLocaleString()} G`; $('hPow').textContent = S.power().toLocaleString();
  $('bHp').style.width = P.hp / mh * 100 + '%'; $('tHp').textContent = `${Math.ceil(P.hp)} / ${mh}`;
  $('bMp').style.width = P.mp / mp * 100 + '%'; $('tMp').textContent = `${Math.floor(P.mp)} / ${mp}`;
  $('bXp').style.width = P.xp / nx * 100 + '%'; $('tXp').textContent = `Lv ${P.lv}  ·  ${(P.xp / nx * 100).toFixed(2)}%`;
  $('cRed').textContent = String(P.inv.red || 0); $('cBlue').textContent = String(P.inv.blue || 0); $('cRet').textContent = String(P.inv.ret || 0);
  const bufTxt = Object.entries(BUF_N).filter(([k]) => (P.bufs[k] || 0) > 0).map(([k, [n, c]]) => `<span style="color:${c}">${n} ${Math.floor(P.bufs[k] / 60)}:${String(Math.floor(P.bufs[k] % 60)).padStart(2, '0')}</span>`).join('') + slowTxt();
  if (bufTxt !== lastBuf) { lastBuf = bufTxt; $('hBuf').innerHTML = bufTxt; }
  $('bAuto').classList.toggle('on', P.auto); A.setBattle(P.cT > 0); A.setNight(dayPhase(scene.time).night); A.near(S.mons.filter(m => !m.dead && Math.hypot(m.x - P.x, m.y - P.y) < 16).map(m => m.key));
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
  // 퀘스트 카드
  const q = G.quest(), card = $('qCard');
  card.classList.toggle('on', P.qAuto); card.classList.toggle('done', G.questDone());
  const bi = q ? -1 : G.bountyNext(), bl = P.bounty.list, bb = bl[bi]; let bk: string | null = null;
  const qc = q ? G.questCh() : null;   // 111 장별 진행
  const qs = (qc ? ` · ${qc.ch}장 ${qc.n + 1}/${qc.of}` : '') + '|' + (q ? `${q.n}|${q.d}|${q.k === 'level' ? `Lv ${P.lv} / ${q.c}` : `${P.q.c} / ${q.c}`}`
    : bb ? `토벌 의뢰: ${MD[bb.k].n}|오늘의 의뢰 ${bl.filter(b => b.p >= b.c).length + 1} / ${bl.length} — 눌러서 자동 진행|${bb.p} / ${bb.c}`
    : (bk = G.bossNext()) ? `보스 현상금: ${MD[bk].n}|오늘의 의뢰 끝 — 현상금 보스 (눌러서 자동 진행)|`
    : '모든 퀘스트 완료|오늘의 토벌 의뢰·보스 현상금 끝 — 내일 새 의뢰|');
  if (qs !== lastQ) { lastQ = qs; const [c, n, d, p] = qs.split('|'); $('qC').textContent = c; $('qN').textContent = n; $('qD').textContent = d; $('qP').textContent = p; }
  // 알림 배지
  const mis = G.missionReady() + (G.attendReady() ? 1 : 0) + G.achReady() + G.bountyReady(), col = G.colReady();
  $('dMis').textContent = String(mis); $('dMis').classList.toggle('on', mis > 0);
  $('dCol').textContent = String(col); $('dCol').classList.toggle('on', col > 0);
  const m = P.tgt, tg = $('tgt');
  if (m && !m.dead) { tg.classList.add('on'); $('tgN').textContent = `${m.d.n} · Lv ${m.d.lv}`; $('tgB').style.width = Math.max(0, m.hp) / m.mhp * 100 + '%'; } else tg.classList.remove('on');
  { const bh = $('bandHud'), k = BD.band.map(u => u.id).join(); if (bh.dataset.k !== k) { bh.dataset.k = k; bh.innerHTML = BD.band.map(u => `<span style="--sc:${u.d.c}"><i style="background-image:url(${mercUrl(u.id)})"></i><b><s></s></b></span>`).join(''); } BD.band.forEach((u, i) => { const e = bh.children[i] as HTMLElement; e.classList.toggle('down', u.down > 0); (e.querySelector('s') as HTMLElement).style.width = `${Math.round((u.down ? 1 - u.down / BAND.down : u.hp / u.mhp) * 100)}%`; }); }   // 179 용병 체력
  const ab = $('arBar'), am = AR.AR.mode, dn = DP.DP.f; ab.classList.toggle('on', !!am || dn >= 0);
  if (!am && dn >= 0) $('arT').textContent = `지하 ${dn + 1}층${innerWidth < 860 ? '' : ' ' + DP.floorName(dn)} · ${P.depth.open >> dn & 1 ? '문 열림' : P.inv.dkey > 0 ? '열쇠 있음' : '열쇠 없음'}`;
  if (am) $('arT').textContent = am === 'tower' ? (AR.AR.next > 0 ? `첨탑 ${AR.AR.floor}층 돌파 · 다음 층 준비` : `첨탑 ${AR.AR.floor}층 · ${Math.ceil(AR.AR.t)}초`) : am === 'band' ? `깃발 임무 ${AR.AR.floor > BAND.waves ? '약탈대장' : `${AR.AR.floor}/${BAND.waves}`} · ${Math.ceil(AR.AR.t)}초` : am === 'vargos' ? `바르고스 · ${Math.floor(AR.AR.t / 60)}:${String(Math.floor(AR.AR.t % 60)).padStart(2, '0')}` : am === 'siege' ? `${SI.siegeLine()} · ${Math.floor(AR.AR.t / 60)}:${String(Math.floor(AR.AR.t % 60)).padStart(2, '0')}` : am === 'hard' ? `강화 ${MD[AR.AR.keys[0]].n} · ${Math.ceil(AR.AR.t)}초` : am === 'raid' ? `레이드 ${MD[AR.AR.keys[0]].n} · ${Math.ceil(AR.AR.t)}초` : am === 'beacon' ? `봉화 ${MD[AR.AR.keys[0]].n} · ${Math.ceil(AR.AR.t)}초` : am === 'dusk' ? `황혼 사냥터 · ${Math.floor(AR.AR.t / 60)}:${String(Math.floor(AR.AR.t % 60)).padStart(2, '0')} · ${AR.AR.kills}마리` : `잿불 균열 · ${Math.ceil(AR.AR.t)}초 · ${AR.AR.kills}마리`;
  const ph = (scene.time / 240) % 1; $('clock').textContent = P.zone === 5 || P.zone === 7 || P.zone === 8 || P.zone === 10 || P.zone === 12 || P.zone === 14 || P.zone === 16 || P.zone === 18 || P.zone === 20 || P.zone === 22 || P.zone === 24 || P.zone === 26 || P.zone === 28 || P.zone === 30 || P.zone === 32 || P.zone === 34 || P.zone === 36 || P.zone === 38 || P.zone === 40 || P.zone === 42 || P.zone === 44 || P.zone === 46 || P.zone >= 48 && P.zone < 56 || P.zone === 57 || P.zone === 59 ? '지하' : ph > .55 && ph < .96 ? '밤' : ph > .45 ? '해질녘' : '낮'; { const wt = weatherText(P.zone, Date.now() / 1000); if (wt) $('clock').textContent += ` · ${wt}`; }   // 94 날씨 표시
  if (dirty && pmode && pmode !== 'help' && pmode !== 'offline' && pmode !== 'xfer') { if (panelPress) return; renderPanel(); } dirty = false; encView();   // 63 누르는 중이면 다음 프레임으로 미룸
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
const bases = [mmBase(0, GH), mmBase(GH, G2), mmBase(G2, G3), mmBase(G3, G4), mmBase(G4, G5), mmBase(G5, G6), mmBase(G6, G7), mmBase(G7, G8), mmBase(G8, G9), mmBase(G9, G10), mmBase(G10, G11), mmBase(G11, G12), mmBase(G12, G13), mmBase(G13, G14), mmBase(G14, G15), mmBase(G15, G16), mmBase(G16, G17), mmBase(G17, G18), mmBase(G18, G19), mmBase(G19, G20), mmBase(G20, G21), mmBase(G21, G22), mmBase(G22, G23), mmBase(G23, G24), ...DP.DEPTHS.map(f => mmBase(f.y0, f.y0 + 60)), mmBase(G25, G26), mmBase(G26, G27), mmBase(G27, H)];
const Y0 = [0, GH, G2, G3, G4, G5, G6, G7, G8, G9, G10, G11, G12, G13, G14, G15, G16, G17, G18, G19, G20, G21, G22, G23, ...DP.DEPTHS.map(f => f.y0), G25, G26, G27], OFF = [0, 20, 10, 40, ...Array(30).fill(10)];   // 층별 미니맵 시작 행·세로 여백
// 미니맵을 누르면 그 지점으로 걸어감 (pt의 역변환)
mm.addEventListener('pointerdown', e => {
  e.stopPropagation(); const r = grect(mm), q = gp(e.clientX, e.clientY), w = worldOf(P.y), y0 = Y0[w], off = OFF[w];
  const X = (q.x - r.left) / r.width * 320, Y = (q.y - r.top) / r.height * 170, a = (X - 160) / 2, b = Y - 5 - off;
  const x = (a + b) / 2, y = (b - a) / 2 + y0;
  if (x < 0 || x >= W || worldOf(y) !== w || y < 0 || y >= H) return;
  P.qAuto = false; P.tgt = null; P.npc = false;
  // 막힌 칸이면 주변에서 걸을 수 있는 칸을 찾음
  for (let rr = 0; rr < 4; rr++) for (let k = 0; k < 12; k++) { const tx = x + Math.cos(k / 12 * 6.28) * rr, ty = y + Math.sin(k / 12 * 6.28) * rr; if (S.setPath(tx, ty)) { msg('미니맵 지점으로 이동', '#a99fae'); dirty = true; return; } }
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
  const [px, py] = pt(P.x, P.y); mg.fillStyle = '#fff'; mg.beginPath(); mg.arc(px, py, 4, 0, 7); mg.fill(); mg.strokeStyle = '#000'; mg.lineWidth = 1.5; mg.stroke();
}

/* ---------- 입력: 키보드 ---------- */
const K: Record<string, boolean> = {};
const joy = { on: false, x: 0, y: 0 };
const axis = () => {
  if (joy.on) { S.input.kx = joy.x; S.input.ky = joy.y; return; }
  S.input.kx = (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0); S.input.ky = (K.s || K.arrowdown ? 1 : 0) - (K.w || K.arrowup ? 1 : 0);
};
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || /^(TEXTAREA|SELECT)$/.test((e.target as HTMLElement)?.tagName ?? '') || (e.target as HTMLInputElement)?.type === 'text') return;   // 190 글자를 치거나 복사(Ctrl+C)할 때 단축키가 먹던 문제
  const k = e.key.toLowerCase();
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { K[k] = true; axis(); if (k.startsWith('arrow')) e.preventDefault(); return; }
  const sk = ['3', '4', '5', '6', '7', '8'].indexOf(k);
  if (sk >= 0) { const id = S.bar()[sk]; if (id) S.useSkill(id); }
  else if (k === '1') S.useItem('red'); else if (k === '2') S.useItem('blue'); else if (k === 'r') S.useItem('ret');
  else if (k === ' ') { e.preventDefault(); S.attackNearest(); }
  else if (k === 'f') act('auto'); else if (k === 'i') act('p', 'inv'); else if (k === 'k') act('p', 'skill'); else if (k === 'c') act('p', 'col'); else if (k === 'm') act('p', 'mission'); else if (k === 'h') act('p', 'help');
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
    if (pk.mon) { S.clickMon(pk.mon); return; }
    if (pk.npc) { S.clickNpc(); return; }
    if (pk.folk >= 0) { scene.talk(pk.folk); A.sfx('talk'); return; }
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
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => { /* 지원 안 함 */ }));
(async () => {
  try { await Promise.all([document.fonts.load('20px "Black Han Sans"'), document.fonts.load('15px "Gowun Dodum"'), document.fonts.load('700 20px "Noto Serif KR"'), document.fonts.load('500 15px "Noto Sans KR"')]); } catch { /* 글꼴 없이 진행 */ }
  if (!BENCH) S.claimLive();   // 저장을 읽기 전에(190): 읽은 뒤 알리면, 불러오는 동안 먼저 연 창이 얻은 것을 이 창이 덮어 버림
  const had = S.load();
  off = had ? G.offline() : null;
  G.initProgress();
  const prog = (p: number, m: string) => { $('ldBar').style.width = p * 100 + '%'; $('ldMsg').textContent = m; };
  { const T = ['왼쪽 퀘스트 카드를 누르면 목표까지 알아서 갑니다', '가방의 「최고 장비 장착」으로 한 번에 갈아입을 수 있습니다', '갑옷과 무기를 바꾸면 모습도 바뀝니다', '강화는 안전 단계를 넘으면 장비가 사라질 수 있습니다. 가방에서 확률을 먼저 확인하세요', '미션 창에서 매일 출석 보상을 받으세요']; $('ldTip').textContent = '도움말 · ' + T[Date.now() % T.length]; }
  if (Q3D) {
    try { const s3 = new (await import('./render3d/scene3d')).Scene3D(); await s3.init(game, prog); scene = s3 as unknown as Scene; }
    catch (e) { console.error(e); game.querySelector('canvas')?.remove(); scene = new Scene(); await scene.init(game, prog); msg('3D 화면을 켜지 못해 2D 로 열었다: ' + ((e as Error).message || e), '#ff8a7a'); }
  } else await scene.init(game, prog);
  bindCanvas(scene.app.canvas);
  const again = (t: string, b: string) => { if ($('again')) return; const d = document.createElement('div'); d.id = 'again'; d.innerHTML = `<p>${t}</p><button>${b}</button>`; d.querySelector('button')!.onclick = () => location.reload(); document.body.append(d); };   // 저장하지 않고 다시 읽음: 다른 창에서 더 나아간 저장을 덮지 않게
  // 189 그래픽 장치가 끊기면(메모리 부족 등) 화면이 하얘진 채 남던 문제: 저장하고 가벼운 화질로 다시 엶. 5분에 세 번 넘으면 2D 로
  if (Q3D) (scene as unknown as { onLost: () => void }).onLost = () => {
    S.save(); localStorage.removeItem(Q3D_KEY); localStorage.setItem(AUTO_KEY, '3'); const L = (JSON.parse(sessionStorage.getItem('ac.lost') || '[]') as number[]).filter(t => Date.now() - t < 3e5); L.push(Date.now()); sessionStorage.setItem('ac.lost', JSON.stringify(L));
    const go = () => { if (document.hidden) { addEventListener('visibilitychange', go, { once: true }); return; } if (L.length > 3) location.search = '?2d'; else location.reload(); }; setTimeout(go, 600);
  };
  if (Q3D && (scene as unknown as { lost?: boolean }).lost) (scene as unknown as { onLost: () => void }).onLost();   // 불러오는 중에 이미 끊겼으면
  { const hf = scene.handleFx.bind(scene); scene.handleFx = (f: S.Fx) => { if (f.k === 'enchant' && f.r) encAt = performance.now(); if (f.k === 'die') streakKill(); fxSound(f); hf(f); }; }
  if (gsize().h < 500) scene.zoom = 1;   // 휴대폰 가로: 조금 더 넓게
  const ld = $('loading'); ld.style.opacity = '0'; setTimeout(() => ld.remove(), 900);
  if (import.meta.env.PROD) setTimeout(preloadIcons, 5000);   // 작은 아이콘은 JS에 넣지 않으므로(vite.config) 설치 앱 오프라인용으로 미리 받아 캐시
  msg(had ? `돌아온 것을 환영한다, Lv ${P.lv} ${CLS[P.cls].n}여.` : '마을 로아에서 모험이 시작된다. 왼쪽 퀘스트 카드를 눌러 보자.', '#4fd1a5');
  if (Q3D) { const s3 = scene as unknown as { autoQ: boolean; q: number; onAutoQ: (q: number) => void }, say = (q: number) => msg(`이 기기에 맞춰 화질을 「${Q3D_NAMES[q]}」로 맞췄다. 설정에서 바꿀 수 있다.`, '#a99fae'); s3.onAutoQ = say; if (s3.autoQ && s3.q > 0) say(s3.q); }
  const q = G.quest(); if (q) msg(`퀘스트: ${q.n} — ${q.d}`, '#e8d6a8');
  clsPicked = had; if ([0, 1, 2].some(i => i !== S.slot && S.slotInfo(i))) queue.push('slot'); else slotPicked = true;
  if (!had) queue.push('cls', 'help');
  if (off) queue.push('offline');
  if (G.attendReady()) queue.push('mission');
  const first = queue.shift(); if (first) openPanel(first);
  setInterval(() => { S.save(); plogSave(); }, 8000); addEventListener('visibilitychange', () => { plogPause(); if (document.hidden) { S.save(); plogQuit(P.zone ?? 0, P.lv); } });
  addEventListener('pagehide', () => { S.save(); plogQuit(P.zone ?? 0, P.lv); });
  let acc = 0, liveT = 1500;
  scene.app.ticker.add(t => {
    if ((liveT -= t.deltaMS) < 0) { liveT = 1500; if (!BENCH && !S.isLive()) again('다른 창에서 게임을 열었습니다. 저장이 겹치지 않게 이 창은 멈췄습니다.', '여기서 이어 하기'); }
    if ($('again')) return;
    const dt = Math.min(.05, t.deltaMS / 1000);
    S.update(dt); scene.update(dt); show(dt); streakHud(dt); plogTick(dt, P.zone ?? 0); plogFrame(performance.now(), P.zone ?? 0, { fight: P.cT > 0, panel: !panel.hidden });
    acc += dt; if (acc > .1) { acc = 0; hud(); drawMini(); }
  });
  if (BENCH) startBench(scene.app.ticker);
  hud();
  (window as unknown as { __game: unknown }).__game = { S, G, A, AR, PE, BD, VS: VV, SI, TO, DL, SH, ST, streakHud, show, hud, scene, DP, M: { map, W, Tl, portals, decos, lamps, torches } };
})();
