// 270 짝짓기가 있을 때만 받는 묶음의 문. 짝지은 아이 폰은 게임을 열기 전에, 운영자 화면은 누를 때
import { Clock } from './clock.ts';
import { Kid, readKid } from './kid.ts';
import { openMine, openStart, OPM, view } from './view.ts';
export { openMine };
/** 시험용: 우편함을 내 컴퓨터로(localStorage ac.relay = 포트) */
const urls = () => { const p = localStorage.getItem('ac.relay') ?? ''; return /^\d{4,5}$/.test(p) ? [`ws://localhost:${p}`] : undefined; };
let clock: Clock | null = null; const clk = () => clock ??= new Clock(localStorage);
/** 짝지은 폰이면 지금 해도 되는지 보고, 될 때 돌아옴 */
export async function gate(look: () => { lv: number; cls: string; z: number }): Promise<Kid | null> { const r = readKid(localStorage); if (!r) return null; const k = new Kid(r, view, localStorage, clk(), urls()); k.look0 = look; await k.gate(); return k.off ? null : k; }
export async function ops(done: () => void = () => { }) { const [{ Op }, { openOps }] = await Promise.all([import('./op.ts'), import('./ops.ts')]); openOps(new Op(localStorage, clk(), urls()), done); }
export const sync = async () => (await import('./op.ts')).resync(localStorage, urls());
export function start(look: () => { lv: number; cls: string }) { openStart(clk(), look, () => void ops(), r => { localStorage.setItem('ac.kid', JSON.stringify(r)); location.reload(); }, urls()); }
/** 주소에 ?op: 게임 없이 운영자 화면만 */
export const only = OPM;
