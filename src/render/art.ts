// 절차적 아트: Canvas2D로 2배 해상도에 그린 뒤 Pixi 텍스처로 굽는다.
// 광원은 항상 화면 왼쪽 위. 모든 스프라이트의 기준점은 발밑(지면) 중앙.
import { Texture, CanvasSource } from 'pixi.js';

export const S = 2;
export interface Art { tex: Texture; ax: number; ay: number; sc?: number }   // sc: 표시 배율(렌더 아이콘 64px → 32)
type G = CanvasRenderingContext2D;

export function bake(w: number, h: number, ox: number, oy: number, fn: (g: G) => void): Art {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * S); c.height = Math.ceil(h * S);
  const g = c.getContext('2d')!;
  g.scale(S, S); g.translate(ox, oy); g.lineJoin = 'round'; g.lineCap = 'round';
  fn(g);
  const tex = new Texture({ source: new CanvasSource({ resource: c, resolution: S, scaleMode: 'linear' }) });
  return { tex, ax: ox / w, ay: oy / h };
}
export const rng = (seed: number) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hx = (c: string) => { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
export const mix = (a: string, b: string, t: number) => { const A = hx(a), B = hx(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
export const sh = (c: string, k: number) => k >= 0 ? mix(c, '#ffffff', k) : mix(c, '#000000', -k);
const poly = (g: G, pts: number[], fill: string | CanvasGradient, stroke?: string, lw = 1) => {
  g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath();
  g.fillStyle = fill; g.fill(); if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
};
const circ = (g: G, x: number, y: number, r: number, f: string | CanvasGradient) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = f; g.fill(); };
const ell = (g: G, x: number, y: number, rx: number, ry: number, f: string | CanvasGradient) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = f; g.fill(); };
const rad = (g: G, x: number, y: number, r0: number, r1: number, stops: [number, string][]) => { const gr = g.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };
const lin = (g: G, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) => { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };

/* ---------------- 공용 ---------------- */
export const softDot = () => bake(64, 64, 32, 32, g => { g.fillStyle = rad(g, 0, 0, 0, 32, [[0, 'rgba(255,255,255,1)'], [.35, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(-32, -32, 64, 64); });
export const lightTex = () => bake(256, 256, 128, 128, g => { g.fillStyle = rad(g, 0, 0, 0, 128, [[0, 'rgba(255,255,255,1)'], [.25, 'rgba(255,255,255,.75)'], [.6, 'rgba(255,255,255,.25)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(-128, -128, 256, 256); });
export const shadowTex = () => bake(128, 64, 64, 32, g => { g.fillStyle = rad(g, 0, 0, 0, 32, [[0, 'rgba(0,0,0,.55)'], [.6, 'rgba(0,0,0,.3)'], [1, 'rgba(0,0,0,0)']]); g.setTransform(S * 2, 0, 0, S, 64 * S, 32 * S); g.fillRect(-32, -32, 64, 64); });
export const ringTex = (c: string) => bake(96, 48, 48, 24, g => { g.strokeStyle = c; g.lineWidth = 2.5; g.beginPath(); g.ellipse(0, 0, 40, 18, 0, 0, Math.PI * 2); g.stroke(); g.globalAlpha = .35; g.lineWidth = 6; g.stroke(); });
export const sparkTex = () => bake(32, 32, 16, 16, g => { g.fillStyle = rad(g, 0, 0, 0, 16, [[0, '#fff'], [.2, 'rgba(255,255,255,.8)'], [1, 'rgba(255,255,255,0)']]); poly(g, [0, -16, 3, -3, 16, 0, 3, 3, 0, 16, -3, 3, -16, 0, -3, -3], g.fillStyle); });

/* ---------------- 나무 ---------------- */
function canopy(g: G, r: () => number, cx: number, cy: number, w: number, h: number, pal: string[], n: number) {
  const blobs: [number, number, number][] = [];
  for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()); blobs.push([cx + Math.cos(a) * w * d, cy + Math.sin(a) * h * d, 11 + r() * 9]); }
  blobs.sort((a, b) => a[1] - b[1]);
  for (const [x, y, rr] of blobs) circ(g, x + 2, y + 3, rr, pal[0]);
  for (const [x, y, rr] of blobs) {
    circ(g, x, y, rr, rad(g, x - rr * .4, y - rr * .45, rr * .1, rr * 1.1, [[0, pal[3]], [.45, pal[2]], [1, pal[1]]]));
  }
  for (let i = 0; i < n * 9; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()), x = cx + Math.cos(a) * w * d * 1.1, y = cy + Math.sin(a) * h * d * 1.1;
    const lit = (cx - x) / w + (cy - y) / h; g.globalAlpha = .55;
    ell(g, x, y, 2.4, 1.6, lit > .3 ? pal[4] : lit < -.6 ? pal[0] : pal[2]);
  }
  g.globalAlpha = 1;
}
function trunk(g: G, w: number, h: number, c = ['#2a1b10', '#7a5434', '#3b2716']) {
  g.fillStyle = lin(g, -w, 0, w, 0, [[0, c[0]], [.4, c[1]], [1, c[2]]]);
  g.beginPath(); g.moveTo(-w - 4, 2); g.quadraticCurveTo(-w, -6, -w * .7, -h); g.lineTo(w * .7, -h); g.quadraticCurveTo(w, -6, w + 5, 2); g.quadraticCurveTo(0, 5, -w - 4, 2); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * w * .4, -2); g.lineTo(i * w * .3, -h + 4); g.stroke(); }
}
export const oak = (v: number, dark = false) => bake(130, 160, 65, 150, g => {
  const r = rng(v * 999 + 7);
  trunk(g, 6, 44);
  const pal = dark ? ['#0f2414', '#1d3d21', '#2f5c2e', '#4b8041', '#7fae5c'] : ['#1b3a17', '#2f5f26', '#4c8b36', '#78b14a', '#b7dc78'];
  canopy(g, r, 0, -82, 34, 26, pal, 16);
});
export const pine = (v: number) => bake(110, 175, 55, 165, g => {
  const r = rng(v * 777 + 3);
  trunk(g, 4, 26, ['#24170e', '#5a3b22', '#2a1b10']);
  const tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1), y = -22 - i * 24, w = 40 - t * 26 + r() * 4, hh = 34 - t * 6;
    g.beginPath(); g.moveTo(0, y - hh);
    const pts: [number, number][] = [];
    for (let k = 0; k <= 8; k++) { const u = k / 8, x = -w + u * w * 2; pts.push([x, y + (k % 2 ? 4 : -2) + Math.abs(u - .5) * -6]); }
    g.lineTo(pts[0][0], pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]); g.closePath();
    g.fillStyle = lin(g, -w, y - hh, w, y, [[0, '#4d8a5c'], [.45, '#24533a'], [1, '#0f2a1d']]); g.fill();
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.moveTo(0, y - hh); g.lineTo(w, y); g.lineTo(w * .2, y + 2); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(160,220,170,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, y - hh + 3); g.lineTo(-w * .7, y - 2); g.stroke();
  }
});
export const deadTree = (v: number, sc = 1) => bake(120 * sc, 150 * sc, 60 * sc, 142 * sc, g => {
  const r = rng(v * 313 + 1); g.scale(sc, sc);
  const br = (x: number, y: number, a: number, len: number, w: number, d: number) => {
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
    g.strokeStyle = '#1c1412'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + x2) / 2 + (r() - .5) * 8, (y + y2) / 2, x2, y2); g.stroke();
    g.strokeStyle = 'rgba(140,110,95,.35)'; g.lineWidth = Math.max(1, w * .3); g.beginPath(); g.moveTo(x - w * .25, y); g.lineTo(x2 - w * .25, y2); g.stroke();
    if (d > 0) { const n = 2 + (r() < .4 ? 1 : 0); for (let i = 0; i < n; i++) br(x2, y2, a + (r() - .5) * 1.4, len * (.6 + r() * .2), w * .62, d - 1); }
  };
  br(0, 0, -Math.PI / 2 + (r() - .5) * .3, 44, 9, 4);
});

/* ---------------- 바위·블록 ---------------- */
export const rock = (v: number, base = '#4a3d38') => bake(100, 90, 50, 70, g => {
  const r = rng(v * 51 + 9), sc = .8 + r() * .45, n = 14, pts: [number, number][] = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, rr = (24 + r() * 9) * sc; pts.push([Math.cos(a) * rr * 1.25, Math.sin(a) * rr * (Math.sin(a) < 0 ? 1.05 : .45) - 4 * sc]); }
  const path = () => { g.beginPath(); pts.forEach(([x, y], i) => { const [nx, ny] = pts[(i + 1) % n]; if (!i) g.moveTo((x + pts[n - 1][0]) / 2, (y + pts[n - 1][1]) / 2); g.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2); }); g.closePath(); };
  path(); g.fillStyle = rad(g, -12 * sc, -22 * sc, 2, 46 * sc, [[0, sh(base, .45)], [.45, base], [1, sh(base, -.6)]]); g.fill();
  g.save(); path(); g.clip();
  for (let i = 0; i < 4; i++) { const x = (r() - .5) * 40 * sc, y = -10 * sc - r() * 14 * sc; poly(g, [x - 12, y, x, y - 8, x + 12, y - 2, x + 4, y + 6], `rgba(255,255,255,${.04 + r() * .06})`); }
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-60, 2 * sc, 120, 40);
  g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-6 * sc, -26 * sc); g.lineTo(2 * sc, -12 * sc); g.lineTo(-3 * sc, 0); g.moveTo(2 * sc, -12 * sc); g.lineTo(12 * sc, -8 * sc); g.stroke();
  if (base === '#3a2c28') { g.shadowColor = '#ff7a2a'; g.shadowBlur = 6; g.strokeStyle = 'rgba(255,140,50,.9)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(10 * sc, -20 * sc); g.lineTo(16 * sc, -10 * sc); g.lineTo(13 * sc, -2 * sc); g.stroke(); g.shadowBlur = 0; }
  g.restore();
  path(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1; g.stroke();
});
function bricks(g: G, face: number[], ox: number, oy: number, slope: number, h: number, w: number) {
  g.save(); g.beginPath(); g.moveTo(face[0], face[1]); for (let i = 2; i < face.length; i += 2) g.lineTo(face[i], face[i + 1]); g.closePath(); g.clip();
  g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 1;
  for (let k = 0; k * 8 < h + 20; k++) {
    const yy = oy - k * 8; g.beginPath(); g.moveTo(ox, yy); g.lineTo(ox + w, yy + slope * w); g.stroke();
    for (let j = (k % 2) * 6; j < Math.abs(w); j += 12) { const x = ox + Math.sign(w) * j; g.beginPath(); g.moveTo(x, yy + slope * (x - ox)); g.lineTo(x, yy + slope * (x - ox) - 8); g.stroke(); }
  }
  g.restore();
}
// 1타일 블록(성벽·기둥). h: 높이, broken: 윗면 부서짐
export const block = (v: number, h: number, pal: string[], broken: boolean, crenel = false, moss = 0) => bake(70, h + 60, 35, h + 24, g => {
  const r = rng(v * 17 + 5);
  const L = [-32, 0, 0, 16, 0, 16 - h, -32, -h], R = [0, 16, 32, 0, 32, -h, 0, 16 - h];
  poly(g, L, lin(g, -32, 0, 0, 0, [[0, sh(pal[1], .08)], [1, pal[1]]])); bricks(g, L, -32, 0, .5, h, 32);
  poly(g, R, lin(g, 0, 0, 32, 0, [[0, pal[2]], [1, sh(pal[2], -.15)]])); bricks(g, R, 32, 0, .5, h, -32);
  if (broken) {
    const top: number[] = [-32, -h]; for (let i = 1; i < 6; i++) top.push(-32 + i * 64 / 6, -h + (i < 3 ? 16 * i / 3 : 16 - 16 * (i - 3) / 3) - 16 * Math.min(i, 6 - i) / 3 * 0 - (i % 2 ? 0 : 0) + (r() - .5) * 8 - 2);
    poly(g, [-32, -h, 0, -h - 16, 32, -h, 0, 16 - h], pal[0]);
    for (let i = 0; i < 4; i++) poly(g, [-28 + i * 14 + r() * 6, -h + (r() - .5) * 6, -20 + i * 14, -h - 10 - r() * 10, -12 + i * 14, -h + (r() - .2) * 6], sh(pal[0], -.1));
  } else poly(g, [-32, -h, 0, -h - 16, 32, -h, 0, 16 - h], lin(g, -32, -h - 16, 32, -h + 16, [[0, sh(pal[0], .15)], [1, pal[0]]]));
  if (crenel) for (const [cx, cy] of [[-20, -h - 6], [20, -h - 6], [-4, -h + 4], [4, -h - 14]] as [number, number][]) {
    poly(g, [cx - 6, cy, cx, cy + 3, cx, cy - 7, cx - 6, cy - 10], pal[1]); poly(g, [cx, cy + 3, cx + 6, cy, cx + 6, cy - 10, cx, cy - 7], pal[2]); poly(g, [cx - 6, cy - 10, cx, cy - 13, cx + 6, cy - 10, cx, cy - 7], pal[0]);
  }
  g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 16); g.lineTo(0, 16 - h); g.stroke();
  if (moss) { g.globalAlpha = .75; for (let i = 0; i < 26 * moss; i++) { const x = (r() - .5) * 60, y = 8 - r() * h * .5 + Math.abs(x) * -.5 + 8; ell(g, x, y, 3 + r() * 3, 2, r() < .5 ? '#4f7a36' : '#2f5526'); } g.globalAlpha = 1; }
  if (r() < .6) { g.strokeStyle = 'rgba(0,0,0,.45)'; g.beginPath(); const x = -24 + r() * 16; g.moveTo(x, -h * .3); g.lineTo(x + 4, -h * .5); g.lineTo(x + 1, -h * .7); g.stroke(); }
});

/* ---------------- 마을 건물 ---------------- */
export const house = (v: number) => bake(170, 200, 85, 150, g => {
  const roofs = [['#8c2f25', '#b8473a', '#5e1d17'], ['#2f4f7a', '#46689a', '#1e3352'], ['#5a4a2a', '#7c6638', '#3b2f1a'], ['#6a2f5a', '#8f467c', '#43183a']][v % 4];
  const h = 50, L = [-64, 0, 0, 32, 0, 32 - h, -64, -h], R = [0, 32, 64, 0, 64, -h, 0, 32 - h];
  // 기초석
  poly(g, [-66, 2, 0, 35, 0, 22, -66, -10], '#6a645c'); poly(g, [0, 35, 66, 2, 66, -10, 0, 22], '#4d4842');
  poly(g, L, lin(g, -64, 0, 0, 0, [[0, '#e9dcc0'], [1, '#d6c6a4']])); poly(g, R, lin(g, 0, 0, 64, 0, [[0, '#bfae8c'], [1, '#a39271']]));
  // 목재 골조
  g.strokeStyle = '#4a3020'; g.lineWidth = 3.5;
  const beam = (x1: number, y1: number, x2: number, y2: number) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  beam(-64, -h, -64, -8); beam(0, 32 - h, 0, 22); beam(64, -h, 64, -8); beam(-32, 16 - h, -32, 8); beam(32, 16 - h, 32, 8);
  beam(-64, -h + 2, 0, 34 - h); beam(0, 34 - h, 64, -h + 2); beam(-64, -24, 0, 8); beam(0, 8, 64, -24);
  g.lineWidth = 2.5; beam(-64, -24, -32, 16 - h); beam(-32, -8, 0, 34 - h); beam(32, 16 - h, 64, -24);
  // 창문(밤에 빛남 → 따뜻한 색)
  const win = (x: number, y: number, s: number) => { poly(g, [x - 7, y - 3 * s, x + 7, y + 3.5 * s, x + 7, y - 9 + 3.5 * s, x - 7, y - 9 - 3 * s], '#ffd27a', '#3a2416', 2); g.strokeStyle = '#3a2416'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 9); g.stroke(); };
  win(-46, -26, .5); win(-18, -12, .5); win(46, -26, -.5);
  // 문
  poly(g, [12, 26, 26, 19, 26, -2, 19, -6, 12, 4], '#5a3420', '#2a1810', 2); circ(g, 23, 10, 1.3, '#d9b45a');
  // 지붕(모임지붕)
  const o = 10, yb = -h, T = [0, yb - 32 - o * .5], Rr = [64 + o, yb], B = [0, yb + 32 + o * .5], Ll = [-64 - o, yb], A = [0, yb - 58];
  poly(g, [...T, ...Ll, ...A], roofs[2]); poly(g, [...T, ...Rr, ...A], roofs[2]);
  poly(g, [...Ll, ...B, ...A], lin(g, -70, yb, 0, yb - 58, [[0, roofs[1]], [1, sh(roofs[1], .15)]]));
  poly(g, [...B, ...Rr, ...A], lin(g, 0, yb, 70, yb - 40, [[0, roofs[0]], [1, sh(roofs[0], -.25)]]));
  g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 1;
  for (let i = 1; i < 7; i++) { const t = i / 7; g.beginPath(); g.moveTo(Ll[0] + (A[0] - Ll[0]) * t, Ll[1] + (A[1] - Ll[1]) * t); g.lineTo(B[0] + (A[0] - B[0]) * t, B[1] + (A[1] - B[1]) * t); g.lineTo(Rr[0] + (A[0] - Rr[0]) * t, Rr[1] + (A[1] - Rr[1]) * t); g.stroke(); }
  g.strokeStyle = sh(roofs[0], -.5); g.lineWidth = 2; g.beginPath(); g.moveTo(B[0], B[1]); g.lineTo(A[0], A[1]); g.stroke();
  // 굴뚝
  poly(g, [24, yb - 34, 32, yb - 30, 32, yb - 60, 24, yb - 64], '#7a6f64'); poly(g, [32, yb - 30, 40, yb - 34, 40, yb - 64, 32, yb - 60], '#5a5048'); poly(g, [24, yb - 64, 32, yb - 68, 40, yb - 64, 32, yb - 60], '#3a3330');
});
export const fountain = () => bake(110, 120, 55, 80, g => {
  ell(g, 0, 6, 46, 23, '#4d4842'); ell(g, 0, 0, 46, 23, lin(g, -46, -23, 46, 23, [[0, '#b7afa3'], [1, '#7d756b']]));
  ell(g, 0, -1, 38, 18, lin(g, 0, -18, 0, 18, [[0, '#2f6f9c'], [1, '#5aa8d4']]));
  g.globalAlpha = .4; g.strokeStyle = '#d8f0ff'; g.lineWidth = 1; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(0, -1, 12 + i * 9, 5 + i * 4.5, 0, 0.3, 2.6); g.stroke(); } g.globalAlpha = 1;
  poly(g, [-6, 0, 6, 0, 5, -36, -5, -36], lin(g, -6, 0, 6, 0, [[0, '#c9c0b3'], [1, '#7d756b']]));
  ell(g, 0, -38, 16, 6, '#8d857a'); ell(g, 0, -40, 16, 6, '#c9c0b3'); ell(g, 0, -40, 12, 4, '#5aa8d4');
  poly(g, [-3, -40, 3, -40, 2, -52, -2, -52], '#bdb4a7'); circ(g, 0, -54, 4, '#d8d0c4');
});
export const lamp = () => bake(30, 90, 15, 84, g => {
  ell(g, 0, 0, 7, 3.5, '#2a2622'); g.fillStyle = lin(g, -2, 0, 2, 0, [[0, '#3a3530'], [1, '#15130f']]); g.fillRect(-2, -58, 4, 58);
  g.fillStyle = '#15130f'; g.fillRect(-7, -60, 14, 3);
  poly(g, [-6, -60, 6, -60, 5, -74, -5, -74], rad(g, 0, -67, 1, 9, [[0, '#fff6d0'], [.5, '#ffc95a'], [1, '#c87a1a']]), '#15130f', 1.5);
  poly(g, [-7, -74, 7, -74, 0, -80], '#15130f');
});

/* ---------------- 장식 ---------------- */
export const deco = (kind: string, v: number) => {
  const r = rng(Math.floor(v * 1000) + kind.length * 31);
  if (kind === 'grass' || kind === 'fern' || kind === 'weed' || kind === 'reed') return bake(40, 34, 20, 30, g => {   // weed: 2장 물가 해초(렌더 실패 시)
    const n = kind === 'fern' ? 7 : 9;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i / (n - 1) - .5) * 1.8, l = (kind === 'fern' ? 16 : 11) + r() * 8, x2 = Math.cos(a) * l, y2 = Math.sin(a) * l;
      g.strokeStyle = kind === 'weed' ? (i % 2 ? '#1c3a30' : '#2f5a48') : kind === 'fern' ? (i % 2 ? '#2e5a2e' : '#467a3c') : (i % 2 ? '#5d8f3c' : '#8cbf55'); g.lineWidth = kind === 'fern' ? 2.6 : 1.8;
      g.beginPath(); g.moveTo((r() - .5) * 4, 0); g.quadraticCurveTo(x2 * .3, y2 * .7, x2, y2); g.stroke();
    }
  });
  if (kind === 'flower') return bake(36, 30, 18, 26, g => {
    const cols = [['#f2e6ff', '#f7d34a'], ['#ff8fa8', '#fff3a0'], ['#ffd34a', '#a55a1a'], ['#9ec9ff', '#fff']][Math.floor(v) % 4];
    for (let i = 0; i < 5; i++) { g.strokeStyle = '#4e8a35'; g.lineWidth = 1.4; const x = (r() - .5) * 20, y = -6 - r() * 10; g.beginPath(); g.moveTo(x * .3, 0); g.lineTo(x, y); g.stroke(); for (let p = 0; p < 5; p++) { const a = p / 5 * Math.PI * 2; ell(g, x + Math.cos(a) * 2.6, y + Math.sin(a) * 1.8, 2, 1.5, cols[0]); } circ(g, x, y, 1.3, cols[1]); }
  });
  if (kind === 'bush') return bake(60, 46, 30, 40, g => canopy(g, r, 0, -14, 18, 9, ['#1b3a17', '#2f5f26', '#4c8b36', '#78b14a', '#b7dc78'], 7));
  if (kind === 'mush') return bake(30, 30, 15, 26, g => {
    const glow = v % 2 > 1;
    for (let i = 0; i < 3; i++) { const x = (i - 1) * 7 + r() * 3, s = 1 - i * .2 + r() * .2; g.fillStyle = '#e8dcc8'; g.fillRect(x - 1.5 * s, -9 * s, 3 * s, 9 * s); ell(g, x, -9 * s, 6 * s, 4 * s, glow ? rad(g, x, -10 * s, 0, 6 * s, [[0, '#d0fbff'], [1, '#36a6c4']]) : rad(g, x - 2, -11 * s, 0, 7 * s, [[0, '#ff6a5a'], [1, '#9a1f1a']])); if (!glow) { circ(g, x - 2 * s, -10 * s, .9, '#fff'); circ(g, x + 2 * s, -9 * s, .8, '#fff'); } }
  });
  if (kind === 'bones') return bake(44, 30, 22, 22, g => {
    g.strokeStyle = '#d9d2bf'; g.lineWidth = 3; g.beginPath(); g.moveTo(-14, 2); g.lineTo(6, -4); g.moveTo(-6, -6); g.lineTo(10, 4); g.stroke();
    circ(g, 10, -6, 6, '#e6e0cf'); circ(g, 8, -7, 1.6, '#222'); circ(g, 12, -7, 1.6, '#222'); g.fillStyle = '#c9c2af'; g.fillRect(7, -2, 6, 3);
  });
  if (kind === 'rubble') return bake(50, 34, 25, 26, g => {
    for (let i = 0; i < 5; i++) { const x = (r() - .5) * 30, y = (r() - .5) * 10, s = 3 + r() * 5; poly(g, [x - s, y, x, y + s * .5, x + s, y, x, y - s * .5], '#8d867d'); poly(g, [x - s, y, x, y + s * .5, x, y + s * .5 + 3, x - s, y + 3], '#5d5751'); poly(g, [x, y + s * .5, x + s, y, x + s, y + 3, x, y + s * .5 + 3], '#47423d'); }
  });
  if (kind === 'vent') return bake(50, 30, 25, 18, g => {
    ell(g, 0, 0, 20, 10, '#241a17'); ell(g, 0, 0, 13, 6, rad(g, 0, 0, 0, 13, [[0, '#ffd27a'], [.4, '#ff6a1f'], [1, '#3a1208']]));
  });
  return deadTree(v, .55);
};

/* ---------------- 전리품 아이콘 ---------------- */
export const lootIcon = (id: string, col: string, kind: string) => bake(34, 34, 17, 26, g => {
  ell(g, 0, 2, 10, 4, 'rgba(0,0,0,.35)');
  if (id === 'gold') { for (const [x, y] of [[-5, 0], [4, 0], [0, -3], [-2, -6], [3, -7]]) { ell(g, x, y, 5, 2.5, '#9a6e1c'); ell(g, x, y - 1, 5, 2.5, rad(g, x - 2, y - 2, 0, 6, [[0, '#fff1a8'], [1, '#d9a530']])); } return; }
  if (kind === 'use' && (id === 'red' || id === 'blue')) {
    g.fillStyle = 'rgba(220,235,255,.35)'; g.beginPath(); g.arc(0, -8, 8, 0, Math.PI * 2); g.fill();
    circ(g, 0, -7, 6.5, rad(g, -2, -9, 0, 7, [[0, sh(col, .5)], [1, sh(col, -.3)]])); g.fillStyle = '#d9cbb0'; g.fillRect(-2.5, -19, 5, 4); g.fillStyle = '#7a5a3a'; g.fillRect(-3, -21, 6, 2.5); circ(g, -3, -10, 1.6, 'rgba(255,255,255,.8)'); return;
  }
  if (kind === 'use') { g.save(); g.rotate(-.35); g.fillStyle = lin(g, -10, 0, 10, 0, [[0, '#cbb88f'], [.5, '#f4e9cc'], [1, '#b8a47a']]); g.fillRect(-10, -12, 20, 9); ell(g, -10, -7.5, 2.5, 4.5, '#a8946a'); ell(g, 10, -7.5, 2.5, 4.5, '#e4d7b6'); g.fillStyle = col; g.fillRect(-2, -12.5, 4, 10); g.restore(); return; }
  if (kind === 'ring') { g.shadowColor = col; g.shadowBlur = 6; g.strokeStyle = sh(col, .1); g.lineWidth = 3.2; g.beginPath(); g.ellipse(0, -9, 7, 5.5, 0, 0, Math.PI * 2); g.stroke(); g.shadowBlur = 0; circ(g, 0, -15, 3.2, rad(g, -1, -16, 0, 4, [[0, '#ffffff'], [1, col]])); return; }
  if (kind === 'neck') { g.shadowColor = col; g.shadowBlur = 5; g.strokeStyle = '#c9a24a'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-10, -20); g.quadraticCurveTo(0, 2, 10, -20); g.stroke(); g.shadowBlur = 0; circ(g, 0, -8, 4.6, rad(g, -1.5, -10, 0, 6, [[0, '#ffffff'], [1, col]])); return; }
  if (kind === 'wep') { g.save(); g.rotate(.8); g.shadowColor = col; g.shadowBlur = 6; g.fillStyle = lin(g, -2, 0, 2, 0, [[0, sh(col, .4)], [1, sh(col, -.3)]]); poly(g, [-2, -2, 2, -2, 2, -22, 0, -26, -2, -22], g.fillStyle); g.shadowBlur = 0; g.fillStyle = '#c9a24a'; g.fillRect(-6, -2, 12, 2.5); g.fillStyle = '#4a3020'; g.fillRect(-1.5, .5, 3, 6); g.restore(); return; }
  poly(g, [-10, -18, -4, -20, 0, -16, 4, -20, 10, -18, 9, -2, 0, 2, -9, -2], lin(g, -10, -20, 10, 2, [[0, sh(col, .35)], [1, sh(col, -.35)]]), 'rgba(0,0,0,.4)', 1);
});

/* ---------------- 지하 포털(돌 아치) · 벽 횃불 ---------------- */
export const portal = () => bake(120, 150, 60, 120, g => {
  const st = (x: number, y: number, w: number, h: number) => { poly(g, [x, y, x + w, y + w * .5, x + w, y + w * .5 - h, x, y - h], lin(g, x, 0, x + w, 0, [[0, '#6a6278'], [1, '#3a3446']])); };
  // 바닥 단
  poly(g, [-46, 0, 0, 23, 46, 0, 0, -23], '#2a2632'); poly(g, [-40, -2, 0, 18, 40, -2, 0, -22], '#3a3446');
  // 소용돌이(정적인 바탕, 움직임은 장면에서)
  const gr = rad(g, 0, -40, 2, 30, [[0, 'rgba(255,240,255,.95)'], [.35, 'rgba(190,140,255,.85)'], [.8, 'rgba(90,40,170,.6)'], [1, 'rgba(40,10,80,0)']]);
  ell(g, 0, -40, 22, 34, gr);
  // 기둥과 아치
  st(-34, -6, 12, 62); st(22, -6, 12, 62);
  g.lineWidth = 10; g.strokeStyle = '#4a4458'; g.beginPath(); g.arc(0, -64, 30, Math.PI, 0); g.stroke();
  g.lineWidth = 2; g.strokeStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(0, -64, 35, Math.PI, 0); g.stroke(); g.beginPath(); g.arc(0, -64, 25, Math.PI, 0); g.stroke();
  poly(g, [-5, -98, 0, -104, 5, -98, 0, -90], '#c8a8ff');
});
export const torch = () => bake(24, 40, 12, 34, g => {
  poly(g, [-2, 0, 2, 0, 3, -18, -3, -18], '#4a3020');
  poly(g, [-5, -18, 5, -18, 4, -22, -4, -22], '#2a2430');
  ell(g, 0, -27, 4.5, 7, rad(g, 0, -25, 1, 8, [[0, '#fff6c0'], [.5, '#ffb040'], [1, 'rgba(255,90,20,0)']]));
});
