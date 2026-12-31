// 270 서버 시각. 폰 시계를 바꿔도 따라가지 않게: 서버가 준 시각 + 켜 둔 뒤 흐른 시간(performance.now 는 시계를 바꿔도 그대로)
type LS = Pick<Storage, 'getItem' | 'setItem'>; const KEY = 'ac.srv';
export class Clock {
  private base = 0; private at = 0; private ls?: LS; private pn: () => number; private dn: () => number; private kept = 0; ok = false;
  constructor(ls?: LS, pn = () => performance.now(), dn = () => Date.now()) { this.ls = ls; this.pn = pn; this.dn = dn;
    let seen = 0, off = 0; try { [seen, off] = JSON.parse(ls?.getItem(KEY) || '[0,0]'); } catch { /* 처음 */ } this.base = Math.max(dn() + (off || 0), seen || 0); this.at = pn(); }   // 아직 서버를 못 만남: 전에 본 서버 시각보다 앞으로는 못 감
  set(ms: number) { if (!(ms > 0)) return; this.base = ms; this.at = this.pn(); this.ok = true; this.keep(ms); }
  now() { const t = this.base + this.pn() - this.at; if (t - this.kept > 30e3) this.keep(t); return t; }
  private keep(t: number) { this.kept = t; try { this.ls?.setItem(KEY, JSON.stringify([Math.round(t), Math.round(t - this.dn())])); } catch { /* 무시 */ } }
}
