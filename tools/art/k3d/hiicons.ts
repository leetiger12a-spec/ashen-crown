// 208 Lv 300~600 장비 가방 그림: 게임 속 3D 모양(검·지팡이·활·갑옷)을 그대로 그리고, 반지·목걸이는 여기서 지음. 투명 그림을 out/<이름>.png 로 저장 → tools/art/k3d/hiicons.py 가 배경을 깔아 icons·loot 로 넣음
import * as THREE from 'three';
import { mkdirSync, writeFileSync } from 'node:fs';
import { peek, png, type Shot } from './peek.ts';
import { SWORDS, swordGeoOf } from '../../../src/render3d/sword3d.ts';
import { bossBow, bossStaff, Kit } from '../../../src/render3d/stick3d.ts';
import { armorGeo, ARMORS } from '../../../src/render3d/armor3d.ts';

const OUT = process.argv[2] || '/tmp/hiicons', IDS = ['crm', 'gla', 'pht', 'drd', 'drc', 'phx', 'csm', 'aeo', 'imm'], ONLY = (process.env.ONLY || '').split(',').filter(Boolean), N = 256; mkdirSync(OUT, { recursive: true });
type M3 = readonly [number, number, number, ...number[]];
const mesh = (g: THREE.BufferGeometry, m: M3 | null, c?: number) => { const n = g.attributes.position.count, C = new Float32Array(n * 3), M = new Float32Array(n * 4), q = new THREE.Color(c ?? m![0]); for (let i = 0; i < n; i++) { C.set([q.r, q.g, q.b], i * 3); M.set([m?.[1] ?? 0, m?.[2] ?? .5, m ? 0 : 8, 0], i * 4); } g.setAttribute('aC', new THREE.BufferAttribute(C, 3)); g.setAttribute('aM', new THREE.BufferAttribute(M, 4)); return new THREE.Mesh(g); };
const save = (n: string, o: THREE.Object3D[], s: Omit<Shot, 'w' | 'h' | 'bg'>) => writeFileSync(`${OUT}/${n}.png`, png(peek(o, { w: N, h: N, ss: 2, bg: null, ...s }), N, N));
/** 불길 판(투명 그림이 입혀지는 넓은 판)은 빼고 */
const solid = (g: THREE.BufferGeometry) => { const K = g.attributes.aM, I = Array.from(g.index!.array), o: number[] = []; for (let i = 0; i < I.length; i += 3) if (Math.round(K.getZ(I[i])) !== 10) o.push(I[i], I[i + 1], I[i + 2]); const q = g.clone(); q.setIndex(o); return q; };
const chop = (g: THREE.BufferGeometry) => { const P = g.attributes.position, I = Array.from(g.index!.array), o: number[] = []; for (let i = 0; i < I.length; i += 3) { const j = [0, 1, 2].map(e => I[i + e]), y = Math.min(...j.map(e => P.getY(e))), t = Math.max(...j.map(e => P.getY(e))), z = P.getZ(I[i]), x = Math.abs(P.getX(I[i])); if (y > .8 && (t < 1.76 || x > .17 && t < 1.95) && (z > -.16 || y > 1.3)) o.push(I[i], I[i + 1], I[i + 2]); } const q = g.clone(); q.setIndex(o); return q; };
const { mergeGeometries } = await import('three/examples/jsm/utils/BufferGeometryUtils.js');
const PI = Math.PI;
IDS.forEach((k, t) => {
  if (ONLY.length && !ONLY.includes(k)) return;   // ONLY=aeo 새 단계만
  const S = SWORDS[k + 'b'], A = ARMORS[k + 'a'], st = bossStaff(k + 'b', -.4, .55), bw = bossBow(k + 'b', 1.4);
  save(k + 'b', [new THREE.Mesh(solid(swordGeoOf(1, 1, k + 'b')))], { dir: [.15, .1, 1], at: [0, .45, 0], tall: 1.02, roll: -.72 });
  save('staff_' + k + 'b', [mesh(st.shaft, st.shaftM as M3), mesh(st.trim, st.trimM as M3), mesh(st.gem, null, S.c)], { dir: [.2, .1, 1], at: [.02, .42, 0], tall: .82, roll: .6 });
  save('bow_' + k + 'b', [mesh(bw.limb, bw.limbM as M3), mesh(bw.trim, bw.trimM as M3), mesh(bw.gem, null, S.c)], { dir: [.1, .1, 1], at: [.07, 0, 0], tall: 1.16, roll: .6 });
  save(k + 'a', [new THREE.Mesh(chop(armorGeo(k + 'a')))], { dir: [.3, .08, 1], at: [0, 1.32, 0], tall: 1.2 });
  const rg = new Kit(), nk = new Kit(), m: M3 = [A.t, .8, .25], R = .3;   // 반지: 굵은 고리와 단계마다 다른 거미발·보석 / 목걸이: 줄과 단계마다 다른 테
  for (let i = 0; i < 3; i++) rg.hoop([0, 0, (i - 1) * .045], R - .01 * Math.abs(i - 1), .05, false); const n = 3 + t; for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + .4; rg.spike([[Math.cos(a) * .1, R + .02, Math.sin(a) * .1], [Math.cos(a) * (.17 + .008 * t), R + .1, Math.sin(a) * (.17 + .008 * t)], [Math.cos(a) * .1, R + .24, Math.sin(a) * .1]], .028); }
  if (t % 2) rg.oct([0, R + .15, 0], .13, 1.25); else rg.ball([0, R + .14, 0], .125, true, 1.05); for (const s of [1, -1]) { rg.oct([s * R * .8, R * .62, .06], .045, 1.3); if (t > 2) rg.spike([[s * .2, R * .95, 0], [s * .34, R * 1.1, 0], [s * (.42 + .02 * t), R * 1.42, 0]], .035); }
  save(k + 'r', [mesh(mergeGeometries(rg.t)!, m), mesh(mergeGeometries(rg.g)!, null, S.c)], { dir: [.35, .38, 1], at: [0, .1, 0], tall: 1.12 });
  for (const s of [1, -1]) for (let i = 0; i < 13; i++) { const u = i / 12; nk.hoop([s * (.04 + .34 * Math.sin(u * 1.5)), .14 + .62 * u, 0], .03, .011, false, i % 2 === 0, 10); } nk.hoop([0, .13, 0], .035, .014, false); const P = 4 + t; nk.hoop([0, -.16, 0], .22, .03, false); if (t > 1) nk.hoop([0, -.16, 0], .285, .014, false);
  for (let i = 0; i < P; i++) { const a = i / P * PI * 2 + PI / 2, L = i % 2 && t > 2 ? .07 : .13 + .008 * t; nk.spike([[Math.cos(a) * .22, -.16 + Math.sin(a) * .22, 0], [Math.cos(a) * (.24 + L), -.16 + Math.sin(a) * (.24 + L), 0]], .034, i % 2 === 1 && t > 3, 6); } if (t % 2) nk.ball([0, -.16, .02], .15, true, 1, .6); else nk.oct([0, -.16, .03], .15, 1.25);
  save(k + 'n', [mesh(mergeGeometries(nk.t)!, m), mesh(mergeGeometries(nk.g)!, null, S.c)], { dir: [.12, .1, 1], at: [0, .1, 0], tall: 1.24 });
});
