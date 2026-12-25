// 화면에 보이는 자리만 그리기(3D v124). 카메라는 늘 같은 방향으로 주인공을 따라가므로, 주인공을 원점에 둔 시야 하나로 판단.
// 나무·소품은 가까우면 모두 그려서 화면 뒤·옆의 것까지 그래픽 장치로 보내던 것을 막음(보이는 것은 그대로라 화질 차이 없음).
import * as THREE from 'three';

/** 여유(m): 다시 고르기 전까지 움직이는 거리 3 + 카메라가 늦게 따라오는 거리 + 화면 안으로 드리우는 그림자 */
export const SLACK = 5;
export class View3D {
  /** 시야가 바뀔 때마다 1씩 늚(쓰는 쪽은 이 수가 바뀌면 다시 고름) */
  ver = 0; /** 당겨 보는 중(카메라가 13 m 안): 눈앞 나무를 더 촘촘히 */ close = false; private key = ''; private f = new THREE.Frustum(); private s = new THREE.Sphere(); private m = new THREE.Matrix4(); private c = new THREE.PerspectiveCamera();
  /** cam: 화면 카메라, at: 카메라가 보는 점(높이 1) */
  set(cam: THREE.PerspectiveCamera, at: THREE.Vector3) {
    const o = [cam.position.x - at.x, cam.position.y - at.y, cam.position.z - at.z].map(v => Math.round(v * 2) / 2), vo = cam.view?.enabled ? Math.round(cam.view.offsetX / cam.view.fullWidth * 8) / 8 : 0, k = o.join() + '|' + cam.fov + '|' + cam.aspect.toFixed(2) + '|' + vo; if (k === this.key) return; this.key = k; this.ver++; this.close = Math.hypot(o[0], o[1], o[2]) < 13;
    this.c.fov = cam.fov; this.c.aspect = cam.aspect; this.c.near = cam.near; this.c.far = cam.far; if (vo) this.c.setViewOffset(cam.aspect, 1, vo * cam.aspect, 0, cam.aspect, 1); else this.c.clearViewOffset();   /* 옆으로 민 화면(194) */ this.c.position.set(o[0], o[1] + 1, o[2]); this.c.lookAt(0, 1, 0); this.c.updateMatrixWorld(true);
    this.f.setFromProjectionMatrix(this.m.multiplyMatrices(this.c.projectionMatrix, this.c.matrixWorldInverse));
  }
  /** 주인공에서 (dx, dz) 떨어진, 반지름 r 인 것이 보일 수 있는지 */
  sees(dx: number, dz: number, r = 1.5, slack = SLACK) { if (!this.ver) return true; this.s.center.set(dx, Math.min(r, 2), dz); this.s.radius = r + slack; return this.f.intersectsSphere(this.s); }
}
/** 게임 화면 하나가 같이 쓰는 시야 */
export const VIEW = new View3D();
