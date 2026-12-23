// 소리 입구(94-소리): 켜기·음량·구역. 바탕 synth, 효과음 sfx, 목소리 voice, 배경음 music(악보 mood), 지역 소리 ambient
// CC0 녹음(타격·발소리·동전 등, docs/credits.md)을 먼저 쓰고, 없거나 못 불러오면 합성으로 대신한다
import { boot, bufs, lead, leadOf, now, room, X } from './synth';
import { ear, play } from './sfx';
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
    ac = new AC(); X.lite = matchMedia('(pointer: coarse)').matches; boot(ac);   // 휴대폰은 현악 겹을 줄임
    room(roomOf(ear.z)); applyVol(); loadSamples(); timer ||= window.setInterval(schedule, 120);
  }
  if (ac.state === 'suspended') ac.resume().catch(() => { });
}
export function setVol(k: 'bgm' | 'sfx' | 'amb', v: number) { vol[k] = v; applyVol(); try { localStorage.setItem(KEY, JSON.stringify(vol)); } catch { /* 무시 */ } }
function applyVol() { if (!ac) return; const t = now(); for (const [g, v] of [[X.sfx, vol.sfx], [X.rev, vol.sfx], [X.bgm, vol.bgm * .68], [X.bgmRev, vol.bgm * .68], [X.amb, vol.amb]] as const) g.gain.setTargetAtTime(v, t, .02); }
export function pause(on: boolean) { if (!ac) return; if (on) ac.suspend().catch(() => { }); else ac.resume().catch(() => { }); }

/* ---------- 녹음 소리: 파일 이름 끝 숫자를 뺀 것이 묶음 (hit_f0, hit_f1 → hit_f) ---------- */
const URLS = import.meta.glob('../assets/sfx/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
function loadSamples() {
  for (const [p, u] of Object.entries(URLS)) {
    const g = p.split('/').pop()!.replace(/\d*\.mp3$/, '');
    fetch(u).then(r => r.arrayBuffer()).then(a => ac!.decodeAudioData(a)).then(b => { lead.set(b, leadOf(b.getChannelData(0), b.sampleRate)); (bufs[g] ||= []).push(b); }).catch(() => { /* 합성으로 대신 */ });
  }
}
/** 불러온 녹음 묶음 수 (테스트용) */
export const loaded = () => Object.keys(bufs).length;
/** k 소리 종류, v 등급·지면·무기 등 숫자, mk 몬스터 종류, at 소리 난 자리(칸). 자리가 있으면 방향과 거리가 들림 */
export function sfx(k: string, v = 0, mk = '', at?: { x: number; y: number } | null) { if (ac?.state === 'running' && vol.sfx > 0) play(k, v, mk, at); }
/** 듣는 자리(주인공) */
export function setEar(x: number, y: number) { ear.x = x; ear.y = y; }
export function setZone(z: number) { ear.z = z; M.setZone(z); if (ac) room(roomOf(z)); }
let boss = false;
/** 11 보스전 곡 켜기/끄기 */
export function setBoss(on: boolean) { boss = on; M.setBoss(on); }
function schedule() { if (ac?.state !== 'running') return; if (vol.amb > 0 && !boss) ambTick(); if (vol.bgm > 0) M.tick(); }
