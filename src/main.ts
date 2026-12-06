import { Scene } from './render/scene';
import { IT, SHOP, ZN, ZC } from './data/defs';
import { map, W, H, Tl } from './world/map';
import * as S from './game/state';
const { P } = S;

const $ = (id: string) => document.getElementById(id)!;
const game = $('game'), panel = $('panel'), logEl = $('log');
const scene = new Scene();

/* ---------- 알림·패널 ---------- */
function msg(t: string, c = '#e9e3da') {
  const d = document.createElement('div'); d.textContent = t; d.style.color = c; logEl.appendChild(d);
  while (logEl.children.length > 6) logEl.firstChild!.remove();
}
let pmode: string | null = null, resetArm = false, dirty = true, zoneTimer = 0;
S.hooks.msg = msg;
S.hooks.dirty = () => { dirty = true; };
S.hooks.shop = () => openPanel('shop');
S.hooks.zone = z => { const el = $('zone'); $('zoneT').textContent = ZN[z]; el.style.color = ZC[z]; el.classList.add('on'); clearTimeout(zoneTimer); zoneTimer = window.setTimeout(() => el.classList.remove('on'), 2800); };

const row = (id: string, name: string, desc: string, btn: string) => `<li><i style="background:${IT[id].col}"></i><div><b>${name}</b><small>${desc}</small></div>${btn}</li>`;
const gdesc = (x: S.Gear) => IT[x.id].k === 'wep' ? `공격 +${IT[x.id].atk! + x.e * 2}` : `방어 +${+(IT[x.id].def! + x.e * 1.5).toFixed(1)}`;
function renderPanel() {
  const X = '<button data-a="close">닫기</button>';
  let h = '';
  if (pmode === 'help') h = `<h2>잿빛 왕관</h2><ul class="help">
    <li><b>이동</b> 땅을 클릭하거나 누른 채 끌기 · WASD/방향키</li>
    <li><b>공격</b> 몬스터를 클릭하면 다가가 자동 공격</li>
    <li><b>휴대폰</b> 터치로 이동·공격 · 두 손가락으로 확대/축소 · 아래 <b>자동</b> 버튼으로 자동 사냥</li>
    <li><b>단축키</b> 1 붉은 물약 · 2 푸른 물약 · Q 화염구 · R 귀환 · I 가방 · F 자동 사냥 · 휠 확대/축소</li>
    <li><b>상점</b> 마을 서쪽의 상인 오르덴을 클릭</li>
    <li><b>강화</b> 무기 +6, 갑옷 +4까지는 안전. 이후 성공률 34%, 실패하면 증발</li>
    <li><b>지역</b> 바람 언덕(Lv1~5) → 검은 숲(5~10) → 무너진 성채(10~16) → 잿불 협곡(16~)</li>
    <li><b>목표</b> 협곡 남동쪽의 잿불 와이번 카르각 (Lv20 이상 권장)</li>
    <li><b>시간</b> 4분마다 낮과 밤이 바뀝니다. 밤에는 등불이 길을 밝힙니다</li></ul>
    <button class="go" data-a="close">모험 시작</button>`;
  if (pmode === 'inv') {
    const st = Object.keys(P.inv).filter(k => P.inv[k] > 0);
    h = `<div class="ph"><h2>가방</h2>${X}</div>
      <div class="eq"><div><small>무기</small><b>${S.gn(P.wep)}</b></div><div><small>갑옷</small><b>${S.gn(P.arm)}</b></div></div>
      <p class="st">공격력 ${Math.round(S.atk())} · 방어력 ${S.def().toFixed(1)} · ${P.gold.toLocaleString()} 골드${P.boss ? ` · 카르각 처치 ${P.boss}회` : ''}</p>
      <h3>소모품</h3><ul>${st.map(k => row(k, `${IT[k].n} ×${P.inv[k]}`, IT[k].desc!, `<button data-a="use" data-v="${k}">사용</button>`)).join('') || '<li><small>비어 있음</small></li>'}</ul>
      <h3>보관 장비</h3><ul>${P.gear.map((x, i) => row(x.id, S.gn(x), gdesc(x), `<button data-a="eq" data-v="${i}">장착</button>`)).join('') || '<li><small>몬스터가 떨어뜨린 장비가 여기 쌓입니다</small></li>'}</ul>
      <button class="reset" data-a="reset">${resetArm ? '한 번 더 누르면 모든 진행이 초기화됩니다' : '처음부터 다시 시작'}</button>`;
  }
  if (pmode === 'shop') h = `<div class="ph"><h2>상인 오르덴</h2>${X}</div><p class="st">보유 ${P.gold.toLocaleString()} 골드</p>
    <h3>구입</h3><ul>${SHOP.map(k => { const it = IT[k]; return row(k, it.n, `${it.price.toLocaleString()} 골드 · ${it.desc || (it.k === 'wep' ? '공격 +' + it.atk : '방어 +' + it.def)}`, `<button data-a="buy" data-v="${k}" ${P.gold < it.price ? 'disabled' : ''}>구입</button>`); }).join('')}</ul>
    <h3>장비 판매</h3><ul>${P.gear.map((x, i) => row(x.id, S.gn(x), `${S.sellVal(x).toLocaleString()} 골드에 판매`, `<button data-a="sell" data-v="${i}">판매</button>`)).join('') || '<li><small>판매할 보관 장비가 없습니다</small></li>'}</ul>`;
  panel.innerHTML = h;
}
function openPanel(m: string) { pmode = m; resetArm = false; renderPanel(); panel.hidden = false; }
function closePanel() { pmode = null; panel.hidden = true; }
function act(a: string, v?: string) {
  if (a === 'use') S.useItem(v!); else if (a === 'skill') S.skill();
  else if (a === 'inv') pmode === 'inv' ? closePanel() : openPanel('inv');
  else if (a === 'close') closePanel(); else if (a === 'eq') S.equip(+v!); else if (a === 'buy') S.buy(v!); else if (a === 'sell') S.sell(+v!);
  else if (a === 'auto') S.toggleAuto();
  else if (a === 'full') { const d = document as Document & { webkitFullscreenElement?: Element }; if (document.fullscreenElement || d.webkitFullscreenElement) document.exitFullscreen?.().catch(() => { }); else (game.requestFullscreen?.({ navigationUI: 'hide' }) ?? Promise.reject()).catch(() => msg('이 브라우저에서는 전체화면을 지원하지 않습니다.', '#a99fae')); }
  else if (a === 'zin') scene.zoom = Math.min(1.9, scene.zoom + .15); else if (a === 'zout') scene.zoom = Math.max(.65, scene.zoom - .15);
  else if (a === 'reset') { if (!resetArm) { resetArm = true; renderPanel(); return; } S.resetSave(); location.reload(); }
  if (pmode && pmode !== 'help') renderPanel();
}
document.addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-a]'); if (b) { act(b.dataset.a!, b.dataset.v); b.blur(); } });

/* ---------- HUD ---------- */
function hud() {
  const mh = S.maxHp(), mp = S.maxMp(), nx = S.need(P.lv); P.hp = Math.min(P.hp, mh);
  $('hLv').textContent = String(P.lv); $('hGold').textContent = `${P.gold.toLocaleString()} 골드`;
  $('hStat').textContent = `공격 ${Math.round(S.atk())} · 방어 ${S.def().toFixed(1)}`;
  $('oHp').style.height = P.hp / mh * 100 + '%'; $('tHp').textContent = `${Math.ceil(P.hp)}/${mh}`;
  $('oMp').style.height = P.mp / mp * 100 + '%'; $('tMp').textContent = `${Math.floor(P.mp)}/${mp}`;
  $('bXp').style.width = P.xp / nx * 100 + '%'; $('tXp').textContent = `EXP ${(P.xp / nx * 100).toFixed(2)}%`;
  $('cRed').textContent = String(P.inv.red || 0); $('cBlue').textContent = String(P.inv.blue || 0); $('cRet').textContent = String(P.inv.ret || 0);
  $('bAuto').classList.toggle('on', P.auto);
  $('qCool').style.transform = `scaleY(${Math.max(0, P.qcd / 1.5)})`;
  const m = P.tgt, tg = $('tgt');
  if (m && !m.dead) { tg.classList.add('on'); $('tgN').textContent = `${m.d.n} · Lv ${m.d.lv}`; $('tgB').style.width = Math.max(0, m.hp) / m.mhp * 100 + '%'; } else tg.classList.remove('on');
  const ph = (scene.time / 240) % 1; $('clock').textContent = ph > .55 && ph < .96 ? '밤' : ph > .45 ? '해질녘' : '낮';
  if (dirty && pmode && pmode !== 'help') renderPanel(); dirty = false;
}
/* ---------- 미니맵(아이소 다이아몬드) ---------- */
const mm = $('mm') as HTMLCanvasElement, mg = mm.getContext('2d')!;
const base = document.createElement('canvas'); base.width = 320; base.height = 170;
{
  const g = base.getContext('2d')!, C: Record<number, string> = { [Tl.G]: '#4e7a3a', [Tl.PA]: '#9a8458', [Tl.WA]: '#2c6a96', [Tl.TR]: '#25461f', [Tl.ST]: '#8a8278', [Tl.WL]: '#5d5751', [Tl.DK]: '#2f4d2c', [Tl.AS]: '#5a4038', [Tl.FO]: '#7cc8ff', [Tl.RK]: '#2a201e', [Tl.HS]: '#a8473a' };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { g.fillStyle = C[map[y * W + x]]; g.beginPath(); const cx = 160 + (x - y) * 2, cy = 5 + (x + y); g.moveTo(cx, cy); g.lineTo(cx + 2, cy + 1); g.lineTo(cx, cy + 2); g.lineTo(cx - 2, cy + 1); g.fill(); }
}
function drawMini() {
  mg.clearRect(0, 0, 320, 170); mg.drawImage(base, 0, 0);
  const pt = (x: number, y: number) => [160 + (x - y) * 2, 5 + (x + y)];
  for (const m of S.mons) { if (m.dead) continue; const [x, y] = pt(m.x, m.y); mg.fillStyle = m.d.boss ? '#ff3b2f' : '#ff7070cc'; const r = m.d.boss ? 7 : 2.5; mg.fillRect(x - r / 2, y - r / 2, r, r); }
  const [nx, ny] = pt(S.NPC.x, S.NPC.y); mg.fillStyle = '#e8c15a'; mg.fillRect(nx - 2.5, ny - 2.5, 5, 5);
  const [px, py] = pt(P.x, P.y); mg.fillStyle = '#fff'; mg.beginPath(); mg.arc(px, py, 4, 0, 7); mg.fill(); mg.strokeStyle = '#000'; mg.lineWidth = 1.5; mg.stroke();
}

/* ---------- 입력 ---------- */
const K: Record<string, boolean> = {};
const keyAxis = () => { S.input.kx = (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0); S.input.ky = (K.s || K.arrowdown ? 1 : 0) - (K.w || K.arrowup ? 1 : 0); };
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { K[k] = true; keyAxis(); if (k.startsWith('arrow')) e.preventDefault(); return; }
  if (k === '1') S.useItem('red'); else if (k === '2') S.useItem('blue'); else if (k === 'q') S.skill(); else if (k === 'r') S.useItem('ret');
  else if (k === 'i') act('inv'); else if (k === 'f') act('auto'); else if (k === 'escape') closePanel(); else if (k === '=' || k === '+') act('zin'); else if (k === '-') act('zout');
});
addEventListener('keyup', e => { K[e.key.toLowerCase()] = false; keyAxis(); });
addEventListener('blur', () => { for (const k in K) K[k] = false; keyAxis(); S.input.hold = null; });

const clampZ = (z: number) => Math.max(.6, Math.min(2, z));
function bindCanvas(cv: HTMLCanvasElement) {
  const pts = new Map<number, { x: number; y: number }>();
  let pinch: { d: number; z: number } | null = null;
  const spread = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown', e => {
    if (e.button > 0) return; e.preventDefault();
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { cv.setPointerCapture(e.pointerId); } catch { /* 합성 이벤트 등 */ }
    if (pts.size === 2) { pinch = { d: spread(), z: scene.zoom }; S.input.hold = null; return; }   // 두 손가락: 확대/축소만
    if (pts.size > 2) return;
    if (!panel.hidden && pmode !== 'help') closePanel(); if (P.dead) return;
    const pk = scene.pick(e.clientX, e.clientY, e.pointerType === 'touch');
    if (pk.mon) { S.clickMon(pk.mon); return; }
    if (pk.npc) { S.clickNpc(); return; }
    S.clickGround(pk.tile.x, pk.tile.y); S.input.hold = pk.tile; S.input.holdT = .3;
  });
  cv.addEventListener('pointermove', e => {
    if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size === 2) { scene.zoom = clampZ(pinch.z * spread() / pinch.d); return; }
    const pk = scene.pick(e.clientX, e.clientY, e.pointerType === 'touch');
    if (e.pointerType !== 'touch') { scene.hover = pk.mon; game.classList.toggle('atk', !!pk.mon); }
    if (S.input.hold) S.input.hold = pk.tile;
  });
  const up = (e: PointerEvent) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) S.input.hold = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); scene.zoom = clampZ(scene.zoom * (e.deltaY > 0 ? .9 : 1.1)); }, { passive: false });
}

/* ---------- 시작 ---------- */
(async () => {
  try { await Promise.all([document.fonts.load('20px "Black Han Sans"'), document.fonts.load('15px "Gowun Dodum"'), document.fonts.load('800 20px "Nanum Myeongjo"')]); } catch { /* 글꼴 없이 진행 */ }
  const had = S.load();
  await scene.init(game, (p, m) => { $('ldBar').style.width = p * 100 + '%'; $('ldMsg').textContent = m; });
  bindCanvas(scene.app.canvas);
  if (Math.min(innerWidth, innerHeight) < 600) scene.zoom = .95;   // 휴대폰은 조금 더 넓게
  const ld = $('loading'); ld.style.opacity = '0'; setTimeout(() => ld.remove(), 900);
  msg(had ? `돌아온 것을 환영한다, Lv ${P.lv} 기사여.` : '마을 로아에서 모험이 시작된다. 동쪽 길을 따라가 보자.', '#4fd1a5');
  if (!had) openPanel('help');
  setInterval(S.save, 8000); addEventListener('visibilitychange', () => { if (document.hidden) S.save(); });
  let acc = 0;
  scene.app.ticker.add(t => {
    const dt = Math.min(.05, t.deltaMS / 1000);
    S.update(dt); scene.update(dt);
    acc += dt; if (acc > .1) { acc = 0; hud(); drawMini(); }
  });
  hud();
  (window as unknown as { __game: unknown }).__game = { S, scene };
})();
