// 가족 방 시험의 이어 주는 서버: 안내(PeerJS)와 261 중계(작은 MQTT)를 이 컴퓨터에 띄움. AC_PATH=relay 면 직접 길을 끄고 중계만으로
import { PeerServer } from 'peer';
import type { Page } from 'playwright';
import { broker, type Broker } from '../fixtures/broker.ts';
export const RELAY = process.env.AC_PATH === 'relay', T = RELAY ? '중계 ' : '';
let srv: { close(): void } | null = null, bk: Broker | null = null, pp = 0;
export async function startNet(port: number) { pp = port; PeerServer({ host: '127.0.0.1', port, path: '/' }, s => { srv = s as unknown as { close(): void }; }); bk = await broker(port + 1); return bk; }
export function stopNet() { srv?.close(); bk?.close(); }
/** 이 화면이 쓸 서버. how: 직접만(처음 그대로), relay 중계만, both 둘 다 */
export const useNet = (p: Page, how: 'direct' | 'relay' | 'both' = RELAY ? 'relay' : 'direct') => p.evaluate(([a, b, h]) => { localStorage.setItem('ac.peer', a); if (h !== 'direct') localStorage.setItem('ac.relay', b); else localStorage.removeItem('ac.relay'); if (h === 'relay') localStorage.setItem('ac.path', 'relay'); else localStorage.removeItem('ac.path'); }, [String(pp), String(pp + 1), how]);
