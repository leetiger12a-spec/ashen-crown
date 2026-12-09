// 지면 굽기: 화면 공간 512px 청크마다 픽셀 단위로 지형색을 계산한다.
// 경계는 노이즈로 흔들어 자연스럽게 섞고, 저주파 노이즈로 언덕 음영을 넣는다.
import { STYLE } from './style';
import { Texture, CanvasSource } from 'pixi.js';
import { map, W, H, zoneAt, Tl } from '../world/map';

export const CH = 512;

// Blender 땅 질감(tools/art/groundtex.py, 한 장 = 8x8칸). 있으면 풀·모래·흙에 사진풍 질감, 없으면 기존 계산색
const TXN = 512, GTX: Record<number, { d: Uint8ClampedArray; m: number[] }> = {};
export async function loadGroundTex() {
  const urls = import.meta.glob('../assets/ground/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
  const use: Record<string, number[]> = { grass: [0, 4], sand: [1], dirt: [7], water: [2] };
  await Promise.all(Object.entries(urls).map(async ([p, u]) => {
    const ks = use[p.slice(p.lastIndexOf('/') + 1, -5)]; if (!ks) return;
    const img = new Image(); img.src = u; await img.decode();
    const c = document.createElement('canvas'); c.width = c.height = TXN; const g = c.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(img, 0, 0, TXN, TXN); const d = g.getImageData(0, 0, TXN, TXN).data, m = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) { m[0] += d[i]; m[1] += d[i + 1]; m[2] += d[i + 2]; }
    for (let j = 0; j < 3; j++) m[j] /= d.length / 4;
    for (const k of ks) GTX[k] = { d, m };
  })).catch(e => console.warn('땅 질감 실패, 계산색 사용:', e));
}
export const CX0 = -12, CX1 = 4, CY0 = 0, CY1 = 9; // 청크 범위(지하·2장 포함, H 180: x−y 최소 −180 → −5760px)

// 256x256 부드러운 노이즈 표(쌍선형 보간)
const NS = 256, NT = new Float32Array(NS * NS);
{
  let s = 1234567; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const raw = new Float32Array(NS * NS); for (let i = 0; i < raw.length; i++) raw[i] = r();
  for (let y = 0; y < NS; y++) for (let x = 0; x < NS; x++) {
    let a = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) a += raw[((y + dy + NS) % NS) * NS + (x + dx + NS) % NS];
    NT[y * NS + x] = a / 9;
  }
  let mn = 1, mx = 0; for (const v of NT) { mn = Math.min(mn, v); mx = Math.max(mx, v); }
  for (let i = 0; i < NT.length; i++) NT[i] = (NT[i] - mn) / (mx - mn);
}
const N = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi;
  const x0 = xi & 255, y0 = yi & 255, x1 = (x0 + 1) & 255, y1 = (y0 + 1) & 255;
  const a = NT[y0 * NS + x0], b = NT[y0 * NS + x1], c = NT[y1 * NS + x0], d = NT[y1 * NS + x1];
  const U = u * u * (3 - 2 * u), V = v * v * (3 - 2 * v);
  return a + (b - a) * U + (c - a) * V + (a - b - c + d) * U * V;
};

// 지면 종류: 0 풀 1 흙길 2 물 3 마을석 4 숲바닥 5 재 6 폐허석 7 마른풀 8 지하 판석 255 빈 암흑
const GT = new Uint8Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const t = map[y * W + x], z = zoneAt(x, y);
  let k = 0;
  if (t === Tl.PA) k = 1; else if (t === Tl.WA) k = 2;
  else if (t === Tl.ST || t === Tl.FO || t === Tl.HS) k = z === 0 ? 3 : 6;
  else if (t === Tl.WL) k = z === 0 ? 3 : 6;
  else if (t === Tl.DK) k = 4; else if (t === Tl.AS || t === Tl.RK) k = 5;
  else if (t === Tl.TR) k = z >= 2 ? 4 : 0;
  else if (t === Tl.G) k = z === 3 ? 7 : 0;
  else if (t === Tl.DF || t === Tl.DW) k = 8; else if (t === Tl.VD) k = 255;
  GT[y * W + x] = k;
}
const gt = (x: number, y: number) => { const xi = Math.min(W - 1, Math.max(0, Math.floor(x))), yi = Math.min(H - 1, Math.max(0, Math.floor(y))); return GT[yi * W + xi]; };
// 부드러운 판정: 주변 4칸 중심의 쌍선형 가중치가 가장 큰 지형 → 대각선 경계가 계단 대신 매끈한 선
const gts = (x: number, y: number) => {
  const X = x - .5, Y = y - .5, x0 = Math.floor(X), y0 = Math.floor(Y), fx = X - x0, fy = Y - y0;
  const k0 = gt(x0 + .5, y0 + .5), k1 = gt(x0 + 1.5, y0 + .5), k2 = gt(x0 + .5, y0 + 1.5), k3 = gt(x0 + 1.5, y0 + 1.5);
  const w0 = (1 - fx) * (1 - fy), w1 = fx * (1 - fy), w2 = (1 - fx) * fy, w3 = fx * fy;
  let best = k0, bw = -1;
  for (const k of [k0, k1, k2, k3]) { const w = (k === k0 ? w0 : 0) + (k === k1 ? w1 : 0) + (k === k2 ? w2 : 0) + (k === k3 ? w3 : 0); if (w > bw) { bw = w; best = k; } }
  return best;
};
const hsh = (x: number, y: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

const PAL = STYLE.pal;

// 한 번에 굽기(로딩·시험용). 게임 중에는 bakeChunkGen 을 프레임마다 조금씩 진행(한 줄마다 멈춤)
export function bakeChunk(cx: number, cy: number): Texture | null {
  const it = bakeChunkGen(cx, cy); let r = it.next(); while (!r.done) r = it.next(); return r.value;
}
export function* bakeChunkGen(cx: number, cy: number): Generator<void, Texture | null> {
  const c = document.createElement('canvas'); c.width = CH; c.height = CH;
  const g = c.getContext('2d')!, img = g.createImageData(CH, CH), d = img.data;
  let any = false; const kk = new Uint8Array(CH * CH).fill(255);   // 픽셀별 지형(경계 섞기용)
  for (let py = 0; py < CH; py++) {
    const sy = cy * CH + py;
    for (let px = 0; px < CH; px++) {
      const sx = cx * CH + px, tx = sx / 64 + sy / 32, ty = sy / 32 - sx / 64, o = (py * CH + px) * 4;
      if (tx < 0 || ty < 0 || tx >= W || ty >= H) continue;
      const jx = tx + (N(tx * 1.3, ty * 1.3) - .5) * .8 + (N(tx * .4 + 13, ty * .4) - .5) * 2.4, jy = ty + (N(tx * 1.3 + 77, ty * 1.3 + 31) - .5) * .8 + (N(tx * .4 + 51, ty * .4 + 7) - .5) * 2.4;
      let k = gts(jx, jy);
      if (k === 0 || k === 4 || k === 7) {   // 물가 풀밭은 모래 해변으로 (그림만, 이동 판정은 그대로)
        const sr = 1.1 + N(tx * .7 + 21, ty * .7) * 1.4;
        for (let a = 0; a < 8; a++) if (gt(jx + Math.cos(a * .785) * sr, jy + Math.sin(a * .785) * sr) === 2) { k = 1; break; }
      }
      if (k === 255) continue;
      any = true; kk[py * CH + px] = k;
      // 언덕 음영(왼쪽 위 광원)
      const hA = N(tx * .35, ty * .35), hB = N(tx * .35 + .12, ty * .35 + .12);
      let L = 1 + (hA - hB) * 2.2 + (N(tx * .18 + 9, ty * .18) - .5) * .18;
      const fine = N(tx * 7, ty * 7), grain = hsh(sx, sy) - .5;
      let r = 0, gg = 0, b = 0;
      if (k === 2) {
        // 물가 거리: 두 반지름 원 위 12점의 땅 비율(부드러운 지형 판정 gts) → 계단 없는 얕은 물 띠
        let land = 0; for (let a = 0; a < 12; a++) { const rr = a < 6 ? STYLE.water.shoreR[0] : STYLE.water.shoreR[1], an = a * 1.047 + (a < 6 ? 0 : .52); if (gts(jx + Math.cos(an) * rr, jy + Math.sin(an) * rr) !== 2) land += a < 6 ? 1 : .5; }
        land = Math.min(4, land * 4 / 6);
        const deep = 1 - land / 4, caus = Math.abs(N(tx * 3.2, ty * 3.2) - N(tx * 3.2 + 40, ty * 3.2 + 40));
        // 깊이에 따라 짙은 청록 → 얕은 물빛, 잔물결은 은은하게, 물가엔 거품 띠
        // 깊은 남색 → 얕은 물빛. 잔물결은 가늘고 촘촘한 밝은 결, 물가엔 거품·자갈 띠
        const rip = N(tx * 5, ty * 9) - .5, fr = N(tx * 16 + 3, ty * 30) , fr2 = N(tx * 23 + 9, ty * 41 + 5);
        { const Wt = STYLE.water; r = Wt.deep[0] + (1 - deep) * Wt.shallowAdd[0] + rip * Wt.ripple[0]; gg = Wt.deep[1] + (1 - deep) * Wt.shallowAdd[1] + rip * Wt.ripple[1]; b = Wt.deep[2] + (1 - deep) * Wt.shallowAdd[2] + rip * Wt.ripple[2]; }
        const WT = GTX[2];
        if (WT) {   // Blender 물결 질감의 밝기 차이를 키워 곱함 (두 벌 섞어 반복 숨김)
          const ia = ((((ty * 64) | 0) & 511) * TXN + (((tx * 64) | 0) & 511)) * 4, ib = ((((ty * 64 + 300) | 0) & 511) * TXN + (((4000 - tx * 64) | 0) & 511)) * 4;
          let w = (N(tx * .13 + 7, ty * .13 + 3) - .35) * 3.3; w = w < 0 ? 0 : w > 1 ? 1 : w;
          const lum = ((WT.d[ia] + WT.d[ia + 1] + WT.d[ia + 2]) * (1 - w) + (WT.d[ib] + WT.d[ib + 1] + WT.d[ib + 2]) * w) / (WT.m[0] + WT.m[1] + WT.m[2]);
          const f = 1 + (lum - 1) * STYLE.water.waveGain; r *= f; gg *= f; b *= f;   // 물결 골이 짙게 파이지 않게
        } else { const glint = Math.max(0, fr - .62) * 2.6 + Math.max(0, fr2 - .68) * 2.2; r += glint * 70; gg += glint * 85; b += glint * 90; }
        if (caus < .02) { r += 10; gg += 16; b += 18; }
        if (land > 0 && deep < .6) {
          const f = (land / 4) * STYLE.water.shoreMix, pb = hsh(sx >> 1, sy >> 1);
          r = r * (1 - f) + 128 * f; gg = gg * (1 - f) + 132 * f; b = b * (1 - f) + 120 * f;
          if (pb > .8) { r += 40; gg += 38; b += 30; } else if (pb < .14) { r -= 20; gg -= 20; b -= 16; }   // 물가 자갈
        }
        if (land > 2 && N(tx * 6, ty * 6) > .62) { r += 16; gg += 18; b += 16; }   // 거품
        L = 1;
      } else if (k === 3 || k === 6 || k === 8) {
        const sc = k === 3 ? 3 : k === 8 ? 1.25 : 1.6; let u = tx * sc, v = ty * sc; if (Math.floor(v) % 2) u += .5;
        const fu = u - Math.floor(u), fv = v - Math.floor(v), e = Math.min(fu, 1 - fu, fv, 1 - fv), hv = hsh(Math.floor(u) * 7, Math.floor(v) * 13);
        const base = k === 3 ? STYLE.stone.town : k === 8 ? STYLE.stone.under : STYLE.stone.ruin;
        const tone = .85 + hv * .3;
        r = base[0] * tone; gg = base[1] * tone; b = base[2] * tone;
        if (fu < .14 || fv < .14) { r += 18; gg += 18; b += 16; } else if (fu > .86 || fv > .86) { r -= 22; gg -= 22; b -= 20; }
        if (e < .06) { r = 52; gg = 48; b = 44; }
        if (k === 6) {
          const moss = N(tx * 1.6 + 5, ty * 1.6);
          if (moss > .58) { const f = Math.min(1, (moss - .58) * 4); r = r * (1 - f) + 70 * f; gg = gg * (1 - f) + 100 * f; b = b * (1 - f) + 50 * f; }
          if (Math.abs(N(tx * 2.5, ty * 2.5) - .5) < .012) { r *= .55; gg *= .55; b *= .55; }
        }
        // 이웃이 풀이면 이음새에 풀이 자람
        if (gt(jx + .3, jy) === 0 || gt(jx, jy + .3) === 0) { if (fine > .62) { r = 80; gg = 120; b = 54; } }
        if (k === 8) { if (Math.abs(N(tx * 2.2, ty * 2.2) - .5) < .014) { r *= .5; gg *= .5; b *= .55; } const blood = N(tx * .9 + 50, ty * .9); if (blood > .8) { r += 14; gg -= 6; b -= 4; } }
      } else {
        let p = PAL[k]; const m = N(tx * .5 + 3, ty * .5);
        if (k === 0 || k === 4) {   // 풀밭↔숲 바닥: 주변 판정 비율로 색을 섞어 톱니 경계 없앰
          let f = 0; for (let a = 0; a < 8; a++) if (gts(jx + Math.cos(a * .785) * .45, jy + Math.sin(a * .785) * .45) === 4) f++;
          f = (f + (k === 4 ? 8 : 0)) / 16; const A = PAL[0], B = PAL[4];
          p = [[A[0][0] + (B[0][0] - A[0][0]) * f, A[0][1] + (B[0][1] - A[0][1]) * f, A[0][2] + (B[0][2] - A[0][2]) * f], [A[1][0] + (B[1][0] - A[1][0]) * f, A[1][1] + (B[1][1] - A[1][1]) * f, A[1][2] + (B[1][2] - A[1][2]) * f]];
        }
        r = p[0][0] + (p[1][0] - p[0][0]) * m; gg = p[0][1] + (p[1][1] - p[0][1]) * m; b = p[0][2] + (p[1][2] - p[0][2]) * m;
        const T = GTX[k];
        if (T) {   // 질감 두 벌(다른 위치·좌우 반전)을 노이즈로 섞어 반복 무늬를 숨김
          const ua = (tx * 64) | 0, va = (ty * 64) | 0, ub = (4000 - tx * 64 + 173) | 0, vb = (ty * 64 + 291) | 0;
          const ia = ((va & 511) * TXN + (ua & 511)) * 4, ib = ((vb & 511) * TXN + (ub & 511)) * 4;
          let w = (N(tx * .13 + 31, ty * .13 + 17) - .35) * 3.3; w = w < 0 ? 0 : w > 1 ? 1 : w;
          const G = k === 0 || k === 4 ? STYLE.texGain.grass : k === 1 ? STYLE.texGain.sand : 1;
          r *= 1 + ((T.d[ia] * (1 - w) + T.d[ib] * w) / T.m[0] - 1) * G; gg *= 1 + ((T.d[ia + 1] * (1 - w) + T.d[ib + 1] * w) / T.m[1] - 1) * G; b *= 1 + ((T.d[ia + 2] * (1 - w) + T.d[ib + 2] * w) / T.m[2] - 1) * G;
        } else { const dv = (fine - .5) * 26; r += dv; gg += dv; b += dv * .6; }
        if (!T && (k === 0 || k === 7)) { if (hsh(sx >> 1, sy) > .93) { r += 26; gg += 34; b += 10; } if (N(tx * 2.2 + 20, ty * 2.2) > .74) { r -= 12; gg -= 6; b -= 10; } }
        if (k === 4 && N(tx * 4 + 11, ty * 4) > .7) { r = r * .5 + 70 * .5; gg = gg * .5 + 52 * .5; b = b * .5 + 30 * .5; }
        if (k === 1 && !T) {
          const peb = N(tx * 11, ty * 11); if (peb > .78) { r += 34; gg += 30; b += 26; } else if (peb < .2) { r -= 18; gg -= 16; b -= 14; }
          // 물가·풀 경계를 부드럽게
          if (gt(jx + .35, jy) === 0 || gt(jx - .35, jy) === 0) { r -= 10; gg += 2; b -= 8; }
        }
        if (k === 5) {
          const cr = Math.abs(N(tx * 1.4, ty * 1.4) - .5);
          if (cr < .022) { r = 255; gg = 120 + (1 - cr / .022) * 90; b = 40; L = 1; }
          else if (cr < .045) { r = 40; gg = 22; b = 18; }
          else if (cr < .07) { r += 30; gg += 6; b -= 6; }
        }
        // 물가 젖은 흙
        if (k !== 1) { for (const [ox, oy] of [[.4, 0], [-.4, 0], [0, .4], [0, -.4]]) if (gt(jx + ox, jy + oy) === 2) { r = r * .55 + 118 * .45; gg = gg * .55 + 104 * .45; b = b * .55 + 78 * .45; break; } }
      }
      r = r * L + grain * STYLE.grain[0]; gg = gg * L + grain * STYLE.grain[1]; b = b * L + grain * STYLE.grain[2];
      if (k !== 2) { const D = STYLE.desat, lm = r * .3 + gg * .59 + b * .11; r += (lm - r) * D; gg += (lm - gg) * D; b += (lm - b) * D; }
      d[o] = r < 0 ? 0 : r > 255 ? 255 : r; d[o + 1] = gg < 0 ? 0 : gg > 255 ? 255 : gg; d[o + 2] = b < 0 ? 0 : b > 255 ? 255 : b; d[o + 3] = 255;
    }
    yield;
  }
  if (!any) return null;
  yield* edgeBlend(d, kk, CH, STYLE.edgeR);   // 흐림도 64줄마다 멈춤(한 단계가 길어 휴대폰에서 끊김)
  for (let i = 0; i < STYLE.soften; i++) yield* soften(d, CH);
  g.putImageData(img, 0, 0);
  return new Texture({ source: new CanvasSource({ resource: c, scaleMode: 'linear' }) });
}

// 1-2-1 흐림(가장자리는 자기 픽셀로 채움, 알파는 그대로)
function* soften(d: Uint8ClampedArray, n: number) {
  const s = new Uint8ClampedArray(d), K = [1, 2, 1];
  for (let y = 0; y < n; y++) { if (!(y & 63)) yield; for (let x = 0; x < n; x++) {
    const o = (y * n + x) * 4; if (!s[o + 3]) continue;
    let r = 0, g = 0, b = 0, w = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= n || Y >= n) continue;
      const q = (Y * n + X) * 4; if (!s[q + 3]) continue; const k = K[i + 1] * K[j + 1];
      r += s[q] * k; g += s[q + 1] * k; b += s[q + 2] * k; w += k;
    }
    d[o] = r / w; d[o + 1] = g / w; d[o + 2] = b / w;
  } }
}

// 지형이 바뀌는 곳 주변(반지름 R)만 큰 상자 흐림과 섞음 → 풀·모래·물 경계가 번지듯 이어짐
function* boxBlur(src: Float32Array, n: number, ch: number, R: number): Generator<void, Float32Array> {
  const tmp = new Float32Array(src.length), out = new Float32Array(src.length);
  for (let y = 0; y < n; y++) for (let c = 0; c < ch; c++) { if (!c && !(y & 63)) yield; let acc = 0, cnt = 0; for (let x = -R; x < n + R; x++) { if (x + R < n) { acc += src[(y * n + Math.min(n - 1, x + R)) * ch + c]; cnt++; } if (x - R - 1 >= 0) { acc -= src[(y * n + x - R - 1) * ch + c]; cnt--; } if (x >= 0 && x < n) tmp[(y * n + x) * ch + c] = acc / cnt; } }
  for (let x = 0; x < n; x++) for (let c = 0; c < ch; c++) { if (!c && !(x & 63)) yield; let acc = 0, cnt = 0; for (let y = -R; y < n + R; y++) { if (y + R < n) { acc += tmp[(Math.min(n - 1, y + R) * n + x) * ch + c]; cnt++; } if (y - R - 1 >= 0) { acc -= tmp[((y - R - 1) * n + x) * ch + c]; cnt--; } if (y >= 0 && y < n) out[(y * n + x) * ch + c] = acc / cnt; } }
  return out;
}
function* edgeBlend(d: Uint8ClampedArray, kk: Uint8Array, n: number, R: number) {
  const e = new Float32Array(n * n), col = new Float32Array(n * n * 3);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (!x && !(y & 63)) yield;
    const i = y * n + x, k = kk[i]; if (k === 255) continue;
    const kr = x + 1 < n ? kk[i + 1] : k, kd = y + 1 < n ? kk[i + n] : k;
    if ((kr !== 255 && kr !== k) || (kd !== 255 && kd !== k)) e[i] = 1;
    col[i * 3] = d[i * 4]; col[i * 3 + 1] = d[i * 4 + 1]; col[i * 3 + 2] = d[i * 4 + 2];
  }
  const eb = yield* boxBlur(e, n, 1, R), cb = yield* boxBlur(col, n, 3, Math.round(R * .7));
  for (let i = 0; i < n * n; i++) { if (!(i & 32767)) yield;
    if (kk[i] === 255) continue; let w = Math.min(1, eb[i] * R * 1.2); if (w <= 0) continue;
    const lo = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11, lb = cb[i * 3] * .3 + cb[i * 3 + 1] * .59 + cb[i * 3 + 2] * .11;
    if (lb > lo + 6) w *= STYLE.edgeBrightCut;   // 밝은 쪽 색이 어두운 땅으로 번지면 빛나는 띠가 됨 → 약하게
    d[i * 4] = d[i * 4] * (1 - w) + cb[i * 3] * w; d[i * 4 + 1] = d[i * 4 + 1] * (1 - w) + cb[i * 3 + 1] * w; d[i * 4 + 2] = d[i * 4 + 2] * (1 - w) + cb[i * 3 + 2] * w;
  }
}
