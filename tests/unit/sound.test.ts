// 소리(94-소리): 재질·목소리 갈래표와 배경음 곡표 확인
import test from 'node:test';
import assert from 'node:assert/strict';
import { MD } from '../../src/data/defs.ts';
import { mobModel } from '../../src/render3d/models3d.ts';
import { dieOf, elemOf, matOf, famOf, groundOf, roomOf } from '../../src/audio/kind.ts';
import { HAS_WAR, LEN, trackOf, TRACKS } from '../../src/audio/mood.ts';
import { AMB, AMB_NAMES } from '../../src/audio/amb.ts';
import { DEPTH } from '../../src/data/balance.ts'; import { AURA, BOSS_BEAT } from '../../src/data/aura.ts'; import { BOSS_FX } from '../../src/render3d/bossfx3d.ts';
import { readdirSync, readFileSync, statSync } from 'node:fs';

const body = (k: string) => mobModel(k, MD[k as keyof typeof MD], '');
test('맞는 소리·목소리가 몸 모양과 맞는다: 골렘 돌, 갑옷 기사 쇠, 나무 거인 나무, 새·박쥐·정령', () => {
  const want: Record<string, [string, string]> = { golem: ['s', 'stone'], dknight2: ['m', 'knight'], treant: ['w', 'wood'], bird: ['f', 'bird'], bat: ['f', 'bat'], sprite: ['e', 'spirit'] }, seen = new Set<string>();
  for (const k of Object.keys(MD)) { const w = want[body(k)]; if (!w) continue; seen.add(body(k)); if (matOf(k) !== 'g') assert.equal(matOf(k), w[0], k); assert.equal(famOf(k), w[1], k); }
  assert.deepEqual([...seen].sort(), Object.keys(want).sort());
  assert.ok(new Set(Object.keys(MD).map(matOf)).size >= 8); assert.ok(new Set(Object.keys(MD).map(famOf)).size >= 17);
});
test('모든 몬스터의 맞는·쓰러지는·덤비는·쓰러질 때 목소리 녹음이 있고, 효과음 표가 부르는 묶음이 모두 파일로 있다', () => {
  const g = new Set(readdirSync('src/assets/sfx').map(f => f.replace(/\d*\.mp3$/, '')));
  for (const k of Object.keys(MD)) for (const n of ['hit_' + matOf(k), 'die_' + matOf(k), 'v_' + famOf(k), 'x_' + dieOf(k)]) assert.ok(g.has(n), `${k}: ${n}`);
  const src = readFileSync('src/audio/sfx.ts', 'utf8'); for (const m of src.matchAll(/smp\('([a-z_A-Z]+)'(?! \+)/g)) assert.ok(g.has(m[1]), m[1]);
  for (const n of ['swing', 'cast', 'boom', 'meteor', 'bow', 'zap', 'rain', 'breath', 'summon', 'splash', 'warp', 'portal', 'coin', 'pick', 'potion', 'open', 'close', 'talk', 'ui', 'slash', 'spin', 'heal', 'lvl', 'win', 'quest', 'enchantOk', 'enchantNo', 'gear', 'gearb', 'gearc', 'geard', 'step_s', 'step_w', 'step_d', 'step_p', 'step_g', 'ouch_m', 'ouch_l', 'fall_m', 'fall_l', 'eff_m', 'eff_l']) assert.ok(g.has(n), n);
  assert.ok(!/createOscillator|tone\(|bell\(/.test(src + readFileSync('src/audio/ambient.ts', 'utf8')), '효과음·지역 소리에 전자음이 없다');
  assert.equal(readdirSync('src/assets/amb').length, Object.keys(AMB_NAMES).length + 3);
});
import { isLegend } from '../../src/data/legend.ts';
test('보스마다 등장·쓰러짐·공격 소리가 기운대로 있고, 소리와 그림의 때가 같음', () => {
  const F = readdirSync('src/assets/sfx'), g = new Set(F.map(f => f.replace(/\d*\.mp3$/, ''))); for (const [k, a] of Object.entries(AURA)) { assert.ok(k === 'sgl' /* 181 로웬 성주 */ || k === 'tbo' /* 182 대사제 오르벤 */ || isLegend(k) /* 236 레전드 */ || (MD as Record<string, { boss?: boolean }>)[k]?.boss || DEPTH.boss[+k.slice(1) - 1]?.mk === k, k); assert.ok(g.has('b_' + a) && g.has('bh_' + a), a); } assert.ok(g.has('bgather') && g.has('bfall'));
  assert.equal(BOSS_FX.peak, BOSS_BEAT.peak); assert.equal(BOSS_FX.fall, BOSS_BEAT.fall); for (const f of F) if (/^b(h?_|gather|fall)/.test(f)) assert.ok(statSync('src/assets/sfx/' + f).size < 26000, f);
});
test('구역마다 울림이 있고 동굴이 들판보다 길게 울리며, 눈밭·물가·돌바닥 발소리가 다르다', () => {
  for (let z = 0; z < AMB.length; z++) assert.ok(roomOf(z)[0] > .5, String(z)); assert.ok(roomOf(5)[0] > roomOf(1)[0] * 2);
  assert.deepEqual([groundOf(1, false), groundOf(0, true), groundOf(11, false), groundOf(4, false), groundOf(6, false)], ['grass', 'stone', 'snow', 'ash', 'wet']);
});
test('배경음: 모든 구역에 곡이 있고, 이어진 구역끼리 곡이나 빠르기가 다르며, 곡 파일 길이가 곡표와 맞는다', () => {
  for (let z = 0; z < AMB.length; z++) { const [t, r] = trackOf(z); assert.ok(LEN[t] > 60 && r > .85 && r < 1.1, String(z)); if (z) assert.notDeepEqual(trackOf(z - 1), trackOf(z), String(z)); }
  assert.equal(trackOf(3, true)[0], 'boss'); assert.equal(trackOf(0)[0], 'town'); assert.equal(new Set(AMB.split('').map((_, z) => trackOf(z)[0])).size, TRACKS.length - 1);
  for (const t of TRACKS) for (const f of HAS_WAR(t) ? [t, t + '_war'] : [t]) { const n = statSync(`src/assets/music/${f}.mp3`).size * 8 / (f.endsWith('_war') ? 56000 : 96000); assert.ok(Math.abs(n - LEN[t] - 1.2) < .6, `${f}: ${n}`); }   // 고정 비트율이라 크기로 길이를 앎(앞뒤 여유 1.2초)
});

const PY = readFileSync('tools/audio/sfx.py', 'utf8'), PEOPLE = ['knight', 'chant', 'wail', 'whisper'];
test('223·224 쓰러지는 소리와, 사람이 아닌 몬스터의 덤비는 소리에 사람 목소리를 쓰지 않음. 사람인 몬스터도 아파하는 소리는 안 씀', () => {
  const human = [...PY.matchAll(/(?:^|[;,] ?)(\w+) = (?:lambda \w+: )?O\(f?'(?:VOX|CREAHmn|HMN)/gm)].map(m => m[1]); assert.ok(['wp', 'tr', 'ev', 'ef'].every(h => human.includes(h)));
  const L = PY.split('\n').filter(l => /^(die|fam)\('|^snd\('die_|^each\('hit_/.test(l)); assert.ok(L.length >= 50);
  for (const l of L) { const at = l.slice(0, 30); assert.doesNotMatch(l, /VOX\w*(Hurt|Death|Groan|Scream)|CREAHmn/, at); if (PEOPLE.some(p => l.startsWith(`fam('${p}'`))) continue;
    assert.doesNotMatch(l, /VOX|HMNBrth|C\('(human|scream|hurt|die|grunt|cough|troll)_/, at); for (const h of human) assert.doesNotMatch(l, new RegExp(`\\b${h}\\b[,(]`), `${at}: ${h}`); }
});
test('224 속성 소리: 보스가 아닌 몬스터에게만, 녹음이 있는 기운으로', () => {
  const g = new Set(readdirSync('src/assets/sfx').map(f => f.replace(/\d*\.mp3$/, ''))), src = readFileSync('src/audio/kind.ts', 'utf8'); let n = 0;
  for (const [k, d] of Object.entries(MD) as [string, { boss?: boolean }][]) { const e = elemOf(k); if (!e) continue; n++; assert.ok(!d.boss, k); assert.ok(g.has('bh_' + e), k); }
  const listed = [...src.matchAll(/^  (?:fire|storm|star|holy|wind): .*$/gm)].flatMap(l => [...l[0].matchAll(/: '([a-z ]+)'/g)]).flatMap(m => m[1].split(' ')); assert.equal(new Set(listed).size, listed.length, '두 번 적은 몬스터'); assert.equal(listed.length, n, '없는 몬스터 이름'); assert.ok(n > 100);
  const mix = new Set(Object.keys(MD).map(k => [famOf(k), matOf(k), elemOf(k)].join())); assert.ok(mix.size >= 60, `소리 조합 ${mix.size}`);
});

test('226·228 변신·마법인형·펫·몬스터마다 그림이 있음', async () => {
  const { existsSync } = await import('node:fs'), { FORMS, DOLLS } = await import('../../src/data/balance.ts'), { MD } = await import('../../src/data/defs.ts');
  for (const k of [...FORMS.map(f => 'form_' + f.id), ...DOLLS.map(d => 'doll_' + d.id), 'pet_1', 'pet_2', 'pet_drake', 'pet_owl', 'pet_tort', ...Object.keys(MD).map(k => 'mob_' + k)]) assert.ok(existsSync(`src/assets/look/${k}.webp`), k);
});
