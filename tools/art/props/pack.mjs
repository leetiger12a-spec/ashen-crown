// 소품 glTF → 게임용 GLB 한 개: 노드 변환을 굽고, 삼각형을 props.json 의 tris 로 줄이고(meshoptimizer),
// 그림은 tone.py 가 만든 512 jpg 를 안에 넣음. node tools/art/props/pack.mjs <작업폴더> <출력폴더>
import fs from 'node:fs'; import path from 'node:path';
import { MeshoptSimplifier as S } from 'meshoptimizer';
const [work, outDir] = process.argv.slice(2);
const items = JSON.parse(fs.readFileSync(new URL('./props.json', import.meta.url))).items;
await S.ready;
const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, TA = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array };
const mul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const trs = n => { if (n.matrix) return n.matrix; const [x, y, z, w] = n.rotation ?? [0, 0, 0, 1], [sx, sy, sz] = n.scale ?? [1, 1, 1], [tx, ty, tz] = n.translation ?? [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0, 2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1]; };
for (const it of items) {
  const dir = path.join(work, 'src', it.src), g = JSON.parse(fs.readFileSync(path.join(dir, `${it.src}.gltf`)));
  const bins = g.buffers.map(b => fs.readFileSync(path.join(dir, b.uri)));
  const read = i => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], n = NC[a.type], T = TA[a.componentType], st = v.byteStride ? v.byteStride / T.BYTES_PER_ELEMENT : n;
    const b = bins[v.buffer], src = new T(b.buffer, b.byteOffset + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), (a.count - 1) * st + n), o = new T(a.count * n);
    for (let k = 0; k < a.count; k++) for (let j = 0; j < n; j++) o[k * n + j] = src[k * st + j]; return o; };
  const prims = [];
  const walk = (ni, M) => { const n = g.nodes[ni], W = mul(M, trs(n));
    if (n.mesh !== undefined && !(it.drop ?? []).includes(g.meshes[n.mesh].name)) for (const p of g.meshes[n.mesh].primitives) {
      const P = read(p.attributes.POSITION), N = read(p.attributes.NORMAL), U = read(p.attributes.TEXCOORD_0), I = Uint32Array.from(read(p.indices));
      for (let k = 0; k < P.length; k += 3) { const [x, y, z] = [P[k], P[k + 1], P[k + 2]], [a, b, c] = [N[k], N[k + 1], N[k + 2]];
        P[k] = W[0] * x + W[4] * y + W[8] * z + W[12]; P[k + 1] = W[1] * x + W[5] * y + W[9] * z + W[13]; P[k + 2] = W[2] * x + W[6] * y + W[10] * z + W[14];
        const nx = W[0] * a + W[4] * b + W[8] * c, ny = W[1] * a + W[5] * b + W[9] * c, nz = W[2] * a + W[6] * b + W[10] * c, l = Math.hypot(nx, ny, nz) || 1; N[k] = nx / l; N[k + 1] = ny / l; N[k + 2] = nz / l; }
      prims.push({ P, N, U, I, mat: p.material }); }
    for (const c of n.children ?? []) walk(c, M === null ? W : W); };
  for (const r of g.scenes[g.scene ?? 0].nodes) walk(r, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const total = prims.reduce((s, p) => s + p.I.length / 3, 0);
  // 줄이기: 전체 목표를 조각별 크기에 비례해 나눔. 이음매(UV 경계)를 지키려 위치+UV 를 함께 봄
  let before = 0, after = 0;
  for (const p of prims) { const want = Math.max(12, Math.round(it.tris * (p.I.length / 3) / total) * 3); before += p.I.length / 3;
    if (want < p.I.length) { const [r] = S.simplifyWithAttributes(p.I, p.P, 3, p.U, 2, [1, 1], null, want, it.err ?? .05, it.lock === false ? [] : ['LockBorder']); if (r.length >= 12) p.I = r; }
    after += p.I.length / 3; }
  // GLB 쓰기
  const chunks = [], views = [], acc = []; let off = 0;
  const push = (arr, target) => { const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength); views.push({ buffer: 0, byteOffset: off, byteLength: b.length, ...(target ? { target } : {}) });
    chunks.push(b); off += b.length; const pad = (4 - off % 4) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); off += pad; } return views.length - 1; };
  const meshes = [], imgIdx = new Map(), images = [], textures = [];
  const tex = ti => { if (ti === undefined) return undefined; const uri = g.images[g.textures[ti.index].source].uri, f = path.join(work, 'tex', it.src, path.basename(uri));
    if (!imgIdx.has(f)) { images.push({ mimeType: 'image/jpeg', bufferView: push(new Uint8Array(fs.readFileSync(f))) }); textures.push({ source: images.length - 1 }); imgIdx.set(f, textures.length - 1); }
    return { index: imgIdx.get(f) }; };
  const mats = g.materials.map(m => { const pb = m.pbrMetallicRoughness ?? {}; return { name: m.name, ...(m.alphaMode ? { alphaMode: m.alphaMode } : {}), ...(m.doubleSided ? { doubleSided: true } : {}),
    pbrMetallicRoughness: { ...(pb.baseColorFactor ? { baseColorFactor: pb.baseColorFactor } : {}), baseColorTexture: tex(pb.baseColorTexture), metallicRoughnessTexture: tex(pb.metallicRoughnessTexture),
      ...(pb.metallicFactor !== undefined ? { metallicFactor: pb.metallicFactor } : {}), ...(pb.roughnessFactor !== undefined ? { roughnessFactor: pb.roughnessFactor } : {}) },
    normalTexture: tex(m.normalTexture), occlusionTexture: tex(m.occlusionTexture) }; });
  for (const p of prims) {
    // 쓰는 정점만 남김
    const map = new Map(), P = [], N = [], U = [], I = new Uint32Array(p.I.length);
    p.I.forEach((v, k) => { let j = map.get(v); if (j === undefined) { j = map.size; map.set(v, j); P.push(p.P[v * 3], p.P[v * 3 + 1], p.P[v * 3 + 2]); N.push(p.N[v * 3], p.N[v * 3 + 1], p.N[v * 3 + 2]); U.push(p.U[v * 2], p.U[v * 2 + 1]); } I[k] = j; });
    const Pf = Float32Array.from(P), mn = [0, 1, 2].map(a => Math.min(...Pf.filter((_, k) => k % 3 === a))), mx = [0, 1, 2].map(a => Math.max(...Pf.filter((_, k) => k % 3 === a)));
    const nv = map.size, idx = nv < 65536 ? Uint16Array.from(I) : I;
    acc.push({ bufferView: push(Pf, 34962), componentType: 5126, count: nv, type: 'VEC3', min: mn, max: mx });
    acc.push({ bufferView: push(Float32Array.from(N), 34962), componentType: 5126, count: nv, type: 'VEC3' });
    acc.push({ bufferView: push(Float32Array.from(U), 34962), componentType: 5126, count: nv, type: 'VEC2' });
    acc.push({ bufferView: push(idx, 34963), componentType: idx instanceof Uint16Array ? 5123 : 5125, count: idx.length, type: 'SCALAR' });
    const a = acc.length; meshes.push({ primitives: [{ attributes: { POSITION: a - 4, NORMAL: a - 3, TEXCOORD_0: a - 2 }, indices: a - 1, material: p.mat }] });
  }
  const bin = Buffer.concat(chunks);
  const json = { asset: { version: '2.0', generator: 'ashen-crown props/pack.mjs', copyright: `Poly Haven ${it.src} (CC0)` }, scene: 0, scenes: [{ nodes: meshes.map((_, k) => k) }],
    nodes: meshes.map((_, k) => ({ mesh: k })), meshes, materials: mats, textures, images, samplers: [], accessors: acc, bufferViews: views, buffers: [{ byteLength: bin.length }] };
  let js = Buffer.from(JSON.stringify(json, (k, v) => v === undefined ? undefined : v)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 0x20)]);
  const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
  const ch = (b, t) => { const h = Buffer.alloc(8); h.writeUInt32LE(b.length, 0); h.writeUInt32LE(t, 4); return Buffer.concat([h, b]); };
  fs.mkdirSync(outDir, { recursive: true }); const out = path.join(outDir, `${it.id}.glb`);
  fs.writeFileSync(out, Buffer.concat([head, ch(js, 0x4e4f534a), ch(bin, 0x004e4942)]));
  console.log(it.id, it.src, `삼각형 ${before}→${after}`, `${Math.round(fs.statSync(out).size / 1024)}KB`);
}
