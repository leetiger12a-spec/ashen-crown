// 코드로 만든 주인공 몸 둘(3D v81): 군주(진홍·금 판금, 왕관 쓴 얼굴, 털깃 망토)와 마법사(크림색 긴 옷, 보라 어깨 망토, 금발).
// 군주 = 기사 판금 몸(knight3d)을 다른 재질로 + 조각한 얼굴(folkbody3d). 마법사 = 사람 몸(folkbody3d)을 주인공 키로 키운 것.
import * as THREE from 'three';
import { bell, KBONES, PL, plateBody, rigOf, shieldGeo, sm, type Mt, type W } from './knight3d.ts';
import { Body, card, FBONES, robeW, short, type Folk } from './folkbody3d.ts';

type V3 = [number, number, number];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), PI = Math.PI, H: W = [['head', 1]], CH: W = [['chest', 1]], HP: W = [['hips', 1]];
const J = Object.fromEntries(FBONES.map(b => [b[0], V(b[2], b[3], b[4])]));
const cl = (c: number): Mt => [c, 0, .9, 1], GOLD: Mt = [0x94733c, .78, .46, 3], RUBY: Mt = [0x7c1020, .1, .16, 7], AMETH: Mt = [0x4c2a90, .1, .14, 7];

/** 뒤로 넘긴 긴 머리: 이마선에서 뒤로 쓸어 넘긴 층 + 옆·뒤로 늘어지는 층. low 끝 높이, out 어깨 위로 벌어짐, lift 머리 부피(왕관 밑은 낮춤) */
function hairs(B: Body, low: number, out: number, lift = 1) {
  const hw: W = p => { const t = sm(1.5, 1.62, p.y); return [['head', t], ['chest', 1 - t]]; }; let i = 1; const R = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5; return x - Math.floor(x); }, sk = (a: number, b: number, e: number) => B.sk(a, b, e * lift);
  // 머리 옆에서 끊김 없이 이어져 내려옴
  const hang = (P: THREE.Vector3[], l: number) => { const L = P[P.length - 1], y1 = low + .07 * l, q = Math.max(.075, Math.hypot(L.x, L.z)) / Math.max(.02, Math.hypot(L.x, L.z)); return [...P, ...[[.35, 1.02, .002], [.7, 1.06, .008], [1, 1.14, .02]].map(([t, k, o]) => V(L.x * (1 + (q * k - 1) * t) , L.y + (y1 - L.y) * t, L.z * (1 + (q * k - 1) * t) - o * out))]; };
  for (const k of [1, -1]) for (let j = 0; j < 9; j++) { const a = k * (.06 + j * .125), r = R(i), A = k * (1.55 + j * .17); card(B, hang([sk(a, .86 - .012 * j, .003), sk(a * 1.15, .68, .015 + .005 * r), sk(k * Math.max(.7, Math.abs(a)), .52 + .04 * j, .019), sk(k * (1.15 + j * .1), .78, .02), sk(A, 1.25, .018), B.sk(A, 1.5, .0175 + .004 * r)], r), .04, hw, i++); }
  for (const k of [1, -1]) for (let j = 0; j < 8; j++) { const a = k * (.08 + j * .2), b = k * (PI - .08 - j * .2), r = R(i); card(B, [sk(a, .6, .016), sk(a, .3, .02 + .003 * r), sk(b, .2, .02 + .003 * r), sk(b, .62, .02), sk(b, 1.05, .019)], .046, hw, i++); }   // 정수리를 덮어 뒤로 넘긴 층
  for (let j = 0; j < 30; j++) { const a = 1.42 + j / 29 * (PI * 2 - 2.84), r = R(i), e = r * .01; card(B, hang([sk(a, j % 2 ? .12 + .3 * r : .6 + .3 * r, .015), sk(a, 1.05, .018 + e), B.sk(a, 1.5, .0165 + e)], r), .036, hw, i++); }
}
/** 눈썹: 뼈를 따라 바깥으로 눕는 짧은 털 다발 */
function brows(B: Body) { for (const k of [1, -1]) for (let j = 0; j < 9; j++) { const t = j / 8, x = .011 + .029 * t, y = 1.6802 + .0062 * Math.sin(t * 2) - .0012 * t; card(B, [B.face(k * x, y - .0014 * (1 - t), -.0004), B.face(k * (x + .005), y + .0012 * (1 - t), .0009), B.face(k * (x + .0115), y + .0016 - .0034 * t, .0002)], .0052 * (1 - .5 * t), H, 140 + j + (k > 0 ? 10 : 0), .72); } }
/** 뺨 옆에서 턱까지 겉을 따라 눕는 수염 세 층과 콧수염. len 턱 밑 길이 */
function whisk(B: Body, len: number) {
  let i = 80; const R = (n: number) => { const x = Math.sin(n * 91.7) * 43758.5; return x - Math.floor(x); };
  for (let n = 0; n < 3; n++) for (let j = 0; j < 27; j++) { const q = ((j + n * .33) / 26.7) * 2 - 1, r = R(i), a = q * 1.32, u = Math.abs(q), b = 2.19 - .24 * sm(.1, .3, u) - .44 * sm(.36, 1, u) + n * .17 + .07 * r, l = len * (.35 + .65 * n / 2) * (1 - .8 * u * u) * (.75 + .5 * r), P = [B.sk(a, b, .0006), B.sk(a * .98, b + .12, .0045), B.sk(a * .95, b + .26, .0065)], e = P[2]; card(B, [...P, V(e.x * .9, e.y - l * .55 - .004, e.z + .001), V(e.x * .74, e.y - l - .006, e.z - .004)], .02, H, i++, .72); }
  for (const k of [1, -1]) for (let j = 0; j < 9; j++) { const t = j / 8, x = .0012 + .0235 * t, y = 1.6135 - .0042 * t, r = R(i); card(B, [B.face(k * x, y, 0), B.face(k * (x + .0035 + .002 * t), y - .0045, .0034), B.face(k * (x + .008 + .003 * t), y - .0085 - .005 * t - .001 * r, .0026)], .0085, H, i++, .72); }
}

/* ---------- 군주 ---------- */
const RED: Mt = [0x7c2723, .62, .44, 0], WINE: Mt = [0x5e4a2c, .72, .5, 0], GLD: Mt = [0x96753c, .78, .44, 1], VELVET: Mt = [0x62161f, 0, .92, 2], FUR: Mt = [0x7a6c5c, 0, .98, 4];
const PAL = new Map<Mt, Mt>([[PL.STEEL, RED], [PL.DARKST, WINE], [PL.GOLD, GLD], [PL.CLOTH, VELVET], [PL.MAIL, [0x34302e, .7, .5, 3]], [PL.CREST, [0x3c0e16, 0, .85, 6]]]);
const LORD: Folk = { skin: 0xb08468, hair: 0x2a1c14, eye: 0x3c4436, top: 0, leg: 0, boot: 0, wide: 1.12, hero: { jaw: 1.14, nose: 0, hollow: .4, age: .35 }, extra: () => {},
  head: B => {
    B.cap(short(.88, 1.5, 2.25), .007); hairs(B, 1.5, 1, .55); brows(B); whisk(B, .02);
    // 왕관: 금테, 살 8개, 앞의 붉은 보석
    const o = V(0, 1.728, .012), up = V(0, 2.728, -.09), y = up.clone().sub(o).normalize(), z = V(0, 0, 1).addScaledVector(y, -y.z).normalize(), at = (a: number, r: number, h: number) => o.clone().addScaledVector(y, h).add(V(Math.sin(a) * r, 0, 0)).addScaledVector(z, Math.cos(a) * r * 1.2);
    B.F.turn(o, up, [[-.012, .099], [-.013, .107], [.017, .1065], [.018, .098]], GOLD, H, { k: 1.2, seg: 48 }); for (const h of [-.012, .017]) B.F.tube(Array.from({ length: 20 }, (_, i) => at(i / 20 * PI * 2, .1065, h)), () => .0042, GOLD, H, 56, 8, true);
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, h = i ? i % 2 ? .034 : .05 : .066; for (const f of [1, -1]) B.F.grid((u, v) => { const t = Math.sin(PI * Math.min(1, .5 + v * .5)) ** .8, th = a + (u - .5) * .56 * t; return at(th, .103 + .004 * v + f * .0022, .014 + v * h); }, 6, 8, false, GOLD, H, { out: V(Math.sin(a) * f, 0, Math.cos(a) * f) }); const p = at(a, .1075, .02 + h); B.F.ball([p.x, p.y, p.z], [.0068, .0068, .0068], GOLD, H, { seg: 14 }); }
    for (let i = 0; i < 8; i++) { const p = at(i / 8 * PI * 2, .1085, .002); B.F.ball([p.x, p.y, p.z], i ? [.0055, .0055, .0055] : [.0105, .013, .0075], i && i % 2 ? [0x2a58c0, .1, .12, 7] : RUBY, H, { seg: 16 }); }
  } };
const cloak = (u: number, v: number, e = 0) => { const x = u * 2 - 1, a = x * (1.42 - .38 * v), R = .2 + .19 * v ** 1.1 + .02 * Math.sin(x * 10) * v + e; return V(Math.sin(a) * R * (1.2 + .1 * v), 1.83 - .015 * x * x - v * 1.6, -.02 - Math.cos(a) * R * (.8 + .16 * v) - .04 * v + .036 * Math.sin(x * 12.5 + .6) * sm(.08, .8, v)); };
/** 군주 판금: 문장 앞천·망토는 해지지 않은 새 천(aQ 를 올려 둠) */
function lordPlate() {
  const g = plateBody({ d: 1, pal: PAL, head: () => {}, cloak: (F, w) => {
    const shade = (u: number, v: number) => .74 + .26 * Math.sin((u * 2 - 1) * 12.5 + .6 + PI) * sm(.05, .6, v), sway = (_u: number, v: number) => .001 + v * v;
    F.grid((u, v) => cloak(u, v), 44, 26, false, PL.CLOTH, w, { q: (u, v) => [u, 2 - v], sway, shade, out: V(0, 0, -1) });
    F.grid((u, v) => cloak(u, .925 + v * .045, .004), 44, 2, false, [0x7c6234, .3, .6, 2], w, { q: u => [u, 1.5], sway: (_u, v) => .001 + (.925 + v * .045) ** 2, out: V(0, 0, -1) });
  }, extra: F => {
    // 늑대 털깃, 금 잠금쇠와 사슬
    const R = [[.085, 1.752, .178], [.165, 1.835, .11], [.205, 1.868, .015], [.15, 1.878, -.09], [0, 1.88, -.135], [-.15, 1.878, -.09], [-.205, 1.868, .015], [-.165, 1.835, .11], [-.085, 1.752, .178]].map(p => V(...p as V3));
    F.tube(R, u => (.052 + .007 * Math.sin(u * 61) + .005 * Math.sin(u * 37)) * Math.sin(PI * Math.min(.997, .003 + u * .994)) ** .42, FUR, CH, 60, 16);
    for (const k of [1, -1]) { F.ball([k * .1, 1.768, .188], [.03, .03, .014], PL.GOLD, CH, { seg: 18 }); F.ball([k * .1, 1.768, .2], [.013, .013, .008], [0xb01828, .2, .12, 5], CH, { seg: 14 }); }
    for (const d of [0, .022]) F.tube([V(-.1, 1.76, .194), V(-.05, 1.735 - d, .2), V(0, 1.724 - d, .204), V(.05, 1.735 - d, .2), V(.1, 1.76, .194)], () => .0052, PL.GOLD, CH, 20, 7);
    // 겹 어깨 갑옷: 바깥으로 뻗은 날개판 두 장과 금테, 가운데 금 돋을새김
    for (const k of [1, -1]) { const SH: W = [[k > 0 ? 'uarmL' : 'uarmR', .5], ['chest', .5]], wing = (u: number, v: number, o: number, e = 0) => { const a = (u - .5) * 2.7, t = v ** .9, pk = bell(a, 0, .55), R = .05 + t * (.128 + .05 * pk) + o * .018 + e; return V(k * (.262 + Math.cos(a) * R * (.95 + .25 * pk * t)), 1.872 + o * .012 + e * .6 - .11 * t * t * (1 - .75 * pk) + .03 * pk * t, Math.sin(a) * R * 1.12); };
      for (const o of [0, 1]) { F.grid((u, v) => wing(u, v * (1 - .28 * o), o), 30, 9, false, o ? PL.DARKST : PL.STEEL, SH, { out: V(0, 1, 0), shade: (_u, v) => .7 + .3 * v }); F.tube(Array.from({ length: 15 }, (_, i) => wing(i / 14, 1 - .28 * o, o)), () => .0075, PL.GOLD, SH, 40, 7); }
      F.tube([.1, .3, .5, .7].map(v => wing(.5, v, 1, .004)), u => .013 - .007 * u, PL.GOLD, SH, 14, 8); { const p = wing(.5, .16, 1.1, .004); F.ball([p.x, p.y + .006, p.z], [.024, .015, .024], PL.GOLD, SH, { seg: 16 }); F.ball([p.x, p.y + .016, p.z], [.013, .01, .013], [0xb01828, .2, .12, 5], SH, { seg: 14 }); } }
    // 가슴 금 문양: 가운데 보석과 날개 넝쿨
    const pt = (th: number, y: number) => { const r = .222 + .012 * bell(y, 1.66, .07); return V(Math.sin(th) * r, y, Math.cos(th) * r * .8 * (1 + .06 * bell(th, 0, .16))); };
    F.ball([0, 1.63, .196], [.02, .028, .012], [0xb01828, .2, .12, 5], CH, { seg: 18 }); F.tube(Array.from({ length: 12 }, (_, i) => { const a = i / 12 * PI * 2; return V(Math.sin(a) * .024, 1.63 + Math.cos(a) * .033, .194); }), () => .0048, PL.GOLD, CH, 28, 7, true);
    for (const k of [1, -1]) for (const [a, b, c] of [[.2, .42, .62], [.2, .4, .5]] as V3[]) { const f = c > .55 ? 1 : -1; F.tube([pt(k * .11, 1.63), pt(k * a, 1.63 + f * .022), pt(k * b, 1.63 + f * .05), pt(k * c, 1.63 + f * .035), pt(k * (c - .06), 1.63 + f * .012)], u => .0062 * (1 - .6 * u), PL.GOLD, CH, 20, 7); }
  } });
  const M = g.attributes.aM, Q = g.attributes.aQ; for (let i = 0; i < M.count; i++) { const k = M.getZ(i); if (k < 1.5) M.setW(i, -1); if (k === 6 && M.getW(i) > 0 && Q.getY(i) < -.5) Q.setY(i, -.5 + (Q.getY(i) + .5) * .3); } return g;
}
function lordHead() { const B = new Body(LORD, .7); B.skull(); LORD.head(B); const g = B.fin(), s = 1.06; g.translate(0, -1.626, 0); g.scale(s, s, s); g.translate(0, 2.044, .012); g.computeVertexNormals(); return g; }

/* ---------- 마법사 ---------- */
const MK = 1.05, CREAM = 0xb4a88c, VIO: Mt = [0x34347e, 0, .95, 10], TRIM: Mt = [0x7e6438, .3, .6, 1];
const MAGE: Folk = { skin: 0xb28e74, hair: 0x8a857c, eye: 0x4a5468, top: CREAM, leg: 0x4c4058, boot: 0x4a3226, wide: 1, hero: { jaw: 1.04, nose: 1, hollow: 1, age: 1 }, skirt: [CREAM, 1.54], follow: true,
  head: B => {
    B.cap(short(.84, 1.5, 2.25), .012); hairs(B, 1.4, 1.35); brows(B); whisk(B, .07);
    // 낡은 이마 고리와 보랏빛 보석
    B.F.tube(Array.from({ length: 20 }, (_, i) => { const a = i / 20 * PI * 2; return B.sk(a, 1.06 + .1 * (1 - Math.cos(a)) / 2, .017 - .013 * bell(Math.min(a, PI * 2 - a), 0, .6)); }), () => .0042, GOLD, H, 60, 8, true); const p = B.sk(0, 1.1, .006); B.F.ball([p.x, p.y, p.z], [.0085, .0125, .006], AMETH, H, { seg: 18 });
  },
  extra: B => {
    const { F } = B;
    // 앞섶: 보라 앞판(허리에서 밑단), 금 두 줄, 옷자락 밑단 금띠 두 줄
    B.skirt(0, 1.58, 1.06, .15, .029, { front: .3, m: VIO, fold: .008 }); for (const k of [1, -1]) F.tube([1.05, .9, .7, .5, .3, .16].map(y => { const b = B.tor(k * .3, Math.max(.95, y), .032), t = sm(.97, .1, y); return V(b.x * (1 + .58 * t), y, b.z * (1 + .22 * t) + .004); }), () => .0062, TRIM, robeW, 24, 8);
    B.skirt(0, 1.55, .18, .105, .013, { m: TRIM, fold: .02 }); B.skirt(0, 1.545, .23, .21, .013, { m: TRIM, fold: .02 });
    for (const k of [1, -1]) F.grid((u, v) => B.tor(k * (.05 + u * .1), 1.33 - v * .26, .012), 3, 12, false, TRIM, B.tw, { out: V(0, 0, 1) });
    // 허리띠: 보라 띠, 금 조임쇠, 늘어진 구슬 줄, 왼 허리의 마법책
    B.belt(1.07, VIO, .062, .02); for (const y of [1.037, 1.103]) B.belt(y, TRIM, .009, .025); const b = B.tor(0, 1.07, .034); F.ball([0, 1.07, b.z], [.03, .036, .012], GOLD, B.tw, { seg: 22 }); F.ball([0, 1.07, b.z + .009], [.015, .02, .009], AMETH, B.tw, { seg: 18 });
    { const p = B.tor(1.2, .98, .055), box = (d: THREE.Vector3) => 1 / Math.max(Math.abs(d.x) * .9, Math.abs(d.y), Math.abs(d.z), .6) * .8; F.ball([p.x, .95, p.z], [.026, .092, .072], [0x4a2a6c, 0, .6, 2], HP, { seg: 28, f: box }); F.ball([p.x - .003, .95, p.z + .003], [.021, .086, .071], cl(0xe8dcc0), HP, { seg: 24, f: box }); for (const y of [.885, 1.015]) F.ball([p.x, y, p.z], [.0265, .009, .0725], GOLD, HP, { seg: 18, f: box }); F.ball([p.x + .021, .95, p.z], [.006, .016, .016], AMETH, HP, { seg: 14 }); F.tube([V(p.x - .012, 1.09, p.z - .02), V(p.x, 1.03, p.z)], () => .008, [0x4a2a1c, 0, .7, 2], HP, 5, 8); }
    // 긴 망토: 어깨 망토 밑에서 발목까지, 금 밑단
    { const cp = (u: number, v: number, e = 0) => { const x = u * 2 - 1, a = x * (1.4 - .4 * v), R = .122 + .28 * Math.max(0, v - .13) + .016 * Math.sin(x * 10) * v + e; return V(Math.sin(a) * R * (1.25 + .1 * v), 1.45 - v * 1.27, -.02 - Math.cos(a) * R - .02 * v + .026 * Math.sin(x * 11 + .5) * sm(.1, .8, v)); }, cw: W = p => { const c = sm(1.05, 1.4, p.y); return p.y > 1.02 ? [['chest', c], ['hips', 1 - c]] : robeW(p); }, sway = (_u: number, v: number) => .3 * v * v;
      F.grid((u, v) => cp(u, v), 46, 26, false, VIO, cw, { out: V(0, 0, -1), sway, shade: (u, v) => .76 + .24 * Math.sin((u * 2 - 1) * 11 + .5 + PI) * sm(.05, .6, v) }); F.grid((u, v) => cp(u, .945 + v * .055, .004), 46, 2, false, TRIM, cw, { out: V(0, 0, -1), sway: (_u, v) => .3 * (.945 + v * .055) ** 2 }); for (const u of [0, 1]) F.grid((w, v) => cp(u ? 1 - w * .035 : w * .035, v, .004), 2, 26, false, TRIM, cw, { out: V(0, 0, -1), sway }); }
    // 금 어깨 장식: 위로 휜 초승달 판 두 겹
    for (const k of [1, -1]) { const SW: W = [[k > 0 ? 'uarmL' : 'uarmR', .7], ['chest', .3]]; for (const o of [0, 1]) { const f = (u: number, v: number) => { const a = (u - .5) * 2.3, pk = bell(a, 0, .5), R = .04 + v * (.07 + .055 * pk) * (1 - .25 * o); return V(k * (.17 + Math.cos(a) * R), 1.508 + o * .013 - .055 * v * v * (1 - pk) + .035 * pk * v * v, -.004 + Math.sin(a) * R * 1.15); }; F.grid(f, 26, 7, false, o ? GOLD : VIO, SW, { out: V(0, 1, 0) }); F.tube(Array.from({ length: 13 }, (_, i) => f(i / 12, 1)), () => .0045, GOLD, SW, 32, 7); } F.ball([k * .205, 1.528, -.004], [.014, .01, .014], AMETH, SW, { seg: 16 }); }
    // 넓은 소매 끝
    for (const k of [1, -1]) { const s = k > 0 ? 'L' : 'R', d = J['hand' + s].clone().sub(J['farm' + s]).normalize(), e = J['hand' + s].clone().addScaledVector(d, -.03), w: W = [['farm' + s, 1]]; F.turn(e, e.clone().add(d), [[-.13, .046], [-.09, .057], [-.03, .076], [.014, .088], [.016, .08], [-.04, .05]], cl(CREAM), w, { seg: 34 }); F.turn(e, e.clone().add(d), [[-.016, .081], [-.014, .0855], [.016, .0915], [.019, .085]], TRIM, w, { seg: 34 }); }
    // 어깨 망토와 세운 깃
    const mw: W = p => { const t = .8 * sm(.12, .23, Math.abs(p.x)); return [['chest', 1 - t], [p.x > 0 ? 'uarmL' : 'uarmR', t]]; };
    const mant = (a: number, v: number, e: number) => { const c = Math.cos(a), si = Math.sin(a), t = v ** .8, rx = .078 + .185 * Math.sin(v * PI / 2) ** .9 + e, q = si * si, rz = (c > 0 ? .078 + .062 * t : .078 + .07 * t) + e, drop = (.012 + .2 * v ** 1.6 + .035 * v * c * c) * (1 - q) + (.004 + .17 * v ** 3.4) * q, y = 1.518 - drop, b = B.tor(a, Math.min(1.46, y), .012 + e), x = si * rx, z = c * rz - .004 + .006 * Math.sin(a * 12) * v; return V(Math.abs(b.x) > Math.abs(x) && y < 1.46 ? b.x : x, y, Math.abs(b.z) > Math.abs(z) && y < 1.47 ? b.z : z); };
    F.grid((u, v) => mant((u - .5) * PI * 2, v, .012), 64, 14, true, VIO, mw, { shade: (u, v) => .82 + .18 * Math.sin((u - .5) * PI * 24) * v }); F.grid((u, v) => mant((u - .5) * PI * 2, .9 + v * .1, .0155), 64, 3, true, TRIM, mw);
    for (const f of [1, -1]) F.grid((u, v) => { const a = .5 + (PI * 2 - 1) * u, r = .076 + .03 * v + f * .002; return V(Math.sin(a) * r, 1.49 + v * (.022 + .018 * sm(.3, 1.6, Math.min(a, PI * 2 - a))), -.006 + Math.cos(a) * r); }, 36, 6, false, f > 0 ? VIO : TRIM, CH);
    { const p = mant(0, .3, .018); F.ball([0, p.y - .01, p.z + .004], [.021, .025, .01], GOLD, CH, { seg: 20 }); F.ball([0, p.y - .01, p.z + .012], [.0115, .0145, .007], AMETH, CH, { seg: 16 }); }
  } };

let LG: THREE.BufferGeometry[] | null = null, MG: THREE.BufferGeometry | null = null;
export const lordGeo = () => LG ??= [lordPlate(), lordHead(), shieldGeo(1, PAL)];
/** 사람 비율 → 주인공 비율: 다리를 늘이고(발목~골반) 어깨를 벌림. a = 팔뼈에 묶인 몫 */
const ARM = new Set(FBONES.flatMap((b, i) => /arm|hand/.test(b[0]) ? [i] : [])), tall = (x: number, y: number, z: number, a: number): V3 => [(x + Math.sign(x) * .036 * a) * MK, (y + .24 * Math.min(1, Math.max(0, (y - .15) / .83))) * MK, z * MK];
/** 지팡이를 쥔 오른손: 대기 동작에서 지팡이가 지나는 방향(몸 뼈 기준, tests/unit/hero3d) */
export const MAGE_GRIP = V(-.78, .06, .62).normalize();
export function mageGeo() { if (!MG) { const B = new Body(MAGE, .62); B.fist = 'R'; B.palm = .07 / MK; B.grip = MAGE_GRIP; MG = B.build(); const P = MG.attributes.position, I = MG.attributes.skinIndex, X = MG.attributes.skinWeight; for (let i = 0; i < P.count; i++) { let a = 0; for (let j = 0; j < 4; j++) { const b = I.getComponent(i, j); if (ARM.has(b)) a += X.getComponent(i, j); } const p = tall(P.getX(i), P.getY(i), P.getZ(i), a); P.setXYZ(i, p[0], p[1], p[2]); } MG.computeVertexNormals(); } return MG; }
export const MBONES = FBONES.map(b => [b[0], b[1], ...tall(b[2], b[3], b[4], /arm|hand/.test(b[0]) ? 1 : 0)]) as typeof KBONES;
export const mageBase = () => rigOf(mageGeo(), 'folk', MBONES);
export function lordBase() {
  const [plate, head, shield] = lordGeo(), root = rigOf(plate, 'knight2'), body = root.getObjectByName('knight2') as THREE.SkinnedMesh;
  const h = new THREE.SkinnedMesh(head, new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide })); h.name = 'folk'; body.parent!.add(h); h.bind(body.skeleton, body.bindMatrix);
  const s = new THREE.Mesh(shield, new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide })); s.name = 'shield'; root.getObjectByName('farmL')!.add(s); return root;
}
