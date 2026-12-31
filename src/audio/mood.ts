// 배경음 곡표(96-음악): 구역 → 곡. 곡은 실제 악기 녹음으로 미리 연주해 둔 mp3 (악보 tools/audio/songs.py, 연주기 orch.py)
/** 곡 길이(초). orch.py 가 낸 값 그대로: 이 길이마다 처음으로 이어 붙임 */
export const LEN = { town: 62.3077, field: 86.4, forest: 108, dungeon: 96, fire: 73.8462, sea: 77.1429, snow: 105, storm: 71.1111, holy: 98.8235, sky: 102.8571, ash: 98.8235, boss: 76.5217 } as const;
export type Track = keyof typeof LEN;
/** 전투 겹(북·짧은 현)이 따로 있는 곡 */
export const HAS_WAR = (t: Track) => t !== 'town' && t !== 'boss';
/** 구역 번호 순서(defs ZN)대로 [곡, 빠르기]. 같은 곡을 다시 쓰는 곳은 조금 낮거나 높게 틀어 느낌을 바꿈 */
const Z: [Track, number][] = [
  ['town', 1], ['field', 1], ['forest', 1], ['dungeon', 1], ['fire', 1], ['dungeon', .944], ['sea', 1], ['sea', .944], ['fire', 1.059], ['fire', .944],
  ['dungeon', 1.059], ['snow', 1], ['snow', .944], ['storm', 1], ['storm', .944], ['ash', .944], ['dungeon', .891], ['holy', 1], ['holy', .944], ['ash', 1],
  ['dungeon', 1.059], ['sea', 1.059], ['snow', .944], ['storm', 1.059], ['fire', 1], ['sky', 1], ['holy', 1.059], ['field', .944], ['sky', .944], ['sky', 1.059],
  ['holy', .944], ['snow', 1.059], ['holy', 1.059], ['sky', 1], ['sea', 1], ['ash', 1], ['dungeon', 1], ['forest', .944], ['dungeon', .944], ['forest', 1.059],
  ['holy', 1], ['field', 1.059], ['sky', 1], ['storm', 1], ['storm', .944], ['storm', 1.059], ['fire', .944], ['field', 1], ['sky', 1.059],
  ['dungeon', .891], ['dungeon', 1], ['sea', .891], ['forest', .891], ['snow', .891], ['fire', .891], ['holy', .891], ['storm', .891], ['dungeon', .944], ['field', .891], ['holy', .944], ['dungeon', 1], ['snow', 1], ['holy', 1.059], ['ash', 1.059], ['dungeon', 1.059]];
export const trackOf = (z: number, boss = false): [Track, number] => boss ? ['boss', 1] : Z[z] || Z[Z.length - 1];
export const TRACKS = Object.keys(LEN) as Track[];
