// 89 날씨 입자: 비(짧은 선)·눈(흰 점)·재(회색 점). 주인공 둘레 24m 상자 안에서만 돌리고 상자 밖은 반대편으로 넘김. 새 모델 없음
import * as THREE from 'three';
import type { Weather } from '../data/weather';

const R = 12, TOP = 14, NR = 420, NF = 360;
export class Weather3D {
  private rain: THREE.LineSegments; private flake: THREE.Points; private rp: Float32Array; private fp: Float32Array;
  private ra = 0; private fa = 0; private fk: Weather = '';
  constructor(sc: THREE.Scene) {
    this.rp = new Float32Array(NR * 6); this.fp = new Float32Array(NF * 3);
    for (let i = 0; i < NR; i++) this.seedR(i, 0, 0, Math.random() * TOP);
    for (let i = 0; i < NF; i++) { this.fp[i * 3] = (Math.random() * 2 - 1) * R; this.fp[i * 3 + 1] = Math.random() * TOP; this.fp[i * 3 + 2] = (Math.random() * 2 - 1) * R; }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(this.rp, 3));
    this.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xb8c8e0, transparent: true, opacity: 0, depthWrite: false }));
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(this.fp, 3));
    this.flake = new THREE.Points(fg, new THREE.PointsMaterial({ color: 0xffffff, size: .09, transparent: true, opacity: 0, depthWrite: false }));
    (this.flake.material as THREE.PointsMaterial).onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a *= smoothstep(.5, .12, length(gl_PointCoord - .5));\n#include <opaque_fragment>'); };   // 네모 점 → 가장자리가 풀린 둥근 눈송이
    for (const o of [this.rain, this.flake]) { o.frustumCulled = false; o.visible = false; o.renderOrder = 5; sc.add(o); }
  }
  private seedR(i: number, cx: number, cz: number, y: number) {
    const x = cx + (Math.random() * 2 - 1) * R, z = cz + (Math.random() * 2 - 1) * R, p = this.rp, j = i * 6;
    p[j] = x; p[j + 1] = y; p[j + 2] = z; p[j + 3] = x - .06; p[j + 4] = y - .55; p[j + 5] = z - .03;
  }
  /** cx·cz: 주인공 위치(m), w: 지금 날씨 */
  update(dt: number, cx: number, cz: number, w: Weather, roof = false) {
    if (roof) this.ra = this.fa = 0;
    const rt = w === 'rain' ? .45 : 0, ft = w === 'snow' ? .85 : w === 'ash' ? .6 : 0;
    this.ra += Math.sign(rt - this.ra) * Math.min(Math.abs(rt - this.ra), dt * .4); this.fa += Math.sign(ft - this.fa) * Math.min(Math.abs(ft - this.fa), dt * .4);
    if (w === 'snow' || w === 'ash') this.fk = w;
    (this.rain.material as THREE.LineBasicMaterial).opacity = this.ra; this.rain.visible = this.ra > .01;
    const fm = this.flake.material as THREE.PointsMaterial; fm.opacity = this.fa; fm.color.setHex(this.fk === 'ash' ? 0x8a8580 : 0xffffff); this.flake.visible = this.fa > .01;
    if (this.rain.visible) {
      const p = this.rp, v = 16 * dt;
      for (let i = 0; i < NR; i++) { const j = i * 6; p[j + 1] -= v; p[j + 4] -= v; p[j] -= v * .1; p[j + 3] -= v * .1;
        if (p[j + 4] < 0 || Math.abs(p[j] - cx) > R || Math.abs(p[j + 2] - cz) > R) this.seedR(i, cx, cz, TOP * (.7 + Math.random() * .3)); }
      this.rain.geometry.attributes.position.needsUpdate = true;
    }
    if (this.flake.visible) {
      const p = this.fp, v = (this.fk === 'ash' ? .55 : .9) * dt, t = performance.now() / 1000;
      for (let i = 0; i < NF; i++) { const j = i * 3; p[j + 1] -= v * (1 + (i % 5) * .12); p[j] += Math.sin(t + i) * .3 * dt;
        if (p[j + 1] < 0) p[j + 1] = TOP;
        if (p[j] - cx > R) p[j] -= 2 * R; else if (cx - p[j] > R) p[j] += 2 * R;
        if (p[j + 2] - cz > R) p[j + 2] -= 2 * R; else if (cz - p[j + 2] > R) p[j + 2] += 2 * R; }
      this.flake.geometry.attributes.position.needsUpdate = true;
    }
  }
}
