// 실시간 3D 조명(2단계): 2D 와 같은 240초 낮밤, 지역 빛깔, 늘 어두운 지하, 가까운 불빛(가로등·화로·횃불·주인공 등불).
import * as THREE from 'three';
import { STYLE } from '../render/style';
import { dayPhase } from './daynight';
import { HALL } from './halls.ts';
import { LAND } from './lands.ts';
import { bandOf } from './bands.ts';

const WHITE = new THREE.Color(0xffffff), GD = new THREE.Color(0x3a3020), GN = new THREE.Color(0x565468);   // GD·GN: 땅에서 되비치는 빛(낮·밤). 밤엔 그늘진 벽이 새까매지지 않게
const LIGHTS = 4;   // 늘 같은 개수(켜고 끄면 셰이더를 다시 만들어 끊김) → 안 쓰는 건 밝기 0

export interface Src { x: number; y: number; h: number; c: number; r: number; a: number; night: boolean; flick: number }

export class Light3D {
  nightK = 0; private low = false;
  private pool: THREE.PointLight[] = [];
  private tint = new THREE.Color(0xffffff); private tmp = new THREE.Color(); private fogDay = new THREE.Color(0x6f7f94); private fogNight = new THREE.Color(0x0c1020);
  private skyDay = new THREE.Color(0xbfd0ff); private skyNight = new THREE.Color(0x7688bc); private skyT = new THREE.Color(); private air = 0; private airC = new THREE.Color();

  private sc: THREE.Scene; private sun: THREE.DirectionalLight; private hemi: THREE.HemisphereLight; srcs: Src[];
  constructor(sc: THREE.Scene, sun: THREE.DirectionalLight, hemi: THREE.HemisphereLight, srcs: Src[]) {
    this.sc = sc; this.sun = sun; this.hemi = hemi; this.srcs = srcs;
    for (let i = 0; i < LIGHTS; i++) { const l = new THREE.PointLight(0xffa848, 0, 8, 1.3); this.pool.push(l); sc.add(l); }
  }

  /** 가볍게(189): 불빛 넷 → 하나(셰이더를 다시 만드므로 화질을 바꿀 때만) */
  setLow(l: boolean) { this.low = l; this.pool.forEach((p, i) => { p.visible = !l || i === 0; }); }
  /** 밤 정도·지역에 맞춰 해·하늘·안개·불빛을 바꿈. 반환: 지금 쓰는 불빛 목록(불꽃 알갱이용) */
  update(dt: number, time: number, zone: number, px: number, py: number) {
    const { c, night } = dayPhase(time), dk = STYLE.dark[zone], air = LAND[zone]?.air, k = Math.min(1, dt * 1.5);
    let nk = night, target = this.tmp.copy(c);
    if (air) { nk = air.nk; target.setHex(LAND[zone].sun); }
    else if (dk) { nk = dk[1]; target.setHex(dk[0]).lerp(new THREE.Color(0xffffff), .35); }
    else target.multiply(new THREE.Color(LAND[zone]?.sun ?? STYLE.zoneTint[Math.max(0, zone)] ?? 0xffffff));
    this.tint.lerp(target, k); this.nightK += (nk - this.nightK) * k;
    const n = this.nightK, ug = !!dk; this.skyNight.lerp(this.skyT.setHex(HALL[zone]?.sky ?? air?.sky ?? 0x7688bc), k);
    // 달빛: 밤 색을 해·하늘에 그대로 곱하면 숲·들판이 새까맣게 됨 → 하얀 쪽으로 조금 풀어 윤곽은 보이게(v62)
    const lt = this.tmp.copy(this.tint).lerp(WHITE, (ug ? .16 : .3) * n); this.hemi.groundColor.copy(GD).lerp(GN, n);
    this.sun.color.copy(lt); this.sun.intensity = (ug ? .55 : 2.4 * (LAND[zone]?.k ?? 1)) * (1 - n * (ug ? .72 : .5));
    this.hemi.color.copy(this.skyDay).lerp(this.skyNight, n).multiply(lt); this.hemi.intensity = (ug ? HALL[zone] ? 1.75 * (HALL[zone].dim ?? 1) : 1.1 : 1.3) * (1 - n * .2) * (this.low && ug ? 2.1 : 1);   // 가볍게는 횃불 빛이 빠져 지하 벽이 새까맣던 것(191)
    const fog = this.sc.fog as THREE.Fog, bg = this.sc.background as THREE.Color;
    fog.color.copy(this.fogDay).lerp(this.fogNight, ug ? .85 : n).multiply(this.tint); this.air += ((air ? 1 : 0) - this.air) * k; if (air) this.airC.lerp(this.skyT.setHex(air.fog), this.air < .1 ? 1 : k); if (this.air > .002) fog.color.lerp(this.airC, this.air); bg.copy(fog.color);
    // 가까운 불빛 4개 고르기(밤에만 켜는 것은 낮엔 뺌) + 밤·지하엔 주인공 등불
    const on = this.srcs.filter(s => s.a > 0 && (!s.night || n > .05) && Math.abs(s.x - px) < 14 && Math.abs(s.y - py) < 14 && bandOf(s.y) === bandOf(py))
      .map(s => ({ s, d: Math.hypot(s.x - px, s.y - py) })).sort((a, b) => a.d - b.d).slice(0, LIGHTS - 1).map(q => q.s);
    on.unshift({ x: px, y: py, h: 2.2, c: 0xffd8a0, r: 6 + n, a: .2 + .35 * n, night: false, flick: 0 });   // 주인공 둘레 따뜻한 빛: 2D 처럼 낮에도 약하게, 밤엔 짙게
    this.pool.forEach((l, i) => {
      const s = on[i]; if (!s) { l.intensity = 0; return; }
      const f = s.flick ? .88 + Math.sin(time * 11 + s.x * 3) * .06 + Math.random() * .06 : 1;
      l.color.setHex(s.c); l.distance = s.r; l.position.set(s.x, s.h, s.y); l.intensity = 7 * s.a * f * (s.night ? n : .45 + n * .55);
    });
    return on;
  }
}
