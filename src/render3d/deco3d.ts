// 실시간 3D 장식(2단계): 지도 decos(풀 덤불·꽃·고사리·버섯·뼈·돌무더기·죽은 나무·용암 틈·물풀)를 종류별로 한 번에 그림.
// 모양은 고유한 낮은 다각형. 용암 틈은 불빛·불티, 일부 버섯은 밤에 빛남.
import * as THREE from 'three';
import { bandOf } from './bands.ts';
import { decos, hash } from '../world/map.ts';
import type { Src } from './light3d';
import type { Fx3D } from './fx3d';
import { slot, type StillId } from './assets3d.ts';

const merge = (parts: THREE.BufferGeometry[]) => {
  // 같은 속성(위치·법선·색)을 가진 조각들을 하나로(BufferGeometryUtils 없이)
  const P: number[] = [], N: number[] = [], C: number[] = [];
  for (const g0 of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0, p = g.getAttribute('position'), n = g.getAttribute('normal'), c = g.getAttribute('color');
    for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(c ? c.getX(i) : 1, c ? c.getY(i) : 1, c ? c.getZ(i) : 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
};
const paint = (g: THREE.BufferGeometry, hex: number) => { const c = new THREE.Color(hex), n = g.getAttribute('position').count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
/** 가는 잎 k장(아래 어둡고 끝 밝게) */
const blades = (k: number, h: number, lean: number, lo: number, hi: number) => {
  const P: number[] = [], C: number[] = [], a0 = new THREE.Color(lo), a1 = new THREE.Color(hi);
  for (let i = 0; i < k; i++) { const a = i * 6.28 / k + i * .7, dx = Math.cos(a) * .045, dz = Math.sin(a) * .045, tx = Math.cos(a + .6) * lean, tz = Math.sin(a + .6) * lean;
    P.push(-dx, 0, -dz, dx, 0, dz, tx, h * (.8 + (i % 3) * .15), tz); C.push(a0.r, a0.g, a0.b, a0.r, a0.g, a0.b, a1.r, a1.g, a1.b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
};

/** 종류 → 모양(위치 0 기준, 높이 m) */
export function shapes(): Record<string, THREE.BufferGeometry> {
  const flowerHeads = [0xe8d05a, 0xd86a8a, 0xb88ae0].map((c, i) => paint(new THREE.IcosahedronGeometry(.055, 0).translate(Math.cos(i * 2.1) * .1, .3, Math.sin(i * 2.1) * .1), c));
  const branch = (len: number, ry: number, rz: number, y: number) => paint(new THREE.CylinderGeometry(.025, .045, len, 5).translate(0, len / 2, 0).rotateZ(rz).rotateY(ry).translate(0, y, 0), 0x3a2e26);
  return {
    grass: blades(7, .42, .16, 0x3a5220, 0xa8c060),
    weed: blades(6, .5, .1, 0x2a4a30, 0x6a9a5a),
    fern: blades(9, .5, .32, 0x24401c, 0x5e8a3a),
    flower: merge([blades(5, .28, .1, 0x3a5220, 0x7aa048), ...flowerHeads]),
    mush: merge([paint(new THREE.CylinderGeometry(.04, .05, .18, 6).translate(0, .09, 0), 0xe8e0d0), paint(new THREE.SphereGeometry(.13, 8, 5, 0, 6.29, 0, 1.6).scale(1, .6, 1).translate(0, .17, 0), 0xffffff)]),
    bones: merge([paint(new THREE.CapsuleGeometry(.025, .32, 2, 5).rotateZ(1.5).translate(0, .03, 0), 0xd8d0c0), paint(new THREE.CapsuleGeometry(.02, .22, 2, 5).rotateZ(1.5).rotateY(1.1).translate(.05, .03, .06), 0xcfc6b4), paint(new THREE.SphereGeometry(.07, 7, 5).translate(-.18, .06, .02), 0xe0d8c8)]),
    rubble: merge([0, 1, 2].map(i => paint(new THREE.DodecahedronGeometry(.08 + i * .03, 0).translate(Math.cos(i * 2.3) * .14, .04 + i * .01, Math.sin(i * 2.3) * .14), [0x7a7468, 0x6a645a, 0x857e72][i]))),
    deadtree: merge([paint(new THREE.CylinderGeometry(.06, .12, 1.6, 6).translate(0, .8, 0), 0x3a2e26), branch(.6, 0, .9, 1.0), branch(.5, 2.1, .8, 1.25), branch(.45, 4.2, 1.0, .7)]),
    vent: paint(new THREE.CircleGeometry(.35, 10).rotateX(-Math.PI / 2).translate(0, .025, 0), 0xffffff),
  };
}
const TINT: Record<string, number> = { mush: 0xc8a070 };
const byBand = <T extends { y: number }>(L: T[]): T[][] => { const m = new Map<number, T[]>(); for (const d of L) { const b = bandOf(d.y), l = m.get(b); if (l) l.push(d); else m.set(b, [d]); } return [...m.values()]; };   // 띠마다 한 묶음
const HF = new Set(['mush', 'rubble', 'bones', 'deadtree']);

export class Deco3D {
  srcs: Src[] = [];
  private vents: { x: number; y: number }[] = []; private acc = 0;
  private glowMush: THREE.MeshStandardMaterial;

  constructor(sc: THREE.Scene) {
    const S = shapes(), by: Record<string, typeof decos> = {};
    for (const d of decos) (by[d.kind] ??= []).push(d);
    const base = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 });
    const lava = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x401008, emissive: 0xff5a1a, emissiveIntensity: 1.6, roughness: .8 });
    this.glowMush = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x6ad8ff, emissive: 0x40e0ff, emissiveIntensity: 0, roughness: .6 });
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
    for (const [kind, list] of Object.entries(by)) {
      const g = S[kind]; if (!g) continue;
      const groups: [typeof list, THREE.Material][] = kind === 'vent' ? [[list, lava]] : kind === 'mush' ? [[list.filter(d => d.v % 2 <= 1), base], [list.filter(d => d.v % 2 > 1), this.glowMush]] : [[list, base]];
      for (const [L0, mat] of groups) for (const L of byBand(L0)) {
        const im = new THREE.InstancedMesh(g, mat, L.length);
        L.forEach((d, i) => {
          const r = hash(Math.floor(d.x * 7), Math.floor(d.y * 7), 61), k = (kind === 'deadtree' ? .8 : .75) + r * .6;
          im.setMatrixAt(i, m4.compose(v.set(d.x, 0, d.y), q.setFromAxisAngle(up, r * 6.28 + d.v), s.set(k, k * (.8 + hash(Math.floor(d.x * 5), 1, 62) * .4), k)));
          if (TINT[kind] && mat === base) im.setColorAt(i, c.setHex(TINT[kind]).lerp(new THREE.Color(0xa04030), (d.v % 1) * .6));
        });
        im.castShadow = kind === 'deadtree'; im.receiveShadow = kind !== 'vent';
        // HF 변환 대상(버섯·돌무더기·뼈·죽은 나무)은 모델 자리로: 모델이 오면 바꿔 끼움. 땅 덮개·용암 틈은 코드 고정(docs/ASSETS.md)
        if (HF.has(kind)) { const ms = L.map((_, i) => { const m = new THREE.Matrix4(); im.getMatrixAt(i, m); return m; }); slot(sc, `deco_${kind}` as StillId, ms, g => g.add(im), im.castShadow); } else { im.userData.band = bandOf(L[0].y); sc.add(im); }
      }
    }
    for (const d of by.vent ?? []) { this.vents.push({ x: d.x, y: d.y }); this.srcs.push({ x: d.x, y: d.y, h: .6, c: 0xff5a1a, r: 5, a: .8, night: false, flick: 1 }); }
    for (const d of by.mush ?? []) if (d.v % 2 > 1) this.srcs.push({ x: d.x, y: d.y, h: .5, c: 0x40e0ff, r: 3.5, a: .5, night: true, flick: 0 });
  }

  update(dt: number, time: number, night: number, fx: Fx3D, px: number, py: number) {
    this.glowMush.emissiveIntensity = .2 + night * 1.4;
    this.acc += dt; if (this.acc < .08) return; this.acc = 0;
    for (const v of this.vents) if (Math.abs(v.x - px) < 14 && Math.abs(v.y - py) < 14 && bandOf(v.y) === bandOf(py) && hash(Math.floor(time * 12), Math.floor(v.x * 3), 9) < .5)
      fx.emit(v.x, v.y, .1, { c: hash(Math.floor(time * 30), Math.floor(v.y), 4) < .5 ? 0xff7a2a : 0xffc060, spd: 14, up: 60, life: .9, size: .12, spark: true, spread: 12 });
  }
}
