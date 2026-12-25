// 203 화면 켜 두기(사용자 12-25 "크롬으로 설치한 거 시간지나면 화면 자꾸 꺼진다"): 게임이 보이는 동안 휴대폰의 자동 꺼짐을 막음(Screen Wake Lock).
// 다른 앱에 다녀오거나 화면을 껐다 켜면 브라우저가 스스로 풀므로 다시 켬. 못 켜면(절전 모드 등) 조용히 두고 다음 want() 때 또 해 봄. 저장본이 아니라 이 기기에만 남는 설정
export const AWAKE_KEY = 'ac.awake';
export interface Lock { released?: boolean; release(): Promise<void>; addEventListener(k: 'release', f: () => void): void }
export interface AwakeEnv { api(): { request(k: 'screen'): Promise<Lock> } | undefined; hidden(): boolean; now(): number; ls: Pick<Storage, 'getItem' | 'setItem'> | undefined }
/** off 꺼 둠 · on 켜져 있음 · wait 아직 · fail 휴대폰이 막음 · no 브라우저가 모름 */
export type AwakeState = 'off' | 'on' | 'wait' | 'fail' | 'no';
const HANG = 10000;   // 답이 이만큼 없으면 다시 물어봄

export class Awake {
  on = true; state: AwakeState = 'wait'; onChange = () => { };
  private lock: Lock | null = null; private asked = -1e9; private busy = false; private e: AwakeEnv;
  constructor(e: AwakeEnv) { this.e = e; try { this.on = e.ls?.getItem(AWAKE_KEY) !== '0'; } catch { /* 저장 공간을 못 읽으면 켜 둠 */ } if (!this.on) this.state = 'off'; }
  private set(s: AwakeState) { if (s !== this.state) { this.state = s; this.onChange(); } }
  /** 켜져 있어야 하는데 안 켜져 있으면 켬. 몇 초마다·터치할 때·화면이 돌아올 때 불러도 됨 */
  async want() {
    if (!this.on || this.lock || this.e.hidden() || this.busy && this.e.now() - this.asked < HANG) return;
    let l: Lock | null = null; this.busy = true; const at = this.asked = this.e.now();
    try { const api = this.e.api(); if (!api) { this.busy = false; this.set('no'); return; } l = await api.request('screen'); } catch { /* 절전 모드, 막 가려짐 */ }
    if (at === this.asked) this.busy = false;
    if (!l || l.released) { if (this.on && !this.lock) this.set('fail'); return; }
    if (!this.on || this.lock) { l.release().catch(() => { }); return; }   // 기다리는 사이에 껐거나 이미 켜짐
    const k = this.lock = l; k.addEventListener('release', () => { if (this.lock === k) { this.lock = null; if (this.on) this.set('wait'); } }); this.set('on');
  }
  toggle() {
    this.on = !this.on; try { this.e.ls?.setItem(AWAKE_KEY, this.on ? '1' : '0'); } catch { /* 이번만 */ }
    if (this.on) { this.set('wait'); void this.want(); return; }
    const l = this.lock; this.lock = null; this.set('off'); l?.release().catch(() => { });
  }
}
export const browserEnv = (): AwakeEnv => ({ api: () => (navigator as unknown as { wakeLock?: { request(k: 'screen'): Promise<Lock> } }).wakeLock, hidden: () => document.hidden, now: () => performance.now(), ls: (() => { try { return localStorage; } catch { return undefined; } })() });
/** 설정 줄에 붙는 한마디: 못 켰을 때만 */
export const awakeWord = (s: AwakeState) => s === 'no' ? '이 브라우저는 안 됨' : s === 'fail' ? '절전 모드인지 확인' : '';
