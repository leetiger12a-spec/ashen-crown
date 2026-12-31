// 270 가족 계정: 파이어베이스와 주고받기. 꾸러미(SDK) 없이 REST 만 씀 → 받을 코드가 거의 없음. 모두 POST 라 서비스 워커 캐시에 걸리지 않음(sw.js 는 GET 만 봄).
export interface FbCfg { apiKey: string; authDomain: string; projectId: string; emu?: string }
export type Val = null | boolean | number | string | Date | Val[] | { [k: string]: Val };
type Raw = Record<string, unknown>;
export interface Doc { id: string; ut: string; d: Record<string, Val> }
/** set = 통째로 · mask 를 주면 그 칸만 · now = 서버 시각을 넣을 칸 · inc = 더할 칸 · ut = 이 판일 때만 · exists */
export interface Wr { path: string; d?: Record<string, Val>; mask?: string[]; now?: string[]; inc?: Record<string, number>; ut?: string; exists?: boolean; del?: boolean }

/** kind: off 인터넷 없음 · srv 서버 쪽 문제·한도 · auth 로그인이 풀림 · deny 규칙이 막음 · clash 판이 다름 · bad 그 밖 */
export class FbErr extends Error { kind: 'off' | 'srv' | 'auth' | 'deny' | 'clash' | 'bad'; code: string; constructor(kind: FbErr['kind'], code: string) { super(code); this.kind = kind; this.code = code; } }

export const enc = (v: Val): Raw => v === null ? { nullValue: null } : v instanceof Date ? { timestampValue: v.toISOString() } : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } }
  : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'string' ? { stringValue: v } : typeof v === 'number' ? Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v } : { mapValue: { fields: encF(v) } };
export const encF = (o: Record<string, Val>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)]));
export const dec = (r: Raw): Val => {
  if ('stringValue' in r) return r.stringValue as string; if ('integerValue' in r) return Number(r.integerValue); if ('doubleValue' in r) return Number(r.doubleValue); if ('booleanValue' in r) return !!r.booleanValue;
  if ('timestampValue' in r) return new Date(r.timestampValue as string); if ('arrayValue' in r) return ((r.arrayValue as { values?: Raw[] }).values ?? []).map(dec); if ('mapValue' in r) return decF((r.mapValue as { fields?: Record<string, Raw> }).fields ?? {}); return null;
};
export const decF = (f: Record<string, Raw>) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, dec(v)])) as Record<string, Val>;
const doc = (x: { name: string; updateTime: string; fields?: Record<string, Raw> }): Doc => ({ id: x.name.split('/').pop()!, ut: x.updateTime, d: decF(x.fields ?? {}) });

const kindOf = (st: number, code: string): FbErr['kind'] => st === 429 || st >= 500 || /QUOTA|RESOURCE_EXHAUSTED|TOO_MANY/.test(code) ? 'srv' : /FAILED_PRECONDITION|ALREADY_EXISTS|ABORTED/.test(code) || st === 409 ? 'clash'
  : st === 401 || /TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN|MISSING_REFRESH|INVALID_ID_TOKEN/.test(code) ? 'auth' : st === 403 ? 'deny' : 'bad';

export interface Sess { uid: string; rt: string; id: string; exp: number }
export class Fb {
  cfg: FbCfg; s: Sess | null = null; private f: typeof fetch; /** 로그인이 새로 고쳐졌을 때(적어 두기) */ onSess: (s: Sess) => void = () => { }; /** 서버가 알려 준 시각 */ onTime: (ms: number) => void = () => { };
  constructor(cfg: FbCfg, f: typeof fetch = (...a) => fetch(...a)) { this.cfg = cfg; this.f = f; }
  private url(k: 'id' | 'tok' | 'db') { const e = this.cfg.emu; return k === 'db' ? `${e ? `http://${e}:8080` : 'https://firestore.googleapis.com'}/v1/projects/${this.cfg.projectId}/databases/(default)/documents` : `${e ? `http://${e}:9099/` : 'https://'}${k === 'id' ? 'identitytoolkit' : 'securetoken'}.googleapis.com/v1`; }
  private async post(url: string, body: unknown, o: { auth?: string; form?: boolean; keep?: boolean; ms?: number } = {}): Promise<unknown> {
    const c = new AbortController(), t = setTimeout(() => c.abort(), o.ms ?? 12000); let r: Response;
    try { r = await this.f(url, { method: 'POST', signal: c.signal, keepalive: !!o.keep, headers: { 'Content-Type': o.form ? 'application/x-www-form-urlencoded' : 'application/json', ...(o.auth ? { Authorization: 'Bearer ' + o.auth } : {}) }, body: o.form ? String(body) : JSON.stringify(body) }); }
    catch { throw new FbErr('off', 'NETWORK'); } finally { clearTimeout(t); }
    let j: unknown = null; try { j = await r.json(); } catch { /* 빈 답 */ }
    if (r.ok) return j; const e = ((Array.isArray(j) ? j[0] : j) as { error?: { message?: string; status?: string } } | null)?.error, code = (url.includes('/databases/') ? e?.status : /^[A-Z_]+/.exec(e?.message ?? '')?.[0]) || String(r.status);   // 로그인 쪽은 message 첫 낱말, 저장 쪽은 status 가 까닭
    throw new FbErr(kindOf(r.status, code), code);
  }
  private take(j: { localId: string; idToken: string; refreshToken: string; expiresIn: string }): Sess { return { uid: j.localId, id: j.idToken, rt: j.refreshToken, exp: performance.now() + (+j.expiresIn - 120) * 1000 }; }
  private set(s: Sess) { this.s = s; this.onSess(s); return s; }
  async signIn(email: string, password: string) { return this.set(this.take(await this.post(`${this.url('id')}/accounts:signInWithPassword?key=${this.cfg.apiKey}`, { email, password, returnSecureToken: true }) as never)); }
  /** 새 계정. 지금 로그인은 그대로 둠(운영자가 아이 계정을 만들 때) */
  async signUp(email: string, password: string) { return this.take(await this.post(`${this.url('id')}/accounts:signUp?key=${this.cfg.apiKey}`, { email, password, returnSecureToken: true }) as never); }
  /** 다른 로그인을 확인만(지금 로그인은 그대로) */
  async peek(email: string, password: string) { return this.take(await this.post(`${this.url('id')}/accounts:signInWithPassword?key=${this.cfg.apiKey}`, { email, password, returnSecureToken: true }) as never); }
  adopt(uid: string, rt: string) { this.s = { uid, rt, id: '', exp: 0 }; }
  private busy: Promise<string> | null = null;
  async token(ms?: number): Promise<string> {
    if (!this.s) throw new FbErr('auth', 'NO_SESSION'); if (this.s.id && performance.now() < this.s.exp) return this.s.id;
    return this.busy ??= (async () => { try { const j = await this.post(`${this.url('tok')}/token?key=${this.cfg.apiKey}`, new URLSearchParams({ grant_type: 'refresh_token', refresh_token: this.s!.rt }), { form: true, ms }) as { id_token: string; refresh_token: string; expires_in: string; user_id: string };
      return this.set({ uid: j.user_id, id: j.id_token, rt: j.refresh_token, exp: performance.now() + (+j.expires_in - 120) * 1000 }).id; } finally { this.busy = null; } })();
  }
  private name(p: string) { return `projects/${this.cfg.projectId}/databases/(default)/documents/${p}`; }
  /** 여러 문서 한 번에. 없는 것은 null. 하나라도 못 보는 것이면 통째로 deny */
  async get(paths: string[], ms?: number): Promise<(Doc | null)[]> {
    const j = await this.post(`${this.url('db')}:batchGet`, { documents: paths.map(p => this.name(p)) }, { auth: await this.token(ms), ms }) as { found?: Parameters<typeof doc>[0]; missing?: string; readTime?: string }[], m = new Map<string, Doc>();
    for (const x of j) { if (x.found) m.set(x.found.name, doc(x.found)); if (x.readTime) this.onTime(Date.parse(x.readTime)); } return paths.map(p => m.get(this.name(p)) ?? null);
  }
  /** 한 묶음의 문서들. 이름(id) 순. from 부터, last 개 */
  async list(path: string, o: { from?: string; last?: number } = {}): Promise<Doc[]> {
    const i = path.lastIndexOf('/'), up = i < 0 ? '' : '/' + path.slice(0, i), key = (id: string) => ({ referenceValue: this.name(`${path}/${id}`) }), nm = { fieldPath: '__name__' };
    const q: Raw = { from: [{ collectionId: path.slice(i + 1) }], orderBy: [{ field: nm, direction: 'ASCENDING' }], limit: o.last ?? 100, ...(o.from ? { where: { fieldFilter: { field: nm, op: 'GREATER_THAN_OR_EQUAL', value: key(o.from) } } } : {}) };
    const j = await this.post(`${this.url('db')}${up}:runQuery`, { structuredQuery: q }, { auth: await this.token() }) as { document?: Parameters<typeof doc>[0]; readTime?: string }[]; for (const x of j) if (x.readTime) this.onTime(Date.parse(x.readTime)); return j.filter(x => x.document).map(x => doc(x.document!));
  }
  /** 한꺼번에 쓰기(모두 되거나 모두 안 됨). 돌려주는 값 = 문서마다 새 판 */
  async commit(ws: Wr[], o: { keep?: boolean } = {}): Promise<string[]> {
    const writes = ws.map(w => { const pre = w.ut ? { currentDocument: { updateTime: w.ut } } : w.exists !== undefined ? { currentDocument: { exists: w.exists } } : {}; if (w.del) return { delete: this.name(w.path), ...pre };
      const tr = [...(w.now ?? []).map(fieldPath => ({ fieldPath, setToServerValue: 'REQUEST_TIME' })), ...Object.entries(w.inc ?? {}).map(([fieldPath, n]) => ({ fieldPath, increment: { integerValue: String(n) } }))];
      return { update: { name: this.name(w.path), fields: encF(w.d ?? {}) }, ...(w.mask ? { updateMask: { fieldPaths: w.mask } } : {}), ...(tr.length ? { updateTransforms: tr } : {}), ...pre }; });
    const j = await this.post(`${this.url('db')}:commit`, { writes }, { auth: o.keep && this.s?.id ? this.s.id : await this.token(), keep: o.keep }) as { commitTime?: string; writeResults?: { updateTime?: string }[] };
    if (j.commitTime) this.onTime(Date.parse(j.commitTime)); return ws.map((_, i) => j.writeResults?.[i]?.updateTime ?? j.commitTime ?? '');
  }
}

/* ---------- 아이디 로그인 ---------- */
/** 받을 수 없는 메일 주소(진짜 메일이 아님). 아이에게 메일을 묻지 않음 */
export const DOM = 'id.ashen-crown.invalid';
export const cleanId = (s: string) => s.trim().toLowerCase();
export const okId = (s: string) => /^[a-z][a-z0-9]{2,11}$/.test(s);
export const okPw = (s: string) => s.length >= 6 && s.length <= 40;
/** 비밀번호를 잊으면 운영자가 새로 정하는데, 무료 요금제에선 남의 비밀번호를 바꿀 수 없어 같은 아이디로 새 로그인을 만들어 이어 줌.
 *  어느 로그인인지 묻지 않아도 알게 비밀번호에서 0~15 한 칸을 정함(비밀번호를 알아낼 만한 양이 아님) */
export async function mailOf(id: string, pw: string) { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`ac:${id}:${pw}`))); return `${id}.${(h[0] & 15).toString(16)}@${DOM}`; }
