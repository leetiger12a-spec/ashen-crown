// 주인공 장비 색(2D 의 갑옷 색·무기 색 단계, 13 설계서 "갑옷 겉모습"): 모델 그림은 그대로 두고 그릴 때 색만 섞는다.
// 갑옷: 채도 낮은 곳(판금·은빛·회색)만 갑옷 색으로, 피부·머리·색 있는 천은 그대로. 오른손뼈에 가장 크게 묶인 정점(칼·손)은 갑옷 색에서 빼고
// 무기 색이 진한 무기(잿불·조류·불꽃검)일 때만 무기 색을 섞는다. 값은 블렌더로 기사·궁수 렌더해 맞춤(2026-12-12, 얼굴이 물들지 않는 선).
import * as THREE from 'three';

/** 섞는 정도·채도 경계(선형 색 공간). k: 최대 섞임, s0~s1: 이 채도 사이에서 갑옷 색이 빠짐, gain: 밝기 배율(sRGB 1.6 ≈ 선형 2.8) */
export const ARM_TINT = { k: .55, s0: .13, s1: .4, gain: 2.8 };
export const WEP_TINT = { k: .6, minSat: .35, gain: 2.6 };
/** 머리뼈에 가장 크게 묶인 정점(얼굴·머리카락)의 금속성을 이만큼 뺌: 변환 모델이 기사 얼굴을 금속(0.97)으로 칠해 놓아
 *  하늘빛(반구광)을 못 받아 얼굴이 어둡게 묻혔음(2026-12-12 사용자 "확대하면 얼굴이 안 나온다") */
export const HEAD_METAL_CUT = .9;

export interface HeroTint { arm: { value: THREE.Color }; armK: { value: number }; wep: { value: THREE.Color }; wepK: { value: number }; main: { value: THREE.Color }; mainK: { value: number } }

/** 색(#rrggbb)의 채도(0~1, sRGB 값 기준) */
export function satOf(hex: string): number {
  const c = new THREE.Color(hex), mx = Math.max(c.r, c.g, c.b), mn = Math.min(c.r, c.g, c.b);
  return mx > 0 ? (mx - mn) / mx : 0;
}
/** 지금 장비의 섞는 값: 갑옷이 없으면 0, 무기는 색이 진할 때만 */
export function tintVals(armCol?: string, wepCol?: string) {
  return { armK: armCol ? ARM_TINT.k : 0, wepK: wepCol && satOf(wepCol) >= WEP_TINT.minSat ? WEP_TINT.k : 0 };
}

/** 따로 넣은 머리 메시(230 마법사): 얼굴과 머리카락은 갑옷 색·강화 빛을 받지 않음 */
export const isHead = (o: THREE.Object3D) => o.name === 'head_0';
/** 주인공 재질에 장비 색 섞기를 붙임. 모든 재질이 같은 값(uniform)을 씀 */
/** headCut: 머리 금속성 빼기(주인공만, 몬스터 대역은 투구라 그대로) */
export function heroTint(o: THREE.Object3D, headCut = true): HeroTint {
  const U: HeroTint = { arm: { value: new THREE.Color(1, 1, 1) }, armK: { value: 0 }, wep: { value: new THREE.Color(1, 1, 1) }, wepK: { value: 0 }, main: { value: new THREE.Color(1, 1, 1) }, mainK: { value: 0 } };
  o.traverse(n => {
    const m = n as THREE.SkinnedMesh; if (!m.isMesh || m.userData.xr || isHead(m)) return;
    const bi = (k: string) => m.isSkinnedMesh ? m.skeleton.bones.findIndex(b => b.name.replace(/[._]/g, '') === k) : -1, hand = bi('handR'), head = headCut ? bi('head') : -1;
    const mt = m.material as THREE.MeshStandardMaterial; if (!mt.isMeshStandardMaterial) return;   // 강화 빛(가산 원통)은 빼고
    mt.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { uArm: U.arm, uArmK: U.armK, uWep: U.wep, uWepK: U.wepK, uMain: U.main, uMainK: U.mainK, uHand: { value: hand }, uHead: { value: head } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uHand; uniform float uHead;\nvarying float vBlade; varying float vHead;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
  vBlade = 0.0; vHead = 0.0;
  #ifdef USE_SKINNING
  { float w = skinWeight.x, j = skinIndex.x;
    if (skinWeight.y > w) { w = skinWeight.y; j = skinIndex.y; }
    if (skinWeight.z > w) { w = skinWeight.z; j = skinIndex.z; }
    if (skinWeight.w > w) { w = skinWeight.w; j = skinIndex.w; }
    vBlade = uHand >= 0.0 && abs(j - uHand) < 0.5 ? 1.0 : 0.0;
    vHead = uHead >= 0.0 && abs(j - uHead) < 0.5 ? 1.0 : 0.0; }
  #endif`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uArm; uniform float uArmK; uniform vec3 uWep; uniform float uWepK; uniform vec3 uMain; uniform float uMainK;\nvarying float vBlade; varying float vHead;')
        .replace('#include <map_fragment>', `#include <map_fragment>
  { vec3 c = diffuseColor.rgb; float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sat = (mx - mn) / max(mx, 1e-3), lum = dot(c, vec3(.299, .587, .114));
    // 엘프·마법사 옷감(v87): 초록·청록·보라 천(붉은 기가 가장 약한 곳 = 살·머리·가죽 아님)과 어두운 천은 겉감 색, 밝은 천은 안감 색
    float cl = max(smoothstep(.10, .28, (max(c.g, c.b) - c.r) / max(mx, 1e-3)), (1.0 - smoothstep(.02, .07, lum)) * (1.0 - smoothstep(.3, .5, sat))) * uMainK * (1.0 - vBlade) * (1.0 - .7 * vHead);
    vec3 dyed = uMain * clamp(lum * 9.0 + .12, 0.0, 1.25);
    c = mix(c, min(uArm * lum * ${ARM_TINT.gain.toFixed(2)}, vec3(1.0)), uArmK * (1.0 - smoothstep(${ARM_TINT.s0.toFixed(2)}, ${ARM_TINT.s1.toFixed(2)}, sat)) * (1.0 - vBlade));
    c = mix(c, dyed, cl);
    c = mix(c, min(uWep * lum * ${WEP_TINT.gain.toFixed(2)}, vec3(1.0)), uWepK * vBlade);
    diffuseColor.rgb = c; }`)
        .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
  metalnessFactor *= 1.0 - ${HEAD_METAL_CUT.toFixed(2)} * vHead;`);
    };
    mt.customProgramCacheKey = () => 'herotint'; mt.needsUpdate = true;
  });
  return U;
}
