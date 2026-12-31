// 284 사진 모드: 게임을 멈추고 카메라·자세·색·이름표를 골라 그림으로 저장. 처음 열 때 받음(main.ts photoOpen)
import { gp } from './rot';

export interface PhotoScene { photo(on: boolean): boolean; photoMove(dx: number, dy: number, k?: number, lift?: number): void; photoPose(k: string): void; photoPoses: readonly string[]; photoShot(max?: number): HTMLCanvasElement }
interface Info { name(): string; place(): string; sfx(k: string): void; done(): void }
/** 색: [이름, 겹치는 층(섞는 법, 색)…]. 화면 미리보기(mix-blend-mode)와 저장(globalCompositeOperation)이 같은 이름을 씀 */
export const TONES: [string, ...[GlobalCompositeOperation, string][]][] = [['원래'], ['노을', ['soft-light', '#ff8a30'], ['multiply', '#fff0dc']], ['달빛', ['soft-light', '#3a6aff'], ['multiply', '#dce6ff']], ['옛 사진', ['color', '#8a6a44'], ['soft-light', '#e8c890']], ['흑백', ['saturation', '#808080']], ['또렷하게', ['overlay', '#80808a'], ['soft-light', '#b0a8a0']]];
const POSE: Record<string, string> = { '': '이 순간', idle: '서기', walk: '달리기', atk: '공격', cast: '스킬' };
/** 이름표 글자: 가운데 아래, 금색 줄 하나 */
export function caption(g: CanvasRenderingContext2D, W: number, H: number, a: string, b: string) {
  const u = Math.min(W, H) / 100, y = H - u * 7; const l = g.createLinearGradient(0, H - u * 26, 0, H); l.addColorStop(0, '#05030800'); l.addColorStop(1, '#050308d0'); g.fillStyle = l; g.fillRect(0, H - u * 26, W, u * 26);
  g.textAlign = 'center'; g.shadowColor = '#000'; g.shadowBlur = u * 1.2; g.fillStyle = '#fff0cc'; g.font = `900 ${u * 5.2}px 'Noto Serif KR', serif`; g.fillText(a, W / 2, y - u * 4.4); g.fillStyle = '#e2bd82'; g.font = `700 ${u * 2.7}px 'Noto Serif KR', serif`; g.fillText(b, W / 2, y + u * 1.8); g.shadowBlur = 0;
  const w = Math.min(W * .3, u * 34), t = g.createLinearGradient(W / 2 - w, 0, W / 2 + w, 0); t.addColorStop(0, '#e2b46a00'); t.addColorStop(.5, '#e2b46a'); t.addColorStop(1, '#e2b46a00'); g.fillStyle = t; g.fillRect(W / 2 - w, y - u * 2.7, w * 2, Math.max(1, u * .22));
}
export function openPhoto(s: PhotoScene, host: HTMLElement, I: Info): boolean {
  if (!s.photo(true)) return false; let tone = 0, name = true, pose = '', url = '', blob: Blob | null = null; const el = document.createElement('div'); el.id = 'photo'; host.append(el);
  el.innerHTML = `<div class="tone"></div><div class="cap"></div><button class="px" data-k="x" aria-label="닫기">✕</button><p class="ph0">밀어서 돌리고, 두 손가락으로 당깁니다</p>
    <div class="pz"><button data-k="in" aria-label="가까이">+</button><button data-k="out" aria-label="멀리">−</button><button data-k="up" aria-label="위로">▲</button><button data-k="dn" aria-label="아래로">▼</button></div>
    <div class="pb"><div class="pr" data-r="pose">${['', ...s.photoPoses].map(k => `<button data-k="p:${k}">${POSE[k]}</button>`).join('')}</div><div class="pr" data-r="tone">${TONES.map((t, i) => `<button data-k="t:${i}">${t[0]}</button>`).join('')}<button data-k="n">이름표</button></div></div>
    <button class="snap" data-k="snap" aria-label="찍기"></button><div class="out" hidden><img alt="찍은 사진"><div><button class="hl" data-k="save">저장</button><button data-k="share">보내기</button><button data-k="again">다시 찍기</button></div><small>저장이 안 되면 사진을 길게 누르세요</small></div>`;
  const q = <T extends HTMLElement>(x: string) => el.querySelector<T>(x)!, out = q('.out'), img = q<HTMLImageElement>('.out img');
  const paint = () => { q('.tone').innerHTML = TONES[tone].slice(1).map(l => `<i style="mix-blend-mode:${l[0]};background:${l[1]}"></i>`).join(''); q('.cap').innerHTML = name ? `<b>${I.name()}</b><small>${I.place()}</small>` : ''; for (const b of el.querySelectorAll<HTMLElement>('[data-k]')) b.classList.toggle('on', b.dataset.k === 'p:' + pose || b.dataset.k === 't:' + tone || b.dataset.k === 'n' && name); };
  const close = () => { removeEventListener('keydown', key, true); if (url) URL.revokeObjectURL(url); el.remove(); s.photo(false); I.done(); };
  const key = (e: KeyboardEvent) => { e.stopPropagation(); if (e.key === 'Escape') { if (!out.hidden) out.hidden = true; else close(); } }; addEventListener('keydown', key, true);
  const snap = () => { const c = s.photoShot(), g = c.getContext('2d')!; for (const l of TONES[tone].slice(1) as [GlobalCompositeOperation, string][]) { g.globalCompositeOperation = l[0]; g.fillStyle = l[1]; g.fillRect(0, 0, c.width, c.height); } g.globalCompositeOperation = 'source-over'; if (name) caption(g, c.width, c.height, I.name(), I.place()); I.sfx('photo'); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 260);
    c.toBlob(b => { if (!b) return; blob = b; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(b); img.src = url; out.hidden = false; const f = file(); q('[data-k=share]').hidden = !navigator.canShare?.({ files: [f] }); }, 'image/jpeg', .92); };
  const file = () => { const d = new Date(), z = (n: number) => String(n).padStart(2, '0'); return new File([blob!], `ashen-crown-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.jpg`, { type: 'image/jpeg' }); };
  el.addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-k]'); if (!b) return; e.stopPropagation(); const k = b.dataset.k!; if (k !== 'snap') I.sfx('ui');
    if (k === 'x') { close(); return; } else if (k === 'in') s.photoMove(0, 0, 1.25); else if (k === 'out') s.photoMove(0, 0, .8); else if (k === 'up') s.photoMove(0, 0, 1, .12); else if (k === 'dn') s.photoMove(0, 0, 1, -.12); else if (k[0] === 'p' && k[1] === ':') { pose = k.slice(2); s.photoPose(pose); } else if (k[0] === 't') tone = +k.slice(2); else if (k === 'n') name = !name; else if (k === 'snap') snap(); else if (k === 'again') out.hidden = true;
    else if (k === 'save') { const f = file(), a = document.createElement('a'); a.href = url; a.download = f.name; a.click(); } else if (k === 'share') void navigator.share({ files: [file()] }).catch(() => { /* 그만둠 */ }); paint(); });
  const pts = new Map<number, { x: number; y: number }>(), gap = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }; let d0 = 0; const size = () => Math.max(320, Math.min(host.clientWidth, 900));
  el.addEventListener('pointerdown', e => { if ((e.target as HTMLElement).closest('button, .out')) return; pts.set(e.pointerId, gp(e.clientX, e.clientY)); if (pts.size === 2) d0 = gap(); q('.ph0').classList.add('off'); });
  el.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const n = gp(e.clientX, e.clientY); if (pts.size === 1) s.photoMove((n.x - p.x) / size(), (n.y - p.y) / size()); pts.set(e.pointerId, n); if (pts.size === 2) { const d = gap(); if (d0 > 0) s.photoMove(0, 0, d / d0); d0 = d; } });
  for (const k of ['pointerup', 'pointercancel', 'pointerleave'] as const) el.addEventListener(k, e => { pts.delete(e.pointerId); }); el.addEventListener('wheel', e => { e.preventDefault(); s.photoMove(0, 0, e.deltaY > 0 ? .9 : 1.1); }, { passive: false }); paint(); return true;
}
