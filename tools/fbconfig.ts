// 270 파이어베이스 화면에서 복사한 글(const firebaseConfig = { … };)에서 게임이 쓰는 세 값만 뽑음. 하나라도 이상하면 null → 게임은 로그인 없이 열림
export function readConfig(t: string | undefined): { apiKey: string; authDomain: string; projectId: string } | null {
  const g = (k: string) => new RegExp(`["']?\\b${k}["']?\\s*[:=]\\s*["'“”‘’]([^"'“”‘’\\s]+)["'“”‘’]`).exec(t ?? '')?.[1] ?? '', apiKey = g('apiKey'), projectId = g('projectId'), authDomain = g('authDomain') || projectId + '.firebaseapp.com';
  return /^[\w-]{20,}$/.test(apiKey) && /^[a-z0-9-]{4,40}$/.test(projectId) && /^[a-z0-9.-]+$/.test(authDomain) ? { apiKey, authDomain, projectId } : null;
}
