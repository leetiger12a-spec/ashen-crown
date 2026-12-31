// 화면 사진 한 장: 소프트웨어 WebGL 에서는 계속 그리는 동안 page.screenshot 이 시간을 넘기므로, 한 번 그리고 멈춘 채 찍고 다시 이어 줌
import type { Page } from 'playwright';
export async function still(page: Page, path: string) {
  await page.evaluate(() => { const w = window as any, s = w.__game?.scene, t = s?.app?.ticker; if (!t || !s.r) return; const d = t.draw; w.stillOn = () => { t.draw = d; }; t.draw = () => { }; d(); const g = s.r.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); });
  try { await page.screenshot({ path, timeout: 150000 }); } finally { await page.evaluate(() => (window as any).stillOn?.()); }
}
