// 보스마다의 기운(그림 bossfx3d·bosswarn3d 와 소리 audio/sfx 가 함께 씀)
export type Aura = 'fire' | 'ice' | 'holy' | 'void' | 'star' | 'water' | 'root' | 'wind' | 'storm' | 'rock';
/** 보스 → 기운 */
export const AURA: Record<string, Aura> = {
  wyrm: 'fire', lich: 'void', queen: 'water', ignar: 'fire', halv: 'ice', aurel: 'holy', nyx: 'void', elion: 'star', orden: 'rock', velas: 'water', ashara: 'fire', riel: 'holy', solen: 'holy', seraph: 'holy',
  noera: 'star', iseren: 'root', kairen: 'rock', veyra: 'root', orwin: 'root', eil: 'wind', tesra: 'storm', urva: 'storm', arven: 'wind', hesrin: 'fire', zarveth: 'void', bazelas: 'ice', ordion: 'star',
  d3: 'water', d5: 'ice', d7: 'void', sgl: 'rock', tbo: 'holy',   // 지하던전 층 보스(balance DEPTH.boss 의 mk)
};
/** 등장 연출에서 터지는 때와 쓰러진 몸이 바닥에 닿는 때(초) */
export const BOSS_BEAT = { peak: .75, fall: 1.35 } as const;
