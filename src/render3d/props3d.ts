// 실시간 3D 마을·소품(2단계): 집(지붕·문·밤에 켜지는 창), 분수, 화로, 가로등, 지하 횃불, 포털, 마을 사람.
// 모양은 고유(오마쥬 원칙). 마을 사람은 3단계 모델 전까지 2D 그림을 세운 판(늘 카메라를 봄).
import * as THREE from 'three';
import { map, W, Tl, houses, lamps, folk, townProps, torches, portals, hash } from '../world/map';
import { HERO } from '../render/hero';
import { PX, type Fx3D } from './fx3d';
import type { Src } from './light3d';
import { drum, seeThru, stucco, tiles } from './see3d.ts';
import { bandOf } from './bands.ts';
import { slot, at, STILL, mergeStatic } from './assets3d';

const NPCS = import.meta.glob('../assets/npc/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

export interface Folk3 { s: THREE.Sprite; i: number }

export class Props3D {
  srcs: Src[] = [];
  folk: Folk3[] = [];
  private win: THREE.MeshStandardMaterial;
  private flames: { x: number; y: number; h: number; big: boolean }[] = [];
  private gates: { x: number; y: number; m: THREE.Mesh }[] = [];
  private fount: { x: number; y: number }[] = [];
  private acc = 0;

  private sc: THREE.Object3D;   // 지금 대체물을 넣는 곳(자리 묶음 또는 장면)
  constructor(sc: THREE.Scene) {
    this.sc = sc;
    /** HF 모델 자리: 대체물은 묶음 안에 그리고, 모델이 오면 assets3d 가 바꿔 끼움 */
    const inSlot = (id: Parameters<typeof slot>[1], ats: THREE.Matrix4[], draw: () => void) => slot(sc, id, ats, g => { this.sc = g; draw(); this.sc = sc; if (id === 'house' || id === 'lamp') mergeStatic(g); else for (const o of g.children) o.userData.band ??= bandOf(o.position.z); });
    const std = (c: number, r = .9, e = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, emissive: e ? c : 0, emissiveIntensity: e });
    this.win = new THREE.MeshStandardMaterial({ color: 0x2a2018, emissive: 0xffb060, emissiveIntensity: 0, roughness: .6 });
    const plaster = std(0xc9b48c), timber = std(0x5a3e28), roof = std(0x7a3b2a, .8), stone = std(0x8f877b), dark = std(0x2a1e16);
    roof.flatShading = true; for (const m of [stucco(plaster), timber, tiles(roof), this.win]) seeThru(m);
    const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, ry = 0, shadow = true) => {
      const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = shadow; o.receiveShadow = true; this.sc.add(o); return o;
    };
    // 집: 2x2 칸(x..x+1, y..y+1) → 회벽 + 기둥 + 네모뿔 지붕 + 문 + 창(밤에 불빛)
    inSlot('house', houses.map(h => at(h.x + 1, h.y + 1)), () => { for (const h of houses) {
      const cx = h.x + 1, cy = h.y + 1, v = h.v;
      add(new THREE.BoxGeometry(1.9, 1.7, 1.9).translate(0, .85, 0), plaster, cx, 0, cy);
      for (const [ox, oy] of [[-.95, -.95], [.95, -.95], [-.95, .95], [.95, .95]]) add(new THREE.BoxGeometry(.16, 1.75, .16).translate(0, .875, 0), timber, cx + ox, 0, cy + oy);
      add(new THREE.BoxGeometry(2.0, .14, 2.0), timber, cx, 1.74, cy);
      add(new THREE.ConeGeometry(1.75, 1.25 + (v % 2) * .25, 4).translate(0, .62, 0), roof, cx, 1.8, cy, Math.PI / 4);
      add(new THREE.BoxGeometry(.5, .95, .06), dark, cx + .3, .48, cy + .96, 0, false);   // 문(카메라 쪽 남면)
      add(new THREE.BoxGeometry(.4, .34, .06), this.win, cx - .45, 1.05, cy + .96, 0, false);
      add(new THREE.BoxGeometry(.06, .34, .4), this.win, cx + .96, 1.05, cy, 0, false);
      const beam = (w: number, hh: number, d: number, x: number, y: number, z: number, rx = 0, rz = 0) => add(new THREE.BoxGeometry(w, hh, d).rotateX(rx).rotateZ(rz), timber, cx + x, y, cy + z);   // 나무 뼈대: 같은 재질이라 한 덩어리로 합쳐짐
      beam(1.9, .1, .1, 0, .38, -.95); beam(.1, .1, 1.9, -.95, .38, 0); beam(.1, .1, 1.9, .95, .38, 0); beam(.98, .1, .1, -.46, .38, .95);   // 기초 위 받침(문 자리는 비움)
      for (const x of [.02, .58]) beam(.07, 1.02, .1, x, .51, .96); beam(.63, .08, .1, .3, 1.03, .96);   // 문틀
      beam(.5, .06, .1, -.45, 1.25, .96); beam(.54, .06, .14, -.45, .85, .97); for (const x of [-.68, -.22]) beam(.05, .4, .1, x, 1.05, .96);   // 앞 창틀
      beam(.1, .06, .5, .96, 1.25, 0); beam(.14, .06, .54, .97, .85, 0); for (const z of [-.23, .23]) beam(.1, .4, .05, .96, 1.05, z);   // 옆 창틀
      for (const k of [1, -1]) { beam(.08, 1.32, .09, .95, 1.06, k * .6, k * .42); beam(.08, 1.32, .09, -.95, 1.06, k * .6, k * .42); }   // 옆벽 버팀대
      add(new THREE.CylinderGeometry(.12, .14, .7, 6).translate(0, .35, 0), stone, cx + .55, 2.1, cy - .45);   // 굴뚝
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
    const town = new THREE.Group(); town.name = 'town'; sc.add(town); this.sc = town; const petal = [0xd85a6a, 0xe8c15a, 0xb07ad8].map(c => std(c, .8)), post = std(0x2a2826, .5);
    for (const p of townProps) if (p.k !== 'brazier') {   // 화단
      add(new THREE.BoxGeometry(1.4, .25, .9).translate(0, .12, 0), stone, p.x, 0, p.y);
      for (let k = 0; k < 6; k++) add(new THREE.SphereGeometry(.16, 6, 5), petal[k % 3], p.x - .5 + k * .2, .3, p.y + (k % 2 - .5) * .3, 0, false);
    }
    const lampHead = std(0xffc070, .4, 1.6);
    // 가로등: 기둥은 코드, 머리(등)만 모델 자리(실사 기름등을 기둥 위에 얹음)
    for (const l of lamps) add(new THREE.CylinderGeometry(.05, .07, 2.2, 6).translate(0, 1.1, 0), post, l.x, 0, l.y);
    this.sc = sc; mergeStatic(town);
    inSlot('lamp', lamps.map(l => at(l.x, l.y, 0, 1, 2.2)), () => { for (const l of lamps) {
      add(new THREE.BoxGeometry(.2, .26, .2), lampHead, l.x, 2.25, l.y, 0, false);
      this.srcs.push({ x: l.x, y: l.y, h: 2.2, c: 0xffa848, r: 6, a: .9, night: true, flick: 0 });
    } });
    inSlot('torch', torches.map(t => at(t.x + .5, t.y + 1.06, 0, 1, 1.2)), () => { for (const t of torches) {
      const x = t.x + .5, y = t.y + 1.06;   // 벽(칸 전체) 남쪽 면에 붙임
      add(new THREE.CylinderGeometry(.04, .05, .5, 5).translate(0, .25, 0), timber, x, 1.2, y, 0, false);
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
    this.win.emissiveIntensity = .15 + night * 1.6;
    for (const f of this.folk) (f.s.material as THREE.SpriteMaterial).color.setScalar(light);
    for (const g of this.gates) { g.m.rotation.y = time * .8; g.m.scale.setScalar(1 + Math.sin(time * 3) * .05); }
    this.acc += dt; if (this.acc < .05) return; this.acc = 0;
    const near = (x: number, y: number) => Math.abs(x - px) < 16 && Math.abs(y - py) < 16 && bandOf(y) === bandOf(py);
    for (const f of this.flames) if (near(f.x, f.y)) fx.emit(f.x, f.y, f.h, { n: f.big ? 2 : 1, c: hash(Math.floor(time * 20), f.x | 0, 3) > .5 ? 0xffb040 : 0xff6a20, spd: 8, up: 40, life: .5, size: f.big ? .3 : .2, grow: -.6, spread: f.big ? 8 : 3 });
    for (const f of this.fount) if (near(f.x, f.y)) fx.emit(f.x, f.y, 1.2, { n: 2, c: 0x9fd8ff, spd: 40, up: 50, life: .7, g: 160, size: .1, spark: true });
    for (const g of this.gates) if (near(g.x, g.y)) fx.emit(g.x, g.y, .1, { c: 0xbfe4ff, spd: 20, up: 70, life: 1, size: .16, spread: 30, spark: true });
  }
}
