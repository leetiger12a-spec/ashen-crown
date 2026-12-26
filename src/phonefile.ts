// 폰 파일 자동 저장(214). 브라우저 저장은 그대로 두고, 고른 파일 하나에도 같은 저장 코드(AC1-…)를 적음.
// 파일 내용이 내가 마지막에 적은 것과 다르면(다른 브라우저가 적었거나 다른 캐릭터) 덮지 않고 물어봄.
import { decodeSave } from './game/savecode.ts';
type Perm = 'granted' | 'prompt' | 'denied';
export type FH = { name: string; getFile(): Promise<{ text(): Promise<string> }>; createWritable(): Promise<{ write(t: string): Promise<void>; close(): Promise<void>; abort?(): Promise<void> }>; queryPermission(o: { mode: 'readwrite' }): Promise<Perm>; requestPermission(o: { mode: 'readwrite' }): Promise<Perm> };
export type Look = { cls: string; lv: number; ts: number };
/** no 브라우저가 못 함 · off 안 이음 · ask 허용이 필요 · on 저장 중 · clash 파일이 더 나아갔거나 다름 · err 못 적음 */
export type St = 'no' | 'off' | 'ask' | 'on' | 'clash' | 'err';
export type Env = {
  can: boolean; okCls: (c: string) => boolean; now(): number;
  store: { get(): Promise<FH | null>; set(h: FH): Promise<void>; del(): Promise<void> };
  /** 지금 이 창이 저장해도 되는지(다른 창에서 열었거나 불러오는 중이면 아님) */ live(): boolean;
  /** 브라우저에 저장된 지금 슬롯의 코드 */ mine(): string;
};
export const lookOf = (code: string, okCls?: (c: string) => boolean): Look | null => { const d = decodeSave(code, okCls); return d ? { cls: d.cls, lv: d.lv, ts: Number(JSON.parse(d.json).ts) || 0 } : null; };
/** 켤 때: 파일을 덮어도 되는지. 직업이 다르거나, 레벨이 높거나, 더 나중에 저장됐으면 물어봄 */
export const fileAhead = (file: Look, mine: Look | null) => !mine || file.cls !== mine.cls || file.lv > mine.lv || file.ts > mine.ts + 1000;

export class PhoneFile {
  st: St; name = ''; at = 0; why = ''; other: (Look & { code: string }) | null = null;
  onChange: (st: St) => void = () => { };
  private e: Env; private h: FH | null = null; private last: string | null = null; private first: Look | null = null; private busy: Promise<void> = Promise.resolve(); private fails = 0;
  constructor(e: Env) { this.e = e; this.st = e.can ? 'off' : 'no'; }
  private set(st: St, why = '') { const c = st !== this.st || why !== this.why; this.st = st; this.why = why; if (c) this.onChange(st); }
  private run(f: () => Promise<void>) { return this.busy = this.busy.then(f, f).catch(() => this.set('err', '파일을 읽거나 적지 못함')); }
  /** 켤 때 한 번. first: 이 창이 저장하기 전에 읽은 브라우저 저장 */
  start(first: string) { return this.run(async () => { if (!this.e.can) return; this.first = lookOf(first); this.h = await this.e.store.get().catch(() => null); if (!this.h) return; this.name = this.h.name; if (await this.h.queryPermission({ mode: 'readwrite' }) !== 'granted') return this.set('ask'); await this.check(false); }); }
  /** 사용자가 누른 순간에만 부를 수 있음(브라우저 규칙) */
  resume() { const h = this.h; if (!h || this.st !== 'ask') return Promise.resolve(); const p = h.requestPermission({ mode: 'readwrite' }); return this.run(async () => { if (await p === 'granted') await this.check(false); }); }
  /** 고른 파일을 이음. 안에 저장이 있으면 늘 물어봄 */
  link(h: FH) { return this.run(async () => { this.h = h; this.name = h.name; this.last = null; this.at = 0; await this.e.store.set(h); if (await h.queryPermission({ mode: 'readwrite' }) !== 'granted' && await h.requestPermission({ mode: 'readwrite' }) !== 'granted') return this.set('ask'); await this.check(true); }); }
  unlink() { return this.run(async () => { this.h = null; this.last = null; this.other = null; this.name = ''; await this.e.store.del(); this.set('off'); }); }
  /** 파일의 캐릭터를 버리고 지금 캐릭터로 */
  keepMine() { return this.run(async () => { if (this.st !== 'clash' || !this.other) return; this.last = this.other.code; this.other = null; this.set('on'); await this.write(); }); }
  save() { return this.st === 'on' ? this.run(() => this.write()) : Promise.resolve(); }
  private async read() { return (await (await this.h!.getFile()).text()).trim(); }
  private async check(ask: boolean) {
    let t: string; try { t = await this.read(); } catch { return this.set('err', '파일을 찾지 못함. 다시 이어 주세요'); }
    if (t) { const f = lookOf(t, this.e.okCls); if (!f) return this.set('err', '게임 저장 파일이 아니라서 적지 않음'); if (ask || fileAhead(f, this.first)) { this.other = { ...f, code: t }; return this.set('clash'); } }
    this.last = t; this.set('on'); await this.write();
  }
  private async write() {
    if (this.st !== 'on' || !this.h || !this.e.live()) return;
    try {
      const t = await this.read(); if (t && t !== this.last) { const f = lookOf(t, this.e.okCls); if (!f) return this.set('err', '게임 저장 파일이 아니라서 적지 않음'); this.other = { ...f, code: t }; return this.set('clash'); }
      const code = this.e.mine(); if (!code || !this.e.live() || code === t) return;
      const w = await this.h.createWritable(); try { await w.write(code); await w.close(); } catch (e) { await w.abort?.().catch(() => { }); throw e; }   // close 때 한꺼번에 바뀌므로 적다 끊겨도 옛 내용이 남음
      this.last = code; this.at = this.e.now(); this.fails = 0;
    } catch (e) { const n = (e as Error).name; if (n === 'NotAllowedError') return this.set('ask'); if (n === 'NotFoundError') return this.set('err', '파일을 찾지 못함. 다시 이어 주세요'); if (++this.fails >= 3) this.set('err', '파일에 적지 못함'); }
  }
}

type Pick = { showSaveFilePicker?: (o: object) => Promise<FH>; showOpenFilePicker?: (o: object) => Promise<FH[]> };
const W = globalThis as unknown as Pick, types = [{ description: '잿빛 왕관 저장', accept: { 'text/plain': ['.txt'] } }];
export const canFile = () => !!W.showSaveFilePicker && !!W.showOpenFilePicker;
export const pickNew = (suggestedName: string) => W.showSaveFilePicker!({ suggestedName, types });
export const pickOld = async () => (await W.showOpenFilePicker!({ types, multiple: false }))[0];
/** 파일 표는 글자가 아니라서 localStorage 가 아닌 IndexedDB 에 둠. 슬롯마다 하나 */
export function handleStore(slot: number): Env['store'] {
  const db = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('ashen-crown-file', 1); r.onupgradeneeded = () => r.result.createObjectStore('h'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const go = async <T>(m: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest) => { const d = await db(); try { return await new Promise<T>((ok, no) => { const r = f(d.transaction('h', m).objectStore('h')); r.onsuccess = () => ok(r.result as T); r.onerror = () => no(r.error); }); } finally { d.close(); } };
  return { get: async () => await go<FH | undefined>('readonly', s => s.get(slot)) ?? null, set: async h => { await go('readwrite', s => s.put(h, slot)); }, del: async () => { await go('readwrite', s => s.delete(slot)); } };
}
