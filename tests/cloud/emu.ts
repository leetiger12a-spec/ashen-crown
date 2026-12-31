// 270 에뮬레이터(진짜 파이어베이스가 아닌 시험용 흉내) 공통. tools/emu.sh 로 돌림
import { readFileSync } from 'node:fs';
import { Fb, mailOf } from '../../src/cloud/rest.ts';
export const PID = 'demo-ashen', HOST = '127.0.0.1', OP = 'op@example.com', CFG = { apiKey: 'fake', authDomain: 'x', projectId: PID, emu: HOST };
export const rules = () => readFileSync('public/setup/firestore.rules', 'utf8').replace('OPERATOR_EMAIL', OP);
export async function wipe() {
  for (const u of [`http://${HOST}:8080/emulator/v1/projects/${PID}/databases/(default)/documents`, `http://${HOST}:9099/emulator/v1/projects/${PID}/accounts`]) { const r = await fetch(u, { method: 'DELETE', headers: { Authorization: 'Bearer owner' } }); if (!r.ok) throw new Error(`비우기 ${r.status}`); }
  const r = await fetch(`http://${HOST}:8080/emulator/v1/projects/${PID}:securityRules`, { method: 'PUT', body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content: rules() }] } }) }), t = await r.text(); if (!r.ok || /"severity":\s*"(ERROR|WARNING)"/.test(t)) throw new Error('규칙 오류: ' + t);
}
/** 구글 로그인 흉내 */
export async function google(email: string, ok = true) {
  const r = await fetch(`http://${HOST}:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=fake`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ requestUri: 'http://localhost', returnSecureToken: true, postBody: 'providerId=google.com&id_token=' + encodeURIComponent(JSON.stringify({ sub: 'g' + email.replace(/\W/g, ''), email, email_verified: ok })) }) }), j = await r.json();
  if (!r.ok) throw new Error(JSON.stringify(j)); const f = new Fb(CFG); f.adopt(j.localId, j.refreshToken); await f.token(); return f;
}
export async function idUser(id: string, pw: string) { const f = new Fb(CFG), m = await mailOf(id, pw); try { await f.signIn(m, pw); } catch { const s = await f.signUp(m, pw); f.adopt(s.uid, s.rt); await f.token(); } return f; }
