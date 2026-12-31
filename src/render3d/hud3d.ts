// 실시간 3D 화면 위 글자층(2단계): 피해 숫자, 몬스터 체력바, 대상 이름·레벨, 상인·마을 사람 이름, 말풍선.
// 3D 위치를 화면 좌표로 바꿔 DOM 으로 그림(글자가 선명하고 한글 글꼴을 그대로 씀).
import type { Mon } from '../game/state';
import { titleWorn } from '../data/titles.ts';

type Scr = (x: number, h: number, y: number) => { x: number; y: number; z: number; w: number; h: number };
const css = (e: HTMLElement, s: string) => (e.style.cssText = s, e);
const place = (e: HTMLElement, x: number, y: number, extra = '') => { e.style.transform = `translate(${x | 0}px,${y | 0}px) translate(-50%,-100%)${extra}`; };
const NAME = 'position:absolute;left:0;top:0;font:700 13px "Noto Serif KR",serif;white-space:nowrap;text-shadow:0 1px 2px #000,0 0 3px #000;will-change:transform';

export interface Label { x: number; y: number; h: number; text: string; color: string; /** 마을 사람 이름: 겹치면 위로 비킴(290) */ up?: boolean; /** 294 이름 위에 얹을 칭호 */ ttl?: number; /** 칭호를 흐리게(싸우는 중) */ dim?: boolean }

/** 이름 글자 너비 어림(13px 굵은 바탕체) */
const wide = (t: string) => { let w = 0; for (const c of t) w += c === ' ' || c === '!' || c === '?' ? 5 : 13; return w; };
/** 겹친 이름 비키기: 화면 아래(가까운) 이름은 제자리, 뒤쪽 이름이 한 줄씩 위로. 돌려주는 값 = 올릴 높이(px) */
export function liftLabels(L: { x: number; y: number; text: string; up?: boolean; /** 이름 위 칭호의 너비·높이 */ box?: [number, number] }[]): number[] {
  const out = L.map(() => 0), put: { x: number; y: number; w: number; h: number }[] = [];
  const ord = L.map((_, i) => i).sort((a, b) => +!!L[a].up - +!!L[b].up || L[b].y - L[a].y);
  for (const i of ord) {
    const l = L[i], w = wide(l.text); let y = l.y;
    if (l.up) for (let n = 0; n < 12; n++) { const c = put.find(q => Math.abs(q.x - l.x) < (q.w + w) / 2 + 4 && y - q.y < 15 && q.y - y < q.h); if (!c) break; y = c.y - c.h - .01; }
    put.push({ x: l.x, y, w: Math.max(w, l.box?.[0] ?? 0), h: 15 + (l.box?.[1] ?? 0) }); out[i] = l.y - y;
  }
  return out;
}

/** 294 칭호끼리 겹치면 앞의 것(내 것, 먼저 온 가족)만 보임. 이름은 그대로. 돌려주는 값 = 보일지 */
export function plateShow(B: ({ x: number; y: number; w: number; h: number } | null)[]): boolean[] {
  const on: { x: number; y: number; w: number; h: number }[] = [];
  return B.map(b => { if (!b || on.some(q => Math.abs(q.x - b.x) < (q.w + b.w) / 2 && b.y - b.h < q.y && q.y - q.h < b.y)) return false; on.push(b); return true; });
}

export class Hud3D {
  private nums: { e: HTMLDivElement; x: number; y: number; t: number }[] = [];
  private bars: { o: HTMLDivElement; i: HTMLDivElement }[] = [];
  private labels: HTMLDivElement[] = []; private ttls: { e: HTMLDivElement; c: number; w: number; h: number }[] = []; /** 294 칭호의 움직이는 빛 끔(연출 줄이기·가벼운 화질) */ calm = false; private lift: { t: string; v: number }[] = [];
  private tgt: HTMLDivElement;
  private says: { e: HTMLDivElement; x: number; y: number; h: number; t: number }[] = [];

  private over: HTMLElement; private scr: Scr;
  constructor(over: HTMLElement, scr: Scr) {
    this.over = over; this.scr = scr;
    this.tgt = css(document.createElement('div'), NAME + ';display:none') as HTMLDivElement; over.append(this.tgt);
  }

  /** 이름 i 위의 칭호 그림(바뀔 때만 다시 만듦). 피해 숫자·체력바를 가리지 않게 글자층 맨 밑에 둠 */
  private plate(i: number, c: number): [number, number] {
    let T = this.ttls[i]; if (!T) { const e = document.createElement('div'); e.style.cssText = 'position:absolute;left:0;top:0;will-change:transform'; this.over.prepend(e); T = this.ttls[i] = { e, c: 0, w: 0, h: 0 }; }
    if (T.c !== c) { const p = titleWorn(c); T.c = c; T.w = p.w; T.h = p.h; T.e.innerHTML = p.html; T.e.style.width = `${p.w}px`; T.e.style.height = `${p.h}px`; } return [T.w * .8, T.h];
  }
  num(x: number, y: number, s: string, c: string, big?: boolean) {
    const e = document.createElement('div');
    e.textContent = s; css(e, `position:absolute;left:0;top:0;font:800 ${big ? 26 : 18}px "Noto Serif KR",serif;color:${c};text-shadow:0 2px 3px #000,0 0 2px #000;white-space:nowrap;will-change:transform`);
    this.over.append(e); this.nums.push({ e, x: x + (Math.random() - .5) * .3, y, t: 0 });
    if (this.nums.length > 40) this.nums.shift()!.e.remove();
  }

  /** 머리 위 말풍선 4초(마을 사람에게 말 걸기) */
  say(x: number, y: number, h: number, text: string) {
    for (const s of this.says) s.e.remove(); this.says.length = 0;
    const e = css(document.createElement('div'), 'position:absolute;left:0;top:0;max-width:200px;padding:4px 8px;border-radius:8px;background:#1a1410e0;border:1px solid #c8a86a;color:#fff4d0;font:12px sans-serif;text-align:center;will-change:transform') as HTMLDivElement;
    e.textContent = text; this.over.append(e); this.says.push({ e, x, y, h, t: 4 });
  }

  /** mons = 화면에 있는 몬스터와 머리 높이(m), tg = 대상, plv = 주인공 레벨, labels = 늘 보이는 이름(상인 등) */
  update(dt: number, mons: { m: Mon; h: number }[], tg: Mon | null, plv: number, labels: Label[]) {
    for (let i = this.nums.length - 1; i >= 0; i--) {
      const n = this.nums[i]; n.t += dt;
      if (n.t > .9) { n.e.remove(); this.nums.splice(i, 1); continue; }
      const p = this.scr(n.x, 2 + n.t * 1.2, n.y);
      n.e.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-50%) scale(${n.t < .1 ? 1.4 - n.t * 4 : 1})`; n.e.style.opacity = String(n.t > .6 ? (.9 - n.t) / .3 : 1);
    }
    // 체력바: 대상이거나 다친 몬스터만(2D 와 같음)
    let b = 0;
    for (const { m, h } of mons) {
      if (m.dead || (m !== tg && m.hp >= m.mhp) || (m === tg && m.d.boss)) continue;   // 노리는 보스는 화면 위 막대(#tgt)에 이름·체력이 나옴: 머리 위 표시가 큰 보스의 얼굴을 가려 뺌(237)
      const p = this.scr(m.x, h + .25, m.y); if (p.z > 1) continue;
      if (!this.bars[b]) {
        const o = css(document.createElement('div'), 'position:absolute;left:0;top:0;height:5px;background:#000b;border:1px solid #000;will-change:transform') as HTMLDivElement;
        const i = css(document.createElement('div'), 'height:100%;background:linear-gradient(#ff8a8a 0 30%,#d8343e 30%)') as HTMLDivElement;
        o.append(i); this.over.append(o); this.bars[b] = { o, i };
      }
      const bar = this.bars[b++]; bar.o.style.display = ''; bar.o.style.width = `${Math.max(36, m.d.sz * 1.8) | 0}px`;
      bar.i.style.width = `${Math.max(0, m.hp / m.mhp) * 100}%`; place(bar.o, p.x, p.y);
    }
    for (; b < this.bars.length; b++) this.bars[b].o.style.display = 'none';
    // 대상 이름·레벨(레벨 차이로 색)
    const th = tg && mons.find(q => q.m === tg);
    if (tg && th && !tg.d.boss) {
      const p = this.scr(tg.x, th.h + .25, tg.y), df = tg.d.lv - plv;
      this.tgt.textContent = `${tg.d.n}  Lv${tg.d.lv}`; this.tgt.style.color = df >= 3 ? '#ff7a6a' : df <= -3 ? '#a8a2ae' : '#ffffff';
      this.tgt.style.display = ''; place(this.tgt, p.x, p.y - 10);
    } else this.tgt.style.display = 'none';
    // 늘 보이는 이름
    const ps = labels.map(l => this.scr(l.x, l.h, l.y)), seen = labels.map((l, i) => ({ l, i, p: ps[i] })).filter(q => q.p.z < 1);
    const box = seen.map(q => q.l.ttl ? this.plate(q.i, q.l.ttl) : undefined), vis = plateShow(seen.map((q, k) => box[k] ? { x: q.p.x, y: q.p.y - 15, w: box[k]![0], h: box[k]![1] } : null)), show = new Set(seen.filter((_, k) => vis[k]).map(q => q.i));
    const up = liftLabels(seen.map((q, k) => ({ x: q.p.x, y: q.p.y, text: q.l.text, up: q.l.up, box: vis[k] ? box[k] : undefined }))), to: number[] = []; seen.forEach((q, k) => { to[q.i] = up[k]; });
    labels.forEach((l, i) => {
      const e = this.labels[i] ?? (this.labels[i] = this.over.appendChild(css(document.createElement('div'), NAME) as HTMLDivElement));
      const p = ps[i], on = p.z < 1 && p.x > -60 && p.y > -20 && p.x < p.w + 60 && p.y < p.h + 40;
      e.style.display = on ? '' : 'none'; const T = this.ttls[i]; if (T) T.e.style.display = on && l.ttl && show.has(i) ? '' : 'none'; if (!on) return;
      if (e.textContent !== l.text) e.textContent = l.text; e.style.color = l.color;
      const f = this.lift[i] ??= { t: '', v: 0 }, go = to[i] ?? 0; if (f.t !== l.text) { f.t = l.text; f.v = go; } f.v += (go - f.v) * Math.min(1, dt * 9); place(e, p.x, p.y - f.v); if (l.ttl && T) { place(T.e, p.x, p.y - f.v - 15); const k = `ttw${this.calm ? ' calm' : ''}${l.dim ? ' dim' : ''}`; if (T.e.className !== k) T.e.className = k; }
    });
    for (let i = labels.length; i < this.labels.length; i++) { this.labels[i].style.display = 'none'; if (this.ttls[i]) this.ttls[i].e.style.display = 'none'; }
    for (let i = this.says.length - 1; i >= 0; i--) {
      const s = this.says[i]; s.t -= dt; if (s.t <= 0) { s.e.remove(); this.says.splice(i, 1); continue; }
      const p = this.scr(s.x, s.h, s.y); place(s.e, p.x, p.y - 22);
    }
  }
}
