// 첫 화면 배경(v88): 일식 아래 불탄 성. 전부 코드로 그림 → src/assets/title/bg.webp. 사용: node tools/art/title_bg.ts
import { mkdirSync, writeFileSync } from 'node:fs'; import { chromium } from 'playwright';
const b = await chromium.launch(), page = await b.newPage();
const u = await page.evaluate(() => {
  const W = 1600, H = 900, e = document.createElement('canvas'); e.width = W; e.height = H; const c = e.getContext('2d')!; let seed = 11; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, PI = Math.PI;
  const lin = (y0: number, y1: number, S: [number, string][]) => { const g = c.createLinearGradient(0, y0, 0, y1); for (const [o, k] of S) g.addColorStop(o, k); return g; }, rad = (x: number, y: number, r: number, S: [number, string][]) => { const g = c.createRadialGradient(x, y, 0, x, y, r); for (const [o, k] of S) g.addColorStop(o, k); return g; };
  const noise = (sx: number, sy: number, o: number, tint: number[], th = .5) => { // 여러 겹 구름 무늬
    const n = document.createElement('canvas'); n.width = 400; n.height = 225; const q = n.getContext('2d')!, d = q.createImageData(400, 225), L = [1, 2, 4, 8].map(k => { const w = Math.ceil(400 * k / sx) + 3, h = Math.ceil(225 * k / sy) + 3; return { k, w, v: Float32Array.from({ length: w * h }, R) }; }), sm = (t: number) => t * t * (3 - 2 * t);
    for (let y = 0; y < 225; y++) for (let x = 0; x < 400; x++) { let v = 0; for (const { k, w, v: A } of L) { const X = x * k / sx, Y = y * k / sy, i = X | 0, j = Y | 0, f = sm(X - i), g = sm(Y - j), a = (p: number, s: number) => A[(j + s) * w + i + p]; v += (a(0, 0) * (1 - f) * (1 - g) + a(1, 0) * f * (1 - g) + a(0, 1) * (1 - f) * g + a(1, 1) * f * g) / k / 1.875; } const i = (y * 400 + x) * 4; d.data[i] = tint[0]; d.data[i + 1] = tint[1]; d.data[i + 2] = tint[2]; d.data[i + 3] = Math.max(0, v - th) / (1 - th) * 255 * o; }
    q.putImageData(d, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(n, 0, 0, W, H); };
  c.fillStyle = lin(0, H, [[0, '#0a0813'], [.3, '#1d1428'], [.55, '#4a2230'], [.7, '#8a3e26'], [.8, '#5a2620'], [1, '#0c0810']]); c.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(255,240,220,${R() * .5})`; const s = R() * 1.6; c.fillRect(R() * W, R() * 330, s, s); }
  // 일식
  const mx = 800, my = 255; c.globalCompositeOperation = 'lighter'; c.fillStyle = rad(mx, my, 560, [[0, 'rgba(255,170,90,.75)'], [.2, 'rgba(255,120,50,.42)'], [.5, 'rgba(190,60,40,.16)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) { const a = R() * PI * 2, L = 150 + R() * R() * 330, w = .006 + R() * .02; c.fillStyle = rad(mx, my, L, [[.3, 'rgba(255,200,130,.16)'], [1, 'rgba(255,120,60,0)']]); c.beginPath(); c.moveTo(mx, my); c.lineTo(mx + Math.cos(a - w) * L, my + Math.sin(a - w) * L); c.lineTo(mx + Math.cos(a + w) * L, my + Math.sin(a + w) * L); c.fill(); }
  c.globalCompositeOperation = 'source-over'; c.save(); c.shadowColor = '#ffd9a0'; c.shadowBlur = 46; c.fillStyle = '#ffe9c4'; c.beginPath(); c.arc(mx, my, 113, 0, 7); c.fill(); c.restore(); c.fillStyle = rad(mx - 26, my - 30, 150, [[0, '#1d1422'], [1, '#08060c']]); c.beginPath(); c.arc(mx, my, 108, 0, 7); c.fill();
  noise(130, 26, .85, [18, 12, 24], .46); noise(170, 20, .5, [255, 130, 70], .58);
  // 산줄기
  const ridge = (y: number, a: number, col: string, st: number) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, H); let h = 0; for (let x = 0; x <= W; x += st) { h = h * .82 + (R() - .5) * a; c.lineTo(x, y + h - Math.abs(x - 800) * .1); } c.lineTo(W, H); c.fill(); };
  ridge(600, 60, '#5e2c2c', 14); c.fillStyle = lin(520, 700, [[0, 'rgba(200,90,50,0)'], [1, 'rgba(200,90,50,.35)']]); c.fillRect(0, 520, W, 200); ridge(640, 44, '#38202a', 10);
  // 성: 탑(가운데가 높음) + 성벽 + 불 켜진 창
  const tower = (x: number, w: number, top: number, col: string, roof: number, lit: string) => { c.fillStyle = col; c.fillRect(x - w / 2, top, w, 780 - top); c.fillRect(x - w / 2 - 5, top, w + 10, 13);
    if (roof) { c.beginPath(); c.moveTo(x - w / 2 - 8, top + 1); c.quadraticCurveTo(x - w * .2, top - roof * .35, x, top - roof); c.quadraticCurveTo(x + w * .2, top - roof * .35, x + w / 2 + 8, top + 1); c.fill(); c.fillRect(x - 1.2, top - roof - 26, 2.4, 30); c.beginPath(); c.moveTo(x, top - roof - 26); c.lineTo(x + 24, top - roof - 19); c.lineTo(x, top - roof - 11); c.fill(); }
    else for (let i = 0; i < w + 10; i += 11) c.fillRect(x - w / 2 - 5 + i, top - 9, 6, 10);
    c.save(); c.shadowColor = '#ff9a40'; c.shadowBlur = 12; for (let y = top + 34; y < 690; y += 38 + R() * 26) for (let i = 0; i < Math.max(1, w / 26 | 0); i++) if (R() < .42) { const X = x - w / 2 + (i + .5) * w / Math.max(1, w / 26 | 0); c.fillStyle = lit; c.beginPath(); c.moveTo(X - 2.6, y + 11); c.lineTo(X - 2.6, y + 2); c.quadraticCurveTo(X, y - 4, X + 2.6, y + 2); c.lineTo(X + 2.6, y + 11); c.fill(); } c.restore();
    const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0), s = x < 800 ? 1 : 0; g.addColorStop(s, 'rgba(255,140,70,.3)'); g.addColorStop(s ? .62 : .38, 'rgba(255,140,70,0)'); c.fillStyle = g; c.fillRect(x - w / 2, top, w, 780 - top); };
  for (const [x, w, t, r] of [[560, 46, 520, 60], [1040, 46, 530, 60], [640, 40, 460, 78], [968, 40, 452, 78], [500, 60, 590, 0], [1100, 60, 596, 0]]) tower(x, w, t, '#2a1822', r, '#e88a3c');
  tower(715, 58, 420, '#1c1019', 96, '#ffb050'); tower(885, 58, 430, '#1c1019', 96, '#ffb050'); tower(800, 92, 348, '#150c14', 150, '#ffc060'); tower(610, 70, 560, '#150c14', 0, '#ff9a40'); tower(990, 70, 566, '#150c14', 0, '#ff9a40'); tower(430, 52, 612, '#150c14', 58, '#ff9a40'); tower(1170, 52, 616, '#150c14', 58, '#ff9a40');
  c.fillStyle = '#120a11'; c.fillRect(400, 660, 800, 140); for (let x = 400; x < 1200; x += 22) c.fillRect(x, 650, 12, 12);
  c.save(); c.shadowColor = '#ff8030'; c.shadowBlur = 40; c.fillStyle = lin(670, 770, [[0, '#ffd080'], [1, '#c04818']]); c.beginPath(); c.moveTo(776, 770); c.lineTo(776, 706); c.quadraticCurveTo(800, 670, 824, 706); c.lineTo(824, 770); c.fill(); c.restore(); c.strokeStyle = '#1a0c0c'; c.lineWidth = 2; for (let x = 782; x < 824; x += 7) { c.beginPath(); c.moveTo(x, 684); c.lineTo(x, 770); c.stroke(); }
  // 안개·앞 땅
  noise(200, 40, .5, [210, 100, 60], .5); c.fillStyle = lin(610, 800, [[0, 'rgba(150,64,44,0)'], [.55, 'rgba(120,50,40,.55)'], [1, 'rgba(18,10,16,.95)']]); c.fillRect(0, 610, W, 190); ridge(806, 20, '#100a12', 9);
  c.fillStyle = lin(790, 900, [[0, 'rgba(20,12,18,0)'], [1, '#050308']]); c.fillRect(0, 790, W, 110);
  c.globalCompositeOperation = 'lighter'; c.fillStyle = rad(800, 800, 430, [[0, 'rgba(255,120,50,.3)'], [1, 'rgba(0,0,0,0)']]); c.save(); c.translate(0, 610); c.scale(1, .24); c.fillRect(0, 0, W, 1300); c.restore();
  for (let i = 0; i < 190; i++) { const x = R() * W, y = 200 + R() * 700, r = .7 + R() * R() * 3.4; c.fillStyle = rad(x, y, r * 3, [[0, `rgba(255,${150 + R() * 80 | 0},80,${.4 + R() * .5})`], [1, 'rgba(255,90,20,0)']]); c.fillRect(x - r * 3, y - r * 3, r * 6, r * 6); }
  c.globalCompositeOperation = 'source-over'; c.fillStyle = rad(800, 420, 980, [[.45, 'rgba(0,0,0,0)'], [1, 'rgba(2,1,5,.85)']]); c.fillRect(0, 0, W, H); return e.toDataURL('image/webp', .84);
});
mkdirSync('src/assets/title', { recursive: true }); writeFileSync('src/assets/title/bg.webp', Buffer.from(u.split(',')[1], 'base64')); await b.close();
