// 보스 지팡이·활 21종 가방 그림(v85): 게임에서 손에 드는 모양(stick3d.ts)을 게임 렌더러로 찍음 → 투명 PNG <폴더>/<staff|bow>_<id>.png
// 실행: npm run build 뒤 PORT=<번호> node tools/art/icons_stick.ts <폴더> <mage|archer|knight>  · SHAPE=1 이면 (239, 세 모양 모두, 타고난 모양은 <staff|bow>_<id>.png, 나머지는 _<id>-<l|m|h>.png)  → 묶기: python3 tools/art/packicons_wep.py <폴더> boss
import { startServer, stopServer, launch, open, saveOf } from '../../tests/e2e/helpers.ts'; import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { shotKind, SHAPES } from '../../src/data/heft.ts';
const [O, C] = process.argv.slice(2), T = C === 'mage' ? 'staff' : C === 'knight' ? 'held' : 'bow', ONLY = process.env.ONLY?.split(','), W = (JSON.parse(readFileSync('tools/art/wep/wep.json', 'utf8')) as [string, string][]).slice(4).filter(x => !ONLY || ONLY.includes(x[0])).flatMap(([id, col]) => { const of = C === 'mage' ? 'bolt' : 'arrow', k = (s: string) => ({ light: 'l', mid: 'm', heavy: 'h' })[shotKind(s ? `${id}~${s}` : id, of)]; return process.env.SHAPE ? SHAPES.map(s => [id, col, s === k('') ? '' : s, s]) : [[id, col, '', k('')]]; });   // knight: 검(198), ONLY=id,id: 그 무기만
mkdirSync(O, { recursive: true });
await startServer(); const b = await launch();
try {
  const { page, errs } = await open(b, saveOf({ lv: 100, cls: C }), false, '?3d'); await page.setViewportSize({ width: 320, height: 240 }); await page.waitForFunction(t => (window as any).__game.scene.me?.[t], T, { timeout: 60000 });
  const R = await page.evaluate(({ W, T }) => {
    const { S, scene: s } = (window as any).__game, P = S.P, u0 = s.me, out: Record<string, string> = {}; s.app.ticker.draw = () => {}; P.auto = false;
    const V = s.cam.position.constructor, Gr = u0.o.constructor, r = new s.r.constructor({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(512, 512, false); r.setClearColor(0, 0); r.toneMapping = s.r.toneMapping; r.toneMappingExposure = 1.15;
    const sc = new s.sc.constructor(), cam = s.cam.clone(); cam.fov = 14; cam.aspect = 1; cam.near = .1; cam.far = 50; cam.updateProjectionMatrix(); cam.position.set(0, 0, 10); cam.rotation.set(0, 0, 0);
    let hemi: any, sun: any; s.sc.traverse((q: any) => { if (q.isHemisphereLight) hemi = q; if (q.isDirectionalLight) sun = q; });
    { const h = hemi.clone(); h.color.set(0xffffff); h.groundColor.set(0x606478); h.intensity = 2.4; h.visible = true; sc.add(h); for (const [x, y, z, i] of [[-4, 6, 7, 3], [6, 2, -4, 2.2]]) { const l = sun.clone(false); l.castShadow = false; l.color.set(0xfff6e8); l.intensity = i; l.position.set(x, y, z); l.visible = true; sc.add(l); sc.add(l.target); l.target.position.set(0, 0, 0); } }
    for (const [id, col, sh, kind] of W) {
      P.wep = { id, e: 0, g: 0, ...(sh ? { s: sh } : {}) }; s.dressHero(); const a = s.me[T]; if (a.cm) { a.cm.color.set(col); const c = a.cm.color, m = Math.max(c.r, c.g, c.b); c.setRGB(...([c.r, c.g, c.b].map(v => (v / m) ** 2.6 * m * .8) as [number, number, number])); a.cm.emissive.copy(c); a.cm.emissiveIntensity = .9; }   // gemTone 과 같은 식
      const g = new Gr(), q = new Gr(), z = new Gr();
      for (const m of (a.g ?? a.o).children) if (m !== a.gl) { g.add(m.clone()); }
      q.add(g); if (T === 'staff') q.rotation.y = -.2; z.add(q); z.rotation.z = T === 'staff' ? -.61 : T === 'held' ? .74 : 2.42; sc.add(z); sc.updateMatrixWorld(true);
      const lo = new V(1e9, 1e9, 0), hi = new V(-1e9, -1e9, 0), v = new V(); z.traverse((m: any) => { if (!m.isMesh) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); lo.x = Math.min(lo.x, v.x); lo.y = Math.min(lo.y, v.y); hi.x = Math.max(hi.x, v.x); hi.y = Math.max(hi.y, v.y); } });
      const w = T === 'staff' ? .74 : Math.max(hi.x - lo.x, hi.y - lo.y) * 1.08 / (T === 'bow' ? ({ l: .72, m: .87, h: 1 } as Record<string, number>)[kind] : 1) /* 활은 길이 차이가 그림에도 보이게 */, cx = T === 'staff' ? hi.x - w * .47 : (lo.x + hi.x) / 2, cy = T === 'staff' ? hi.y - w * .47 : (lo.y + hi.y) / 2;
      cam.position.set(cx, cy, w / 2 / Math.tan(7 * Math.PI / 180)); cam.updateMatrixWorld(); r.render(sc, cam); out[sh ? `${id}-${sh}` : id] = r.domElement.toDataURL('image/png'); sc.remove(z);
    }
    return out;
  }, { W, T });
  for (const [k, x] of Object.entries(R)) writeFileSync(`${O}/${T === 'held' ? 'sword' : T}_${k}.png`, Buffer.from(x.split(',')[1], 'base64')); if (errs.length) console.log(errs.map(e => e.slice(0, 400)));
} finally { await b.close(); stopServer(); }
