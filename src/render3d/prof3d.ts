// 기기 진단(3D v155, 190): ?3d&prof 로 열면 무엇이 몇 ms 걸리는지 하나씩 재어 화면에 글로 보여 줌. 그래픽 장치가 실제로 다 그릴 때까지 기다려 잼(readPixels).
import * as THREE from 'three';
import { LITE, bindLite, PROBES } from './lite3d.ts';
import { LOW } from './lowdraw.ts';
import { HOLE, holeAt } from './hole3d.ts';
interface Tk { draw: () => void; ready: () => boolean }
export async function prof(r: THREE.WebGLRenderer, sc: THREE.Scene, cam: THREE.Camera, tk: Tk, gpu: string) {
  const out = document.createElement('div'); out.id = 'prof'; out.style.cssText = 'position:fixed;inset:0;z-index:99;background:#000d;color:#fff;font:14px/1.35 monospace;column-count:3;padding:8px;overflow:hidden;white-space:pre'; document.body.append(out);
  const say = (s: string) => { const d = document.createElement('div'); d.textContent = s; out.append(d); }, rest = (ms = 30) => new Promise(q => setTimeout(q, ms));
  const gl = r.getContext(), px = new Uint8Array(4), draw = tk.draw, rdy = tk.ready; tk.draw = () => { }; tk.ready = () => true;
  const fin = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const time = async (n = 2) => { r.render(sc, cam); fin(); await rest(); const a: number[] = []; for (let i = 0; i < n; i++) { const t = performance.now(); r.render(sc, cam); fin(); a.push(performance.now() - t); await rest(10); } return Math.min(...a); };
  const raf = async () => { const t = performance.now(); let n = 0; while (performance.now() - t < 1500) { await new Promise(q => requestAnimationFrame(q)); n++; } return n / 1.5; };
  const f = (x: number) => x.toFixed(1), kids = sc.children.filter(o => o.visible && !(o as THREE.Light).isLight), show = (q: (o: THREE.Object3D) => boolean) => kids.forEach(o => { o.visible = q(o); }), all = () => show(() => true);
  try {
    const sz = r.getDrawingBufferSize(new THREE.Vector2()); say(`GPU ${gpu.slice(0, 60)}`); say(`${sz.x}x${sz.y} dpr ${devicePixelRatio} ${innerWidth}x${innerHeight}`);
    say(`rAF, 3D 멈춤 ${f(await raf())}/s`); tk.draw = () => { r.clear(); }; say(`rAF, 지우기만 ${f(await raf())}/s`); tk.draw = () => { };
    say(`전체 ${f(await time())} (${Math.round(r.info.render.triangles / 1000)}천, ${r.info.render.calls})`);
    // 게임이 도는 그대로 3초: 초당 장수와 주문(CPU) 시간
    const live = async (n: string) => { let c = 0, ms = 0; tk.ready = rdy; tk.draw = () => { const t = performance.now(); draw(); ms += performance.now() - t; c++; }; const t0 = performance.now(); while (performance.now() - t0 < 3000) await rest(50); const el = performance.now() - t0; tk.draw = () => { }; tk.ready = () => true; fin(); say(`${n} ${f(c * 1000 / el)}장/s, 주문 ${f(ms / Math.max(1, c))}ms`); };
    await live('게임 그대로'); { const l = LOW.light; LOW.light = .18; await live('몸 면 적게'); LOW.light = l; }
    { const o = out.style.display, hud = [...document.querySelectorAll<HTMLElement>('.hud')]; out.style.display = 'none'; await live('이 글 숨김'); hud.forEach(e => { e.style.display = 'none'; }); await live('단추도 숨김'); out.style.display = o; hud.forEach(e => { e.style.display = ''; }); }
    { const p0 = r.getPixelRatio(); for (const k of [.85, .7, .5]) { r.setPixelRatio(p0 * k); await live(`해상도 ${k}배`); } r.setPixelRatio(p0); }
    show(() => false); say(`빈 화면 ${f(await time())}`); all();
    const pr = r.getPixelRatio(), fog = sc.fog; r.setPixelRatio(pr / 2); say(`반 해상도 ${f(await time())}`); r.setPixelRatio(pr);
    r.setPixelRatio(pr / 4); say(`1/4 해상도 ${f(await time())}`); r.setPixelRatio(pr);
    { r.setScissor(0, 0, 1, 1); r.setScissorTest(true); say(`점 하나만(꼭짓점+준비) ${f(await time(3))}`); r.setScissorTest(false); fin(); const t = performance.now(); r.render(sc, cam); say(`  준비(CPU)만 ${f(performance.now() - t)}`); fin(); }
    if (LITE.on) { const g2 = gl as WebGL2RenderingContext, mip = (v: number) => { for (const u of [14, 15]) { g2.activeTexture(g2.TEXTURE0 + u); g2.texParameteri(g2.TEXTURE_3D, g2.TEXTURE_MIN_FILTER, v); } r.resetState(); bindLite(); }; mip(g2.LINEAR); say(`무늬 축소본 끔 ${f(await time(3))}`); mip(g2.NEAREST_MIPMAP_NEAREST); say(`무늬 거칠게 ${f(await time(3))}`); mip(g2.LINEAR_MIPMAP_NEAREST); say(`무늬 지금 ${f(await time(3))}`); }
    if (LITE.on) { const ms = new Set<THREE.Material>(); sc.traverseVisible(o => { const m = (o as THREE.Mesh).material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => ms.add(x)); });
      const put = (v: number) => ms.forEach(m => { m.defines = { ...m.defines }; if (v) m.defines.AC_PROBE = v; else delete m.defines.AC_PROBE; m.needsUpdate = true; });
      for (const [i, [n, g]] of PROBES.entries()) { LITE.probe = g; put(i + 1); r.render(sc, cam); fin(); say(`${n} ${f(await time(3))}`); await rest(60); } LITE.probe = null; put(0); say(`되돌림 ${f(await time(3))}`); HOLE.on = false; holeAt(cam); say(`옛 솎기 ${f(await time(3))}`); await live('  게임'); HOLE.on = true; holeAt(cam); }
    for (const [n, m] of [['단색', new THREE.MeshBasicMaterial({ color: 0x888888 })], ['램버트', new THREE.MeshLambertMaterial()], ['표준', new THREE.MeshStandardMaterial()]] as const) { sc.overrideMaterial = m; say(`재질 ${n} ${f(await time())}`); r.setPixelRatio(pr / 4); say(`  1/4 해상도 ${f(await time())}`); r.setPixelRatio(pr); } sc.overrideMaterial = null;
    sc.fog = fog;
    // 재질 무리마다: 그 무리만 단순한 재질로 바꾸면 화면 한 장이 몇 ms 줄어드는지(모두 그린 채라 가림·겹침이 실제와 같음)
    const fam = new Map<string, { ms: THREE.Mesh[]; n: string }>(); sc.traverseVisible(o => { const m = o as THREE.Mesh; if (!m.isMesh || Array.isArray(m.material)) return; const t = m.material, key = t.type + t.customProgramCacheKey(), f0 = fam.get(key) ?? { ms: [], n: '' }; f0.ms.push(m); let p: THREE.Object3D | null = m, nm = ''; while (p && !nm) { nm = p.name; p = p.parent; } const w = `${nm || '?'}`; if (!f0.n.includes(w) && f0.n.length < 34) f0.n += w + ' '; fam.set(key, f0); });
    say(`기준 ${f(await time(4))}, 무리 ${fam.size}`); const L: [number, string][] = [];
    for (const [k, v] of fam) { const t0 = v.ms[0].material as THREE.Material, soft = t0.transparent, old = v.ms.map(m => m.material), pl = soft ? null : new THREE.MeshStandardMaterial({ color: 0x777777, side: t0.side }), base = await time(2); v.ms.forEach(m => { if (pl) m.material = pl; else m.visible = false; }); const t = await time(3); v.ms.forEach((m, i) => { m.material = old[i]; m.visible = true; }); pl?.dispose(); L.push([base - t, `${f(base - t)} ${k.replace('Mesh', '').replace('Material', '').slice(0, 8)}${soft ? ' 투명' : ''} ${v.n}x${v.ms.length} ${k.slice(-14).replace(/\s+/g, ' ')}`]); }
    L.sort((a, b) => b[0] - a[0]); for (const [, s] of L.slice(0, 40)) say(s.slice(0, 66)); say(`기준 다시 ${f(await time(4))}`);
    say('끝');
  } catch (e) { say('오류 ' + (e as Error).message); } finally { all(); sc.overrideMaterial = null; tk.draw = draw; tk.ready = rdy; }
}
