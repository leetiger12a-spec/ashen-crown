// 첫 화면·직업 선택의 영웅 그림(v88): 게임 3D 모델을 그대로 크게 찍음. 검은 배경·흰 배경으로 두 번 찍어 투명도를 구함(tools/art/title_heroes.py).
// 사용: npm run build && node tools/art/title_heroes.ts <나갈 폴더> <직업> <무기:갑옷:돌림:동작:초,...>
import { writeFileSync } from 'node:fs';
import { startServer, stopServer, launch, open, saveOf } from '../../tests/e2e/helpers.ts';
const [out, cls, list] = process.argv.slice(2); await startServer(); const b = await launch();
try {
  const [cl, sex = ''] = cls.split('_'), { page } = await open(b, saveOf({ lv: 200, cls: cl, sex }), false, '?3d'); await page.setViewportSize({ width: 1240, height: 960 });   // knight_f 처럼 적으면 반대 모습(231)
  await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing(); }, null, { timeout: 90000 }); await page.waitForTimeout(1200); await page.evaluate(() => (window as any).__game.scene.setQuality?.(0, true));
  for (const it of list.split(',')) {
    const [w, a, t, m = 'idle', q = '.4'] = it.split(':');
    const r = await page.evaluate(([w, a, t, m, q]) => {
      const { S, scene: s } = (window as any).__game, P = S.P, G = s.r, sc = G.setClearColor.bind(G); P.auto = false; s.app.ticker.draw = () => {};
      P.wep = { id: w, e: 0, g: 0 }; P.arm = { id: a, e: 0, g: 0 }; P.mv = false; P.tgt = null; S.mons.length = 0; P.hitT = 0; for (let i = 0; i < 3; i++) s.update(1 / 30);
      s.me.mx.stopAllAction(); const ac = s.me.ac[m] ?? s.me.ac.idle; ac.reset().setEffectiveWeight(1).play(); s.me.mx.update(+q);
      return [0x000000, 0xffffff].map(c => { G.setClearColor = (k: any, al: number) => sc(al === 1 ? c : k, al); const u = s.shot(1200, 940, false, +t, P.cls === 'mage' ? 1.42 : 1.18); G.setClearColor = sc; return u; });
    }, [w, a, t, m, q]);
    r.forEach((u: string, i: number) => writeFileSync(`${out}/${cls}_${w}_${a}${m === 'idle' ? '' : '_' + m + q}_${i}.webp`, Buffer.from(u.split(',')[1], 'base64')));
  }
} finally { await b.close(); stopServer(); }
