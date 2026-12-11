// 실시간 3D 낮밤 계산(시험에서 바로 부를 수 있게 three 말고는 아무것도 안 불러옴)
import * as THREE from 'three';

/** 2D Scene.ambient 와 같은 낮밤 열쇠 색(0=새벽, .5 해질녘, .63~.88 밤) */
export const KEYS: [number, number][] = [[0, 0xffeedd], [.2, 0xffffff], [.45, 0xffffff], [.55, 0xffb080], [.63, 0x4a5890], [.88, 0x4a5890], [.96, 0xffc8a0], [1, 0xffeedd]];
/** 낮밤 단계(0~1)와 밤 정도(0~1) — 시험에서도 씀 */
export function dayPhase(time: number) {
  const ph = (time / 240) % 1, c = new THREE.Color(0xffffff);
  for (let i = 0; i < KEYS.length - 1; i++) if (ph >= KEYS[i][0] && ph <= KEYS[i + 1][0]) { c.setHex(KEYS[i][1]).lerp(new THREE.Color(KEYS[i + 1][1]), (ph - KEYS[i][0]) / (KEYS[i + 1][0] - KEYS[i][0])); break; }
  const night = ph > .55 && ph < .96 ? Math.min(1, (ph - .55) / .08, (.96 - ph) / .08) : 0;
  return { ph, c, night };
}
