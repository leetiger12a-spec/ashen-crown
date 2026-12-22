// 실시간 3D 마을·소품(2단계): 집(지붕·문·밤에 켜지는 창), 분수, 화로, 가로등, 지하 횃불, 포털, 마을 사람.
// 모양은 고유(오마쥬 원칙). 마을 사람은 3단계 모델 전까지 2D 그림을 세운 판(늘 카메라를 봄).
import * as THREE from 'three';
import { map, W, Tl, houses, lamps, folk, townProps, torches, portals, hash } from '../world/map';
import { HERO } from '../render/hero';
import { PX, type Fx3D } from './fx3d';
import type { Src } from './light3d';
import { drum, masonry, seeThru, stucco, tiles } from './see3d.ts';
import { bandOf } from './bands.ts';
import { slot, at, STILL, mergeStatic } from './assets3d';

const NPCS = import.meta.glob('../assets/npc/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

export interface Folk3 { s: THREE.Sprite; i: number }

/** 재질 하나로 여러 색을 한 덩어리로 그리려고 꼭짓점에 색을 넣음(t = 밝기) */
const paint = (g: THREE.BufferGeometry, c: number, t = 1) => {
  const k = new THREE.Color(c).multiplyScalar(t), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3);
  return g.setAttribute('color', new THREE.BufferAttribute(a, 3));
};
const ROOFS = [0x7a3b2a, 0x46566a, 0x6e5236, 0x4e6048];   // 집마다: 붉은 기와·청회색·갈색·짙은 녹색

export class Props3D {
  srcs: Src[] = [];
  folk: Folk3[] = [];
  private win: THREE.MeshStandardMaterial;
  private glass: THREE.MeshStandardMaterial;
  private flames: { x: number; y: number; h: number; big: boolean }[] = [];
  private gates: { x: number; y: number; m: THREE.Mesh }[] = [];
  private fount: { x: number; y: number }[] = [];
  private acc = 0;

  private sc: THREE.Object3D;   // 지금 대체물을 넣는 곳(자리 묶음 또는 장면)
  constructor(sc: THREE.Scene) {
    this.sc = sc;
    /** HF 모델 자리: 대체물은 묶음 안에 그리고, 모델이 오면 assets3d 가 바꿔 끼움 */
    const inSlot = (id: Parameters<typeof slot>[1], ats: THREE.Matrix4[], draw: () => void) => slot(sc, id, ats, g => { this.sc = g; draw(); this.sc = sc; if (id === 'house' || id === 'lamp' || id === 'torch') mergeStatic(g); else for (const o of g.children) o.userData.band ??= bandOf(o.position.z); });
    const std = (c: number, r = .9, e = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, emissive: e ? c : 0, emissiveIntensity: e });
    this.win = new THREE.MeshStandardMaterial({ color: 0x2a2018, emissive: 0xffb060, emissiveIntensity: 0, roughness: .6 });
    const plaster = std(0xc9b48c), timber = std(0x5a3e28), roof = std(0xffffff, .8), curb = masonry(std(0x8f877b), .4), paintM = std(0xffffff, .75), dark = std(0x2a1e16);
    roof.vertexColors = paintM.vertexColors = true; this.glass = std(0xc98a48, .35); this.glass.emissive.setHex(0xff9a3c); roof.flatShading = true; for (const m of [stucco(plaster), timber, tiles(roof), paintM, this.win]) seeThru(m);
    const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, ry = 0, shadow = true) => {
      const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = shadow; o.receiveShadow = true; this.sc.add(o); return o;
    };
    // 집: 2x2 칸(x..x+1, y..y+1) → 회벽 + 기둥 + 네모뿔 지붕 + 문 + 창(밤에 불빛)
    inSlot('house', houses.map(h => at(h.x + 1, h.y + 1)), () => { for (const h of houses) {
      const cx = h.x + 1, cy = h.y + 1, v = h.v;
      add(new THREE.BoxGeometry(1.9, 1.7, 1.9).translate(0, .85, 0), plaster, cx, 0, cy);
      for (const [ox, oy] of [[-.95, -.95], [.95, -.95], [-.95, .95], [.95, .95]]) add(new THREE.BoxGeometry(.16, 1.75, .16).translate(0, .875, 0), timber, cx + ox, 0, cy + oy);
      add(new THREE.BoxGeometry(2.0, .14, 2.0), timber, cx, 1.74, cy);
      add(paint(new THREE.ConeGeometry(1.75, 1.25 + (v % 2) * .25, 4).translate(0, .62, 0), ROOFS[v % 4]), roof, cx, 1.8, cy, Math.PI / 4);
      add(new THREE.BoxGeometry(.5, .95, .06), dark, cx + .3, .48, cy + .96, 0, false);   // 문(카메라 쪽 남면)
      add(new THREE.BoxGeometry(.4, .34, .06), this.win, cx - .45, 1.05, cy + .96, 0, false);
      add(new THREE.BoxGeometry(.06, .34, .4), this.win, cx + .96, 1.05, cy, 0, false);
      const beam = (w: number, hh: number, d: number, x: number, y: number, z: number, rx = 0, rz = 0) => add(new THREE.BoxGeometry(w, hh, d).rotateX(rx).rotateZ(rz), timber, cx + x, y, cy + z);   // 나무 뼈대: 같은 재질이라 한 덩어리로 합쳐짐
      beam(1.9, .1, .1, 0, .38, -.95); beam(.1, .1, 1.9, -.95, .38, 0); beam(.1, .1, 1.9, .95, .38, 0); beam(.98, .1, .1, -.46, .38, .95);   // 기초 위 받침(문 자리는 비움)
      for (const x of [.02, .58]) beam(.07, 1.02, .1, x, .51, .96); beam(.63, .08, .1, .3, 1.03, .96);   // 문틀
      beam(.5, .06, .1, -.45, 1.25, .96); beam(.54, .06, .14, -.45, .85, .97); for (const x of [-.68, -.22]) beam(.05, .4, .1, x, 1.05, .96);   // 앞 창틀
      beam(.1, .06, .5, .96, 1.25, 0); beam(.14, .06, .54, .97, .85, 0); for (const z of [-.23, .23]) beam(.1, .4, .05, .96, 1.05, z);   // 옆 창틀
      for (const k of [1, -1]) { beam(.08, 1.32, .09, .95, 1.06, k * .6, k * .42); beam(.08, 1.32, .09, -.95, 1.06, k * .6, k * .42); }   // 옆벽 버팀대
      // 굴뚝: 벽돌을 줄마다 어긋나게 쌓고 돌 갓과 토기 연통을 얹음
      const br = (w: number, hh: number, d: number, x: number, y: number, z: number, c: number, t = 1) => add(paint(new THREE.BoxGeometry(w, hh, d), c, t), paintM, cx + .55 + x, y, cy - .45 + z);
      br(.33, .86, .33, 0, 2.63, 0, 0x5a5048);
      for (let q = 0; q < 9; q++) for (let k = 0; k < 4; k++) { const s1 = q % 2 ? 1 : -1, t = .7 + hash(q * 7 + k, v, 21) * .65, y = 2.26 + q * .092, l = .2, o = s1 * .083 * (k < 2 ? 1 : -1);
        for (const e of [0, 1]) { const u = e ? o - Math.sign(o) * .19 : o + Math.sign(o) * .015, w = e ? .15 : l, tt = t * (e ? .85 : 1); if (k < 2) br(w, .075, .04, u, y, k ? .17 : -.17, 0x7a4632, tt); else br(.04, .075, w, k === 3 ? .17 : -.17, y, u, 0x7a4632, tt); } }
      br(.48, .07, .48, 0, 3.08, 0, 0x7d766b); br(.4, .05, .4, 0, 3.14, 0, 0x8f877b);
      add(paint(new THREE.CylinderGeometry(.09, .11, .2, 10), 0x8a4a30), paintM, cx + .55, 3.26, cy - .45); add(paint(new THREE.CylinderGeometry(.07, .07, .01, 10), 0x0c0a08), paintM, cx + .55, 3.362, cy - .45, 0, false);
      this.srcs.push({ x: cx + .2, y: cy + 1.4, h: 1.2, c: 0xffa848, r: 5, a: .6, night: true, flick: 0 });
    } });
    // 분수(FO 칸)
    const fst = drum(new THREE.MeshStandardMaterial({ color: 0x9a9184, roughness: .85, side: THREE.DoubleSide }), 0, 14, .6), fwa = new THREE.MeshStandardMaterial({ color: 0x3f7890, roughness: .12, metalness: .2, transparent: true, opacity: .85 });
    const fo: number[] = []; for (let i = 0; i < map.length; i++) if (map[i] === Tl.FO) fo.push(i);
    inSlot('fountain', fo.map(i => at(i % W + .5, Math.floor(i / W) + .5)), () => { for (const i of fo) {
      const x = i % W + .5, y = Math.floor(i / W) + .5;
      // 물 담는 통은 속을 파서(예전엔 통짜라 물이 돌 속에 묻혀 안 보였음) 테두리·받침·물그릇까지 돌려 깎음
      const lathe = (p: [number, number][], n = 28) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n);
      add(lathe([[1.18, 0], [1.18, .07], [1.08, .1], [1.05, .33], [1.14, .36], [1.14, .45], [.92, .45], [.92, .08]]), fst, x, 0, y);
      add(new THREE.CircleGeometry(.95, 28).rotateX(-Math.PI / 2), fwa, x, .33, y, 0, false);
      add(lathe([[.26, 0], [.26, .4], [.17, .46], [.12, .6], [.12, .95], [.2, 1.04], [.44, 1.14], [.48, 1.22], [.42, 1.23], [.12, 1.12], [.0, 1.12]], 20), fst, x, 0, y);
      add(new THREE.CircleGeometry(.41, 20).rotateX(-Math.PI / 2), fwa, x, 1.205, y, 0, false);
      this.fount.push({ x, y });
    } });
    // 화로(늘 켜짐), 가로등(밤), 지하 벽 횃불(늘)
    const braz = townProps.filter(p => p.k === 'brazier');
    inSlot('brazier', braz.map(p => at(p.x, p.y)), () => { for (const p of braz) {
      add(new THREE.CylinderGeometry(.09, .14, .55, 6).translate(0, .27, 0), timber, p.x, 0, p.y);
      add(new THREE.CylinderGeometry(.32, .18, .22, 10).translate(0, .11, 0), std(0x3a3430, .5), p.x, .55, p.y);
      add(new THREE.SphereGeometry(.18, 8, 6), std(0xff7a2a, .5, 2), p.x, .78, p.y, 0, false);
      this.srcs.push({ x: p.x, y: p.y, h: 1.1, c: 0xff9040, r: 7, a: 1, night: false, flick: 1 }); this.flames.push({ x: p.x, y: p.y, h: STILL.brazier ? .3 : .8, big: true });   // 모델은 땅 위 돌 화덕
    } });
    const town = new THREE.Group(); town.name = 'town'; sc.add(town); this.sc = town; const post = std(0x2a2826, .5), ember = std(0xff7a2a, .6, 1.6);
    // 상점 옆은 과일 가판대, 다른 하나는 화단(예전엔 둘 다 돌 상자 위 색 공). 이동 판정 없음
    townProps.filter(p => p.k !== 'brazier').forEach((p, n) => {
      const put = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, shadow = true) => add(g, m, p.x + x, y, p.y + z, 0, shadow), rnd = (k: number, s: number) => hash(k, n + 11, s);
      if (n === 0) {
        for (const x of [-.72, .72]) { put(new THREE.BoxGeometry(.07, .62, .07), timber, x, .31, .36); put(new THREE.BoxGeometry(.07, 1.75, .07), timber, x, .875, -.4); }
        put(new THREE.BoxGeometry(1.56, .06, .92), timber, 0, .62, 0); put(new THREE.BoxGeometry(1.5, .34, .04), timber, 0, .42, .38); put(new THREE.BoxGeometry(1.5, .06, .06), timber, 0, 1.7, -.4);
        for (const x of [-.6, .6]) put(new THREE.BoxGeometry(.05, .05, .62).rotateX(.42), timber, x, 1.5, -.14);
        for (let k = 0; k < 8; k++) { const c = k % 2 ? 0xd8c8a4 : 0x8a2f2a, x = -.7 + k * .2;   // 줄무늬 차양: 과일이 보이게 뒤쪽 절반만 덮음
          put(paint(new THREE.BoxGeometry(.2, .025, .68).rotateX(.42), c), paintM, x, 1.58, -.12); put(paint(new THREE.CylinderGeometry(.1, .1, .02, 10).rotateX(Math.PI / 2), c), paintM, x, 1.42, .195, false); }
        const box = [[0xb02a20, .075], [0xd98020, .08], [0x7a9a30, .07], [0x6a3a7a, .05]] as const;   // 사과·귤·풋사과·포도
        box.forEach(([c, r], b) => { const bx = -.555 + b * .37;
          for (const [w, d, x, z] of [[.35, .03, 0, .4], [.35, .03, 0, -.12], [.03, .52, -.165, .14], [.03, .52, .165, .14]]) put(new THREE.BoxGeometry(w, .13, d), timber, bx + x, .71, z);
          put(paint(new THREE.BoxGeometry(.32, .04, .5), 0x3a2a1a), paintM, bx, .68, .14, false);
          const nx = Math.floor(.3 / (r * 1.9)), nz = Math.floor(.48 / (r * 1.9));
          for (let l = 0; l < 2; l++) for (let u = 0; u < nx - l; u++) for (let v = 0; v < nz - l; v++) { const k = b * 97 + l * 41 + u * 13 + v, t = .75 + rnd(k, 1) * .5;
            put(paint(new THREE.SphereGeometry(r, 7, 5), c, t), paintM, bx + (u - (nx - l - 1) / 2) * r * 1.95 + (rnd(k, 2) - .5) * .015, .70 + r + l * r * 1.4, .14 + (v - (nz - l - 1) / 2) * r * 1.95 + (rnd(k, 3) - .5) * .015, false); } });
        return;
      }
      for (const [w, d, x, z] of [[1.5, .14, 0, .43], [1.5, .14, 0, -.43], [.14, .72, -.68, 0], [.14, .72, .68, 0]]) put(new THREE.BoxGeometry(w, .3, d), curb, x, .15, z);
      put(paint(new THREE.BoxGeometry(1.24, .22, .74), 0x3a2618), paintM, 0, .11, 0, false);
      for (let k = 0; k < 34; k++) { const x = (rnd(k, 1) - .5) * 1.12, z = (rnd(k, 2) - .5) * .62, h = .1 + rnd(k, 3) * .16, c = [0xc04a58, 0xe0b848, 0x9a68c0, 0xe8dcd0][Math.floor(rnd(k, 4) * 4)];
        for (let l = 0; l < 3; l++) put(paint(new THREE.ConeGeometry(.03, .2, 4).translate(0, .1, 0).rotateX(.75).rotateY(l * 2.1 + k), 0x3f6a28, .7 + rnd(k, 5 + l) * .6), paintM, x, .21, z, false);
        put(paint(new THREE.CylinderGeometry(.008, .01, h, 4), 0x3f6a28), paintM, x, .22 + h / 2, z, false);
        for (let q = 0; q < 5; q++) put(paint(new THREE.SphereGeometry(.034, 5, 4).scale(1, .45, .7).translate(.042, 0, 0).rotateY(q * 1.257 + k), c, .8 + rnd(k, 9) * .35), paintM, x, .22 + h, z, false);
        put(paint(new THREE.SphereGeometry(.02, 5, 4), 0xe8c040), paintM, x, .235 + h, z, false); }
    });
    // 가로등: 기둥은 코드, 머리(등)만 모델 자리(실사 기름등을 기둥 위에 얹음)
    for (const l of lamps) add(new THREE.LatheGeometry([[.17, 0], [.17, .07], [.12, .1], [.1, .3], [.06, .36], [.045, 1.3], [.075, 1.34], [.075, 1.38], [.042, 1.42], [.036, 2.04], [.085, 2.08], [.12, 2.1], [0, 2.1]].map(q => new THREE.Vector2(...q)), 10), post, l.x, 0, l.y);
    this.sc = sc; mergeStatic(town);
    inSlot('lamp', lamps.map(l => at(l.x, l.y, 0, 1, 2.2)), () => { for (const l of lamps) {
      // 등: 위가 넓은 유리 + 모서리 쇠살 + 뾰족 갓. 유리는 밤에만 환함
      const sq = Math.PI / 4, H = 2.12; add(new THREE.CylinderGeometry(.17, .11, .3, 4, 1).rotateY(sq), this.glass, l.x, H + .15, l.y, 0, false);
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) add(new THREE.CylinderGeometry(.011, .011, .31, 4).rotateZ(-a * .137).rotateX(b * .137), post, l.x + a * .101, H + .15, l.y + b * .101, 0, false);
      add(new THREE.CylinderGeometry(.2, .2, .03, 4).rotateY(sq), post, l.x, H + .31, l.y); add(new THREE.ConeGeometry(.19, .16, 4).rotateY(sq), post, l.x, H + .4, l.y); add(new THREE.SphereGeometry(.028, 6, 5), post, l.x, H + .5, l.y, 0, false);
      this.srcs.push({ x: l.x, y: l.y, h: 2.2, c: 0xffa848, r: 6, a: .9, night: true, flick: 0 });
    } });
    inSlot('torch', torches.map(t => at(t.x + .5, t.y + 1.06, 0, 1, 1.2)), () => { for (const t of torches) {
      const x = t.x + .5, y = t.y + 1.06;   // 벽(칸 전체) 남쪽 면에 붙임
      // 벽에 박은 쇠판·팔·고리에 비스듬히 꽂은 횃불(머리는 기름천, 끝은 숯불)
      add(new THREE.BoxGeometry(.13, .34, .03), post, x, 1.35, y - .045, 0, false); add(new THREE.BoxGeometry(.035, .035, .16), post, x, 1.42, y + .03, 0, false); add(new THREE.TorusGeometry(.055, .014, 5, 10).rotateX(Math.PI / 2 + .3), post, x, 1.42, y + .1, 0, false); add(new THREE.BoxGeometry(.03, .03, .12), post, x, 1.24, y + .01, 0, false);
      const tl = (g: THREE.BufferGeometry, m: THREE.Material, h: number) => add(g.translate(0, h, 0).rotateX(.3), m, x, 1.18, y + .03, 0, false);
      tl(new THREE.CylinderGeometry(.038, .026, .46, 7), timber, .23); tl(paint(new THREE.CylinderGeometry(.062, .046, .15, 8), 0x4a3826), paintM, .47); tl(new THREE.CylinderGeometry(.04, .06, .05, 8), ember, .565);
      this.srcs.push({ x, y, h: 2.0, c: 0xff8a3a, r: 6, a: .9, night: false, flick: 1 }); this.flames.push({ x, y, h: 1.75, big: false });
    } });
    // 집 옆 통·상자(CC0 실사 모델만, 대체물 없음): 집마다 한쪽에 통, 반대쪽에 상자
    slot(sc, 'barrel', houses.map(h => at(h.x + (h.v % 2 ? 2.3 : -.3), h.y + 1.6, h.v)), () => {});
    slot(sc, 'crate', houses.map(h => at(h.x + (h.v % 2 ? -.25 : 2.25), h.y + 1.7, Math.PI / 2 + h.v * .3)), () => {});
    slot(sc, 'portal', portals.map(p => at(p.x, p.y)), () => {});   // 포털 틀(모델이 오면). 빛 고리·알갱이는 코드로 남음
    // 포털: 빛나는 고리 + 올라가는 빛
    for (const p of portals) {
      const m = add(new THREE.TorusGeometry(.7, .06, 8, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false }), p.x, .08, p.y, 0, false);
      m.userData.band = bandOf(p.y); this.gates.push({ x: p.x, y: p.y, m }); this.srcs.push({ x: p.x, y: p.y, h: 1, c: 0x7fc8ff, r: 5, a: .7, night: false, flick: 0 });
    }
    // 마을 사람: 2D 그림을 세운 판(그림 128px 중 발 위치 HERO.ay)
    const tl = new THREE.TextureLoader();
    folk.forEach((f, i) => {
      const u = NPCS[`../assets/npc/${f.k}.webp`]; if (!u) return;
      const mat = new THREE.SpriteMaterial({ transparent: true, alphaTest: .3 }); const s = new THREE.Sprite(mat);
      s.center.set(HERO.ax, 1 - HERO.ay); s.scale.setScalar(128 * HERO.scale * PX * 1.15); s.position.set(f.x, 0, f.y); this.sc.add(s); this.folk.push({ s, i });
      tl.loadAsync(u).then(t => { t.colorSpace = THREE.SRGBColorSpace; mat.map = t; mat.needsUpdate = true; }).catch(() => {});
      const sh = add(new THREE.CircleGeometry(.4, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .35, depthWrite: false }), f.x, .02, f.y, 0, false); sh.receiveShadow = false;
    });
  }

  /** 밤 정도로 창 밝기·판 밝기를 맞추고, 가까운 불꽃·분수·포털 알갱이를 뿜음 */
  update(dt: number, time: number, night: number, light: number, fx: Fx3D, px: number, py: number) {
    this.win.emissiveIntensity = .15 + night * .6; this.glass.emissiveIntensity = .12 + night * .75;   // 더 올리면 하얗게 날아감(번짐은 glow3d)
    for (const f of this.folk) (f.s.material as THREE.SpriteMaterial).color.setScalar(light);
    for (const g of this.gates) { g.m.rotation.y = time * .8; g.m.scale.setScalar(1 + Math.sin(time * 3) * .05); }
    this.acc += dt; if (this.acc < .05) return; this.acc = 0;
    const near = (x: number, y: number) => Math.abs(x - px) < 16 && Math.abs(y - py) < 16 && bandOf(y) === bandOf(py);
    for (const f of this.flames) if (near(f.x, f.y)) fx.emit(f.x, f.y, f.h, { n: f.big ? 2 : 1, c: hash(Math.floor(time * 20), f.x | 0, 3) > .5 ? 0xffb040 : 0xff6a20, spd: 8, up: 40, life: .5, size: f.big ? .3 : .2, grow: -.6, spread: f.big ? 8 : 3 });
    for (const f of this.fount) if (near(f.x, f.y)) fx.emit(f.x, f.y, 1.2, { n: 2, c: 0x9fd8ff, spd: 40, up: 50, life: .7, g: 160, size: .1, spark: true });
    for (const g of this.gates) if (near(g.x, g.y)) fx.emit(g.x, g.y, .1, { c: 0xbfe4ff, spd: 20, up: 70, life: 1, size: .16, spread: 30, spark: true });
  }
}
