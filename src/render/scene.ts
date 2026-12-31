// 장면 구성: 지면 청크 → 그림자/표식 → 깊이 정렬 오브젝트 → 이펙트 → 조명(곱하기) → 비네트
import { mercOf } from '../data/band';
import { band } from '../game/band';
import { SOUL } from '../data/soul';
import { STYLE } from './style';
import { loadProps } from './props';
import { sheetFor, sweepSheets, dir8, sheetCol, type DirSheet } from './sprites';
import { ColorMatrixFilter } from 'pixi.js';
import { Application, Assets, Container, Sprite, Graphics, RenderTexture, Text, TextStyle, Texture } from 'pixi.js';
import { mercUrl, lootUrl } from './icons';
const NPCS = import.meta.glob('../assets/npc/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const NPCURL = NPCS['../assets/npc/merchant.webp'];
import { map, W, H, zoneAt, Tl, houses, lamps, folk, townProps, decos, hash, torches, portals } from '../world/map';
import { MD, IT } from '../data/defs';
import { GRADE } from '../data/content';
import { DP, spikeAt, gasOn, isLit, DEPTHS } from '../game/depths'; import { W as MW } from '../world/map';
import { P, NPC, START, mons, loots, fx, proj, moving, type Mon, type Fx } from '../game/state';
import { PT, petOn } from '../game/pet';
/** 05 동료 임시 그림: 늑대 시트 재사용 → 새 시트가 생기면 이 키만 바꾼다 */
const PET_SHEET = 'wolf', PET_SCALE = .55, PET_TINT = 0xffb070;
import * as A from './art';
import { bakeHero, releaseHero, heroCol, heroDir, heroLayers, HERO, type HeroLayers, type HeroBake } from './hero';
import { CLASSIC_KEY, atkProg } from './dir';
import { glowOf, ringOf, pulseK, type Glow } from './glow'; import { burstOf } from '../render3d/enchtier';
import { bakeKnight, bakeMonster, merchant, mirrorOf, type KnightSet, type KnightLook } from './chars';
import { paintBake } from './paint';
// 고전 도트 화면(2026-12-10부터 기본 끔: 3D 고해상 그림이 계단식 확대로 뭉개짐): 화면 1px = 그림 1px 해상도로 그리고 계단식 확대 → 옛 PC 게임 질감 + 고해상도 폰에서 가벼움. ?px=0.75 등으로 시험
export { CLASSIC_KEY };
let classicOn = false; try { classicOn = localStorage.getItem(CLASSIC_KEY) === '1'; } catch { /* 기본 끔 */ }
const qpx = new URLSearchParams(location.search).get('px');
const PX = qpx !== null ? +qpx : classicOn ? 1 : 0;
const PAINT = !classicOn && !/[?&]nopaint/.test(location.search);   // 붓질(풍경화) 필터는 고전 화면이 꺼졌을 때만
import { loadGroundTex, bakeChunk, bakeChunkGen, CH, CX0, CX1, CY0, CY1 } from './ground';
import { chunkPlan, RING } from './chunks';
import { gp, grect } from '../rot';

export const iso = (x: number, y: number) => ({ x: (x - y) * 32, y: (x + y) * 16 });
const unIso = (sx: number, sy: number) => ({ x: sx / 64 + sy / 32, y: sy / 32 - sx / 64 });
// 긴 그림자: 실루엣을 검게 눌러 왼쪽 아래(해 반대편)로 눕힌다
const CAST_A = .42;
function castOf(cs: Sprite, src: Sprite) {
  cs.texture = src.texture; cs.anchor.copyFrom(src.anchor); cs.position.copyFrom(src.position); cs.tint = 0x000000;
  cs.scale.set(src.scale.x, -Math.abs(src.scale.y) * .42); cs.skew.set(-.75, 0); if (cs.alpha === 1) cs.alpha = CAST_A;
}
const hex = (c: string) => parseInt(c.slice(1), 16);
const lerpC = (a: number, b: number, t: number) => {
  const ar = a >> 16 & 255, ag = a >> 8 & 255, ab = a & 255, br = b >> 16 & 255, bg = b >> 8 & 255, bb = b & 255;
  return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t);
};
const mulC = (a: number, b: number) => ((((a >> 16 & 255) * (b >> 16 & 255) / 255) | 0) << 16) | ((((a >> 8 & 255) * (b >> 8 & 255) / 255) | 0) << 8) | (((a & 255) * (b & 255) / 255) | 0);

interface Obj { s: Sprite; sx: number; sy: number; r: number; sh?: Sprite; cs?: Sprite }
interface Part { s: Sprite; x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; g: number; grow: number; a0: number; on: boolean }

const BURST = { puff: 0xc8e060, icicle: 0xc0e8ff, gush: 0xff7a30, blades: 0xc8a0f0 };
export class Scene {
  app = new Application();
  world = new Container(); fxw = new Container(); ground = new Container(); decal = new Container(); castL = new Container(); objs = new Container(); fxl = new Container(); top = new Container();
  lightLayer = new Container(); lightRT!: RenderTexture; lightSpr!: Sprite; vign!: Sprite; ambientG = new Graphics();
  whiteF = (() => { const f = new ColorMatrixFilter(); f.matrix = [.3, 0, 0, 0, .7, 0, .3, 0, 0, .7, 0, 0, .3, 0, .7, 0, 0, 0, 1, 0]; return f; })();   // 맞은 순간 하얀 실루엣
  statics: Obj[] = []; zoom = 1.0; cam = { x: 0, y: 0 }; time = 60; shake = 0;
  T: Record<string, A.Art> = {}; knight!: KnightSet; lookKey = ''; heroKey = ''; monTex: Record<string, A.Art[]> = {};
  pGlow = new Sprite(); pRing = new Sprite(); heroGlow: HeroBake | null = null; glow: Glow = glowOf(0);   // 11 강화 빛
  player = new Sprite(); pShadow = new Sprite(); pCast = new Sprite(); npcS = new Sprite();
  bandE = new Map<string, Sprite>();   // 179 용병
  monS = new Map<number, { s: Sprite; sh: Sprite; cs: Sprite; d: number; px: number; py: number }>(); sheets: Record<string, DirSheet> = {}; heroL: Record<string, HeroLayers> = {}; hero: (HeroBake & { cls: string }) | null = null; lootS = new Map<number, Sprite>(); petE: { s: Sprite; sh: Sprite; d: number; px: number; py: number } | null = null;
  parts: Part[] = []; nums: { t: Text; x: number; y: number; life: number; vy: number }[] = [];
  folkS: { c: Container; say: Text; t: number; i: number }[] = [];
  bars = new Graphics(); tgtRing = new Sprite(); hovRing = new Sprite(); destRing = new Sprite(); tgtName!: Text; npcName!: Text;
  lights: { x: number; y: number; r: number; c: number; a: number; night?: boolean; flick?: number }[] = [];
  glowS: { s: Sprite; night: number; flick: number; base: number }[] = [];
  projS: Sprite[] = []; hover: Mon | null = null; chunks: { cx: number; cy: number; done: boolean; busy?: boolean; gen?: Generator<void, Texture | null>; spr?: Sprite }[] = [];
  zoneTint = 0xffffff; nightK = 0;
  torchP: { x: number; y: number }[] = []; portalP: { x: number; y: number }[] = []; portalT: { t: Text; x: number; y: number }[] = [];
  rings: { s: Sprite; life: number; max: number; s0: number; s1: number; a: number }[] = [];

  async init(host: HTMLElement, progress: (p: number, msg: string) => void) {
    await this.app.init({ resizeTo: host, antialias: !PX, backgroundColor: 0x07060a, resolution: PX || Math.min(3, devicePixelRatio || 1), autoDensity: true, preference: 'webgl' });
    host.prepend(this.app.canvas); if (PX) this.app.canvas.style.imageRendering = 'pixelated';
    this.app.stage.addChild(this.world, this.lightLayerSpriteHolder(), this.fxw, this.top);
    this.veil.tint = 0x07060a; this.veil.visible = false; this.veil.eventMode = 'none'; this.top.addChild(this.veil);
    this.world.addChild(this.ground, this.castL, this.decal, this.objs);
    { const cm = new ColorMatrixFilter(); cm.saturate(-.06, false); this.world.filters = [cm]; }   // 화풍: 채도 낮춘 자연색
    this.fxw.addChild(this.fxl);
    this.objs.sortableChildren = true;
    progress(.05, '빛과 그림자를 준비하는 중');
    const t = this.T;
    t.dot = A.softDot(); t.light = A.lightTex(); t.shadow = A.shadowTex(); t.spark = A.sparkTex();
    t.ringR = A.ringTex('#ff5a4a'); t.ringW = A.ringTex('rgba(255,255,255,.8)'); t.ringJ = A.ringTex('#4fffc0');
    await tick();
    progress(.12, '숲과 바위를 그리는 중');
    for (let i = 0; i < 6; i++) { t['oak' + i] = A.oak(i); t['pine' + i] = A.pine(i); }
    for (let i = 0; i < 3; i++) t['doak' + i] = A.oak(i + 10, true);
    for (let i = 0; i < 4; i++) { t['rock' + i] = A.rock(i, '#3a2c28'); t['house' + i] = A.house(i); }
    Object.assign(t, await loadProps()); await loadGroundTex();   // Blender 그림(붓질은 tools/art/paint.py 로 미리 구움)
    for (let i = 0; i < 6; i++) t['ruin' + i] = A.block(i, 28 + i * 9, ['#9a9388', '#6d675f', '#4f4a44'], true, false, i % 3 === 0 ? 1 : .4);
    t.twall = A.block(99, 34, ['#b3aa9c', '#857d72', '#615a52'], false, true, 0);
    t.fountain = A.fountain(); t.lamp = t.lamp0 ?? A.lamp();   /* 렌더 소품(props.py lamp·portal·torch)이 있으면 그 그림 */ t.npc = merchant(); if (NPCURL) Assets.load(NPCURL).then((tx: Texture) => { t.npc = { tex: tx, ax: HERO.ax, ay: HERO.ay, sc: HERO.scale }; }).catch(() => {});   /* 렌더 상인(tools/art/packnpc.sh), 실패면 코드 그림 */ t.portal = t.portal0 ?? A.portal(); t.torch = t.torch0 ?? A.torch();
    for (let i = 0; i < 4; i++) t['dwall' + i] = A.block(200 + i, 20 + i * 4, ['#4e4860', '#36303f', '#24202c'], i % 2 === 0, false, 0);
    await tick();
    progress(.22, '괴물들을 깨우는 중');
    for (const k in MD) this.monTex[k] = bakeMonster(k, MD[k].col, MD[k].sz);
    for (const id of ['gold', ...Object.keys(IT)]) t['loot_' + id] = A.lootIcon(id, id === 'gold' ? '#e8c15a' : IT[id].col, id === 'gold' ? 'gold' : IT[id].k);
    for (const id of ['gold', ...Object.keys(IT)]) {   // 렌더 아이콘이 있으면 바닥 전리품도 그 그림(불러오기 실패면 코드 그림 유지)
      const u = lootUrl(id, P.cls); if (u) Assets.load(u).then((tx: Texture) => { tx.source.scaleMode = 'nearest'; t['loot_' + id] = { tex: tx, ax: .5, ay: .82, sc: .5 }; }).catch(() => {});
    }
    this.rebakeKnight();
    await tick();
    this.buildStatics();
    // 지면: 플레이어 주변 청크 먼저
    for (let cy = CY0; cy <= CY1; cy++) for (let cx = CX0; cx <= CX1; cx++) this.chunks.push({ cx, cy, done: false });
    const pp = iso(P.x, P.y); this.cam.x = pp.x; this.cam.y = pp.y - 30;
    { const vis = chunkPlan(this.chunks, this.cam.x, this.cam.y, this.app.screen.width / 2 / this.zoom, this.app.screen.height / 2 / this.zoom, CH).visMissing;   // 첫 화면 청크만 로딩 중에 굽고 나머지는 게임 중 조금씩
      for (let i = 0; i < vis.length; i++) { this.finishChunk(vis[i]); progress(.3 + .6 * (i + 1) / vis.length, '대지를 펼치는 중'); await tick(); } }
    this.setupDynamic();
    this.resize(); this.app.renderer.on('resize', () => this.resize());
    progress(1, '준비 완료');
  }
  lightLayerSpriteHolder() { this.lightSpr = new Sprite(Texture.WHITE); this.lightSpr.blendMode = 'multiply'; return this.lightSpr; }
  resize() {
    const w = this.app.screen.width, h = this.app.screen.height;
    this.lightRT?.destroy(true);
    this.lightRT = RenderTexture.create({ width: Math.ceil(w / 2), height: Math.ceil(h / 2), resolution: 1 });
    this.lightSpr.texture = this.lightRT; this.lightSpr.width = w; this.lightSpr.height = h; this.veil.width = w; this.veil.height = h;
    if (!this.vign) {
      const v = A.bake(256, 256, 0, 0, g => { const gr = g.createRadialGradient(128, 128, 60, 128, 128, 182); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.75)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
      this.vign = new Sprite(v.tex); this.top.addChildAt(this.vign, 0);
    }
    this.vign.width = w; this.vign.height = h;
  }
  /** 시험용: 바닥 청크 픽셀 해시(FNV, 붓질 전 원본). 굽기 방식을 바꿔도 그림이 같은지 확인 */
  groundHash(list: [number, number][]) {
    let h = 2166136261;
    for (const [cx, cy] of list) { const t = bakeChunk(cx, cy); if (!t) { h = Math.imul(h ^ 7, 16777619); continue; } const cv = t.source.resource as HTMLCanvasElement, d = cv.getContext('2d')!.getImageData(0, 0, CH, CH).data; for (let i = 0; i < d.length; i += 3) h = Math.imul(h ^ d[i], 16777619); t.destroy(true); }
    return (h >>> 0).toString(16);
  }
  /** 측정용: 화면에 걸친 청크 중 아직 안 구운 수(holes), 둘레에 남은 굽기(pending), 바닥 텍스처 수(tex) */
  chunkStat() {
    const hw = this.app.screen.width / 2 / this.zoom, hh = this.app.screen.height / 2 / this.zoom;
    const vis = chunkPlan(this.chunks, this.cam.x, this.cam.y, hw, hh, CH), ring = chunkPlan(this.chunks, this.cam.x, this.cam.y, hw + RING.x * CH, hh + RING.y * CH, CH);
    return { holes: vis.visMissing.length, pending: ring.visMissing.length, tex: this.ground.children.length, bakeMs: this.bakeMs, forced: this.forced, maxStream: this.maxStream, stepMax: this.stepMax.map(Math.round) };
  }
  // 바닥 청크 스트리밍(chunks.ts): 화면 청크는 바로, 둘레는 프레임 예산 안에서 한 줄씩, 먼 청크는 텍스처 해제
  placeChunk(c: Scene['chunks'][number], tex: Texture | null) {
    c.done = true; c.busy = false; c.gen = undefined;
    if (tex && PAINT) { const p = paintBake(this.app.renderer, tex, 1); if (p !== tex) { tex.destroy(true); tex = p; } }
    if (tex) { const s = new Sprite(tex); s.position.set(c.cx * CH, c.cy * CH); this.ground.addChild(s); c.spr = s; }
  }
  finishChunk(c: Scene['chunks'][number]) {
    if (!c.gen) { this.placeChunk(c, bakeChunk(c.cx, c.cy)); return; }
    let r = c.gen.next(); while (!r.done) r = c.gen.next(); this.placeChunk(c, r.value);
  }
  sweepT = 10; pins: { x: number; y: number }[] = []; pinT = 0; veilA = 0; veil = new Sprite(Texture.WHITE);   // veil: 순간이동 직후 바닥을 굽는 동안 덮는 검은 막
  bakeMs = 0; forced = 0; maxStream = 0; stepMax = [0, 0, 0];   // 측정용: 가장 긴 단계(첫 단계, 나머지 단계, 붙이기·붓질)   // 측정용: 바닥 굽기에 쓴 누적 시간
  streamGround(sw: number, sh: number, dt = 1 / 60) {
    const hw = sw / 2 / this.zoom, hh = sh / 2 / this.zoom;
    if (!this.pinT || this.time > this.pinT) {   // 순간이동 도착 화면: 마을(귀환·부활) + 8칸 안 포털의 도착점. 0.5초마다 갱신
      this.pinT = this.time + .5; const s = iso(START.x, START.y); this.pins = [{ x: s.x, y: s.y - 30 }];
      for (const po of portals) if (Math.hypot(po.x - P.x, po.y - P.y) < 8) { const d = iso(po.to.x, po.to.y); this.pins.push({ x: d.x, y: d.y - 30 }); }
    }
    let pl = chunkPlan(this.chunks, this.cam.x, this.cam.y, hw, hh, CH, this.pins);
    if (pl.visMissing.length) {   // 미리 못 구운 곳으로 순간이동: 멈추지 않고 화면을 어둡게 덮은 채 큰 예산으로 나눠 굽기
      if (!this.veilA) this.forced += pl.visMissing.length;
      this.veilA = 1; const t1 = performance.now();
      while (pl.visMissing.length && performance.now() - t1 < 30) {
        const k = pl.visMissing[0]; k.busy = true; k.gen ||= bakeChunkGen(k.cx, k.cy);
        const r = k.gen.next(); if (r.done) { this.placeChunk(k, r.value); pl = chunkPlan(this.chunks, this.cam.x, this.cam.y, hw, hh, CH, this.pins); }
      }
      this.bakeMs += performance.now() - t1; this.veil.alpha = 1; this.veil.visible = true; return;
    }
    if (this.veilA > 0) { this.veilA = Math.max(0, this.veilA - dt * 4); this.veil.alpha = this.veilA; this.veil.visible = this.veilA > 0; }
    for (const k of pl.unload) { k.gen = undefined; k.busy = false; k.done = false; if (k.spr) { k.spr.destroy({ texture: true, textureSource: true }); k.spr = undefined; } }
    const t0 = performance.now(), budget = Math.max(pl.near ? 10 : 4, dt * 1000 * (pl.near ? .3 : .15));   // 느린 기기(프레임이 길면)는 예산도 늘려 둘레를 따라잡음
    while (pl.next && performance.now() - t0 < budget) {
      const k = pl.next; k.busy = true; const first = !k.gen; k.gen ||= bakeChunkGen(k.cx, k.cy);
      const s0 = performance.now(), r = k.gen.next(), s1 = performance.now(); this.stepMax[first ? 0 : 1] = Math.max(this.stepMax[first ? 0 : 1], s1 - s0);
      if (r.done) { this.placeChunk(k, r.value); this.stepMax[2] = Math.max(this.stepMax[2], performance.now() - s1); pl = chunkPlan(this.chunks, this.cam.x, this.cam.y, hw, hh, CH, this.pins); }
    }
    for (const k of this.chunks) if (k.busy && k !== pl.next && !k.done) { k.busy = false; k.gen = undefined; }   // 둘레를 벗어난 굽던 청크는 버림
    this.bakeMs += performance.now() - t0; this.maxStream = Math.max(this.maxStream, performance.now() - t0);
  }
  rebakeKnight() {
    const w = P.wep ? IT[P.wep.id] : null, a = P.arm ? IT[P.arm.id] : null;
    const L: KnightLook = {
      armor: a ? a.col : '#6b5340', trim: '#e8c15a', weapon: w ? w.col : '#999999', wlen: w ? (w.atk! >= 20 ? 34 : w.atk! >= 15 ? 31 : w.atk! >= 8 ? 26 : 18) : 0,
      glow: glowOf(P.wep?.e || 0, P.wep?.id).c, shield: P.cls === 'knight' || P.cls === 'lord', cls: P.cls,
    };
    const lk = JSON.stringify(L), keep = this.hero?.cls === P.cls && this.heroKey === lk;   // 구운 주인공이 지금 모습 그대로면 원본 시트 불필요(풀어둔 큰 시트를 다시 부르지 않음)
    const hl = keep ? undefined : heroLayers(P.cls, this.heroL);
    const key = lk + (hl ? '+h' : ''); if (key === this.lookKey) return; this.lookKey = key;
    if (!L.wlen) { L.wlen = 1; L.weapon = '#d8c0a0'; }
    if (P.cls === 'archer') L.weapon = w ? (w.atk! >= 20 ? '#ff8a3d' : w.atk! >= 15 ? '#e8eef8' : w.atk! >= 8 ? '#c8a060' : '#8a6438') : '#8a6438';
    if (P.cls === 'mage') L.weapon = w ? (w.atk! >= 20 ? '#ff7a3d' : w.atk! >= 15 ? '#e8f0ff' : w.atk! >= 8 ? '#b88aff' : '#7fd0ff') : '#7fd0ff';
    if (P.cls !== 'knight' && P.cls !== 'lord' && !a) L.armor = P.cls === 'archer' ? '#6a7a3a' : '#4a3a9a';
    this.knight = bakeKnight(L);
    this.glow = glowOf(P.wep?.e || 0, P.wep?.id);
    if (hl) { this.hero?.tex.forEach(t => t.destroy(true)); this.hero = { cls: P.cls, ...bakeHero(this.app.renderer, hl, { ...L, cls: P.cls, glow: null }) };
      this.heroGlow?.tex.forEach(t => t.destroy(true)); this.heroGlow = L.glow ? bakeHero(this.app.renderer, hl, { ...L, cls: P.cls }, true) : null;
      this.heroKey = lk; if (!hl.body) releaseHero(P.cls, this.heroL); }   // 조각 시트(큰 칸)는 구운 뒤 원본을 GPU에서 풀어 메모리 약 1/3로. 장비가 바뀌면 다시 불러 굽고, 그동안 이전 모습 유지
  }
  addStatic(art: A.Art, x: number, y: number, key: number, shadow?: [number, number, number, number]) {
    const s = new Sprite(art.tex); s.anchor.set(art.ax, art.ay); const p = iso(x, y); s.position.set(p.x, p.y); s.zIndex = key;
    this.objs.addChild(s); const o: Obj = { s, sx: p.x, sy: p.y, r: Math.max(s.width, s.height) };
    if (shadow) { const sh = new Sprite(this.T.shadow.tex); sh.anchor.set(.5); sh.position.set(p.x + shadow[0] * .3, p.y + shadow[1] * .3); sh.width = shadow[2] * .55; sh.height = shadow[3] * .55; sh.alpha = .7; this.decal.addChild(sh); o.sh = sh; }
    const cs = new Sprite(); castOf(cs, s); const jr = hash(Math.floor(x * 7), Math.floor(y * 7), 77);   // 그림자 길이·각도를 조금씩 달리해 숲 가장자리가 계단처럼 보이지 않게
    cs.skew.x += (jr - .5) * .5; cs.scale.y *= .75 + jr * .5; cs.alpha = CAST_A * .8; this.castL.addChild(cs); o.cs = cs;
    this.statics.push(o); return o;
  }
  buildStatics() {
    const t = this.T;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = map[y * W + x], z = zoneAt(x, y), h = hash(x, y, 31), cx = x + .5 + (h - .5) * .2, cy = y + .5 + (hash(x, y, 32) - .5) * .2;
      if (k === Tl.TR) {
        const art = z >= 2 ? (h < .7 ? t['pine' + Math.floor(h * 8.5) % 6] : t['doak' + Math.floor(h * 30) % 3]) : t['oak' + Math.floor(h * 6)];
        if ((z < 2 ? hash(x, y, 33) < STYLE.veg.fieldTreeToGrass : z === 2 && hash(x, y, 33) < STYLE.veg.forestTreeToGrass) && t['deco_grass0']) this.addStatic(t['deco_grass' + Math.floor(h * 4)], cx, cy, cx + cy);
        else this.addStatic(art, cx, cy, cx + cy, z < 2 ? STYLE.veg.fieldTreeShade : [18, 8, 100, 36]);
      } else if (k === Tl.WL) this.addStatic(z === 0 ? t.twall : z === 6 && t.pillar0 ? t['pillar' + Math.floor(h * 4)] : t['ruin' + Math.floor(h * 6)], x + .5, y + .5, x + y + 1, [10, 6, 80, 30]);   // 2장 외곽: 무너진 기둥
      else if (k === Tl.RK) this.addStatic(t['rock' + Math.floor(h * 4)], cx, cy, cx + cy, [10, 4, 70, 26]);
      else if (k === Tl.FO) this.addStatic(t.fountain, x + .5, y + .5, x + y + 1);
      else if (k === Tl.DW && z === 7 && y >= 158 && x > 6 && x < W - 7 && t.pillar0) this.addStatic(t['pillar' + Math.floor(h * 4)], x + .5, y + .5, x + y + 1, [8, 6, 70, 26]);   // 수몰 왕궁 홀 기둥
      else if (k === Tl.DW) this.addStatic(t['dwall' + Math.floor(h * 4)], x + .5, y + .5, x + y + 1, [8, 6, 70, 26]);
    }
    for (const hs of houses) this.addStatic(t['house' + hs.v], hs.x + 1, hs.y + 1, hs.x + hs.y + 2.6, [26, 18, 200, 90]);
    for (const tp of townProps) {   // 렌더 그림(props.py bed·brazier)이 있을 때만
      const art = t[tp.k + (tp.k === 'bed' ? Math.floor(hash(Math.floor(tp.x), Math.floor(tp.y), 41) * 3) : Math.floor(tp.x) % 2)]; if (!art) continue;
      this.addStatic(art, tp.x, tp.y, tp.x + tp.y, tp.k === 'bed' ? [20, 10, 150, 60] : [8, 6, 50, 20]);
      if (tp.k === 'brazier') { const p = iso(tp.x, tp.y); this.lights.push({ x: p.x, y: p.y - 40, r: 150, c: 0xff9040, a: 1, flick: 1 }); }
    }
    for (const l of lamps) {
      this.addStatic(t.lamp, l.x + .5, l.y + .5, l.x + l.y + 1);
      const p = iso(l.x + .5, l.y + .5); this.lights.push({ x: p.x, y: p.y - 70, r: 190, c: 0xffb460, a: 1, flick: 1 });
      this.addGlow(p.x, p.y - 67, 0xffc860, .9, 1, 1);
    }
    for (const hs of houses) {
      const p = iso(hs.x + 1, hs.y + 1);
      for (const [ox, oy] of [[-46, -30], [-18, -16], [46, -30]]) { this.lights.push({ x: p.x + ox, y: p.y + oy + 10, r: 90, c: 0xffa848, a: .9, night: true }); this.addGlow(p.x + ox, p.y + oy - 4, 0xffc070, .55, 1, .3); }
    }
    const fp = iso(15.5, 40.5); this.lights.push({ x: fp.x, y: fp.y - 20, r: 160, c: 0x7cc8ff, a: .6 });
    // 지하: 벽 횃불, 포털
    for (const tc of torches) {
      const p = iso(tc.x + .5, tc.y + .5); const s = new Sprite(t.torch.tex); s.anchor.set(t.torch.ax, t.torch.ay); s.position.set(p.x, p.y - 34); s.zIndex = tc.x + tc.y + 1.05; this.objs.addChild(s);
      this.lights.push({ x: p.x, y: p.y - 50, r: 170, c: 0xff9a40, a: 1, flick: 1 }); this.addGlow(p.x, p.y - 60, 0xffa040, .8, 0, 1); this.torchP.push({ x: p.x, y: p.y - 62 });
    }
    for (const po of portals) {
      this.addStatic(t.portal, po.x, po.y, po.x + po.y + .3);
      const p = iso(po.x, po.y); this.lights.push({ x: p.x, y: p.y - 40, r: 200, c: 0xa070ff, a: 1, flick: 1 }); this.addGlow(p.x, p.y - 40, 0xb080ff, .7, 0, 1); this.portalP.push({ x: p.x, y: p.y });
      const st = new TextStyle({ fontFamily: 'Gowun Dodum, sans-serif', fontSize: 13, fontWeight: '700', fill: '#d8c0ff', stroke: { color: '#000000', width: 4, join: 'round' } });
      const tx = new Text({ text: po.lv ? `${po.n} (Lv ${po.lv})` : po.n, style: st, resolution: 2 }); tx.anchor.set(.5, 1); this.top.addChild(tx); this.portalT.push({ t: tx, x: p.x, y: p.y - 112 });
    }
    const tbl: Record<string, string> = {};
    for (const d of decos) {
      const key = d.kind + Math.floor(d.v * 3) % 4; if (!tbl[key]) { tbl[key] = key; if (!t['deco_' + key]) t['deco_' + key] = A.deco(d.kind, d.v); }   // 렌더 그림이 있으면 그대로
      const o = this.addStatic(t['deco_' + key], d.x, d.y, d.x + d.y - .2, d.kind === 'deadtree' ? [14, 6, 70, 24] : undefined);
      const p = iso(d.x, d.y);
      if (d.kind === 'vent') { this.lights.push({ x: p.x, y: p.y, r: 110, c: 0xff5a1a, a: .9, flick: 1 }); this.addGlow(p.x, p.y, 0xff7a2a, .7, 0, 1); o.s.zIndex = -1; }
      if (d.kind === 'mush' && d.v % 2 > 1) { this.lights.push({ x: p.x, y: p.y - 8, r: 70, c: 0x40e0ff, a: .8, night: true }); }
    }
  }
  addGlow(x: number, y: number, c: number, a: number, night: number, flick: number) {
    const s = new Sprite(this.T.dot.tex); s.anchor.set(.5); s.position.set(x, y); s.tint = c; s.blendMode = 'add'; s.scale.set(.9); s.zIndex = 99999;
    this.fxl.addChild(s); this.glowS.push({ s, night, flick, base: a });
  }
  setupDynamic() {
    const T = this.T;
    for (const r of [this.destRing, this.hovRing, this.tgtRing]) { r.anchor.set(.5); this.decal.addChild(r); r.visible = false; }
    this.destRing.texture = T.ringJ.tex; this.hovRing.texture = T.ringW.tex; this.tgtRing.texture = T.ringR.tex;
    this.pShadow.texture = T.shadow.tex; this.pShadow.anchor.set(.5); this.pShadow.width = 46; this.pShadow.height = 20; this.decal.addChild(this.pShadow);
    this.objs.addChild(this.player, this.npcS); this.castL.addChild(this.pCast);
    this.npcS.texture = T.npc.tex; this.npcS.anchor.set(T.npc.ax, T.npc.ay); this.npcS.scale.set(T.npc.sc ?? 1); const np = iso(NPC.x, NPC.y); this.npcS.position.set(np.x, np.y); this.npcS.zIndex = NPC.x + NPC.y;
    const ns = new Sprite(T.shadow.tex); ns.anchor.set(.5); ns.width = 46; ns.height = 20; ns.position.set(np.x, np.y + 2); this.decal.addChild(ns);
    this.lights.push({ x: np.x + 15, y: np.y - 48, r: 110, c: 0xffd070, a: .9, flick: 1 });
    const st = (sz: number, c = '#ffffff') => new TextStyle({ fontFamily: 'Gowun Dodum, sans-serif', fontSize: sz, fontWeight: '700', fill: c, stroke: { color: '#000000', width: 4, join: 'round' } });
    this.npcName = new Text({ text: '머천트 휴고', style: st(13, '#e8c15a'), resolution: 2 }); this.npcName.anchor.set(.5, 1); this.npcName.position.set(np.x, np.y - 82); this.top.addChild(this.npcName);
    folk.forEach((f, i) => {   // 마을 사람: 렌더 그림(packnpc.sh) 불러온 뒤 배치
      const u = NPCS[`../assets/npc/${f.k}.webp`]; if (!u) return;
      const p = iso(f.x, f.y), c = new Container(); c.position.set(p.x, p.y); c.zIndex = f.x + f.y; this.objs.addChild(c);
      const sh = new Sprite(T.shadow.tex); sh.anchor.set(.5); sh.width = 40; sh.height = 17; sh.position.set(p.x, p.y + 2); this.decal.addChild(sh);
      const nm = new Text({ text: f.n, style: st(11, '#cfd8e0'), resolution: 2 }); nm.anchor.set(.5, 1); nm.position.set(0, -70);
      const say = new Text({ text: '', style: st(12, '#fff4d0'), resolution: 2 }); say.anchor.set(.5, 1); say.position.set(0, -86); say.visible = false;
      Assets.load(u).then((tx: Texture) => { const s = new Sprite(tx); s.anchor.set(HERO.ax, HERO.ay); s.scale.set(HERO.scale); c.addChildAt(s, 0); }).catch(() => {});
      c.addChild(nm, say); this.folkS.push({ c, say, t: 0, i });
    });
    this.tgtName = new Text({ text: '', style: st(13), resolution: 2 }); this.tgtName.anchor.set(.5, 1); this.top.addChild(this.tgtName);
    this.fxl.addChild(this.bars); this.bars.zIndex = 1e6;
    for (let i = 0; i < 600; i++) { const s = new Sprite(T.dot.tex); s.anchor.set(.5); s.blendMode = 'add'; s.visible = false; this.fxl.addChild(s); this.parts.push({ s, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, g: 0, grow: 0, a0: 1, on: false }); }
    this.lightLayer.addChild(this.ambientG);
    for (let i = 0; i < 64; i++) { const s = new Sprite(T.light.tex); s.anchor.set(.5); s.blendMode = 'add'; s.visible = false; this.lightLayer.addChild(s); }
  }
  emit(x: number, y: number, z: number, o: { n?: number; c: number; spd?: number; up?: number; life?: number; g?: number; size?: number; grow?: number; spark?: boolean; spread?: number; a?: number }) {
    const n = o.n ?? 1;
    for (let i = 0; i < n; i++) {
      const p = this.parts.find(p => !p.on); if (!p) return;
      const a = Math.random() * Math.PI * 2, sp = (o.spd ?? 30) * (.4 + Math.random() * .6), sd = o.spread ?? 0;
      Object.assign(p, { on: true, x: x + (Math.random() - .5) * sd, y: y + (Math.random() - .5) * sd * .5, z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .5, vz: (o.up ?? 20) * (.5 + Math.random() * .7), life: 0, max: (o.life ?? .8) * (.6 + Math.random() * .6), g: o.g ?? 0, grow: o.grow ?? 0, a0: o.a ?? 1 });
      p.s.texture = o.spark ? this.T.spark.tex : this.T.dot.tex; p.s.tint = o.c; p.s.visible = true; const sz = (o.size ?? .25) * (.6 + Math.random() * .7); p.s.scale.set(sz);
      (p as Part & { sz: number }).sz = sz;
    }
  }
  num(x: number, y: number, s: string, c: string, big?: boolean) {
    const t = new Text({ text: s, style: new TextStyle({ fontFamily: 'Black Han Sans, sans-serif', fontSize: big ? 26 : 19, fill: c, stroke: { color: '#1a0c08', width: 5, join: 'round' }, dropShadow: { color: '#000000', alpha: .6, blur: 3, distance: 2, angle: Math.PI / 2 } }), resolution: 2 });
    t.anchor.set(.5); this.top.addChild(t); this.nums.push({ t, x, y, life: 0, vy: big ? 34 : 46 });
  }
  handleFx(f: Fx) {
    if (f.k === 'flash') return;
    const p = iso(f.x, f.y);
    switch (f.k) {
      case 'num': this.num(p.x + (Math.random() - .5) * 16, p.y - 60, f.s, f.c, f.big); break;
      case 'hit': if (f.big) this.shake = Math.max(this.shake, f.c === '#ffd24a' ? 6 : 3); this.emit(p.x, p.y, 22, { n: f.big ? 14 : 8, c: hex(f.c), spd: 120, up: 60, life: .35, g: 200, size: .18, spark: true }); break;
      case 'boom': this.emit(p.x, p.y, 24, { n: 30, c: 0xff7a2a, spd: 150, up: 80, life: .6, g: 60, size: .5, grow: 1.2 }); this.emit(p.x, p.y, 24, { n: 14, c: 0xffe08a, spd: 220, up: 120, life: .45, g: 300, size: .16, spark: true }); this.shake = Math.max(this.shake, 4); break;
      case 'die': this.emit(p.x, p.y, 16, { n: 26, c: hex(f.c), spd: 90, up: 50, life: .8, g: 120, size: .3 }); this.emit(p.x, p.y, 20, { n: 10, c: 0xdfefff, spd: 10, up: 70, life: 1.4, size: .22, spread: 20 }); break;
      case 'lvl': for (let i = 0; i < 4; i++) setTimeout(() => this.emit(p.x, p.y, 0, { n: 26, c: 0x5fffc8, spd: 70, up: 160, life: 1.1, size: .3, spread: 30 }), i * 120); this.emit(p.x, p.y, 0, { n: 40, c: 0xffffff, spd: 200, up: 10, life: .6, size: .2, spark: true }); break;
      case 'merc': this.emit(f.v === 'dorgan' || f.v === 'brant' ? p.x : iso(f.tx, f.ty).x, f.v === 'dorgan' || f.v === 'brant' ? p.y : iso(f.tx, f.ty).y, 30, { n: f.how === 'sk' ? 26 : 5, c: parseInt(mercOf(f.v).c.slice(1), 16), spd: f.how === 'sk' ? 120 : 60, up: 70, life: .6, g: 60, size: .2, spark: true, spread: 12 }); break;
      case 'soul': this.emit(p.x, p.y, 30, { n: f.how === 'hit' ? 8 : 36, c: f.how === 'fail' ? 0x807880 : SOUL[f.v].c, spd: f.how === 'hit' ? 110 : 60, up: 90, life: .8, g: 20, size: .22, spark: true, spread: 14 }); break;
      case 'enchant': this.emit(p.x, p.y, 30, { n: f.r === 'ok' ? 24 + 10 * burstOf(f.e ?? 0, f.slot).k : 50, c: f.r === 'ok' ? burstOf(f.e ?? 0, f.slot, f.id).a : f.ok ? 0x7fd0ff : 0xff5a4a, spd: f.ok ? 60 : 200, up: f.ok ? 100 : 40, life: 1, g: f.ok ? -20 : 100, size: .26, spark: true, spread: 20 }); break;
      case 'slash': {
        // 대각선 칼날 궤적 + 섬광
        for (let i = 0; i < 18; i++) { const t = i / 17 - .5; this.emit(p.x + t * 46, p.y - 24 + t * 30 * (f.dir % 2 ? -1 : 1), 0, { c: i % 3 ? 0xffe6a0 : 0xffffff, spd: 20, up: 6, life: .3, size: .22, spark: true }); }
        this.ring(p.x, p.y, 0xffd27a, .2, 1.1, .35, .9); this.shake = Math.max(this.shake, 5); break;
      }
      case 'spin':
        this.ring(p.x, p.y, 0x9fe8ff, .3, 2.6, .45, 1); this.ring(p.x, p.y, 0xffffff, .2, 2, .3, .6);
        for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; this.emit(p.x + Math.cos(a) * 60, p.y + Math.sin(a) * 30, 18, { c: 0xbff4ff, spd: 40, up: 30, life: .45, size: .2, spark: true }); }
        this.shake = Math.max(this.shake, 6); break;
      case 'heal':
        this.ring(p.x, p.y, 0x7fffb0, .2, 1.4, .6, .9);
        for (let i = 0; i < 4; i++) setTimeout(() => this.emit(p.x, p.y, 0, { n: 14, c: 0x7fffb0, spd: 30, up: 120, life: 1, size: .26, spread: 34, g: -20 }), i * 100); break;
      case 'quest':
        this.ring(p.x, p.y, 0xffd27a, .3, 3, .9, 1);
        for (let i = 0; i < 6; i++) setTimeout(() => this.emit(p.x, p.y, 0, { n: 20, c: i % 2 ? 0xffd27a : 0xffffff, spd: 24, up: 220, life: 1.2, size: .24, spread: 20, spark: true }), i * 90); break;
      case 'zap': this.emit(p.x, p.y, 24, { n: 16, c: hex(f.c), spd: 110, up: 50, life: .45, g: 80, size: .22, spark: true }); this.ring(p.x, p.y - 2, hex(f.c), .15, .7, .3, .8); break;
      case 'area':
        if (f.st === 'meteor') {
          this.ring(p.x, p.y, 0xff6a2a, f.r * .9, f.r * .9, .55, .9);
          for (let i = 0; i < 10; i++) setTimeout(() => this.emit(p.x + 60 - i * 6, p.y - 220 + i * 22, 0, { n: 6, c: i % 2 ? 0xffd27a : 0xff6a2a, spd: 20, up: 0, life: .35, size: .5 - i * .02 }), i * 50);
          setTimeout(() => { this.emit(p.x, p.y, 4, { n: 50, c: 0xff7a2a, spd: 260, up: 120, life: .7, g: 200, size: .4, spark: true }); this.ring(p.x, p.y, 0xffb070, .3, f.r * 1.3, .5, 1); this.shake = Math.max(this.shake, 10); }, 550);
        } else {
          this.ring(p.x, p.y, 0xd8ffb0, f.r * .9, f.r * .9, .45, .7);
          for (let i = 0; i < 26; i++) setTimeout(() => { const a = Math.random() * Math.PI * 2, rr = Math.random() * f.r * 28; this.emit(p.x + Math.cos(a) * rr * 1.1, p.y + Math.sin(a) * rr * .55, 120, { c: 0xf0ffd0, spd: 4, up: -360, life: .32, size: .18, spark: true }); }, i * 14);
          setTimeout(() => this.emit(p.x, p.y, 2, { n: 24, c: 0xd8ffb0, spd: 120, up: 30, life: .4, g: 120, size: .16, spark: true }), 350);
        }
        break;
      case 'field': this.ring(p.x, p.y, f.id === 'firewall' ? 0xff7a2a : f.id === 'gravity' ? 0xb088ff : f.id === 'bstorm' ? 0xa8d8ff : 0xffd060, f.r * .8, f.r * .9, .9, .7); break;
      case 'warn': { const c = hex(f.c); this.ring(p.x, p.y, c, f.r * .9, f.r * .9, f.t, .55); this.ring(p.x, p.y, c, .05, f.r * .9, f.t, .8); break; }
      case 'burst': this.emit(p.x, p.y, 10, { n: 26, c: BURST[f.v], spd: 110, up: 90, life: 1, g: f.v === 'puff' ? 20 : 280, size: .3 }); this.ring(p.x, p.y, BURST[f.v], .2, f.r, .5, .8); break;
      case 'crumble': this.emit(p.x, p.y, 0, { n: 24, c: 0x9a8c78, spd: 120, up: 90, life: .8, g: 300, size: .3 }); this.shake = Math.max(this.shake, 6); break;
      case 'kindle': case 'gate': case 'chest': { const c = f.k === 'gate' ? 0x70c8ff : f.k === 'chest' ? 0xffe090 : 0xffa050; this.emit(p.x, p.y, 20, { n: 30, c, spd: 70, up: 120, life: 1, size: .25, spark: true, spread: 20 }); this.ring(p.x, p.y, c, .2, 1.4, .8, .8); break; }
      case 'form': { const c = parseInt((MD[f.mon as keyof typeof MD]?.col ?? '#e0a0ff').slice(1), 16), o = f.how === 'out'; this.emit(p.x, p.y, 20, { n: o ? 20 : 44, c, spd: o ? 50 : 110, up: o ? 40 : 90, life: o ? .5 : .8, size: .26, spread: 22 }); break; }   // 199
      case 'warp': this.emit(p.x, p.y, 0, { n: 40, c: 0xbfe4ff, spd: 30, up: 180, life: .9, size: .28, spread: 26 }); break;
    }
  }
  ring(x: number, y: number, c: number, s0: number, s1: number, max: number, a: number) {
    const s = new Sprite(this.T.ringW.tex); s.anchor.set(.5); s.tint = c; s.blendMode = 'add'; s.position.set(x, y); s.zIndex = 1e5; this.fxl.addChild(s);
    this.rings.push({ s, life: 0, max, s0, s1, a });
  }
  /** 마을 사람 말 걸기: 머리 위 말풍선 4초 */
  talk(i: number) { const f = this.folkS.find(q => q.i === i), d = folk[i]; if (!f || !d) return; f.say.text = d.say[Math.floor(this.time) % d.say.length]; f.say.visible = true; f.t = 4; }
  pick(clientX: number, clientY: number, touch = false) {
    const r = grect(this.app.canvas), q = gp(clientX, clientY), sx = q.x - r.left, sy = q.y - r.top;
    const wx = (sx - this.world.x) / this.zoom, wy = (sy - this.world.y) / this.zoom;
    let best: Mon | null = null, bd = 1e9;
    for (const m of mons) { if (m.dead) continue; const p = iso(m.x, m.y), cy = p.y - m.d.sz * (m.d.boss ? 1.4 : 1.1), d = Math.hypot(p.x - wx, cy - wy); if (d < m.d.sz * (m.d.boss ? 1.6 : 1.4) + (touch ? 26 / this.zoom : 10) && d < bd) { bd = d; best = m; } }
    const np = iso(NPC.x, NPC.y), npc = Math.hypot(np.x - wx, np.y - 30 - wy) < (touch ? 44 : 28);
    let folkI = -1; for (const f of this.folkS) { const q = folk[f.i]; if (!q) continue; const p = iso(q.x, q.y); if (Math.hypot(p.x - wx, p.y - 30 - wy) < (touch ? 40 : 26)) folkI = f.i; }
    return { mon: best, npc, folk: folkI, tile: unIso(wx, wy) };
  }
  ambient(dt: number) {
    // 낮/밤: 240초 주기
    const ph = (this.time / 240) % 1;
    const keys: [number, number][] = [[0, 0xffeedd], [.2, 0xffffff], [.45, 0xffffff], [.55, 0xffb080], [.63, 0x4a5890], [.88, 0x4a5890], [.96, 0xffc8a0], [1, 0xffeedd]];
    let c = 0xffffff; for (let i = 0; i < keys.length - 1; i++) if (ph >= keys[i][0] && ph <= keys[i + 1][0]) { c = lerpC(keys[i][1], keys[i + 1][1], (ph - keys[i][0]) / (keys[i + 1][0] - keys[i][0])); break; }
    this.nightK = ph > .55 && ph < .96 ? Math.min(1, (ph - .55) / .08, (.96 - ph) / .08) : 0;
    this.castL.alpha = 1 - this.nightK * .8;
    const dk = STYLE.dark[P.zone]; if (dk) { this.nightK = dk[1]; this.zoneTint = lerpC(this.zoneTint, dk[0], Math.min(1, dt * 2)); return this.zoneTint; }   // 지하·수몰 왕궁·잿불 전장(11): 늘 어둡게
    const zt = STYLE.zoneTint[Math.max(0, P.zone)];
    this.zoneTint = lerpC(this.zoneTint, zt, Math.min(1, dt * 1.5));
    return mulC(c, this.zoneTint);
  }
  /** 지하던전(175): 함정·문·횃대를 간단한 도형으로(예전 화면용). 바닥 위, 몬스터 아래 */
  private dg?: Graphics;
  private depthMarks() {
    const g = (this.dg ??= (() => { const q = new Graphics(); q.zIndex = -1; this.objs.addChild(q); return q; })()); g.clear(); const f = DEPTHS[DP.f]; if (!f) return; const i = DP.f, near = (p: { x: number; y: number }) => Math.abs(p.x - P.x) + Math.abs(p.y - P.y) < 24;
    const tile = (x: number, y: number, c: number, a: number, k = .46) => { const q = [[-k, -k], [k, -k], [k, k], [-k, k]].map(([u, v]) => iso(x + .5 + u, y + .5 + v)); g.poly(q.flatMap(p => [p.x, p.y])).fill({ color: c, alpha: a }); }, dot = (p: { x: number; y: number }, c: number, r: number, a = 1) => { const q = iso(p.x, p.y); g.ellipse(q.x, q.y, r, r * .5).fill({ color: c, alpha: a }); };
    for (const p of f.spikes) if (near(p)) { const k = spikeAt(p.o); tile(p.x, p.y, 0x3a3432, .8); tile(p.x, p.y, k > .5 ? 0xe0d8d0 : 0x8a4a3a, .25 + .7 * k, .34); }
    for (const p of f.pits) if (near(p)) tile(p.x, p.y, DP.hole.has(p.y * MW + p.x) ? 0x000000 : 0x2a2018, DP.hole.has(p.y * MW + p.x) ? 1 : .45);
    f.trig.forEach((p, j) => { if (near(p)) dot(p, [0xc8b050, 0xc0e8ff, 0xff7a30, 0xc8a0f0][i - 3], DP.trig.has(j) ? 20 : 11, .8); }); for (const p of f.well) tile(p.x, p.y, 0x050404, 1, .5); for (const v of f.vents) if (near(v)) dot(v, 0x7a9c3c, gasOn(v.o) ? v.r * 40 : 12, gasOn(v.o) ? .4 : .8);
    if (!(P.depth.open >> i & 1)) for (const p of f.gate) tile(p.x, p.y, 0x8a7a68, 1, .5); if (!(P.depth.sec >> i & 1)) for (const p of f.secret) tile(p.x, p.y, 0x5a5048, 1, .5); f.braz.forEach((b, j) => dot(b, isLit(i, j) ? 0xffa040 : 0x5a4a40, 14)); if (P.depth.sec >> i & 1) dot(f.chest, 0xc8963a, 16);
  }
  update(dt: number) {
    this.time += dt;
    if (fx.length) { for (const f of fx) this.handleFx(f); fx.length = 0; }
    const sw = this.app.screen.width, shh = this.app.screen.height;
    this.depthMarks();
    // 카메라
    const pp = iso(P.x, P.y);
    if (Math.abs(pp.x - this.cam.x) > sw / this.zoom || Math.abs(pp.y - 30 - this.cam.y) > shh / this.zoom) { this.cam.x = pp.x; this.cam.y = pp.y - 30; }   // 순간이동·귀환: 카메라가 지도를 가로질러 미끄러지며 중간 청크를 굽지 않게 바로 옮김
    this.cam.x += (pp.x - this.cam.x) * Math.min(1, dt * 6); this.cam.y += (pp.y - 30 - this.cam.y) * Math.min(1, dt * 6);
    this.streamGround(sw, shh, dt);
    if (this.time > this.sweepT) {   // 1분 넘게 안 보인 몬스터 시트는 GPU에서 내림(구역 이동 후 메모리 묶기)
      this.sweepT = this.time + 5;
      const gone = new Set(sweepSheets(this.sheets));
      if (gone.size) for (const m of mons) if (gone.has(m.key)) { const e = this.monS.get(m.id); if (e) { e.s.texture = Texture.EMPTY; e.cs.texture = Texture.EMPTY; } }
    }
    this.shake = Math.max(0, this.shake - dt * 20); const sk = this.shake;
    this.world.scale.set(this.zoom);
    this.world.position.set(Math.round(sw / 2 - this.cam.x * this.zoom + (Math.random() - .5) * sk), Math.round(shh / 2 - this.cam.y * this.zoom + (Math.random() - .5) * sk));
    this.fxw.scale.set(this.zoom); this.fxw.position.copyFrom(this.world.position);
    const vx0 = this.cam.x - sw / 2 / this.zoom - 200, vx1 = this.cam.x + sw / 2 / this.zoom + 200, vy0 = this.cam.y - shh / 2 / this.zoom - 120, vy1 = this.cam.y + shh / 2 / this.zoom + 260;
    // 가림 판정 대상: 플레이어 + 근처 살아 있는 몬스터 (풀숲·나무 뒤의 몹도 보이게)
    const act: { z: number; x: number; y: number }[] = [{ z: P.x + P.y, x: iso(P.x, P.y).x, y: iso(P.x, P.y).y - 30 }];
    for (const m of mons) if (!m.dead && Math.abs(m.x - P.x) + Math.abs(m.y - P.y) < STYLE.fade.mobRange) { const q = iso(m.x, m.y); act.push({ z: m.x + m.y, x: q.x, y: q.y - m.d.sz * .8 }); }
    for (const o of this.statics) {
      const v = o.sx > vx0 && o.sx < vx1 && o.sy > vy0 && o.sy < vy1; o.s.visible = v; if (o.sh) o.sh.visible = v; if (o.cs) o.cs.visible = v;
      if (!v || o.s.height < STYLE.fade.minH) continue;
      // 캐릭터를 가리는 나무·건물은 반투명하게
      const w = o.s.width, h = o.s.height, x0 = o.sx - w * o.s.anchor.x, y0 = o.sy - h * o.s.anchor.y;
      let cover = false;
      for (const a of act) if (o.s.zIndex > a.z && a.x > x0 + w * .12 && a.x < x0 + w * .88 && a.y > y0 && a.y < o.sy + 6) { cover = true; break; }
      o.s.alpha += ((cover ? STYLE.fade.alpha : 1) - o.s.alpha) * Math.min(1, dt * 10);
    }
    // 플레이어
    this.rebakeKnight();
    const d = P.dir, md = mirrorOf(d), bd = md ?? d, set = P.swing > 0 ? this.knight.atk : P.mv ? this.knight.walk : this.knight.idle;
    const frames = set[bd], fi = P.swing > 0 ? Math.min(frames.length - 1, Math.floor(atkProg(P.swing, P.swT) * frames.length)) : P.mv ? Math.floor(P.walk * 10) % frames.length : Math.floor(this.time * 2) % frames.length;
    const hr = this.hero?.cls === P.cls ? this.hero : null;   // 렌더 시트가 있으면 그것, 없으면 코드 그림
    if (hr) { this.player.texture = hr.fr[heroDir(d)][heroCol(P.swing, P.mv, P.walk, this.time, P.hitT, P.dead, hr.fr[0].length, P.castT, hr.m, hr.mn, hr.a, hr.an, P.swT)]; this.player.anchor.set(HERO.ax, hr.ay); this.player.scale.set(HERO.scale * hr.k); }
    else { const fa = frames[fi]; this.player.texture = fa.tex; this.player.anchor.set(fa.ax, fa.ay); this.player.scale.set(md !== undefined ? -1.15 : 1.15, 1.15); }
    const lu = P.swing > 0 && P.tgt && !P.tgt.dead ? (q => q < .73 ? q / .73 : (1 - q) / .27)(atkProg(P.swing, P.swT)) : 0;   // 공격 때 앞으로 내딛기(내려치는 순간 가장 앞)
    let lx = 0, ly = 0; if (lu) { const tp = iso(P.tgt!.x, P.tgt!.y), l = Math.hypot(tp.x - pp.x, tp.y - pp.y) || 1; lx = (tp.x - pp.x) / l * 5 * lu; ly = (tp.y - pp.y) / l * 5 * lu; }
    this.player.position.set(pp.x + lx, pp.y + ly); this.player.zIndex = P.x + P.y + .01; this.player.tint = P.hitT > 0 ? 0xff9090 : 0xffffff; this.player.alpha = P.dead ? (hr && hr.fr[0].length >= 16 ? Math.min(1, P.dead) : .35) : 1;   // 사망 칸이 있으면 쓰러진 모습을 보이다 마지막 1초에 사라짐
    this.pShadow.position.set(pp.x + 4, pp.y + 2); castOf(this.pCast, this.player); this.pCast.visible = this.player.visible && !P.dead;
    // 11 강화 빛: 무기 빛 덧씌우기(가산·맥동) + 갑옷 발밑 고리 + 불티
    { const g = this.glow, lowFx = !!P.opt.lowFx, gf = this.heroGlow && hr ? this.heroGlow : null;
      if (!this.pGlow.parent) { this.pGlow.blendMode = 'add'; this.objs.addChild(this.pGlow); this.pRing.texture = this.T.light.tex; this.pRing.anchor.set(.5); this.pRing.blendMode = 'add'; this.decal.addChild(this.pRing); }
      this.pGlow.visible = !!gf && this.player.visible && !P.dead;
      if (gf) { this.pGlow.texture = gf.fr[heroDir(d)][heroCol(P.swing, P.mv, P.walk, this.time, P.hitT, P.dead, gf.fr[0].length, P.castT, gf.m, gf.mn, gf.a, gf.an, P.swT)]; this.pGlow.anchor.set(HERO.ax, gf.ay); this.pGlow.scale.set(HERO.scale * gf.k); this.pGlow.position.copyFrom(this.player.position); this.pGlow.zIndex = this.player.zIndex + .001; this.pGlow.alpha = .55 * (lowFx ? 1 : pulseK(this.time, g.pulse)); }
      const rc = P.arm ? ringOf(P.arm.e) : null; this.pRing.visible = rc !== null && !P.dead;
      if (rc !== null) { this.pRing.tint = rc; this.pRing.position.set(pp.x, pp.y + 2); this.pRing.width = 64; this.pRing.height = 24; this.pRing.alpha = .35 * (lowFx ? 1 : pulseK(this.time, 3)); }
      if (g.sparks && !P.dead && Math.random() < dt * (g.sparks === 2 ? 14 : 6)) this.emit(pp.x + (Math.random() - .5) * 26, pp.y - 30 - Math.random() * 20, 4, { c: g.sparks === 2 ? 0xffc060 : 0xff8a3d, spd: 8, up: 30, life: .7, size: .1, g: -10 }); }
    if (P.mv && Math.random() < dt * 8) this.emit(pp.x, pp.y, 2, { c: P.zone === 4 ? 0x6a5048 : 0xb8a888, spd: 14, up: 8, life: .5, size: .18, a: .35 });
    // 몬스터
    const seen = new Set<number>();
    for (const m of mons) {
      const p = iso(m.x, m.y);
      const vis = (!m.dead || m.die < .6) && p.x > vx0 && p.x < vx1 && p.y > vy0 && p.y < vy1 + 100;
      let e = this.monS.get(m.id);
      if (!vis) { if (e) { e.s.visible = false; e.sh.visible = false; e.cs.visible = false; } continue; }
      if (!e) { e = { s: new Sprite(), sh: new Sprite(this.T.shadow.tex), cs: new Sprite(), d: 0, px: m.x, py: m.y }; e.sh.anchor.set(.5); this.objs.addChild(e.s); this.decal.addChild(e.sh); this.castL.addChild(e.cs); this.monS.set(m.id, e); }
      seen.add(m.id);
      const sh8 = sheetFor(m.d.sh ?? m.key, this.sheets), mt = m.d.tint ?? 0xffffff, msc = m.d.sc ?? 1;   // 12 임시 그림: 다른 시트 + 색조
      if (sh8) {   // 8방향 시트: 이동 방향(공격 중엔 플레이어 쪽)으로 방향 고르기
        if (!m.dead) e.d = m.atkA > 0 ? dir8(P.x - m.x, P.y - m.y, e.d) : dir8(m.x - e.px, m.y - e.py, e.d);
        e.s.texture = sh8.fr[e.d][sheetCol(m, moving(m), sh8.lay)]; e.s.anchor.set(sh8.ax, sh8.ay); e.s.scale.set(sh8.scale * msc);
        e.s.alpha = m.dead ? (m.die < .35 ? 1 : Math.max(0, 1 - (m.die - .35) * 4)) : 1;
      } else {
        const fr = this.monTex[m.d.sh ?? m.key] ?? this.monTex[m.key], f = m.atkA > 0 ? (m.atkA > .15 ? 4 : 5) : moving(m) ? Math.floor(m.anim * 8) % 4 : Math.floor(m.anim * 3) % 4, art = fr[f];
        e.s.texture = art.tex; e.s.anchor.set(art.ax, art.ay); e.s.scale.set(m.f, 1);
        e.s.alpha = m.dead ? Math.max(0, 1 - m.die * 1.8) : 1;
      }
      e.px = m.x; e.py = m.y; e.s.visible = true; e.sh.visible = true;
      e.s.position.set(p.x, p.y); e.s.zIndex = m.x + m.y; e.s.tint = m.hit > .08 ? 0xffffff : m.hit > 0 ? 0xff8080 : m.slow > 0 ? 0x9fd8ff : mt;
      if (m.inst && m.rage) { e.s.scale.set(e.s.scale.x * 1.25, e.s.scale.y * 1.25); if (!m.hit) e.s.tint = 0xffa890; }   // 04 첨탑 정예: 크고 붉게
      const wf = !m.dead && m.hit > .08; if (wf !== (e.s.filters != null && (e.s.filters as unknown[]).length > 0)) e.s.filters = wf ? [this.whiteF] : null;   // 맞은 첫 순간 하양 → 붉게 식음
      if (!m.dead && m.hit > 0) { const k = (m.hit / .14) ** 2; e.s.scale.set(e.s.scale.x * (1 + .12 * k), e.s.scale.y * (1 - .1 * k)); }   // 눌림
      const ss = m.d.sz * (m.d.boss ? 3.4 : 2.6); e.sh.width = ss; e.sh.height = ss * .42; e.sh.position.set(p.x + 3, p.y + 2); e.sh.alpha = e.s.alpha; castOf(e.cs, e.s); e.cs.alpha = CAST_A * e.s.alpha; e.cs.visible = true; e.sh.width *= .6; e.sh.height *= .6;
      if (m.key === 'wraith' || m.key === 'lich' || m.key === 'queen' || m.key === 'ignar' || m.key === 'frost' || m.key === 'halv' || m.key === 'spark' || m.key === 'vwraith') { e.s.position.y -= 6 + Math.sin(m.anim * 3) * 3; e.sh.alpha *= .5; }
      if (m.key === 'imp' || m.key === 'wyrm' || m.key === 'ignar' || m.key === 'pyre') if (Math.random() < dt * (m.d.boss ? 14 : 3)) this.emit(p.x + (Math.random() - .5) * m.d.sz * 2, p.y, m.d.sz * 1.5, { c: 0xff7a2a, spd: 10, up: 40, life: 1, size: .14, g: -10 });
    }
    // 179 용병단(2D): 온몸 그림
    for (const [id, s] of this.bandE) if (!band.some(b => b.id === id)) { s.destroy(); this.bandE.delete(id); }
    for (const b of band) { let s = this.bandE.get(b.id); if (!s) { s = new Sprite(); s.anchor.set(.5, .93); this.objs.addChild(s); this.bandE.set(b.id, s); const w = s; Assets.load(mercUrl(b.id, true)).then((t: Texture) => { if (!w.destroyed) w.texture = t; }).catch(() => {}); } const q = iso(b.x, b.y); s.position.set(q.x, q.y - (b.mv ? Math.abs(Math.sin(b.anim * 9)) * 3 : 0)); s.scale.set((b.fx - b.fy < 0 ? -1 : 1) * .5, .5); s.rotation = b.down ? 1.4 : b.atkA > 0 ? .12 : 0; s.tint = b.hit > 0 ? 0xff9080 : 0xffffff; s.zIndex = b.x + b.y; }
    // 05 동료(잿불 새끼늑대)
    if (!this.petE) { this.petE = { s: new Sprite(), sh: new Sprite(this.T.shadow.tex), d: 0, px: PT.x, py: PT.y }; this.petE.sh.anchor.set(.5); this.objs.addChild(this.petE.s); this.decal.addChild(this.petE.sh); }
    { const e = this.petE, on = petOn() && PT.shown; e.s.visible = on; e.sh.visible = on;
      if (on) {
        const p = iso(PT.x, PT.y), sh8 = sheetFor(PET_SHEET, this.sheets), mv = Math.hypot(PT.x - e.px, PT.y - e.py) > .001;
        if (sh8) { e.d = PT.atkA > 0 && P.tgt ? dir8(P.tgt.x - PT.x, P.tgt.y - PT.y, e.d) : mv ? dir8(PT.x - e.px, PT.y - e.py, e.d) : e.d; e.s.texture = sh8.fr[e.d][sheetCol(PT, mv, sh8.lay)]; e.s.anchor.set(sh8.ax, sh8.ay); e.s.scale.set(sh8.scale * PET_SCALE); }
        else { const fr = this.monTex[PET_SHEET], art = fr[PT.atkA > 0 ? 4 : mv ? Math.floor(PT.anim * 8) % 4 : Math.floor(PT.anim * 3) % 4]; e.s.texture = art.tex; e.s.anchor.set(art.ax, art.ay); e.s.scale.set(PET_SCALE * (PT.x > e.px ? 1 : -1), PET_SCALE); }
        e.s.tint = PET_TINT; e.s.position.set(p.x, p.y); e.s.zIndex = PT.x + PT.y; e.px = PT.x; e.py = PT.y;
        const ss = MD.wolf.sz * 2.6 * PET_SCALE * .6; e.sh.width = ss; e.sh.height = ss * .42; e.sh.position.set(p.x + 3, p.y + 2);
        if (Math.random() < dt * 2) this.emit(p.x, p.y - 8, 6, { c: 0xff8a3d, spd: 6, up: 20, life: .8, size: .1, g: -8 });   // 잿불 불티
      } }
    // 전리품
    const live = new Set<number>();
    for (const l of loots) {
      live.add(l.uid); let s = this.lootS.get(l.uid);
      if (!s) { const art = this.T['loot_' + (l.gold ? 'gold' : l.id)]; s = new Sprite(art.tex); s.anchor.set(art.ax, art.ay); s.scale.set(art.sc ?? 1); this.objs.addChild(s); this.lootS.set(l.uid, s); this.emit(iso(l.x, l.y).x, iso(l.x, l.y).y, 10, { n: 6, c: 0xfff0b0, spd: 30, up: 40, life: .5, size: .15, spark: true }); }
      const p = iso(l.x, l.y), b = Math.sin(this.time * 4 + l.uid) * 2; s.position.set(p.x, p.y - Math.max(0, 1 - l.t * 3) * 20 + b * .5); s.zIndex = l.x + l.y;
      if (l.id && IT[l.id].k !== 'use' && Math.random() < dt * (3 + (l.g || 0) * 4)) this.emit(p.x, p.y - 8, 6, { c: hex(GRADE[l.g || 0].c), spd: 6, up: 20 + (l.g || 0) * 12, life: .8, size: .12 + (l.g || 0) * .03 });
    }
    for (const [k, s] of this.lootS) if (!live.has(k)) { s.destroy(); this.lootS.delete(k); }
    // 투사체
    while (this.projS.length < proj.length) { const s = new Sprite(this.T.dot.tex); s.anchor.set(.5); s.blendMode = 'add'; this.fxl.addChild(s); this.projS.push(s); }
    this.projS.forEach((s, i) => {
      const p = proj[i]; s.visible = !!p; if (!p) return;
      const q = iso(p.x, p.y); s.position.set(q.x, q.y - p.z);
      const pk = p.enemy ? (p.pk === 'bolt' || p.pk === 'frost' ? p.pk : 'enemy') : p.pk || 'fire', C = { enemy: 0xff5a2a, fire: 0xffa040, arrow: 0xfff6d0, bolt: 0xc8a0ff, frost: 0x9fe8ff }[pk];
      s.tint = C; s.texture = pk === 'arrow' || pk === 'frost' ? this.T.spark.tex : this.T.dot.tex;
      if (pk === 'arrow' || pk === 'frost') {   // 진행 방향으로 길쭉하게
        const d = p.m ? iso(p.m.x, p.m.y) : iso(p.x + (p.vx || 0), p.y + (p.vy || 0)); s.rotation = Math.atan2(d.y - q.y, d.x - q.x); s.scale.set(pk === 'arrow' ? .55 : .7, pk === 'arrow' ? .12 : .2);   // 적 투사체는 대상 대신 진행 방향
        if (pk === 'frost') this.emit(q.x, q.y, p.z, { c: 0xbff4ff, spd: 10, up: 4, life: .3, size: .14 });
      } else {
        s.rotation = 0; s.scale.set(pk === 'enemy' ? .9 : pk === 'bolt' ? .45 : .6);
        this.emit(q.x, q.y, p.z, { n: 2, c: pk === 'enemy' ? 0xff4a1a : pk === 'bolt' ? 0xa070ff : 0xff8a2a, spd: 20, up: 10, life: .35, size: pk === 'enemy' ? .4 : .26, grow: -.5 });
      }
    });
    // 환경 파티클
    const z = Math.max(0, P.zone), rx = () => this.cam.x + (Math.random() - .5) * sw / this.zoom, ry = () => this.cam.y + (Math.random() - .5) * shh / this.zoom;
    if (z === 4 && Math.random() < dt * 30) this.emit(rx(), ry(), 0, { c: Math.random() < .5 ? 0xff7a2a : 0xffc04a, spd: 12, up: 50, life: 2.2, size: .12, g: -6 });
    if (z === 2 && this.nightK > .3 && Math.random() < dt * 8) this.emit(rx(), ry(), 10 + Math.random() * 30, { c: 0xd8ff7a, spd: 14, up: 6, life: 3, size: .14 });
    if (z === 3 && Math.random() < dt * 6) this.emit(rx(), ry(), 5, { c: 0x9fb6ff, spd: 8, up: 18, life: 3, size: .2, a: .5 });
    if (z <= 1 && Math.random() < dt * 4) this.emit(rx(), ry(), 30, { c: 0xfff3c0, spd: 20, up: 4, life: 3, size: .1, a: .6 });
    if (Math.random() < dt * 12) { const fp = iso(15.5, 40.5); this.emit(fp.x, fp.y, 54, { c: 0xcfeaff, spd: 30, up: 30, life: .8, g: 70, size: .1 }); }
    if (z === 5 && Math.random() < dt * 10) this.emit(rx(), ry(), 10 + Math.random() * 40, { c: 0xb8a0ff, spd: 6, up: 5, life: 3.5, size: .12, a: .5 });
    for (const tp of this.torchP) if (Math.abs(tp.x - this.cam.x) < sw / this.zoom && Math.abs(tp.y - this.cam.y) < shh / this.zoom && Math.random() < dt * 9) this.emit(tp.x, tp.y, 0, { c: Math.random() < .5 ? 0xffb040 : 0xff6a20, spd: 6, up: 30, life: .5, size: .14, g: -20 });
    for (const pp2 of this.portalP) if (Math.abs(pp2.x - this.cam.x) < sw / this.zoom && Math.abs(pp2.y - this.cam.y) < shh / this.zoom && Math.random() < dt * 30) { const a = this.time * 3 + Math.random() * 6.28; this.emit(pp2.x + Math.cos(a) * 20, pp2.y - 40 + Math.sin(a) * 30, 0, { c: Math.random() < .5 ? 0xc8a0ff : 0xffffff, spd: 4, up: 12, life: .8, size: .14, spark: true }); }
    for (const pt of this.portalT) pt.t.position.set(pt.x * this.zoom + this.world.x, pt.y * this.zoom + this.world.y);
    for (const p of this.parts) {
      if (!p.on) continue; p.life += dt; if (p.life >= p.max) { p.on = false; p.s.visible = false; continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vz -= p.g * dt; p.z += p.vz * dt; if (p.z < 0 && p.g > 0) { p.z = 0; p.vz *= -.3; p.vx *= .6; p.vy *= .6; }
      const k = p.life / p.max, sz = (p as Part & { sz: number }).sz * (1 + p.grow * k);
      p.s.position.set(p.x, p.y - p.z); p.s.alpha = p.a0 * (k < .15 ? k / .15 : 1 - (k - .15) / .85); p.s.scale.set(Math.max(.01, sz));
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i]; r.life += dt; const k = r.life / r.max;
      if (k >= 1) { r.s.destroy(); this.rings.splice(i, 1); continue; }
      const e = 1 - (1 - k) ** 3; r.s.scale.set(r.s0 + (r.s1 - r.s0) * e); r.s.alpha = r.a * (1 - k);
    }
    // 표식
    this.destRing.visible = !!P.path.length && !P.tgt;
    if (this.destRing.visible) { const e = P.path[P.path.length - 1], q = iso(e.x, e.y), s = .45 + Math.sin(this.time * 8) * .05; this.destRing.position.set(q.x, q.y); this.destRing.scale.set(s); }
    const tg = P.tgt && !P.tgt.dead ? P.tgt : null; this.tgtRing.visible = !!tg; this.tgtName.visible = !!tg;
    if (tg) {
      const q = iso(tg.x, tg.y), s = tg.d.sz / 28 * (1 + Math.sin(this.time * 6) * .05) * (tg.d.boss ? 1.4 : 1); this.tgtRing.position.set(q.x, q.y); this.tgtRing.scale.set(s);
      const df = tg.d.lv - P.lv; this.tgtName.text = `${tg.d.n}  Lv${tg.d.lv}`; (this.tgtName.style as TextStyle).fill = df >= 3 ? '#ff7a6a' : df <= -3 ? '#a8a2ae' : '#ffffff';
      const hy = q.y - tg.d.sz * (tg.d.boss ? 3.2 : 2.6) - 18; this.tgtName.position.set(q.x * this.zoom + this.world.x, hy * this.zoom + this.world.y - 6);
    }
    const hv = this.hover && !this.hover.dead && this.hover !== tg ? this.hover : null; this.hovRing.visible = !!hv;
    if (hv) { const q = iso(hv.x, hv.y); this.hovRing.position.set(q.x, q.y); this.hovRing.scale.set(hv.d.sz / 28); }
    for (const f of this.folkS) if (f.t > 0) { f.t -= dt; if (f.t <= 0) f.say.visible = false; }
    this.npcName.position.set(iso(NPC.x, NPC.y).x * this.zoom + this.world.x, (iso(NPC.x, NPC.y).y - 66) * this.zoom + this.world.y);
    // 체력바
    this.bars.clear();
    for (const m of mons) {
      if (m.dead || (m !== tg && m.hp >= m.mhp)) continue;
      const q = iso(m.x, m.y), bw = Math.max(36, m.d.sz * 2.2), by = q.y - m.d.sz * (m.d.boss ? 3.2 : 2.6) - 10;
      this.bars.rect(q.x - bw / 2 - 1, by - 1, bw + 2, 6).fill({ color: 0x000000, alpha: .7 });
      this.bars.rect(q.x - bw / 2, by, bw * Math.max(0, m.hp) / m.mhp, 4).fill(0xd8343e);
      this.bars.rect(q.x - bw / 2, by, bw * Math.max(0, m.hp) / m.mhp, 1.5).fill({ color: 0xffffff, alpha: .35 });
    }
    // 데미지 숫자
    for (let i = this.nums.length - 1; i >= 0; i--) {
      const n = this.nums[i]; n.life += dt; n.y -= n.vy * dt; n.vy *= .97;
      n.t.position.set(n.x * this.zoom + this.world.x, n.y * this.zoom + this.world.y); n.t.alpha = Math.min(1, 2.2 - n.life * 2.2); const pop = n.life < .12 ? 1.4 - n.life * 3.3 : 1; n.t.scale.set(pop);
      if (n.life > 1) { n.t.destroy(); this.nums.splice(i, 1); }
    }
    // 빛 번짐(가산)
    const nk = this.nightK;
    for (const gl of this.glowS) { const f = gl.flick ? .85 + Math.sin(this.time * 9 + gl.s.x) * .08 + Math.random() * .07 : 1; gl.s.alpha = gl.base * f * (gl.night ? .25 + nk * .75 : 1); gl.s.visible = gl.s.x > vx0 && gl.s.x < vx1 && gl.s.y > vy0 && gl.s.y < vy1; }
    this.renderLight(dt, sw, shh);
  }
  renderLight(dt: number, sw: number, shh: number) {
    const amb = this.ambient(dt), sc = .5, nk = this.nightK;
    this.ambientG.clear().rect(0, 0, sw * sc, shh * sc).fill(amb);
    const ls = this.lightLayer.children.slice(1) as Sprite[]; let i = 0;
    const put = (wx: number, wy: number, r: number, c: number, a: number) => {
      if (i >= ls.length) return; const x = (wx * this.zoom + this.world.x) * sc, y = (wy * this.zoom + this.world.y) * sc;
      if (x < -r || y < -r || x > sw * sc + r || y > shh * sc + r) return;
      const s = ls[i++]; s.visible = true; s.position.set(x, y); s.tint = c; s.alpha = a; s.width = s.height = r * 2 * this.zoom * sc;
    };
    const pp = iso(P.x, P.y); put(pp.x, pp.y - 30, 230 + nk * 40, 0xffe2b8, .35 + nk * .4);
    if (petOn() && PT.shown && nk > .3) { const q = iso(PT.x, PT.y), [pc, pr, pa] = STYLE.petLight; put(q.x, q.y - 10, pr, pc, pa * nk); }   // 11 동료 잿불빛
    for (const l of this.lights) { const f = l.flick ? .9 + Math.sin(this.time * 11 + l.x) * .05 + Math.random() * .05 : 1; put(l.x, l.y, l.r, l.c, l.a * f * (l.night ? nk : .5 + nk * .5)); }
    for (const p of proj) { if (p.pk === 'arrow') continue; const q = iso(p.x, p.y); put(q.x, q.y - p.z, p.enemy ? 160 : 120, p.enemy ? 0xff5a2a : p.pk === 'bolt' ? 0xa070ff : p.pk === 'frost' ? 0x7fd0ff : 0xff9a40, 1); }
    for (const m of mons) if (!m.dead && (m.key === 'wyrm' || m.key === 'imp' || m.key === 'wraith' || m.key === 'lich')) { const q = iso(m.x, m.y); put(q.x, q.y - 30, m.d.boss ? 260 : 80, m.key === 'wraith' ? 0x8fa8ff : m.key === 'lich' ? 0xb080ff : 0xff6a2a, .8); }
    for (; i < ls.length; i++) ls[i].visible = false;
    this.app.renderer.render({ container: this.lightLayer, target: this.lightRT, clear: true });
    this.vign.alpha = .55 + nk * .3;
  }
}
const tick = () => new Promise(r => setTimeout(r, 0));
