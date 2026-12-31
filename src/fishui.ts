// 286 낚시 화면: 물가에 서면 뜨는 단추, 낚시 중 화면(누르기·눈금·결과), 물고기 도감
import { FISH, FI, RARE_C, RARE_N, WATERS, type FishDef, type Water } from './data/fish';
import { FS, canFish, fishHold, setCan, setDone, startFish, stopFish, waterNear, zoneSize } from './game/fish';
import { AR } from './game/arena';
import { P, setPath, hooks } from './game/state';
import { solidAt, zoneOf } from './world/map';
import sheet from './assets/fish/sheet.webp?url';

/** 그림표에서 i 번째 물고기(7×4) */
export const fishPic = (d: FishDef, cls = '') => { const i = FISH.indexOf(d); return `<i class="fpic ${cls}" style="background-image:url(${sheet});background-position:${i % 7 / 6 * 100}% ${Math.floor(i / 7) / 3 * 100}%"></i>`; };
let el: HTMLElement | null = null, btn: HTMLElement, sig = '', show = false, mark: HTMLElement, zone: HTMLElement, bar: HTMLElement;
const T: Record<string, string> = { cast: '던지는 중', wait: '찌가 쑥 들어갈 때까지 기다리세요', bite: '지금 누르세요!', miss: '', show: '' };
export function fishInit(game: HTMLElement, b: HTMLElement, open: () => void) {
  btn = b; el = document.createElement('div'); el.id = 'fish'; el.hidden = true; game.append(el);
  el.innerHTML = `<p class="ft"></p><div class="fg"><div class="ftrack"><i class="fzone"></i><i class="fmark"></i></div><div class="fprog"><i></i></div></div><div class="fcard" hidden></div><div class="fbtn"><button data-f="auto">자동</button><button data-f="dex">도감</button><button data-f="stop">그만하기</button></div>`;
  mark = el.querySelector('.fmark')!; zone = el.querySelector('.fzone')!; bar = el.querySelector('.fprog i')!;
  el.addEventListener('click', e => { const k = (e.target as HTMLElement).closest<HTMLElement>('[data-f]')?.dataset.f; if (!k) return; e.stopPropagation(); if (k === 'auto') { FS.auto = !FS.auto; sig = ''; } else { stopFish(); if (k === 'dex') open(); } });
  el.addEventListener('pointerdown', e => { if ((e.target as HTMLElement).closest('[data-f]')) return; e.preventDefault(); fishHold(true); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave'] as const) el.addEventListener(k, () => fishHold(false));
}
/** 매 장면: 눈금만 움직이고, 글·카드는 바뀔 때만 다시 씀 */
export function fishFrame() {
  if (!el) return; const on = !!FS.ph; if (el.hidden === on) { el.hidden = !on; el.parentElement!.classList.toggle('fishing', on); sig = ''; } if (!on) return;
  if (FS.ph === 'reel') { const z = zoneSize(); mark.style.bottom = FS.f * 100 + '%'; zone.style.bottom = FS.z * 100 + '%'; zone.style.height = z * 100 + '%'; zone.classList.toggle('in', FS.f >= FS.z && FS.f <= FS.z + z); bar.style.height = FS.prog * 100 + '%'; bar.style.background = FS.prog > .6 ? '#7fe08a' : FS.prog > .3 ? '#ffd060' : '#ff7a5a'; }
  const g = `${FS.ph}|${FS.fish?.id ?? ''}|${FS.auto}|${FS.n}`; if (g === sig) return; sig = g; el.dataset.ph = FS.ph; el.querySelector('.ft')!.textContent = FS.ph === 'reel' ? FS.auto ? '저절로 끌어올리는 중' : '누르고 있으면 올라갑니다\n초록 칸 안에 물고기를 두세요' : T[FS.ph]; el.querySelector('[data-f=auto]')!.classList.toggle('on', FS.auto);
  const c = el.querySelector<HTMLElement>('.fcard')!, d = FS.fish; c.hidden = FS.ph !== 'show' || !d; if (!c.hidden && d) c.innerHTML = `${FS.neu ? '<u>새로운 물고기!</u>' : FS.big ? '<u>가장 큰 기록!</u>' : ''}<b style="color:${RARE_C[d.r]}">${d.n}</b><span>${FS.cm} cm</span><small>${RARE_N[d.r]}</small>`;
}
/** 0.1초마다: 물가 단추 */
export function fishBtn(quiet: boolean) { const v = !quiet && !FS.ph && P.lv >= FI.lv && canFish() && !!waterNear(); if (v !== show) { show = v; btn.hidden = !v; } }
/** 마을 동쪽 강가로 걸어감 */
export function goBank(): boolean { if (AR.mode || zoneOf(P.x, P.y) !== 0 && zoneOf(P.x, P.y) !== 1) return false; for (let y = 43; y < 53; y++) for (let x = 24; x > 15; x--) if (!solidAt(x + .5, y + .5) && waterNear(x + .5, y + .5)) { P.auto = P.qAuto = false; P.tgt = null; setPath(x + .5, y + .5); hooks.msg('강가로 가는 중', '#8fd8ff'); return true; } return false; }
export { startFish, stopFish, FS };
/** 컬렉션 → 도감 → 낚시 */
export function fishDex(hd: (id: string, t: string) => string, tip: (k: string) => string): string {
  const all = FISH.filter(f => P.fish.n[f.id]).length, near = zoneOf(P.x, P.y) <= 1 && !AR.mode;
  return `${hd('fish', `낚시 <small>${all} / ${FISH.length}종</small>`)}${tip('fish')}<p class="st">물가에 서면 「낚시」 단추가 뜬다.${near ? ' <button data-a="bank">강가로 가기</button>' : ''}</p>${(Object.keys(WATERS) as Water[]).map(w => { const L = FISH.filter(f => f.w === w), n = L.filter(f => P.fish.n[f.id]).length;
    return `<h3 class="hq"><span>${WATERS[w].n} <small>${n} / ${L.length} · ${WATERS[w].at}</small></span>${setCan(w) ? `<button class="hl" data-a="fset" data-v="${w}">블레스드 스크롤 각 ${FI.set}</button>` : setDone(w) ? '<small>다 모음</small>' : ''}</h3><div class="fcells">${L.map(f => { const r = P.fish.n[f.id]; return `<div class="${r ? '' : 'no'}" style="--rc:${RARE_C[f.r]}">${fishPic(f)}<b>${r ? f.n : '???'}</b><small>${r ? `${r[1]} cm · ${r[0]}마리` : f.night ? f.night > 0 ? '밤에만' : '낮에만' : RARE_N[f.r]}</small></div>`; }).join('')}</div>`; }).join('')}`;
}
