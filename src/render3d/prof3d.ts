// 기기 진단(3D v155, 190): ?3d&prof 로 열면 무엇이 몇 ms 걸리는지 하나씩 재어 화면에 글로 보여 줌. 그래픽 장치가 실제로 다 그릴 때까지 기다려 잼(readPixels).
import * as THREE from 'three';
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
    show(() => false); say(`빈 화면 ${f(await time())}`); all();
    const pr = r.getPixelRatio(), fog = sc.fog; r.setPixelRatio(pr / 2); say(`반 해상도 ${f(await time())}`); r.setPixelRatio(pr);
    for (const [n, m] of [['단색', new THREE.MeshBasicMaterial({ color: 0x888888 })], ['램버트', new THREE.MeshLambertMaterial()], ['표준', new THREE.MeshStandardMaterial()]] as const) { sc.overrideMaterial = m; say(`재질 ${n} ${f(await time())}`); r.setPixelRatio(pr / 4); say(`  1/4 해상도 ${f(await time())}`); r.setPixelRatio(pr); } sc.overrideMaterial = null;
    sc.fog = fog; const L: [number, string][] = [];
    for (const o of kids) { show(q => q === o); r.info.reset(); r.render(sc, cam); const tri = r.info.render.triangles, c = r.info.render.calls; if (!c) continue; const ms = await time(1); const ms4 = ms > 6 ? (r.setPixelRatio(pr / 4), await time(1)) : 0; r.setPixelRatio(pr); let m = ''; o.traverseVisible(q => { const w = q as THREE.Mesh; if (!m && w.isMesh) { const k = (Array.isArray(w.material) ? w.material[0] : w.material); m = `${k.type.replace('Mesh', '').replace('Material', '')}${k.alphaTest ? ' 구멍' : ''}${k.transparent ? ' 투명' : ''} ${w.name}`; } }); L.push([ms, `${f(ms)}${ms4 ? '/' + f(ms4) : ''} ${o.name || o.type} ${m} ${Math.round(tri / 1000)}천 ${c}`]); }
    all(); L.sort((a, b) => b[0] - a[0]); say(`따로 그린 합 ${f(L.reduce((a, b) => a + b[0], 0))} (${L.length})`); for (const [, s] of L.slice(0, 34)) say(s.slice(0, 62));
    say('끝');
  } catch (e) { say('오류 ' + (e as Error).message); } finally { all(); sc.overrideMaterial = null; tk.draw = draw; tk.ready = rdy; }
}
