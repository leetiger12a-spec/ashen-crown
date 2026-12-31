// 05 동료(잿불 새끼늑대): 주인 뒤 따라가기 · 주인 대상 공격 · 주변 전리품 줍기. 무적(적이 노리지 않음)
import { MON_ATK_T } from '../render/dir';
import { PET, petMul, petCost, petPick, petTop, MOVE } from '../data/balance';
import { RIDE } from '../data/steed';
import { bountyReward } from '../data/balance';
import { PETS, PET_BY, type PetDef } from '../data/pets';
import { P, loots, fx, hooks, mons, maxHp, maxMp, atk, spd, armMv, save, pickLoot, hitPet, type Mon } from './state';

export const PT = { x: 0, y: 0, cd: 0, atkA: 0, anim: 0, mv: false, dir: 0, hit: 0, dead: false, die: 0, loot: -1, shown: false, n: 0 };
/** 255 지금 함께하는 동료 */
export const petDef = (): PetDef => PET_BY[P.pet.cur] ?? PETS[0];
/** 86 2단계(11~)면 잿불 늑대 */
export const petName = (lv = P.pet.lv) => petDef().id !== 'wolf' ? petDef().n : lv > PET.max ? '엠버 울프' : '리틀 엠버 울프';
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
  P.gold -= c; P.pet.lv++; hooks.msg(P.pet.lv === PET.max + 1 && P.pet.cur === 'wolf' ? `리틀 엠버 울프가 엠버 울프로 자랐다! (2단계 ${P.pet.lv}) 피해 ${Math.round(petMul(P.pet.lv) * 100)}%` : `${petName()} ${P.pet.lv}단계! 피해 ${Math.round(petMul(P.pet.lv) * 100)}%`, '#ffb070');
  fx.push({ k: 'lvl', x: PT.x, y: PT.y }); hooks.event('pet'); save(); hooks.dirty(); return true;
}
/** 255 새 동료 데려오기·고르기 */
export const petPrice = (d: PetDef) => bountyReward(d.lv, d.min).gold;
export function petBuy(id: string): boolean {
  const d = PET_BY[id]; if (!d || P.pet.own.includes(id)) return false; const c = petPrice(d); if (P.lv < d.lv) { hooks.msg(`Lv ${d.lv}부터 함께할 수 있다.`, '#a99fae'); return false; } if (P.gold < c) { hooks.msg(`골드가 부족하다 (${c.toLocaleString()} 필요)`, '#ff8a6a'); return false; }
  P.gold -= c; P.pet.own.push(id); P.pet.cur = id; P.pet.on = true; place(); hooks.msg(`${d.n}이(가) 동료로 합류했다! ${d.d}`, d.col); fx.push({ k: 'lvl', x: PT.x, y: PT.y }); save(); hooks.dirty(); return true;
}
export function petSet(id: string) { if (!P.pet.own.includes(id) || P.pet.lv < 1) return; if (P.pet.cur === id) { petToggle(); return; } P.pet.cur = id; P.pet.on = true; PT.n = 0; place(); fx.push({ k: 'warp', x: PT.x, y: PT.y }); save(); hooks.dirty(); }
/** 받는 피해 배율(아이언 토터스). state.ts hurtP 가 씀 */
export const petGuard = () => petOn() ? 1 - (petDef().guard ?? 0) : 1;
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
    const D = petDef(); if (moveTo(t.x, t.y, D.rng, ms, dt) && PT.cd <= 0) {
      PT.cd = D.t; PT.atkA = MON_ATK_T; PT.n++; const hit = (o: Mon, k: number) => hitPet(o, Math.max(1, Math.round(atk() * petMul(P.pet.lv) * k * (.9 + Math.random() * .2) - o.d.def * .5 * k)));
      if (D.id !== 'wolf') fx.push({ k: 'pet', id: D.id, x: PT.x, y: PT.y, tx: t.x, ty: t.y });
      if (D.spl) for (const o of mons) if (o !== t && !o.dead && near(o, t) < D.spl[0] + o.d.sz / 80) hit(o, D.dmg * D.spl[1]);
      if (D.heal) P.hp = Math.min(maxHp(), P.hp + maxHp() * D.heal); if (D.mana) P.mp = Math.min(maxMp(), P.mp + maxMp() * D.mana);
      if (D.stunN && PT.n % D.stunN === 0 && !t.d.boss) t.stun = Math.max(t.stun || 0, D.stun!); hit(t, D.dmg);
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
export { PETS, PET_BY };
export { petCost, petMul, petPick, petTop };
