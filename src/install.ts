// 앱으로 설치(213). 크롬·삼성 인터넷·엣지는 설치 창을 게임 단추로 띄울 수 있고, 카카오톡 같은 앱 안 브라우저는 설치가 안 돼 크롬으로 넘김.
type Prompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
export type How = 'done' | 'chrome' | 'ready' | 'menu';
/** 다른 앱 안에 든 안드로이드 브라우저인지(카카오톡·네이버·인스타그램·페이스북·라인, 그 밖의 웹뷰) */
export const inApp = (ua: string) => /Android/i.test(ua) && /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|\bLine\/|; wv\)/i.test(ua);
export const howOf = (ua: string, installed: boolean, ready: boolean): How => installed ? 'done' : inApp(ua) ? 'chrome' : ready ? 'ready' : 'menu';
/** 안드로이드에서 크롬으로 여는 주소. 크롬이 없으면 원래 주소로 */
export const chromeUrl = (href: string) => { const u = new URL(href); u.hash = ''; return `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=${u.protocol.slice(0, -1)};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(u.href)};end`; };

let ev: Prompt | null = null, done = false;
export function watchInstall(changed: () => void) {
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ev = e as Prompt; changed(); });
  addEventListener('appinstalled', () => { ev = null; done = true; changed(); });
}
export const how = () => howOf(navigator.userAgent, done || matchMedia('(display-mode: standalone)').matches || (matchMedia('(display-mode: fullscreen)').matches && !document.fullscreenElement) || (navigator as Navigator & { standalone?: boolean }).standalone === true, !!ev);
/** 설치 창을 띄움. 한 번 쓴 창은 다시 못 써서 비움. 설치를 골랐으면 true */
export async function askInstall() { const e = ev; if (!e) return false; ev = null; await e.prompt(); return (await e.userChoice).outcome === 'accepted'; }
