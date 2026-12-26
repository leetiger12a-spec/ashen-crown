// 가족 방의 길(216): WebRTC 로 폰끼리 직접. 처음 찾을 때만 PeerJS 무료 안내 서버를 거침(방 번호와 연결 정보만, 별명·게임 내용은 안 감).
import { Peer, type DataConnection } from 'peerjs';
import type { Link, Net, NetErr } from './room.ts';
const PRE = 'ashen-crown-room-';
/** 시험용: 안내 서버를 내 컴퓨터로(localStorage ac.peer = "9000") */
const opts = () => { let port = ''; try { port = localStorage.getItem('ac.peer') || ''; } catch { /* 기본 서버 */ } return { debug: 0, ...(/^\d+$/.test(port) ? { host: 'localhost', port: +port, path: '/', secure: false } : {}), config: { iceServers: port ? [] : [{ urls: 'stun:stun.l.google.com:19302' }] } }; };
const errOf = (t: string): NetErr => t === 'unavailable-id' ? 'taken' : t === 'peer-unavailable' ? 'none' : t === 'browser-incompatible' ? 'old' : t === 'webrtc' ? 'far' : 'server';
function wrap(c: DataConnection): Link { let shut = false; const l: Link = { send: o => { if (c.open) c.send(o); }, close: () => c.close(), onMsg: () => { }, onClose: () => { } }, end = () => { if (!shut) { shut = true; l.onClose(); } }; c.on('data', d => l.onMsg(d)); c.on('close', end); c.on('error', end); c.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') end(); }); return l; }
export const peerNet: Net = {
  host: (code, onLink, onErr) => new Promise((ok, no) => {
    const p = new Peer(PRE + code, opts()); let up = false, dead = false; const t = setTimeout(() => { if (!up) { p.destroy(); no('server'); } }, 15000);
    p.on('open', () => { if (up) return; up = true; clearTimeout(t); ok(() => { dead = true; p.destroy(); }); });
    p.on('connection', c => c.on('open', () => onLink(wrap(c))));
    p.on('disconnected', () => { if (up && !dead) setTimeout(() => { if (!dead && !p.destroyed && p.disconnected) p.reconnect(); }, 3000); });   // 안내 서버와 끊기면 새 가족이 못 들어오므로 다시 이음
    p.on('error', e => { const k = errOf(e.type); if (up) onErr(k); else { clearTimeout(t); p.destroy(); no(k); } });
  }),
  join: code => new Promise((ok, no) => {
    const p = new Peer(opts()); let done = false; const bad = (k: NetErr) => { if (done) return; done = true; clearTimeout(t); p.destroy(); no(k); }, t = setTimeout(() => bad(p.open ? 'far' : 'server'), 20000);
    p.on('error', e => bad(errOf(e.type)));
    p.on('open', () => { if (done) return; const c = p.connect(PRE + code, { reliable: true, serialization: 'json' }); c.on('open', () => { if (done) return; done = true; clearTimeout(t); ok({ link: wrap(c), stop: () => p.destroy() }); }); c.on('error', () => bad('far')); });
  }),
};
