// 밀린 그림 막기(3D v133): 그래픽 장치가 앞 그림을 다 그리기 전에 새 그림을 계속 주문하면, 밀린 만큼 손놀림이 늦게 보이고
// 화면을 읽는 순간(초상 사진 등) 밀린 것을 모두 기다리느라 멈춤. 끝나지 않은 그림이 MAX 장이면 새 그림을 건너뜀.
export const GATE = { max: 2, giveUp: 20000 };
type GL = Pick<WebGL2RenderingContext, 'fenceSync' | 'clientWaitSync' | 'deleteSync' | 'flush' | 'SYNC_GPU_COMMANDS_COMPLETE' | 'TIMEOUT_EXPIRED'>;
export class DrawGate {
  private q: { s: WebGLSync; t: number }[] = [];
  private gl: GL; private now: () => number;
  constructor(gl: GL, now = () => performance.now()) { this.gl = gl; this.now = now; }
  /** 새 그림을 주문해도 되는지. 끝난 것부터 지움. 오래 답이 없으면(장치를 잃음 등) 막지 않음 */
  ready(): boolean {
    const gl = this.gl; while (this.q.length) { const h = this.q[0]; if (gl.clientWaitSync(h.s, 0, 0) === gl.TIMEOUT_EXPIRED && this.now() - h.t < GATE.giveUp) break; gl.deleteSync(h.s); this.q.shift(); }
    return this.q.length < GATE.max;
  }
  /** 그림 한 장을 주문한 뒤 부름 */
  mark() { const s = this.gl.fenceSync?.(this.gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (s) { this.q.push({ s, t: this.now() }); this.gl.flush(); } }
}
