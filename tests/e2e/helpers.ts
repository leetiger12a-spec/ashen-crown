// 브라우저 테스트 공통: 빌드 결과(dist)를 vite preview 로 띄우고 Playwright 로 연다.
import { FORMS } from '../../src/data/balance.ts';
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { chromium, devices, type Browser, type Page } from 'playwright';

export const PORT = +(process.env.PORT || 4179), URL = `http://localhost:${PORT}/`;
export const KEY = 'ashen-crown-iso-v1';
let server: ChildProcess | null = null;

// dist 가 src 보다 오래되면 바꾼 코드가 시험되지 않음 → 멈춤
function checkFresh() {
  const newest = (d: string): number => readdirSync(d, { withFileTypes: true }).reduce((m, e) => Math.max(m, e.isDirectory() ? newest(`${d}/${e.name}`) : statSync(`${d}/${e.name}`).mtimeMs), 0);
  let built = 0; try { built = statSync('dist/index.html').mtimeMs; } catch { /* 빌드 없음 */ }
  if (newest('src') > built) throw new Error('dist 가 src 보다 오래됨: 먼저 npm run build');
}
export async function startServer() {
  checkFresh();
  server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock'], { stdio: 'ignore' });
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(URL)).ok) return; } catch { /* 아직 안 뜸 */ }
    await new Promise(r => setTimeout(r, 200));
  }
  throw new Error('vite preview 가 뜨지 않음 (먼저 npm run build)');
}
export function stopServer() { server?.kill(); server = null; }

// WebGL 은 소프트웨어 렌더링(GPU 없는 환경)
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
export const launch = () => chromium.launch({ args: ARGS });
/** 235 보통 창(프로필이 있는 브라우저). launch 의 새 화면은 모두 비밀 창인데, 크롬 153 은 비밀 창에서 IndexedDB 에 둔 파일 표를 꺼내면 브라우저째 꺼짐(게임 없이 빈 화면에서도). 플레이는 보통 창에서 하므로 파일 시험은 이쪽으로. 화면을 닫으면 브라우저도 닫힘(시험이 중간에 떨어지면 closeProfiles 가 닫음) */
const live = new Set<{ close(): Promise<void> }>(); export const closeProfiles = async () => { for (const c of live) await c.close().catch(() => { }); };
export const profile = () => ({ newContext: async (o: object) => { const dir = mkdtempSync(`${tmpdir()}/ac-`), c = await chromium.launchPersistentContext(dir, { args: ARGS, ...o }); live.add(c); c.on('close', () => { live.delete(c); rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); }); return c; } }) as unknown as Browser;

/** 저장본을 심고 게임을 연다. save 가 null 이면 새 게임. errs 에 페이지 오류가 쌓인다 */
export async function open(b: Browser, save: object | null, phone: boolean | 'portrait' = false, query = ''): Promise<{ page: Page; errs: string[] }> {
  const ctx = await b.newContext(phone === 'portrait' ? { ...devices['Pixel 7'] } : phone ? { ...devices['Pixel 7 landscape'] } : { viewport: { width: 640, height: 360 } });
  await ctx.addInitScript(([key, s]) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1'); localStorage.clear();
    if (s) localStorage.setItem(key as string, JSON.stringify(s));
  }, [KEY, save] as const);
  const page = await ctx.newPage(), errs: string[] = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (/WebGLProgram: Shader Error/.test(m.text())) errs.push(m.text().slice(0, 500)); });   // 재질 코드가 틀리면 그 물체만 조용히 안 보임
  // 기본 화면이 3D 로 바뀜(12-11). 3D 를 고른 시험이 아니면 2D(?2d)로 연다
  const q = /[?&]3d(&|$)/.test(query) ? query : query ? query + '&2d' : '?2d';
  await page.goto(URL + q, { waitUntil: 'domcontentloaded' });   // 바깥 글꼴 서버가 느리면 load 가 30초를 넘김(12-31). 준비는 아래에서 게임이 뜰 때까지 기다려 봄
  await page.waitForFunction(() => (window as any).__game && !document.getElementById('loading'), null, { timeout: 120000 });
  // 주인공 3D 시트는 로딩 화면이 끝난 뒤 따로 불러 굽는다. CI 는 소프트웨어 GPU 라 굽는 동안 화면이 수십 초 멈춰 버튼 누르기가 시간 초과 → 다 구울 때까지 기다린다(저장본이 있을 때만: 새 게임은 직업 고르기 전)
  if (save) await page.waitForFunction(() => !!(window as any).__game.scene.hero, null, { timeout: 120000 });
  return { page, errs };
}

export const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
/** 테스트용 저장본 */
/** 시뮬용(201): 그 레벨에서 쓸 수 있는 가장 높은 변신을 계속 켠 저장 조각 */
export const formSave = (on: boolean, lv: number) => { const f = on ? [...FORMS].reverse().find(f => lv >= f.lv) : undefined; return f ? { form: f.id, bufs: { form: 1e5 } } : {}; };
export const saveOf = (o: object) => ({ cls: 'knight', lv: 10, xp: 0, hp: 9999, mp: 9999, gold: 0, wep: { id: 'sword', e: 0, g: 0 }, arm: { id: 'leather', e: 0, g: 0 }, inv: { red: 50, blue: 50 }, gear: [], q: { i: 99, c: 0 }, daily: { date: today(), prog: {}, got: {} }, att: { day: 2, date: today() }, ts: Date.now(), kills: 0, x: 50.5, y: 20.5, ...o });
