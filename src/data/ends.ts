// 엔딩과 그 보스. 도전 전장의 보스는 몸만 빌리므로 엔딩을 열지 않음(247)
export const END_BOSS = { end2: 'orden', end3: 'ashara', end4: 'solen', end5: 'noera', end6: 'kairen', end7: 'orwin', end8: 'arven' } as const;
export type EndKey = keyof typeof END_BOSS;
/** 전장에서 잘못 열린 엔딩: 사냥터에서 그 보스를 잡은 적(도감)이 없고 메인 퀘스트도 그 앞이면 아직 안 본 것으로 되돌림. 받은 것은 그대로 두고, 진짜로 잡으면 다시 열림 */
export function wrongEnds(p: Partial<Record<EndKey, number>> & { dex?: Record<string, number>; q?: { i: number } }, quests: readonly { k: string; t?: string }[]): EndKey[] {
  return (Object.keys(END_BOSS) as EndKey[]).filter(e => { const b = END_BOSS[e], at = quests.findIndex(q => q.k === 'kill' && q.t === b); return !!p[e] && !((p.dex?.[b] ?? 0) > 0) && at >= 0 && (p.q?.i ?? 0) <= at; });
}
