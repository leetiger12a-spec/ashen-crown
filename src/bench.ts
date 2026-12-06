// 성능 점검 모드: 주소 뒤에 ?bench 를 붙이면 해골 병사 20마리를 플레이어 주변에 모으고 FPS를 표시한다.
// 저장은 하지 않는다(실제 저장본 보호).
import * as S from './game/state';

export const BENCH = new URLSearchParams(location.search).has('bench');

export function startBench(ticker: { add(fn: (t: { deltaMS: number }) => void): void }) {
  localStorage.setItem = () => {};   // 저장 막기
  const P = S.P, sk = S.mons.filter(m => m.key === 'skel');
  const c = sk[0]; P.x = c.x; P.y = c.y; P.hp = 1e9;
  for (let i = sk.length; i < 20; i++) { const m = { ...c, id: 900000 + i, tmp: true }; S.mons.push(m); sk.push(m); }
  sk.forEach((m, i) => { const a = i / sk.length * Math.PI * 2, r = 2 + (i % 3); m.x = m.sx = P.x + Math.cos(a) * r; m.y = m.sy = P.y + Math.sin(a) * r; m.dead = false; m.st = "chase"; m.hp = m.mhp = 1e9; });
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:50%;top:6px;transform:translateX(-50%);z-index:99;background:#000a;color:#ffd27a;font:14px monospace;padding:4px 10px;border-radius:6px;pointer-events:none';
  document.body.appendChild(box);
  let n = 0, acc = 0, lo = 999;
  ticker.add(t => {
    P.hp = 1e9; n++; acc += t.deltaMS;
    if (acc >= 1000) { const fps = n * 1000 / acc; lo = Math.min(lo, fps); box.textContent = `해골 ${sk.length}마리 · FPS ${fps.toFixed(0)} (최저 ${lo.toFixed(0)})`; n = 0; acc = 0; }
  });
}
