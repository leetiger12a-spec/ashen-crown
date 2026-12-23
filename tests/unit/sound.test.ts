// 소리(94-소리): 재질·목소리 갈래표와 배경음 악보 확인
import test from 'node:test';
import assert from 'node:assert/strict';
import { MD } from '../../src/data/defs.ts';
import { mobModel } from '../../src/render3d/models3d.ts';
import { matOf, famOf, groundOf, roomOf } from '../../src/audio/kind.ts';
import { compose, FORM, MOODS, moodOf, pitch, SC, styleOf } from '../../src/audio/mood.ts';
import { AMB, AMB_NAMES } from '../../src/audio/amb.ts';
import { readdirSync, readFileSync } from 'node:fs';

const body = (k: string) => mobModel(k, MD[k as keyof typeof MD], '');
test('맞는 소리·목소리가 몸 모양과 맞는다: 골렘 돌, 갑옷 기사 쇠, 나무 거인 나무, 새·박쥐·정령', () => {
  const want: Record<string, [string, string]> = { golem: ['s', 'stone'], dknight2: ['m', 'knight'], treant: ['w', 'wood'], bird: ['f', 'bird'], bat: ['f', 'bat'], sprite: ['e', 'spirit'] }, seen = new Set<string>();
  for (const k of Object.keys(MD)) { const w = want[body(k)]; if (!w) continue; seen.add(body(k)); if (matOf(k) !== 'g') assert.equal(matOf(k), w[0], k); assert.equal(famOf(k), w[1], k); }
  assert.deepEqual([...seen].sort(), Object.keys(want).sort());
  assert.ok(new Set(Object.keys(MD).map(matOf)).size >= 8); assert.ok(new Set(Object.keys(MD).map(famOf)).size >= 17);
});
test('모든 몬스터의 맞는·쓰러지는·덤비는·쓰러질 때 목소리 녹음이 있고, 효과음 표가 부르는 묶음이 모두 파일로 있다', () => {
  const g = new Set(readdirSync('src/assets/sfx').map(f => f.replace(/\d*\.mp3$/, '')));
  for (const k of Object.keys(MD)) for (const n of ['hit_' + matOf(k), 'die_' + matOf(k), 'v_' + famOf(k), 'x_' + famOf(k)]) assert.ok(g.has(n), `${k}: ${n}`);
  const src = readFileSync('src/audio/sfx.ts', 'utf8'); for (const m of src.matchAll(/smp\('([a-z_A-Z]+)'(?! \+)/g)) assert.ok(g.has(m[1]), m[1]);
  for (const n of ['swing', 'cast', 'boom', 'meteor', 'bow', 'zap', 'rain', 'breath', 'summon', 'splash', 'warp', 'portal', 'coin', 'pick', 'potion', 'open', 'close', 'talk', 'ui', 'slash', 'spin', 'heal', 'lvl', 'win', 'quest', 'enchantOk', 'enchantNo', 'gear', 'gearb', 'gearc', 'geard', 'step_s', 'step_w', 'step_d', 'step_p', 'step_g', 'ouch_m', 'ouch_l', 'fall_m', 'fall_l', 'eff_m', 'eff_l']) assert.ok(g.has(n), n);
  assert.ok(!/createOscillator|tone\(|bell\(/.test(src + readFileSync('src/audio/ambient.ts', 'utf8')), '효과음·지역 소리에 전자음이 없다');
  assert.equal(readdirSync('src/assets/amb').length, Object.keys(AMB_NAMES).length + 3);
});
test('구역마다 울림이 있고 동굴이 들판보다 길게 울리며, 눈밭·물가·돌바닥 발소리가 다르다', () => {
  for (let z = 0; z < AMB.length; z++) assert.ok(roomOf(z)[0] > .5, String(z)); assert.ok(roomOf(5)[0] > roomOf(1)[0] * 2);
  assert.deepEqual([groundOf(1, false), groundOf(0, true), groundOf(11, false), groundOf(4, false), groundOf(6, false)], ['grass', 'stone', 'snow', 'ash', 'wet']);
});
test('배경음 악보: 곡마다 늘 같은 주제, 서로 다른 가락, 강박은 화음 안의 음, 주제 끝은 으뜸음', () => {
  const seen = new Set<string>(), bars = FORM.reduce((a, f) => a + f[1], 0);
  for (let i = 0; i < MOODS.length; i++) {
    const s = compose(i), L = s.notes.filter(n => n.w === 'lead'); assert.deepEqual(s, compose(i)); assert.equal(s.bars, bars); assert.equal(s.prog.length, bars);
    const th = L.filter(n => n.b >= 16 && n.b < 48); assert.ok(th.length >= 8, `${i}: ${th.length}`); seen.add(th.map(n => `${n.b}:${n.n}`).join(' '));
    for (const n of L) { assert.ok(n.b >= 0 && n.b + n.l <= bars * 4 + .01); if (n.b % 4 === 0) { const r = ((n.n - s.prog[n.b / 4]) % 7 + 7) % 7; assert.ok([0, 2, 4].includes(r), `${i} 박 ${n.b}`); } const p = pitch(MOODS[i], n.n, 1); assert.ok(p > 40 && p < 89, `${i} 음 ${p}`); }
    assert.ok([0, 2, 4].includes(((th.at(-1)!.n % 7) + 7) % 7), `${i} 끝음`);
    for (let k = 1; k < s.notes.length; k++) assert.ok(s.notes[k].b >= s.notes[k - 1].b);
  }
  assert.equal(seen.size, MOODS.length); assert.equal(new Set(MOODS.map(styleOf)).size, 5); assert.equal(moodOf(3, true), 8); assert.ok(SC.min);
});
