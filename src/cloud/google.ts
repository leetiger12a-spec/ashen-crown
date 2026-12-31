// 270 구글 로그인 창. 로그인 화면을 열 때만 받음(구글 공식 주소). 받은 뒤 이어 쓰는 열쇠만 넘겨받고, 그다음은 모두 rest.ts
import type { FbCfg } from './rest.ts';
const V = '13.5.1', at = (s: string) => `https://www.gstatic.com/firebasejs/${V}/firebase-${s}.js`;
type User = { uid: string; refreshToken: string; email: string | null };
type AuthMod = { initializeAuth(a: unknown, o: object): unknown; inMemoryPersistence: unknown; browserPopupRedirectResolver: unknown; GoogleAuthProvider: new () => { setCustomParameters(o: object): void }; signInWithPopup(a: unknown, p: unknown): Promise<{ user: User }> };
export async function googleReady(cfg: FbCfg): Promise<() => Promise<User>> {
  const [A, B] = await Promise.all([import(/* @vite-ignore */ at('app')) as Promise<{ initializeApp(c: object, n: string): unknown }>, import(/* @vite-ignore */ at('auth')) as Promise<AuthMod>]);
  const auth = B.initializeAuth(A.initializeApp({ apiKey: cfg.apiKey, authDomain: cfg.authDomain, projectId: cfg.projectId }, 'ac' + Date.now()), { persistence: B.inMemoryPersistence, popupRedirectResolver: B.browserPopupRedirectResolver });
  return async () => { const p = new B.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); return (await B.signInWithPopup(auth, p)).user; };
}
export const googleWhy = (e: unknown) => { const c = String((e as { code?: string })?.code ?? ''); return /popup-closed|cancelled/.test(c) ? '구글 창이 닫혔어요. 다시 눌러 주세요.' : /popup-blocked/.test(c) ? '구글 창이 막혔어요. 주소창 옆의 알림에서 허용한 뒤 다시 눌러 주세요.' : /unauthorized-domain/.test(c) ? '파이어베이스의 「승인된 도메인」에 이 게임 주소가 없어요.' : /operation-not-allowed/.test(c) ? '파이어베이스에서 구글 로그인이 꺼져 있어요.' : /network/.test(c) ? '인터넷 연결을 확인해 주세요.' : `구글 로그인이 안 됐어요. (${c.replace('auth/', '') || '까닭 모름'})`; };
