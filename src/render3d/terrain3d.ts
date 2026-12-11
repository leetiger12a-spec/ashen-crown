// 실시간 3D 땅(2단계): 지도 한 장을 꼭짓점 공유 격자로 만들고, 칸마다 바닥 그림(풀·모래길·흙·물)을 섞어 칠함.
// 꼭짓점이 이웃 칸 4개의 평균을 가지므로 칸 경계가 부드럽게 번짐(네모 타일 티가 안 남). 물은 살짝 낮고 무늬가 흐름.
import * as THREE from 'three';
import { map, W, H, Tl } from '../world/map';
import { vertexMix } from './terrainmix.ts';

const GT = import.meta.glob('../assets/ground/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

export async function buildTerrain(sc: THREE.Scene) {
  const NV = (W + 1) * (H + 1), pos = new Float32Array(NV * 3), col = new Float32Array(NV * 3), spl = new Float32Array(NV * 4);
  for (let gy = 0; gy <= H; gy++) for (let gx = 0; gx <= W; gx++) {
    const i = gy * (W + 1) + gx, { w, col: c, h } = vertexMix(gx, gy);
    pos.set([gx, h, gy], i * 3); col.set([c.r, c.g, c.b], i * 3); spl.set([w[0], w[1], w[2], w[3]], i * 4);
  }
  const idx: number[] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (map[y * W + x] === Tl.VD) continue;
    const a = y * (W + 1) + x, b = a + 1, c = a + W + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('splat', new THREE.BufferAttribute(spl, 4));
  g.setIndex(idx); g.computeVertexNormals();
  const tl = new THREE.TextureLoader(), load = async (k: string) => {
    const u = GT[`../assets/ground/${k}.webp`]; const t = u ? await tl.loadAsync(u).catch(() => null) : null;
    const tx = t ?? new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; tx.needsUpdate = true; return tx;
  };
  const [tG, tS, tD, tW] = await Promise.all(['grass', 'sand', 'dirt', 'water'].map(load));
  const U = { tG: { value: tG }, tS: { value: tS }, tD: { value: tD }, tW: { value: tW }, uT: { value: 0 } };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 splat; varying vec4 vSp; varying vec2 vWp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSp = splat; vWp = position.xz;');
    // 회색 그림(모래·흙)은 평균 밝기로 나눠 무늬만 쓰고 색은 칸 색으로, 풀은 그림 색 그대로 + 칸 색으로 어둡기만
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tG; uniform sampler2D tS; uniform sampler2D tD; uniform sampler2D tW; uniform float uT; varying vec4 vSp; varying vec2 vWp;')
      .replace('#include <map_fragment>', `
        vec2 q = vWp * .25;
        vec3 gG = texture2D(tG, q).rgb * 1.9;
        vec3 gS = texture2D(tS, q * .8).rgb / .32;
        vec3 gD = texture2D(tD, q * .7).rgb / .28;
        vec3 gW = (texture2D(tW, q * .6 + vec2(uT * .02, uT * .013)).rgb + texture2D(tW, q * .45 - vec2(uT * .015, -uT * .01)).rgb) / vec3(.52, .58, .8);
        float rest = max(0., 1. - vSp.x - vSp.y - vSp.z - vSp.w);
        diffuseColor.rgb *= gG * vSp.x + gS * vSp.y + gD * vSp.z + gW * vSp.w + vec3(rest);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .2, vSp.w);');
  };
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; sc.add(m);
  return { mesh: m, tick: (t: number) => { U.uT.value = t; } };
}
