// 실시간 3D 마을·소품(2단계): 집(지붕·문·밤에 켜지는 창), 분수, 화로, 가로등, 지하 횃불, 포털, 마을 사람.
// 모양은 고유(오마쥬 원칙). 마을 사람은 3단계 모델 전까지 2D 그림을 세운 판(늘 카메라를 봄).
import * as THREE from 'three';
import { map, W, Tl, houses, lamps, folk, townProps, torches, portals, hash, solidAt } from '../world/map';
import { HERO } from '../render/dir';
import { PX, type Fx3D } from './fx3d';
import type { Src } from './light3d';
import { seeThru, stucco, timbered } from './see3d.ts';
import { bandOf } from './bands.ts';
import { stairs } from './envmap.ts';
import { makePortal, portalTint, PORTAL } from './portal3d.ts';
import { houseGeo } from './house3d';
import { ashlar } from './wall3d';
import { hallSkin } from './hall3d.ts';
import { bedGeo, fountainGeo, JET, lampGeo, stallGeo, TT, waterSkin } from './town3d.ts';
import { slot, at, STILL, mergeStatic } from './assets3d';

const NPCS = import.meta.glob('../assets/npc/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

export interface Folk3 { s: THREE.Sprite; i: number; /** 발밑 그늘 */ sh?: THREE.Object3D }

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
  private gates: { x: number; y: number; c: number }[] = [];
  private fount: { x: number; y: number }[] = [];
  private acc = 0;

  private sc: THREE.Object3D;   // 지금 대체물을 넣는 곳(자리 묶음 또는 장면)
  constructor(sc: THREE.Scene) {
    this.sc = sc;
    /** HF 모델 자리: 대체물은 묶음 안에 그리고, 모델이 오면 assets3d 가 바꿔 끼움 */
    const inSlot = (id: Parameters<typeof slot>[1], ats: THREE.Matrix4[], draw: () => void) => slot(sc, id, ats, g => { this.sc = g; draw(); this.sc = sc; if (id === 'house' || id === 'lamp' || id === 'torch') mergeStatic(g); else for (const o of g.children) o.userData.band ??= bandOf(o.position.z); });
    const std = (c: number, r = .9, e = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, emissive: e ? c : 0, emissiveIntensity: e });
    this.win = new THREE.MeshStandardMaterial({ color: 0x2a2018, emissive: 0xffb060, emissiveIntensity: 0, roughness: .6 });
    const plaster = std(0xc9b48c), timber = std(0x5a3e28), paintM = std(0xffffff, .75);
    paintM.vertexColors = true; this.glass = std(0xc98a48, .35); this.glass.emissive.setHex(0xff9a3c); for (const m of [stucco(plaster), timber, paintM, this.win]) seeThru(m);
    const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, ry = 0, shadow = true) => {
      const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = shadow; o.receiveShadow = true; this.sc.add(o); return o;
    };
    // 집: 2x2 칸(x..x+1, y..y+1). 모양은 house3d.ts(뼈대·회벽·박공 기와지붕·덧창·굴뚝), 창은 밤에 불빛
    { const wm = seeThru(timbered(new THREE.MeshStandardMaterial({ color: 0x8a6240, vertexColors: true, roughness: .9 }))), sm = seeThru(ashlar(new THREE.MeshStandardMaterial({ color: 0x8f877b, vertexColors: true, roughness: 1 }), .4)), bm = seeThru(ashlar(new THREE.MeshStandardMaterial({ color: 0x8a4e38, vertexColors: true, roughness: 1 }), .15)), rm = seeThru(ashlar(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .85 }), .3)), im = seeThru(new THREE.MeshStandardMaterial({ color: 0x3c3a3c, vertexColors: true, roughness: .5, metalness: .4 }));
      inSlot('house', houses.map(h => at(h.x + 1, h.y + 1)), () => { for (const h of houses) {
        const cx = h.x + 1, cy = h.y + 1, g = houseGeo(h.v, ROOFS[h.v % 4]); add(g.wall, plaster, cx, 0, cy); add(g.wood, wm, cx, 0, cy); add(g.stone, sm, cx, 0, cy); add(g.brick, bm, cx, 0, cy); add(g.roof, rm, cx, 0, cy); add(g.iron, im, cx, 0, cy, 0, false); add(g.glass, this.win, cx, 0, cy, 0, false);
        this.srcs.push({ x: cx + .2, y: cy + 1.4, h: 1.2, c: 0xffa848, r: 5, a: .6, night: true, flick: 0 });
      } }); }
    // 분수(FO 칸)
    const kitM = seeThru(hallSkin()), wat = waterSkin();
    const fo: number[] = []; for (let i = 0; i < map.length; i++) if (map[i] === Tl.FO) fo.push(i);
    inSlot('fountain', fo.map(i => at(i % W + .5, Math.floor(i / W) + .5)), () => { for (const i of fo) {
      const x = i % W + .5, y = Math.floor(i / W) + .5;
      const g = fountainGeo(); add(g.kit, kitM, x, 0, y); add(g.water, wat, x, 0, y, 0, false);   // town3d.ts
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
    { const wm = timbered(new THREE.MeshStandardMaterial({ color: 0x8a6240, vertexColors: true, roughness: .9 })), food = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42 }), plant = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide });
      townProps.filter(p => p.k !== 'brazier').forEach((p, n) => { if (n === 0) { const g = stallGeo(), x = p.x + .34; add(g.wood, wm, x, 0, p.y); add(g.kit, kitM, x, 0, p.y); add(g.food, food, x, 0, p.y); } else { const g = bedGeo(); add(g.kit, kitM, p.x, 0, p.y); add(g.plant, plant, p.x, 0, p.y); } }); }
    const lampG = lampGeo(); for (const l of lamps) add(lampG.kit, kitM, l.x, 0, l.y, hash(Math.floor(l.x), Math.floor(l.y), 91) * .4);
    this.sc = sc; mergeStatic(town);
    inSlot('lamp', lamps.map(l => at(l.x, l.y, 0, 1, 2.2)), () => { for (const l of lamps) {
      add(lampG.glass, this.glass, l.x, 0, l.y, hash(Math.floor(l.x), Math.floor(l.y), 91) * .4, false);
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
    slot(sc, 'portal', portals.filter(p => !p.stair).map(p => at(p.x, p.y)), () => {});   // 포털 틀(모델이 오면). 빛 고리·알갱이는 코드로 남음
    // 포털: 빛나는 고리 + 올라가는 빛
    const up = stairs();
    for (const p of portals) {
      if (p.stair) continue;   // 지하던전 층 사이는 계단(envmap·depth3d)
      const ok = [0, 1, 2, 3].map(i => { const a = i * Math.PI / 2 + Math.PI / 4, x = p.x + Math.cos(a) * PORTAL.stoneR, y = p.y + Math.sin(a) * PORTAL.stoneR; return !up.some(s => Math.hypot(s.x - x, s.y - y) < 1.7) && [-.25, .25].every(d => !solidAt(x + d, y) && !solidAt(x, y + d)); });   // 벽·물·계단에 걸리는 선돌은 세우지 않음
      const m = makePortal(p.lv, this.gates.length + 1, ok, TT); m.position.set(p.x, 0, p.y); m.userData.band = bandOf(p.y); sc.add(m);
      this.gates.push({ x: p.x, y: p.y, c: portalTint(p.lv) }); this.srcs.push({ x: p.x, y: p.y, h: 1, c: portalTint(p.lv), r: 5, a: .45, night: false, flick: 0 });
    }
    // 마을 사람: 2D 그림을 세운 판(그림 128px 중 발 위치 HERO.ay)
    const tl = new THREE.TextureLoader();
    folk.forEach((f, i) => {
      const u = NPCS[`../assets/npc/${f.k}.webp`]; if (!u) return;
      const mat = new THREE.SpriteMaterial({ transparent: true, alphaTest: .3 }); const s = new THREE.Sprite(mat);
      s.center.set(HERO.ax, 1 - HERO.ay); s.scale.setScalar(128 * HERO.scale * PX * 1.15); s.position.set(f.x, 0, f.y); this.sc.add(s); this.folk.push({ s, i });
      tl.loadAsync(u).then(t => { t.colorSpace = THREE.SRGBColorSpace; mat.map = t; mat.needsUpdate = true; }).catch(() => {});
      const f3 = this.folk[this.folk.length - 1], sh = f3.sh = add(new THREE.CircleGeometry(.4, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .35, depthWrite: false }), f.x, .02, f.y, 0, false); sh.receiveShadow = false;
    });
  }

  /** 밤 정도로 창 밝기·판 밝기를 맞추고, 가까운 불꽃·분수·포털 알갱이를 뿜음 */
  update(dt: number, time: number, night: number, light: number, fx: Fx3D, px: number, py: number) {
    this.win.emissiveIntensity = .15 + night * .6; this.glass.emissiveIntensity = .12 + night * .75;   // 더 올리면 하얗게 날아감(번짐은 glow3d)
    for (const f of this.folk) (f.s.material as THREE.SpriteMaterial).color.setScalar(light);
    TT.value = time; this.acc += dt; if (this.acc < .05) return; this.acc = 0;
    const near = (x: number, y: number) => Math.abs(x - px) < 16 && Math.abs(y - py) < 16 && bandOf(y) === bandOf(py);
    for (const f of this.flames) if (near(f.x, f.y)) fx.emit(f.x, f.y, f.h, { n: f.big ? 2 : 1, c: hash(Math.floor(time * 20), f.x | 0, 3) > .5 ? 0xffb040 : 0xff6a20, spd: 8, up: 40, life: .5, size: f.big ? .3 : .2, grow: -.6, spread: f.big ? 8 : 3 });
    for (const f of this.fount) if (near(f.x, f.y)) { const a = Math.floor(Math.random() * JET.n) / JET.n * Math.PI * 2; fx.emit(f.x + Math.cos(a) * JET.r1, f.y + Math.sin(a) * JET.r1, JET.y1, { n: 1, c: 0xa8c8d0, spd: 14, up: 26, life: .35, g: 160, size: .05, spark: true }); };
    for (const g of this.gates) if (near(g.x, g.y)) fx.emit(g.x, g.y, .1, { c: g.c, spd: 14, up: 46, life: 1.3, size: .07, spread: 26, spark: true });
  }
}
