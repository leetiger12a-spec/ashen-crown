// 지역 배경 효과음(80·89): 바람·숲·물·불·동굴·마을·날씨를 코드로 합성
import { ambOf } from './amb';
import { weatherNow } from '../data/weather';
import { X, noise, now, rnd, tone } from './synth';
import { ear } from './sfx';
/* ---------- 80 지역 배경 효과음: 코드 합성(녹음 없음). 구역마다 바람·숲·물·불·동굴·마을 중 하나 ---------- */
let ambT = 0;
function gust(g: number, lo: number, hi: number) { const up = Math.random() < .5; noise({ d: rnd(2.5, 4), g: rnd(g * .6, g), ft: 'lowpass', f: up ? lo : hi, f2: up ? hi : lo, q: .7, at: rnd(.9, 1.5), out: X.amb }); }
function chirp(t: number) { const f = rnd(2400, 4200), n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) tone({ f, f2: f * rnd(.75, 1.3), d: .07, type: 'sine', g: .03, at: .01, t: t + i * .1, out: X.amb }); }
export function ambTick(ahead = .5) {
  if (ambT < now()) ambT = now() + .05;
  const k = ambOf(ear.z);
  while (ambT < now() + ahead) {
    const t = ambT - now(), p = Math.random();
    if (k === 'W') { if (p < .11) gust(.09, 260, 900); }
    else if (k === 'f') { if (p < .05) gust(.04, 300, 800); else if (p < .1) chirp(t); }
    else if (k === 't') { if (p < .03) gust(.03, 300, 700); else if (p < .07) chirp(t); }
    else if (k === 'w') { if (p < .22) noise({ d: rnd(.6, 1.3), g: .045, f: rnd(400, 900), f2: rnd(300, 700), q: 2, at: .3, t, out: X.amb }); else if (p < .27) tone({ f: rnd(500, 800), f2: rnd(1000, 1500), d: .05, type: 'sine', g: .025, t, out: X.amb }); }
    else if (k === 'F') { for (let i = 0; i < 3; i++) if (Math.random() < .17) noise({ d: rnd(.015, .04), g: rnd(.03, .07), ft: 'highpass', f: rnd(2500, 5000), t: t + Math.random() * .25, out: X.amb }); if (p < .07) noise({ d: rnd(1.8, 3), g: .07, ft: 'lowpass', f: 220, f2: 140, at: .8, t, out: X.amb }); }
    else if (k === 'c') { if (p < .045) { const f = rnd(1400, 2300); tone({ f, f2: f * .6, d: .12, type: 'sine', g: .04, t, out: X.amb }); tone({ f, f2: f * .6, d: .12, type: 'sine', g: .015, t: t + .28, out: X.amb }); } else if (p < .1) noise({ d: rnd(2.5, 3.5), g: .05, ft: 'lowpass', f: 160, f2: 120, at: 1.2, t, out: X.amb }); }
    const wx = weatherNow(ear.z);   // 89 날씨 소리: 비는 쏴 하는 잔소리, 눈은 낮은 바람
    if (wx === 'rain') noise({ d: rnd(.45, .7), g: .035, ft: 'bandpass', f: rnd(2800, 4200), f2: rnd(2200, 3200), q: .6, at: .15, t, out: X.amb });
    else if (wx === 'snow' && p > .93) gust(.05, 200, 520);
    ambT += .25;
  }
}
