// 281 계절 축제의 진행: 열림·닫힘, 사냥에서 조각, 하루 선물, 교환, 동료 모자. 표는 data/fest.ts, 모양은 render3d/fest3d.ts
import { FE, FE_SHOP, FESTS, festKey, festOf, type Fest, type FestId } from '../data/fest.ts';
import { IT } from '../data/defs.ts';
import { bountyReward } from '../data/balance.ts';
import { josa } from '../data/josa.ts';
import { TC, zoneOf } from '../world/map.ts';
import { P, fx, gainXp, hooks, save, setPath, type Mon } from './state.ts';
import { today } from './progress.ts';

/** 광장의 큰 장식 자리(분수 북서쪽, 길과 사람을 막지 않는 곳) */
export const FSP = { x: TC.x - .7, y: TC.y - 3.7 };
export const FS = { f: null as Fest | null, t: 0, go: false };
/** 날짜를 보고 열고 닫음. 지난 축제에 남은 조각은 골드로 */
export function festSync(d = new Date()) {
  const f = festOf(d), R = P.fest, k = f ? festKey(f, d) : ''; if (R.key && R.key !== k) { if (R.tok > 0) { const g = Math.round(bountyReward(P.lv, FE.left).gold * R.tok), n = FESTS.find(x => R.key.startsWith(x.id))?.tok ?? '축제 조각'; P.gold += g; hooks.msg(`축제가 끝나 남은 ${n} ${R.tok}개가 ${g.toLocaleString()} 골드가 되었다.`, '#ffd27a'); } Object.assign(R, { key: '', tok: 0, buy: {}, gift: '', got: 0, day: '' }); }
  if (f && R.key !== k) { Object.assign(R, { key: k, tok: 0, buy: {}, gift: '', got: 0, day: '' }); hooks.msg(`${josa(f.n, '이')} 열렸다! 마을 광장으로 가 보자.`, f.col); hooks.sfx('quest'); hooks.dirty(); } FS.f = f; return f;
}
export const festGot = () => { const t = today(); if (P.fest.day !== t) { P.fest.day = t; P.fest.got = 0; } return P.fest.got; };
export const giftReady = () => !!FS.f && P.lv >= FE.lv && P.fest.gift !== today();
/** 사냥터 몬스터 하나를 잡을 때마다 */
export function festKill(m: Mon) {
  const f = FS.f; if (!f || P.lv < FE.lv || m.inst || m.tmp || m.d.lv < P.lv - FE.under || festGot() >= FE.cap || Math.random() >= (m.d.boss ? 1 : FE.p)) return; const n = Math.min(m.d.boss ? 5 : 1, FE.cap - P.fest.got); P.fest.tok += n; P.fest.got += n; fx.push({ k: 'num', x: m.x, y: m.y - .4, s: `${f.tok} +${n}`, c: f.col }); if (P.fest.got === FE.cap) hooks.msg(`오늘의 ${josa(f.tok, '을')} 다 모았다.`, f.col); hooks.dirty();
}
export function festGift(): boolean { if (!giftReady()) return false; const f = FS.f!, r = bountyReward(P.lv, FE.gift); P.fest.gift = today(); P.fest.tok += FE.giftTok; P.gold += r.gold; gainXp(r.xp); hooks.msg(`축제 선물: 경험치 ${r.xp.toLocaleString()} · ${r.gold.toLocaleString()} 골드 · ${f.tok} ${FE.giftTok}개`, f.col); fx.push({ k: 'lvl', x: P.x, y: P.y } as never); hooks.sfx('quest'); save(); hooks.dirty(); return true; }
export function festBuy(id: string): boolean {
  const R = P.fest, f = FS.f; if (!f) return false; if (id === 'hat') { if (R.hats.includes(f.id) || R.tok < FE.hat) return false; R.tok -= FE.hat; R.hats.push(f.id); R.hat = f.id; hooks.msg(`${josa(f.hat, '을')} 얻었다! 동료가 썼다.`, f.col); hooks.sfx('quest'); save(); hooks.dirty(); return true; }
  const s = FE_SHOP.find(x => x.id === id), n = R.buy[id] ?? 0; if (!s || n >= s.max || R.tok < s.cost) return false; R.tok -= s.cost; R.buy[id] = n + 1; if (s.item) { P.inv[s.item] = (P.inv[s.item] || 0) + s.n!; hooks.msg(`${IT[s.item].n} ×${s.n} 획득`, '#ffd27a'); } if (s.min) { const r = bountyReward(P.lv, s.min); P.gold += r.gold; gainXp(r.xp); hooks.msg(`경험치 ${r.xp.toLocaleString()} · ${r.gold.toLocaleString()} 골드`, '#ffd27a'); } hooks.sfx('coin'); save(); hooks.dirty(); return true;
}
/** 모자 쓰기·벗기(가진 것만). 축제가 끝나도 쓸 수 있음 */
export function festHat(id: FestId | ''): boolean { if (id && !P.fest.hats.includes(id)) return false; P.fest.hat = P.fest.hat === id ? '' : id; save(); hooks.dirty(); return true; }
/** 큰 장식을 누르면 걸어가 창을 엶 */
export function tapFest() { if (!FS.f || zoneOf(P.x, P.y) !== 0) return; if (Math.hypot(P.x - FSP.x, P.y - FSP.y) < 2.6) { hooks.fest?.(); return; } FS.go = true; P.auto = false; setPath(FSP.x + 1.1, FSP.y + 1.1); }
export function festTick(dt: number) {
  if ((FS.t -= dt) <= 0) { FS.t = 20; festSync(); } if (FS.go) { if (!P.path.length || !FS.f) FS.go = false; if (FS.f && Math.hypot(P.x - FSP.x, P.y - FSP.y) < 2.2) { FS.go = false; P.path = []; hooks.fest?.(); } }
}
