// 절약 화질 발밑 그늘(3D v140): 해 그림자를 끈 화질에서 캐릭터가 떠 보이지 않게, 발밑에 부드러운 얼룩을 한 번에(인스턴스) 그림. 해 그림자가 있으면 안 그림.
import * as THREE from 'three';
import { BODIES, isBody } from './formbody3d.ts';

const N = 72;
/** 몸 종류마다 [반폭, 앞뒤 반길이] m */
const SIZE: Record<string, [number, number]> = { wolf: [.42, .85], rat: [.34, .6], scorp: [.7, .85], wyrm: [.75, 1.1], wyrmf: [.75, 1.1], vargos: [1.0, 1.9], golem: [1, .95], treant: [.95, .9], jelly: [.6, .6], bat: [.55, .35], bird: [.6, .45], sprite: [.6, .42], leech: [.5, .6] };
export interface Foot { x: number; z: number; ry: number; k: number; mid?: string; a?: number }
export class FootShade {
  mesh: THREE.InstancedMesh; private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private p = new THREE.Vector3(); private s = new THREE.Vector3(); private c = new THREE.Color();
  constructor(sc: THREE.Object3D) {
    const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mt = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: 'varying vec2 vU; varying float vA; void main() { vU = uv * 2. - 1.; vA = instanceColor.r; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 vU; varying float vA; void main() { float d = 1. - min(1., length(vU)); gl_FragColor = vec4(.02, .02, .035, vA * d * d * (3. - 2. * d)); }' });
    this.mesh = new THREE.InstancedMesh(g, mt, N); this.mesh.setColorAt(0, this.c); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; this.mesh.visible = false; this.mesh.name = 'foot'; sc.add(this.mesh);
  }
  update(on: boolean, list: () => Iterable<Foot>) {
    this.mesh.visible = on; if (!on) return; let n = 0;
    for (const f of list()) { if (n >= N) break; const [w, l] = (isBody(f.mid) ? BODIES[f.mid].foot : SIZE[f.mid ?? '']) ?? [.52, .5]; this.mesh.setMatrixAt(n, this.m.compose(this.p.set(f.x, .03, f.z), this.q.setFromAxisAngle(UP, f.ry), this.s.set(w * f.k * 1.35, 1, l * f.k * 1.35))); this.mesh.setColorAt(n, this.c.setScalar((f.a ?? 1) * .78)); n++; }
    this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor!.needsUpdate = true;
  }
}
const UP = new THREE.Vector3(0, 1, 0);
