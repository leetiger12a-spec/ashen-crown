// 실시간 3D 화면(1단계 미리보기, 주소에 ?3d). 2D Scene 과 같은 겉모양(init·update·pick·talk·handleFx·zoom·shake·time·hover·app)이라 main.ts 는 그대로 씀.
// 1단계: 땅(지도 타일 색)·나무·바위·벽 덩어리, 주인공 기사(3D 모델), 모든 몬스터는 흑기사 대역(종류별 색만 살짝), 상인, 전리품, 피해 숫자, 클릭 이동·공격.
// 2단계: 효과·투사체(fx3d), 체력바·이름·말풍선(hud3d), 낮밤·불빛(light3d), 집·분수·화로·가로등·횃불·포털·마을 사람(props3d).
// 3단계에서 몬스터별 3D 모델로 바꿈(docs/design 의 실시간 3D 계획).
import { RS, starDown } from '../game/roam'; import { ROAM_N } from '../data/roam';
import { SoulStone } from './soul3d.ts'; import { Loot3D } from './loot3d.ts';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { ARENA, map, W, H, Tl, hash, folk, zoneAt, portals, TC } from '../world/map';
import { FOLK_LOOK, FOLK_K, FOLK_ACTS, FOLK_FACE, FOLK_FAR, FOLK_WAVE, FOLK_MIX, VIL_ACT, digTime, KID_ACT, vilWalk, reactLen, type FolkLook } from './folk3d';
import { Village, Kids, V_WALK } from '../world/village';
import { nightAt } from '../render/dir';
import { IT, MD } from '../data/defs';
import { monName } from '../game/high'; import { sideLater, sideMark } from '../game/side'; import { P, NPC, mons, loots, proj, moving, spd, armMv, fx, feel, curForm, auraKey, type Mon, type Fx } from '../game/state';
import { WALK_T } from '../render/dir';
import { gp, grect } from '../rot';
import { upright } from './upright';
import { Fx3D } from './fx3d';
import { CRIT, CSTOP, CritStop } from './critstop';
import { Hud3D, type Label } from './hud3d';
import { Light3D } from './light3d';
import { Props3D } from './props3d';
import { buildTerrain, ANTI_TILE, PAVE } from './terrain3d';
import { Weather3D } from './weather3d';
import { weatherNow } from '../data/weather';
import { Deco3D, decoSkin, DECO_R } from './deco3d';
import { boulderGeo, tuftGeo } from './decogeo3d';
import { Near3D } from './near3d';
import { ashlar, courses, kerbGeo, kerbSpots, pillarGeo, wallGeo, WALL_R } from './wall3d';
import { envOf, qualityOf, readQ, lightRatio, fastRatio, weakGpu, weakOnce, gpuName, AUTO_KEY, frameDue, isJump, isAutoQ, Q3D_KEY, PERF_KEY, Q3D_NAMES, monGlow, emberRate, squashOf, RAGE_TINT, aimYaw, swingPlan, ATK_CONTACT, SWORD_X, lungeOf, LUNGE_M, bladeAxis, bladeTrim, XRAY, xrayPick, type Swing } from './parity3d';
import { ringOf, pulseK } from '../render/glow'; import { armGlow, enchOf } from './enchtier.ts'; import { ArmFx } from './armglow3d.ts'; import { FormAura, auraMode, auraOf, dimArm, dimAura, formLv } from './formaura3d.ts'; import { armOn } from './humanarm3d.ts'; import { SetMark } from './setmark3d.ts'; import { setOn } from './setmark.ts'; import { setCounts } from '../data/stats.ts'; import { EnchFx, enchGroup } from './enchant3d.ts'; import { wepAt } from './enchfx3d.ts';
import { slot, cells, a3d, holdStill } from './assets3d';
import type { Src } from './light3d';
import { PT, petDef, petOn } from '../game/pet';
import { Sky3D, camPitch } from './sky3d';
import { Struct3D } from './struct3d';
import { Dungeon3D } from './dungeon3d';
import { Water3D } from './water3d';
import { Cliff3D } from './cliff3d';
import { rockSpot, tileH } from './envmap';
import { STYLE } from '../render/style';
import { lineRobe } from './lining3d';
import { poise } from './poise3d'; import { heroOf, HERO, HERO_F, isCoded, mobModel, CODED, RIGGED } from './models3d';
import { gemSkin, knightSkin, PALM } from './knight3d'; import { knightBase, wear } from './armor3d'; import { stickOf, gemTone } from './stick3d'; import { CLOTH, CLOTH_OWN, outfitRig } from './outfit3d';
import { swordGeoOf, swordMid } from './sword3d';
import { wraithBase, wraithGeo, wraithSkin, wraithOf, type WraithU } from './wraith3d';
import { dknightBase, dknightGeo, dknightGeoOf, dkSkin, dkOf, type DkU } from './dknight3d';
import { impBase, impGeo, impSkin, impOf, type ImpU } from './imp3d';
import { folkBase, folkLoad, folkSkin, FBONES } from './folkbody3d';
import { band, flag, foeOf, type BU } from '../game/band';
import { MT } from '../net/mates.ts'; import { faceReady, putFace } from './face3d.ts'; import { lookId, sexOf, type Sex } from '../data/looks.ts';
import type { Mate, Who } from '../net/room.ts';
import { DYES } from '../data/band';
import { mercBase, mercSc, flagGeo } from './merc3d';
import { Castle3D } from './castle3d';
import { manBase, manSc, MAN_MX, type ManLook } from './siegemen3d';
import { tmanBase, tmanSc, TMAN_MX, ORV_MX, TPROP, propGeo, palmR } from './tombmen3d';
import { Tomb3D } from './tomb3d';
import { TM, inTomb } from '../game/tomb';
import { TOMB } from '../world/tomb';
import { SS } from '../game/siege'; import { AR } from '../game/arena'; import { FS as FST, FSP } from '../game/fest'; import type { FestTown } from './fest3d'; import { trialNow } from '../game/trial'; import { titleOn, LK } from '../game/closet'; import { FS as FIS } from '../game/fish'; import type { FishShow } from './fish3d'; import { seasonNow } from '../game/season'; import { monthKey } from '../data/season';
import { SG, type LAct } from '../data/siege';
import { CASTLE } from '../world/siege';
import { dollGeo, DOLL_SKIN } from './doll3d';
import { gobBase, gobGeoOf, gobOf } from './gob3d';
import { vargosBase, vargosClips, vargosGeo, vargosSkin, VSKIN, VPUP } from './vargos3d.ts';
import { breathStream } from './vargosfx3d.ts'; import { Nest3D } from './nest3d.ts'; import { VS } from '../game/vargos'; import { VG } from '../data/vargos';
import { wyrmBase, wyrmClips, wyrmGeoOf, wyrmOf, wyrmRoar, wyrmSkin } from './wyrm3d';
import { BBONES, birdClips, birdGeoOf, batBase, batClips, batGeoOf, wildSkin, wildOf, paintWild, type WildU } from './wing3d';
import { TBONES, treantGeoOf, treantOf, treantSkin, paintTreant, type TreantU } from './treant3d';
import { scorpBase, scorpClips, scorpGeoOf } from './scorp3d';
import { paintSprite, XBONES, spriteClips, spriteGeoOf, spriteOf, spriteSkin, type SpriteU } from './sprite3d';
import { wolfBase, wolfClips, wolfGeoOf, wolfOf } from './wolf3d';
import { jellyBase, jellyClips, jellySkin, ratBase, ratGeo, ratClips } from './beast3d';
import { skelBase, skelGeoOf, skelOf } from './skel3d';
import { jellyGeo } from './jelly3d';
import { drownBase, drownGeo, DROWN } from './drown3d';
import { furDraw } from './lowdraw';
import { AutoQ } from './autoq3d';
import { DrawGate } from './drawgate';
import { fleshFrom, fleshReady } from './flesh3d'; import { BODIES, FORM_BODY, FORM_TRY, bodyBase, finishClip, formDress, formModel, isBody, isHuman, type FormU } from './formbody3d';
import { Slim3D } from './slim3d';
import { installLite } from './lite3d';
import { installHole, holeAt, HOLE } from './hole3d';
import { ask, canWork, made } from './geowork';
import { rigOf } from './knight3d';
import { ghoulBase, leechBase, bogGeoOf, hideOf, hideSkin, type HideU } from './bog3d';
import { lichBase, lichOf, lichGeoOf } from './lich3d';
import { queenBase, queenSkin, queenOf, queenGeoOf, type QueenU } from './queen3d';
import { priestBase, priestGeo, priestSkin, priestOf, type PriestU } from './priest3d';
import { golemBase, golemGeoOf, golemSkin, plant, skinOf, type GolemU } from './golem3d';
import { MOB_SETS, strideOf, dieOf, BOSS_ROAR, roarRate, PET_LOOK, type MobSet, type MobAct } from './mob3d';
import { Warm } from './warm3d';
import { BOSS_FX, bossIn, bossOut, auraK, crackK, goneK, goneSkin, outCamK, type Gone } from './bossfx3d';
import { riseRate, RISE_T, BOSS_CAM, bossBack, tallBack, bossCamK, bossFocus, bossIntroDue } from './cine3d';
import { CLS } from '../data/content';
import { Depth3D } from './depth3d'; import { bare, depthDress } from './depthlook';
import { MOVE, BOSS, PET } from '../data/balance';
import { SHOT_LEAD, WEP, wepLook } from '../data/heft';
import { skinFix } from './skinfix';
import { swingOf, fitSwing, swingPhase, strideRate, fadeOf, type Swing as MSwing, type AtkMarks } from './motion3d';
import { bladeKind, setOf, MX_SET, SKILL_ACT, skillPlan, CAST_LEAD, RUN_LEGS, runMix, idleLife, idleUndo, runUp, headUp, SHIELD_ACT, HERO_BOW, HERO_OWN, loadMx, weaponGeo, tipIndex, heroBlade, retarget, emptyHandGeo, heldBlade, bowRig, staffRig, bowPhase, staffKind, staffGem, BLADE_STEEL, WEP_MIX, type BladeKind } from './mx3d';
import { heroTint, isHead, tintVals, type HeroTint } from './tint3d';
import { FootShade, type Foot } from './footshade3d';
import { lowBodies, lowDraw, setLight, lowTick, stoneDraw } from './lowdraw';
import { bakeCards, Trees3D } from './tree3d';
import { Glow3D } from './glow3d';
import { SEE, masonry, seeAt, seeThru } from './see3d';
import { Outside, bandOf, showBand } from './bands';
import { vertexMix } from './terrainmix';
import { RIDE, STEEDS, STEED_BY } from '../data/steed';
import { sitOn } from './ride3d';
import { Morph, MORPH, type MorphLook } from './morph3d'; import { arriveOf } from '../data/arrive'; import { formSnd } from '../audio/kind';
import { Hall3D, isPillar } from './hall3d';
import { HALL } from './halls';
import { VIEW } from './view3d';
import type { Stage3D } from './stage3d';
import type { ClsId } from '../data/content';
import { Land3D } from './land3d'; import { HiLand3D } from './hiland3d';
import { LAND, isBlock, rockHue } from './lands';
import { grassHue } from './zonelook';
import { SNOW, hueOf, snowOf, snowy, wallOf } from './zonelook';
const BOW_SHOT = SHOT_LEAD.at / SHOT_LEAD.T;   // 쏘기 시작에서 화살·마력탄까지 비율(state.ts 와 같은 값)

const MON_HIT = .16;   // 몬스터 근접 판정: 공격 시작 .16초 뒤(state.ts 몬스터 근접 later(.16))
const TS = 1;   // 타일 한 칸 = 1m (기사 키 1.86m)
/** 촘촘한 몸으로 그리는 몬스터: 보스는 늘, 나머지는 당겨 볼 때(zoom 초과)만 가까운 n 마리·표적, r m 안. 기본 거리에서는 가벼운 몸과 구분되지 않음(12-24 견줌: 골렘 19.8만 ↔ 1.7만 면) */
const ROCK_R = 34;
/** 변신한 몸의 크기 배율 */
const formK = (key: string) => { const b = FORM_TRY[key] ?? FORM_BODY[key]; return b ? BODIES[b].k : Math.max(.55, Math.min(1.4, MD[key].sz / 22)); };
/** 몸 모양이 도착했는지(코드로 짓는 몸은 처음에 비어 있음) */
const bodyIn = (o: THREE.Object3D) => { let n = 0; o.traverse(m => { const g = (m as THREE.SkinnedMesh).isSkinnedMesh ? (m as THREE.SkinnedMesh).geometry : null; if (g) n = Math.max(n, (g.index ?? g.attributes.position)?.count ?? 0); }); return n > 300; };
const BODY_LOD = { n: 5, zoom: 1.3, r: 6 };
const NEAR = 22;   // 이 거리(칸) 안의 몬스터만 3D 로 만듦(멀면 되돌려 다시 씀)
const CULL_R = 2.6;   // 캐릭터가 동작 중 닿을 수 있는 반지름(m, 키 1.86 기준: 누움·뛰기·칼 끝까지)
/** 화면 밖 캐릭터는 안 그림: 뼈대 모델은 기본 테두리가 틀려 늘 그리던 것을, 몸 가운데 둥근 테두리로 판단(그림자도 같은 식). 마을 42명 중 18명이 화면 밖이었음(12-23) */
const FLESH_URL = import.meta.glob(['../assets/flesh/*.bin', '../assets/forms/*.bin', '../assets/hi/*.bin'], { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
fleshFrom(FLESH_URL, (url, lite) => canWork() ? ask({ k: 'flesh', lite, url }) : undefined);
/** 새·나무 거인·정령 몸: 별도 스레드에서 지어 채움(geowork) */
const SPIRIT = (l: boolean) => FLESH_URL[`../assets/flesh/spirit_${l ? 'l' : 'h'}.bin`];
const treantOn = (n: number, l: boolean) => made('treant', n, l, () => treantGeoOf(n, l), undefined, () => treantGeoOf(n, true)), spriteOn = (n: number, l: boolean) => made('sprite', n, l, () => spriteGeoOf(n, l), SPIRIT, () => spriteGeoOf(n, true)), birdOn = (n: number, l: boolean) => made('bird', n, l, () => birdGeoOf(n, l), undefined, () => birdGeoOf(n, true));
export function cullBox(o: THREE.Object3D) {
  o.updateMatrixWorld(true); const s0 = o.getWorldScale(new THREE.Vector3()).x, c = o.localToWorld(new THREE.Vector3(0, .95, 0));
  o.traverse(n => { const m = n as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return; const s = m.getWorldScale(new THREE.Vector3()); m.boundingSphere = new THREE.Sphere(m.worldToLocal(c.clone()), CULL_R * s0 / Math.min(s.x, s.y, s.z)); m.frustumCulled = true; });
}
/** 3D 판 번호: 화면 왼쪽 아래에 보여 새 판을 받았는지 알 수 있게 함(파일 주소는 a3d 가 내용으로 정함) */
/** 얼굴이 몸 파일 안에 있는 직업(230 마법사, 250 엘프) */
const IN_BODY = new Set(['mage', 'archer']);
const V3D = 237, BIGR = new THREE.RingGeometry(.53, .55, 128).rotateX(-Math.PI / 2);   // 큰 용의 대상 고리는 얇게

const Q = (new URLSearchParams(location.search).get('3d') || 'lo') === 'mid' ? 'mid' : 'lo';
/** 기본 주인공 몸: 코드로 만든 기사(12-23 사용자 승인). 제 모델이 아직 없는 직업(군주)도 이 몸. 예전 변환 기사는 ?3d&hero=knight 로 볼 때만 받음 */
/** 205 무대에 세울 차림. key 가 바뀌면 자세를 다시 잡음 */
/** 무대에서는 옷장(282)을 끔: 세울 차림이 이미 정해져 옴 */
const NOLOOK = { wep: '', arm: '', got: [] };
export interface StageLook { cls: ClsId; sex?: Sex; wep: typeof P.wep; arm: typeof P.arm; key: string; /** 빈 자리: 무대만 */ none?: boolean; /** 240 변신 도감: 이 변신 몸(몬스터 열쇠)을 세움 */ form?: string; /** 283 3D 도감: 이 몬스터(동료는 몸 이름)를 세움 */ mon?: string; /** 동료면 쓴 축제 모자(281)도 */ pet?: boolean }
/** 몬스터 대역: 제 몸의 동작 파일을 받는 동안 보이는 코드 흑기사(v81) */
const STAND = 'dknight2';
/** 모델 미리 보기: ?3d&hero=archer → 직업·저장본은 그대로 두고 주인공 모습만 그 모델로(사용자 12-11 "캐릭터 변경 쉽게") */
const HERO_PEEK = ((h: string | null) => h && (h in RIGGED || h === 'knight' || isCoded(h)) ? h : null)(new URLSearchParams(location.search).get('hero'));

type Act = 'idle' | 'walk' | 'run' | 'atk' | 'hit' | 'die' | 'cast' | 'roar';
interface Model { base: THREE.Object3D; clips: Record<string, THREE.AnimationClip> }
type Blade = { hi: number; a: [number, number, number]; b: [number, number, number]; r: number } | null;   // 손뼈 기준 칼날 축(강화 빛), 몸 메시 모양마다 한 번만 계산(geometry.userData.blade)
/** 몸 그림은 하나이고 갑옷 장식을 뼈에 붙이는 주인공(기사·군주는 armor3d 가 몸을 통째로 바꿈) */
const OUTFIT_BODY: Record<string, true> = { archer: true, mage: true };
const WHITE3 = new THREE.Color(1, 1, 1), hexOf = (c: string) => new THREE.Color(c).getHex();
/** 몸을 치우는 때(초)·몸 크기 배율 */
const dieStay = (m: Mon) => m.look === 'vargos' ? 12 : m.d.boss ? BOSS_FX.stay : 1.6, bodyK = (m: Mon) => Math.max(.55, Math.min(2.2, m.d.sz / 22));
interface Unit {
  o: THREE.Object3D; mx: THREE.AnimationMixer; ac: Partial<Record<Act, THREE.AnimationAction>>; cur: Act | ''; mats: THREE.MeshStandardMaterial[];
  px: number; py: number; yaw: number; atkA: number; key: string;
  base?: THREE.Color; rg?: boolean; sw?: Swing; mid?: string; bl?: THREE.Object3D; xr?: THREE.Object3D[];
  /** 287 보스의 둘째 모습 */ wkx?: import('./wake3d').WakeFx; wk2?: boolean; wkK?: number;
  wr?: WraithU;   // 코드 망령(wraith3d)
  dg?: boolean;   // 지하던전 물건을 참(depthlook)
  fz?: boolean;   // 변신한 몸의 크기를 쟀음(199)
  /** 사람 변신이 쥔 무기와 칼 재질(235) */ fw?: string; fb?: THREE.MeshStandardMaterial;
  dk?: DkU; dkF?: boolean; /** 283 도감 무대에 세운 것 */ tkey?: string; lo?: boolean; lw?: boolean;      // 코드 흑기사(dknight3d). dkF 몸을 다 받은 뒤 입혔음
  fm?: FormU;    // 변신 전용 몸(formbody3d)
  go?: Gone;     // 보스 몸 흩어짐(bossfx3d)
  im?: ImpU;     // 코드 임프(imp3d)
  qu?: QueenU; hi?: HideU; je?: ReturnType<typeof jellySkin>; wy?: ReturnType<typeof wyrmSkin>; wi?: WildU; tn?: TreantU; sp?: SpriteU;   // 코드 여왕·리치(queen3d·lich3d)
  pr?: PriestU;   // 코드 사제(priest3d)
  gl?: GolemU;   // 코드 골렘 살갗(golem3d)
  shd?: THREE.Object3D;   // 대검이라 접어 둔 방패(192)
  held?: ReturnType<typeof heldBlade>; armId?: string | null; /** 투구 대신 얹은 얼굴 */ fc?: THREE.Mesh; heldId?: string; ht?: HeroTint; bow?: ReturnType<typeof bowRig>; staff?: ReturnType<typeof staffRig>; bt?: number; bs?: { tc: number; tot: number }; wk?: BladeKind | 'bow'; mk?: AtkMarks; ms?: MSwing; mt?: number; wsp?: number; face?: number;   // 새 동작(mx3d): 칼 모양·칼질 표지·칼질 시간표·칼질 뒤 시간·걷기 발 속도·닿는 순간 칼끝 방향   // xr: 가림 실루엣(가려진 부분만)   // bl: 무기 강화 빛(주인공만)
    ac0?: Unit['ac']; mset?: string; mc?: number; mr?: number; wv?: [number, number]; vs?: number; dp?: { at: number; ts: number }; rk?: string; rts?: number;   // 종마다 움직임(mob3d MOB_SETS): 예전 동작·고른 묶음·칼질 닿는 비율·걷기/달리기 발 속도·잰 이동 속도·쓰러짐 재생
    // mid: 쓰는 모델 이름(models3d.ts, 받는 동안은 대역 STAND)   // sw: 지금 칼질 재생 계획   // 몬스터 빛깔·성남(정예 붉게) 상태
}

/** requestAnimationFrame 로 도는 간단한 ticker(Pixi ticker 대신). main.ts·bench.ts 가 add 만 씀 */
class Ticker {
  fns: ((t: { deltaMS: number }) => void)[] = []; last = 0; draw = () => {}; fps = 0; private n = 0; private acc = 0; onFps = (_f: number) => {}; onFrame = (_ms: number) => {}; private drawn = 0; /** 새 그림을 주문해도 되는지 */ ready = () => true;
  cap = 0;   // 0 = 제한 없음, 30 = 절약 화질(약한 폰)
  add(fn: (t: { deltaMS: number }) => void) { this.fns.push(fn); }
  start() {
    const loop = (now: number) => { if (this.last && !frameDue(now, this.last, this.cap)) { requestAnimationFrame(loop); return; } const d = this.last ? now - this.last : 16; this.last = now; this.acc += d; for (const f of this.fns) f({ deltaMS: d });
      if (this.ready()) { this.onFrame(this.drawn ? now - this.drawn : 16); this.drawn = now; this.n++; this.draw(); }   // 그래픽 장치가 밀렸으면 이번 그림은 건너뜀(놀이 계산은 계속)
      if (this.acc >= 500 && this.n) { this.fps = Math.round(this.n * 1000 / this.acc); this.n = 0; this.acc = 0; this.onFps(this.fps); } requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
}

export class Scene3D {
  /** 주인공을 화면 가운데에서 왼쪽으로 비켜 보이게 하는 거리(px): 강화 창이 주인공을 가릴 때(194) */ side = 0; private sideN = 0;
  zoom = 1.0; time = 60; shake = 0; hover: Mon | null = null; hero = false;
  app: { canvas: HTMLCanvasElement; ticker: Ticker };
  private r!: THREE.WebGLRenderer; private sc = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(32, 1, .1, 120);
  private sun = new THREE.DirectionalLight(0xfff0dc, 2.4); private hemi = new THREE.HemisphereLight(0xbfd0ff, 0x3a3020, 1.1);
  private host!: HTMLElement; private over = document.createElement('div');
  private KN!: Model; private DK!: Model;
  private me!: Unit; private npc!: Unit; private tcol = new THREE.Color();
  private mu = new Map<Mon, Unit>(); private free = new Map<string, Unit[]>();
  // 변환 모델: 필요할 때 받아 둠(받는 동안은 대역). null = 받기 실패 → 계속 대역
  private models = new Map<string, Model | null | 'loading'>(); private ldr = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); private heroId = HERO; private MX: Record<string, THREE.AnimationClip> | null = null; private MXR = new Map<string, Record<string, THREE.AnimationClip>>();   // 기사 아닌 주인공 모델에 옮긴 동작(모델별 한 번)   // 주인공 새 동작(mx3d), 받기 전·실패면 null
  private loot!: Loot3D; /** 보이는 바닥 전리품(uid) */ get lu() { return this.loot.at; } private ring!: THREE.Mesh; private hring!: THREE.Mesh; private dring!: THREE.Mesh;
  private deco!: Deco3D; private wx!: Weather3D; private pet!: THREE.Mesh; private petSrc: Src = { x: 0, y: 0, h: 2.1, c: STYLE.petLight[0], r: 4, a: 0, night: false, flick: 1 }; private petAcc = 0;
  // 몬스터 몸빛(용·임프·망령·리치): 가까운 3마리에 빌려 주는 불빛 자리
  private mglow: Src[] = [0, 1, 2].map(() => ({ x: 0, y: 0, h: 1.2, c: 0, r: 3, a: 0, night: false, flick: 0 }));
  private pglow: Src[] = [0, 1].map(() => ({ x: 0, y: 0, h: 1, c: 0, r: 4, a: 0, night: false, flick: 0 }));   // 투사체 불빛(불덩이·번개·얼음·적 투사체, 가까운 2개)
  private vign!: HTMLDivElement; private glow!: Glow3D; private uTime = { value: 0 };
  private camT = new THREE.Vector3(); private ray = new THREE.Raycaster(); private v = new THREE.Vector3(); private plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private terr!: Awaited<ReturnType<typeof buildTerrain>>; private fx!: Fx3D; private hud!: Hud3D; private light!: Light3D; private hall!: Hall3D; private depth!: Depth3D; private land!: Land3D; private props!: Props3D;
  private cs = new CritStop(); private rise = 0; private clk = 0; private bk = 1; private bi = new WeakMap<Mon, { ch: boolean; done: boolean }>(); private bc: { m: Mon; t: number } | null = null; private bo: { m: Mon; t: number } | null = null; private bcLast = -1e9; private banner!: HTMLDivElement;   // 부활 일어서기·보스 등장 연출(cine3d)
  private pDead = 0; private pSwing = 0; private pHit = 0; private pCast = 0; private q = 0; private fade!: HTMLDivElement; private arm!: THREE.Mesh; private envAcc = 0; private sky!: Sky3D; private water!: Water3D;

  constructor() { const c = document.createElement('canvas'); this.app = { canvas: c, ticker: new Ticker() }; }

  async init(host: HTMLElement, progress: (p: number, msg: string) => void) {
    this.host = host;
    progress(.05, '3D 화면을 켜는 중');
    this.gpu = gpuName(); try { weakOnce(localStorage, this.gpu); } catch { /* 사생활 모드 */ }
    try { this.r = new THREE.WebGLRenderer({ canvas: this.app.canvas, antialias: this.startQ() < 3, powerPreference: 'high-performance', stencil: true }); }
    catch { throw new Error('이 기기에서 3D(WebGL)를 켤 수 없습니다'); }
    this.app.canvas.addEventListener('webglcontextlost', () => this.onLost());   // 불러오는 중에 끊기는 것도 놓치지 않게 맨 먼저
    const r = this.r; if (this.startQ() >= 3) { installLite(r); installHole(r, this.sc); }
    r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
    r.shadowMap.enabled = true; lowBodies(); r.shadowMap.type = THREE.PCFSoftShadowMap;
    host.prepend(this.app.canvas); this.app.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none';
    this.over.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden'; this.app.canvas.after(this.over);
    { const tag = document.createElement('div'); tag.textContent = `3D 미리보기 v${V3D}`; this.build = V3D; this.perf = globalThis.localStorage?.getItem(PERF_KEY) === '1';   // 79 성능 표시: 끄면 판 번호만, 켜면 FPS·몬스터·그리기 수·삼각형·JS 메모리
      this.app.ticker.onFps = f => { if (!this.perf) { tag.textContent = `3D v${V3D}`; return; } const ri = this.r.info.render, mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory; tag.textContent = `3D 미리보기 v${V3D} · ${f} FPS · 몬스터 ${this.mu.size} · 그리기 ${ri.calls} · 삼각형 ${(ri.triangles / 1000).toFixed(0)}천${mem ? ` · 메모리 ${Math.round(mem.usedJSHeapSize / 1048576)}MB` : ''}${this.q ? ` · 화질 ${Q3D_NAMES[this.q]}` : ''}`; }; tag.className = 'perf'; this.over.append(tag); }
    // 순간이동·귀환 때 잠깐 어둡게(카메라가 지도를 가로질러 날지 않게)
    this.vign = document.createElement('div'); this.vign.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 45%,transparent 55%,rgba(0,0,0,.55) 100%);opacity:.55'; this.over.append(this.vign);   // 화면 가장자리 어둡게(2D 와 같게 밤엔 더 짙게)
    this.fade = document.createElement('div'); this.fade.style.cssText = 'position:absolute;inset:0;background:#000;opacity:0;transition:opacity .35s'; this.over.append(this.fade);
    { const mid = document.createElement('div'); mid.className = 'hud mid'; this.banner = document.createElement('div'); this.banner.className = 'bname'; mid.append(this.banner); this.over.append(mid); }   // 보스 등장 이름(자리는 css .mid, 209)
    const sc = this.sc; sc.background = new THREE.Color(0x1c2230); sc.fog = new THREE.Fog(0x1c2230, 20, 42);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024); Object.assign(this.sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 50 }); this.sun.shadow.bias = -.0005;
    this.setQuality(this.startQ(), false); this.app.ticker.onFrame = ms => { if (!this.autoQ || document.hidden || this.stg || this.dressing()) { this.aq.reset(); return; } const q = this.aq.push(ms, this.q); if (q !== null) { this.setQuality(q, false); this.resize(); try { localStorage.setItem(AUTO_KEY, String(q)); } catch { /* 사생활 모드 */ } this.onAutoQ(q); } };
    const rim = new THREE.DirectionalLight(0x9fb8ff, 1.0); rim.position.set(-6, 6, -8); this.rim = rim;
    sc.add(this.hemi, this.sun, this.sun.target, rim);
    progress(.15, '대지를 펼치는 중');
    const goStill = holdStill();
    await this.buildWorld();
    new Struct3D(sc); new Dungeon3D(sc, Q); new Cliff3D(sc, Q, this.terr.tex); this.sky = new Sky3D(sc, Q); this.outside = new Outside(sc, this.terr.tex, ANTI_TILE + PAVE); this.water = new Water3D(sc, Q);   // 배경: 다리·울타리·성문, 던전 바닥·천장·계단, 하늘·먼 산, 물면, 숲·바위 언덕과 절벽
    this.props = new Props3D(sc); this.deco = new Deco3D(sc); this.hall = new Hall3D(sc); this.depth = new Depth3D(sc); this.loot = new Loot3D(sc, this.uTime); this.loot.setLow(this.q >= 2); this.castle = new Castle3D(sc, this.uTime); this.tomb = new Tomb3D(sc); this.wx = new Weather3D(sc); this.ench = new EnchFx(sc); this.armFx = new ArmFx(sc); this.fAura = new FormAura(sc); this.setm = new SetMark(sc); this.glow = new Glow3D(sc, [...this.props.srcs, ...this.hall.srcs], this.deco.srcs); this.light = new Light3D(sc, this.sun, this.hemi, [...this.props.srcs, ...this.hall.srcs, ...this.depth.srcs, ...this.castle.srcs, ...this.tomb.srcs, ...this.deco.srcs, this.petSrc, ...this.mglow, ...this.pglow, { x: NPC.x + .5, y: NPC.y - .2, h: 1.7, c: 0xffd070, r: 5, a: .9, night: false, flick: 1 }]); this.fx = new Fx3D(sc); this.hud = new Hud3D(this.over, (x, h, y) => this.toScreen(x, h, y));
    progress(.4, '기사를 깨우는 중');
    // 시작할 때 받는 것은 뼈대·동작만 든 rig.glb(65KB) 와 저장된 직업의 변환 모델(궁수·마법사)뿐. 몸은 모두 코드(v81, tools/art/k3d/riglite.py)
    const my = heroOf(P.cls, P.sex), first = isCoded(my) ? my : HERO; if (!isCoded(my)) this.model(my);
    this.KN = Scene3D.prep(await this.ldr.loadAsync(a3d('lab/3d/rig.glb'))); progress(.65, '기사를 깨우는 중');
    await this.got.get(my); goStill(); progress(.9, '기사를 깨우는 중');
    loadMx('lab/3d/motion/clips/').then(c => { this.MX = c; }, e => console.warn('새 동작 못 받음(예전 동작으로)', e));
    this.DK = this.onRig(dknightBase());
    this.heroId = first; this.me = this.make(this.model(first)!, 1, null, 'hero'); this.me.ht = this.skin2(this.me); this.heroModel(); this.hero = true;
    this.npc = this.folkMake('merchant'); this.npc.o.position.set(NPC.x * TS, 0, NPC.y * TS);
    this.folkUp();
    const ringG = this.ringG = new THREE.RingGeometry(.42, .55, 32).rotateX(-Math.PI / 2);
    this.ring = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: 0xff5a4a, transparent: true, opacity: .85, depthWrite: false }));
    this.hring = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5, depthWrite: false }));
    this.ring.position.y = this.hring.position.y = .03; sc.add(this.ring, this.hring);
    // 갈 곳 표시(대상 없이 걸을 때, 2D destRing) · 동료 불씨(2D 늑대 대신 임시: 떠다니는 빛 구슬)
    this.dring = new THREE.Mesh(new THREE.RingGeometry(.28, .36, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd86a, transparent: true, opacity: .8, depthWrite: false }));
    this.dring.position.y = .035; this.dring.visible = false; sc.add(this.dring);
    this.pet = new THREE.Mesh(new THREE.SphereGeometry(.16, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffc890 }));
    this.pet.add(new THREE.Mesh(new THREE.SphereGeometry(.3, 12, 8), new THREE.MeshBasicMaterial({ color: STYLE.petLight[0], transparent: true, opacity: .25, blending: THREE.AdditiveBlending, depthWrite: false })));
    this.pet.visible = false; sc.add(this.pet);
    { const m = new THREE.MeshStandardMaterial({ side: THREE.FrontSide }); this.dollH = hideSkin(m); this.dollH.uDr.value = 1; this.dollH.uPt = this.uTime; this.doll = new THREE.Mesh(new THREE.BufferGeometry(), m); this.doll.scale.setScalar(.52); this.doll.castShadow = true; this.doll.visible = false; Scene3D.mine(this.doll); sc.add(this.doll); }   // 72 마법인형(doll3d, v79)
    // 갑옷 강화 고리(2D pRing). 갑옷 빛(196)이 생겨 변신 중에만 보임
    this.arm = new THREE.Mesh(new THREE.RingGeometry(.3, .62, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.arm.position.y = .04; this.arm.visible = false; sc.add(this.arm);
    this.setQuality(this.q, false);   // 위에서 만든 배경·불빛에도 시작 화질을
    const ro = new ResizeObserver(() => this.resize()); ro.observe(host); this.resize();
    const gate = new DrawGate(this.r.getContext() as WebGL2RenderingContext); this.app.ticker.ready = () => gate.ready(); this.app.ticker.draw = () => { if (this.stg) { this.r.render(this.stg.sc, this.stg.cam); this.stageDrew = this.stageOn ? 2 : 1; gate.mark(); return; } this.warm.tick(this.warmDt, P.cT <= 0 && !!this.me && !this.dressing(), this.r, this.cam, this.sc); this.warmDt = 0; this.slim.tick(this.sc, .034); this.terr.bake(this.r, this.camT.x, this.camT.z); this.r.render(this.sc, this.cam); gate.mark(); };
    if (new URLSearchParams(location.search).has('prof')) setTimeout(() => void import('./prof3d').then(m => m.prof(this.r, this.sc, this.cam, this.app.ticker, this.gpu)), 15000);
    this.app.ticker.start();
    progress(1, '준비 완료');
  }

  /** 화면 크기(CSS 픽셀). 매 장면 다시 읽으면 화면 배치를 새로 계산하느라 전투 계산의 40%를 써서, 바뀔 때만 잼(v136) */ private vw = 1; private vh = 1;
  private resize() {
    const w = this.host.clientWidth || innerWidth, h = this.host.clientHeight || innerHeight;
    if (this.q >= 3) this.r.setPixelRatio(lightRatio(w, h) * fastRatio(this.q));
    this.vw = w; this.vh = h; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.fx?.resize(h * this.r.getPixelRatio(), this.cam.fov);
  }

  /** 지도 → 바닥(타일마다 색 네모, 풀 타일은 풀 그림) + 막힌 타일(나무·바위·벽·집) 덩어리 */
  private wallNear = new Near3D(WALL_R); /** 바위·기둥: 벽처럼 화면에 보이는 것만 */ private rockNear = new Near3D(ROCK_R); private pilNear = new Near3D(ROCK_R); private trees!: Trees3D;
  private async buildWorld() {
    this.terr = await buildTerrain(this.sc);
    const treeOf: Record<'oak' | 'pine' | 'doak', THREE.Matrix4[]> = { oak: [], pine: [], doak: [] }, tufts: THREE.Matrix4[] = [], rocks: THREE.Matrix4[] = [], walls: THREE.Matrix4[] = [], dwalls: THREE.Matrix4[] = [], ruins: THREE.Matrix4[] = [], pillars: THREE.Matrix4[] = [];
    const m4 = (x: number, y: number, z: number, s: number, sy: number, rot: number) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot), new THREE.Vector3(s, sy, s));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = map[y * W + x]; if (t === Tl.VD) continue;
      const cx = (x + .5) * TS, cy = (y + .5) * TS, hr = hash(x, y, 3);
      const zz = t === Tl.TR ? zoneAt(x, y) : -1, toGrass = t === Tl.TR && (zz < 2 ? hash(x, y, 33) < STYLE.veg.fieldTreeToGrass : zz === 2 && hash(x, y, 33) < STYLE.veg.forestTreeToGrass);   // 2D 와 같게 나무 칸 일부는 풀 덤불(들판 45%·숲 30%)
      if (toGrass) for (let k = 0; k < 3; k++) tufts.push(m4(x + .1 + hash(x, y, 11 + k) * .8, tileH(x, y), y + .1 + hash(x, y, 21 + k) * .8, .9 + hash(x, y, 31 + k) * .6, .8 + hash(x, y, 41 + k) * .9, hash(x, y, 51 + k) * 6.28));
      else if (t === Tl.TR) treeOf[STYLE.dark[zoneAt(x, y)] || hash(x, y, 8) < (LAND[zoneAt(x, y)]?.dead ?? 0) ? 'doak' : hash(x, y, 6) < 1 - (LAND[zoneAt(x, y)]?.pine ?? .5) ? 'oak' : 'pine'].push(m4(cx + (hr - .5) * .3, tileH(x, y), cy + (hash(x, y, 4) - .5) * .3, .8 + hr * .5, .8 + hash(x, y, 5) * .7, hr * 6.28));
      else if ((t === Tl.G || t === Tl.DK) && hr < .6) for (let k = 0; k < 2; k++) tufts.push(m4(x + .15 + hash(x, y, 11 + k) * .7, 0, y + .15 + hash(x, y, 21 + k) * .7, .7 + hash(x, y, 31 + k) * .6, .6 + hash(x, y, 41 + k) * .8, hash(x, y, 51 + k) * 6.28));
      else if (t === Tl.RK || t === Tl.HS && zoneAt(x, y) === 9) { const r = rockSpot(x, y), up = new THREE.Vector3(0, 1, 0), m = m4(0, 0, 0, .7 + hr * .55, .65 + hr * .45, hr * 6.28).premultiply(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(up, new THREE.Vector3(-r.sx, 1, -r.sy).normalize()))); rocks.push(m.setPosition(r.x, r.h, r.y)); }
      else if (isBlock(x, y)) continue;   // 떨어진 막힌 칸은 기념물(land3d)
      else if (t === Tl.WL || t === Tl.DW) {   // 벽 종류(2D 와 같은 구분): 마을 성벽 / 2장 외곽 무너진 기둥 / 폐허 6종 높이 / 수몰 왕궁 홀 기둥 / 던전 벽 4종 높이
        const z = zoneAt(x, y), h = hash(x, y, 31);
        if (t === Tl.WL && z === 0) walls.push(m4(cx, 0, cy, 1, 1.7, 0));
        else if ((t === Tl.WL && z === 6) || (t === Tl.DW && (z === 7 && y >= 158 && x > 6 && x < W - 7 || isPillar(x, y)))) pillars.push(m4(cx, 0, cy, 1, t === Tl.DW ? 2.7 : 1.1 + h * 1.4, h * 6.28));
        else if (t === Tl.WL) ruins.push(m4(cx + (h - .5) * .12, 0, cy + (hash(x, y, 32) - .5) * .12, .82 + h * .18, [.55, .8, 1.05, 1.3, 1.55, .7][Math.floor(h * 6)], (h - .5) * .5));
        else dwalls.push(m4(cx, 0, cy, 1, [2.0, 2.2, 2.4, 2.6][Math.floor(h * 4)], 0));
      }
    }
    const inst = (g: THREE.BufferGeometry, mat: THREE.Material, list: THREE.Matrix4[], shadow = true, tint = 0, to: THREE.Object3D = this.sc, hue?: (x: number, z: number) => THREE.Color, near?: Near3D) => {
      if (!list.length) return;
      for (const ix of near ? cells(g, list, Infinity) : cells(g, list)) { const im = new THREE.InstancedMesh(g, mat, ix.length); ix.forEach((n, i) => im.setMatrixAt(i, list[n]));
      if (tint) { const c = new THREE.Color(); ix.forEach((n, i) => im.setColorAt(i, c.setHSL(.27 + (hash(n, 3, 9) - .5) * tint, .38, .17 + hash(n, 5, 9) * .08, THREE.SRGBColorSpace))); }
      if (hue) ix.forEach((n, i) => im.setColorAt(i, hue(list[n].elements[12], list[n].elements[14])));
      im.castShadow = shadow; im.receiveShadow = true; im.userData.band = bandOf(list[ix[0]].elements[14]); if (near) { near.add('inst', im, ix.length); im.count = 0; if (near === this.rockNear) stoneDraw(im, 4); } to.add(im); }
    };
    const leaf = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, flatShading: true }); seeThru(leaf);
    // 나무: 위아래 두 겹 잎(색 조금씩 다르게)
    // 나무: HF 모델(oak·pine·doak) 자리. 모델 전에는 없음: 모두 코드 나무
    // 참나무·소나무: 코드로 빚은 나무 + 먼 곳은 사진판(tree3d.ts). 마른 참나무(어두운 땅)는 모델
    this.trees = new Trees3D(this.sc, treeOf, k => bakeCards(this.r, k), (x, z) => zoneAt(Math.floor(x), Math.floor(z)));
    this.land = new Land3D(this.sc, treeOf.doak); this.hiland = new HiLand3D(this.sc, this.land.near); this.hiland.setLow(this.q >= 2);   // 마른 나무도 코드로(land3d)
    // 풀포기: 가는 잎 다발(그림자 없음, 바람에 흔들림: deco3d)
    inst(tuftGeo(), decoSkin(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 })), tufts, false, 0, this.sc, (x, z) => grassHue(zoneAt(Math.floor(x), Math.floor(z))));
    const zhue = (x: number, z: number, k: number) => hueOf(zoneAt(Math.floor(x), Math.floor(z)), k), WHITE1 = () => hueOf(0, 0);
    slot(this.sc, 'rock', rocks, g => inst(boulderGeo(), decoSkin(new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x9a948c, roughness: 1 })), rocks, true, 0, g, (x, z) => zhue(x, z, .5), this.rockNear), true, { mat: snowy, hue: (x, z) => { const h = rockHue(zoneAt(Math.floor(x), Math.floor(z))); return h ? new THREE.Color(...h) : zhue(x, z, .5); } }, this.rockNear);
    // 석벽: 속 상자(윗켜 하나만큼 낮게) + 가까이만 그리는 겉돌(wall3d). 높이별 두 모양을 90도씩 돌려 씀
    const m0 = new THREE.Matrix4(), p0 = new THREE.Vector3(), q0 = new THREE.Quaternion(), s0 = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    const clad = (list: THREE.Matrix4[], color: number, ruin: 0 | 1 | 2, moss: number, hue: (x: number, z: number) => THREE.Color) => {
      inst(new THREE.BoxGeometry(TS, 1, TS).translate(0, .5, 0), seeThru(masonry(new THREE.MeshStandardMaterial({ color, roughness: 1 }), moss), .55, true), list.map(m => { const e = m.clone(), n = courses(m.elements[5]); return ruin ? e.multiply(m0.makeScale(1, Math.max(.35, (n - ruin) / n), 1)) : e; }), true, 0, this.sc, hue);
      const mat = seeThru(ashlar(new THREE.MeshStandardMaterial({ color, vertexColors: true, roughness: 1 }), moss), .55, true), by = new Map<string, THREE.Matrix4[]>();
      for (const m of list) { m.decompose(p0, q0, s0); const v = Math.floor(hash(Math.floor(p0.x), Math.floor(p0.z), 71) * 8), k = s0.y.toFixed(2) + '|' + (v % 2) + '|' + bandOf(p0.z), l = by.get(k) ?? []; by.set(k, l); l.push(new THREE.Matrix4().compose(p0, q0.multiply(new THREE.Quaternion().setFromAxisAngle(Y, (v >> 1) * Math.PI / 2)), s0.setY(1))); }
      const geos = new Map<string, THREE.BufferGeometry>();
      for (const [k, l] of by) { const [h, v, band] = k.split('|'), gk = h + v; let g = geos.get(gk); if (!g) geos.set(gk, g = wallGeo(+h, ruin, +v + 1)); const im = new THREE.InstancedMesh(g, mat, l.length); l.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, hue(m.elements[12], m.elements[14])); }); im.receiveShadow = true; im.userData.band = +band; im.name = 'clad'; this.wallNear.add('wall', im, l.length); im.count = 0; this.sc.add(im); }
    };
    { const K = kerbSpots(map, W, H, Tl.WA, [Tl.DF, Tl.ST]), geo = [1, 2].map(kerbGeo), by = new Map<string, THREE.Matrix4[]>();
      for (const k of K) { const id = `${k.dark ? 1 : 0}|${Math.floor(hash(Math.floor(k.x * 2), Math.floor(k.y * 2), 81) * 2)}|${bandOf(k.y)}`, l = by.get(id) ?? []; by.set(id, l); l.push(m4(k.x, 0, k.y, 1, 1, k.ry)); }
      const mats = [0x9a948a, 0x5c5666].map(c => ashlar(new THREE.MeshStandardMaterial({ color: c, vertexColors: true, roughness: .9 }), .5));
      for (const [id, l] of by) { const [d, v, b] = id.split('|').map(Number), im = new THREE.InstancedMesh(geo[v], mats[d], l.length); l.forEach((m, i) => im.setMatrixAt(i, m)); im.receiveShadow = true; im.userData.band = b; im.name = 'clad'; this.wallNear.add('kerb', im, l.length); im.count = 0; this.sc.add(im); } }
    clad(walls, 0x9a9388, 0, .35, WHITE1); clad(ruins, 0x7d766c, 2, .8, (x, z) => zhue(x, z, .45)); clad(dwalls, 0xffffff, 1, 0, (x, z) => wallOf(zoneAt(Math.floor(x), Math.floor(z))));
    { const mat = seeThru(ashlar(new THREE.MeshStandardMaterial({ color: 0x8a8478, vertexColors: true, roughness: 1 }), .5), .55, true), by = new Map<string, THREE.Matrix4[]>();
      for (const m of pillars) { m.decompose(p0, q0, s0); const whole = s0.y > 2.6, h = whole ? 2.7 : Math.round(s0.y / .45) * .45, k = h.toFixed(2) + '|' + (whole ? 1 : 0), l = by.get(k) ?? []; by.set(k, l); l.push(new THREE.Matrix4().compose(p0, q0, s0.setY(1))); }
      for (const [k, l] of by) inst(pillarGeo(+k.split('|')[0], k.endsWith('1'), +k.split('|')[0] * 3), mat, l, true, 0, this.sc, (x, z) => HALL[zoneAt(Math.floor(x), Math.floor(z))] ? wallOf(zoneAt(Math.floor(x), Math.floor(z))).multiplyScalar(6) : zhue(x, z, .45), this.pilNear); }
  }

  private static prep(g: { scene: THREE.Object3D; animations: THREE.AnimationClip[] }): Model {
    upright(g.scene);
    g.scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } });
    return { base: g.scene, clips: Object.fromEntries(g.animations.map(c => [c.name, c])) };
  }
  /** 코드 몸에 기본 동작(rig.glb: 서기·걷기·칼질·맞음·쓰러짐)을 입힘. 새 동작(MX)이 오기 전까지 씀 */
  private onRig(base: THREE.Object3D): Model {
    base.traverse(o => { o.castShadow = true; });
    return { base, clips: Object.fromEntries(Object.entries(this.KN.clips).map(([k, c]) => [k, retarget(c, this.KN.base, base)])) };
  }
  private got = new Map<string, Promise<void>>();   // 받는 중인 모델(실패해도 끝남)
  /** 변환 모델 꺼내기: 있으면 바로, 처음이면 받기 시작하고 null(그동안 대역) */
  private model(id: string): Model | null {
    const v = this.models.get(id); if (v && v !== 'loading') return v; if (v === 'loading' || v === null) return null;
    this.models.set(id, 'loading');
    if (isCoded(id)) { const M = this.onRig(knightBase(LK.arm?.id, id === HERO_F)); this.models.set(id, M); return M; }
    if (id in CODED) { this.got.set(id, this.coded(id as keyof typeof CODED)); return null; }
    this.got.set(id, this.ldr.loadAsync(a3d(`lab/3d/${id}_${Q}.glb`)).then(g => { skinFix(id, g.scene); if (id === 'mage') lineRobe(g.scene); this.models.set(id, Scene3D.prep(g)); }, e => { console.warn('3D 모델 못 받음', id, e); this.models.set(id, null); }));
    return null;
  }
  /** 코드로 만든 몸 + 기사용 동작 묶음을 그 뼈로 옮긴 것. 동작을 못 받으면 대역 그대로 */
  private codedMx = new Map<string, Record<MobAct, THREE.AnimationClip>>();
  private coded(id: keyof typeof CODED): Promise<void> {
    if (isBody(id) && BODIES[id].own) return fleshReady(id, this.lite).then(() => { const base = bodyBase(id), R = BODIES[id].own!(); base.traverse(o => { o.castShadow = true; }); this.codedMx.set(id, R); this.models.set(id, { base, clips: { ...R } }); });   // 떠 있거나, 발 자리를 동작 안에서 땅에 맞춤(formlimb3d ik·gait)
    if (id === 'bird' || id === 'sprite') return (id === 'sprite' ? fleshReady(id, this.lite).then(() => spriteOn(5, true)) : Promise.resolve(birdOn(0, true))).then(o => o.p.then(() => o.g)).then(g0 => {   // 새·정령(wing3d·sprite3d): 동작도 코드로
      const base = id === 'bird' ? rigOf(g0, 'bird', BBONES) : rigOf(g0, 'sprite', XBONES), R = id === 'bird' ? birdClips() : spriteClips(); if (id !== 'sprite') plant(base, R.die, true);
      base.traverse(o => { o.castShadow = true; }); this.codedMx.set(id, R); this.models.set(id, { base, clips: { ...R } });
    });
    if (id === 'jelly' || id === 'rat' || id === 'wolf' || id === 'scorp' || id === 'bat' || id === 'wyrm' || id === 'wyrmf' || id === 'vargos') {   // 동작도 코드로(beast3d·wolf3d·scorp3d·wyrm3d)
      return fleshReady(id, this.lite).then(() => { const base = id === 'rat' ? ratBase() : id === 'wolf' ? wolfBase() : id === 'jelly' ? jellyBase() : id === 'scorp' ? scorpBase() : id === 'bat' ? batBase() : id === 'vargos' ? vargosBase() : wyrmBase(id === 'wyrmf'), R = id === 'rat' ? ratClips() : id === 'wolf' ? wolfClips() : id === 'jelly' ? jellyClips() : id === 'scorp' ? scorpClips() : id === 'bat' ? batClips() : id === 'vargos' ? vargosClips() : wyrmClips(id === 'wyrmf');
      if (id !== 'jelly' && id !== 'vargos') for (const k of id === 'wyrmf' || id === 'scorp' || id === 'bat' ? ['die'] as const : ['walk', 'run', 'atk', 'die'] as const) plant(base, R[k], k === 'die');
      if (id === 'wyrmf') { const t = R.die.tracks.find(t => t.name === 'hips.position')!; for (let i = 0; i < t.times.length; i++) t.values[i * 3 + 1] -= .24 * Math.min(1, t.times[i] / R.die.duration / .6); }   // 나는 몬스터는 .35m 띄워 그림: 쓰러질 때 그만큼 내림
      base.traverse(o => { o.castShadow = true; }); this.codedMx.set(id, R); this.models.set(id, { base, clips: { ...R } }); });
    }
    const L = MOB_SETS[CODED[id] as MobSet];
    return Promise.all([loadMx('lab/3d/motion/clips/', [...new Set(Object.values(L))]), fleshReady(id, this.lite), id === 'treant' ? treantOn(0, true).p : 0]).then(([c]) => {
      const fly = id === 'wraith' || id === 'queen' || id === 'lich', base = isBody(id) ? bodyBase(id) : { queen: queenBase, lich: lichBase, ghoul: ghoulBase, leech: leechBase, drown: drownBase, skel2: skelBase, gob: gobBase, golem: golemBase, treant: () => rigOf(treantOn(0, true).g, 'treant', TBONES), wraith: wraithBase, priest: priestBase, imp: impBase, dknight2: dknightBase }[id as 'queen'](), R = {} as Record<MobAct, THREE.AnimationClip>; for (const k of Object.keys(L) as MobAct[]) { const r = retarget(c[L[k]], this.KN.base, base); R[k] = isBody(id) ? plant(base, finishClip(id, k, r), k === 'die') : fly ? r : plant(base, r, k === 'die'); }
      base.traverse(o => { o.castShadow = true; }); this.codedMx.set(id, R); this.models.set(id, { base, clips: { ...R } });
    }, e => { console.warn('코드 모델 동작 못 받음(대역으로)', id, e); this.models.set(id, null); });
  }
  /** 주인공 모델: 직업 모델이 들어와 있으면 그것(models3d.ts), 아니면 기사 */
  /** 코드로 만든 기사(시험판 knight3d): 재질 붙이기. 방패도 같은 값 */
  private skin2(u: Unit): HeroTint {
    const ht: HeroTint = { arm: { value: new THREE.Color(1, 1, 1) }, armK: { value: 0 }, wep: { value: new THREE.Color(1, 1, 1) }, wepK: { value: 0 }, main: { value: new THREE.Color(1, 1, 1) }, mainK: { value: 0 } };
    for (const m of new Set(u.mats)) knightSkin(m, this.uTime); this.armLight(u.o, true); const s = u.o.getObjectByName('shield') as THREE.Mesh; if (s) Scene3D.mine(s); return ht;
  }
  /** 주인공이 든 것(방패·칼)도 몸으로 침: 뒤에 가린 몸에 가림 실루엣이 안 비치게(xray 와 같은 스텐실) */
  private static mine(m: THREE.Mesh) {
    m.renderOrder = 1; Object.assign(m.material as THREE.Material, { stencilWrite: true, stencilRef: 1, stencilFuncMask: 127, stencilWriteMask: 127, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
  }
  /** 갑옷 강화 빛(196)을 몸과 방패의 재질에 붙임. 변환 모델은 모양의 키를 재서 높이를 맞춤 */
  private armLight(o: THREE.Object3D, coded: boolean) {
    if (this.mating) return;   // 강화 빛은 값이 하나(내 갑옷)라 가족 몸에는 안 붙임
    o.traverse(n => { const m = n as THREE.Mesh, mt = m.material as THREE.MeshStandardMaterial; if (!m.isMesh || m.userData.xr || isHead(m) || !mt?.isMeshStandardMaterial) return; if (coded) { this.armFx.light(mt, 'knight', m.name === 'shield' ? 1.473 : 0); return; }
      m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox!, h = b.max.y - b.min.y; this.armFx.light(mt, 'glb', -b.min.y, h > 1e-3 ? 2.1 / h : 1); });
  }
  private heroModel() {
    const want = HERO_PEEK ?? heroOf(P.cls, P.sex); if (want === this.heroId) return;
    const M = this.model(want); if (!M) return;
    const old = this.me, was = this.heroU.get(want); this.heroU.set(this.heroId, old); if (was) this.me = was; else this.me = this.bodyOf(want, M); this.me.o.position.copy(old.o.position); this.me.yaw = old.yaw; this.me.o.rotation.y = old.yaw; this.me.px = old.px; this.me.py = old.py;
    (old.o.parent ?? this.sc).add(this.me.o); old.o.removeFromParent(); this.heroId = want;
  }
  private bodyOf(want: string, M: Model): Unit { const u = this.make(M, 1, null, 'hero'), lit = RIGGED[want]?.lit ?? 1; if (lit !== 1) for (const m of u.mats) if (m.name !== 'head') m.color.multiplyScalar(lit); /* 250 얼굴('head' 재질)은 밝히지 않음 */ u.ht = isCoded(want) ? this.skin2(u) : heroTint(u.o); if (!isCoded(want)) this.armLight(u.o, false); return u; }
  /* ---------- 216 가족 방: 다른 폰의 캐릭터 ---------- */
  private mating = false; private mateU = new Map<number, { u: Unit; hid: string; k: string; x: number; y: number; sw: number; t: number }>(); /** 내가 바라보는 각 */ get yaw() { return this.me?.yaw ?? 0; } /** 투구를 벗은 얼굴이 붙었는지 */ get faceOn() { return !!this.me?.fc; } /** 시험용: 서 있는 가족 수 */ get mateN() { return [...this.mateU.values()].filter(v => v.u.o.visible).length; }
  /** 옷 입히기는 모두 주인공(me·P)을 보고 하므로 한 칸 동안만 바꿔 놓았다가 되돌림(무대 stageTick 과 같은 방법) */
  private asMate(u: Unit | null, hid: string, w: Who, f: () => void) {
    const K = ['cls', 'sex', 'wep', 'arm', 'dead'] as const, keep = K.map(k => P[k]), bare = P.opt.bare, me = this.me, id = this.heroId; this.mating = true; Object.assign(P, { cls: w.cls, sex: w.sex ?? '', wep: w.wep, arm: w.arm, dead: 0 }); P.opt.bare = !!w.bare; if (u) this.me = u; this.heroId = hid;
    try { f(); } finally { this.me = me; this.heroId = id; this.mating = false; P.opt.bare = bare; K.forEach((k, i) => { (P as unknown as Record<string, unknown>)[k] = keep[i]; }); }
  }
  private dropMate(id: number) { const v = this.mateU.get(id); if (!v) return; this.mountOf(id, '', v.u, 0, 0, 0); v.u.mx.stopAllAction(); v.u.o.removeFromParent(); for (const m of v.u.mats) m.dispose(); this.mateU.delete(id); }
  private updMates(dt: number) {
    if (!MT.list.length && !this.mateU.size) return; for (const id of this.mateU.keys()) if (!MT.list.some(m => m.id === id)) this.dropMate(id);
    for (const m of MT.list) {
      const p = m.pos; if (!p) continue; const far = Math.hypot(p.x - P.x, p.y - P.y) > 30, want = heroOf(m.who.cls, m.who.sex); let v = this.mateU.get(m.id); if (far) { if (v) { v.u.o.visible = false; this.mountOf(m.id, '', v.u, 0, 0, 0); v.x = p.x; v.y = p.y; } continue; }
      if (v && v.hid !== want) { this.dropMate(m.id); v = undefined; }
      if (!v) { const M = this.model(want); if (!M || !this.MX) continue; let u!: Unit; this.asMate(null, want, m.who, () => { u = this.bodyOf(want, M); }); for (const x of u.xr ?? []) x.visible = false; v = { u, hid: want, k: '', x: p.x, y: p.y, sw: p.sw, t: 0 }; u.yaw = p.a; this.mateU.set(m.id, v); }
      const u = v.u, k = [m.who.cls, wepLook(m.who.wep), m.who.arm?.id, !!m.who.bare, (m.who.bare || heroOf(m.who.cls, m.who.sex) === HERO_F) && faceReady(lookId(m.who.cls, m.who.sex), this.ldr)].join(); if (v.k !== k) { v.k = k; this.asMate(u, want, m.who, () => { this.dressHero(); this.gearTint(); }); }
      for (const h of [u.held?.o, u.staff?.g, u.bow?.g]) if (h) h.visible = !!m.who.wep; if (u.shd) u.shd.visible = false; u.o.visible = true;
      const jump = Math.hypot(p.x - v.x, p.y - v.y) > 5, e = jump ? 1 : 1 - Math.exp(-dt * 9); v.x += (p.x - v.x) * e; v.y += (p.y - v.y) * e; u.o.position.set(v.x * TS, 0, v.y * TS); { const d = p.a - u.yaw; u.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 12); u.o.rotation.y = u.yaw; }
      v.t -= dt; if (p.dead) { if (u.cur !== 'die') this.play(u, 'die', .1, true); }
      else if (v.sw !== p.sw) { v.t = .75; this.play(u, 'atk', .1, true, this.clipLen(u, 'atk') / .8); }
      else if (v.t > 0 && u.cur === 'atk') { /* 휘두르는 중 */ }
      else if (!p.rd && (p.mv || Math.hypot(p.x - v.x, p.y - v.y) > .25)) this.play(u, 'walk', .15, false, u.wsp ? Math.max(.5, Math.min(3, strideRate(MOVE.base * TS, u.wsp))) : 1);
      else this.play(u, 'idle', .2);
      v.sw = p.sw; u.mx.update(dt); this.mountOf(m.id, p.rd && !p.dead ? STEEDS[p.rd - 1]?.body ?? '' : '', u, v.x, v.y, dt); u.o.updateMatrixWorld(true); const q = u.cur ? u.ac[u.cur]!.time / this.clipLen(u, u.cur) : 0;
      if (u.bow) u.bow.pull(u.o, u.cur === 'atk' && q > .35 && q < u.mk!.contact); if (u.staff && u.cur) u.staff.pose(u.o, u.cur, q, u.mk?.contact ?? .45, dt);
    }
  }
  private mateLabel(m: Mate): Label[] { const v = this.mateU.get(m.id); if (!v?.u.o.visible) return []; const L: Label[] = [{ x: v.x, y: v.y, h: 2.3, text: `${m.who.nick} Lv ${m.who.lv}`, color: '#8fe0ff', ttl: m.who.ttl }]; if (m.em && Date.now() - m.emT < 4000) L.push({ x: v.x, y: v.y, h: 2.72, text: m.em, color: '#fff2b8' }); return L; }
  /** 한 번 만든 직업 몸(205 직업 선택에서 바꿔 볼 때 다시 만들지 않게) */ private heroU = new Map<string, Unit>();

  /** 모델 하나 복제(뼈대째) + 동작 */
  private make(M: Model, sc: number, tint: number | null, key: string): Unit {
    const o = SkeletonUtils.clone(M.base); o.scale.setScalar(sc);
    const mats: THREE.MeshStandardMaterial[] = [];
    o.traverse(n => { const m = n as THREE.Mesh; if (m.isMesh) { const mt = (m.material as THREE.MeshStandardMaterial).clone(); if (tint !== null) mt.color = new THREE.Color(tint); m.material = mt; mats.push(mt); } });
    const mx = new THREE.AnimationMixer(o), ac: Unit['ac'] = {};
    for (const k of ['idle', 'walk', 'atk', 'hit', 'die', 'cast'] as Act[]) { const c = M.clips[k]; if (!c) continue; const a = mx.clipAction(c); if (k !== 'idle' && k !== 'walk') { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } ac[k] = a; }
    this.sc.add(o);
    const u: Unit = { o, mx, ac, cur: '', mats, px: 0, py: 0, yaw: 0, atkA: 0, key };
    if (key === 'hero') u.bl = this.bladeGlow(o);
    u.xr = this.xray(o, key === 'hero'); if (key !== 'hero') cullBox(o);
    this.play(u, 'idle', 0); return u;
  }
  /** 무기 강화 빛(enchant3d): 몸에 붙은 칼(예전 변환 기사)은 손뼈에 묶인 칼날 축을 따라 번지는 빛만. 칼이 손에 안 묶인 모델은 없음 */
  private bladeGlow(o: THREE.Object3D): THREE.Object3D | undefined {
    let s: THREE.SkinnedMesh | null = null;   // 몸 메시(가장 큰 것, 실루엣 사본은 뺌)
    o.traverse(n => { const m = n as THREE.SkinnedMesh; if (m.isSkinnedMesh && !m.userData.xr && (!s || m.geometry.attributes.position.count > s.geometry.attributes.position.count)) s = m; });
    const sk = s as THREE.SkinnedMesh | null; if (!sk) return undefined;
    const bones = sk.skeleton.bones, hi = bones.findIndex(b => b.name.replace(/[._]/g, '') === 'handR');
    const pts = (geo: THREE.BufferGeometry) => {   // 손뼈에만 묶인 정점(손뼈 기준 좌표)
      const g = geo.attributes, pos = g.position, si = g.skinIndex, sw = g.skinWeight, m = new THREE.Matrix4().multiplyMatrices(sk.skeleton.boneInverses[hi], sk.bindMatrix), v = new THREE.Vector3(), out: number[] = [];
      const ix = [si.getX.bind(si), si.getY.bind(si), si.getZ.bind(si), si.getW.bind(si)], wx = [sw.getX.bind(sw), sw.getY.bind(sw), sw.getZ.bind(sw), sw.getW.bind(sw)];
      for (let i = 0; i < pos.count; i++) for (let j = 0; j < 4; j++) if (ix[j](i) === hi && wx[j](i) > .95) { v.fromBufferAttribute(pos, i).applyMatrix4(m); out.push(v.x, v.y, v.z); }
      return out;
    };
    const g0 = (sk.userData.g0 ?? sk.geometry) as THREE.BufferGeometry, u0 = g0.userData as { blade?: Blade }, gu = sk.geometry.userData as { blade?: Blade };
    if (u0.blade === undefined) { u0.blade = null; if (hi >= 0) { const ax = bladeAxis(pts(g0), Math.max(1e-3, bones[hi].position.length())); if (ax) u0.blade = { hi, ...ax }; } }   // 축은 원래(안 줄인) 칼에서
    if (gu.blade === undefined) gu.blade = u0.blade && sk.geometry !== g0 ? { hi, ...bladeTrim(u0.blade, pts(sk.geometry)) } : u0.blade;   // 줄인 칼: 칼끝만 당김
    const bd = gu.blade; if (!bd) return undefined;
    let bone: THREE.Object3D | undefined; o.traverse(n => { const m = n as THREE.SkinnedMesh; if (!bone && m.isSkinnedMesh && m.skeleton.bones[bd.hi]) bone = m.skeleton.bones[bd.hi]; });
    if (!bone) return undefined;
    const a = new THREE.Vector3(...bd.a), b = new THREE.Vector3(...bd.b), at = (v: number) => a.clone().lerp(b, v);
    const gl = enchGroup(() => ({ line: Array.from({ length: 13 }, (_, i) => at(i / 12)), prof: u => 1 - .35 * u, skin: [], y: [0, 1], mode: 0, hw: 0, cut: [at(.3), b] })); bone.add(gl); return gl;
  }
  /** 가림 실루엣: 몸은 그릴 때 스텐실 1, 실루엣은 더 먼 깊이(가려진 곳)이면서 스텐실 1 이 아닌 곳에만 → 나무·집·벽 뒤 몸만 보이고 제 몸 위엔 안 겹침 */
  private xrM: Record<'hero' | 'mon', THREE.MeshLambertMaterial> | null = null;
  private xray(o: THREE.Object3D, hero: boolean): THREE.Object3D[] {
    const mk = (c: number) => { const m = new THREE.MeshLambertMaterial({ color: c, transparent: true, depthWrite: false, depthFunc: THREE.GreaterDepth, stencilWrite: true, stencilRef: 1, stencilFuncMask: 127, stencilWriteMask: 127, stencilFunc: THREE.NotEqualStencilFunc, stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp, stencilZPass: THREE.ReplaceStencilOp });   // 한 점은 한 번만 칠함(겹겹이 진해지지 않게)
      m.onBeforeCompile = f => { f.fragmentShader = f.fragmentShader.replace('#include <opaque_fragment>', `float xk = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); outgoingLight = diffuse; diffuseColor.a = mix(${XRAY.in.toFixed(3)}, ${XRAY.rim.toFixed(3)}, smoothstep(.35, .95, xk)); #include <opaque_fragment>`.replace(' #include', '\n#include')); };
      m.customProgramCacheKey = () => 'xray'; return m; };
    this.xrM ??= { hero: mk(XRAY.hero), mon: mk(XRAY.mon) };
    const out: THREE.Object3D[] = [], sk: THREE.SkinnedMesh[] = [];
    o.traverse(n => { const m = n as THREE.SkinnedMesh; if (m.isSkinnedMesh && m.geometry.attributes.position.count > 500) sk.push(m); });
    for (const m of sk) {
      m.renderOrder = 1;   // 몸은 나무·집·벽(묶음 그리기라 거리 정렬이 안 맞음)보다 뒤에 그려야 가려진 곳에 스텐실이 안 찍힘
      for (const mt of (Array.isArray(m.material) ? m.material : [m.material])) Object.assign(mt, { stencilWrite: true, stencilRef: 1, stencilFuncMask: 127, stencilWriteMask: 127, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
      const x = new THREE.SkinnedMesh(m.geometry, this.xrM[hero ? 'hero' : 'mon']); x.bind(m.skeleton, m.bindMatrix); x.userData.xr = true; x.renderOrder = 3; x.frustumCulled = false; x.castShadow = x.receiveShadow = false; x.visible = hero; lowDraw(x);
      m.add(x); out.push(x);
    }
    return out;
  }
  private skN = -1; private sk: { t: number; hit: number; bow: boolean; lead: number } | null = null; private skC = new WeakMap<THREE.AnimationClip, THREE.AnimationClip>();
  /** 스킬을 쓰면 그 스킬 동작을 틀고, 보이는 동안 true. 움직이거나 다음 기본 공격이 시작되면 끊음. 공격 스킬은 걷던 중에도 틀고 닿을 때까지는 안 끊음(적을 따라가며 쓰면 헛휘두른 듯 보이던 것) */
  private skillAct(u: Unit, dt: number): boolean {
    if (this.skN < 0) this.skN = P.skN;
    if (P.skN !== this.skN) {
      this.skN = P.skN; const a = SKILL_ACT[P.castId], c = a && u.mk ? (this.heroId === 'knight' ? this.MX : this.MXR.get(this.heroId))?.[a.c] : undefined;
      if (c && (!P.mv || P.swing > 0)) {
        let k = this.skC.get(c); if (!k) this.skC.set(c, k = c.clone());   // 기본 공격과 같은 원본이어도 따로 돌게
        const p = skillPlan(a, c.duration, (c.userData as { contact?: number }).contact), n = u.mx.clipAction(k);
        if (u.ac.cast !== n) { if (u.cur === 'cast') { u.ac.cast?.fadeOut(.08); u.cur = ''; } n.setLoop(THREE.LoopOnce, 1); n.clampWhenFinished = true; u.ac.cast = n; }
        this.play(u, 'cast', .08, true, p.ts, p.at); this.sk = { t: p.hold, hit: p.hit, bow: /_bow_/.test(a.c), lead: P.swing > 0 ? a.lead ?? CAST_LEAD : 0 }; return true;
      }
    }
    if (!this.sk) return false; this.sk.t -= dt; this.sk.lead -= dt;
    if ((this.sk.lead <= 0 && (P.mv || P.swing > this.pSwing + 1e-4)) || u.cur !== 'cast' || (this.sk.t <= 0 && P.swing <= 0)) { this.sk = null; return false; }
    return true;
  }
  private lifeW = 0; private runW = 0; private castW = 0; private mzV = new THREE.Vector3();
  private play(u: Unit, k: Act, fade = .15, restart = false, ts = 1, at = 0) {
    const a = u.ac[k]; if (!a) return;
    a.timeScale = ts;
    if (u.cur === k && !restart) return;
    a.reset().fadeIn(fade).play(); a.time = at; const o = u.cur ? u.ac[u.cur] : null; if (o && o !== a) o.fadeOut(fade); u.cur = k;
  }
  private face(u: Unit, dx: number, dy: number, dt: number) {
    if (Math.abs(dx) + Math.abs(dy) < 1e-4) return;
    const want = Math.atan2(dx, dy); let d = want - u.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); u.yaw += d * Math.min(1, dt * 12); u.o.rotation.y = u.yaw;
  }
  /** 칼날이 대상 가운데로 떨어지게 몸 돌리기(snap: 휘두르기 시작 순간 바로) */
  private aim(u: Unit, dx: number, dy: number, dt: number, snap: boolean) {
    const want = u.face !== undefined ? (Math.hypot(dx, dy) < 1e-4 ? null : Math.atan2(dx, dy) - u.face) : aimYaw(dx, dy, SWORD_X * u.o.scale.x); if (want === null) return;   // 새 동작: 닿는 순간 칼끝이 대상 쪽에 오게
    let d = want - u.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); u.yaw += snap ? d : d * Math.min(1, dt * 20); u.o.rotation.y = u.yaw;
  }
  /** 칼질 시작: 판정 순간에 닿고, 닿은 뒤는 다음 공격까지 천천히 마무리 */
  private swing(u: Unit, hitIn: number, total: number, maxSkip: number) {
    const sw = swingPlan(this.clipLen(u, 'atk'), hitIn, total, maxSkip, u.mc); u.sw = sw; this.play(u, 'atk', .08, true, sw.ts1, sw.start);
  }
  private slowTail(u: Unit) { const a = u.ac.atk; if (!u.ms && u.cur === 'atk' && a && u.sw && a.time >= this.clipLen(u, 'atk') * (u.mc ?? ATK_CONTACT)) a.timeScale = u.sw.ts2; }
  private flash(u: Unit, c: number) { for (const m of u.mats) m.emissive.setHex(c); }
  private clipLen(u: Unit, k: Act) { return u.ac[k]?.getClip().duration || 1; }

  /** 주인공에 새 동작·칼 입히기(mx3d, 사용자 12-11 "넣기"). 무기를 바꾸면 다시. 동작을 못 받았으면 예전 그대로.
   *  기사: 몸에 붙은 칼 길이를 바꿈. 다른 직업 모델(궁수 등): 기사 동작을 뼈 비틀림 맞춰 옮기고(retarget), 든 것(활)을 접고 따로 만든 칼을 쥐여 줌 */
  /** 지금 입은 모습 사진(v86, 초상·가방): 주인공만 층 5 로 골라 화면 왼쪽 아래 구석에 한 번 그려 옮겨 담음(다음 칸이 바로 덮어씀). 낮빛으로, 해를 비스듬히 보게 */
  shot(w: number, h: number, bust: boolean, turn = 0, far = 1): string | null {
    const u = this.me, r = this.r; if (!u?.o || P.dead || this.stg || this.dressing()) return null; const pr = r.getPixelRatio(), cv = r.domElement, k = Math.min(1.5, cv.width / pr / w, cv.height / pr / h), W = Math.floor(w * k), H = Math.floor(h * k); if (W < 40) return null;
    const o = u.o, sc = this.sc, L: THREE.Light[] = [], on: THREE.Object3D[] = [], back: (() => void)[] = []; sc.traverse(q => { if ((q as THREE.Light).isLight && !(q as THREE.PointLight).isPointLight) L.push(q as THREE.Light); });
    for (const q of L) { const i = q.intensity, c = q.color.clone(); back.push(() => { q.intensity = i; q.color.copy(c); }); q.layers.enable(5); }
    this.sun.intensity = 3; this.sun.color.set(0xfff0dc); this.hemi.intensity = 1.9; this.hemi.color.set(0xd8e0ff);
    o.traverse(q => { if (!q.userData.xr) { q.layers.enable(5); on.push(q); } });
    for (const m of u.mats) { const e = m.emissive.getHex(); m.emissive.setHex(0); back.push(() => m.emissive.setHex(e)); }   // 맞는 순간의 붉은 번쩍임은 사진에 넣지 않음
    const ry = o.rotation.y, s = this.sun.position.clone().sub(this.sun.target.position), yaw = Math.atan2(s.x, s.z) - .55; o.rotation.y = yaw + turn; o.updateMatrixWorld(true);
    const box = new THREE.Box3(), v = new THREE.Vector3(), hd = o.getObjectByName('head') ?? o.getObjectByName('Head'), at = o.getWorldPosition(new THREE.Vector3()), tall = hd ? (hd.getWorldPosition(new THREE.Vector3()).y - at.y) * 1.14 : box.setFromObject(o).getSize(v).y, cam = new THREE.PerspectiveCamera(20, W / H, .1, 60); cam.layers.set(5);
    const mid = bust && hd ? hd.getWorldPosition(new THREE.Vector3()).add(v.set(0, tall * .035, 0)) : at.clone().add(v.set(0, tall * (bust ? .86 : .5), 0)), d = (bust ? tall * .17 : tall * .62 * far) / Math.tan(10 * Math.PI / 180), a = yaw + (bust ? .3 : .22);
    cam.position.set(mid.x + Math.sin(a) * d, mid.y + d * .08, mid.z + Math.cos(a) * d); cam.lookAt(mid); cam.updateMatrixWorld(true);
    const bg = sc.background, fog = sc.fog as THREE.Fog, fn = fog.near, ff = fog.far, au = r.shadowMap.autoUpdate, cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(), sz = r.getSize(new THREE.Vector2());
    sc.background = null; fog.near = 900; fog.far = 1000; r.shadowMap.autoUpdate = false; r.setClearColor(0x17131a, 1); r.setViewport(0, 0, W, H); r.setScissor(0, 0, W, H); r.setScissorTest(true); r.clear(); r.render(sc, cam);
    const c = document.createElement('canvas'), pw = Math.floor(W * pr), ph = Math.floor(H * pr); c.width = pw; c.height = ph; c.getContext('2d')!.drawImage(cv, 0, cv.height - ph, pw, ph, 0, 0, pw, ph);
    r.setScissorTest(false); r.setViewport(0, 0, sz.x, sz.y); r.setClearColor(cc, ca); r.shadowMap.autoUpdate = au; sc.background = bg; fog.near = fn; fog.far = ff; o.rotation.y = ry; o.updateMatrixWorld(true); for (const q of on) q.layers.disable(5); for (const q of L) q.layers.disable(5); for (const f of back) f();
    this.r.render(this.sc, this.cam); return c.toDataURL('image/webp', .9);
  }
  /** 주인공 모델을 아직 받는 중인지 */
  private dressing() { return this.heroId !== heroOf(P.cls, P.sex); }
  /** 지팡이·활에 기사 장비와 같은 재질 */
  private stickSkin(g: THREE.Object3D, gem: THREE.MeshStandardMaterial) { gemSkin(gem, this.uTime); g.traverse(o => { if (!o.userData.stick) return; const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial; m.color.set(0xffffff); knightSkin(m, this.uTime); Scene3D.mine(o as THREE.Mesh); }); }
  /** 엘프 경갑·마법사 로브: 갑옷마다 어깨·가슴·등 장식(outfit3d) */
  /** 바로 앞에 벗은 장식의 재질: 새 것이 그려진 뒤에 버림(먼저 버리면 갈아입을 때마다 재질을 다시 만들며 멈칫함) */ private outOld: THREE.Material[] = [];
  private outfit(u: Unit, hid: string, a: string | null) {
    const M = this.models.get(hid), ch = u.o.getObjectByName('chest'); if (!M || M === 'loading' || !ch) return; u.armId = a; for (const m of this.outOld.splice(0)) m.dispose();
    const old = ch.getObjectByName('outfit'); if (old) { old.removeFromParent(); old.traverse(n => { const m = n as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); this.outOld.push(m.material as THREE.Material); } }); }
    const g = a ? outfitRig(M.base, a, hid === 'archer' ? .07 : 0, m => { knightSkin(m, this.uTime); if (!this.mating) this.armFx.light(m, 'knight'); }, m => gemSkin(m, this.uTime)) : null; if (!g) return; g.name = 'outfit'; g.traverse(n => { if ((n as THREE.Mesh).isMesh) Scene3D.mine(n as THREE.Mesh); }); ch.add(g);
  }
  /** 투구 대신 얼굴(222): 몸과 같은 스텐실, 맞을 때 번쩍임, 벽 뒤에 가려질 때의 실루엣(나만) */
  private unhelm(u: Unit, cls: string | null) {
    if (u.fc) { u.mats = u.mats.filter(m => m !== u.fc!.material); u.xr = u.xr?.filter(x => x.parent !== u.fc); u.fc = undefined; } const m = putFace(u.o, cls); if (!m) return; u.fc = m; Scene3D.mine(m); for (const c of m.children) if (c.name === 'band') Scene3D.mine(c as THREE.Mesh); u.mats = [...u.mats, m.material as THREE.MeshStandardMaterial];
    if (!this.mating && this.xrM) { const x = new THREE.Mesh(m.geometry, this.xrM.hero); x.userData.xr = true; x.renderOrder = 3; x.castShadow = x.receiveShadow = false; x.visible = u.xr?.[0]?.visible ?? true; m.add(x); u.xr = [...u.xr ?? [], x]; }
  }
  private dressHero() {
    const u = this.me, MX0 = this.MX, hid = this.heroId; { const a = LK.arm?.id ?? null; if (isCoded(hid)) { const lord = P.cls === 'lord', fc = lookId(P.cls, P.sex), ok = (hid === HERO_F || !!P.opt.bare) && faceReady(fc, this.ldr), bare = !!P.opt.bare && ok, open = ok && !bare, k = (a ?? 'none') + (lord ? '@' : '') + (bare ? '!' : open ? '^' : ''); if (u.armId !== k) { u.armId = k; wear(u.o, a, lord, bare, hid === HERO_F, open); this.unhelm(u, ok ? fc : null); } } else if (OUTFIT_BODY[hid] && u.armId !== a) this.outfit(u, hid, a); } if (!MX0) return;
    { const h = u.staff ?? u.bow; if (h && h.kind !== staffKind(wepLook(LK.wep))) u.wk = undefined; if (u.held && u.heldId !== LK.wep?.id) u.wk = undefined; }   // 지팡이·활·검 모양이 바뀌면 다시 쥠
    const knight = hid === 'knight', kind = knight ? bladeKind(LK.wep?.id) : HERO_BOW[hid] && CLS[P.cls]?.proj === 'arrow' ? 'bow' : heroBlade(hid, LK.wep?.id); if (u.wk === kind) return;   // 활은 화살 쏘는 직업일 때만(겉모습만 궁수인 기사는 칼로 붙어 싸움, 사용자 12-11)
    let MX = MX0;
    if (!knight) {
      const M = this.models.get(hid); if (!M || M === 'loading') return;
      if (!M.base.getObjectByName('handR')) return;   // 뼈 이름이 다른 모델은 옮기지 않음
      let R = this.MXR.get(hid); if (!R) { R = {}; for (const [n, c] of Object.entries(MX0)) { const r = retarget(c, this.KN.base, M.base); R[n] = hid === HERO_F && (n === MX_SET['1h'].idle || n === MX_SET['2h'].idle) ? poise(r, M.base) : r; } this.MXR.set(hid, R); }
      MX = R;
      const own = !!HERO_OWN[hid] && kind !== 'bow';   // 칼 대신 지팡이(아래 staffRig)
      if (isCoded(hid)) { const s = u.o.getObjectByName('shield')!; s.visible = kind !== 'great'; u.shd = kind === 'great' ? s : undefined; }   // 대검은 두 손
      else if (!own) u.o.traverse(n => {   // 든 것 접기(한 번 만들어 둠). 가림 실루엣도 같은 모양
        const m = n as THREE.SkinnedMesh; if (!m.isSkinnedMesh || m.userData.xr || m.geometry.attributes.position.count <= 500) return;
        const g0 = (m.userData.g0 ??= m.geometry) as THREE.BufferGeometry; if (!g0.userData.empty) { const cur = m.geometry; m.geometry = g0; g0.userData.empty = emptyHandGeo(m); m.geometry = cur; }
        m.geometry = g0.userData.empty as THREE.BufferGeometry; for (const c of m.children) if (c.userData.xr) (c as THREE.SkinnedMesh).geometry = m.geometry;
      });
      u.held?.o.removeFromParent(); u.held = undefined; u.bow?.g.removeFromParent(); u.bow = undefined; u.staff?.g.removeFromParent(); u.staff = undefined;
      if (kind === 'bow') { const c = MX[MX_SET.bow.atk], am = c.userData as { contact?: number }; u.bow = bowRig(M.base, c, ((am.contact ?? .71) - .04) * c.duration, staffKind(wepLook(LK.wep))); this.stickSkin(u.bow.g, u.bow.cm); u.o.getObjectByName('handL')!.add(u.bow.g); }   // 활: 왼손, 다 당긴 자세에 맞춤
      else if (own) { u.staff = staffRig(M.base, MX[MX_SET.mag.idle], staffKind(wepLook(LK.wep))); this.stickSkin(u.staff.g, u.staff.cm); u.o.getObjectByName('handR')!.add(u.staff.g); }
      else { u.held = heldBlade(this.KN.base, M.base, kind, isCoded(hid) ? { palm: hid === HERO_F ? PALM * .84 : PALM, mid: (v, w) => swordMid(LK.wep?.id, v, w), mesh: (L, w) => { const mt = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }); knightSkin(mt, this.uTime, true); const b = new THREE.Mesh(swordGeoOf(L, w, LK.wep?.id), mt); b.castShadow = true; Scene3D.mine(b); return b; } } : undefined); u.heldId = LK.wep?.id; u.o.getObjectByName('handR')!.add(u.held.o); }
      u.bl?.removeFromParent(); u.bl = u.staff?.gl ?? u.bow?.gl ?? u.held?.gl;   // 강화 빛: 지팡이 수정·활 줄기·쥔 칼날(기사는 몸에 붙은 칼)
    } else { this.bladeTo(u.o, kind as BladeKind); u.bl?.removeFromParent(); u.bl = this.bladeGlow(u.o); }
    const st = kind === 'bow' ? MX_SET.bow : HERO_OWN[hid] ? MX_SET.mag : MX_SET[setOf(kind)];
    // 동작: 같은 묶음의 대기·걷기·칼질(쏘기)·맞음·쓰러짐. 활은 기사 대기와 섞지 않게 한 묶음(15 설계서 7장). 활 주인공의 주문 동작도 쏘기
    u.mx.stopAllAction();
    const run = u.bow || u.staff ? MX[st.walk] : (MX['run+' + setOf(kind as BladeKind)] ??= runMix(MX[RUN_LEGS], MX[st.walk]));   // 기사·군주: 걷기를 빨리 돌리지 않고 달림(사용자 12-23)
    for (const k of ['idle', 'walk', 'atk', 'hit', 'die'] as const) { const c = k === 'walk' ? run : MX[st[k]]; if (!c) continue; const a = u.mx.clipAction(c); if (k !== 'idle' && k !== 'walk') { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } u.ac[k] = a; }
    if (u.bow) { const a = u.mx.clipAction(MX[st.atk].clone()); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; u.ac.cast = a; }
    if (u.staff) { const a = u.mx.clipAction(MX[MX_SET.mag.cast]); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; u.ac.cast = a; }   // 주문(치유·강화)도 지팡이 동작
    const ad = MX[st.atk].userData as { raise?: number; contact?: number };
    u.mk = { raise: ad.raise ?? .3, contact: ad.contact ?? .5 }; u.wsp = (run.userData as { speed?: number }).speed; u.wk = kind; u.ms = undefined; u.sw = undefined; u.bs = undefined;
    u.face = u.bow ? u.bow.face : u.staff ? 0 : this.tipFace(u); u.cur = ''; this.play(u, P.dead > 0 ? 'die' : 'idle', 0, true);
  }
  /** 몸에 붙은 칼 길이 바꾸기(예전 변환 기사 ?3d&hero=knight). 원본 몸 모양(g0)에서 칼 모양마다 한 번 만들어 둠. 가림 실루엣도 같은 모양 */
  private bladeTo(o: THREE.Object3D, kind: BladeKind) {
    o.traverse(n => {
      const m = n as THREE.SkinnedMesh; if (!m.isSkinnedMesh || m.userData.xr || m.geometry.attributes.position.count <= 500) return;
      const g0 = (m.userData.g0 ??= m.geometry) as THREE.BufferGeometry, wg = (g0.userData.wg ??= {}) as Partial<Record<BladeKind, THREE.BufferGeometry>>;
      if (!wg[kind]) { const cur = m.geometry; m.geometry = g0; wg[kind] = weaponGeo(m, kind); m.geometry = cur; }
      m.geometry = wg[kind]!; for (const c of m.children) if (c.userData.xr) (c as THREE.SkinnedMesh).geometry = m.geometry;
    });
  }
  /** 칼질 닿는 순간 칼끝이 몸 기준 어느 쪽인지(라디안, 앞 0, 오른쪽 +). 몸을 그만큼 덜 돌려 칼끝이 대상에 닿게 */
  private tipFace(u: Unit): number {
    const a = u.ac.atk; let sk: THREE.SkinnedMesh | null = null;
    u.o.traverse(n => { const m = n as THREE.SkinnedMesh; if (m.isSkinnedMesh && !m.userData.xr && (!sk || m.geometry.attributes.position.count > sk.geometry.attributes.position.count)) sk = m; });
    const s = sk as THREE.SkinnedMesh | null; if (!a || !s || !u.mk) return 0;
    a.reset().play(); a.timeScale = 0; a.time = u.mk.contact * a.getClip().duration; u.mx.update(0); u.o.updateMatrixWorld(true);
    const v = u.held ? u.held.o.localToWorld(u.held.tip.clone()) : s.localToWorld(s.getVertexPosition(tipIndex(s), new THREE.Vector3())); u.o.worldToLocal(v); a.stop();
    return Math.hypot(v.x, v.z) > .1 ? Math.atan2(v.x, v.z) : 0;
  }

  private lionOk = false;
  update(dt: number) {
    if (!this.me) { fx.length = 0; return; }   // 불러오는 중 쌓인 효과는 버림(한꺼번에 터지지 않게)
    if (this.ph) { dt = 0; fx.length = 0; }   // 284 사진 모드: 그림이 그 순간에 멈춤
    if (this.stg) { this.stageTick(dt); return; }   // 205 캐릭터·직업 선택 무대
    this.warmDt += dt; const real = dt, crit = fx.some(f => f.k === 'hit' && f.c === CRIT);
    if (fx.length) { for (const f of fx) this.handleFx(f); fx.length = 0; }   // 게임 효과 대기열 → 피해 숫자·타격·스킬·보스 경고 고리·소리(main.ts 가 handleFx 에 소리를 붙임). 2D render/scene.ts 와 같은 자리
    dt = this.cs.step(dt, crit, feel.stop, !!P.opt.lowFx); this.time += dt;   // 197 치명타 짧은 멈춤: 게임이 서 있는 동안 그림도 섬(dt 0). 불티·섬광은 천천히, 숫자는 그대로 흐름
    // 주인공
    this.heroModel(); this.dressHero(); for (const h of [this.me.held?.o, this.me.staff?.g, this.me.bow?.g]) if (h) h.visible = !!LK.wep;   // 194 증발하면 손에서도 사라짐(예전엔 무기가 없어도 기본 칼이 그대로 보였음)
    const me = this.me, x = P.x * TS, z = P.y * TS;
    const mdx = x - me.px, mdz = z - me.py; me.px = x; me.py = z; me.o.position.set(x, 0, z);
    { const a = me.ac.atk, tg = P.tgt; if (!me.mk && !me.bow && me.cur === 'atk' && a && tg && !tg.dead && !P.dead) { const l = lungeOf(a.time / this.clipLen(me, 'atk')) * LUNGE_M, dx = tg.x - P.x, dz = tg.y - P.y, d = Math.hypot(dx, dz); if (d > .5) me.o.position.set(x + dx / d * l, 0, z + dz / d * l); } }   // 공격 때 앞으로 내딛기
    if (this.ph?.pose) this.phPose(me);
    else if (P.dead > 0) { if (!this.pDead) this.play(me, 'die', .1, true); }   // 사망: Mixamo 사망 동작으로 쓰러져 누운 채 머묾
    else if (this.pDead > 0 && me.ac.die) { const L = this.clipLen(me, 'die'); this.play(me, 'die', 0, true, riseRate(L), L); this.rise = RISE_T; this.fx.rise(P.x, P.y); }   // 부활: 같은 동작을 거꾸로 재생해 일어섬 + 빛기둥
    else if (this.rise > 0 && me.cur === 'die' && !P.mv && !(P.swing > 0) && !(P.castT > 0)) this.rise -= dt;   // 일어서는 중(움직이거나 공격하면 바로 끊음)
    else if (this.skillAct(me, dt)) { if (P.tgt && !P.tgt.dead && P.castId !== 'evade') this.aim(me, P.tgt.x - P.x, P.tgt.y - P.y, dt, true); }   // 스킬마다 다른 동작
    else if (P.swing > 0 && (me.bow || me.staff)) { if (P.swing > this.pSwing + 1e-4 || me.cur !== 'atk') { me.bs = { tc: P.swT * BOW_SHOT, tot: Math.max(P.swT, P.cd) }; me.bt = 0; this.play(me, 'atk', .1, true, 0, 0); } if (P.tgt && !P.tgt.dead) this.aim(me, P.tgt.x - P.x, P.tgt.y - P.y, dt, true); }   // 활·지팡이: 든 자세에서 시작해 게임 화살이 나가는 순간에 놓음
    else if (P.swing > 0 && CLS[P.cls]?.proj && me.ac.cast) { if (P.swing > this.pSwing + 1e-4 || me.cur !== 'cast') this.play(me, 'cast', .08, true, this.clipLen(me, 'cast') / Math.max(.2, P.swT)); }   // 활·마법: 시전 동작으로 쏨
    else if (P.swing > 0) { if (P.swing > this.pSwing + 1e-4 || me.cur !== 'atk') { if (me.mk) { me.ms = fitSwing(swingOf(WEP[LK.wep?.id || 'none'] ?? WEP.sword), P.swT * ATK_CONTACT, Math.max(P.swT, P.cd)); me.mt = 0; this.play(me, 'atk', fadeOf(me.cur || 'idle', 'atk'), true, 0, 0); } else this.swing(me, P.swT * ATK_CONTACT, Math.max(P.swT, P.cd), .25); if (P.tgt && !P.tgt.dead) this.aim(me, P.tgt.x - P.x, P.tgt.y - P.y, dt, true); } }
    else if (!me.mk && P.castT > 0 && me.ac.cast && !P.mv) { if (P.castT > this.pCast + 1e-4 || me.cur !== 'cast') this.play(me, 'cast', .08, true, this.clipLen(me, 'cast') / Math.max(.2, P.castT)); }   // 주문(치유·강화): 시전 동작이 있는 모델만
    else if (me.cur === 'atk' && !P.mv && me.ac.atk && me.ac.atk.time < this.clipLen(me, 'atk') - .02) { /* 칼질 마무리 */ }
    else if (!P.mv && me.ac.hit && (P.hitT > this.pHit + 1e-4 || (me.cur === 'hit' && me.ac.hit.time < this.clipLen(me, 'hit') - .02))) { if (me.cur !== 'hit' || P.hitT > this.pHit + 1e-4) this.play(me, 'hit', .05, true, 1.4); }   // 맞으면 움찔(서 있을 때)
    else if (P.mv && !this.rideW) this.play(me, 'walk', me.mk ? fadeOf(me.cur || 'idle', 'walk') : .15, false, me.wsp ? Math.max(.5, Math.min(3, strideRate(MOVE.base * spd().mv * armMv() * TS, me.wsp))) : Math.max(.6, Math.min(2.2, this.clipLen(me, 'walk') / WALK_T * spd().mv * armMv())));   // 새 동작은 발 속도로 맞춤(15 설계서 3-3)   // 갑옷 무게 이동 배율(15 설계서 3-3)도 곱해 발이 미끄러지지 않게
    else this.play(me, 'idle', me.mk ? fadeOf(me.cur || 'idle', 'idle') : .15);
    if (me.ms && me.cur === 'atk' && me.ac.atk) { me.mt = (me.mt ?? 0) + dt; me.ac.atk.time = swingPhase(me.ms, me.mk!, me.mt) * this.clipLen(me, 'atk'); }   // 새 칼질: 천천히 들고·빠르게 내려치고·닿는 순간 멈춤(게임 판정 시각에 닿음)
    if (me.bs && me.cur === 'atk' && me.ac.atk) { me.bt = (me.bt ?? 0) + dt; me.ac.atk.time = bowPhase(me.bt, me.bs.tc, me.bs.tot, me.mk!.raise, me.mk!.contact) * this.clipLen(me, 'atk'); }
    this.pDead = P.dead; this.pSwing = P.swing; this.pHit = P.hitT; this.pCast = P.castT;
    if (P.tgt && !P.tgt.dead && (P.swing > 0 || !P.mv)) this.aim(me, P.tgt.x - P.x, P.tgt.y - P.y, dt, false); else this.face(me, mdx, mdz, dt);
    this.slowTail(me); this.flash(me, P.hitT > 0 ? 0x601010 : 0);
    if (me.bow || me.staff) idleUndo(me.o); if (me.shd) me.shd.visible = !!this.sk && SHIELD_ACT.has(P.castId);   // 192 대검을 들어도 방패 스킬에는 방패를 꺼냄
    me.mx.update(dt);
    if (me.bow) { this.lifeW += ((me.cur === 'idle' ? 1 : 0) - this.lifeW) * Math.min(1, dt * 5); idleLife(me.o, this.time, this.lifeW); this.runW += ((me.cur === 'walk' ? 1 : 0) - this.runW) * Math.min(1, dt * 8); runUp(me.o, this.runW); }   // 엘프 대기: 둘러보기·숨쉬기
    if (me.staff) { this.castW += ((me.cur === 'cast' ? 1 : 0) - this.castW) * Math.min(1, dt * 14); headUp(me.o, this.castW); }   // 211 스킬 동작에서 숙인 고개를 세움
    if (me.bow) { const k = me.cur === 'atk' || me.cur === 'cast' ? me.cur : null, p = k ? me.ac[k]!.time / this.clipLen(me, k) : 0; me.o.updateMatrixWorld(true); me.bow.pull(me.o, k === 'cast' && this.sk ? this.sk.bow && p < this.sk.hit : !!k && p > .35 && p < me.mk!.contact); }   // 시위: 당기는 동안 오른손에
    if (me.staff && me.cur) { const a = me.ac[me.cur], c = a?.getClip(), hit = me.cur === 'cast' && !!c && /_atk/.test(c.name); me.o.updateMatrixWorld(true); me.staff.pose(me.o, hit ? 'atk' : me.cur, a ? a.time / this.clipLen(me, me.cur) : 0, (hit ? (c!.userData as { contact?: number }).contact : me.mk?.contact) ?? .45, dt); }
    // 상인: 가까우면 주인공을 봄
    if (!this.npcF) { const n = this.npc; if (Math.hypot(P.x - NPC.x, P.y - NPC.y) < 6) this.face(n, P.x - NPC.x, P.y - NPC.y, dt); n.mx.update(dt); }   // 상인: 마을 동작을 못 받았을 때만 예전대로
    // 마을 사람(folk3d): 가까우면 주인공 쪽, 멀면 처음 방향. 아주 멀면 숨기고 멈춤
    this.updVillage(dt);
    for (const f of this.folkU) {
      const v = this.vilOf(f.i); if (v) this.vilMove(f, v, dt);
      const dx = P.x - f.x, dy = P.y - f.y, r = Math.hypot(dx, dy); f.u.o.visible = r < FOLK_FAR; if (!f.u.o.visible) { if (v) { v.busy = false; v.jump = true; } continue; }
      if (v ? v.act !== 'sit' && !v.busy && (v.hold > 0 || !v.walk && v.act === 'home' && r < FOLK_FACE) : r < FOLK_FACE) this.face(f.u, dx, dy, dt); else { const w = v ? v.yaw : f.yaw; this.face(f.u, Math.sin(w), Math.cos(w), v?.walk ? dt * .7 : dt * .3); }
      if (f.i < 0) { if (r < FOLK_FACE && !f.near) { f.near = true; this.folkReact(f); } else if (r > FOLK_FACE * 2) f.near = false; }   // 상인: 다가오면 손 흔들기
      if (f.rt > 0 && (f.rt -= dt) <= 0) { f.loop.reset().fadeIn(FOLK_MIX).play(); f.re?.fadeOut(FOLK_MIX); }
      f.wk?.po.undo(); f.u.mx.update(dt); if (v) this.vilWork(f, v, dt);
    }
    // 몬스터: 가까운 것만 3D 로(멀어지면 되돌려 다시 씀)
    for (const [m, u] of this.mu) if ((m.dead && m.die > dieStay(m)) || Math.hypot(m.x - P.x, m.y - P.y) > NEAR + 2 || bandOf(m.y) !== bandOf(P.y) || !mons.includes(m)) { u.o.visible = false; this.mu.delete(m); const f = this.free.get(u.mid!) ?? []; f.push(u); this.free.set(u.mid!, f); }
    for (const m of mons) {
      if (m.look === 'sg:gate' || m.look === 'sg:ward' || m.look === 'duel') continue;   // 성문·수호탑은 castle3d 가 세움
      if ((m.dead && m.die > dieStay(m)) || Math.abs(m.x - P.x) > NEAR || Math.abs(m.y - P.y) > NEAR || bandOf(m.y) !== bandOf(P.y)) continue;
      if (m.d.boss) { const s = this.bi.get(m) ?? { ch: m.st === 'chase' && !((m.roar ?? 0) > 0), done: false }, ch = !m.dead && m.st === 'chase'; if (m.dead) s.done = false; else if (bossIntroDue({ boss: true, dead: m.dead, chase: ch, wasChase: s.ch, done: s.done, d: Math.hypot(m.x - P.x, m.y - P.y), since: this.clk - this.bcLast }) && !P.dead) { s.done = true; this.bc = { m, t: 0 }; this.bcLast = this.clk; this.shake = Math.max(this.shake, BOSS_CAM.shake); this.banner.textContent = document.getElementById('bossB')?.classList.contains('on') ? '' : m.d.n; this.banner.style.setProperty('--n', String([...m.d.n].length * 1.07)); /* 다가올 때 뜬 이름 띠가 아직 있으면 겹쳐 쓰지 않음 */ bossIn(this.fx.sh, auraKey(m), hexOf(m.d.col), m.x, m.y, bodyK(m)); this.fx.after(BOSS_FX.peak, () => { this.fx.shake = 9; }); } s.ch = ch; this.bi.set(m, s); }   // 보스가 알아채고 포효하는 순간 한 번: 카메라가 보스를 함께 비춤
      let u = this.mu.get(m); const sg = !!m.look && (m.look.startsWith('sg:') || m.look.startsWith('tb:')), mid0 = sg ? (m === SS.lord && SS.sp > 1 ? 'sg:lord2' : m.look!) : m.look === 'vargos' || m.look === 'vpup' ? 'vargos' : mobModel(m.key, m.d, STAND);
      if (u && u.mid !== mid0 && !m.dead && !m.atkA && (sg ? this.manModel(mid0) : this.model(mid0))) { u.o.visible = false; this.mu.delete(m); const f = this.free.get(u.mid!) ?? []; f.push(u); this.free.set(u.mid!, f); u = undefined; }   // 대역으로 먼저 나왔으면 모델이 준비되는 대로 바꿈
      if (u?.mid === STAND && !u.dkF && dknightGeo(this.lite).userData.full) { u.dkF = true; this.dress(u, m); }   // 몸을 받기 전에 나온 흑기사: 받는 대로 다시 입힘
      if (!u && sg) { const M = this.manModel(mid0); if (!M) continue; u = this.free.get(mid0)?.pop(); if (!u) { u = this.make(M, 1, null, ''); folkSkin(u.mats[0], this.uTime, .11); } u.mid = mid0; u.o.visible = true; u.mx.stopAllAction(); u.px = m.x; u.py = m.y; u.atkA = 0; u.cur = ''; this.mu.set(m, u); this.play(u, 'idle', 0, true); u.yaw = 0; }
      if (!u) { const M = this.model(mid0), mid = M ? mid0 : STAND; u = this.free.get(mid)?.pop() ?? this.make(M ?? this.DK, 1, null, ''); u.mid = mid; u.o.visible = true; u.mx.stopAllAction(); u.px = m.x; u.py = m.y; u.atkA = 0; u.cur = ''; this.dressLod(u, m, false); this.mu.set(m, u); this.play(u, m.dead ? 'die' : 'idle', 0, true); }
      if (sg) { this.manU(u, m, dt); continue; }
      const k = Math.max(.55, Math.min(2.2, m.d.sz / 22)) * (m.inst && m.rage && !m.ph2 ? 1.25 : 1) * (m.d.hi !== undefined && m.d.boss ? this.wakeU(u, m, dt) : 1);
      const [sx, sy] = squashOf(m.hit, m.dead); u.o.scale.set(k * sx, k * sy, k * sx);   // 맞으면 눌림
      const rg = !!(m.inst && m.rage && !m.ph2) && !m.hit; if (rg !== !!u.rg && u.base) { u.rg = rg; const c = rg ? u.base.clone().multiply(new THREE.Color(RAGE_TINT)) : u.base; for (const mt of u.mats) mt.color.copy(c); }
      if (!m.dead) { const er = emberRate(m.key, !!m.d.boss) * (this.q >= 2 ? .5 : 1); if (er && Math.random() < dt * er) this.fx.emit(m.x + (Math.random() - .5) * k * .8, m.y + (Math.random() - .5) * k * .8, .4 + Math.random() * k, { c: Math.random() < .6 ? 0xff7a2a : 0xffc04a, spd: 10, up: 40, life: 1, size: .12, spark: true }); }
      const dx = m.x - u.px, dy = m.y - u.py; u.px = m.x; u.py = m.y;
      if (u.wr) u.wr.uDie.value = m.dead ? Math.min(1, Math.max(0, m.die - .25) / 1.1) : 0;   // 망령은 쓰러지며 넋불로 사라짐
      if (u.sp) u.sp.uDie.value = m.dead ? Math.min(1, Math.max(0, m.die - .4) / 1.05) : 0;   // 정령은 빛으로 흩어짐
      u.o.position.set(m.x * TS, (m.d.fly ? (.35 + Math.sin(this.time * 3 + m.id) * .08) * (m.dead && (u.mid === 'bird' || u.mid === 'bat') ? Math.max(0, 1 - m.die / .5) : 1) : 0) - (m.dead && !u.go ? Math.max(0, m.die - 1) * .8 : 0), m.y * TS);
      if (u.go) { const vg = m.look === 'vargos', g = m.dead ? goneK(m.die - (vg ? 2.1 : 0)) : 0; if (g > 0 !== u.go.uGone.value > 0) u.o.traverse(n => { if ((n as THREE.SkinnedMesh).isSkinnedMesh && !n.userData.xr) n.castShadow = !(g > 0); }); u.go.uGone.value = g; u.go.uCrk.value = m.dead && !vg ? crackK(m.die) : 0; u.go.uRimA.value = !m.dead && this.bc?.m === m ? auraK(this.bc.t) : m.ph2 && !m.dead ? .42 + .14 * Math.sin(this.time * 2.6) : 0; }
      if (m.look === 'vargos' && u.mid === 'vargos') { this.vargosU(u, m, dt); continue; }
      this.mobMotion(u, m); if (m.d.boss) this.mobRoar(u, m);
      if (m.dead) { if (m.d.boss && u.cur !== 'die' && m.die < .3) { bossOut(this.fx.sh, auraKey(m), hexOf(m.d.col), m.x, m.y, bodyK(m)); this.bo = { m, t: 0 }; this.fx.after(BOSS_FX.fall, () => { this.fx.shake = 12; }); } this.play(u, 'die', .1, false, (u.dp?.ts ?? 1) * (m.d.boss ? BOSS_FX.dieSlow : 1), u.dp?.at ?? 0); }
      else if ((m.roar ?? 0) > 0 && u.ac.roar) { if (u.cur !== 'roar') this.play(u, 'roar', .2, true, u.rts ?? 1); this.aim(u, P.x - m.x, P.y - m.y, dt, false); }   // 보스 첫 포효: 제자리(게임도 멈춤)
      else if (m.atkA > 0) { const st = m.atkA > u.atkA + 1e-4; if (st) this.swing(u, MON_HIT, m.d.boss ? 1 : 1.4, Math.max(.4, u.mr ?? 0)); this.aim(u, P.x - m.x, P.y - m.y, dt, st); }   // 새 동작은 휘두르기 준비(raise)까지 건너뛸 수 있음
      else if (u.cur === 'atk' && u.ac.atk && u.ac.atk.time < this.clipLen(u, 'atk') - .02) { /* 휘두르기 마저 */ }
      else if (moving(m)) {
        if (u.wv) { const v = Math.hypot(dx, dy) / Math.max(dt, 1e-3), sc = k; u.vs = u.vs === undefined ? v : u.vs + (v - u.vs) * Math.min(1, dt * 6); const st = strideOf(u.vs, u.wv[0] * sc, u.wv[1] * sc); this.play(u, st.k, .2, false, st.ts); }   // 새 동작: 실제 이동 속도에 발을 맞추고, 빠르면 달리기
        else this.play(u, 'walk', .15, false, Math.max(.6, Math.min(2, m.d.spd * (m.slow > 0 ? .5 : 1) / 1.8)));
        this.face(u, dx, dy, dt);
      }
      else this.play(u, 'idle');
      u.atkA = m.atkA; this.slowTail(u);
      this.flash(u, !dt && m.hit > .08 ? 0x907c58 : m.dead ? 0 : m.hit > .08 ? 0x707070 : m.hit > 0 ? 0x601010 : m.slow > 0 ? 0x102a40 : 0);
      u.mx.update(dt);
    }
    { const us = [...this.mu], pick = xrayPick(us.map(([m]) => m.dead ? Infinity : Math.hypot(m.x - P.x, m.y - P.y)), STYLE.fade.mobRange, this.q >= 2 ? XRAY.nLow : XRAY.n);   // 가림 실루엣: 가까운 몬스터 몇 마리만
      us.forEach(([, u], i) => { const v = pick.has(i); for (const x of u.xr ?? []) x.visible = v; });
      for (const x of this.me.xr ?? []) x.visible = !P.dead; }
    this.bodyLod(dt, P.x, P.y, P.tgt);
    { let i = 0; const gl = [...this.mu.keys()].filter(m => !m.dead && m.look !== 'vpup' && !m.look?.startsWith('sg:') && !m.look?.startsWith('tb:') && monGlow(m.key, !!m.d.boss)).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y));
      { const pr = proj.filter(p => p.pk !== 'arrow' && Math.abs(p.x - P.x) < 14 && Math.abs(p.y - P.y) < 14).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y));
        this.pglow.forEach((s, k) => { const p = pr[k]; if (!p) { s.a = 0; return; } s.x = p.x; s.y = p.y; s.h = .6 + (p.z || 0) / 32; s.c = p.enemy ? 0xff5a2a : p.pk === 'bolt' ? 0xa070ff : p.pk === 'frost' ? 0x7fd0ff : 0xff9a40; s.a = .8; }); }
      for (const s of this.mglow) { const m = gl[i++]; const g = m && monGlow(m.key, !!m.d.boss); if (!m || !g) { s.a = 0; continue; } s.x = m.x; s.y = m.y; s.c = g.c; s.r = g.r; s.a = m.key === 'wyrm' ? .4 : g.a; if (m.look === 'vargos') { s.x += Math.cos(VS.dir) * 4.2; s.y += Math.sin(VS.dir) * 4.2; s.c = 0xffcc98; s.r = 17; s.a = 1.5 + .25 * VS.ph; s.h = 5.4; continue; } s.h = m.key === 'wyrm' ? 2.1 : m.d.fly ? 1.6 : 1.2; }   // 카르각은 몸 안에서(배 밑이 하얗게 타지 않게)
      }
    // 대상·마우스 위 표시
    const t = P.tgt && !P.tgt.dead ? P.tgt : null; this.ring.visible = !!t; if (t) { this.ring.position.x = t.x * TS; this.ring.position.z = t.y * TS; const big = t.d.sz > 60; this.ring.geometry = big ? BIGR : this.ringG; this.ring.scale.setScalar((big ? 4.6 : Math.max(.8, t.d.sz / 18) * (t.d.boss ? 1.4 : 1)) * (1 + Math.sin(this.time * 6) * .05)); }
    const h = this.hover && !this.hover.dead && this.hover !== t ? this.hover : null; this.hring.visible = !!h; if (h) { this.hring.position.x = h.x * TS; this.hring.position.z = h.y * TS; this.hring.scale.setScalar(Math.min(1.8, Math.max(.8, h.d.sz / 18))); }
    { const L = P.path[P.path.length - 1]; this.dring.visible = !!L && !P.tgt; if (L) { this.dring.position.x = L.x * TS; this.dring.position.z = L.y * TS; this.dring.scale.setScalar(1 + Math.sin(this.time * 6) * .12); } }
    lowTick(); this.updPet(dt); this.updFest(dt); this.updFish(dt); this.updRoam(dt); this.updBand(dt); this.updMates(dt); this.updDoll(); this.updForm(dt); this.updSteed(dt); (this.foot ??= new FootShade(this.sc)).update(!this.sun.castShadow, () => this.feet());
    this.updLoot(dt);
    // 낮밤·지역 빛깔·불빛(지하는 늘 어둡게), 마을 소품, 효과
    this.light.update(dt, this.time, P.zone, P.x, P.y); this.terr.tick(this.time, 1 - this.light.nightK);
    this.vign.style.opacity = String(.55 + this.light.nightK * .12); this.glow.update(this.time, this.light.nightK); this.uTime.value = this.time;
    this.props.update(dt, this.time, this.light.nightK, 1 - this.light.nightK * .55, this.fx, P.x, P.y);
    VIEW.set(this.cam, this.camT); this.wallNear.update(P.x, P.y); this.rockNear.update(P.x, P.y); this.pilNear.update(P.x, P.y); this.trees.update(P.x, P.y); this.hiland.update(this.time); this.hall.update(this.time, P.x, P.y); this.depth.update(dt, this.time, this.fx); this.castle.update(dt, this.time, this.fx, this.lite); this.tomb.update(dt, this.time, this.fx, this.lite); this.rim.color.lerp(this.rimC.setHex(HALL[P.zone]?.sky ? 0xb08858 : 0x9fb8ff), Math.min(1, dt * 1.5)); this.updNeb(dt); this.land.near.update(P.x, P.y); this.deco.update(dt, this.time, this.light.nightK, this.fx, P.x, P.y);
    this.wx.update(dt, P.x * TS, P.y * TS, STYLE.dark[P.zone] ? '' : weatherNow(P.zone), !!STYLE.dark[P.zone], 1 - this.light.nightK * .8);   // 89 날씨(지하에 들어서면 바로 그침)
    this.fx.muzzle = () => { const u = this.formU?.o.visible && (this.formU.bow ?? this.formU.staff) ? this.formU : this.me; if (!u.o.visible) return null; if (u.staff) return u.staff.g.localToWorld(this.mzV.copy(u.staff.tip)); return u.bow ? u.bow.g.getWorldPosition(this.mzV) : null; };   // 마력탄은 수정에서, 화살은 활에서
    if (!this.lionOk && this.time > 6 && P.cls === 'knight' && P.lv >= 600) { this.lionOk = true; setTimeout(() => this.fx.sh.fig.warm('lion'), 0); }   // 295 라이언 하트의 사자는 싸우기 전에 미리 깎아 둠
    this.fx.low = !!P.opt.lowFx; this.fx.hero = () => P; this.fx.sh.k = this.lite ? .55 : 1; this.fx.update(dt || real * CSTOP.fx, proj); this.shake = Math.max(this.shake, this.fx.shake); this.fx.shake = 0;
    // 카메라: 2D 와 같은 방향(화면 오른쪽 = x-y, 아래 = x+y)에서 내려다봄
    this.clk += dt; let tx = x, tz = z, back = 1;
    if (VS.m && !P.dead) { const k = this.vK = Math.min(1, this.vK + dt * .8); tx += (VS.m.x * TS - tx) * .42 * k; tz += ((VS.m.y + .6) * TS - tz) * .42 * k; back = 1 + .3 * k; } else { this.vK = 0; /* 180 큰 용: 둘을 함께 비춤 */ const m = P.tgt; if (m && !m.dead && !P.dead && m.d.boss && (m.d.hi !== undefined || AR.mode === 'rush' || AR.mode === 'trial' || AR.mode === 'season')) { const k = tallBack(m.x - P.x, m.y - P.y); tx += (m.x * TS - tx) * .25 * k; tz += (m.y * TS - tz) * .25 * k; back = 1 + .24 * k; } }   // 244 키 큰 고레벨 보스가 위쪽에 서면 머리가 화면 밖으로 나가던 것: 조금 물러나 함께 비춤
    if (this.talkAt && !P.dead) { const k = this.tkK = Math.min(1, this.tkK + dt * 2.2); tx += (this.talkAt.x * TS - x + 1.05) * k; tz += (this.talkAt.y * TS - z + 1.05) * k; back = 1 - .5 * k; } else this.tkK = 0;   // 288 마을 사람과 말할 때: 그 사람에게 다가감(아래 창에 안 가리게 조금 위로)
    if (FIS.ph) { tx += (FIS.x * TS - x) * .42; tz += (FIS.y * TS - z) * .42; back = .7; }   // 286 낚시: 다가가 물을 함께 비춤
    if (this.bc) { const b = this.bc; b.t += dt; if (b.t >= BOSS_CAM.t || b.m.dead || P.dead) this.bc = null; else { const k = bossCamK(b.t), f = bossFocus(x, z, b.m.x * TS, b.m.y * TS, k); tx = f.x; tz = f.z; back = 1 + bossBack(Math.hypot(b.m.x - P.x, b.m.y - P.y)) * k; } this.banner.style.opacity = this.bc ? String(bossCamK(b.t)) : '0'; }   // 보스 등장: 주인공과 보스 사이를 보며 살짝 물러남
    if (this.bo) { const b = this.bo; b.t += dt; if (b.t >= BOSS_FX.camOut || !b.m.dead || P.dead) this.bo = null; else if (!this.bc) { const k = outCamK(b.t) * Math.max(0, 1 - Math.hypot(b.m.x - P.x, b.m.y - P.y) / BOSS_CAM.near); tx += (b.m.x * TS - x) * BOSS_FX.pullOut * k; tz += (b.m.y * TS - z) * BOSS_FX.pullOut * k; } }   // 쓰러짐: 무너지는 보스 쪽을 잠깐 봄
    this.bk += (back - this.bk) * Math.min(1, dt * 5);
    if (isJump(tx - this.camT.x, tz - this.camT.z)) { this.camT.set(tx, 1, tz); this.fade.style.transition = 'none'; this.fade.style.opacity = '1'; requestAnimationFrame(() => { this.fade.style.transition = 'opacity .35s'; this.fade.style.opacity = '0'; }); }
    else this.camT.lerp(this.v.set(tx, 1, tz), Math.min(1, dt * 8));
    this.updAmb(dt);
    const dist = 17 / this.zoom * this.bk; this.shake = Math.max(0, this.shake - dt * 30); const s = dt ? this.shake * .015 : 0;   // 선 동안은 떨지 않고, 풀리면 떨림
    // 지상에서 확대하면 카메라를 낮춰 하늘·먼 산이 보이게(zoom≤1 은 예전 45° 그대로)
    const outdoor = !STYLE.dark[P.zone], pa = camPitch(this.zoom, outdoor), hz = Math.cos(pa) * dist * .782, vt = Math.sin(pa) * dist * 1.105;
    this.cam.position.set(this.camT.x + hz + (Math.random() - .5) * s, this.camT.y + vt, this.camT.z + hz + (Math.random() - .5) * s);
    this.cam.lookAt(this.camT); if (this.ph) this.phCam();
    { const d = this.side - this.sideN; this.sideN = Math.abs(d) < .5 ? this.side : this.sideN + d * Math.min(1, dt * 9); if (this.sideN) this.cam.setViewOffset(this.vw, this.vh, this.sideN, 0, this.vw, this.vh); else if (this.cam.view?.enabled) this.cam.clearViewOffset(); }
    { const f = this.sc.fog as THREE.Fog; f.near = dist * 1.1 + 6; f.far = f.near + 26; this.sky.update(this.time, this.cam, f.color, this.light.nightK, outdoor); this.water.update(this.time, f.color, this.light.nightK); }
    this.sun.position.set(x + 6, 14, z - 3); this.sun.target.position.set(x, 0, z);
    seeAt(0, this.cam, x, z, SEE.r); seeAt(1, this.cam, t ? t.x * TS : 0, t ? t.y * TS : 0, t ? SEE.rTgt : 0); holeAt(this.cam);   // 앞을 가리는 나무·벽 비춰 보기
    SNOW.value = snowOf(zoneAt(Math.floor(P.x), Math.floor(P.y)));
    { const b = bandOf(P.y), jump = b !== this.band; this.bandT -= dt; if (b !== this.band || this.bandT <= 0) { this.band = b; this.bandT = 1; showBand(this.sc, b); }   // 1초마다 한 번 더: 늦게 온 소품 모델
      const e = vertexMix(Math.round(Math.max(1, Math.min(W - 1, P.x))), Math.round(P.y)), f = this.sc.fog as THREE.Fog, dk = !outdoor; if (dk) { e.col.setHex(0x17141d); e.w = [0, 0, 0, 0, 1]; } else if (jump && e.w[3] > 0) { e.col.setHex(0x8e897f); e.w = [0, 0, 0, 1, 0]; }   // 물 위에서 들어오면 돌바닥 색으로
      this.outside.update(b, x, z, e.col, e.w, dk ? this.tmpC.setHex(0x050408) : this.tmpC.copy(f.color).multiplyScalar(.6), jump ? 1 : e.w[3] > 0 ? 0 : Math.min(1, dt * 1.5)); }
    this.updHud(real, t);
  }
  private hiland!: HiLand3D; private band = -1; private bandT = 0; private outside!: Outside; private tmpC = new THREE.Color();

  /** 체력바·대상 이름·상인과 마을 사람 이름·피해 숫자·말풍선 */
  private petU?: Unit; private petKey = ''; private petM?: Mon; private petXY = { x: 0, y: 0 };
  /** 73 변신: 주인공을 숨기고 그 자리에 몬스터 모델(몬스터와 같은 크기·겉모습)을 그림. 모델이 늦게 오면 올 때까지 원래 모습(오래 안 오면 흑기사 대역).
   *  199 변신 순간: 차례는 morph3d 의 Morph 가 세고 여기서는 몸을 바꿔 끼움. formU 지금 모습, formP 바꾸기 전 모습(새 몸이 준비될 때까지 보임) */
  /** 235 시험작 고르기(촬영용) */ readonly formTry = FORM_TRY;
  private formU?: Unit; private formP?: Unit; private formXY = { x: 0, y: 0 }; private formSw = 0; private formW = 0; private formC = 0xffffff; private mph = new Morph(); private formL = new Map<string, MorphLook>();
  private formOff(u?: Unit) { if (!u) return; u.o.removeFromParent(); u.o.traverse(n => { if ((n as THREE.SkinnedMesh).isSkinnedMesh) (n as THREE.SkinnedMesh).skeleton.dispose(); }); }
  /** 변신할 몸의 빛깔·재질·크기. 빛깔은 몬스터에게 입히는 색(dressAs)을 빈 몸에 입혀 읽으므로 모델을 받기 전에도, 새 변신에도 맞음 */
  private formLook(key: string): MorphLook {
    const d = MD[key], k = formK(key), was = this.formL.get(key); if (was) return was;
    const u = { o: new THREE.Object3D(), mats: [new THREE.MeshStandardMaterial()], mid: formModel(key, d, STAND), key: '' } as unknown as Unit; this.dressAs(u, { key, d } as unknown as Mon);
    const q = Object.assign({}, u.fm, u.wr, u.qu, u.dk, u.hi, u.wi, u.im, u.gl, u.tn, u.sp, u.wy, u.pr, u.je) as Record<string, { value: unknown } | undefined>, hue = (...n: string[]) => { for (const i of n) { const c = q[i]?.value as THREE.Color | undefined; if (c?.isColor) return c.getHex(); } return new THREE.Color(d.col).getHex(); };
    const L: MorphLook = { glow: hue('uGl'), hide: hue('uPl', 'uSt', 'uSk', 'uCl'), sub: hue('uTr', 'uTi', 'uLe', 'uMt', 'uWi', 'uBa', 'uBe'), mat: formSnd(key)[0], h: 1.85 * k, r: .45 * k, way: arriveOf(key) }; this.formL.set(key, L); return L;
  }
  /** 받은 몸의 진짜 키·몸집으로 고침 */
  private formSize(u: Unit) { const L = this.formLook(u.key), k = formK(u.key); let h = 0, r = 0; u.o.traverse(n => { const m = n as THREE.SkinnedMesh; if (!m.isSkinnedMesh || m.userData.xr) return; const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox!; h = Math.max(h, b.max.y); r = Math.max(r, Math.min(b.max.x - b.min.x, b.max.z - b.min.z) / 2); }); if (h > .3 && h < 6) { L.h = Math.min(3.2, h * k); L.r = Math.max(.35, Math.min(1.1, r * k)); } }
  private updForm(dt: number) {
    const f = curForm(), key = f && !P.dead ? f.mon : '', d = MD[key], M = this.mph, me = this.me;
    if (P.dead) M.reset();
    if (key) {
      const want = formModel(key, d, STAND, LK.wep?.id, sexOf(P.cls, P.sex) === 'f');
      if (this.formU && (this.formU.key !== key || (this.formU.mid !== want && this.model(want)))) { if (this.formU.o.visible && !this.formP) this.formP = this.formU; else this.formOff(this.formU); this.formU = undefined; }
      if (this.formU?.mid === STAND && !this.formU.dkF && dknightGeo(this.lite).userData.full) { this.formU.dkF = true; this.dress(this.formU, { key, d } as unknown as Mon); }
      if (!this.formU) { const mx = this.model(want), mid = mx ? want : STAND; const u = this.make(mx ?? this.DK, 1, null, ''); u.mid = mid; u.cur = ''; this.dress(u, { key, d } as unknown as Mon); this.formU = u; u.yaw = (this.formP ?? me).yaw; u.o.rotation.y = u.yaw; u.o.visible = false; if (!this.formP) this.formXY = { x: P.x, y: P.y }; this.play(u, 'idle', 0, true); if (mid === want) this.formW = 0; }
      if (this.formU.mid !== want || (isHuman(this.formU.mid) && BODIES[this.formU.mid].face && !this.formU.fc)) this.formW += dt;
    }
    const U = this.formU, fc = isHuman(U?.mid) ? BODIES[U.mid].face : undefined, faced = !fc || this.formFaceOk(fc[0]); if (U && fc && faced && !U.fc) this.formFace(U, fc);
    const ready = !!key && !!U && (faced || this.formW > MORPH.wait) && (U.mid === formModel(key, d, STAND, LK.wep?.id, sexOf(P.cls, P.sex) === 'f') || this.formW > MORPH.wait) && bodyIn(U.o), dx = P.x - this.formXY.x, dy = P.y - this.formXY.y; this.formXY = { x: P.x, y: P.y };
    if (ready && !U!.fz) { U!.fz = true; this.formSize(U!); }
    if (isHuman(U?.mid) && U.fw !== (wepLook(LK.wep) ?? '')) { U.fw = wepLook(LK.wep) ?? ''; const h = BODIES[U.mid].hold; if (h) this.formStick(U, h); else U.fb = armOn(U.o, U.mid, LK.wep?.id, this.lite, this.uTime, U.fb); }   // 낀 무기를 손에
    if (key) M.way = this.formLook(key).way ?? null; const p = M.step(dt, ready), old = this.formP ?? (U?.o.visible ? U : me), on = p.who === 'form' ? (M.before ? this.formP : undefined) ?? U ?? me : p.who === 'hero' ? me : p.who === 'old' ? old : ready ? U! : key ? old : me;   // old: 지금까지 보이던 몸
    if (p.beat && (key || U)) this.fx.morph(p.beat, M.how || 'in', P.x * TS, P.y * TS, this.formLook(p.beat === 'shed' ? U?.key || key : key || U!.key));
    if (on !== this.formP && !(p.who === 'old')) { this.formOff(this.formP); this.formP = undefined; }
    if (!key && on !== U) { this.formOff(U); this.formU = undefined; }
    for (const u of [this.formU, this.formP]) if (u) this.formMove(u, dx, dy, dt);
    this.formSw = P.swing; me.o.visible = on === me; if (this.formU) this.formU.o.visible = on === this.formU; if (this.formP) this.formP.o.visible = on === this.formP;
    const s = on === me ? 1 : formK(on.key); on.o.scale.set(s * p.xz, s * p.y, s * p.xz); if (on !== me) me.o.scale.setScalar(1); if (p.lift) on.o.position.y += p.lift;
    if (key) this.formC = this.formLook(key).glow; if (p.heat > .01) this.flash(on, this.tmpC.setHex(this.formC).multiplyScalar(p.heat).getHex());   // 풀린 뒤에도 방금까지의 빛깔로 식음
  }
  /** 마법사·엘프(250) 얼굴은 따로 된 파일이 아니라 주인공 몸(<직업>_lo) 안의 한 조각('head' 재질)이라, 거기서 떼어 씀 */
  private bodyFaces = new Map<string, THREE.Mesh | null>();
  private formFaceOk(cls: string) {
    if (!IN_BODY.has(cls)) return faceReady(cls, this.ldr); const had = this.bodyFaces.get(cls); if (had !== undefined) return !!had; const M = this.model(cls); if (!M) return false; let s: THREE.SkinnedMesh | undefined; M.base.traverse(o => { const q = o as THREE.SkinnedMesh; if (q.isSkinnedMesh && (q.material as THREE.Material).name === 'head') s = q; });
    if (!s) { this.bodyFaces.set(cls, null); return false; } const g = s.geometry.clone(), i = s.skeleton.bones.findIndex(b => b.name === 'head'); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); for (const k of ['position', 'normal']) { const a = g.attributes[k]; if (a && !(a.array instanceof Float32Array)) { const f = new Float32Array(a.count * 3); for (let n = 0; n < a.count; n++) { f[n * 3] = a.getX(n); f[n * 3 + 1] = a.getY(n); f[n * 3 + 2] = a.getZ(n); } g.setAttribute(k, new THREE.BufferAttribute(f, 3)); } } g.applyMatrix4(s.skeleton.boneInverses[i].clone().multiply(s.bindMatrix)); g.userData.keep = true; this.bodyFaces.set(cls, new THREE.Mesh(g, s.material)); return true;
  }
  private bodyFace(o: THREE.Object3D, cls: string) { const hd = o.getObjectByName('head'), g = this.bodyFaces.get(cls); if (!hd || !g) return null; const q = new THREE.Group(), m = new THREE.Mesh(g.geometry, (g.material as THREE.Material).clone()); q.name = 'face'; m.castShadow = true; q.add(m); hd.add(q); return m; }
  /** 235 드러난 얼굴: 투구를 벗은 주인공 얼굴을 그대로 씌움(관은 몸에 있으므로 이마의 띠는 뗌) */
  private formFace(u: Unit, [cls, k, y, z]: readonly [string, number, number, number]) {
    const m = IN_BODY.has(cls) ? this.bodyFace(u.o, cls) : putFace(u.o, cls); if (!m) return; u.fc = m; for (const c of [...m.children]) if (c.name === 'band') { c.removeFromParent(); ((c as THREE.Mesh).material as THREE.Material).dispose(); } const q = m.parent!; q.scale.multiplyScalar(k); q.position.y += y; q.position.z += z; m.name = 'formface'; Scene3D.mine(m); u.mats = [...u.mats, m.material as THREE.MeshStandardMaterial];
  }
  /** 235 활·지팡이를 드는 사람 변신: 주인공과 같은 활(왼손)·지팡이(오른손) */
  private formStick(u: Unit, h: 'bow' | 'staff') {
    const id = LK.wep?.id, C = this.codedMx.get(u.mid!), base = this.model(u.mid!)?.base; if (!C || !base) return; (u.bow ?? u.staff)?.g.removeFromParent(); u.bow = undefined; u.staff = undefined;
    if (h === 'bow') { u.bow = bowRig(base, C.atk, (((C.atk.userData.contact as number | undefined) ?? .71) - .04) * C.atk.duration, staffKind(wepLook(LK.wep))); this.stickSkin(u.bow.g, u.bow.cm); u.o.getObjectByName('handL')!.add(u.bow.g); } else { u.staff = staffRig(base, C.idle, staffKind(wepLook(LK.wep))); this.stickSkin(u.staff.g, u.staff.cm); u.o.getObjectByName('handR')!.add(u.staff.g); }
    const r = (u.bow ?? u.staff)!, gm = r.cm; r.gl.visible = false; r.g.visible = !!LK.wep; gm.color.set(staffGem(id, id ? IT[id]?.col : undefined)); if (stickOf(id ?? '')) gemTone(gm.color); gm.emissive.copy(gm.color);
  }
  private formMove(u: Unit, dx: number, dy: number, dt: number) {
    const k = formK(u.key); u.o.position.set(P.x * TS, 0, P.y * TS);
    const sk = u.bow ?? u.staff, am = this.codedMx.get(u.mid ?? '')?.atk.userData as { raise?: number; contact?: number } | undefined;
    if (P.swing > 0 && sk) { if (P.swing > this.formSw + 1e-4 || u.cur !== 'atk') { u.bs = { tc: P.swT * BOW_SHOT, tot: Math.max(P.swT, P.cd) }; u.bt = 0; this.play(u, 'atk', .1, true, 0, 0); } }   // 화살·마력탄이 나가는 순간에 놓음
    else if (P.swing > 0) { if (P.swing > this.formSw + 1e-4 || u.cur !== 'atk') this.play(u, 'atk', .1, true, Math.max(.6, this.clipLen(u, 'atk') / Math.max(.25, P.swT))); }
    else if (u.cur === 'atk' && u.ac.atk && u.ac.atk.time < this.clipLen(u, 'atk') - .02) { /* 마저 */ }
    else if (P.mv && !this.rideW) this.stride(u, dx, dy, dt, k);
    else this.play(u, 'idle');
    if (P.tgt && !P.tgt.dead && (P.swing > 0 || !P.mv)) this.aim(u, P.tgt.x - P.x, P.tgt.y - P.y, dt, false); else this.face(u, dx, dy, dt);
    this.flash(u, P.hitT > 0 ? 0x601010 : 0);
    if (sk && u.bs && u.cur === 'atk' && u.ac.atk) { u.bt = (u.bt ?? 0) + dt; u.ac.atk.time = bowPhase(u.bt, u.bs.tc, u.bs.tot, am?.raise ?? .3, am?.contact ?? .6) * this.clipLen(u, 'atk'); }
    u.mx.update(dt);
    if (sk && u.cur) { const q = u.ac[u.cur as Act]!.time / this.clipLen(u, u.cur as Act); u.o.updateMatrixWorld(true); if (u.bow) u.bow.pull(u.o, u.cur === 'atk' && q > .35 && q < (am?.contact ?? .71)); else u.staff!.pose(u.o, u.cur, q, am?.contact ?? .45, dt); }
  }
  private doll!: THREE.Mesh; private dollH!: ReturnType<typeof hideSkin>; private dollCur = '';
  private updDoll() {   // 72 마법인형
    const id = P.doll.cur, on = !!id && !P.dead; this.doll.visible = on; if (!on) return;
    if (id !== this.dollCur) { this.dollCur = id; const k = DOLL_SKIN[id] ?? DOLL_SKIN.ember, q = this.dollH; this.doll.geometry = dollGeo(id in DOLL_SKIN ? id : 'ember'); q.uSk.value.setHex(k.skin); q.uBe.value.setHex(0xffffff); q.uFi.value.setHex(k.fin); q.uGl.value.setHex(k.glow); }
    const a = this.time * .8; this.doll.position.set((P.x + Math.cos(a) * .6) * TS, 1.3 + Math.sin(this.time * 2.4) * .07, (P.y + Math.sin(a) * .6) * TS); this.doll.rotation.set(.12 * Math.sin(this.time * 2.4 + 1), -a, .1 * Math.sin(this.time * 1.7));   // 주인 둘레를 돌며 가는 쪽을 봄
  }
  /** 코드 몸의 걷기·달리기를 실제 이동 빠르기에 맞춤(동료·변신). sc = 몸 크기 */
  private stride(u: Unit, dx: number, dy: number, dt: number, sc: number) {
    const C = this.codedMx.get(u.mid ?? ''); if (!C) { this.play(u, 'walk', .15, false, 1.4); return; }
    if (!u.ac.run) u.ac.run = u.mx.clipAction(C.run);
    const v = Math.min(12, Math.hypot(dx, dy) / Math.max(dt, 1e-3)); u.vs = u.vs === undefined ? v : u.vs + (v - u.vs) * Math.min(1, dt * 6);
    const st = strideOf(u.vs, ((C.walk.userData.speed as number | undefined) ?? 1.8) * sc, ((C.run.userData.speed as number | undefined) ?? 0) * sc); this.play(u, st.k, .2, false, st.ts);
  }
  /* ---------- 180 바르고스 ---------- */
  private ringG!: THREE.BufferGeometry; private vK = 0; private nest?: Nest3D; private vA?: { o: THREE.Object3D; ac: Map<string, THREE.AnimationAction>; cur: string }; private vP = new THREE.Vector3();
  /** 놀이의 몸짓(VS)과 시계를 그대로 따라감: 바닥 알림이 터지는 순간과 발·꼬리가 닿는 순간이 같음 */
  private vargosU(u: Unit, m: Mon, dt: number) {
    if (this.vA?.o !== u.o) { u.mx.stopAllAction(); u.cur = ''; this.vA = { o: u.o, ac: new Map(), cur: '' }; u.o.rotation.set(0, Math.PI / 2 - VS.dir, 0); }
    const A = this.vA, name = m.dead ? 'die' : (m.roar ?? 0) > 0 ? 'roar' : VS.act || 'idle', C = this.codedMx.get('vargos') as unknown as Record<string, THREE.AnimationClip>; let a = A.ac.get(name);
    if (!a) { a = u.mx.clipAction(C[name]); if (name !== 'idle') { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } A.ac.set(name, a); }
    if (A.cur !== name) { const f = name === 'idle' ? .35 : .16; A.ac.get(A.cur)?.fadeOut(f); a.reset().setEffectiveWeight(1).fadeIn(A.cur ? f : 0).play(); A.cur = name; if (name === 'die') { this.bo = { m, t: 0 }; this.fx.after(2.1, () => { const S = this.fx.sh, f = VS.dir; this.fx.shake = 22; for (const [d, r] of [[0, 3.4], [2.6, 2.2]]) { const x = m.x + Math.cos(f) * d, y = m.y + Math.sin(f) * d; S.disk('shock', x, y, 0xd8b890, .4, r, .8, .7); S.spray('smoke', x, .2, y, 16, 0x6a5a4a, { v: 2.6, up: .8, life: 1.5, size: .9, g: -.05 }); S.spray('rock', x, .3, y, 14, 0x5a4a38, { v: 3, up: 3, life: 1, size: .09, g: 9 }); } }); } if (name === 'roar') this.fx.after(.5, () => { this.fx.shake = 12; }); }
    if (VS.act && name === VS.act) { a.timeScale = 0; a.time = Math.min(VS.t, C[name].duration - .001); } else a.timeScale = name === 'die' ? .85 : 1;
    const w = Math.PI / 2 - VS.dir; u.o.rotation.y = w; if (u.wy) u.wy.uLa.value += ((m.dead ? .12 : [.5, .85, 1.1, 1.9][VS.ph]) - u.wy.uLa.value) * Math.min(1, dt * 2); this.flash(u, !dt && m.hit > .08 ? 0x907c58 : m.dead ? 0 : m.hit > .08 ? 0x2c2820 : 0); u.mx.update(dt);
    const B = VG.act.breath; if (VS.act === 'breath' && VS.t > B.hit - .05 && VS.t < B.end) { u.o.updateMatrixWorld(true); const p = u.o.getObjectByName('v_jaw')!.getWorldPosition(this.vP), q = VS.dir - B.sweep * (1 - 2 * Math.min(1, Math.max(0, (VS.t - B.hit) / (B.end - B.hit)))); breathStream(this.fx.sh, [p.x + Math.cos(q) * 1.1, p.y - .1, p.z + Math.sin(q) * 1.1], q, dt); }
  }
  /* ---------- 181 공성전 사람들 ---------- */
  private rim!: THREE.DirectionalLight; private rimC = new THREE.Color(); private tomb!: Tomb3D; private tbC?: Record<string, THREE.AnimationClip>; private tbL = false; private nebU?: Unit;
  private castle!: Castle3D; private manM = new Map<string, Model & { x: Record<string, THREE.AnimationClip> }>(); private manC?: Record<string, THREE.AnimationClip>; private manL = false; private static readonly LORD_MX: Record<string, string> = { sweep: 'mx_atk_1h_i', slam: 'mx_atk_1h_b', charge: 'mx_atk_1h_h', quake: 'mx_atk_1h_f', roar: 'mx_boss_taunt', sweep2: 'mx_axe_spin_h', slam2: 'mx_atk_2h_c', charge2: 'mx_axe_combo_1', quake2: 'mx_atk_2h_c' };
  /** 몸과 동작(처음 쓸 때 만듦) */
  private manModel(mid: string) {
    if (mid.startsWith('tb:')) return this.tmanModel(mid);
    const M = this.manM.get(mid); if (M) return M; const k = mid.slice(3) as ManLook;
    if (!this.manC) { if (!this.manL && this.KN) { this.manL = true; loadMx('lab/3d/motion/clips/', [...new Set([...Object.values(MAN_MX).flat(), ...Object.values(Scene3D.LORD_MX)])]).then(c => { this.manC = c; }, e => { this.manL = false; console.warn('성병 동작 못 받음', e); }); } return null; }
    const base = manBase(k), C = this.manC, clips: Partial<Record<Act, THREE.AnimationClip>> = {}, x: Record<string, THREE.AnimationClip> = {}, two = k === 'lord2', take = (n: string, die = false) => { const c = plant(base, retarget(C[n], this.KN.base, base), die); c.userData = C[n].userData; return c; }; base.traverse(o => { o.castShadow = true; });
    MAN_MX[k[0] === 'r' ? k.slice(1) : k].forEach((n, i) => { if (C[n]) clips[(['idle', 'walk', 'atk', 'hit', 'die'] as Act[])[i]] = take(n, i === 4); }); if (k.startsWith('lord')) for (const a of ['sweep', 'slam', 'charge', 'quake', 'roar']) x[a] = take(Scene3D.LORD_MX[two && a !== 'roar' ? a + '2' : a]);
    const R = { base, clips, x } as unknown as Model & { x: Record<string, THREE.AnimationClip> }; this.manM.set(mid, R); return R;
  }
  /** 지하묘지 사람들(182): 몸과 동작 */
  private tmanModel(mid: string) {
    const M = this.manM.get(mid); if (M) return M; const k = mid.slice(3), C = this.tbC;
    if (!C) { if (!this.tbL && this.KN) { this.tbL = true; loadMx('lab/3d/motion/clips/', [...new Set([...Object.values(TMAN_MX).flat(), ...Object.values(ORV_MX)])]).then(c => { this.tbC = c; }, e => { this.tbL = false; console.warn('묘지 동작 못 받음', e); }); } return null; }
    const base = tmanBase(k), clips: Partial<Record<Act, THREE.AnimationClip>> = {}, x: Record<string, THREE.AnimationClip> = {}, take = (n: string, die = false) => { const c = plant(base, retarget(C[n], this.KN.base, base), die); c.userData = C[n].userData; return c; }; base.traverse(o => { o.castShadow = true; });
    TMAN_MX[k].forEach((n, i) => { if (C[n]) clips[(['idle', 'walk', 'atk', 'hit', 'die'] as Act[])[i]] = take(n, i === 4); }); if (k === 'torven') for (const [a, n] of Object.entries(ORV_MX)) x[a] = take(n);
    const R = { base, clips, x } as unknown as Model & { x: Record<string, THREE.AnimationClip> }; this.manM.set(mid, R); return R;
  }
  /** 손에 든 향로·지팡이: 몸의 동작과 따로, 향로는 늘 아래로 늘어지고 지팡이는 곧게 섬 */
  private propU(u: Unit & { hp?: THREE.Mesh; ps?: number[] }, dt: number, lean: number) {
    const k = TPROP[u.mid!.slice(3)]; if (!k) return; const h = u.o.getObjectByName('handR'); if (!h) return; if (!u.hp) { const m = new THREE.MeshStandardMaterial(); folkSkin(m, this.uTime, .11); u.hp = new THREE.Mesh(propGeo(k), m); u.hp.castShadow = true; u.hp.position.copy(palmR()); h.add(u.hp); u.ps = [0, 0, 0, 0, u.o.position.x, u.o.position.z]; }
    u.o.updateMatrixWorld(true); const hp = h.getWorldPosition(this.pv), q = h.getWorldQuaternion(this.pq).invert(), s = u.ps!; let dx = 0, dz = 0;
    if (k === 'censer') { const vx = (hp.x - s[4]) / Math.max(dt, 1e-3), vz = (hp.z - s[5]) / Math.max(dt, 1e-3); s[4] = hp.x; s[5] = hp.z; for (const [i, v] of [[0, vx], [1, vz]] as const) { s[i + 2] += (-s[i] * 26 - s[i + 2] * 1.5 - Math.max(-6, Math.min(6, v)) * 1.6) * Math.min(dt, .05); s[i] = Math.max(-.8, Math.min(.8, s[i] + s[i + 2] * Math.min(dt, .05))); } dx = s[0] + .07 * Math.sin(this.time * 2.1 + u.px); dz = s[1] + .05 * Math.cos(this.time * 1.7 + u.py); }
    else { const y = u.o.rotation.y, f = .1 + lean * .75; dx = Math.sin(y) * f - Math.cos(y) * .1; dz = Math.cos(y) * f + Math.sin(y) * .1; }
    const up = this.pw.set(k === 'censer' ? -dx : dx, 1, k === 'censer' ? -dz : dz).normalize(), y = u.o.rotation.y; q.multiply(this.pq2.setFromUnitVectors(Scene3D.UPV, up)).multiply(this.pq3.setFromAxisAngle(Scene3D.UPV, y - Math.PI / 2)); u.hp.quaternion.copy(q);
    if (k === 'crozier') { const sc = u.o.scale.y, lift = Math.max(0, .9 * sc * up.y - hp.y + .02) / sc; u.hp.position.copy(palmR()).add(this.pw.set(0, lift, 0).applyQuaternion(q)); }
  }
  private static readonly UPV = new THREE.Vector3(0, 1, 0); private pv = new THREE.Vector3(); private pw = new THREE.Vector3(); private pq = new THREE.Quaternion(); private pq2 = new THREE.Quaternion(); private pq3 = new THREE.Quaternion();
  private tmanU(u: Unit & { was?: number }, m: Mon, dt: number) {
    const k = m.look!.slice(3), orv = m === TM.orven || k === 'torven', M = this.manM.get(u.mid!)!, dx = m.x - u.px, dy = m.y - u.py, [sx, sy] = squashOf(orv ? 0 : m.hit, m.dead), sc = tmanSc(k) * FOLK_K * (orv ? 1.1 : 1); let lean = 0; u.px = m.x; u.py = m.y; u.o.scale.set(sc * sx, sc * sy, sc * sx); u.o.position.set(m.x * TS, -(m.dead ? Math.max(0, m.die - (orv ? 3 : 1.4)) * .6 : 0), m.y * TS);
    const a0 = u.ac.cast; if (orv && !m.dead && TM.cast > 0) {   // 대사제의 큰 몸짓: 알림이 터지는 순간에 맞춤
      const c = M.x['c' + TM.castN]; if (a0?.getClip() !== c) { const a = u.mx.clipAction(c); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; u.ac.cast = a; u.cur = u.cur === 'cast' ? '' : u.cur; if (a0) a0.fadeOut(.14); }
      const t = 1.5 - TM.cast; if (u.cur !== 'cast' || t < u.atkA) this.play(u, 'cast', .14, true, 1); u.atkA = t; const a = u.ac.cast!, L = c.duration - .01, h = ((c.userData as { contact?: number }).contact ?? .45) * L, s0 = Math.max(0, h - 1.7); a.timeScale = 0; a.time = t < 1.1 ? s0 + (h - s0) * (t / 1.1) ** 1.3 : Math.min(L, h + (t - 1.1)); this.face(u, P.x - m.x, P.y - m.y, dt); lean = .5 * Math.sin(Math.PI * Math.min(1, t / 1.5));
    } else if (m.dead) { if (u.cur !== 'die') { this.play(u, 'die', .1, false, orv ? .75 : 1.1); if (orv) { bossOut(this.fx.sh, 'tbo', 0xffd070, m.x, m.y, 1.3); this.bo = { m, t: 0 }; this.fx.after(BOSS_FX.fall, () => { this.fx.shake = 14; }); } } }
    else if (m.atkA > (u.was ?? 0) + 1e-4) { const L = this.clipLen(u, 'atk'), h = (u.ac.atk!.getClip().userData as { contact?: number }).contact ?? .45, ts = Math.max(1.1, Math.min(2.2, L * .5)); this.play(u, 'atk', .08, true, ts, Math.max(0, h * L - .3 * ts)); const f = foeOf(m); this.aim(u, f.x - m.x, f.y - m.y, dt, true); }
    else if (u.cur === 'atk' && u.ac.atk!.time < this.clipLen(u, 'atk') * .82) { lean = .8 * Math.sin(Math.PI * u.ac.atk!.time / this.clipLen(u, 'atk')); }
    else if (Math.hypot(dx, dy) > .15 * dt) { const v = Math.hypot(dx, dy) / Math.max(dt, 1e-3); u.vs = u.vs === undefined ? v : u.vs + (v - u.vs) * Math.min(1, dt * 6); this.play(u, 'walk', .18, false, Math.max(.55, Math.min(1.7, u.vs / (k === 'tguard' ? 3.4 : 1.7) / (orv ? 1.2 : 1)))); this.face(u, dx, dy, dt); }
    else { this.play(u, 'idle', .2); if (m.st === 'chase') this.face(u, P.x - m.x, P.y - m.y, dt); else if (u.yaw === 0) this.face(u, TOMB.hub.x - m.x, TOMB.hub.y + TOMB.y0 - m.y, 1); }
    u.was = m.dead ? 0 : m.atkA; this.flash(u, !dt && m.hit > .08 ? 0x907c58 : m.dead ? 0 : m.hit > .08 ? 0x4a4640 : m.slow > 0 ? 0x102a40 : 0); u.mx.update(dt); this.propU(u, dt, lean);
  }
  /** 떠돌이 상인 네브: 수레 곁에 서서 둘러보고, 다가가면 말을 건넴 */
  private updNeb(dt: number) {
    const x = TOMB.shop.x - 1.05, y = TOMB.shop.y + TOMB.y0 + .75; if (!inTomb() || Math.hypot(P.x - x, P.y - y) > 22) { if (this.nebU) this.nebU.o.visible = false; return; } let u = this.nebU;
    if (!u) { const M = this.tmanModel('tb:neb'); if (!M) return; u = this.nebU = this.make(M, tmanSc('neb') * FOLK_K, null, ''); folkSkin(u.mats[0], this.uTime, .11); u.o.scale.setScalar(tmanSc('neb') * FOLK_K); u.o.position.set(x * TS, 0, y * TS); this.play(u, 'idle', 0, true); u.yaw = -.6; u.o.rotation.y = -.6; }
    u.o.visible = true; if (TM.near) this.face(u, P.x - x, P.y - y, dt); else this.face(u, -.55, .83, dt); this.play(u, TM.near ? 'atk' : 'idle', .35); if (TM.near && u.ac.atk) u.ac.atk.setLoop(THREE.LoopRepeat, Infinity); u.mx.update(dt);
  }
  private manU(u: Unit & { was?: number }, m: Mon, dt: number) {
    if (m.look!.startsWith('tb:')) return this.tmanU(u, m, dt);
    const k = u.mid!.slice(3) as ManLook, lord = m.look === 'sg:lord', M = this.manM.get(u.mid!)!, dx = m.x - u.px, dy = m.y - u.py, [sx, sy] = squashOf(lord ? 0 : m.hit, m.dead), sc = manSc(k) * FOLK_K * (lord ? 1.12 : 1); u.px = m.x; u.py = m.y; u.o.scale.set(sc * sx, sc * sy, sc * sx); u.o.position.set(m.x * TS, -(m.dead ? Math.max(0, m.die - (lord ? 3 : 1.4)) * .6 : 0), m.y * TS);
    const a0 = u.ac.cast; if (lord && !m.dead && ((m.roar ?? 0) > 0 || SS.act)) {   // 성주의 몸짓: 때리는 순간을 규칙의 시계에 맞춤
      const n = (m.roar ?? 0) > 0 ? 'roar' : SS.act, c = M.x[n]; if (a0?.getClip() !== c) { const a = u.mx.clipAction(c); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; u.ac.cast = a; u.cur = u.cur === 'cast' ? '' : u.cur; if (a0) a0.fadeOut(.14); }
      if (u.cur !== 'cast' || (n !== 'roar' && SS.at < u.atkA)) this.play(u, 'cast', .14, true, 1); u.atkA = n === 'roar' ? 0 : SS.at; const a = u.ac.cast!, L = c.duration - .01;
      if (n !== 'roar') { const A = SG.act[SS.act as LAct], h = ((c.userData as { contact?: number }).contact ?? .45) * L, s0 = Math.max(0, h - 1.5 * A.hit); a.timeScale = 0; a.time = SS.at < A.hit ? s0 + (h - s0) * (SS.at / A.hit) ** 1.5 : Math.min(L, h + (SS.at - A.hit) * 1.15); this.face(u, Math.cos(SS.dir), Math.sin(SS.dir), dt); } else { a.timeScale = 1.2; this.face(u, P.x - m.x, P.y - m.y, dt); }
    } else if (m.dead) { if (u.cur !== 'die') { this.play(u, 'die', .1, false, lord ? .8 : 1.15); if (lord) { bossOut(this.fx.sh, 'sgl', 0xffb050, m.x, m.y, 1.3); this.bo = { m, t: 0 }; this.fx.after(BOSS_FX.fall, () => { this.fx.shake = 14; }); } } }
    else if (m.atkA > (u.was ?? 0) + 1e-4) { const L = this.clipLen(u, 'atk'), h = (u.ac.atk!.getClip().userData as { contact?: number }).contact ?? .45, ts = Math.max(1.1, Math.min(2.2, L * .5)); this.play(u, 'atk', .08, true, ts, Math.max(0, h * L - .3 * ts)); const g = foeOf(m), f = g !== P ? g : SS.def && Math.hypot(P.x - m.x, P.y - m.y) > 3.4 && !m.d.rng ? { x: 40.5, y: CASTLE.y0 + 28 } : P; this.aim(u, f.x - m.x, f.y - m.y, dt, true); }
    else if (u.cur === 'atk' && u.ac.atk!.time < this.clipLen(u, 'atk') * .82) { /* 휘두르기 마저 */ }
    else if (Math.hypot(dx, dy) > .15 * dt) { const v = Math.hypot(dx, dy) / Math.max(dt, 1e-3); u.vs = u.vs === undefined ? v : u.vs + (v - u.vs) * Math.min(1, dt * 6); this.play(u, 'walk', .18, false, Math.max(.55, Math.min(1.5, u.vs / 3.4 / (lord ? 1.2 : 1)))); this.face(u, dx, dy, dt); }
    else { this.play(u, 'idle', .2); if (m.st === 'chase') this.face(u, P.x - m.x, P.y - m.y, dt); else if (u.yaw === 0) this.face(u, 0, 1, 1); }
    u.was = m.dead ? 0 : m.atkA; this.flash(u, !dt && m.hit > .08 ? 0x907c58 : m.dead ? 0 : m.hit > .08 ? 0x4a4640 : m.slow > 0 ? 0x102a40 : 0); u.mx.update(dt);
  }
  /* ---------- 179 용병단 ---------- */
  private bandU = new Map<string, Unit & { hc?: number[]; was?: number }>(); private flagM?: THREE.Mesh; private flagK = ''; private bandC?: Record<string, THREE.AnimationClip>; private bandL = false;
  /** 사람마다 쓰는 동작: 서기·걷기·치기·맞기·쓰러지기·기술 */
  private static readonly BAND_MX: Record<string, string[]> = { dorgan: ['mx_idle_1h', 'mx_run_1h', 'mx_atk_1h_a', 'mx_hit_1h', 'mx_die_1h', 'mx_boss_taunt'], ien: ['mx_loc_idle', 'mx_bow_run', 'mx_bow_atk', 'mx_bow_hit', 'mx_bow_die', 'mx_bow_atk'], aris: ['mx_mag_idle', 'mx_mag_run', 'mx_mag_atk1_1', 'mx_mag_hit', 'mx_mag_die', 'mx_mag_cast1'], kazel: ['mx_mag_idle', 'mx_mag_run', 'mx_mag_atk2_1', 'mx_mag_hit', 'mx_mag_die', 'mx_mag_area_2'], brant: ['mx_idle_2h', 'mx_run_2h', 'mx_atk_2h_c', 'mx_hit_2h', 'mx_die_2h', 'mx_axe_spin_h'], nir: ['mx_adv_idle', 'mx_adv_run', 'mx_atk_1h_d', 'mx_hit_1h', 'mx_die_1h', 'mx_atk_1h_f'] };
  private bandMake(id: string): Unit & { hc?: number[]; was?: number } {
    const base = mercBase(id, P.band.dye), C = this.bandC!, N = Scene3D.BAND_MX[id], K: Act[] = ['idle', 'walk', 'atk', 'hit', 'die', 'cast'], clips: Partial<Record<Act, THREE.AnimationClip>> = {}; base.traverse(o => { o.castShadow = true; });
    N.forEach((n, i) => { if (!C[n]) return; const c = clips[K[i]] = plant(base, retarget(C[n], this.KN.base, base), i === 4); c.userData = C[n].userData; });
    const u: Unit & { hc?: number[]; was?: number } = this.make({ base, clips } as Model, mercSc(id) * FOLK_K, null, 'band'); folkSkin(u.mats[0], this.uTime, .11); u.hc = ['atk', 'cast'].map(k => (clips[k as Act]?.userData as { contact?: number } | undefined)?.contact ?? .45);
    if (id === 'ien') { const c = clips.atk!; u.bow = bowRig(base, c, (u.hc[0] - .04) * c.duration, 'mana'); this.stickSkin(u.bow.g, u.bow.cm); u.o.getObjectByName('handL')!.add(u.bow.g); }
    if (id === 'aris' || id === 'kazel') { u.staff = staffRig(base, clips.idle!, id === 'aris' ? 'silver' : 'ember'); this.stickSkin(u.staff.g, u.staff.cm); u.o.getObjectByName('handR')!.add(u.staff.g); }
    return u;
  }
  private updBand(dt: number) {
    if (VS.m) { this.nest ??= new Nest3D(this.sc, this.uTime); this.nest.update(dt, VS.m.x * TS, VS.m.y * TS, VS.ph); } else if (this.nest) this.nest.g.visible = false;
    if (!band.length && !flag.on) { if (this.bandU.size) { for (const u of this.bandU.values()) u.o.removeFromParent(); this.bandU.clear(); } if (this.flagM) this.flagM.visible = false; return; }
    const fk = P.band.em + ':' + P.band.dye; if (!this.flagM || this.flagK !== fk) { this.flagM?.geometry.dispose(); this.flagM?.removeFromParent(); const m = new THREE.MeshStandardMaterial(); folkSkin(m, this.uTime); m.emissive.set(DYES[P.band.dye][1]).multiplyScalar(.14); this.flagM = new THREE.Mesh(flagGeo(P.band.em, P.band.dye), m); this.flagM.castShadow = true; this.flagK = fk; this.sc.add(this.flagM); }
    this.flagM.visible = flag.on; this.flagM.position.set(flag.x * TS, 0, flag.y * TS); this.flagM.rotation.y = Math.PI * .25;
    if (!this.bandC) { if (!this.bandL && this.KN) { this.bandL = true; loadMx('lab/3d/motion/clips/', [...new Set(Object.values(Scene3D.BAND_MX).flat())]).then(c => { this.bandC = c; }, e => { this.bandL = false; console.warn('용병 동작 못 받음', e); }); } return; }
    for (const [id, u] of this.bandU) if (!band.some(b => b.id === id)) { u.o.removeFromParent(); this.bandU.delete(id); }
    for (const b of band) { let u = this.bandU.get(b.id); if (!u) { u = this.bandMake(b.id); u.px = b.x; u.py = b.y; this.bandU.set(b.id, u); this.poseBand(u, b, 0); return this.bandRest(dt, b); } this.poseBand(u, b, dt); }   // 한 칸에 한 사람씩 만듦(끊김 막음)
  }
  private bandRest(dt: number, till: BU) { for (const b of band) { if (b === till) return; this.poseBand(this.bandU.get(b.id)!, b, dt); } }
  private poseBand(u: Unit & { hc?: number[]; was?: number }, b: BU, dt: number) {
    const dx = b.x - u.px, dy = b.y - u.py; u.px = b.x; u.py = b.y; u.o.position.set(b.x * TS, 0, b.y * TS);
    if (b.down) this.play(u, 'die', .12);
    else if (b.atkA > (u.was ?? 0) + 1e-6) { const k: Act = b.how === 'sk' ? 'cast' : 'atk', L = this.clipLen(u, k), c = u.hc![k === 'atk' ? 0 : 1], ts = Math.max(1.2, Math.min(2.4, L * .55)); this.play(u, k, .08, true, ts, Math.max(0, c * L - .3 * ts)); }
    else if (b.atkA <= 0) { if (b.mv) { const v = Math.hypot(dx, dy) / Math.max(dt, 1e-3); u.vs = u.vs === undefined ? v : u.vs + (v - u.vs) * Math.min(1, dt * 6); this.play(u, 'walk', .16, false, Math.max(.7, Math.min(1.5, u.vs / 3.6))); } else this.play(u, 'idle', .2); }
    u.was = b.atkA; if (!b.down) this.face(u, b.fx, b.fy, dt); this.flash(u, b.hit > 0 ? 0x220603 : 0); u.mx.update(dt);
    if (u.bow) { const on = u.cur === 'atk' || u.cur === 'cast', p = on ? u.ac[u.cur as Act]!.time / this.clipLen(u, u.cur as Act) : 0; u.o.updateMatrixWorld(true); u.bow.pull(u.o, on && p > .35 && p < u.hc![0]); }
    if (u.staff && u.cur) { const a = u.ac[u.cur]; u.o.updateMatrixWorld(true); u.staff.pose(u.o, u.cur, a ? a.time / this.clipLen(u, u.cur) : 0, u.hc![u.cur === 'cast' ? 1 : 0], dt); }
  }
  /** 248 스티드: 가족도 같이 쓰도록 번호마다 말 하나. 몸을 받는 동안에는 그냥 걸음 */
  private horse = new Map<number, { u: Unit; mid: string; w: number; x: number; y: number }>(); private rideW = 0;
  private mountOf(id: number, mid: string, rider: Unit, x: number, y: number, dt: number): number {
    let h = this.horse.get(id); if (!mid || (h && h.mid !== mid)) { if (h) { this.formOff(h.u); this.horse.delete(id); } if (!mid) return 0; h = undefined; }
    if (!h) { const M = this.model(mid); if (!M) return 0; const u = this.make(M, 1, null, ''); u.mid = mid; u.cur = ''; this.dress(u, { key: mid, d: MD.wolf } as unknown as Mon); u.yaw = rider.yaw; u.o.rotation.y = u.yaw; this.play(u, 'idle', 0, true); h = { u, mid, w: 0, x, y }; this.horse.set(id, h); }
    const u = h.u, dx = x - h.x, dy = y - h.y; h.x = x; h.y = y; h.w = Math.min(1, h.w + dt * 5); u.o.position.set(x * TS, 0, y * TS); u.o.scale.setScalar(Math.max(1.16, Math.min(1.32, rider.o.scale.y * 1.16)));
    if (Math.hypot(dx, dy) > 1e-4 && Math.hypot(dx, dy) < 5) { this.stride(u, dx, dy, dt, u.o.scale.y); this.face(u, dx, dy, dt * .7); } else if (dt) this.play(u, 'idle', .25);
    u.mx.update(dt); u.o.updateMatrixWorld(true); rider.yaw = u.yaw; rider.o.rotation.y = u.yaw; sitOn(rider.o, u.o.getObjectByName('sad')!, h.w); return h.w;
  }
  private updSteed(dt: number) { const r = [this.formU, this.formP, this.me].find(u => u?.o.visible); this.rideW = r ? this.mountOf(0, RIDE.on && !P.dead ? STEED_BY[P.steed.cur]?.body ?? '' : '', r, P.x, P.y, dt) : 0; }
  /** 258 떠돌이 페들러·떨어진 별: 하나만 세움. 나타날 때 커지고, 떠나면 숨김 */
  private roamU?: Unit; private roamT = 0;
  /** 287 고레벨 보스의 둘째 모습: 조각을 붙이고 바뀌는 순간의 기운. 돌려주는 값은 몸 크기 배율 */
  private wakeL = false; private wakeM?: typeof import('./wake3d');
  private wakeU(u: Unit, m: Mon, dt: number): number {
    if (m.look || !u.mid) return 1; if (!this.wakeM) { if (!this.wakeL) { this.wakeL = true; void import('./wake3d').then(x => { this.wakeM = x; }).catch(() => { setTimeout(() => { this.wakeL = false; }, 8000); }); } return 1; } if (!this.wakeM.wakes(u.mid)) return 1;
    u.wkx ??= new this.wakeM.WakeFx(u.o, u.mid); const on = !!m.ph2; if (on !== !!u.wk2) { u.wk2 = on; if (on && !m.dead) { bossIn(this.fx.sh, auraKey(m), hexOf(m.d.col), m.x, m.y, bodyK(m)); this.fx.after(BOSS_FX.peak, () => { this.fx.shake = 14; }); const n = monName(m); this.bc = { m, t: 0 }; this.bcLast = this.clk; this.banner.textContent = n; this.banner.style.setProperty('--n', String([...n].length * 1.07)); } }
    u.wkx.update(dt, this.time, on, m.dead); if (on && !m.dead) u.wkx.ground(dt, this.fx.sh, hexOf(m.d.col), m.x, m.y, 2.1 * bodyK(m)); u.wkK = (u.wkK ?? 1) + ((on ? 1.14 : 1) - (u.wkK ?? 1)) * Math.min(1, dt * 2.5); return u.wkK;
  }
  /** 288 말하는 마을 사람의 자리 */ talkAt: { x: number; y: number } | null = null; private tkK = 0;
  private updRoam(dt: number) {
    const want = RS.k === 'mer' ? 'peddler' : starDown() ? 'fallstar' : '', u0 = this.roamU; if (u0 && u0.mid !== want) { this.formOff(u0); this.roamU = undefined; } if (!want) return;
    if (!this.roamU) { const M = this.model(want); if (!M) return; const n = this.roamU = this.make(M, 1, null, ''); n.mid = want; n.cur = ''; this.dress(n, { key: want, d: MD.wolf } as unknown as Mon); this.roamT = 0; n.yaw = Math.atan2(P.x - RS.x, P.y - RS.y); n.o.rotation.y = n.yaw; }
    const u = this.roamU, k = Math.min(1, (this.roamT += dt) / .35), s = want === 'fallstar' ? 1.1 : 1; u.o.visible = true; u.o.position.set(RS.x * TS, 0, RS.y * TS); u.o.scale.setScalar(s * (.4 + .6 * (1 - (1 - k) ** 3)));
    if (want === 'peddler') { if (Math.hypot(P.x - RS.x, P.y - RS.y) < 7) this.face(u, P.x - RS.x, P.y - RS.y, dt * .5); } else if (Math.random() < dt * 14) this.fx.emit(RS.x, RS.y, .5 + Math.random() * .6, { c: Math.random() < .5 ? 0xffe6a0 : 0xffffff, spd: 14, up: 26, life: 1, size: .1, spark: true, spread: 14 });
    this.play(u, 'idle'); u.mx.update(dt);
  }
  /** 286 낚시: 낚싯대·찌·물고기. 하는 동안 무기를 치우고 물을 봄 */
  private fishS?: FishShow; private fishL = false; private fishV = new THREE.Vector3();
  private updFish(dt: number) {
    const on = !!FIS.ph; if (!on && !this.fishS?.g.visible) return; if (!this.fishS) { if (!this.fishL) { this.fishL = true; void import('./fish3d').then(m => { this.fishS = new m.FishShow(this.sc, TS); }).catch(() => { setTimeout(() => { this.fishL = false; }, 8000); }); } }
    const u = this.formU?.o.visible ? this.formU : this.me; if (on) { u.yaw = Math.atan2(FIS.x - P.x, FIS.y - P.y); u.o.rotation.y = u.yaw; u.o.updateMatrixWorld(true); } for (const h of [this.me.held?.o, this.me.staff?.g, this.me.bow?.g]) if (h) h.visible = !on && !!LK.wep; const hd = u.o.getObjectByName('handR'); if (hd) hd.getWorldPosition(this.fishV); else this.fishV.set(P.x * TS, 1, P.y * TS); this.fishS?.update(dt, this.fishV, u.yaw, this.fx);
  }
  /** 281 계절 축제: 마을에 다가갈 때 받아 세움 */
  private festT?: FestTown; private festL = false; private festM?: typeof import('./fest3d');
  private updFest(dt: number) {
    const id = FST.f?.id ?? '', near = Math.hypot(P.x - TC.x, P.y - TC.y) < 24 && !AR.mode; if ((id && near || P.fest.hat) && !this.festM) { if (!this.festL) { this.festL = true; void import('./fest3d').then(m => { this.festM = m; }).catch(() => { setTimeout(() => { this.festL = false; }, 15000); }); } return; }
    if (!this.festM) return; if (id && !this.festT) { this.festT = new this.festM.FestTown(this.sc, FSP, TC, TS); this.light.srcs.push(this.festT.src); } this.festT?.update(dt, id, near, this.light.nightK, this.fx, this.q >= 2); if (this.petU) this.festM.hatOn(this.petU.o, this.petU.mid === '' || !this.petU.mid ? 'wolf' : this.petU.mid, P.fest.hat);
  }
  private updPet(dt: number) {
    const D = petDef(), wolf = D.id === 'wolf', on = petOn() && PT.shown; if (this.petU && this.petU.mid !== D.body) { this.formOff(this.petU); this.petU = undefined; this.petKey = ''; } if (on && !this.petU) { const M = this.model(D.body); if (M) { const p = this.make(M, wolf ? PET_LOOK.k : 1, null, ''); p.mid = D.body; if (!wolf) { p.cur = ''; this.petM = { key: D.body, d: MD.wolf } as unknown as Mon; this.dress(p, this.petM); } this.petU = p; } }   // 늑대 몸(wolf3d, v79)
    const u = this.petU; this.pet.visible = on && !u; if (u) u.o.visible = on; this.petSrc.a = on ? STYLE.petLight[2] : 0; if (!on) return;
    const bob = u ? D.id === 'drake' || D.id === 'owl' ? 1.1 : .45 : .9 + Math.sin(this.time * 3) * .12 + PT.atkA * .3;
    this.pet.position.set(PT.x * TS, bob, PT.y * TS); this.petSrc.x = PT.x; this.petSrc.y = PT.y;
    this.petAcc += dt; if (this.petAcc > .07) { this.petAcc = 0; this.fx.emit(PT.x, PT.y, bob - .1, { c: wolf ? Math.random() < .5 ? 0xffb070 : 0xffe0a0 : parseInt(D.col.slice(1), 16), spd: 8, up: 30, life: .6, size: .12, spark: true, spread: 6 }); }
    if (!u) return;
    // 걸으면 빠르기에 맞춰 걷거나 달리고, 물면 공격 한 번, 아니면 서기
    const dx = PT.x - this.petXY.x, dy = PT.y - this.petXY.y; this.petXY.x = PT.x; this.petXY.y = PT.y;
    u.o.position.set(PT.x * TS, 0, PT.y * TS); const big = P.pet.lv > PET.max, pk = (wolf ? PET_LOOK.k : .92) * (big ? wolf ? PET.sz : 1.18 : 1), key = big ? PET_LOOK.key2 : PET_LOOK.key; u.o.scale.setScalar(pk);   // 86 2단계 몸 ×1.3
    if (wolf && this.petKey !== key) { this.petKey = key; this.petM = { key, d: MD.wolf } as unknown as Mon; this.dressLod(u, this.petM, false); this.flash(u, 0); u.o.getObjectByName('head')!.scale.setScalar(big ? 1 : PET_LOOK.head); }
    if (PT.atkA > 0) { if (u.cur !== 'atk') this.play(u, 'atk', .1, true); }
    else if (PT.mv && Math.hypot(dx, dy) > 1e-4) { this.stride(u, dx, dy, dt, pk); this.face(u, dx, dy, dt); }
    else this.play(u, 'idle');
    this.flash(u, PT.hit > 0 ? 0x601010 : 0);
    u.mx.update(dt);
  }

  /** 화질 바꾸기(설정 창에서 부름). 기기마다 따로 저장 */
  /** 용량·성능 측정(`npm run metrics`)용: 2D 의 덩어리 굽기 통계와 같은 모양. 3D 는 굽기가 없어 0, tex 는 GPU 질감 수 */
  chunkStat() { return { forced: 0, pending: 0, bakeMs: 0, tex: this.r?.info.memory.textures ?? 0, geo: this.r?.info.memory.geometries ?? 0 }; }
  perf = false; build = 0;
  setPerf(on: boolean) { this.perf = on; globalThis.localStorage?.setItem(PERF_KEY, on ? '1' : '0'); this.app.ticker.onFps(this.app.ticker.fps); }   // 바로 글자 바꿈(다음 0.5초를 기다리지 않음)
  /** 가벼운 몸을 쓸지: 화질을 낮췄거나 휴대폰(화면이 작아 촘촘함이 안 보임) */
  private lodLo = false;
  /** 몸의 촘촘함을 바꿔 다시 입힘 */
  private dressLod(u: Unit, m: Mon, lo: boolean) { this.lodLo = u.lo = lo; u.key = ''; this.dress(u, m); this.lodLo = false; }
  private lodT = 0;
  /** 0.4초마다: 가장 가까운 몇 마리·표적·보스만 촘촘한 몸, 나머지는 가벼운 몸(화면에서 손가락만 해 차이가 안 보임) */
  private bodyLod(dt: number, px: number, py: number, tgt: Mon | null) {
    if (this.lite || (this.lodT -= dt) > 0) return; this.lodT = .4;
    const L = [...this.mu].filter(([m, u]) => !!u.mid && !m.dead).map(([m, u]) => ({ m, u, d: Math.hypot(m.x - px, m.y - py) - (m.d.boss || (m === tgt && this.zoom > BODY_LOD.zoom) ? 99 : u.lo ? 0 : 1) })).sort((a, b) => a.d - b.d);   // 이미 촘촘하면 1 m 덤: 경계에서 번갈아 바뀌지 않게
    L.forEach(({ m, u, d }, i) => { const lo = d > 0 && (this.zoom <= BODY_LOD.zoom || i >= BODY_LOD.n || d > BODY_LOD.r); this.setLod(u, m, lo, () => this.mu.get(m) === u); });
    const p = this.petU; if (p && p.key && this.petM) this.setLod(p, this.petM, this.zoom <= BODY_LOD.zoom, () => this.petU === p);
  }
  private setLod(u: Unit, m: Mon, lo: boolean, ok: () => boolean) {
    if (lo === !!u.lo || u.lw) return; if (!lo) { this.dressLod(u, m, false); return; }
    u.lw = true; void fleshReady(u.mid!, true).then(() => { u.lw = false; if (ok()) this.dressLod(u, m, true); });
  }
  private get lite() { return this.lodLo || this.q > 0 || !!globalThis.matchMedia?.('(pointer: coarse)').matches; }
  /** 자동 화질을 쓰는 중인지(설정에서 고른 적이 없으면 참) */ autoQ = isAutoQ(globalThis.localStorage); private aq = new AutoQ(); /** 스스로 낮췄을 때 알림 */ onAutoQ = (_q: number) => {}; /** 그래픽 장치가 끊겨 화면이 하얘졌을 때(189) */ onLost = () => {}; /** 원 안만 솎기 켬·끔(시험용) */ hole(on: boolean) { HOLE.on = on; holeAt(this.cam); } get lost() { return this.r.getContext().isContextLost(); }
  /** 설정에서 '자동'으로 되돌림 */
  setAutoQ() { try { localStorage.removeItem(Q3D_KEY); localStorage.removeItem(AUTO_KEY); } catch { /* 사생활 모드 */ } this.autoQ = true; this.aq.reset(); this.setQuality(weakGpu(this.gpu) ? 3 : 0, false); this.resize(); }
  private slim = new Slim3D(); /** 그래픽 장치 이름 */ gpu = '';
  /** 시작 화질: 고른 것 → 지난번 자동으로 내려간 단계 → 높음 */
  private startQ() { try { return isAutoQ(localStorage) ? weakGpu(this.gpu) ? 3 : Math.min(3, Math.max(0, Number(localStorage.getItem(AUTO_KEY)) || 0)) : readQ(localStorage); } catch { return 0; } }
  setQuality(q: number, save = true) {
    if (save) this.autoQ = false;
    if ((this.q > 0) !== (q > 0)) { this.q = q; for (const [m, u] of this.mu) if (u.mid) void fleshReady(u.mid, this.lite).then(() => { if (this.mu.get(m) === u) this.dressLod(u, m, false); }); }   // 화질이 바뀌면 몸의 촘촘함도
    this.q = q; this.loot?.setLow(q >= 2); this.hiland?.setLow(q >= 2); this.deco?.near.setFar(q >= 2 ? 14 : DECO_R); this.hall?.near.setFar(q >= 2 ? 14 : DECO_R); this.depth?.setFar(q >= 2 ? 14 : DECO_R); this.castle?.setFar(q >= 2 ? 15 : 24); this.tomb?.setFar(q >= 2 ? 15 : DECO_R); this.land?.near.setFar(q >= 2 ? 20 : 34); this.wallNear.setFar(q >= 2 ? 14 : WALL_R); this.trees?.setLow(q >= 2); this.light?.setLow(q >= 3); this.terr?.low(q >= 3); this.outside?.low(q >= 3); this.water?.low(q >= 3); setLight(q >= 3); if (q >= 3) this.slim.on = true; else if (this.slim.on) this.slim.off(this.sc); const Qs = qualityOf(q, devicePixelRatio || 1);
    this.r.setPixelRatio(Qs.ratio); if (this.sun.castShadow !== Qs.shadow) this.warm?.reset(); this.sun.castShadow = Qs.shadow; this.app.ticker.cap = Qs.fpsCap;
    if (save) { try { localStorage.setItem(Q3D_KEY, String(q)); } catch { /* 사생활 모드 */ } this.resize(); }
  }

  /** 2D 에 있던 분위기·장비 표시: 지역 공기 알갱이, 걸음 먼지, 갑옷 강화 고리, 무기 강화 불티 */
  private updAmb(dt: number) {
    const k = qualityOf(this.q, 1).fx, low = !!P.opt.lowFx;
    this.envAcc += dt;
    if (this.envAcc > .05) {
      const step = this.envAcc; this.envAcc = 0;
      for (const e of envOf(P.zone, this.light.nightK)) {
        let n = e.rate * step * k; while (n > 0) { if (n < 1 && Math.random() > n) break; n--;
          this.fx.emit(P.x + (Math.random() - .5) * 18, P.y + (Math.random() - .5) * 18, e.h[0] + Math.random() * (e.h[1] - e.h[0]), { ...e.o, c: e.cs[(Math.random() * e.cs.length) | 0] }); }
      }
      if (P.mv && !P.dead && Math.random() < step * 8) this.fx.emit(P.x, P.y, .05, { c: P.zone === 4 ? 0x6a5048 : 0xb8a888, spd: 14, up: 8, life: .5, size: .18 });
    }
    this.gearTint();
    { const me = this.me, hit = me?.cur === 'atk' || me?.cur === 'cast';   // 무기 강화 빛(193): 단계는 enchtier, 그리기는 enchant3d
      this.ench.update(dt, this.time, me?.bl, me?.o, P.dead ? null : enchOf(LK.wep?.e || 0, LK.wep?.id), hit, this.light.nightK, low, k, (x, z, h, c, hot) => this.fx.emit(x, z, h, { c, spd: hot ? 9 : 5, up: hot ? 26 : 13, life: hot ? .75 : 1, size: hot ? .085 : .07, spark: true })); }
    if (P.soul.on && !this.soul) { this.soul = new SoulStone((x, y, h, c, k) => this.fx.emit(x, y, h, { c, spd: k === 'g' ? 16 : 5, up: k === 'b' ? -8 : 12, life: 1, size: .075, spark: true })); this.sc.add(this.soul.g); }   // 178 영혼석
    this.soul?.update(dt, this.time, this.me?.o, P.soul.on, P.soul.on ? P.soul.lv[P.soul.on] : 0, !!LK.wep && !P.dead && !!this.me?.o.visible, low);
    this.armFx.update(dt, this.time, this.me?.o, dimArm(LK.arm && !P.dead ? armGlow(LK.arm.e, LK.wep?.e) : null, auraMode(P.opt.aura)), this.light.nightK, low, k, this.heroId === 'mage' ? 1 : 0, (x, z, h, c, hot) => this.fx.emit(x, z, h, { c, spd: 5, up: hot ? 22 : 12, life: hot ? .8 : 1, size: .06, spark: true }));   // 갑옷 강화 빛(196)
    { const m = AR.mode as string, id = m === 'trial' ? (t => `@trial:${t.a}:${t.g}`)(trialNow()) : m === 'season' ? `@season:${seasonNow().r}:${monthKey().slice(5)}` : m === 'rush' || m === 'duel' ? '@' + m : null; if (id || this.arenaM?.mesh.visible) { const n = this.fx.sh; (this.arenaM ??= new SetMark(this.sc)).update(dt, this.time, id, true, { x: ARENA.x * TS, z: ARENA.y * TS, k: 4.5 * TS, yaw: Math.PI / 4, night: 1, low, q: this.q, busy: true, under: n.covered(P.x, P.y) }, (x, z, h, c) => this.fx.emit(x, z, h, { c, spd: 3, up: 18, life: 1.3, size: .07, spark: true })); } }   // 246 도전 전장 바닥 문양
    { const W = [P.wep, P.arm, P.ring, P.neck], fu = [this.formU, this.formP].find(u => u?.o.visible)?.o, S = this.fx.sh; if (W.some((g, i) => g?.id !== this.setW[i])) { this.setW = W.map(g => g?.id); this.setId = setOn(setCounts(P)); }   // 세트 문양(201)
      if (this.setm.update(dt, this.time, this.setId, !P.dead && auraMode(P.opt.aura) > 0 && !!(this.me?.o.visible || fu), { x: P.x * TS, z: P.y * TS, k: fu ? Math.max(1, Math.min(1.3, fu.scale.x)) : 1, yaw: Math.PI / 4, night: this.light.nightK, low, q: this.q, busy: !!P.mv || !!P.tgt, under: S.covered(P.x, P.y) }, (x, z, h, c) => this.fx.emit(x, z, h, { c, spd: 3, up: 16, life: 1.1, size: .055, spark: true }))) {
        const c = this.setm.look!.c, t = this.setm.look!.tier; S.disk('shock', P.x, P.y, c, .2, 1.5 + .25 * t, .7, .8); S.spray('spark', P.x, .1, P.y, 10 + 5 * t, c, { v: .8, up: 2.6 + .4 * t, g: 1.6, life: 1.1, size: .022, sp: .9 }); if (t >= 4) S.pillar(P.x, P.y, c, .8, 2.6 + .3 * t, 1, .5); } }
    { const fu = P.dead ? undefined : [this.formU, this.formP].find(u => u?.o.visible), b = isHuman(fu?.mid) ? BODIES[fu!.mid as keyof typeof BODIES] : null;   // 변신 아우라(235). 지금은 시험작에만
      this.fAura.update(dt, this.time, fu?.o, dimAura(b ? auraOf(formLv(fu!.key!)) : null, auraMode(P.opt.aura)), this.light.nightK, low, this.q, b?.cape ?? 0, (x, z, h, c) => this.fx.emit(x, z, h, { c, spd: 3, up: 24, life: 1.1, size: .06, spark: true })); }
    const rc = LK.arm && (this.formU?.o.visible || this.formP?.o.visible) ? ringOf(LK.arm.e) : null; this.arm.visible = rc !== null && !P.dead;   // 발밑 고리는 변신해 갑옷이 안 보일 때만
    if (rc !== null) { (this.arm.material as THREE.MeshBasicMaterial).color.setHex(rc); (this.arm.material as THREE.MeshBasicMaterial).opacity = .35 * (low ? 1 : pulseK(this.time, 3)); this.arm.position.x = P.x; this.arm.position.z = P.y; }
  }

  /** 장비 색을 주인공 재질에 */
  private gearTint() {
    { const me = this.me, wc = LK.wep ? IT[LK.wep.id]?.col : undefined, ac = LK.arm ? IT[LK.arm.id]?.col : undefined;   // 장비 색(2D 갑옷 색·무기 색 단계, tint3d.ts)
      if (me?.ht) { const tv = tintVals(ac, wc); me.ht.armK.value = tv.armK; me.ht.wepK.value = tv.wepK; if (ac) me.ht.arm.value.set(ac); const cl = OUTFIT_BODY[this.heroId] && LK.arm ? CLOTH_OWN[this.heroId]?.[LK.arm.id] ?? CLOTH[LK.arm.id] : undefined; me.ht.mainK.value = cl ? .9 : 0; if (cl) { me.ht.main.value.set(cl[0]); me.ht.arm.value.set(cl[1]); } if (wc) me.ht.wep.value.set(wc); }
      if (me?.held && !isCoded(this.heroId)) me.held.bm.color.setHex(BLADE_STEEL).lerp(this.tcol.set(wc ?? BLADE_STEEL), WEP_MIX.blade);
      const gm = (me?.staff ?? me?.bow)?.cm; if (gm) { gm.color.set(staffGem(LK.wep?.id, wc)); if (stickOf(LK.wep?.id ?? '')) gemTone(gm.color); gm.emissive.copy(gm.color); } }   // 지팡이·활 수정 색
  }
  /* ---------- 205 첫 화면 무대(stage3d.ts): 캐릭터 선택·직업 선택 창이 여는 동안 들판 대신 그림 ---------- */
  private stg: Stage3D | null = null; private stg0?: Stage3D; private stgL: StageLook | null = null; private stgT = 0; private stgAct = false; private stgHit = false; private stgNext = 0; /** 캐릭터가 설 자리(화면 너비 비율, + 오른쪽) */ stageSide = 0;
  /** 무대에 세울 차림(null 이면 무대를 거두고 들판으로). 모델이 늦게 오면 stageOn 이 참이 될 때까지 창의 그림이 대신 보임 */
  async showStage(L: StageLook | null) {
    const was = this.stgL; this.stgL = L; if (!this.me) return;
    if (!L) { this.stageDrew = 0; if (this.stgU) this.stageFormOff(); if (!this.stg) return; this.stg = null; const u = this.me; this.sc.add(u.o, this.armFx.aura, this.ench.trail); u.mx.stopAllAction(); u.cur = ''; u.wk = undefined; u.o.rotation.y = u.yaw; this.over.style.display = ''; return; }
    if (!this.stg0) { const { Stage3D } = await import('./stage3d'); if (!this.stgL) return; this.stg0 ??= new Stage3D(this.q >= 2, !!P.opt.lowFx || !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches, id => { const mt = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }); knightSkin(mt, this.uTime, true); const g = swordGeoOf(1.25, 1.25, id), m = new THREE.Mesh(g, mt); g.computeBoundingBox(); m.rotation.x = Math.PI; m.position.y = g.boundingBox!.max.y - .3; m.castShadow = true; return m; }); }
    const S = this.stg = this.stg0; this.over.style.display = 'none'; S.sc.add(this.armFx.aura, this.ench.trail); S.show(this.stgL!.cls); if (!was || was.cls !== L.cls || was.key !== L.key) { this.stgAct = false; this.stgT = 0; this.stgNext = .25; if (this.stageDrew === 2 && was?.cls !== L.cls) this.stageDrew = 1; }
  }
  /** 무대 위 캐릭터가 차려입었는지 */ private stageOn = false; /** 화면에 그린 것: 0 아직 들판, 1 빈 무대, 2 캐릭터까지. 창은 이것을 보고 뒤를 비움(처음 그릴 때 준비가 길어도 들판이 비치지 않게) */ stageDrew = 0;
  /** 시험용: 무대가 있으면 준비됐는지 */ get stage() { return this.stgL ? { ready: this.stageDrew === 2 } : null; }
  /** 끌어서 돌리기(라디안) */ stageTurn(d: number) { if (this.stg) this.stg.turn += d; }
  /** 240 무대 위의 변신 몸. 들판의 변신(formU)과 따로 세우고, 움직임은 같은 formMove 를 씀 */
  private stgU?: Unit; private stgA?: FormAura; private stgTop = false;
  private stageFormOff() { this.stgTop = false; if (this.stg) this.stg.top = 0; this.formOff(this.stgU); this.stgU = undefined; this.stgA?.update(0, 0, undefined, null, 0, true, 3, 0, () => { /* 끔 */ }); }
  private stageForm(dt: number, L: StageLook, S: Stage3D, low: boolean) {
    const key = L.form!, d = MD[key], want = formModel(key, d, STAND, LK.wep?.id, sexOf(P.cls, P.sex) === 'f'), M = this.model(want); this.me.o.visible = false;
    if (this.stgU && (this.stgU.key !== key || this.stgU.mid !== want)) this.stageFormOff();
    if (!this.stgU && M) { const u = this.make(M, 1, null, ''); u.mid = want; u.cur = ''; this.dress(u, { key, d } as unknown as Mon); u.fw = undefined; this.stgU = u; S.sc.add(u.o); this.play(u, 'idle', 0, true); this.stgT = 0; this.stgNext = 1.1; }
    const U = this.stgU, B = isHuman(U?.mid) ? BODIES[U.mid] : undefined; let on = false;
    if (U) {
      if (B?.face && !U.fc && this.formFaceOk(B.face[0])) this.formFace(U, B.face); if (B && U.fw !== (wepLook(LK.wep) ?? '')) { U.fw = wepLook(LK.wep) ?? ''; if (B.hold) this.formStick(U, B.hold); else U.fb = armOn(U.o, U.mid!, LK.wep?.id, this.lite, this.uTime, U.fb); }
      on = S.ready && bodyIn(U.o) && (!B?.face || !!U.fc); for (const x of U.xr ?? []) x.visible = false; this.stgT += dt; const go = on && this.stgT > this.stgNext; if (go) { this.stgT = 0; this.stgNext = 6 + 3 * Math.random(); S.burst(); }
      Object.assign(P, { x: 0, y: 0, tgt: null, hitT: 0, swT: .9, cd: 1.1, swing: go ? .9 : 0 }); const sw = this.formSw; this.formSw = 0; this.formMove(U, 0, 0, dt); this.formSw = sw; const k = Math.min(formK(key), 1.16); U.o.scale.setScalar(k); U.o.position.set(0, 0, 0); U.o.rotation.y = S.yaw; U.o.visible = on; U.o.updateMatrixWorld(true); if (on && !this.stgTop) { this.stgTop = true; S.top = new THREE.Box3().setFromObject(U.o).max.y; }
      this.stgA ??= new FormAura(S.sc); this.stgA.update(dt, this.time, on ? U.o : undefined, B ? auraOf(formLv(key)) : null, .7, low, this.q, B?.cape ?? 0, () => { /* 알갱이는 들판 것 */ });
    }
    this.stageOn = on; this.ench.update(dt, this.time, undefined, undefined, null, false, .7, low, 0, () => { /* 끔 */ }); this.armFx.update(dt, this.time, undefined, null, .7, low, 0, 0, () => { /* 끔 */ });
  }
  /** 284 사진 모드. az 도는 각(45° 가 평소 카메라), up 올려다보는 각, d 거리(m), y 보는 높이(키의 비율), pose 고른 자세 */
  private ph: { az: number; up: number; d: number; y: number; tall: number; pose: '' | 'idle' | 'walk' | 'atk' | 'cast'; face: number | null } | null = null;
  private phU() { return this.formU?.o.visible ? this.formU : this.me; }
  photo(on: boolean): boolean {
    if (on === !!this.ph) return on; if (on) { if (!this.me || this.stg || this.dressing()) return false; const o = this.phU().o, h = o.getObjectByName('head') ?? o.getObjectByName('Head'); o.updateMatrixWorld(true); const tall = h ? (h.getWorldPosition(new THREE.Vector3()).y - o.position.y) * 1.14 : 1.8; this.ph = { az: Math.PI / 4, up: .26, d: 7, y: .62, tall: Math.max(1, Math.min(4, tall)), pose: '', face: null }; this.over.style.display = 'none'; return true; }
    for (const u of [this.me, this.formU]) if (u && this.ph!.pose) { u.mx.stopAllAction(); u.cur = ''; } this.ph = null; this.over.style.display = ''; return false;
  }
  /** 끌기(화면 너비 비율)·확대(배)·보는 높이 */
  photoMove(dx: number, dy: number, k = 1, lift = 0) { const p = this.ph; if (!p) return; p.az -= dx * 3.4; p.up = Math.max(-.06, Math.min(1.15, p.up + dy * 2)); p.d = Math.max(2.2, Math.min(16, p.d / k)); p.y = Math.max(.15, Math.min(1.5, p.y + lift)); }
  /** 자세. 고르면 카메라를 봄('' 은 멈춘 순간 그대로) */
  photoPose(k: string) { const p = this.ph; if (!p) return; p.pose = k as typeof p.pose; p.face = k ? p.az - .3 : null; if (!k) for (const u of [this.me, this.formU]) if (u) { u.mx.stopAllAction(); u.cur = ''; } }
  /** 고를 수 있는 자세(몸마다 있는 동작만) */ get photoPoses() { const a = this.phU().ac; return (['idle', 'walk', 'atk', 'cast'] as const).filter(k => a[k]); }
  private phPose(u: Unit) {
    const k = this.ph!.pose as Act, a = u.ac[k]; if (!a) return; u.ms = u.bs = undefined; u.mx.stopAllAction(); a.reset().setEffectiveWeight(1).play(); u.cur = k; const c = u.mk?.contact ?? u.mc ?? .45, f = k === 'atk' ? c * (u.bow ? .97 : .8) : k === 'cast' ? .5 : k === 'walk' ? .3 : .1; a.time = f * this.clipLen(u, k); u.mx.update(0);
    if (this.ph!.face !== null) { u.yaw = this.ph!.face; u.o.rotation.y = u.yaw; } u.o.updateMatrixWorld(true); if (u.bow) u.bow.pull(u.o, k === 'atk'); if (u.staff) u.staff.pose(u.o, k, f, c, 0);
  }
  private phCam() {
    const p = this.ph!, u = this.phU(), o = u.o.position, y = o.y + p.tall * p.y, c = Math.cos(p.up) * p.d, cy = Math.max(.18, y + Math.sin(p.up) * p.d); if (p.pose && u !== this.me) this.phPose(u);
    this.cam.position.set(o.x + Math.sin(p.az) * c, cy, o.z + Math.cos(p.az) * c); this.cam.lookAt(this.v.set(o.x, y, o.z)); this.ring.visible = this.hring.visible = false; for (const q of [this.me, this.formU, ...this.mu.values()]) for (const x of q?.xr ?? []) x.visible = false;
  }
  /** 지금 화면을 크게 다시 그려 그림으로 */
  photoShot(max = 2200): HTMLCanvasElement {
    const r = this.r, pr = r.getPixelRatio(), k = Math.max(pr, Math.min(3, max / Math.max(this.vw, this.vh))), c = document.createElement('canvas'); r.setPixelRatio(k); r.render(this.sc, this.cam); const s = r.domElement; c.width = s.width; c.height = s.height; c.getContext('2d')!.drawImage(s, 0, 0); r.setPixelRatio(pr); r.render(this.sc, this.cam); return c;
  }
  /** 283 3D 도감: 몬스터·동료를 세움. 크기가 0.5~20 m 로 제각각이라 무대에 맞게 줄이고 진짜 키는 stageTall 로 알림 */
  stageTall = 0; private stgM?: { m: Mon; k: number; y: number; wait: number; act: 'idle' | 'walk' | 'atk' | 'roar' | 'die'; t: number }; private stgWant = '';
  /** 도감 단추: 걷기(다시 누르면 멈춤)·공격·포효·쓰러짐 */ stageAct(a: string) { if (a === 'wake') { this.stageWake = !this.stageWake; if (this.stageWake) this.stgWant = 'roar'; } else this.stgWant = a; }
  /** 287 도감에서 둘째 모습 보기 */ stageWake = false; stageCan = false;
  /** 이 몸에 포효 동작이 있는지 */ get stageRoar() { return !!this.stgU?.ac.roar; }
  private stageMon(dt: number, L: StageLook, S: Stage3D, low: boolean) {
    const key = L.mon!, d = MD[key] ?? MD.wolf, id = `m:${L.pet}:${key}`; this.me.o.visible = false; if (this.stgU && this.stgU.tkey !== id) this.stageFormOff();
    if (!this.stgU) { const mid = MD[key] ? mobModel(key, d, STAND) : key, M = this.model(mid); if (M) { const u = this.make(M, 1, null, ''), m = { key, d, id: 1, x: 0, y: 0, hp: 1, hit: 0, slow: 0, dead: false, die: 0, atkA: 0 } as unknown as Mon; u.mid = mid; u.cur = ''; u.tkey = id; this.dress(u, m); this.stgU = u; S.sc.add(u.o); this.play(u, 'idle', 0, true); this.stgM = { m, k: 0, y: 0, wait: .5, act: 'idle', t: 0 }; this.stageWake = false; this.stageTall = 0; this.stgWant = ''; } }
    const u = this.stgU, q = this.stgM; let on = false;
    if (u && q) {
      if (u.mid === STAND && !u.dkF && dknightGeo(this.lite).userData.full) { u.dkF = true; u.key = ''; this.dress(u, q.m); } this.mobMotion(u, q.m); if (d.boss) this.mobRoar(u, q.m); if (!u.cur) this.play(u, 'idle', 0, true); on = S.ready && bodyIn(u.o); for (const x of u.xr ?? []) x.visible = false;
      if (this.stgWant) { const a = this.stgWant as typeof q.act; this.stgWant = ''; q.act = a === q.act && a === 'walk' ? 'idle' : a === 'roar' && !u.ac.roar ? 'atk' : a; q.t = 0; if (u.wr) u.wr.uDie.value = 0; if (u.sp) u.sp.uDie.value = 0; if (q.act === 'atk') this.swing(u, MON_HIT, d.boss ? 1 : 1.4, Math.max(.4, u.mr ?? 0)); else if (q.act === 'roar') this.play(u, 'roar', .2, true, u.rts ?? 1); else if (q.act === 'die') this.play(u, 'die', .1, true, u.dp?.ts ?? 1, u.dp?.at ?? 0); else if (q.act === 'walk') this.play(u, 'walk', .2, false, 1); else this.play(u, 'idle', .25); }
      q.t += dt; if (q.act === 'atk' || q.act === 'roar') { const c = u.ac[q.act]; if (!c || q.t > .2 && c.time >= this.clipLen(u, q.act) - .04 || q.t > 6) { q.act = 'idle'; this.play(u, 'idle', .25); } } else if (q.act === 'die') { if (u.wr) u.wr.uDie.value = Math.min(1, Math.max(0, q.t - .25) / 1.1); if (u.sp) u.sp.uDie.value = Math.min(1, Math.max(0, q.t - .4) / 1.05); if (q.t > 3.2) { this.stgWant = 'idle'; } }
      if (L.pet && P.fest.hat && !this.festM && !this.festL) { this.festL = true; void import('./fest3d').then(m => { this.festM = m; }).catch(() => { this.festL = false; }); } if (L.pet) this.festM?.hatOn(u.o, key, q.k ? P.fest.hat : '');
      if (d.boss && !L.pet) { if (this.stageWake !== !!q.m.ph2) q.m.ph2 = this.stageWake ? 2 : 0; if (!this.wakeM) this.wakeU(u, q.m, dt); this.stageCan = !!this.wakeM?.wakes(u.mid ?? '') && !q.m.look; if (this.stageCan) { u.wkx ??= new this.wakeM!.WakeFx(u.o, u.mid!); u.wkx.update(dt, this.time, !!q.m.ph2, q.act === 'die'); } } else this.stageCan = false;
      this.slowTail(u); this.flash(u, 0); u.mx.update(dt);
      if (on && !q.k) { u.o.scale.setScalar(1); u.o.position.set(0, 0, 0); u.o.rotation.y = 0; u.o.updateMatrixWorld(true); if ((q.wait -= dt) <= 0) { const b = new THREE.Box3().setFromObject(u.o, true), h = Math.max(.2, b.max.y - Math.max(-.2, b.min.y)), w = Math.max(b.max.x - b.min.x, b.max.z - b.min.z), pet = !MD[key]; q.k = Math.min(1.95 / h, 3.3 / w); q.y = (d.fly || b.min.y > .3 ? .22 : 0) - Math.max(-.2, b.min.y) * q.k; S.top = h * q.k + q.y; this.stageTall = h * (pet ? 1 : Math.max(.55, Math.min(2.2, d.sz / 22))); } }
      on &&= q.k > 0; const w2 = q.m.ph2 ? .74 : 1; u.wkK = (u.wkK ?? 1) + (w2 - (u.wkK ?? 1)) * Math.min(1, dt * 3); const k = (q.k || 1) * (L.pet ? 1 : u.wkK); u.o.scale.setScalar(k); u.o.position.set(0, q.y * (L.pet ? 1 : u.wkK) + (d.fly && MD[key] && q.act !== 'die' ? Math.sin(this.time * 2.4) * .04 : 0), 0); u.o.rotation.y = S.yaw; u.o.visible = on; u.o.updateMatrixWorld(true);
    }
    this.stageOn = on; this.ench.update(dt, this.time, undefined, undefined, null, false, .7, low, 0, () => { /* 끔 */ }); this.armFx.update(dt, this.time, undefined, null, .7, low, 0, 0, () => { /* 끔 */ });
  }
  private stageTick(dt: number) {
    const S = this.stg!, L = this.stgL!, K = ['cls', 'sex', 'wep', 'arm', 'look', 'dead', 'mv', 'swing', 'x', 'y', 'tgt', 'hitT', 'swT', 'cd'] as const, keep = K.map(k => P[k]), low = !!P.opt.lowFx; fx.length = 0; this.time += dt; this.uTime.value = this.time; SNOW.value = 0; lowTick();
    Object.assign(P, { cls: L.cls, sex: L.sex ?? '', wep: L.wep, arm: L.arm, look: NOLOOK, dead: 0, mv: false, swing: 0 });   // 입히는 일은 모두 지금 캐릭터(P)를 보고 하므로, 한 칸 동안만 바꿔 놓았다가 되돌림(저장은 이 사이에 일어날 수 없음)
    try {
      if (L.mon) { this.stageMon(dt, L, S, low); S.update(dt, this.vw, this.vh, this.stageSide, this.r.getPixelRatio()); return; }
      if (L.form) { this.stageForm(dt, L, S, low); S.update(dt, this.vw, this.vh, this.stageSide, this.r.getPixelRatio()); return; }
      if (this.stgU) this.stageFormOff();
      this.heroModel(); this.dressHero(); const me = this.me, on = !this.dressing() && !!me.wk && S.ready; this.stageOn = on; if (me.o.parent !== S.sc) S.sc.add(me.o); me.o.visible = on && !L.none; me.o.scale.setScalar(1); me.o.position.set(0, 0, 0); for (const x of me.xr ?? []) x.visible = false; for (const h of [me.held?.o, me.staff?.g, me.bow?.g]) if (h) h.visible = !!LK.wep; if (me.shd) me.shd.visible = false;
      if (on) {
        this.stgT += dt; if (!this.stgAct && this.stgT > this.stgNext) { this.stgAct = true; this.stgHit = false; this.play(me, 'atk', .18, true, .92, 0); }
        const p = me.cur === 'atk' ? me.ac.atk!.time / this.clipLen(me, 'atk') : 0; if (me.cur === 'atk') { if (!this.stgHit && p >= (me.mk?.contact ?? .5)) { this.stgHit = true; S.burst(); } if (p >= .985) { this.play(me, 'idle', .4); this.stgAct = false; this.stgT = 0; this.stgNext = 9 + 5 * Math.random(); } } else this.play(me, 'idle', .3);
        me.o.rotation.y = S.yaw; if (me.bow) idleUndo(me.o); me.mx.update(dt); if (me.bow) idleLife(me.o, this.time, me.cur === 'idle' ? 1 : 0); me.o.updateMatrixWorld(true);
        if (me.bow) me.bow.pull(me.o, me.cur === 'atk' && p > .35 && p < me.mk!.contact); if (me.staff && me.cur) me.staff.pose(me.o, me.cur, me.ac[me.cur]!.time / this.clipLen(me, me.cur), me.mk?.contact ?? .45, dt);
        this.flash(me, 0);
      }
      this.gearTint(); this.ench.update(dt, this.time, me.bl, me.o, enchOf(L.wep?.e || 0, L.wep?.id), me.cur === 'atk', .7, low, 0, () => { /* 알갱이는 들판 것 */ }); this.armFx.update(dt, this.time, me.o, L.arm ? armGlow(L.arm.e, L.wep?.e) : null, .7, low, 0, this.heroId === 'mage' ? 1 : 0, () => { /* 위와 같음 */ });
      S.update(dt, this.vw, this.vh, this.stageSide, this.r.getPixelRatio());
    } finally { K.forEach((k, i) => { (P as unknown as Record<string, unknown>)[k] = keep[i]; }); }
  }

  private soul?: SoulStone; private ench!: EnchFx; private armFx!: ArmFx; private fAura!: FormAura;
  /** 세트 문양(201): 네 칸 가운데 바뀐 것이 있을 때만 다시 셈 */ private setm!: SetMark; private setW: unknown[] = []; private arenaM?: SetMark; private setId: string | null = null;
  private foot?: FootShade;
  /** 발밑 그늘을 그릴 몸들(가까운 것부터: 주인공·변신·동료·몬스터. 마을 사람은 제 그늘이 있음) */
  private *feet(): Generator<Foot> {
    for (const h of this.horse.values()) yield { x: h.u.o.position.x, z: h.u.o.position.z, ry: h.u.o.rotation.y, k: h.u.o.scale.x, mid: h.mid, a: 1 };
    const at = (o: THREE.Object3D, mid?: string, a = 1): Foot => ({ x: o.position.x, z: o.position.z, ry: o.rotation.y, k: o.scale.x, mid, a });
    if (!this.rideW) { if (this.me.o.visible) yield at(this.me.o); for (const u of [this.formU, this.formP]) if (u?.o.visible) yield at(u.o, u.mid); } if (this.petU?.o.visible) yield at(this.petU.o, this.petU.mid); if (this.roamU?.o.visible) yield at(this.roamU.o, this.roamU.mid); for (const u of this.bandU.values()) yield at(u.o); for (const v of this.mateU.values()) if (v.u.o.visible) yield at(v.u.o); for (const k of this.kidU) if (k.u.o.visible) yield at(k.u.o);
    for (const [m, u] of this.mu) if (u.o.visible) yield at(u.o, u.mid, m.dead ? Math.max(0, 1 - m.die * .5) : 1);
  }
  /** 294 머리 위에 다는 내 이름(별명을 정했으면 별명, 아니면 직업) */ myName = () => '';
  /** 294 내 머리 꼭대기 높이(m): 변신한 몸·탈것을 따라가고, 숙이거나 뛰는 흔들림은 눅임 */
  private headY = 2.3; private headV = new THREE.Vector3();
  private headTop(dt: number) { const o = [this.formU, this.formP, this.me].find(u => u?.o.visible)?.o, b = o && (o.getObjectByName('head') ?? o.getObjectByName('Head')); const y = b ? Math.max(2.2, Math.min(5, b.getWorldPosition(this.headV).y * 1.16 + .42)) : 2.4; this.headY += (y - this.headY) * Math.min(1, dt * (y > this.headY ? 8 : 2)); return this.headY; }
  private updHud(dt: number, tg: Mon | null) {
    const ms: { m: Mon; h: number }[] = [];
    for (const [m, u] of this.mu) if (u.o.visible) ms.push({ m, h: u.o.position.y + (u.mid === 'jelly' || u.mid === 'rat' ? 1.35 : u.mid === 'wolf' ? 1.6 : u.mid === 'bird' || u.mid === 'bat' || u.mid === 'scorp' ? 1.85 : u.mid === 'gob' ? 1.85 : u.mid === 'treant' ? 2.65 : u.mid === 'vargos' ? 2.45 : u.mid === 'sprite' ? 2.2 : u.mid === 'wyrm' || u.mid === 'wyrmf' ? 2.25 : 1.95) * u.o.scale.y });
    const L: Label[] = [], ttl = titleOn(); if (ttl) L.push({ x: P.x, y: P.y, h: this.headTop(dt), text: this.myName(), color: '#ffe9b8', ttl, dim: P.cT > 0 }); this.hud.calm = !!P.opt.lowFx || this.q >= 2;
    for (const m of MT.list) L.push(...this.mateLabel(m)); L.push({ x: NPC.x, y: NPC.y, h: 2.25, text: '머천트 휴고', color: '#e8c15a' });
    for (const f of this.props.folk) { const d = folk[f.i]; if (Math.abs(d.x - P.x) < 12 && Math.abs(d.y - P.y) < 12) { const q = sideMark(d.n); L.push({ x: d.x, y: d.y, h: 2.2, text: q ? `${q} ${d.n}` : d.n, color: q ? '#ffd24a' : '#cfd8e0', up: true }); } }
    for (const po of portals) if (!AR.mode && Math.abs(po.x - P.x) < 14 && Math.abs(po.y - P.y) < 14) L.push({ x: po.x, y: po.y, h: 2.6, text: po.lv ? `${po.n} (Lv ${po.lv})` : po.n, color: '#d8c0ff' });
    if (FST.f && Math.abs(FSP.x - P.x) < 14 && Math.abs(FSP.y - P.y) < 14) L.push({ x: FSP.x, y: FSP.y, h: FST.f.id === 'crop' ? 2.7 : 4.5, text: FST.f.n, color: FST.f.col });
    if (RS.k === 'mer' || starDown()) L.push({ x: RS.x, y: RS.y, h: RS.k === 'mer' ? 2.75 : 1.75, text: `${ROAM_N[RS.k!]} ${Math.floor(RS.left / 60)}:${String(Math.floor(RS.left % 60)).padStart(2, '0')}`, color: '#ffd880' });
    this.hud.update(dt, ms, tg, P.lv, L);
  }

  /** 대역 흑기사를 몬스터 종류마다 다르게(mob3d 표): 색·무기·스스로 빛·조각. 몸 비율·숙임은 매 칸. 전용 모델은 제 모습 그대로 */
  /** 마을 사람 3D(folk3d FOLK_LOOK, v33): 코드로 만든 사람 몸(folkbody3d, v80)이 마을 동작을 되풀이. 동작을 못 받으면 2D 그림 판 그대로 */
  private folkU: { u: Unit; i: number; x: number; y: number; yaw: number; loop: THREE.AnimationAction; re?: THREE.AnimationAction; rt: number; near?: boolean; cur?: string; sh?: THREE.Object3D; wk?: import('./village3d').Worker }[] = [];
  /** 290 살아 움직이는 마을: 자리와 일과는 world/village.ts, 아이·닭·비둘기·세간은 village3d.ts(마을에 다가갈 때 받음) */
  private vil = new Village(); private kidS = new Kids(); private kidU: { u: Unit; cur: string; a?: THREE.AnimationAction }[] = []; private vilS?: import('./village3d').VillageSet; private vilM?: typeof import('./village3d'); private vilL = false; private vilP: { x: number; y: number }[] = [];
  private folkClip: (n: string) => THREE.AnimationClip | undefined = () => undefined;
  private vilOf(i: number) { return i < 0 ? undefined : this.vil.L.find(v => v.i === i); }
  private updVillage(dt: number) {
    const near = Math.hypot(P.x - TC.x, P.y - TC.y) < FOLK_FAR + 4 && !AR.mode; if (this.vilS) this.vilS.g.visible = near; for (const k of this.kidU) if (!near) k.u.o.visible = false; if (!near || !this.npcF) return;
    const { ph, night } = nightAt(this.time); this.vil.step(dt, this.time, ph, P, (this.talkAt as { n?: string } | null)?.n); this.kidS.step(dt, ph, P);
    if (!this.vilM) { if (!this.vilL) { this.vilL = true; void import('./village3d').then(async m => { await m.kidLoad(); this.vilM = m; }).catch(() => { setTimeout(() => { this.vilL = false; }, 15000); }); } return; }
    if (!this.vilS) { this.vilS = new this.vilM.VillageSet(this.sc, TS); return; }
    if (this.kidU.length < 2) { const k = this.kidU.length ? 'girl' as const : 'boy' as const, base = rigOf(this.vilM.kidGeo(k), 'folk', FBONES); base.traverse(o => { o.castShadow = true; }); const u = this.make({ base, clips: {} } as Model, this.vilM.KID.sc * FOLK_K, null, 'folk'); folkSkin(u.mats[0], this.uTime); u.o.getObjectByName('head')?.scale.setScalar(this.vilM.KID.head); this.kidU.push({ u, cur: '' }); return; }
    this.kidS.K.forEach((k, i) => {
      const q = this.kidU[i], u = q.u; u.o.visible = k.show; if (!k.show) return; const [n, sp] = KID_ACT[k.act]; if (q.cur !== k.act) { const c = this.folkClip(n); if (c) { const a = u.mx.clipAction(c); a.reset().fadeIn(.18).play(); q.a?.fadeOut(.18); q.a = a; q.cur = k.act; } }
      if (q.a) q.a.timeScale = sp ? Math.max(.35, k.v * TS / (sp * u.o.scale.x)) : 1.15; u.o.position.set(k.x * TS, 0, k.y * TS); this.face(u, Math.sin(k.yaw), Math.cos(k.yaw), dt); u.mx.update(dt);
    });
    const who = this.vilP; who.length = 0; who.push(P); for (const k of this.kidS.K) if (k.show) who.push(k); for (const v of this.vil.L) if (v.walk) who.push(folk[v.i]); this.vilS.update(dt, this.time, ph, night, P, who, this.fx);
  }
  /** 자리를 옮기고 하는 일의 동작으로 바꿈 */
  private vilMove(f: (typeof this.folkU)[number], v: Village['L'][number], dt: number) {
    const d = folk[f.i]; void dt; f.x = d.x; f.y = d.y; f.u.o.position.set(d.x * TS, 0, d.y * TS); const sh = (f.sh ??= this.props.folk.find(p => p.i === f.i)?.sh); sh?.position.set(d.x, .02, d.y);
    const go = v.walk && v.hold <= 0, w = vilWalk(d.k, v.carry), n = go ? w[0] : v.hold > 0 && v.act !== 'sit' || v.act === 'home' ? FOLK_LOOK[d.k].act : VIL_ACT[v.act] ?? FOLK_LOOK[d.k].act;
    if (f.cur !== n && (f.rt <= 0 || go)) { const c = this.folkClip(n); if (c) { if (f.rt > 0) { f.rt = 0; f.re?.fadeOut(FOLK_MIX); } const a = f.u.mx.clipAction(c); a.reset().fadeIn(.3).play(); if (f.loop !== a) f.loop.fadeOut(.3); f.loop = a; f.cur = n; } }
    f.loop.timeScale = go ? V_WALK * (v.carry ? .8 : 1) * TS / (w[1] * f.u.o.scale.y) : 1; if (d.k === 'woman2' && n === VIL_ACT.plant && f.rt <= 0) { f.loop.timeScale = 0; f.loop.time = digTime(this.time); }
  }
  /** 일하는 손(291 villhand3d): 망치·집게·상자·모종삽을 쥠. 망치가 닿으면 불똥 */
  private vilWork(f: (typeof this.folkU)[number], v: Village['L'][number], dt: number) {
    const M = this.vilM, k = folk[f.i].k; if (!M || !this.vilS || !M.WORKERS.includes(k)) return; const w = f.wk ??= new M.Worker(k, f.u.o, this.vilS);
    if (w.step(dt, v, nightAt(this.time).ph, f.rt <= 0)) this.fx.emit(M.IRON_AT.x, M.IRON_AT.z, M.IRON_AT.y, { n: 9, c: 0xffb040, spd: 46, up: 60, g: 190, life: .5, size: .07, spark: true });
  }
  private npcF = false;   // 상인이 마을 동작으로 바뀌었는지
  private folkMake(k: string): Unit { const base = folkBase(k); base.traverse(o => { o.castShadow = true; }); const u = this.make({ base, clips: { idle: retarget(this.KN.clips.idle!, this.KN.base, base) } }, FOLK_LOOK[k].sc * FOLK_K, null, 'folk'); folkSkin(u.mats[0], this.uTime); const w = FOLK_LOOK[k].wide ?? 1; u.o.scale.x *= w; u.o.scale.z *= w; return u; }
  private folkUp() {
    loadMx('lab/3d/motion/clips/', FOLK_ACTS).then(async c => {
      const R = new Map<string, THREE.AnimationClip>(), base = folkBase('villager'), clipOf = (n: string) => { if (!c[n]) return undefined; let r = R.get(n); if (!r) { r = plant(base, retarget(c[n], this.KN.base, base)); R.set(n, r); } return r; }; this.folkClip = clipOf;   // 뼈가 같아 동작은 한 번만 옮겨 같이 씀
      const rest = (ms = 16) => new Promise<void>(r => setTimeout(r, ms));
      const put = (u: Unit, L: FolkLook, i: number, x: number, y: number, yaw: number) => {
        const clip = clipOf(L.act); if (!clip) return false;
        u.mx.stopAllAction();
        const loop = u.mx.clipAction(clip); loop.time = hash(i + 9, 7, 91) * clip.duration; loop.play(); u.cur = 'idle';
        const rc = clipOf(L.re ?? FOLK_WAVE), re = rc ? u.mx.clipAction(rc) : undefined; if (re) { re.setLoop(THREE.LoopOnce, 1); re.clampWhenFinished = true; }
        u.yaw = yaw; u.o.rotation.y = yaw; u.o.position.set(x * TS, 0, y * TS);
        this.folkU.push({ u, i, x, y, yaw, loop, re, rt: 0, cur: L.act }); return true;
      };
      if (put(this.npc, FOLK_LOOK.merchant, -1, NPC.x, NPC.y, this.npc.yaw)) this.npcF = true;
      for (const [i, d] of folk.entries()) {
        const L = FOLK_LOOK[d.k]; if (!L || !c[L.act]) continue;
        await folkLoad(d.k); for (const n of [L.act, L.re ?? FOLK_WAVE]) { clipOf(n); await rest(); } await rest();   // 몸은 별도 스레드, 동작은 하나씩: 화면이 한꺼번에 멈추지 않게(297)
        if (put(this.folkMake(d.k), L, i, d.x, d.y, Math.atan2(TC.x - d.x, TC.y - d.y))) { const sp = this.props.folk.find(p => p.i === i); if (sp) sp.s.visible = false; }
      }
      for (const n of FOLK_ACTS) { await rest(120); clipOf(n); }   // 일과가 바뀌는 순간 멈칫하지 않게 미리
    }, e => console.warn('마을 사람 동작 못 받음(그림 판 그대로)', e));
  }
  /** 반응 동작 한 번(누를 때·상인은 다가올 때): 되풀이 동작에서 섞어 들어갔다가 끝나면 돌아옴 */
  private folkReact(f: (typeof this.folkU)[number]) {
    if (!f.re || f.rt > 0) return;
    f.loop.fadeOut(FOLK_MIX); f.re.reset().fadeIn(FOLK_MIX).play(); f.rt = reactLen(f.re.getClip().duration);
  }
  private dress(u: Unit, m: Mon) {
    if (u.mid?.startsWith('sg:') || u.mid?.startsWith('tb:')) { u.key = u.mid; return; }
    const id = m.look ?? m.key; if (u.key === id) return; u.key = id; if (u.dg) { bare(u.o); u.dg = false; } this.dressAs(u, m); if (u.je && !m.look) u.je.uCl.value.setHex(0x5fa83c);
    if (m.look) { depthDress(u.o, u.mid!, m.look, (u.wr ?? u.pr ?? u.qu ?? u.dk ?? u.je ?? u.wi ?? u.hi ?? u.tn ?? u.gl ?? u.im) as Record<string, { value: unknown }> | undefined); u.dg = true; } if (m.d.boss && u.mats[0]) { u.go ??= goneSkin(u.mats[0]); u.go.uGoC.value.set(m.d.col).lerp(WHITE3, .15); }
  }
  /** 미리 준비할 것: 장면의 땅·벽·소품(다른 지역 것까지) + 몬스터 종마다 살결 하나(보스는 흩어짐까지) */
  private warmDt = 0;
  private warm = new Warm(() => {
    const out: THREE.Object3D[] = [], seen = new Set<string>(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(9), 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(12), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(12).map((_, i) => i % 4 ? 0 : 1), 4));
    for (const [key, d, mid] of [...Object.entries(MD).map(([key, d]) => [key, d, mobModel(key, d, STAND)] as const), ...Object.keys(FORM_BODY).slice(0, 1).map(key => [key, MD[key], FORM_BODY[key]] as const) /* 변신 전용 몸은 재질이 하나 */]) { const id = mid + (d.boss ? '*' : ''); if (seen.has(id) || !(mid in CODED)) continue; seen.add(id);
      const mt = new THREE.MeshStandardMaterial({ side: mid === 'golem' ? THREE.FrontSide : THREE.DoubleSide }) /* rigOf·golemBase 와 같게 */, o = new THREE.SkinnedMesh(g, mt); o.castShadow = true; o.bind(new THREE.Skeleton([new THREE.Bone()])); this.dress({ o: new THREE.Object3D(), mats: [mt], mid, key: '' } as unknown as Unit, { key, d } as unknown as Mon); out.push(o); }
    return out;
  });
  private dressAs(u: Unit, m: Mon) {
    const w = new THREE.Color(1, 1, 1);
    u.base = w; u.rg = false; for (const mt of u.mats) mt.color.copy(w);
    if (isBody(u.mid)) { u.fm = formDress(u.mid, u.mats[0], u.o, this.lite, this.uTime, u.fm); return; }
    if (u.mid === 'wraith') { u.wr ??= wraithSkin(u.mats[0]); const k = wraithOf(m.key, m.d); u.wr.uCl.value.setHex(k.cloth); u.wr.uGl.value.setHex(k.glow); u.wr.uWt = this.uTime; u.o.traverse(n => { if ((n as THREE.SkinnedMesh).isSkinnedMesh) (n as THREE.SkinnedMesh).geometry = wraithGeo(this.lite); }); return; }
    if (u.mid === 'jelly') { u.je ??= jellySkin(u.mats[0]); u.je.uPt = this.uTime; u.o.traverse((n: THREE.Object3D) => { if ((n as THREE.SkinnedMesh).isSkinnedMesh) (n as THREE.SkinnedMesh).geometry = jellyGeo(this.lite); }); return; }   // 코드 젤리(beast3d)
    if (u.mid === 'gob') { if (!u.hi) { u.hi = hideSkin(u.mats[0]); u.mats[0].side = THREE.FrontSide; } const k = gobOf(m.key), q = u.hi; q.uSk.value.setHex(k.skin); q.uBe.value.setHex(k.belly); q.uRa.value.setHex(k.rag); q.uGl.value.setHex(k.glow); q.uSc.value = 0; q.uDr.value = .5; q.uPt = this.uTime; u.o.traverse(n => { if ((n as THREE.SkinnedMesh).isSkinnedMesh) (n as THREE.SkinnedMesh).geometry = gobGeoOf(k.geo, this.lite); }); return; }   // 코드 고블린(gob3d)
    if (u.mid === 'vargos') { u.wy ??= vargosSkin(u.mats[0]); const k = m.look === 'vpup' ? VPUP : VSKIN, q = u.wy; q.uSk.value.setHex(k.skin); q.uBe.value.setHex(k.belly); q.uWi.value.setHex(k.wing); q.uFi.value.setHex(k.fin); q.uGl.value.setHex(k.glow); q.uLa.value = k.lava; q.uPt = this.uTime; u.o.traverse(n => { if ((n as THREE.SkinnedMesh).isSkinnedMesh) (n as THREE.SkinnedMesh).geometry = vargosGeo(this.lite); }); return; }   // 180 바르고스(vargos3d)
    if (u.mid === 'wyrm' || u.mid === 'wyrmf') { u.wy ??= wyrmSkin(u.mats[0]); const k = wyrmOf(m.key), q = u.wy; q.uSk.value.setHex(k.skin); q.uBe.value.setHex(k.belly); q.uWi.value.setHex(k.wing); q.uFi.value.setHex(k.fin); q.uGl.value.setHex(k.glow); q.uLa.value = k.lava; q.uPt = this.uTime; u.o.traverse(n => { if ((n as THREE.SkinnedMesh).isSkinnedMesh) (n as THREE.SkinnedMesh).geometry = wyrmGeoOf(k.orn, this.lite); }); return; }   // 코드 와이번·용(wyrm3d)
    if (u.mid === 'wolf') { if (!u.hi) { u.hi = hideSkin(u.mats[0]); u.mats[0].side = THREE.FrontSide; } const k = wolfOf(m.key), q = u.hi; q.uSk.value.setHex(k.skin); q.uBe.value.setHex(k.belly); q.uFi.value.setHex(k.fin); q.uGl.value.setHex(k.glow); q.uSo.value = k.sock ?? 0; q.uPt = this.uTime; u.o.traverse(n => { if ((n as THREE.SkinnedMesh).isSkinnedMesh) (n as THREE.SkinnedMesh).geometry = wolfGeoOf(k.geo, this.lite), furDraw(n as THREE.SkinnedMesh); }); return; }   // 코드 늑대 무리(wolf3d)
    if (u.mid === 'treant') { u.tn ??= treantSkin(u.mats[0]); const k = treantOf(m.key); paintTreant(u.tn, k, this.uTime); u.o.traverse(n => { if ((n as THREE.SkinnedMesh).isSkinnedMesh) (n as THREE.SkinnedMesh).geometry = treantOn(k.geo, this.lite).g; }); return; }   // 코드 나무 거인(treant3d)
    if (u.mid === 'sprite') { u.sp ??= spriteSkin(u.mats[0]); const k = spriteOf(m.key); paintSprite(u.sp, k, this.uTime); u.o.traverse(n => { if ((n as THREE.SkinnedMesh).isSkinnedMesh) (n as THREE.SkinnedMesh).geometry = spriteOn(k.geo, this.lite).g; }); return; }   // 코드 정령(sprite3d)
    if (u.mid === 'bird' || u.mid === 'bat' || u.mid === 'scorp') { u.wi ??= wildSkin(u.mats[0]); const k = wildOf(m.key), g = u.mid === 'bird' ? birdOn(k.geo, this.lite).g : u.mid === 'bat' ? batGeoOf(this.lite) : scorpGeoOf(this.lite); paintWild(u.wi, k, this.uTime, u.mid === 'bat' && k.geo ? .24 : 0); u.o.traverse(n => { if ((n as THREE.SkinnedMesh).isSkinnedMesh) { (n as THREE.SkinnedMesh).geometry = g; if (u.mid === 'bat') furDraw(n as THREE.SkinnedMesh); } }); return; }   // 코드 새·박쥐·전갈(wing3d·scorp3d)
    if (u.mid === 'rat') { if (!u.hi) { u.hi = hideSkin(u.mats[0]); u.mats[0].side = THREE.FrontSide; } const k = hideOf(m.key, m.d), q = u.hi; q.uSk.value.setHex(k.skin); q.uBe.value.setHex(k.belly); q.uGl.value.setHex(k.glow); q.uPt = this.uTime; u.o.traverse(n => { if ((n as THREE.SkinnedMesh).isSkinnedMesh) (n as THREE.SkinnedMesh).geometry = ratGeo(this.lite), furDraw(n as THREE.SkinnedMesh); }); return; }
    if (u.mid === 'skel2') { u.qu ??= queenSkin(u.mats[0]); const k = skelOf(m.key), q = u.qu; q.uCl.value.setHex(k.robe); q.uBa.value.setHex(k.band); q.uTr.value.setHex(k.trim); q.uPl.value.setHex(k.plate); q.uHa.value.setHex(k.hair); q.uGl.value.setHex(k.glow); q.uPt = this.uTime; u.o.traverse(n => { if ((n as THREE.SkinnedMesh).isSkinnedMesh) (n as THREE.SkinnedMesh).geometry = skelGeoOf(k.orn, this.lite); }); return; }   // 코드 해골(skel3d)
    if (u.mid === 'ghoul' || u.mid === 'leech') { u.hi ??= hideSkin(u.mats[0]); const k = hideOf(m.key, m.d), q = u.hi; q.uSk.value.setHex(k.skin); q.uBe.value.setHex(k.belly); q.uFi.value.setHex(k.fin); q.uRa.value.setHex(k.rag); q.uGl.value.setHex(k.glow); q.uSc.value = k.scale; q.uDr.value = u.mid === 'ghoul' ? 1 : 0; q.uPt = this.uTime; u.o.traverse(n => { if ((n as THREE.SkinnedMesh).isSkinnedMesh) (n as THREE.SkinnedMesh).geometry = bogGeoOf(k.geo, this.lite); }); return; }   // 코드 구울·거머리(bog3d)
    if (u.mid === 'drown') { u.dk ??= dkSkin(u.mats[0]); const q = u.dk; q.uPl.value.setHex(DROWN.plate); q.uTr.value.setHex(DROWN.trim); q.uWe.value = 1; u.o.traverse((n: THREE.Object3D) => { if ((n as THREE.SkinnedMesh).isSkinnedMesh) (n as THREE.SkinnedMesh).geometry = drownGeo(this.lite); }); q.uCa.value.setHex(DROWN.cloth); q.uGl.value.setHex(DROWN.glow); q.uPt = this.uTime; return; }
    if (u.mid === 'dknight2') { u.dk ??= dkSkin(u.mats[0]); const k = dkOf(m.key, m.d); u.dk.uPl.value.setHex(k.plate); u.dk.uTr.value.setHex(k.trim); u.dk.uCa.value.setHex(k.cloth); u.dk.uGl.value.setHex(k.glow); u.o.traverse(n => { if ((n as THREE.SkinnedMesh).isSkinnedMesh) (n as THREE.SkinnedMesh).geometry = dknightGeoOf(k.helm, this.lite); }); u.dk.uPt = this.uTime; return; }
    if (u.mid === 'imp') { u.im ??= impSkin(u.mats[0]); const k = impOf(m.key, m.d); u.im.uCl.value.setHex(k.skin); u.im.uWi.value.setHex(k.wing); u.im.uGl.value.setHex(k.glow); u.im.uSp.value = m.d.fly ? 1 : 0; u.im.uPt = this.uTime; u.o.traverse(n => { if ((n as THREE.SkinnedMesh).isSkinnedMesh) (n as THREE.SkinnedMesh).geometry = impGeo(this.lite); }); return; }
    if (u.mid === 'queen' || u.mid === 'lich') { u.qu ??= queenSkin(u.mats[0]); const L = u.mid === 'lich', k = (L ? lichOf : queenOf)(m.key, m.d), q = u.qu; q.uCl.value.setHex(k.robe); q.uBa.value.setHex(k.band); q.uTr.value.setHex(k.trim); q.uPl.value.setHex(k.plate); q.uHa.value.setHex(k.hair); q.uGl.value.setHex(k.glow); q.uPt = this.uTime; u.o.traverse(n => { if ((n as THREE.SkinnedMesh).isSkinnedMesh) (n as THREE.SkinnedMesh).geometry = L ? lichGeoOf(k.orn, this.lite) : queenGeoOf(k.orn, this.lite); }); return; }
    if (u.mid === 'priest') { u.pr ??= priestSkin(u.mats[0]); const k = priestOf(m.key, m.d); u.pr.uCl.value.setHex(k.robe); u.pr.uBa.value.setHex(k.band); u.pr.uGl.value.setHex(k.glow); u.pr.uPt = this.uTime; u.o.traverse(n => { if ((n as THREE.SkinnedMesh).isSkinnedMesh) (n as THREE.SkinnedMesh).geometry = priestGeo(this.lite); }); return; }
    if (u.mid === 'golem') { u.gl ??= golemSkin(u.mats[0]); const k = skinOf(m.key, m.d); u.gl.uSt.value.setHex(k.stone); u.gl.uMo.value.setHex(k.moss); u.gl.uMk.value = k.mossK; u.gl.uGl.value.setHex(k.glow); u.o.traverse((n: THREE.Object3D) => { if ((n as THREE.SkinnedMesh).isSkinnedMesh) (n as THREE.SkinnedMesh).geometry = golemGeoOf(k.orn, this.lite); }); u.gl.uGt = this.uTime; return; }
  }
  /** 보스 포효 동작(mob3d BOSS_ROAR): 그 보스가 처음 보일 때 받고, 같은 몸을 다른 보스가 쓰면 바꿈 */
  private roarC = new Map<string, THREE.AnimationClip | 'loading' | null>();
  private mobRoar(u: Unit, m: Mon) {
    const n = BOSS_ROAR[m.key], cm = this.models.get(u.mid!), B = cm && cm !== 'loading' ? cm.base : null, rid = `${n}:${u.mid}`;
    if (!n || !B || !u.mset) { if (u.rk) { delete u.ac.roar; u.rk = undefined; } return; }
    if (u.rk === m.key && u.ac.roar) return;
    const c = this.roarC.get(rid);
    if (c === undefined && (u.mid === 'wyrm' || u.mid === 'wyrmf')) { this.roarC.set(rid, wyrmRoar(u.mid === 'wyrmf')); return; }
    if (c === undefined && isBody(u.mid) && BODIES[u.mid].roar) { this.roarC.set(rid, BODIES[u.mid].roar!()); return; }
    if (c === undefined) { this.roarC.set(rid, 'loading'); loadMx('lab/3d/motion/clips/', [n]).then(r => this.roarC.set(rid, retarget(r[n], this.KN.base, B)), e => { console.warn('포효 동작 못 받음', n, e); this.roarC.set(rid, null); }); return; }
    if (c === 'loading' || c === null) return;
    const a = u.mx.clipAction(c); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; u.ac.roar = a; u.rk = m.key; u.rts = roarRate(c.duration, BOSS.roar);
  }
  private mobMotion(u: Unit, m: Mon) {
    const cs = CODED[u.mid as keyof typeof CODED], C = this.codedMx.get(u.mid!), key = C ? cs : ''; if (u.mset === key) return;
    if (u.mset === undefined && key === '') { u.mset = ''; return; }
    u.ac0 ??= { ...u.ac }; u.mx.stopAllAction(); u.ac = { ...u.ac0 }; u.mc = u.mr = u.wv = u.dp = u.vs = undefined; u.rk = undefined;
    if (C) {
      for (const k of ['idle', 'walk', 'run', 'atk', 'die'] as const) { const a = u.mx.clipAction(C[k]); if (k === 'atk' || k === 'die') { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } u.ac[k] = a; }
      const ad = C.atk.userData as { raise?: number; contact?: number }, dd = C.die.userData as { raise?: number; contact?: number };
      u.mc = ad.contact; u.mr = ad.raise; u.wv = [(C.walk.userData.speed as number | undefined) ?? 1.8, (C.run.userData.speed as number | undefined) ?? 0]; u.dp = dieOf(C.die.duration, dd.raise, dd.contact);
    }
    u.mset = key; u.cur = ''; u.sw = undefined; this.play(u, m.dead ? 'die' : 'idle', 0, true, m.dead ? u.dp?.ts ?? 1 : 1, m.dead ? u.dp?.at ?? 0 : 0);
  }
  /** 바닥 전리품(195): 종류마다 진짜 모양, 영웅·전설 장비는 빛기둥(loot3d) */
  private updLoot(dt: number) { this.loot.update(dt, this.time, loots, P.x, P.y, NEAR, P.cls, this.light.nightK, this.fx); }

  /** 화면 좌표 → 3D 위치(픽셀) */
  private toScreen(x: number, h: number, y: number) {
    this.v.set(x * TS, h, y * TS).project(this.cam);
    return { x: (this.v.x + 1) / 2 * this.vw, y: (1 - this.v.y) / 2 * this.vh, z: this.v.z, w: this.vw, h: this.vh };
  }

  handleFx(f: Fx) {
    if (f.k === 'form') { this.mph.cue(f.how); return; }   // 199 몸을 바꿔 끼우는 updForm 이 때에 맞춰 그림
    if (f.k === 'enchant') this.fx.weapon = () => wepAt(this.me?.bl);   // 증발한 무기도 이때까지는 손에 있음(dressHero 앞)
    if (f.k === 'num') this.hud.num(f.x, f.y, f.s, f.c, f.big); else this.fx.handle(f);
  }

  /** 마을 사람 말 걸기: 머리 위 말풍선 4초(2D 와 같은 대사 고르기) */
  talk(i: number) { const d = folk[i]; if (d) { const L = [...d.say, ...sideLater(d.n)]; this.hud.say(d.x, d.y, 2.5, L[Math.floor(this.time) % L.length]); } this.vil.talk(i); const f = this.folkU.find(q => q.i === i); if (f && this.vilOf(i)?.act !== 'sit') this.folkReact(f); }

  pick(clientX: number, clientY: number, touch = false) {
    const r = grect(this.app.canvas), q = gp(clientX, clientY), sx = q.x - r.left, sy = q.y - r.top;
    this.ray.setFromCamera(new THREE.Vector2(sx / r.width * 2 - 1, -(sy / r.height) * 2 + 1), this.cam);
    const hit = this.ray.ray.intersectPlane(this.plane, new THREE.Vector3());
    const tile = hit ? { x: hit.x / TS, y: hit.z / TS } : { x: P.x, y: P.y };
    let best: Mon | null = null, bd = 1e9;
    for (const [m, u] of this.mu) {
      if (m.dead) continue;
      const k = u.o.scale.x, p = this.toScreen(m.x, .9 * k, m.y), d = Math.hypot(p.x - sx, p.y - sy);
      if (d < (touch ? 46 : 30) * Math.max(1, k) && d < bd) { bd = d; best = m; }
    }
    const np = this.toScreen(NPC.x, .9, NPC.y), npc = Math.hypot(np.x - sx, np.y - sy) < (touch ? 46 : 30);
    let fi = -1, fd = 1e9;
    for (const f of this.props.folk) { const d = folk[f.i], p = this.toScreen(d.x, .9, d.y), dd = Math.hypot(p.x - sx, p.y - sy); if (dd < (touch ? 40 : 26) && dd < fd) { fd = dd; fi = f.i; } }
    let roam = false; if (RS.k === 'mer' || starDown()) { const q = this.toScreen(RS.x, 1, RS.y); roam = Math.hypot(q.x - sx, q.y - sy) < (touch ? 60 : 40); }
    let fest = false; if (FST.f) { const q = this.toScreen(FSP.x, 1, FSP.y); fest = Math.hypot(q.x - sx, q.y - sy) < (touch ? 58 : 44); }
    return { mon: best, npc, folk: fi, tile, roam, fest };
  }
}
