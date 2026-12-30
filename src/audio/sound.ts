// 소리 입구(95-소리): 켜기·음량·구역·녹음 받기. 바탕 synth, 효과음·목소리 sfx, 배경음 music(곡표 mood), 지역 소리 ambient
// 효과음·지역 소리·배경음 모두 실제 녹음(출처 docs/credits.md, 만드는 법 tools/audio)
import { boot, bufs, now, room, want, X } from './synth';
import { ear, formGroups, groupsOf, play } from './sfx';
import { roomOf } from './kind';
import { ambTick } from './ambient';
import * as M from './music';
export { setBattle, music } from './music';
const KEY = 'ashen-crown-audio';
export const vol = { bgm: .45, sfx: .8, amb: .6 };   // 80 amb: 지역 배경 효과음
try { Object.assign(vol, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* 기본값 */ }
let ac: AudioContext | null = null, timer = 0;
export function unlock() {
  if (!ac) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ac = new AC(); X.lite = matchMedia('(pointer: coarse)').matches; boot(ac);   // 휴대폰은 곡을 낮은 표본율로 풀어 메모리를 아낌
    room(roomOf(ear.z)); applyVol(); loadSamples(); timer ||= window.setInterval(schedule, 120);
  }
  if (ac.state === 'suspended') ac.resume().catch(() => { });
}
export function setVol(k: 'bgm' | 'sfx' | 'amb', v: number) { vol[k] = v; applyVol(); try { localStorage.setItem(KEY, JSON.stringify(vol)); } catch { /* 무시 */ } }
function applyVol() { if (!ac) return; const t = now(); for (const [g, v] of [[X.sfx, vol.sfx], [X.rev, vol.sfx], [X.bgm, vol.bgm * 1.1], [X.amb, vol.amb]] as const) g.gain.setTargetAtTime(v, t, .02); }
export function pause(on: boolean) { if (!ac) return; if (on) ac.suspend().catch(() => { }); else ac.resume().catch(() => { }); }

/* ---------- 녹음 받기: 파일 이름 끝 숫자를 뺀 것이 묶음 (hit_f0, hit_f1 → hit_f) ---------- */
const URLS = import.meta.glob('../assets/sfx/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const GROUP: Record<string, string[]> = {}; for (const [p, u] of Object.entries(URLS)) (GROUP[p.split('/').pop()!.replace(/\d*\.mp3$/, '')] ||= []).push(u);
/** 몬스터마다 다른 묶음: 그 몬스터를 만날 때 받음(처음 켤 때 받는 양과 메모리를 줄임) */
const LATE = /^(v|x|hit|die|b|bh)_|^roar|^bgather|^bfall/, ASKED = new Set<string>(), queue: string[] = []; let busy = 0;
function need(g: string) { if (ASKED.has(g) || !GROUP[g]) return; ASKED.add(g); queue.push(...GROUP[g].map(u => g + '|' + u)); pump(); }
function pump() {   // 한 번에 6개씩: 게임 그림 받는 길을 막지 않게
  while (busy < 6 && queue.length && ac) { const [g, u] = queue.shift()!.split('|'); busy++;
    fetch(u).then(r => r.arrayBuffer()).then(a => ac!.decodeAudioData(a)).then(b => { (bufs[g] ||= []).push(b); }).catch(() => { /* 이 소리만 조용히 */ }).finally(() => { busy--; pump(); }); }
}
function loadSamples() { want.get = need; for (const g of Object.keys(GROUP)) if (!LATE.test(g)) need(g); for (const g of ['hit_a', 'hit_x', 'hit_c']) need(g); }
/** 근처 몬스터 소리 미리 받기 */
export function near(ks: string[]) { if (ac) for (const k of ks) for (const g of groupsOf(k)) need(g); }
/** 고른 변신의 소리 미리 받기 */
export function nearForm(mon: string) { if (ac && mon) for (const g of formGroups(mon)) need(g); }
/** 모든 묶음 이름(테스트용) */
export const groups = () => Object.keys(GROUP);
/** 불러온 녹음 묶음 수 (테스트용) */
export const loaded = () => Object.keys(bufs).length;
/** k 소리 종류, v 등급·지면·무기 등 숫자, mk 몬스터 종류, at 소리 난 자리(칸). 자리가 있으면 방향과 거리가 들림 */
export function sfx(k: string, v = 0, mk = '', at?: { x: number; y: number } | null) { if (ac?.state !== 'running' || !(vol.sfx > 0)) return; const d = DUCK[k]; if (d) { const g = X.duck.gain, t = now(); g.cancelScheduledValues(t); g.setTargetAtTime(.15, t, .12); g.setTargetAtTime(1, t + d, .7); } play(k, v, mk, at); }
/** 짧은 관현악(레벨 업·승리·쓰러짐)이 나는 동안 배경음을 낮춤(초) */
const DUCK: Record<string, number> = { lvl: 3, win: 5, death: 5 };
/** 듣는 자리(주인공) */
export function setEar(x: number, y: number, cls = ear.cls) { ear.x = x; ear.y = y; ear.cls = cls; }
export function setZone(z: number) { ear.z = z; M.setZone(z); if (ac) room(roomOf(z)); }
let boss = false, night = 0;
/** 밤 정도 0~1: 풀벌레 소리 */
export function setNight(v: number) { night = v; }
/** 11 보스전 곡 켜기/끄기 */
export function setBoss(on: boolean) { boss = on; M.setBoss(on); }
function schedule() { if (ac?.state !== 'running') return; if (vol.amb > 0) ambTick(night, boss); if (vol.bgm > 0) M.tick(); }
export { recent } from './sfx';
