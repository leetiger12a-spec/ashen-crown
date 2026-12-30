// 캐릭터 스프라이트: 기사는 8방향(5방향을 그리고 나머지는 좌우 반전) × 대기/걷기/공격
// 몸 부위를 3D 좌표(지면 x,y + 높이 h)에 두고, 카메라에 가까운 부위부터 나중에 그리는 페이퍼돌 방식.
import { bake, sh, mix, type Art } from './art';

type G = CanvasRenderingContext2D;
const prj = (gx: number, gy: number, h: number): [number, number] => [gx, gy * .5 - h];
const circ = (g: G, x: number, y: number, r: number, f: string | CanvasGradient) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = f; g.fill(); };
const limb = (g: G, a: [number, number], b: [number, number], w: number, c: string, edge = 'rgba(0,0,0,.45)') => {
  g.strokeStyle = edge; g.lineWidth = w + 2; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
  g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
};

export interface KnightLook { armor: string; trim: string; weapon: string; wlen: number; glow: string | null; shield: boolean; cls?: 'knight' | 'archer' | 'mage' | 'lord' }
const CAPE: Record<string, [string, string]> = { knight: ['#2fae88', '#0e4f3e'], archer: ['#8ac04a', '#2e5a1c'], mage: ['#7a5ae0', '#24164e'], lord: ['#b0202a', '#4a0a10'] };
// pose: 'idle' | 'walk' | 'atk', t: 0..1
function drawKnight(g: G, dir: number, pose: string, t: number, L: KnightLook) {
  const a = dir * Math.PI / 4, fx = Math.cos(a), fy = Math.sin(a), rx = -fy, ry = fx; // 정면 f, 오른쪽 r (지면)
  const ph = pose === 'walk' ? t * Math.PI * 2 : 0, stride = pose === 'walk' ? 6 : 0;
  const bob = pose === 'walk' ? Math.abs(Math.sin(ph)) * 1.6 : pose === 'idle' ? Math.sin(t * Math.PI * 2) * .6 : 0;
  const lunge = pose === 'atk' ? Math.sin(Math.min(1, t * 1.3) * Math.PI) * 3 : 0;
  const ox = fx * lunge, oy = fy * lunge;
  const P = (gx: number, gy: number, h: number) => prj(gx + ox, gy + oy, h + bob);
  const ops: { d: number; f: () => void }[] = [];
  const add = (d: number, f: () => void) => ops.push({ d, f });
  const C = L.cls === 'lord' ? 'knight' : L.cls || 'knight', u0 = Math.hypot(fx, fy * .5) || 1, ux = fx / u0, uy = fy * .5 / u0;   // 화면상 정면 방향
  // 다리
  if (C !== 'mage') for (const s of [-1, 1]) {
    const sw = Math.sin(ph) * stride * s, lift = pose === 'walk' ? Math.max(0, Math.cos(ph) * s) * 3 : 0;
    const hip = P(rx * 3.5 * s, ry * 3.5 * s, 18), foot = prj(rx * 4 * s + fx * sw + ox, ry * 4 * s + fy * sw + oy, lift);
    add(ry * 3.5 * s + fy * sw - 1, () => { limb(g, hip, foot, 5, '#2b2630'); circ(g, foot[0] + fx * 1.5, foot[1] + fy * .7, 3, '#1b1820'); });
  }
  // 망토
  add(-fy * 7, () => {
    const sway = pose === 'walk' ? Math.sin(ph * 2) * 1.5 : 0;
    const s1 = P(rx * 7, ry * 7, 32), s2 = P(-rx * 7, -ry * 7, 32), b1 = P(rx * 9 - fx * (7 + sway), ry * 9 - fy * (7 + sway), 4), b2 = P(-rx * 9 - fx * (7 - sway), -ry * 9 - fy * (7 - sway), 4);
    g.beginPath(); g.moveTo(s1[0], s1[1]); g.lineTo(b1[0], b1[1]); g.quadraticCurveTo((b1[0] + b2[0]) / 2, (b1[1] + b2[1]) / 2 + 3, b2[0], b2[1]); g.lineTo(s2[0], s2[1]); g.closePath();
    const gr = g.createLinearGradient(Math.min(b1[0], b2[0]), 0, Math.max(b1[0], b2[0]), 0); gr.addColorStop(0, CAPE[C][0]); gr.addColorStop(1, CAPE[C][1]);
    g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1; g.stroke();
  });
  // 몸통
  add(0, () => {
    const tw = 7 + 4 * Math.abs(rx), hip = P(0, 0, 17), sh2 = P(0, 0, 33);
    if (C === 'mage') {   // 긴 로브 자락
      const sway = pose === 'walk' ? Math.sin(ph) * 2 : 0, ft = P(0, 0, 0);
      g.beginPath(); g.moveTo(hip[0] - tw, hip[1]); g.lineTo(ft[0] - tw - 4 + sway, ft[1] + 1); g.quadraticCurveTo(ft[0], ft[1] + 5, ft[0] + tw + 4 + sway, ft[1] + 1); g.lineTo(hip[0] + tw, hip[1]); g.closePath();
      const rg = g.createLinearGradient(hip[0] - tw, 0, hip[0] + tw, 0); rg.addColorStop(0, '#4a3a9a'); rg.addColorStop(.5, '#3a2a7a'); rg.addColorStop(1, '#1a1240');
      g.fillStyle = rg; g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1; g.stroke();
      g.strokeStyle = '#d9b45a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(ft[0] - tw - 3 + sway, ft[1]); g.quadraticCurveTo(ft[0], ft[1] + 4, ft[0] + tw + 3 + sway, ft[1]); g.stroke();
    }
    const x0 = hip[0] - tw, x1 = hip[0] + tw;
    const gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, sh(L.armor, .35)); gr.addColorStop(.5, L.armor); gr.addColorStop(1, sh(L.armor, -.45));
    g.beginPath(); g.moveTo(x0 + 1, hip[1]); g.lineTo(x0 - 1, sh2[1] + 3); g.quadraticCurveTo(hip[0], sh2[1] - 3, x1 + 1, sh2[1] + 3); g.lineTo(x1 - 1, hip[1]); g.quadraticCurveTo(hip[0], hip[1] + 3, x0 + 1, hip[1]); g.closePath();
    g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1; g.stroke();
    g.fillStyle = '#3a2618'; g.fillRect(x0, hip[1] - 3, tw * 2, 3); circ(g, hip[0] + fx * 3, hip[1] - 1.5, 1.6, L.trim);
    if (fy > -.3) { g.strokeStyle = L.trim; g.lineWidth = 1.2; g.beginPath(); g.moveTo(hip[0] + fx * 4, sh2[1] + 4); g.lineTo(hip[0] + fx * 4, hip[1] - 5); g.stroke(); }
    // 어깨 보호대
    for (const s of [-1, 1]) { const p = P(rx * 8 * s, ry * 8 * s, 31); g.beginPath(); g.ellipse(p[0], p[1], 4.5, 3.5, 0, 0, Math.PI * 2); g.fillStyle = sh(L.armor, .15); g.fill(); g.strokeStyle = 'rgba(0,0,0,.45)'; g.stroke(); }
  });
  // 공격 각도: 위(0) → 앞(π/2) → 앞아래
  const th = pose === 'atk' ? (t < .35 ? -.9 - t / .35 * .5 : -1.4 + (t - .35) / .65 * 3.4) : pose === 'walk' ? .5 + Math.sin(ph) * .15 : .45;
  const sword = () => {
    const sx = rx * 8, sy = ry * 8, reach = 9;
    const hand: [number, number, number] = [sx + fx * Math.sin(th) * reach, sy + fy * Math.sin(th) * reach, 30 + Math.cos(th) * reach - 8];
    const sp = P(sx, sy, 31), hp = P(hand[0], hand[1], hand[2]);
    limb(g, sp, hp, 4, sh(L.armor, -.1));
    const bl = L.wlen, tip = P(hand[0] + fx * Math.sin(th) * bl, hand[1] + fy * Math.sin(th) * bl, hand[2] + Math.cos(th) * bl);
    const gx = tip[0] - hp[0], gy = tip[1] - hp[1], gl = Math.hypot(gx, gy) || 1, nx = -gy / gl, ny = gx / gl;
    if (L.glow) { g.shadowColor = L.glow; g.shadowBlur = 10; }
    g.beginPath(); g.moveTo(hp[0] + nx * 1.8, hp[1] + ny * 1.8); g.lineTo(tip[0], tip[1]); g.lineTo(hp[0] - nx * 1.8, hp[1] - ny * 1.8); g.closePath();
    const bg = g.createLinearGradient(hp[0] + nx * 2, hp[1] + ny * 2, hp[0] - nx * 2, hp[1] - ny * 2); bg.addColorStop(0, '#ffffff'); bg.addColorStop(.5, L.weapon); bg.addColorStop(1, sh(L.weapon, -.5));
    g.fillStyle = bg; g.fill(); g.shadowBlur = 0; g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = .8; g.stroke();
    limb(g, [hp[0] + nx * 4.5, hp[1] + ny * 4.5], [hp[0] - nx * 4.5, hp[1] - ny * 4.5], 2.2, '#c9a24a', 'rgba(0,0,0,.5)');
    circ(g, hp[0], hp[1], 2.4, '#d8c0a0');
    if (pose === 'atk' && t > .35 && t < .8) { g.globalAlpha = .35; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(hp[0], hp[1], bl * .8, Math.atan2(gy, gx) - 1.1 * Math.sign(fx || 1), Math.atan2(gy, gx)); g.stroke(); g.globalAlpha = 1; }
  };
  // 활: 손에 세로로 쥐고, 공격 때 시위를 당긴다
  const bow = () => {
    const sp = P(rx * 7, ry * 7, 31), hp = P(rx * 7 + fx * 9, ry * 7 + fy * 9, 28);
    limb(g, sp, hp, 4, sh(L.armor, -.1));
    const pull = pose === 'atk' ? 2 + Math.sin(Math.min(1, t * 1.4) * Math.PI) * 7 : 1;
    const t1: [number, number] = [hp[0], hp[1] - 15], t2: [number, number] = [hp[0], hp[1] + 13], ss: [number, number] = [hp[0] - ux * pull, hp[1] - uy * pull + 1];
    if (L.glow) { g.shadowColor = L.glow; g.shadowBlur = 8; }
    g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 4.5; g.beginPath(); g.moveTo(t1[0], t1[1]); g.quadraticCurveTo(hp[0] + ux * 9, hp[1] + uy * 9 - 1, t2[0], t2[1]); g.stroke();
    g.strokeStyle = L.weapon; g.lineWidth = 2.6; g.stroke(); g.shadowBlur = 0;
    g.strokeStyle = 'rgba(255,255,240,.8)'; g.lineWidth = .8; g.beginPath(); g.moveTo(t1[0], t1[1]); g.lineTo(ss[0], ss[1]); g.lineTo(t2[0], t2[1]); g.stroke();
    if (pose === 'atk' ? t < .7 : pose === 'idle') { const tip: [number, number] = [ss[0] + ux * 18, ss[1] + uy * 18]; limb(g, ss, tip, 1.4, '#e8dcc0', 'rgba(0,0,0,.4)'); circ(g, tip[0], tip[1], 1.6, '#cfd8e0'); }
    circ(g, hp[0], hp[1], 2.4, '#f0d0b0');
  };
  // 지팡이: 끝의 보주가 무기 색으로 빛난다
  const staff = () => {
    const lift = pose === 'atk' ? Math.sin(Math.min(1, t * 1.3) * Math.PI) : 0;
    const sp = P(rx * 8, ry * 8, 31), hp = P(rx * 8 + fx * 5, ry * 8 + fy * 5, 24 + lift * 6);
    limb(g, sp, hp, 4, '#3a2a7a');
    const top: [number, number] = [hp[0] + ux * lift * 9, hp[1] - 26 + uy * lift * 6], bot: [number, number] = [hp[0] - ux * lift * 3, hp[1] + 16];
    limb(g, bot, top, 2.6, '#7a5232', 'rgba(0,0,0,.5)');
    g.shadowColor = L.glow || L.weapon; g.shadowBlur = 8 + lift * 12;
    const og = g.createRadialGradient(top[0] - 1, top[1] - 2, .5, top[0], top[1] - 1, 4.5); og.addColorStop(0, '#ffffff'); og.addColorStop(.5, L.weapon); og.addColorStop(1, sh(L.weapon, -.5));
    circ(g, top[0], top[1] - 1, 3.8 + lift, og); g.shadowBlur = 0;
    circ(g, hp[0], hp[1], 2.4, '#f0d0b0');
  };
  add(ry * 8 + fy * Math.sin(th) * 6 + .5 + (C === 'knight' ? 0 : fy * 4), C === 'archer' ? bow : C === 'mage' ? staff : sword);
  // 방패 팔
  add(-ry * 8 + fy * 5 + .4, () => {
    const s = P(-rx * 8, -ry * 8, 31), hnd = P(-rx * 8 + fx * 5, -ry * 8 + fy * 5, 22);
    limb(g, s, hnd, 4, sh(L.armor, -.1));
    if (!L.shield) { circ(g, hnd[0], hnd[1], 2.4, '#d8c0a0'); return; }
    const w = 4 + 5 * Math.abs(fy) + 2 * Math.abs(fx), front = fy > -.2 || -ry > .3;
    g.beginPath(); g.moveTo(hnd[0] - w, hnd[1] - 8); g.lineTo(hnd[0] + w, hnd[1] - 8); g.lineTo(hnd[0] + w * .9, hnd[1] + 2); g.lineTo(hnd[0], hnd[1] + 9); g.lineTo(hnd[0] - w * .9, hnd[1] + 2); g.closePath();
    const sg = g.createLinearGradient(hnd[0] - w, hnd[1] - 8, hnd[0] + w, hnd[1] + 8); sg.addColorStop(0, front ? '#3fb892' : '#5a4630'); sg.addColorStop(1, front ? '#145c49' : '#2f2418');
    g.fillStyle = sg; g.fill(); g.strokeStyle = '#c9a24a'; g.lineWidth = 1.4; g.stroke();
    if (front && w > 6) { g.strokeStyle = '#e8d08a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(hnd[0], hnd[1] - 6); g.lineTo(hnd[0], hnd[1] + 5); g.moveTo(hnd[0] - w * .5, hnd[1] - 2); g.lineTo(hnd[0] + w * .5, hnd[1] - 2); g.stroke(); }
  });
  // 머리·투구
  add(.2, () => {
    const hd = P(0, 0, 40);
    if (C !== 'knight') {
      const face = fy > -.35;
      if (C === 'archer') {   // 뾰족한 귀와 두건
        for (const s of [-1, 1]) { const e = P(rx * 6 * s, ry * 6 * s, 41); g.beginPath(); g.moveTo(e[0], e[1] - 1); g.lineTo(e[0] + rx * s * 6 - fx * 2, e[1] - 5); g.lineTo(e[0], e[1] + 2); g.fillStyle = '#f0c8a0'; g.fill(); }
      }
      circ(g, hd[0], hd[1], 7, face ? '#f0d0b0' : (C === 'archer' ? '#2e5a1c' : '#c8c0b8')); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1; g.stroke();
      if (face) { const ex = hd[0] + fx * 3.5; circ(g, ex - 2.2, hd[1], 1, '#2a1a10'); circ(g, ex + 2.2, hd[1], 1, '#2a1a10'); }
      if (C === 'archer') {
        g.beginPath(); g.arc(hd[0], hd[1] - .5, 8, Math.PI * 1.02, Math.PI * 1.98); const bk = P(-fx * 6, -fy * 6, 34); g.quadraticCurveTo(hd[0] + 9, hd[1] + 6, bk[0], bk[1]); g.quadraticCurveTo(hd[0] - 9, hd[1] + 6, hd[0] - 8, hd[1] - 1);
        g.fillStyle = face ? '#3f7a2a' : '#2e5a1c'; g.fill(); g.strokeStyle = 'rgba(0,0,0,.45)'; g.stroke();
        if (face) { g.strokeStyle = '#c8a04a'; g.lineWidth = 1.2; g.beginPath(); g.arc(hd[0], hd[1] - .5, 8, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
      } else {   // 마법사 모자와 수염
        if (face) { g.fillStyle = '#e8e2d6'; g.beginPath(); g.moveTo(hd[0] + fx * 3 - 4.5, hd[1] + 2.5); g.quadraticCurveTo(hd[0] + fx * 3, hd[1] + 12, hd[0] + fx * 3 + 4.5, hd[1] + 2.5); g.fill(); }
        g.beginPath(); g.ellipse(hd[0], hd[1] - 5, 12, 3.6, 0, 0, Math.PI * 2); g.fillStyle = '#2a1e5e'; g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.stroke();
        const tip = P(-fx * 5, -fy * 5, 66);
        g.beginPath(); g.moveTo(hd[0] - 7.5, hd[1] - 6); g.quadraticCurveTo(hd[0] - 3, hd[1] - 18, tip[0], tip[1]); g.quadraticCurveTo(hd[0] + 3, hd[1] - 16, hd[0] + 7.5, hd[1] - 6); g.closePath();
        const hg = g.createLinearGradient(hd[0] - 8, 0, hd[0] + 8, 0); hg.addColorStop(0, '#5a4ab0'); hg.addColorStop(1, '#22184e'); g.fillStyle = hg; g.fill(); g.stroke();
        g.fillStyle = '#d9b45a'; g.fillRect(hd[0] - 7, hd[1] - 9, 14, 2.4);
      }
      return;
    }
    const hg = g.createRadialGradient(hd[0] - 3, hd[1] - 4, 1, hd[0], hd[1], 9); hg.addColorStop(0, '#f4f6fa'); hg.addColorStop(.5, '#a9aebb'); hg.addColorStop(1, '#4a4e5a');
    circ(g, hd[0], hd[1], 7.5, hg); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1; g.stroke();
    // 깃털 장식(뒤로 휘날림)
    const pl = P(-fx * 7, -fy * 7, 47);
    g.strokeStyle = '#2fd1a0'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(hd[0], hd[1] - 7); g.quadraticCurveTo(hd[0] - fx * 2, hd[1] - 12, pl[0], pl[1] + 2); g.stroke();
    if (fy > -.35) {
      const vx = hd[0] + fx * 4, vw = 2.5 + 3.5 * Math.max(0, fy) + Math.abs(fx) * 1;
      g.fillStyle = '#16131a'; g.fillRect(vx - vw, hd[1] - 1.5, vw * 2, 2.6); g.fillStyle = 'rgba(127,255,212,.7)'; g.fillRect(vx - vw * .6, hd[1] - .8, vw * .5, 1); g.fillRect(vx + vw * .1, hd[1] - .8, vw * .5, 1);
    }
  });
  ops.sort((A, B) => A.d - B.d).forEach(o => o.f());
}

// 직업 선택 화면용 초상(남동쪽을 보는 대기 자세)
const PORT = import.meta.glob('../assets/portrait/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export function portrait(cls: 'knight' | 'archer' | 'mage' | 'lord', look: string = cls) {
  const u = PORT[`../assets/portrait/${look}.webp`] ?? PORT[`../assets/portrait/${cls}.webp`]; if (u) return u;   // 렌더 초상(tools/art/packportrait.sh), 없으면 코드 그림
  const c = document.createElement('canvas'); c.width = 180; c.height = 200; const g = c.getContext('2d')!;
  g.scale(2, 2); g.translate(45, 86);
  const L: KnightLook = cls === 'knight' || cls === 'lord' ? { armor: '#a7764a', trim: '#e8c15a', weapon: '#cfdbe6', wlen: 24, glow: null, shield: true, cls }
    : cls === 'archer' ? { armor: '#7a8a4a', trim: '#e8c15a', weapon: '#b88a4a', wlen: 24, glow: null, shield: false, cls }
      : { armor: '#5a4ab0', trim: '#e8c15a', weapon: '#9fd8ff', wlen: 24, glow: null, shield: false, cls };
  drawKnight(g, 1, 'idle', 0, L); return c.toDataURL();
}
export const KDIRS = [0, 1, 2, 6, 7]; // 동, 남동, 남, 북, 북동 — 나머지는 반전
export const mirrorOf = (d: number) => ({ 3: 1, 4: 0, 5: 7 } as Record<number, number>)[d];
export interface KnightSet { idle: Art[][]; walk: Art[][]; atk: Art[][] }
export function bakeKnight(L: KnightLook): KnightSet {
  const set: KnightSet = { idle: [], walk: [], atk: [] };
  for (const d of KDIRS) {
    set.idle[d] = [0, 1, 2, 3].map(i => bake(90, 100, 45, 84, g => drawKnight(g, d, 'idle', i / 4, L)));
    set.walk[d] = Array.from({ length: 8 }, (_, i) => bake(90, 100, 45, 84, g => drawKnight(g, d, 'walk', i / 8, L)));
    set.atk[d] = Array.from({ length: 6 }, (_, i) => bake(90, 100, 45, 84, g => drawKnight(g, d, 'atk', i / 5, L)));
  }
  return set;
}

/* ---------------- 상인 NPC ---------------- */
export const merchant = () => bake(70, 90, 35, 78, g => {
  const rg = g.createLinearGradient(-14, 0, 14, 0); rg.addColorStop(0, '#9a5ab0'); rg.addColorStop(1, '#3e1f52');
  g.beginPath(); g.moveTo(-14, 0); g.quadraticCurveTo(-12, -20, -8, -34); g.lineTo(8, -34); g.quadraticCurveTo(12, -20, 14, 0); g.quadraticCurveTo(0, 4, -14, 0); g.fillStyle = rg; g.fill();
  g.strokeStyle = '#e8c15a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -32); g.lineTo(0, 1); g.stroke();
  g.fillStyle = '#6b4a2a'; g.fillRect(-10, -20, 20, 3);
  circ(g, 0, -40, 7, '#e0b48c'); circ(g, 2, -41, 1, '#2a1a10'); circ(g, -2, -41, 1, '#2a1a10');
  g.fillStyle = '#e8e2d6'; g.beginPath(); g.moveTo(-5, -37); g.quadraticCurveTo(0, -28, 5, -37); g.fill();
  g.beginPath(); g.moveTo(-11, -42); g.lineTo(0, -60); g.lineTo(11, -42); g.quadraticCurveTo(0, -46, -11, -42); g.fillStyle = '#4a2a56'; g.fill();
  g.fillStyle = '#3a2a20'; g.fillRect(14, -48, 2.5, 48);
});

/* ---------------- 몬스터 ---------------- */
// 프레임 0~3: 이동/대기, 4~5: 공격. 오른쪽(화면)을 바라보는 기준으로 그림.
function monster(g: G, key: string, col: string, fr: number) {
  const ph = (fr % 4) / 4 * Math.PI * 2, atk = fr >= 4 ? (fr === 4 ? .5 : 1) : 0, mv = Math.sin(ph);
  const glossy = (x: number, y: number, r: number, c: string) => { const gr = g.createRadialGradient(x - r * .4, y - r * .45, r * .1, x, y, r * 1.1); gr.addColorStop(0, sh(c, .45)); gr.addColorStop(.5, c); gr.addColorStop(1, sh(c, -.5)); return gr; };
  const edge = () => { g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1; g.stroke(); };
  const E = (x: number, y: number, rx: number, ry: number, f: string | CanvasGradient, ln = true) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = f; g.fill(); if (ln) edge(); };
  const tri = (pts: number[], f: string | CanvasGradient) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fillStyle = f; g.fill(); edge(); };
  g.translate(atk * 6, 0);
  // 지하 몬스터는 기존 몸체를 바탕으로 장식을 덧그린다
  const base = key === 'ghoul' || key === 'leech' ? 'gob' : key === 'dknight' || key === 'drown' || key === 'golem' ? 'skel' : key === 'lich' || key === 'priest' || key === 'queen' ? 'wraith' : key;   // 2장 몬스터는 시트 실패 시 비슷한 몸으로
  switch (base) {
    case 'jelly': {
      const q = 1 + Math.sin(ph) * .1 - atk * .15;
      g.globalAlpha = .9; E(0, -12 / q, 15 * q, 12 / q, glossy(0, -12, 15, col)); g.globalAlpha = 1;
      for (let i = 0; i < 3; i++) circ(g, -5 + i * 5, -8 - i * 2, 1.6, 'rgba(230,255,200,.5)');
      E(-5, -19 / q, 5, 3, 'rgba(255,255,255,.65)', false); circ(g, 4, -13, 2.2, '#102010'); circ(g, 10, -13, 2.2, '#102010'); circ(g, 4.6, -13.8, .8, '#fff'); circ(g, 10.6, -13.8, .8, '#fff');
      break;
    }
    case 'rat': {
      g.strokeStyle = '#c9a0a0'; g.lineWidth = 2; g.beginPath(); g.moveTo(-12, -6); g.quadraticCurveTo(-24, -14 + mv * 3, -28, -4); g.stroke();
      for (const lx of [-6, 6]) { g.strokeStyle = '#4a3828'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(lx, -4); g.lineTo(lx + mv * 2, 0); g.stroke(); }
      E(0, -8, 13, 7.5, glossy(0, -8, 13, col)); E(11, -11, 7, 6, glossy(11, -11, 7, col)); tri([15, -13, 22, -9, 15, -7], sh(col, -.1));
      E(8, -17, 3.5, 4, '#d9a0a0'); circ(g, 14, -12, 1.6, '#000'); circ(g, 22, -9, 1.3, '#f2a0a0');
      break;
    }
    case 'wolf': {
      g.strokeStyle = sh(col, -.2); g.lineWidth = 6; g.beginPath(); g.moveTo(-14, -16); g.quadraticCurveTo(-24, -22 + mv * 3, -28, -14); g.stroke();
      for (const [lx, s] of [[-10, 1], [-4, -1], [8, 1], [13, -1]] as [number, number][]) { g.strokeStyle = sh(col, -.35); g.lineWidth = 4; g.beginPath(); g.moveTo(lx, -10); g.lineTo(lx + mv * 4 * s, 0); g.stroke(); }
      E(0, -15, 17, 9, glossy(-2, -15, 17, col)); E(-2, -11, 11, 4, sh(col, .3), false);
      const hx2 = 16 - atk * 2, hy = -21 + atk * 3; E(hx2, hy, 8, 7, glossy(hx2, hy, 8, col)); tri([hx2 + 4, hy - 3, hx2 + 15, hy + 1, hx2 + 4, hy + 5], sh(col, .1));
      tri([hx2 - 4, hy - 5, hx2 - 1, hy - 14, hx2 + 2, hy - 5], sh(col, -.2)); circ(g, hx2 + 3, hy - 2, 1.8, '#ffd84a');
      if (atk) { g.fillStyle = '#fff'; g.fillRect(hx2 + 8, hy + 2, 1.5, 3); g.fillRect(hx2 + 11, hy + 2, 1.5, 3); }
      break;
    }
    case 'gob': case 'skel': case 'imp': {
      const sk = base === 'skel', im = base === 'imp', bc = sk ? '#d9d3c2' : col;
      if (im) { const w = Math.sin(ph * 2) * 6; tri([-2, -24, -24, -38 + w, -10, -14], '#6a1f0c'); tri([0, -24, -16, -42 + w, -4, -16], '#9a3a18'); }
      for (const s of [-1, 1]) { g.strokeStyle = sk ? '#bdb5a2' : '#3a2e1e'; g.lineWidth = sk ? 2.5 : 4; g.beginPath(); g.moveTo(s * 3, -12); g.lineTo(s * 3 + mv * 3 * s, 0); g.stroke(); }
      g.beginPath(); g.moveTo(-7, -11); g.lineTo(-6, -26); g.quadraticCurveTo(0, -29, 6, -26); g.lineTo(7, -11); g.closePath(); g.fillStyle = sk ? '#2a2620' : glossy(0, -18, 10, bc); g.fill(); edge();
      if (sk) { g.strokeStyle = '#d9d3c2'; g.lineWidth = 1.6; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-5, -24 + i * 3.5); g.quadraticCurveTo(0, -22 + i * 3.5, 5, -24 + i * 3.5); g.stroke(); } g.beginPath(); g.moveTo(0, -26); g.lineTo(0, -11); g.stroke(); }
      else { g.fillStyle = '#4a3420'; g.fillRect(-7, -14, 14, 3); }
      const hy = -33; E(1, hy, 7.5, 7, glossy(1, hy, 7.5, bc));
      if (base === 'gob') { tri([-5, hy - 2, -16, hy - 6, -5, hy + 3], bc); tri([6, hy - 2, 15, hy - 7, 6, hy + 3], bc); circ(g, 4, hy - 1, 1.7, '#ff3a2a'); g.fillStyle = '#f2ead0'; g.fillRect(3, hy + 3, 1.4, 2); g.fillRect(6, hy + 3, 1.4, 2); }
      if (sk) { circ(g, -1, hy - 1, 2.2, '#111'); circ(g, 4, hy - 1, 2.2, '#111'); circ(g, 4, hy - 1, .8, '#7fd0ff'); g.fillStyle = '#111'; g.fillRect(-1, hy + 3, 6, 1.3); }
      if (im) { tri([-3, hy - 5, -6, hy - 15, 1, hy - 6], '#2a0e06'); tri([4, hy - 5, 7, hy - 15, 1, hy - 6], '#2a0e06'); circ(g, 4, hy - 1, 1.7, '#fff27a'); g.strokeStyle = '#c2401a'; g.lineWidth = 2; g.beginPath(); g.moveTo(-6, -14); g.quadraticCurveTo(-18, -8 + mv * 3, -14, -2); g.stroke(); }
      // 무기 팔
      const ang = atk ? -.6 + atk * 2.2 : -.5 + mv * .1;
      g.save(); g.translate(7, -22); g.rotate(ang);
      g.strokeStyle = sk ? '#bdb5a2' : bc; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 7); g.stroke();
      if (base === 'gob') { g.fillStyle = '#6b4a2a'; g.beginPath(); g.moveTo(-2, 7); g.lineTo(-4, -16); g.quadraticCurveTo(0, -22, 4, -16); g.lineTo(2, 7); g.fill(); edge(); }
      if (sk) { g.fillStyle = '#9a8d78'; g.fillRect(-1.5, -22, 3, 28); g.fillStyle = '#5a4a32'; g.fillRect(-5, 5, 10, 2.5); }
      if (im) { circ(g, 0, 7, 4, 'rgba(255,140,40,.9)'); circ(g, 0, 7, 2, '#fff2b0'); }
      g.restore();
      if (sk) { g.beginPath(); g.ellipse(-8, -19, 5, 7, 0, 0, Math.PI * 2); g.fillStyle = '#5a5248'; g.fill(); edge(); circ(g, -8, -19, 1.6, '#9a8d78'); }
      break;
    }
    case 'wraith': {
      const f = Math.sin(ph) * 3 - 8;
      g.globalAlpha = .88; g.beginPath(); g.moveTo(-14, f + 2);
      for (let i = 0; i <= 6; i++) g.lineTo(-14 + i * 28 / 6, f + (i % 2 ? -5 : 4) + Math.sin(ph + i) * 2);
      g.lineTo(10, f - 26); g.quadraticCurveTo(2, f - 46, -10, f - 26); g.closePath();
      const gr = g.createLinearGradient(0, f - 46, 0, f + 4); gr.addColorStop(0, sh(col, .2)); gr.addColorStop(.7, mix(col, '#1a1f3a', .55)); gr.addColorStop(1, 'rgba(30,40,80,0)');
      g.fillStyle = gr; g.fill(); g.globalAlpha = 1;
      E(1, f - 30, 7, 8, '#0d1020', false); circ(g, -1, f - 31, 1.9, '#aaffff'); circ(g, 4, f - 31, 1.9, '#aaffff');
      g.strokeStyle = sh(col, -.1); g.lineWidth = 3; g.beginPath(); g.moveTo(6, f - 20); g.quadraticCurveTo(16 + atk * 8, f - 18, 18 + atk * 10, f - 10); g.stroke();
      break;
    }
    case 'wyrm': {
      const w = Math.sin(ph) * 12;
      tri([-8, -60, -76, -104 + w, -60, -64 + w * .5, -78, -54 + w * .3, -34, -30], '#4a1410');
      g.strokeStyle = sh(col, -.2); g.lineWidth = 15; g.beginPath(); g.moveTo(-28, -30); g.quadraticCurveTo(-62, -12 + mv * 3, -76, -36); g.stroke();
      tri([-78, -36, -92, -44, -82, -26], '#3a1210');
      for (const lx of [-14, 14]) { g.strokeStyle = '#2a0e0a'; g.lineWidth = 8; g.beginPath(); g.moveTo(lx, -24); g.lineTo(lx + mv * 3, 0); g.stroke(); }
      E(0, -34, 36, 22, glossy(-6, -38, 36, col)); E(4, -24, 22, 9, mix(col, '#f0a070', .6), false);
      g.strokeStyle = col; g.lineWidth = 13; g.beginPath(); g.moveTo(20, -46); g.quadraticCurveTo(34, -70 + atk * 10, 48 + atk * 8, -66 + atk * 14); g.stroke();
      const hx2 = 54 + atk * 8, hy = -66 + atk * 14; E(hx2, hy, 17, 10, glossy(hx2, hy, 17, col));
      tri([hx2 + 8, hy - 2, hx2 + 26, hy + 3, hx2 + 8, hy + 7], sh(col, -.15));
      tri([hx2 - 8, hy - 7, hx2 - 18, hy - 28, hx2 - 1, hy - 8], '#2a0c08'); tri([hx2, hy - 8, hx2 - 2, hy - 30, hx2 + 8, hy - 7], '#2a0c08');
      circ(g, hx2 + 6, hy - 3, 3, '#ffe066'); if (atk) circ(g, hx2 + 24, hy + 3, 6, 'rgba(255,140,40,.8)');
      tri([-4, -58, -50, -112 + w, -18, -40], '#7a2a1e');
      g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(-4, -58); g.lineTo(-4 - i * 14, -58 - i * 13 + w * i / 4); g.stroke(); }
      break;
    }
  }
  if (key === 'dknight') {   // 보라 겉옷과 투구
    g.beginPath(); g.moveTo(-7.5, -11); g.lineTo(-6.5, -26); g.quadraticCurveTo(0, -29, 6.5, -26); g.lineTo(7.5, -11); g.closePath(); g.fillStyle = 'rgba(80,60,120,.92)'; g.fill(); edge();
    g.strokeStyle = '#d9b45a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -26); g.lineTo(0, -12); g.stroke();
    g.beginPath(); g.arc(1, -34, 8, Math.PI, 0); g.lineTo(9, -31); g.lineTo(-7, -31); g.closePath(); g.fillStyle = '#3a3448'; g.fill(); edge();
    g.strokeStyle = '#9a6aff'; g.lineWidth = 3; g.beginPath(); g.moveTo(1, -42); g.quadraticCurveTo(-6, -48, -12, -42); g.stroke();
  }
  if (key === 'lich') {   // 금관과 보랏빛 눈
    const f = Math.sin(ph) * 3 - 8, cy = f - 38;
    g.beginPath(); g.moveTo(-6, cy + 2); g.lineTo(-6, cy - 4); g.lineTo(-3, cy - 1); g.lineTo(1, cy - 7); g.lineTo(5, cy - 1); g.lineTo(8, cy - 4); g.lineTo(8, cy + 2); g.closePath(); g.fillStyle = '#e8c15a'; g.fill(); edge();
    circ(g, 1, cy - 1, 1.3, '#ff4a8a'); circ(g, -1, f - 31, 2.2, '#e0a8ff'); circ(g, 4, f - 31, 2.2, '#e0a8ff');
  }
}
export function bakeMonster(key: string, col: string, size: number): Art[] {
  const sc = key === 'wyrm' ? 1 : key === 'lich' ? 2.1 : 1.25, w = key === 'wyrm' ? 220 : 80, h = key === 'wyrm' ? 170 : 80;
  void size;
  return Array.from({ length: 6 }, (_, i) => bake(w * sc, h * sc, w * sc / 2 - (key === 'wyrm' ? 10 : 0), h * sc - 14, g => { g.scale(sc, sc); monster(g, key, col, i); }));
}
