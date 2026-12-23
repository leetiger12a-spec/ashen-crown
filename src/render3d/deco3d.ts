// 실시간 3D 장식(2단계): 지도 decos(풀 덤불·꽃·고사리·버섯·뼈·돌무더기·죽은 나무·용암 틈·물풀)를 종류별로 한 번에 그림.
// 모양은 decogeo3d(3D v112: 하나씩 빚은 정밀한 모양), 플레이어 둘레 DECO_R 안의 것만 그림. 용암 틈은 불빛·불티, 일부 버섯은 밤에 빛남.
import { SNOW, SNOWY, grassHue } from './zonelook.ts';
import * as THREE from 'three';
import { bandOf } from './bands.ts';
import { decos, hash, map, Tl, W, zoneAt } from '../world/map.ts';
import { origWater } from './envmap.ts';
import type { Src } from './light3d';
import type { Fx3D } from './fx3d';
import { slot, type StillId } from './assets3d.ts';
import { Near3D } from './near3d.ts';
import { gemSkin, themeDecos, themeGeos } from './themedeco.ts';
import { decoGeos } from './decogeo3d.ts';
import { chain, NOISE, VOR, CARVE } from './see3d.ts';

/** 종류 → 모양(위치 0 기준, 높이 m): decogeo3d */
export const shapes = decoGeos;
/** 장식 재질(3D v112): 잎은 바람에 흔들리고 뒷면도 같은 밝기, 나무껍질은 세로 결, 용암 틈은 굳은 껍질 사이로 빛 */
const uT = { value: 0 };
export function decoSkin(m: THREE.MeshStandardMaterial) {
  chain(m, 'deco', s => {
    s.uniforms.uT = uT; s.uniforms.uSnow = SNOW;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aK; varying vec2 vK; varying vec3 vO; varying vec3 vSd; uniform float uT;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vK = aK; vO = position; vSd = vec3(0.);
  #ifdef USE_INSTANCING
  vSd = instanceMatrix[3].xyz; if (aK.y < .5) { float w = sin(uT * 1.7 + vSd.x * .55 + vSd.z * .4), f = sin(uT * 5.3 + vSd.x * 3. + position.x * 14.); transformed.xz += aK.x * vec2(.2 * w + .05 * f + .06, .12 * w + .04 * f); }
  #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vK; varying vec3 vO; varying vec3 vSd; uniform float uT; uniform float uSnow; float gH, kGl; vec2 gD;' + NOISE + VOR)
      .replace('#include <color_fragment>', `#include <color_fragment>
  { gH = 0.; kGl = 0.; float px = length(fwidth(vO)), fm = 1. - smoothstep(.004, .016, px), k = floor(vK.y + .5);
    if (k < .5) diffuseColor.rgb *= .8 + .45 * n3(vO * 9. + vSd);
    else if (k < 1.5) { vec3 q = vec3(atan(vO.x, vO.z) * 2.2 + vO.y * .8, vO.y * 2.6, 1.); float b = n3(vO * vec3(70., 9., 70.) + vSd) * .6 + n3(vO * vec3(24., 5., 24.)) * .4; diffuseColor.rgb *= .45 + 1.1 * b; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .15, .07), smoothstep(.55, .72, n3(vO * 5. + vSd * 3.)) * smoothstep(1.1, .1, vO.y) * .6); gH = b * .012 * fm; }
    else if (k < 2.5) { float g = n3(vO * 60.) ; diffuseColor.rgb *= .75 + .3 * n3(vO * 16. + vSd) + .2 * g; gH = g * .0016 * fm; }
    else if (k > 3.5) { float a = n3(vO * 26. + vSd * 3.), g = n3(vO * 120.), c = abs(n3(vO * 17. + vSd + 9.) - .5); diffuseColor.rgb *= .62 + .5 * a + .3 * g; diffuseColor.rgb *= .55 + .45 * smoothstep(.0, .035, c); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34, .33, .25), smoothstep(.66, .78, n3(vO * 34. + vSd)) * .5); gH = (g * .0022 + smoothstep(.0, .04, c) * .003) * fm; }
    else { vec3 w = vO + vSd; float r = vK.x, a = n3(w * 5.); vec2 c = vor(vec3(w.x * 6.5, .5, w.z * 6.5) + (a - .5) * 1.3); float e = c.y - c.x, edge = r + (a - .5) * .5 + (n3(w * 17.) - .5) * .22; if (edge > .93) discard;
      float pool = smoothstep(.46, .3, r + (n3(w * 7. + 3.) - .5) * .3), crack = (1. - smoothstep(.02, .17, e)) * smoothstep(.95, .35, r), flow = n3(vec3(w.x * 7. + uT * .12, uT * .17, w.z * 7. - uT * .09)), skin = smoothstep(.5, .68, n3(vec3(w.x * 13. + uT * .1, uT * .06, w.z * 13.)));
      kGl = max(pool * (.55 + .75 * flow) * (1. - .8 * skin), crack * (.45 + .4 * flow)); diffuseColor.rgb = vec3(.052, .042, .038) * (.55 + a * .9 + .5 * n3(w * 40.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .1, .09), smoothstep(.6, .9, r) * .6); gH = (smoothstep(.0, .3, e) * .014 + n3(w * 30.) * .006) * (1. - pool) * fm; }
    if (k > 3.5 || k > 1.5 && k < 2.5) ${SNOWY('(vO + vSd)')} }`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  if (vK.y < .5) normal = normalize(vNormal);')
      .replace('#include <normal_fragment_maps>', '  gD = vec2(dFdx(gH), dFdy(gH));\n' + CARVE)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += kGl * mix(vec3(1.1, .1, .008), vec3(2.6, 1.05, .22), smoothstep(.45, 1.1, kGl));');
  });
  return m;
}
/** 있는 모양에 색만 곱해 쓰는 지역 소품: 마른 풀, 탄 나무 */
const MUL: Record<string, [number, number, number]> = { straw: [1.7, 1.2, .9], char: [.32, .28, .27] };
const TINT: Record<string, number> = { mush: 0xc8a070 };
const byBand = <T extends { y: number }>(L: T[]): T[][] => { const m = new Map<number, T[]>(); for (const d of L) { const b = bandOf(d.y), l = m.get(b); if (l) l.push(d); else m.set(b, [d]); } return [...m.values()]; };   // 띠마다 한 묶음
const HF = new Set(['mush', 'rubble', 'bones', 'deadtree']);

/** 다리 위(물을 건너는 길)에는 풀이 나지 않음 */
export const onLand = (d: { x: number; y: number }) => { const x = Math.floor(d.x), y = Math.floor(d.y); return map[y * W + x] !== Tl.PA || !origWater(x, y); };
/** 장식을 그리는 거리(m) */
export const DECO_R = 24;

export class Deco3D {
  srcs: Src[] = [];
  private vents: { x: number; y: number }[] = []; private acc = 0;
  private glowMush: THREE.MeshStandardMaterial;
  near = new Near3D(DECO_R);

  constructor(sc: THREE.Scene) {
    const S0 = shapes(), S: Record<string, THREE.BufferGeometry> = { ...S0, ...themeGeos(), straw: S0.grass, char: S0.deadtree }, by: Record<string, { kind: string; x: number; y: number; v: number }[]> = {};
    for (const d of [...decos.filter(onLand), ...themeDecos()]) (by[d.kind] ??= []).push(d);
    const gem: Record<string, THREE.Material> = { ice: gemSkin(0x9cc4dc, 0x24485e, .1), void: gemSkin(0x8a58d0, 0x1a0c34, .55), star: gemSkin(0x7ca4e8, 0x14285c, .6), glass: gemSkin(0xcfe4d0, 0x6c8c78, .2) };
    const base = decoSkin(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 }));
    const lava = decoSkin(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 }));
    this.glowMush = decoSkin(new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x6ad8ff, emissive: 0x40e0ff, emissiveIntensity: 0, roughness: .6 }));
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
    for (const [kind, list] of Object.entries(by)) {
      const g = S[kind]; if (!g) continue;
      const groups: [typeof list, THREE.Material][] = kind === 'vent' ? [[list, lava]] : kind === 'mush' ? [[list.filter(d => d.v % 2 <= 1), base], [list.filter(d => d.v % 2 > 1), this.glowMush]] : [[list, gem[kind] ?? base]];
      for (const [L0, mat] of groups) for (const L of byBand(L0)) {
        const im = new THREE.InstancedMesh(g, mat, L.length);
        L.forEach((d, i) => {
          const r = hash(Math.floor(d.x * 7), Math.floor(d.y * 7), 61), k = (kind === 'deadtree' || kind === 'char' ? .8 : gem[kind] ? .5 : .75) + r * .6;
          im.setMatrixAt(i, m4.compose(v.set(d.x, 0, d.y), q.setFromAxisAngle(up, r * 6.28 + d.v), s.set(k, k * (.8 + hash(Math.floor(d.x * 5), 1, 62) * .4), k)));
          if (kind === 'grass' || kind === 'fern') im.setColorAt(i, grassHue(zoneAt(Math.floor(d.x), Math.floor(d.y)), c));
          if (MUL[kind]) im.setColorAt(i, c.setRGB(...MUL[kind]));
          if (TINT[kind] && mat === base) im.setColorAt(i, c.setHex(TINT[kind]).lerp(new THREE.Color(0xa04030), (d.v % 1) * .6));
        });
        this.near.add(kind, im, L.length);
        im.userData.band = bandOf(L[0].y); im.castShadow = kind === 'deadtree' || kind === 'char' || kind in gem; im.receiveShadow = kind !== 'vent';
        // HF 변환 대상(버섯·돌무더기·뼈·죽은 나무)은 모델 자리로: 모델이 오면 바꿔 끼움. 땅 덮개·용암 틈은 코드 고정(docs/ASSETS.md)
        if (HF.has(kind)) { const ms = L.map((_, i) => { const m = new THREE.Matrix4(); im.getMatrixAt(i, m); return m; }); slot(sc, `deco_${kind}` as StillId, ms, g => g.add(im), im.castShadow); } else sc.add(im);
      }
    }
    for (const d of by.vent ?? []) { this.vents.push({ x: d.x, y: d.y }); this.srcs.push({ x: d.x, y: d.y, h: .6, c: 0xff5a1a, r: 5, a: .8, night: false, flick: 1 }); }
    for (const [k, c0] of [['void', 0x9a50ff], ['star', 0x70a0ff]] as const) for (const d of by[k] ?? []) if (d.v > 5) this.srcs.push({ x: d.x, y: d.y, h: .7, c: c0, r: 4, a: .38, night: false, flick: 0 });
    for (const d of by.mush ?? []) if (d.v % 2 > 1) this.srcs.push({ x: d.x, y: d.y, h: .5, c: 0x40e0ff, r: 3.5, a: .5, night: true, flick: 0 });
  }

  update(dt: number, time: number, night: number, fx: Fx3D, px: number, py: number) {
    this.glowMush.emissiveIntensity = .2 + night * 1.4; uT.value = time; this.near.update(px, py);
    this.acc += dt; if (this.acc < .08) return; this.acc = 0;
    for (const v of this.vents) if (Math.abs(v.x - px) < 14 && Math.abs(v.y - py) < 14 && bandOf(v.y) === bandOf(py) && hash(Math.floor(time * 12), Math.floor(v.x * 3), 9) < .5)
      fx.emit(v.x, v.y, .1, { c: hash(Math.floor(time * 30), Math.floor(v.y), 4) < .5 ? 0xff7a2a : 0xffc060, spd: 14, up: 60, life: .9, size: .12, spark: true, spread: 12 });
  }
}
