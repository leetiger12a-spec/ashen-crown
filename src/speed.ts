// 휴대폰 속도 재기(293): 설정에서 누르면 저장한 뒤 ?speed 로 다시 열려, 저장이 잠긴 채 장면마다 몇 초씩 실제 게임을 돌리며 잰다.
// 결과는 화면 한 장과 복사할 글로만 보여 줌. 아무 데도 보내지 않음.
import * as S from './game/state';
import { TC, zoneOf } from './world/map';
import { SK } from './data/content';
import { Q3D_NAMES } from './render3d/parity3d';
import { GRADE_W, gpuShort, grade, hotWord, rowOf, saverWord, slowest, speedText, whyOf, type Row, type Shot } from './game/speedsum';
import { stallSum } from './game/stall';
import { plog } from './game/playlog';

interface Tk { fns: ((t: { deltaMS: number }) => void)[]; draw: () => void; ready: () => boolean; onFrame: (ms: number) => void; cap: number }
interface Sc { app: { ticker: Tk; canvas: HTMLCanvasElement }; r: { info: { render: { calls: number; triangles: number } }; getPixelRatio(): number; setPixelRatio(n: number): void }; q: number; autoQ: boolean; gpu: string; build: number; time: number; zoom: number; onLost: () => void }
export interface Ui { open: (m: string) => void; close: () => void; back: () => void }
/** 시험에서 짧게 돌리려고 바꿀 수 있음(ms) */
export const TIME = (() => { const v = Number(new URLSearchParams(location.search).get('speed')); return v > 0 ? { settle: v, run: v, half: v } : { settle: 4000, run: 5000, half: 3000 }; })();
const P = S.P, rest = (ms: number) => new Promise<void>(q => setTimeout(q, ms));
type Mon = (typeof S.mons)[number];
interface Place { n: string; go: () => void; tick?: (dt: number) => void; end?: () => void }

/** 그 지역에서 몬스터가 가장 많이 모인 자리 */
function pack(z: number): Mon | null { let b: Mon | null = null, n = -1; for (const m of S.mons) { if (m.d.boss || zoneOf(m.sx, m.sy) !== z) continue; const c = S.mons.filter(o => !o.d.boss && Math.hypot(o.sx - m.sx, o.sy - m.sy) < 9).length; if (c > n) { n = c; b = m; } } return b; }
function places(ui: Ui, s: Sc): Place[] {
  const day = () => { s.time = 240 * 4.36; }, at = (x: number, y: number) => { P.x = x; P.y = y; P.path = []; P.tgt = null; P.auto = P.qAuto = false; }, town = () => { day(); at(TC.x, TC.y + 1); };
  const mark = new Set<Mon>(); let skT = 0, skI = 0; const mine = SK.filter(k => k.cls === P.cls);
  /** 죽지 않게 해 두고 계속 싸움: 처치가 없으니 얻는 것도 없음(저장도 잠겨 있음) */
  const fight = (first: Mon | null) => (dt: number) => {
    for (const m of S.mons) if (!m.dead && Math.hypot(m.x - P.x, m.y - P.y) < 14) { m.hp = m.mhp = 1e12; mark.add(m); if (!m.d.boss && Math.hypot(m.x - P.x, m.y - P.y) < 9) m.st = 'chase'; }
    if (!P.tgt || P.tgt.dead) P.tgt = first && !first.dead ? first : S.mons.filter(m => !m.dead).reduce<Mon | null>((a, m) => !a || Math.hypot(m.x - P.x, m.y - P.y) < Math.hypot(a.x - P.x, a.y - P.y) ? m : a, null);
    if ((skT -= dt) < 0 && mine.length) { skT = .7; P.mp = S.maxMp(); S.useSkill(mine[skI++ % mine.length].id, true); }
  };
  const hunt = (n: string, z: number): Place => ({ n, go: () => { day(); const m = pack(z); if (m) at(m.sx - 1.2, m.sy); }, tick: fight(null) });
  const boss = (n: string, key: string): Place => { const b = S.mons.find(m => m.key === key) ?? null; return { n, go: () => { day(); if (b) { b.dead = false; at(b.sx - 2, b.sy); P.tgt = b; b.st = 'chase'; } }, tick: fight(b) }; };
  let a = 0; const run: Place = { n: '달리기', go: () => { day(); at(TC.x, TC.y + 6); a = 0; }, tick: () => { if (P.path.length) return; for (let i = 0; i < 8; i++) { a += 1.1; const x = 18 + Math.cos(a) * 11, y = 38 + Math.sin(a) * 13; S.walkTo(x, y); if (P.path.length) return; } } };
  return [{ n: '마을', go: town }, run, hunt('사냥터(풀밭)', 1), hunt('사냥터(숲)', 2), hunt('던전', 5), hunt('많은 몬스터', 36), boss('보스(모르반)', 'lich'), boss('보스(본 드래곤)', 'mordrx'), { n: '가방 창', go: () => { town(); ui.open('inv'); }, end: ui.close }, { n: '마을(끝)', go: town }];
}

export async function runSpeed(scene: unknown, ui: Ui) {
  const s = scene as Sc, tk = s.app.ticker, auto = s.autoQ, draw = tk.draw, frame = tk.onFrame; s.autoQ = false; s.zoom = 1;   // 재는 동안 화질이 바뀌지 않게
  let stop = false, lost = false, hid = false; s.onLost = () => { lost = stop = true; };
  document.addEventListener('visibilitychange', () => { hid = true; });
  void (navigator as unknown as { wakeLock?: { request(k: 'screen'): Promise<unknown> } }).wakeLock?.request('screen').catch(() => { /* 화면이 꺼지면 그 장면을 다시 잼 */ });
  const veil = document.createElement('div'); veil.id = 'speed'; veil.innerHTML = '<div class="spb"><b></b><small>저장은 잠겨 있습니다. 끝날 때까지 그대로 두세요.</small><button>그만</button></div>'; document.body.append(veil);
  const word = veil.querySelector('b')!; veil.querySelector('button')!.onclick = () => ui.back();
  let cur: Shot | null = null, t0 = 0, tick: Place['tick'];
  tk.fns.unshift(t => { t0 = performance.now(); P.hp = S.maxHp(); P.dead = 0; tick?.(Math.min(.05, t.deltaMS / 1000)); });
  tk.onFrame = ms => { frame.call(tk, ms); if (cur) cur.gap.push(ms); };
  tk.draw = () => { const a = performance.now(); draw(); if (cur) { cur.sim.push(a - t0); cur.draw.push(performance.now() - a); const i = s.r.info.render; cur.calls = Math.max(cur.calls, i.calls); cur.tri = Math.max(cur.tri, i.triangles); } };
  const take = async (n: string, ms: number): Promise<Shot> => { const c: Shot = { n, gap: [], sim: [], draw: [], calls: 0, tri: 0, mons: S.mons.filter(m => !m.dead && Math.hypot(m.x - P.x, m.y - P.y) < 14).length }, end = performance.now() + ms; await new Promise<void>(q => requestAnimationFrame(() => q())); cur = c; while (performance.now() < end || c.gap.length < 3 && performance.now() < end + 60000) { await rest(50); if (stop) break; } cur = null; c.gap.shift(); return c; };
  word.textContent = '속도 재기 준비 중'; await rest(TIME.settle / 2);
  const L = places(ui, s), R: Row[] = [];
  const play = async (p: Place, i: number) => { word.textContent = `속도 재는 중 ${i + 1}/${L.length} · ${p.n}`; p.go(); tick = p.tick; await rest(TIME.settle); };
  for (let i = 0; i < L.length && !stop; i++) { let c: Shot; for (let k = 0; ; k++) { while (document.hidden) await rest(300); hid = false; await play(L[i], i); c = await take(L[i].n, TIME.run); if (!hid || k > 3 || stop) break; L[i].end?.(); } L[i].end?.(); tick = undefined; if (c.gap.length) R.push(rowOf(c)); }
  let why = '';
  if (R.length && !stop) { const lo = slowest(R), i = L.findIndex(p => p.n === lo.n); if (grade(lo, tk.cap)) { const pr = s.r.getPixelRatio(); await play(L[i], i); word.textContent = `까닭 찾는 중 · ${lo.n}`; const again = rowOf(await take(lo.n, TIME.half)); s.r.setPixelRatio(pr / 2); await rest(TIME.settle / 4); const h = rowOf(await take('', TIME.half)); s.r.setPixelRatio(pr); L[i].end?.(); tick = undefined; why = whyOf(lo, h.fps, tk.cap, again); } else why = whyOf(lo, 0, tk.cap); }
  // 화면이 낼 수 있는 장수: 다 잰 뒤 게임 계산까지 멈추고 1초(296: 처음 준비하는 때에 재면 바빠서 낮게 나와 절전 모드로 잘못 알림)
  let hz = 0; { const rdy = tk.ready, fns = tk.fns; tk.ready = () => false; tk.fns = []; const a = performance.now(); let k = 0; while (performance.now() - a < 1000) { await new Promise<void>(q => requestAnimationFrame(() => q())); k++; } hz = Math.round(k * 1000 / (performance.now() - a)); tk.fns = fns; tk.ready = rdy; }
  const cap = tk.cap; tk.draw = () => { }; tk.ready = () => false; if (R.length > 1) await show();
  else { word.textContent = lost ? '그래픽 장치가 멈춰 재지 못했습니다' : '재지 못했습니다'; veil.querySelector('button')!.textContent = '게임으로'; }

  async function show() {
    let model = ''; try { model = (await (navigator as unknown as { userAgentData?: { getHighEntropyValues(k: string[]): Promise<{ model?: string }> } }).userAgentData?.getHighEntropyValues(['model']))?.model ?? ''; } catch { /* 알 수 없음 */ }
    const ua = navigator.userAgent, dev = model || ua.match(/Android [\d.]+; ([^;)]+?)(?: Build|\))/)?.[1]?.replace(/^K$/, '안드로이드') || (/iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? '안드로이드' : '컴퓨터');
    const c = s.app.canvas, d = new Date(), p2 = (v: number) => String(v).padStart(2, '0'), st = stallSum(plog().stall), first = R[0], last = R.at(-1)!;
    const plain = [lost ? '재는 중 그래픽 장치가 멈춤' : '', last.n === '마을(끝)' ? hotWord(first, last) : '', saverWord(hz), st.min >= 1 ? `평소 끊김 1분에 ${st.per.toFixed(1)}번, 가장 긴 것 ${(st.max / 1000).toFixed(2)}초` : ''].filter(Boolean).join(' · ');
    const q = `${auto ? '자동' : '직접'}(${Q3D_NAMES[s.q] ?? s.q})`, info = { ver: s.build, at: `${d.getMonth() + 1}/${d.getDate()} ${p2(d.getHours())}:${p2(d.getMinutes())}`, dev, gpu: gpuShort(s.gpu), scr: `${innerWidth}x${innerHeight} 그림 ${c.width}x${c.height}`, q, cap, hz, plain, why };
    const txt = speedText(info, R), esc = (x: string) => x.replace(/[&<>"]/g, m => `&#${m.charCodeAt(0)};`), lo = slowest(R), bad = R.filter(r => grade(r, cap));
    veil.className = 'done'; veil.innerHTML = `<section><header><h2>${bad.length ? `가장 느린 곳: ${esc(lo.n)} ${lo.fps}장` : '모든 장면이 부드러움'}</h2><button data-k="copy" class="hl">글로 복사</button><button data-k="back">게임으로</button></header>
      <p>${esc(dev)} · ${esc(info.gpu)} · 화질 ${esc(q)}${cap ? ` ${cap}장 제한` : ''} · 화면 ${esc(info.scr)} · v${s.build} · ${info.at}</p>
      <table class="stl"><tr><th>장면</th><th>1초에 그린 장수</th><th>느린 순간</th><th>가장 긴 멈춤</th><th>한 장 계산</th><th></th></tr>${R.map(r => { const g = grade(r, cap); return `<tr class="g${g}"><td>${esc(r.n)}</td><td><b>${r.fps}</b></td><td>${r.low}</td><td>${(r.max / 1000).toFixed(2)}초</td><td>${r.cpu}ms</td><td>${GRADE_W[g]}</td></tr>`; }).join('')}</table>
      <p>까닭: ${esc(why)}${plain ? `<br>${esc(plain)}` : ''}</p><textarea readonly hidden></textarea></section>`;
    const ta = veil.querySelector('textarea')!; ta.value = txt;
    veil.querySelector<HTMLButtonElement>('[data-k=back]')!.onclick = () => ui.back();
    veil.querySelector<HTMLButtonElement>('[data-k=copy]')!.onclick = async e => { const b = e.currentTarget as HTMLButtonElement; try { await navigator.clipboard.writeText(txt); b.textContent = '복사됨'; } catch { ta.hidden = false; ta.select(); b.textContent = document.execCommand?.('copy') ? '복사됨' : '아래 글을 길게 눌러 복사'; } };
  }
}
