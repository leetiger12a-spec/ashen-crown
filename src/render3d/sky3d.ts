// 실시간 3D 하늘·먼 산(배경 1): 카메라를 따라다니는 하늘 돔(지평선색 = 안개색이라 땅 끝과 이어짐, 구름·밤 별) + 두 겹 먼 산 띠(멀수록 하늘색으로 흐려짐).
// 지하처럼 늘 어두운 구역에선 숨김. 그림은 전부 코드(셰이더), 그림 파일 없음. 큰 돔 1개 + 산 띠 1개 = 그리기 2번.
import * as THREE from 'three';
import { LITE_GL } from './lite3d.ts';
import { hash } from '../world/map.ts';

/** 확대할수록 카메라를 낮춰 수평선·하늘이 보이게(지상만). zoom≤1 은 예전 그대로 45°. 반환: 내려다보는 각도(라디안) */
export function camPitch(zoom: number, outdoor: boolean) {
  const t = outdoor ? Math.min(1, Math.max(0, (zoom - 1) / 1.2)) : 0;
  return (45 - 25 * t * t * (3 - 2 * t)) * Math.PI / 180;
}

/** 먼 산 능선 높이(각도 a 라디안, 겹 k). 같은 값이면 늘 같은 모양 */
export function ridge(a: number, k: number) {
  const f = (n: number, s: number) => { const u = (a / (Math.PI * 2)) * n, i = Math.floor(u), t = u - i, w = t * t * (3 - 2 * t); return hash(i % n, k, s) * (1 - w) + hash((i + 1) % n, k, s) * w; };
  const v = f(7, 1) * .55 + f(17, 2) * .3 + f(41, 3) * .15;
  return (k ? 9 : 6) + Math.pow(v, 1.6) * (k ? 22 : 15);
}

const R_SKY = 95, R_M = [62, 82];

export class Sky3D {
  private dome: THREE.Mesh; private mtn: THREE.Mesh;
  private U = { uHor: { value: new THREE.Color() }, uZen: { value: new THREE.Color() }, uNight: { value: 0 }, uT: { value: 0 } };
  private zDay = new THREE.Color(0x4f7fc4); private zNight = new THREE.Color(0x05081a); private tmp = new THREE.Color();

  constructor(sc: THREE.Scene, q: 'lo' | 'mid') {
    const oct = q === 'mid' ? 4 : 2;
    const domeM = new THREE.ShaderMaterial({
      uniforms: this.U, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 uHor; uniform vec3 uZen; uniform float uNight; uniform float uT; varying vec3 vD;
        float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
#ifdef LITE
${LITE_GL.n2('n2')}
#else
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
          return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
#endif
        void main(){
          vec3 d = normalize(vD); float e = max(d.y, 0.);
          vec3 c = mix(uHor, uZen, pow(e, .55));
          // 구름: 하늘을 평면으로 펴서 느리게 흐르는 무늬(밤엔 어둡게)
          vec2 p = d.xz / (d.y + .12) * 1.4 + vec2(uT * .006, uT * .003); float cl = 0., a = .5;
          for (int i = 0; i < ${oct}; i++) { cl += n2(p) * a; p *= 2.1; a *= .5; }
          cl = smoothstep(.48, .78, cl) * smoothstep(.0, .25, e);
          c = mix(c, mix(vec3(1.), uHor * 1.15, .45) * (1. - uNight * .8), cl * .75);
          // 밤 별
          vec2 sp = d.xz / (d.y + .3) * 90.; float st = step(.996, h2(floor(sp))) * smoothstep(.15, .5, e) * (1. - cl);
          c += vec3(st * uNight * (.6 + .4 * sin(uT * 2. + h2(floor(sp)) * 40.)));
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(R_SKY, 24, 12), domeM);
    this.dome.renderOrder = 10; this.dome.frustumCulled = false;   // 땅·산 뒤에 그려 가려진 곳은 계산 안 함(휴대폰 부담 줄임)
    // 먼 산: 원통 띠 두 겹(가까운 쪽 진하게). 꼭짓점 a = 흐림 정도(0 진함 ~ 1 하늘색)
    const N = q === 'mid' ? 320 : 160, pos: number[] = [], haze: number[] = [], idx: number[] = [];
    R_M.forEach((r, k) => {
      const b = pos.length / 3;
      for (let i = 0; i <= N; i++) {
        const a = i / N * Math.PI * 2, h = ridge(a, k), x = Math.cos(a) * r, z = Math.sin(a) * r;
        pos.push(x, -25, z, x, h, z); haze.push(k ? .55 : .3, k ? .7 : .5);
        if (i < N) { const j = b + i * 2; idx.push(j, j + 2, j + 1, j + 1, j + 2, j + 3); }
      }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('haze', new THREE.Float32BufferAttribute(haze, 1)); g.setIndex(idx);
    const mM = new THREE.ShaderMaterial({
      uniforms: this.U, side: THREE.DoubleSide, fog: false,
      vertexShader: 'attribute float haze; varying float vH; varying float vY; void main(){ vH = haze; vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 uHor; uniform float uNight; varying float vH; varying float vY;
        void main(){
          vec3 rock = mix(vec3(.16, .2, .24), vec3(.05, .06, .1), uNight);
          // 아래(먼 땅 안개 속)는 지평선색, 위로 갈수록 산 색, 먼 겹은 더 흐리게
          float k = vH + (1. - vH) * smoothstep(4., -6., vY);
          gl_FragColor = vec4(mix(rock, uHor, k), 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.mtn = new THREE.Mesh(g, mM); this.mtn.renderOrder = 9; this.mtn.frustumCulled = false;
    sc.add(this.dome, this.mtn);
  }

  /** horizon: 지금 안개색(지평선색), nightK: 밤 정도, outdoor: 하늘 보이는 구역인지 */
  update(t: number, cam: THREE.Camera, horizon: THREE.Color, nightK: number, outdoor: boolean) {
    this.dome.visible = this.mtn.visible = outdoor; if (!outdoor) return;
    this.U.uHor.value.copy(horizon); this.U.uNight.value = nightK; this.U.uT.value = t;
    this.U.uZen.value.copy(this.zDay).lerp(this.zNight, nightK).lerp(this.tmp.copy(horizon), .15);
    this.dome.position.copy(cam.position); this.mtn.position.set(cam.position.x, 0, cam.position.z);
  }
}
