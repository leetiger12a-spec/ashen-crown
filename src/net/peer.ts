// 가족 방의 길(216, 251). 둘을 함께 씀:
//  직접: WebRTC 로 폰끼리. 처음 찾을 때만 PeerJS 무료 안내 서버를 거침(방 번호와 연결 정보만, 별명·게임 내용은 안 감).
//  중계(relay.ts): 공유기가 기기끼리 막거나 안내 서버가 죽었을 때. 폰에서 폰까지 잠근 채로 공개 서버를 거침.
// 손님은 직접을 먼저 해 보고 4초 안에 안 되면 중계도 같이 시작해, 먼저 이어진 쪽을 씀.
import { Peer, type DataConnection } from 'peerjs';
import type { Link, Net, NetErr, Step } from './room.ts';
import { hostRelay, joinRelay, RELAYS } from './relay.ts';
const PRE = 'ashen-crown-room-', HEAD = 4000;
const ls = (k: string) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, port = (k: string) => /^\d+$/.test(ls(k)) ? ls(k) : '';
/** 시험용(이 컴퓨터의 서버만): ac.peer = 안내 서버 포트, ac.relay = 중계 서버 포트, ac.path = "relay" 면 직접 길을 끔 */
const opts = () => { const p = port('ac.peer'); return { debug: 0, ...(p ? { host: 'localhost', port: +p, path: '/', secure: false } : {}), config: { iceServers: p ? [] : [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] } }; };
const relays = () => { const r = port('ac.relay'); return r ? [`ws://localhost:${r}/mqtt`] : port('ac.peer') ? [] : RELAYS; }, noDirect = () => ls('ac.path') === 'relay';
const errOf = (t: string): NetErr => t === 'unavailable-id' ? 'taken' : t === 'peer-unavailable' ? 'none' : t === 'browser-incompatible' ? 'old' : t === 'webrtc' ? 'far' : 'server';
function wrap(c: DataConnection): Link { let shut = false; const l: Link = { via: 'd', send: o => { if (c.open) c.send(o); }, close: () => c.close(), onMsg: () => { }, onClose: () => { } }, end = () => { if (!shut) { shut = true; l.onClose(); } }; c.on('data', d => l.onMsg(d)); c.on('close', end); c.on('error', end); c.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') end(); }); return l; }
/** 서로 알려 준 주소의 수: 안(집 안 주소) · 밖(인터넷 주소). 막힌 까닭을 화면 사진으로 알 수 있게 */
const count = (sdp = '') => { const L = sdp.match(/^a=candidate:.*$/gm) ?? []; return `안${L.filter(x => / typ host/.test(x)).length}밖${L.filter(x => / typ srflx/.test(x)).length}`; };
const iceOf = (c?: DataConnection | null) => { const p = c?.peerConnection; return p ? `${count(p.localDescription?.sdp)}/${count(p.remoteDescription?.sdp)}` : ''; };

function hostDirect(code: string, onLink: (l: Link) => void, step: Step): Promise<() => void> {
  return new Promise((ok, no) => {
    const p = new Peer(PRE + code, opts()); let up = false, dead = false; const t = setTimeout(() => { if (!up) { p.destroy(); no('server'); } }, 12000);
    p.on('open', () => { step({ srv: 'ok' }); if (up) return; up = true; clearTimeout(t); ok(() => { dead = true; p.destroy(); }); });
    p.on('connection', c => c.on('open', () => onLink(wrap(c))));
    p.on('disconnected', () => { if (up && !dead) step({ srv: 'go' }); if (up && !dead) setTimeout(() => { if (!dead && !p.destroyed && p.disconnected) p.reconnect(); }, 3000); });   // 안내 서버와 끊기면 새 가족이 못 들어오므로 다시 이음
    p.on('error', e => { if (up) return; clearTimeout(t); p.destroy(); no(errOf(e.type)); });   // 이미 열린 뒤의 오류는 이어진 가족과 상관없음
  });
}
type Got = { link: Link; stop: () => void };
function joinDirect(code: string, step: Step): { done: Promise<Got>; stop: () => void } {
  const p = new Peer(opts()); let over = false, c: DataConnection | null = null; const note = () => step({ ice: iceOf(c) });
  const end = () => { over = true; clearTimeout(t); clearInterval(look); }; let fail: (k: NetErr) => void = () => { };
  const t = setTimeout(() => fail(!p.open ? 'server' : 'far'), 20000), look = setInterval(() => { if (c?.peerConnection?.remoteDescription) { step({ room: 'ok', dir: 'go' }); note(); } }, 400);
  const done = new Promise<Got>((ok, no) => {
    fail = k => { if (over) return; note(); end(); p.destroy(); no(k); };
    p.on('error', e => fail(errOf(e.type)));
    p.on('open', () => { if (over || c) return; step({ srv: 'ok', room: 'go' }); c = p.connect(PRE + code, { reliable: true, serialization: 'json' }); const my = c; my.on('open', () => { if (over) return; note(); end(); ok({ link: wrap(my), stop: () => p.destroy() }); }); my.on('error', () => fail('far')); my.on('iceStateChanged', s => { if (s === 'failed') fail('far'); }); });
  });
  return { done, stop: () => { if (!over) { note(); end(); p.destroy(); } } };
}
/** 지난번에 중계로 이어진 폰은 다시 이을 때 기다리지 않고 둘 다 시작 */
let lastRelay = '';
export const peerNet: Net = {
  host: async (code, onLink, step) => {
    const urls = relays(); let relayUp = false, seen: () => void = () => { }; const first = new Promise<void>(r => { seen = r; }); step({ srv: noDirect() ? '' : 'go', rel: urls.length ? 'go' : '' });
    const stopR = urls.length ? await hostRelay(code, urls, onLink, n => { relayUp = n > 0; step({ rel: n ? 'ok' : 'no' }); if (n) seen(); }).catch(() => { step({ rel: 'no' }); return () => { }; }) : () => { };
    try { const stopD = noDirect() ? () => { } : await hostDirect(code, onLink, step); if (noDirect()) { await Promise.race([first, new Promise(r => setTimeout(r, 12000))]); if (!relayUp) throw 'server'; } return () => { stopD(); stopR(); }; }
    catch (k) { if (k !== 'taken' && !noDirect()) { step({ srv: 'no' }); if (!relayUp) await Promise.race([first, new Promise(r => setTimeout(r, 6000))]); if (relayUp) return stopR; } stopR(); throw k; }
  },
  join: (code, step) => new Promise((ok, no) => {
    const urls = relays(); let over = false, dErr: NetErr | '' = '', rErr: NetErr | '' = urls.length ? '' : 'server', d: ReturnType<typeof joinDirect> | null = null, r: ReturnType<typeof joinRelay> | null = null, t: ReturnType<typeof setTimeout> | undefined;
    const win = (g: Got, how: 'd' | 'r') => { if (over) { g.stop(); return; } over = true; clearTimeout(t); if (how === 'd') { r?.stop(); step({ room: 'ok', dir: 'ok' }); } else { d?.stop(); step({ room: 'ok', rel: 'ok' }); } lastRelay = how === 'r' ? code : ''; ok(g); };
    /** 둘 다 안 됨: 방을 찾았는데 못 이으면 far, 아무도 방을 못 봤으면 none, 어디에도 못 닿으면 server */
    const lose = () => { if (over || !dErr || !rErr) return; over = true; no(dErr === 'far' ? 'far' : dErr === 'none' || rErr === 'none' ? 'none' : dErr === 'old' && !urls.length ? 'old' : 'server'); };
    const relay = () => { clearTimeout(t); if (over || r || !urls.length) return; step({ rel: 'go' }); r = joinRelay(code, urls); r.done.then(g => win(g, 'r'), k => { rErr = k === 'none' ? 'none' : 'server'; if (!over) step({ rel: 'no' }); lose(); }); };
    if (noDirect()) dErr = 'server'; else { step({ srv: 'go' }); d = joinDirect(code, step); d.done.then(g => win(g, 'd'), k => { dErr = k as NetErr; if (!over) step(k === 'far' ? { dir: 'no' } : k === 'none' ? { room: 'no' } : { srv: 'no' }); relay(); lose(); }); }
    if (noDirect() || lastRelay === code) relay(); else t = setTimeout(relay, HEAD);
  }),
};
