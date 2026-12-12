// 브라우저 없이 게임 로직(state.ts)을 node 로 돌리기 위한 준비: 확장자 없는 import 에 .ts 를 붙이고, localStorage 를 메모리로 대신한다
import { register } from 'node:module';
if (!globalThis.__tshook) {
  globalThis.__tshook = true;
  register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { if (s.startsWith('.') && !/\\.[a-z]+$/.test(s)) { try { return await n(s + '.ts', c); } catch {} } return n(s, c); }`));
  const m = {}; globalThis.localStorage = { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } };
}
