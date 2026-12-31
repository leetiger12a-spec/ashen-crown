// 마을 사람 3D(v33, 몸은 v80 부터 코드로 만든 사람 folkbody3d): 키와 동작 표. 종류마다 제 몸을 세우고
// Mixamo 마을 동작(15-motion-handoff 10장)을 사람 뼈로 옮겨(retarget) 되풀이한다.
// v34: 누르면 손 흔들기(경비병은 끄덕임) 한 번, 상인도 같은 방식(다가오면 손 흔들기).
// 값만 있는 표라 시험(tests/unit/folk3d.test.ts)에서 바로 읽음.

export interface FolkLook {
  sc: number;     // 키 배율(1 = 보통 어른, FOLK_K 를 곱함)
  wide?: number;  // 옆·앞뒤 배율(다부진 몸)
  act: string;    // 되풀이할 동작(public/lab/3d/motion/clips/<act>.json)
  re?: string;    // 반응 동작(누르면, 상인은 다가오면 한 번). 없으면 손 흔들기 FOLK_WAVE
}
export const FOLK_LOOK: Record<string, FolkLook> = {
  smith: { sc: 1.04, act: 'mx_npc_talk' },      // 대장장이
  keeper: { sc: 1, act: 'mx_npc_look' },        // 창고지기: 두리번
  guard: { sc: 1.02, act: 'mx_idle_1h', re: 'mx_ges_hard_nod' },   // 경비병: 칼·방패, 반응은 끄덕임
  dwarf: { sc: .78, wide: 1.34, act: 'mx_npc_think' },      // 광부: 작고 다부짐
  woman: { sc: .93, act: 'mx_fem_idle' },       // 세린
  woman2: { sc: .92, act: 'mx_farm_pick' },     // 농부 아내: 밭 옆에서 따기
  villager: { sc: .98, act: 'mx_npc_talk' },    // 마을 사람
  scholar: { sc: .97, act: 'mx_npc_think' },    // 난민 학자
  merchant: { sc: 1, act: 'mx_npc_look' },     // 상인 오르덴(v34): 두리번
};
/** 사람 몸(1.8)을 주인공과 같은 눈높이로 */
export const FOLK_K = 1.16;
/** 반응 동작 기본값: 손 흔들기 */
export const FOLK_WAVE = 'mx_npc_wave';
/** 반응 동작 섞는 시간(초): 들어갈 때·돌아올 때 */
export const FOLK_MIX = .25;
/** 이 거리(칸) 안이면 주인공 쪽으로 몸을 돌림, 멀면 처음 방향으로 */
export const FOLK_FACE = 4;
/** 이 거리(칸) 밖이면 숨기고 동작 계산도 멈춤 */
export const FOLK_FAR = 24;
/** 290 마을의 하루: 하는 일 → 동작. home 은 저마다의 동작(FOLK_LOOK.act) */
export const VIL_ACT: Record<string, string> = { chat: 'mx_npc_talk', look: 'mx_npc_look', think: 'mx_npc_think', sit: 'mx_npc_sit', hammer: 'mx_farm_hold_idle', pick: 'mx_farm_pick', plant: 'mx_farm_plant', warm: 'mx_farm_hold_idle', box: 'mx_farm_hold_idle' };
/** 모종삽으로 팔 때(농부 아내): 심는 동작에서 몸을 숙인 때에 머물며 조금씩 움직임(초) */
export const digTime = (t: number) => 4.95 + .22 * Math.sin(t * 1.7);
/** 걷기: 보통·여자·경비병·짐을 듦. 값은 동작 파일의 걷는 빠르기(m/s) */
export const VIL_WALK = { man: ['mx_loc_walk', 2.257], fem: ['mx_fem_walk', 2.201], guard: ['mx_walk_1h', 1.992], carry: ['mx_loc_walk', 2.257] } as const;
/** 아이: 뛰기·걷기·웃기 */
export const KID_ACT = { run: ['mx_fem_run', 4.729], walk: ['mx_fem_walk', 2.201], laugh: ['mx_ges_happy', 0] } as const;
export const vilWalk = (k: string, carry: boolean) => VIL_WALK[carry ? 'carry' : k === 'guard' ? 'guard' : k.startsWith('woman') ? 'fem' : 'man'];
export const FOLK_ACTS = [...new Set([...Object.values(FOLK_LOOK).flatMap(l => [l.act, l.re ?? FOLK_WAVE]), ...Object.values(VIL_ACT), ...Object.values(VIL_WALK).map(w => w[0]), ...Object.values(KID_ACT).map(w => w[0])])];
/** 반응이 끝나면 되돌아가는 시간표: 반응 길이에서 섞는 시간을 뺀 뒤 원래 동작으로 */
export const reactLen = (dur: number) => Math.max(.3, dur - FOLK_MIX);
