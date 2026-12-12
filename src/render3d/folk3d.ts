// 마을 사람 3D(2026-12-12, 3D v33, 승인자 위임): 세운 2D 그림 판 대신 기사 모델을 옷 색·키·손에 든 것으로 달리 입혀 세우고
// Mixamo 마을 동작(15-motion-handoff 10장)을 되풀이한다. 동작 JSON 은 기사 뼈로 구워 둔 것이라 옮기기(retarget) 없이 바로 씀.
// 전용 NPC 모델(ASSETS.md NPC 8, HF)이 오면 그 종은 이 표 대신 모델을 쓴다. 값만 있는 표라 시험(tests/unit/folk3d.test.ts)에서 바로 읽음.
import type { MobWep } from './mob3d';

export interface FolkLook {
  tint: number;   // 옷 색(기사 그림에 곱함)
  sc: number;     // 키 배율(1 = 기사 1.86m)
  w: MobWep;      // 손에 든 것(none = 빈손, 방패도 접음)
  act: string;    // 되풀이할 동작(public/lab/3d/motion/clips/<act>.json)
}
export const FOLK_LOOK: Record<string, FolkLook> = {
  smith: { tint: 0x8a6446, sc: 1.04, w: 'none', act: 'mx_npc_talk' },      // 대장장이: 가죽 앞치마 갈색
  keeper: { tint: 0x6e6a58, sc: 1, w: 'none', act: 'mx_npc_look' },        // 창고지기: 두리번
  guard: { tint: 0xb4b8c0, sc: 1.02, w: 'sword', act: 'mx_idle_1h' },      // 경비병: 강철, 칼·방패
  dwarf: { tint: 0x8a5a3a, sc: .78, w: 'none', act: 'mx_npc_think' },      // 광부: 작고 다부짐
  woman: { tint: 0xb07a86, sc: .93, w: 'none', act: 'mx_fem_idle' },       // 세린
  woman2: { tint: 0x8a9658, sc: .92, w: 'none', act: 'mx_farm_pick' },     // 농부 아내: 밭 옆에서 따기
  villager: { tint: 0x9a8a68, sc: .98, w: 'none', act: 'mx_npc_talk' },    // 마을 사람
  scholar: { tint: 0x4e5480, sc: .97, w: 'none', act: 'mx_npc_think' },    // 난민 학자: 푸른 옷
};
/** 이 거리(칸) 안이면 주인공 쪽으로 몸을 돌림, 멀면 처음 방향으로 */
export const FOLK_FACE = 4;
/** 이 거리(칸) 밖이면 숨기고 동작 계산도 멈춤 */
export const FOLK_FAR = 24;
export const FOLK_ACTS = [...new Set(Object.values(FOLK_LOOK).map(l => l.act))];
