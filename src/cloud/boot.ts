// 270 켤 때 들르는 곳. 로그인이 켜져 있을 때만 받음
import type { FbCfg } from './rest.ts';
import { enter, type Cloud } from './acct.ts';
import { makeView, openAcct, OPM } from './view.ts';
export { openAcct };
export const openOps = async (c: Cloud) => (await import('./ops.ts')).openOps(c);
export async function boot(cfg: FbCfg): Promise<Cloud> {
  const c = await enter(cfg, makeView(cfg)); if (!OPM) return c;
  if (!c.me.op) { location.replace(location.pathname); return new Promise(() => { }); }
  document.getElementById('loading')?.remove(); await openOps(c); return new Promise(() => { });   // 운영자 화면만: 게임은 열지 않음
}
