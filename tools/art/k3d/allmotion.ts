// 모든 3D 캐릭터 동작 점검(브라우저 없이): 게임이 실제로 입히는 묶음 그대로(mx3d.ts retarget·손에 든 것) 움직여 수치 + 그림표를 만든다.
// 사용: node tools/art/k3d/allmotion.ts <출력 폴더> <모델:묶음,...>   예) knight:1h,2h  dknight:zom,mut,axe,mag,1h,2h,old
// 수치: 배속(게임 3.5m/초에 필요한 걷기 재생 배율) · 미끄럼(디딘 발의 남는 속도, 걷는 속도 대비 %) · 이음(도는 동작 끝→처음 관절 최대 각도) · 튐(한 칸 1/30초 관절 최대 회전)
//       바닥(동작 동안 몸 최저점의 가장 낮음/가장 높음, cm) · 늘어남(면 모서리 길이 99.9% 배율) · 팔꿈치/무릎 반대 꺾임은 그림으로 확인
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { clipOf, retarget, MX_SET, weaponGeo, emptyHandGeo, heldBlade, bowRig, type BladeKind } from '../../../src/render3d/mx3d.ts';
import { MOB_SETS } from '../../../src/render3d/mob3d.ts';
import { upright } from '../../../src/render3d/upright.ts';
(globalThis as { ProgressEvent?: unknown }).ProgressEvent ??= class extends Event { constructor(t: string, o: object) { super(t); Object.assign(this, o); } };
const [out, spec] = process.argv.slice(2), [id, setStr] = spec.split(':'), DIR = 'public/lab/3d/motion/clips/';
async function load(f: string) {
  const b = readFileSync(f), l = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + l).toString()), bin = b.subarray(20 + l + 8);
  delete j.images; delete j.textures; delete j.samplers; delete j.extensionsUsed; delete j.extensionsRequired; j.buffers = [{ byteLength: bin.length, uri: 'data:application/octet-stream;base64,' + bin.toString('base64') }];
  for (const m of j.materials ?? []) { delete m.pbrMetallicRoughness?.baseColorTexture; delete m.pbrMetallicRoughness?.metallicRoughnessTexture; delete m.normalTexture; delete m.emissiveTexture; delete m.occlusionTexture; }
  const g = await new GLTFLoader().parseAsync(JSON.stringify(j), ''); upright(g.scene); g.scene.updateMatrixWorld(true); return g;
}
const KN = await load('public/lab/3d/knight_lo.glb'), G = id === 'knight' ? KN : await load(`public/lab/3d/${id}_lo.glb`);
const skin = (o: THREE.Object3D) => { let s: THREE.SkinnedMesh | null = null; o.traverse(n => { const m = n as THREE.SkinnedMesh; if (m.isSkinnedMesh && (!s || m.geometry.attributes.position.count > s.geometry.attributes.position.count)) s = m; }); return s! as THREE.SkinnedMesh; };
const W = 170, H = 190, SC = 78, TS = [0, .17, .34, .5, .67, .84, 1];
for (const set of setStr.split(',')) {
  const L: Record<string, string> = set === 'old' ? { idle: 'idle', walk: 'walk', atk: 'atk', hit: 'hit', die: 'die', cast: 'cast' } : id === 'dknight' || set === 'mag' ? { ...(MOB_SETS as any)[set], ...(set === 'mag' && id !== 'dknight' ? { hit: 'mx_mag_hit' } : {}) } : (MX_SET as any)[set];
  const acts = Object.keys(L).filter(k => set !== 'old' || G.animations.some(c => c.name === k)), img = new Uint8Array(W * TS.length * 2 * H * acts.length * 3).fill(34), IW = W * TS.length * 2;
  acts.forEach((act, row) => {
    const src = set === 'old' ? G.animations.find(c => c.name === L[act])! : clipOf(JSON.parse(readFileSync(DIR + L[act] + '.json', 'utf8')));
    const clip = set === 'old' || id === 'knight' ? src : retarget(src, KN.scene, G.scene), o = SkeletonUtils.clone(G.scene), m = skin(o);
    if (id === 'knight' && set !== 'old') m.geometry = weaponGeo(m, (set === '2h' ? 'great' : 'sword') as BladeKind);
    if ((id === 'archer' || id === 'lord') && set !== 'old') {
      m.geometry = emptyHandGeo(m);
      if (set === 'bow') { const c = retarget(clipOf(JSON.parse(readFileSync(DIR + MX_SET.bow.atk + '.json', 'utf8'))), KN.scene, G.scene); o.getObjectByName('handL')!.add(bowRig(G.scene, c, (((c.userData.contact as number) ?? .71) - .04) * c.duration).g); }
      else o.getObjectByName('handR')!.add(heldBlade(KN.scene, G.scene, set === '2h' ? 'great' : 'sword').o);
    }
    const mx = new THREE.AnimationMixer(o), a = mx.clipAction(clip).play(); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true;
    const pose = (t: number) => { a.reset().play(); a.time = Math.min(t, clip.duration - 1e-4); mx.update(0); o.updateMatrixWorld(true); };
    const N = Math.max(8, Math.round(clip.duration * 30)), B = m.skeleton.bones, P = m.geometry.attributes.position, ix = m.geometry.index!, v = new THREE.Vector3(), Q: THREE.Quaternion[][] = [], foot: [number, number, number][][] = [[], []], lows: number[] = [];
    const fb = ['footL', 'footR'].map(n => o.getObjectByName(n)), base = (i: number) => new THREE.Vector3().fromBufferAttribute(P, i);
    const rest: number[] = []; const es: [number, number][] = []; for (let i = 0; i < ix.count; i += 30) { es.push([ix.getX(i), ix.getX(i + 1)]); rest.push(base(ix.getX(i)).distanceTo(base(ix.getX(i + 1)))); }
    const sk0 = skin(G.scene), sclRef = new THREE.Vector3(); sk0.getWorldScale(sclRef); let str = 0;
    for (let i = 0; i <= N; i++) {
      pose(clip.duration * i / N); Q.push(B.map(b => b.quaternion.clone())); fb.forEach((f, k) => { f?.getWorldPosition(v); foot[k].push([v.x, v.y, v.z]); });
      if (i % 3 === 0 || i === N) { let lo = 9; for (let k = 0; k < P.count; k += 3) { m.getVertexPosition(k, v); m.localToWorld(v); lo = Math.min(lo, v.y); } lows.push(lo);
        const r = es.map(([x, y], q) => rest[q] < .004 ? 0 : m.localToWorld(m.getVertexPosition(x, new THREE.Vector3())).distanceTo(m.localToWorld(m.getVertexPosition(y, new THREE.Vector3()))) / rest[q]).sort((x, y) => x - y); str = Math.max(str, r[Math.floor(r.length * .999)]); }
    }
    const deg = (x: THREE.Quaternion, y: THREE.Quaternion) => x.angleTo(y) * 180 / Math.PI, big = (x: number, y: number): [number, string] => { let b = 0, n = ''; B.forEach((bn, k) => { const d = deg(Q[x][k], Q[y][k]); if (d > b) { b = d; n = bn.name; } }); return [b, n]; };
    let pop: [number, string, number] = [0, '', 0]; for (let i = 1; i <= N; i++) { const [d, n] = big(i - 1, i); if (d > pop[0]) pop = [d, n, i / N]; }
    const seam = big(N, 0), loop = act === 'idle' || act === 'walk' || act === 'run', dt = clip.duration / N; let s = `${id}/${set}/${act} ${L[act]} ${clip.duration.toFixed(2)}초`;
    if (act === 'walk' || act === 'run') {
      const vs: number[] = [], vx: number[] = []; for (const f of foot) { const lo = Math.min(...f.map(p => p[1])); for (let i = 1; i < f.length - 1; i++) if (f[i][1] < lo + .03) { vs.push(-(f[i + 1][2] - f[i - 1][2]) / (2 * dt)); vx.push(Math.abs(f[i + 1][0] - f[i - 1][0]) / (2 * dt)); } }
      vs.sort((x, y) => x - y); const sp = vs[vs.length >> 1] || 0, res = vs.map(x => Math.abs(x - sp)).reduce((x, y) => x + y, 0) / vs.length; s += ` 발속도 ${sp.toFixed(2)}(표 ${((clip.userData.speed as number) || 0).toFixed(2)}) 배속@3.5 ${(3.5 / (clip.userData.speed as number || sp)).toFixed(2)} 미끄럼 ${(res / Math.abs(sp) * 100).toFixed(0)}%`;
    }
    if (loop) s += ` 이음 ${seam[0].toFixed(0)}°(${seam[1]})`;
    s += ` 튐 ${pop[0].toFixed(0)}°(${pop[1]}@${pop[2].toFixed(2)}) 바닥 ${(Math.min(...lows) * 100).toFixed(0)}/${(Math.max(...lows) * 100).toFixed(0)}cm 끝 ${(lows.at(-1)! * 100).toFixed(0)} 늘어남 ${str.toFixed(1)}`; console.log(s);
    TS.forEach((t, ti) => { pose(clip.duration * t);
      for (let view = 0; view < 2; view++) { const x0 = (ti * 2 + view) * W, y0 = row * H, zb = new Float32Array(W * H).fill(-1e9);
        o.traverse(n => { const me = n as THREE.SkinnedMesh; if (!(me as THREE.Mesh).isMesh || !me.visible) return; const g = me.geometry, p = g.attributes.position, V: number[][] = [], held = !me.isSkinnedMesh;
          for (let i = 0; i < p.count; i++) { if (me.isSkinnedMesh) me.getVertexPosition(i, v); else v.fromBufferAttribute(p, i); me.localToWorld(v); V.push(view ? [W / 2 - v.z * SC, H - 22 - v.y * SC, -v.x] : [W / 2 + v.x * SC, H - 22 - v.y * SC, v.z]); }
          const I = g.index, cn = I ? I.count : p.count; for (let i = 0; i < cn; i += 3) { const [A, C, D] = [0, 1, 2].map(k => V[I ? I.getX(i + k) : i + k]);
            const ux = C[0] - A[0], uy = C[1] - A[1], uz = (C[2] - A[2]) * SC, wx = D[0] - A[0], wy = D[1] - A[1], wz = (D[2] - A[2]) * SC, nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, nl = Math.hypot(nx, ny, nz) || 1, sh = 60 + 170 * Math.abs(nz * .7 + ny * .5 + nx * .3) / nl, ar = nz; if (!ar) continue;
            for (let y = Math.max(0, Math.floor(Math.min(A[1], C[1], D[1]))); y <= Math.min(H - 1, Math.max(A[1], C[1], D[1])); y++) for (let x = Math.max(0, Math.floor(Math.min(A[0], C[0], D[0]))); x <= Math.min(W - 1, Math.max(A[0], C[0], D[0])); x++) {
              const w1 = ((x - A[0]) * wy - (y - A[1]) * wx) / ar, w2 = (ux * (y - A[1]) - uy * (x - A[0])) / ar; if (w1 < -.02 || w2 < -.02 || w1 + w2 > 1.02) continue; const z = A[2] + w1 * (C[2] - A[2]) + w2 * (D[2] - A[2]); if (z <= zb[y * W + x]) continue; zb[y * W + x] = z;
              const k = ((y0 + y) * IW + x0 + x) * 3; img[k] = Math.min(255, sh * (held ? 1.1 : 1)); img[k + 1] = sh * (held ? .85 : 1); img[k + 2] = sh * (held ? .3 : 1); } } });
        for (let x = 0; x < W; x++) { const k = ((y0 + H - 22) * IW + x0 + x) * 3; img[k] = 200; img[k + 1] = 60; img[k + 2] = 60; } } });
  });
  const HH = H * acts.length, crc = (b: Uint8Array) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); } return ~c >>> 0; };
  const ch = (t: string, d: Uint8Array) => { const q = Buffer.alloc(12 + d.length); q.writeUInt32BE(d.length, 0); q.write(t, 4); Buffer.from(d).copy(q, 8); q.writeUInt32BE(crc(q.subarray(4, 8 + d.length)), 8 + d.length); return q; };
  const raw = Buffer.alloc((IW * 3 + 1) * HH); for (let y = 0; y < HH; y++) Buffer.from(img.subarray(y * IW * 3, (y + 1) * IW * 3)).copy(raw, y * (IW * 3 + 1) + 1);
  const ih = Buffer.alloc(13); ih.writeUInt32BE(IW, 0); ih.writeUInt32BE(HH, 4); ih[8] = 8; ih[9] = 2;
  writeFileSync(`${out}/${id}_${set}.png`, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', ih), ch('IDAT', deflateSync(raw)), ch('IEND', new Uint8Array())]));
}
