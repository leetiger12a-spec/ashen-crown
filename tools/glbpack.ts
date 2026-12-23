// 빌드 뒤 dist/ 안 3D 모델(GLB)만 meshopt 로 압축(원본 public/ 은 그대로: Blender 변환·단위 시험이 원본을 읽음).
// 게임·실험실 화면은 MeshoptDecoder 로 풂. 사용: node tools/glbpack.ts [폴더=dist]
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import sharp from 'sharp';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const root = process.argv[2] ?? 'dist';
const walk = (d: string): string[] => readdirSync(d).flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.glb') ? [p] : []; });
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
let a = 0, b = 0;
for (const f of walk(root)) {
  const s0 = statSync(f).size, doc = await io.read(f);
  if (doc.getRoot().listExtensionsUsed().some(e => e.extensionName === 'EXT_meshopt_compression')) continue;
  // 주인공 몸(v90): 색 그림은 그대로, 거칠기 그림은 512, 법선은 8비트로(게임 화면에서 차이 안 보임)
  const hero = /lab\/3d\/[a-z]+_lo\.glb$/.test(f);
  if (hero) for (const m of doc.getRoot().listMaterials()) { const t = m.getMetallicRoughnessTexture(); if (t && t !== m.getBaseColorTexture()) t.setImage(new Uint8Array(await sharp(Buffer.from(t.getImage()!)).resize(512, 512).webp({ quality: 82 }).toBuffer())).setMimeType('image/webp'); }
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: hero ? 'high' : 'medium', ...(hero ? { quantizeNormal: 8 } : {}) }));
  await io.write(f, doc); const s1 = statSync(f).size; a += s0; b += s1;
}
console.log(`glbpack: ${(a / 1e6).toFixed(1)}MB → ${(b / 1e6).toFixed(1)}MB`);
