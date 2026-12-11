// 동작 그림 확인(브라우저 없이): 기사 메시를 뼈대로 변형해 앞·옆 모습 점그림 PNG 를 만든다.
// 사용: node --experimental-strip-types tools/art/k3d/motionshot.ts <출력.png> <동작 폴더> <역할,역할,...> [시점 비율 0..1 쉼표]
//   역할 앞에 old: 를 붙이면 기사 GLB 안의 예전 동작(old:walk), 뒤에 @dagger·@great 를 붙이면 그 무기 모양(atk_2h@great). 한 줄 = 한 동작, 한 칸 = 한 시점(왼쪽 앞모습, 오른쪽 옆모습)
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
// @ts-ignore 시험 페이지용 JS
import { clipOf, weaponize } from '../../../public/lab/3d/motion/lab.js';
(globalThis as { ProgressEvent?: unknown }).ProgressEvent ??= class extends Event { constructor(t: string, o: object) { super(t); Object.assign(this, o); } };

const [out, dir, roles, ts = '0,.25,.5,.75'] = process.argv.slice(2);
const b = readFileSync('public/lab/3d/knight_lo.glb'), l = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + l).toString()), bin = b.subarray(20 + l + 8);
delete j.images; delete j.textures; delete j.samplers; delete j.extensionsUsed; delete j.extensionsRequired;
for (const m of j.materials || []) { const p = m.pbrMetallicRoughness || {}; delete p.baseColorTexture; delete p.metallicRoughnessTexture; delete m.normalTexture; delete m.emissiveTexture; delete m.occlusionTexture; }
j.buffers = [{ byteLength: bin.length, uri: 'data:application/octet-stream;base64,' + bin.toString('base64') }];
const g = await new GLTFLoader().parseAsync(JSON.stringify(j), '');
g.scene.getObjectByName('rig')!.quaternion.identity();   // 게임과 같이 세움
const OLD = Object.fromEntries(g.animations.map(c => [c.name, c]));
const R = roles.split(','), T = ts.split(',').map(Number), C = 150, H = 170, W = T.length * C * 2, HH = R.length * H;
const img = new Uint8Array(W * HH * 3).fill(30);
const put = (x: number, y: number, c: number[]) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= HH) return; const k = (y * W + x) * 3; img[k] = c[0]; img[k + 1] = c[1]; img[k + 2] = c[2]; };
const v = new THREE.Vector3();
R.forEach((rr, ri) => {
  const [r, wk] = rr.split('@');
  const clip = r.startsWith('old:') ? OLD[r.slice(4)] : clipOf(JSON.parse(readFileSync(`${dir}/${r}.json`, 'utf8')));
  T.forEach((t, ti) => {
    const o = weaponize(SkeletonUtils.clone(g.scene), wk), mx = new THREE.AnimationMixer(o), a = mx.clipAction(clip).play(); a.time = Math.min(t * clip.duration, clip.duration - 1e-4); mx.update(0); o.updateMatrixWorld(true);
    let sm: THREE.SkinnedMesh | null = null; o.traverse(m => { if ((m as THREE.SkinnedMesh).isSkinnedMesh) sm = m as THREE.SkinnedMesh; });
    const m = sm!, pos = m.geometry.attributes.position, sk = m.geometry.attributes.skinIndex, hand = m.skeleton.bones.findIndex(x => x.name === 'handR');
    for (let i = 0; i < pos.count; i += 2) {
      m.getVertexPosition(i, v); m.localToWorld(v);
      const col = sk.getX(i) === hand ? [255, 210, 90] : [150 + v.z * 40, 170, 210 - v.z * 40];   // 오른손(칼) 노랑, 나머지는 앞뒤 깊이로 색
      const ox = (ti * 2) * C + C / 2, oy = ri * H + H - 12, s = 60;
      put(ox + v.x * s, oy - v.y * s, col); put(ox + C + v.z * s, oy - v.y * s, col);   // 앞모습(x,y) · 옆모습(z,y, 오른쪽이 앞)
    }
    for (let x = 0; x < C * 2; x++) put(ti * 2 * C + x, ri * H + H - 12, [90, 90, 90]);
  });
});
const crc = (buf: Uint8Array) => { let c = ~0; for (const x of buf) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); } return ~c >>> 0; };
const chunk = (t: string, d: Uint8Array) => { const o = Buffer.alloc(12 + d.length); o.writeUInt32BE(d.length, 0); o.write(t, 4); Buffer.from(d).copy(o, 8); o.writeUInt32BE(crc(o.subarray(4, 8 + d.length)), 8 + d.length); return o; };
const raw = Buffer.alloc((W * 3 + 1) * HH); for (let y = 0; y < HH; y++) Buffer.from(img.subarray(y * W * 3, (y + 1) * W * 3)).copy(raw, y * (W * 3 + 1) + 1);
const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(HH, 4); ih[8] = 8; ih[9] = 2;
writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', deflateSync(raw)), chunk('IEND', new Uint8Array())]));
console.log(out, W, 'x', HH);
