// 05 동료(잿불 새끼늑대): 주인 뒤 따라가기 · 주인 대상 공격 · 주변 전리품 줍기. 무적(적이 노리지 않음)
import { MON_ATK_T } from '../render/dir';
import { PET, petMul, petCost, petPick, petTop, MOVE } from '../data/balance';
import { RIDE } from '../data/steed';
import { P, loots, fx, hooks, atk, spd, armMv, save, pickLoot, hitPet, type Mon } from './state';

export const PT = { x: 0, y: 0, cd: 0, atkA: 0, anim: 0, mv: false, dir: 0, hit: 0, dead: false, die: 0, loot: -1, shown: false };
/** 86 2단계(11~)면 잿불 늑대 */
export const petName = (lv = P.pet.lv) => lv > PET.max ? '엠버 울프' : '리틀 엠버 울프';
export const petOn = () => P.pet.lv > 0 && P.pet.on && !P.dead;
const near = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

/** Lv 5 이상이면 합류(1단계). 불러오기·레벨 업 때 호출 */
export function petJoin(quiet = false) {
  if (P.pet.lv > 0 || P.lv < PET.joinLv) return;
  P.pet.lv = 1; P.pet.on = true; place();
  if (!quiet) { hooks.msg('리틀 엠버 울프가 동료로 합류했다! (스킬 창)', '#ffb070'); fx.push({ k: 'warp', x: PT.x, y: PT.y }); }
}
function place() { PT.x = P.x - .8; PT.y = P.y + .8; PT.loot = -1; PT.shown = true; }

export function petUp(): boolean {
  const lv = P.pet.lv; if (lv < 1 || lv >= petTop(P.lv)) return false;
  const c = petCost(lv); if (P.gold < c) { hooks.msg(`골드가 부족하다 (${c.toLocaleString()} 필요)`, '#ff8a6a'); return false; }
  P.gold -= c; P.pet.lv++; hooks.msg(P.pet.lv === PET.max + 1 ? `리틀 엠버 울프가 엠버 울프로 자랐다! (2단계 ${P.pet.lv}) 피해 ${Math.round(petMul(P.pet.lv) * 100)}%` : `${petName()} ${P.pet.lv}단계! 피해 ${Math.round(petMul(P.pet.lv) * 100)}%`, '#ffb070');
  fx.push({ k: 'lvl', x: PT.x, y: PT.y }); hooks.event('pet'); save(); hooks.dirty(); return true;
}
export function petToggle() { if (P.pet.lv < 1) return; P.pet.on = !P.pet.on; if (P.pet.on) place(); save(); hooks.dirty(); }

function moveTo(tx: number, ty: number, stop: number, spd: number, dt: number) {
  const dx = tx - PT.x, dy = ty - PT.y, d = Math.hypot(dx, dy);
  if (d <= stop + 1e-3) return true;
  const s = Math.min(d - stop, spd * dt); PT.x += dx / d * s; PT.y += dy / d * s; PT.mv = true; return d - s <= stop + 1e-3;
}

export function petTick(dt: number) {
  if (!petOn()) { PT.shown = false; return; }
  if (!PT.shown || near(PT, P) > PET.warp) { place(); fx.push({ k: 'warp', x: PT.x, y: PT.y }); }
  PT.mv = false; PT.anim += dt; PT.cd -= dt; if (PT.atkA > 0) PT.atkA -= dt;
  const ms = MOVE.base * spd().mv * armMv() * RIDE.k * PET.speed;   // 주인 걸음(가속·갑옷 포함) × 1.25
  // 1) 주인의 대상 공격
  const t: Mon | null = P.tgt && !P.tgt.dead && near(P.tgt, P) < PET.reach ? P.tgt : null;
  if (t) {
    if (moveTo(t.x, t.y, .9, ms, dt) && PT.cd <= 0) {
      PT.cd = PET.atkT; PT.atkA = MON_ATK_T;
      const v = Math.max(1, Math.round(atk() * petMul(P.pet.lv) * (.9 + Math.random() * .2) - t.d.def * .5));
      hitPet(t, v);
    }
    return;
  }
  // 2) 주변 전리품 줍기
  const R = petPick(P.pet.lv);
  let li = loots.findIndex(l => l.uid === PT.loot);
  if (li < 0) { let bd = R; PT.loot = -1; loots.forEach((l, i) => { const d = near(l, P); if (d < bd) { bd = d; PT.loot = l.uid; li = i; } }); }
  if (li >= 0) {
    const l = loots[li];
    if (near(l, P) > R + 1) { PT.loot = -1; return; }
    if (moveTo(l.x, l.y, .3, ms, dt)) { pickLoot(li); PT.loot = -1; }
    return;
  }
  // 3) 주인 뒤 따라가기
  moveTo(P.x, P.y, PET.follow, ms, dt);
}
export { petCost, petMul, petPick, petTop };
