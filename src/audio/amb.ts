// 80 지역 배경 효과음 표(소리 합성은 sound.ts). 구역 번호 순서(defs ZN): t 마을 · W 바람 · f 숲 · w 물 · F 불 · c 동굴(물방울·낮은 울림)
export const AMB = 'tWfWFcwwFFFWcWcwcWcWcwcWFfcWcWcWWWWWcfcfcWcWcWcWcccwccFcWcwcWwcWW';
export const AMB_NAMES: Record<string, string> = { t: '마을', W: '바람', f: '숲', w: '물', F: '불', c: '동굴' };
export const ambOf = (z: number) => AMB[z] || 'W';
