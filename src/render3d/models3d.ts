import { sexOf } from '../data/looks.ts';
import { LEGENDS } from '../data/legend.ts';
// 변환해 넣은 움직이는 모델(뼈대·동작 GLB: public/lab/3d/<id>_lo.glb·_mid.glb). tools/art/k3d/hookup.sh 가 줄을 더한다.
// id 는 직업(content.ts CLS)이나 몬스터(defs.ts) 이름. 표에 없으면 직업은 코드 기사, 몬스터는 아래 CODED.
// h: 모델 키(m, convert-list.json height). 시험 tests/unit/models3d.test.ts
// lit: 옷 그림 밝기 배율(궁수는 그림이 기사보다 어두워 12-11 올림)
export const RIGGED: Record<string, { h: number; lit?: number }> = {
  archer: { h: 1.86, lit: 1.7 },
  mage: { h: 1.86 },
  // lord: 12-17 변환본이 납작한 그림판(두께 0)이라 뺌(12-23 동작 점검). 다시 변환해 오면 hookup.sh 가 넣음, 그동안 기사 모습
  // hookup: 여기 위에 추가
};
/** 코드로 만든 모델(파일 없음, golem3d.ts·wraith3d.ts·priest3d.ts·imp3d.ts·dknight3d.ts·queen3d.ts·lich3d.ts·bog3d.ts·beast3d.ts·skel3d.ts·wolf3d.ts·wyrm3d.ts·wing3d.ts·scorp3d.ts·treant3d.ts·sprite3d.ts). dknight 는 옛 변환 흑기사 파일 이름이라 새 몸은 dknight2(받는 동안의 대역도 이것): 몸 이름 → 입힐 동작 묶음(mob3d MOB_SETS, 'own' 은 몸과 함께 코드로 만든 동작) */
export const CODED = { golem: 'mut', wraith: 'mag', priest: 'mag', imp: 'axe', dknight2: '1h', queen: 'mag', lich: 'mag', ghoul: 'zom', leech: 'zom', drown: 'zom', jelly: 'own', rat: 'own', wolf: 'own', wyrm: 'own', wyrmf: 'own', skel2: '1h', gob: 'axe', bird: 'own', bat: 'own', scorp: 'own', treant: 'mut', sprite: 'own', vargos: 'own', lupin: 'mut', drakon: 'mut', jotun: '2h', astral: 'own', infern: '1h', ophan: 'own', terra: 'mut', cervus: 'own', flora: 'own', falcon: 'own', tidal: 'own', raijin: '1h', angel: 'own', kyubi: 'own', countb: 'own', valkyr: 'own', reaper: 'own', shogun: 'own', sovereign: 'own', phoenix: 'own', cosmic: 'own' /* 변신 전용 몸(formbody3d) */, scout: 'hbw', sylvan: 'hbw', strider: 'hbw', tempst: 'hbw', silvhi: 'hbw', celest: 'hbw', scoutf: 'hbw', sylvanf: 'hbw', striderf: 'hbw', tempstf: 'hbw', silvhif: 'hbw', celestf: 'hbw', ironf: 'h1a', ironf2: 'h2c', wardenf: 'h1a', wardenf2: 'h2b', argentf: 'h1b', argentf2: 'h2a', champf: 'h1e', champf2: 'h2c', obsidhf: 'h1c', obsidhf2: 'h2c', squiref: 'h1b', squiref2: 'h2b', marshf: 'h1a', marshf2: 'h2c', princef: 'h1c', princef2: 'h2a', regentf: 'h1e', regentf2: 'h2b', eternalf: 'h1c', eternalf2: 'h2c', apprenf: 'hst', runesf: 'hst', arcanf: 'hst', bloodmf: 'hst', astrarf: 'hst', squire: 'h1b', squire2: 'h2b', marsh: 'h1a', marsh2: 'h2c', prince: 'h1c', prince2: 'h2a', regent: 'h1e', regent2: 'h2b', eternal: 'h1c', eternal2: 'h2c', warden: 'h1a', warden2: 'h2b', champ: 'h1e', champ2: 'h2c', iron: 'h1a', iron2: 'h2c', argent: 'h1b', argent2: 'h2a', obsidh: 'h1c', obsidh2: 'h2c' /* 235 사람 같은 기사: 사람 동작을 옮겨 고침(human3dmove) */, mantid: 'own', monolith: 'own', prispider: 'own', prismedusa: 'own', centaur: 'own', observer: 'own', tyrant: 'own', hydra: 'own', emperor: 'own' /* 208 */, scarab: 'own', hourglass: 'own', colossus: 'own', chronarch: 'own' /* 243 */, horsea: 'own', horseb: 'own', horsec: 'own', horsed: 'own', drakeling: 'own', runeowl: 'own', irontort: 'own' /* 248 탈것 */ } as const;
/** 그림은 다른 종을 빌리지만 몸은 더 어울리는 것으로: 재의 순례자·신기루 방랑자 = 두건 쓴 망령, 해골 병사·유리 해골 = 코드 해골 skel2, 나는 용 셋 = 떠서 날갯짓하는 wyrmf, 매·까마귀 = bird, 박쥐 = bat, 전갈 = scorp, 나무 거인 = treant, 정령·날개 = sprite */
const BODY: Record<string, string> = { pilgr: 'wraith', mirage: 'wraith', skel: 'skel2', glskel: 'skel2', ignar: 'wyrmf', nyx: 'wyrmf', eil: 'wyrmf', skyhk: 'bird', isleh: 'bird', ashcr: 'bird', ashwg: 'bat', lightb: 'bat', obsid: 'scorp', ashtr: 'treant', barkg: 'treant', islgol: 'treant', spark: 'sprite', halow: 'sprite', cloudw: 'sprite', sprtw: 'sprite', leafw: 'sprite', windw: 'sprite', stormw: 'sprite', sparkw: 'sprite', skyw: 'sprite', lanmo: 'sprite', eclman: 'mantid', eclmon: 'monolith', zarveth: 'tyrant', prispi: 'prispider', prijel: 'prismedusa', bazelas: 'hydra', stecen: 'centaur', steobs: 'observer', ordion: 'emperor', chrscb: 'scarab', chrgls: 'hourglass', chrcol: 'colossus', chronov: 'chronarch', ...Object.fromEntries(LEGENDS.map(l => [l.k, l.body])) /* 236 레전드: 예전 변신 몸 */ };
/** 몬스터가 쓸 모델: 변환 모델 → 코드 모델(같은 몸을 빌려 쓰는 종 sh 포함) → 대역 */
export const mobModel = (key: string, d: { sh?: string } | undefined, fallback: string): string => BODY[key] ?? (key in RIGGED ? key : key === 'dknight' || d?.sh === 'dknight' ? 'dknight2' : key in CODED ? key : d?.sh && d.sh in CODED ? d.sh : fallback);
/** 이 직업·몬스터가 쓸 모델 파일 이름(없으면 대역) */
export const modelOf = (id: string, fallback: string) => (id in RIGGED ? id : fallback);
/** 코드로 만든 주인공 몸: 남자·여자(231, fem3d) */
export const HERO = 'knight2', HERO_F = 'knight2f', isCoded = (id: string) => id === HERO || id === HERO_F;
/** 직업과 고른 남녀 모습으로 주인공 몸 이름 */
export const heroOf = (cls: string, sex?: string | null) => { const m = modelOf(cls, HERO); return m === HERO && sexOf(cls, sex) === 'f' ? HERO_F : m; };
