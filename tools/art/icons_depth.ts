// 지하던전 물건 그림(3D v141): 게임에 떨어지는 모양(depthgeo3d itemGeos)을 게임 재질로 찍음 → 투명 PNG 512
// 실행: npm run build 뒤 PORT=<번호> node tools/art/icons_depth.ts <폴더> → 묶기: python3 tools/art/packicons_depth.py <폴더>
import { startServer, stopServer, launch, open, saveOf } from '../../tests/e2e/helpers.ts'; import { mkdirSync, writeFileSync } from 'node:fs';
const O = process.argv[2]; mkdirSync(O, { recursive: true }); await startServer(); const b = await launch();
try {
  const { page, errs } = await open(b, saveOf({ lv: 30 }), false, '?3d'); await page.waitForFunction(() => (window as any).__game.scene.me, null, { timeout: 60000 });
  const R = await page.evaluate(() => {
    const { S, scene: s, DP } = (window as any).__game, P = S.P, out: Record<string, string> = {}; s.app.ticker.fns.length = 0; s.app.ticker.draw = () => {}; P.x = DP.DEPTHS[0].start.x; P.y = DP.DEPTHS[0].start.y; S.update(.03); const K: [string, number, number, number][] = [['sshard', 1.15, .3, 0], ['dkey', .55, -.75, 0], ['rcoin', .8, .35, 0], ['rmedal', .42, .0, 0], ['rcuff', .7, .3, 0], ['rspore', 1.0, .5, 0], ['rsigil', .95, .35, 0]];
    K.forEach(([id], i) => S.loots.push({ x: P.x + i * .2, y: P.y, id, g: 0, t: 2, uid: 90 + i })); s.update(.03);
    const V = s.cam.position.constructor, r = new s.r.constructor({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(512, 512, false); r.setClearColor(0, 0); r.toneMapping = s.r.toneMapping; r.toneMappingExposure = 1.1;
    const sc = new s.sc.constructor(), cam = s.cam.clone(); cam.fov = 14; cam.aspect = 1; cam.near = .1; cam.far = 50; cam.updateProjectionMatrix(); let hemi: any, sun: any; s.sc.traverse((q: any) => { if (q.isHemisphereLight) hemi = q; if (q.isDirectionalLight) sun = q; });
    { const h = hemi.clone(); h.color.set(0xd8e0ff); h.groundColor.set(0x504438); h.intensity = .7; h.visible = true; sc.add(h); for (const [x, y, z, i, c] of [[-5, 6, 3, 5.2, 0xffecd0], [6, 2.2, -4, 4.2, 0x8aaeff], [1.5, 7, 2.6, 2.4, 0xffffff], [-6, 1.6, -3, 2.2, 0xffb070]]) { const l = sun.clone(false); l.castShadow = false; l.color.set(c); l.intensity = i; l.position.set(x, y, z); sc.add(l); } }
    K.forEach(([id, up, ry], i) => { const o = s.lu.get(90 + i), g = o.geometry; g.computeBoundingBox(); const m = new s.me.o.constructor(); o.removeFromParent(); o.position.set(0, 0, 0); o.scale.setScalar(1); o.rotation.set(0, ry, 0); m.add(o); sc.add(m); const bb = g.boundingBox, c = bb.getCenter(new V()).applyEuler(o.rotation), d = new V(0, Math.cos(up), Math.sin(up)); if (id === 'dkey') o.rotation.y = ry; cam.position.copy(c).addScaledVector(d, 6); cam.up.set(0, 1, 0); cam.lookAt(c); cam.updateMatrixWorld(); sc.updateMatrixWorld(true);
      const p = g.attributes.position, v = new V(), inv = cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k).applyMatrix4(o.matrixWorld).applyMatrix4(inv); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
      const w = Math.max(x1 - x0, y1 - y0) * 1.1; cam.translateX((x0 + x1) / 2); cam.translateY((y0 + y1) / 2); cam.translateZ(w / 2 / Math.tan(7 * Math.PI / 180) - 6); cam.updateMatrixWorld(); r.render(sc, cam); out[id] = r.domElement.toDataURL('image/png'); sc.remove(m); });
    return out; });
  for (const [k, x] of Object.entries(R)) writeFileSync(`${O}/${k}.png`, Buffer.from(x.split(',')[1], 'base64')); if (errs.length) console.log(errs.map(e => e.slice(0, 400)));
} finally { await b.close(); stopServer(); }
