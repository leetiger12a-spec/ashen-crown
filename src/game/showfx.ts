// 11 연출: 보스 등장·토벌·정예 출현 감지 (그림·소리는 main.ts 가 처리). docs/design/11-presentation.md 3-2
import { P, mons, type Mon } from './state';

export const SHOW = { near: 9, far: 20, again: 60 };
export type ShowEv = { k: 'boss' | 'kill' | 'end' | 'elite'; m: Mon };
export const SH = { boss: null as Mon | null, t: 0, seen: new Map<Mon, { t: number; d: Mon['d'] }>(), elite: new Set<Mon>() };
const dist = (m: Mon) => Math.hypot(m.x - P.x, m.y - P.y);

export function showTick(dt: number): ShowEv[] {
  SH.t += dt; const ev: ShowEv[] = [];
  const b = SH.boss;
  if (b) {
    if (b.dead) { ev.push({ k: b.die >= 9 ? 'end' : 'kill', m: b }); SH.boss = null; }   // 9: 잡은 것이 아니라 치운 것(나가기·레전드가 떠남)
    else if (P.dead || dist(b) > SHOW.far) { ev.push({ k: 'end', m: b }); SH.boss = null; }
  }
  if (!SH.boss && !P.dead) for (const m of mons) {
    if (m.dead || !m.d.boss || dist(m) > SHOW.near) continue;
    const last = SH.seen.get(m); if (last && last.d === m.d && SH.t - last.t < SHOW.again) continue;   // 247 전장의 몬스터 칸은 다음 보스가 이어 쓰므로 정의까지 같을 때만 같은 보스
    SH.seen.set(m, { t: SH.t, d: m.d }); SH.boss = m; ev.push({ k: 'boss', m }); break;
  }
  for (const m of mons) {
    if (!(m.inst && m.rage) || m.d.boss) continue;   // 247 격노한 보스는 엘리트가 아님
    if (m.dead) SH.elite.delete(m); else if (!SH.elite.has(m)) { SH.elite.add(m); ev.push({ k: 'elite', m }); }
  }
  return ev;
}
