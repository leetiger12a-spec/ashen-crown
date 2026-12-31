// 261 바깥 길 재기: 무료 안내 서버·중계 서버가 살아 있고 정말 이어 주는지(시험 컴퓨터에서 진짜 인터넷으로). 병합 시험에는 안 넣음: 남의 서버라 가끔 떨어질 수 있음
import { test } from 'node:test';
import { chromium } from 'playwright';
const PJ = { username: 'peerjs', credential: 'peerjsp' }, OR = { username: 'openrelayproject', credential: 'openrelayproject' };
const TURN: Record<string, object> = {
  'peerjs eu udp': { urls: 'turn:eu-0.turn.peerjs.com:3478', ...PJ }, 'peerjs us udp': { urls: 'turn:us-0.turn.peerjs.com:3478', ...PJ },
  'peerjs eu tcp': { urls: 'turn:eu-0.turn.peerjs.com:3478?transport=tcp', ...PJ }, 'peerjs us tcp': { urls: 'turn:us-0.turn.peerjs.com:3478?transport=tcp', ...PJ },
  'openrelay 80': { urls: 'turn:openrelay.metered.ca:80', ...OR }, 'openrelay 443 tcp': { urls: 'turn:openrelay.metered.ca:443?transport=tcp', ...OR }, 'openrelay static 443': { urls: 'turn:staticauth.openrelay.metered.ca:443', ...OR },
};
const WS = ['wss://nos.lol', 'wss://relay.damus.io', 'wss://ntfy.sh/ashen-probe/ws', 'wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt', 'wss://0.peerjs.com/peerjs?key=peerjs&id=ashen-probe-' + Date.now() + '&token=abc&version=1.5.5'];
test('바깥 길', { timeout: 300000 }, async () => {
  const b = await chromium.launch(), p = await b.newPage(); await p.route('https://leetiger12a-spec.github.io/**', r => r.fulfill({ contentType: 'text/html', body: '<p>x' })); await p.goto('https://leetiger12a-spec.github.io/ashen-crown/');   // 게임과 같은 주소의 빈 쪽
  for (const [n, s] of Object.entries(TURN)) console.log('TURN', n, JSON.stringify(await p.evaluate(async s => {
    const t0 = performance.now(), cf: RTCConfiguration = { iceServers: [s as RTCIceServer], iceTransportPolicy: 'relay' }, a = new RTCPeerConnection(cf), z = new RTCPeerConnection(cf), er: string[] = [], c: string[] = [];
    for (const [x, y] of [[a, z], [z, a]]) { x.onicecandidate = e => { if (e.candidate) { c.push(e.candidate.type + '/' + e.candidate.protocol + '/' + (e.candidate as unknown as { relayProtocol?: string }).relayProtocol); void y.addIceCandidate(e.candidate).catch(() => { }); } }; x.onicecandidateerror = e => er.push(`${(e as RTCPeerConnectionIceErrorEvent).errorCode} ${(e as RTCPeerConnectionIceErrorEvent).errorText}`); }
    const d = a.createDataChannel('x'); z.ondatachannel = e => { e.channel.onmessage = m => e.channel.send(m.data); };
    await a.setLocalDescription(await a.createOffer()); await z.setRemoteDescription(a.localDescription!); await z.setLocalDescription(await z.createAnswer()); await a.setRemoteDescription(z.localDescription!);
    const ok = await new Promise<boolean>(r => { d.onopen = () => r(true); setTimeout(() => r(false), 15000); }), open = Math.round(performance.now() - t0), rt: number[] = [];
    if (ok) for (let i = 0; i < 5; i++) { const t = performance.now(); await new Promise<void>(r => { d.onmessage = () => r(); d.send('x'.repeat(500)); setTimeout(r, 5000); }); rt.push(Math.round(performance.now() - t)); }
    a.close(); z.close(); return { ok, open, rt, c, er: [...new Set(er)].slice(0, 3) };
  }, s)));
  for (const u of WS) console.log('WS', u.slice(0, 40), JSON.stringify(await p.evaluate(u => new Promise(r => { const t0 = performance.now(), w = u.includes('mqtt') ? new WebSocket(u, 'mqtt') : new WebSocket(u); w.onopen = () => { r({ ok: true, ms: Math.round(performance.now() - t0) }); w.close(); }; w.onclose = e => r({ ok: false, code: e.code }); setTimeout(() => r({ ok: false, late: true }), 10000); }), u)));
  await b.close();
});
