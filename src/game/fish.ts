// 286 낚시의 진행: 물가 찾기 → 던지기 → 입질 → 끌어올리기(초록 칸 안에 물고기를 두기) → 도감. 규칙은 data/fish.ts, 그림은 render3d/fish3d.ts
import { FI, FISH, FISH_BY, RARE_C, WATERS, canBite, rollCm, rollFish, waterOf, type FishDef, type Water } from '../data/fish.ts';
import { bountyReward } from '../data/balance.ts';
import { josa } from '../data/josa.ts';
import { H, Tl, W, map, solidAt, zoneOf } from '../world/map.ts';
import { AR } from './arena.ts';
import { P, gainXp, hooks, input, save } from './state.ts';
import { today } from './progress.ts';

export type FishPh = '' | 'cast' | 'wait' | 'bite' | 'reel' | 'show' | 'miss';
/** 지금 낚시. (x,y) 찌 자리, f 물고기 자리·z 초록 칸 아래쪽(0~1), prog 끌어올린 정도, nib 찌가 살짝 흔들리는 헛입질 */
export const FS = { ph: '' as FishPh, t: 0, x: 0, y: 0, w: 'river' as Water, night: false, auto: false, fish: null as FishDef | null, cm: 0, neu: false, big: false, f: .5, fv: 0, ft: .5, z: .2, zv: 0, prog: 0, hold: false, nib: 0, n: 0, px: 0, py: 0 };
const wet = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && map[Math.floor(y) * W + Math.floor(x)] === Tl.WA;
/** 서 있는 곳에서 찌를 던질 물. 없으면 null. 물가에서 한 칸 넘게 들어간 곳을 고름 */
export function waterNear(x = P.x, y = P.y): { x: number; y: number; w: Water } | null {
  const z = zoneOf(x, y), w = z === 0 ? 'river' : waterOf(z); if (!w || AR.mode) return null; let best: { x: number; y: number; w: Water } | null = null, bd = 9;
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); for (let d = .6; d <= FI.near; d += .3) if (wet(x + c * d, y + s * d)) { const q = [2.6, 2.1, 1.6, 1.1, .6].map(k => d + k).find(k => { for (let u = d; u <= k; u += .3) if (!wet(x + c * u, y + s * u)) return false; return true; }); if (q !== undefined) { const v = d - (q - d) * .35 + Math.abs(solidAt(x + c * d * .5, y + s * d * .5) ? 3 : 0); if (v < bd) { bd = v; best = { x: x + c * q, y: y + s * q, w }; } } break; } }
  return best;
}
export const canFish = () => P.lv >= FI.lv && !P.dead && !(P.cT > 0) && !P.mv;
export function startFish(night: boolean): boolean {
  if (FS.ph) return false; if (P.lv < FI.lv) { hooks.msg(`낚시는 Lv ${FI.lv}부터`, '#a99fae'); return false; } const s = waterNear(); if (!s || P.dead) { hooks.msg('물가에 서야 낚시를 할 수 있다.', '#a99fae'); return false; }
  P.auto = P.qAuto = false; P.tgt = null; P.path = []; P.mv = false; Object.assign(FS, { x: s.x, y: s.y, w: s.w, night, n: 0, px: P.x, py: P.y }); cast(); return true;
}
function cast() { Object.assign(FS, { ph: 'cast', t: FI.cast, fish: null, hold: false, nib: 0 }); hooks.sfx('fs_cast'); hooks.dirty(); }
export function stopFish() { if (!FS.ph) return; FS.ph = ''; FS.fish = null; FS.hold = false; save(); hooks.dirty(); }
/** 화면을 누름(true)·뗌. 입질 때 누르면 챔 */
export function fishHold(on: boolean) { FS.hold = on; if (!on) return; if (FS.ph === 'bite') hook(); else if (FS.ph === 'wait') { FS.ph = 'miss'; FS.t = .9; hooks.sfx('fs_miss'); hooks.msg('너무 빨랐다.', '#a99fae'); } else if ((FS.ph === 'show' && FS.t < 1.6) || FS.ph === 'miss') FS.t = 0; }
function hook() { FS.ph = 'reel'; FS.t = 0; Object.assign(FS, { f: .3, fv: 0, ft: .5, z: .12, zv: 0, prog: FI.start }); hooks.sfx('fs_hook'); hooks.dirty(); }
export const fishMul = () => { const t = today(); if (P.fish.day !== t) { P.fish.day = t; P.fish.got = 0; } return P.fish.got < FI.full ? 1 : FI.rest; };
/** 낚음: 도감·보상 */
function land() {
  const d = FS.fish!, R = P.fish, was = R.n[d.id], k = fishMul(), r = bountyReward(P.lv, FI.min[d.r] * k * (.85 + .3 * (FS.cm - d.cm[0]) / (d.cm[1] - d.cm[0]))); FS.neu = !was; FS.big = !!was && FS.cm > was[1]; R.n[d.id] = [(was?.[0] ?? 0) + 1, Math.max(was?.[1] ?? 0, FS.cm)]; R.got++; FS.n++;
  P.gold += r.gold; gainXp(r.xp); hooks.msg(`${d.n} ${FS.cm}cm · 경험치 ${r.xp.toLocaleString()} · ${r.gold.toLocaleString()} 골드`, RARE_C[d.r]); if (FS.neu) { P.inv.sshard = (P.inv.sshard || 0) + FI.first[d.r]; hooks.msg(`도감에 새로 적었다! 스피릿 샤드 ${FI.first[d.r]}`, '#ffd27a'); }
  FS.ph = 'show'; FS.t = d.r >= 3 ? 4 : FS.auto ? 1.4 : 2.4; hooks.sfx(d.r >= 2 ? 'quest' : 'fs_land'); save(); hooks.dirty();
}
/** 물가 하나를 다 모았는지·받을 수 있는지 */
export const setDone = (w: Water) => FISH.every(x => x.w !== w || P.fish.n[x.id]), setCan = (w: Water) => setDone(w) && !P.fish.set.includes(w), fishReady = () => (Object.keys(WATERS) as Water[]).filter(setCan).length;
export function setTake(w: Water): boolean { if (!setCan(w)) return false; P.fish.set.push(w); for (const k of ['bsw', 'bsa']) P.inv[k] = (P.inv[k] || 0) + FI.set; hooks.msg(`${josa(WATERS[w].n, '을')} 모두 모았다! 블레스드 스크롤 각 ${FI.set}장`, '#ffd27a'); hooks.sfx('quest'); save(); hooks.dirty(); return true; }
export function fishTick(dt: number) {
  const S = FS; if (!S.ph) return; if (P.dead || P.mv || P.hitT > 0 || P.auto || P.qAuto || AR.mode || input.kx || input.ky || Math.hypot(P.x - S.px, P.y - S.py) > .3) { if (P.hitT > 0) hooks.msg('몬스터가 와서 낚싯대를 거뒀다.', '#ff9a8a'); stopFish(); return; }
  S.t -= dt; const rnd = Math.random;
  if (S.ph === 'cast') { if (S.t <= 0) { S.ph = 'wait'; S.t = (FI.wait[0] + (FI.wait[1] - FI.wait[0]) * rnd()) * (S.auto ? 1.7 : 1); S.nib = rnd() < .6 ? S.t * (.3 + .4 * rnd()) : -1; hooks.sfx('fs_plop'); } }
  else if (S.ph === 'wait') { if (S.t <= 0) { S.fish = rollFish(S.w, S.night, S.auto); S.cm = rollCm(S.fish); S.ph = 'bite'; S.t = FI.bite; hooks.sfx('fs_bite'); hooks.dirty(); } }
  else if (S.ph === 'bite') { if (S.auto && S.t < FI.bite * .5) hook(); else if (S.t <= 0) { S.ph = 'miss'; S.t = 1.1; hooks.sfx('fs_miss'); hooks.msg('놓쳤다.', '#a99fae'); hooks.dirty(); } }
  else if (S.ph === 'reel') { const d = S.fish!, k = d.df;
    if (rnd() < dt * (.9 + 2.2 * k)) S.ft = Math.min(.97, Math.max(.03, rnd() < k * .5 ? rnd() : S.f + (rnd() - .5) * (.5 + k))); S.fv += ((S.ft - S.f) * (5 + 9 * k) - S.fv * 3.2) * dt; S.f = Math.min(1, Math.max(0, S.f + S.fv * dt));
    const zs = FI.zone * (1.12 - .4 * k), up = S.auto ? S.f > S.z + zs * .5 + S.zv * .16 : S.hold; S.zv += ((up ? FI.up : 0) - FI.g) * dt * (up ? 1.6 : 1); S.zv *= 1 - 1.6 * dt; S.z += S.zv * dt; if (S.z < 0) { S.z = 0; S.zv = Math.max(0, -S.zv * .25); } else if (S.z > 1 - zs) { S.z = 1 - zs; S.zv = Math.min(0, S.zv); }
    const inZ = S.f >= S.z && S.f <= S.z + zs; S.prog = Math.min(1, S.prog + (inZ ? FI.fill * (1.15 - .45 * k) : -FI.drain * (.75 + .6 * k)) * dt); if (S.prog >= 1) land(); else if (S.prog <= 0) { S.ph = 'miss'; S.t = 1.2; hooks.sfx('fs_miss'); hooks.msg(`${josa(d.r > 1 ? '큰 물고기' : '물고기', '이')} 달아났다.`, '#a99fae'); hooks.dirty(); } }
  else if (S.t <= 0) cast();
}
export const zoneSize = () => FI.zone * (1.12 - .4 * (FS.fish?.df ?? 0));
export { FISH, FISH_BY, canBite };
