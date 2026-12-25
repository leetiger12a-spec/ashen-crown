// 202 창 글 줄이기: 설명 문장이 창 코드에 다시 쌓이지 않게 지킴(docs/design/202-less-text.md)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { TIPS, HELP_BASIC, HELP_CONT } from '../../src/data/tips.ts';

const M = readFileSync('src/main.ts', 'utf8'), noCom = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/ .*$/gm, '$1'), len = (s: string) => s.replace(/\s/g, '').length;
/** 창 코드: 엔딩 이야기(글을 읽는 창)와 알림은 빼고 */
const code = noCom(M.slice(M.indexOf('/* ---------- 패널 ---------- */'), M.indexOf("if (pmode === 'end2')")) + M.slice(M.indexOf("if (pmode === 'help' && tab)"), M.indexOf('function moreHint()')));

test('202 창 코드에 26자 넘게 이어진 문장이 없음(설명은 data/tips.ts 로)', () => {
  assert.ok(code.length > 30000, '창 코드를 찾음');
  const long = (code.match(/[가-힣][가-힣\s\d.,·()~%:「」…—!?+-]*/g) ?? []).filter(s => len(s) > 26);
  assert.deepEqual(long, []);
});
test('202 ? 단추가 가리키는 설명이 모두 있고, 모든 설명이 창이나 도움말에서 열림', () => {
  const used = new Set([...M.matchAll(/\b(?:qm|tip|tl|hd|opt)\('([a-z0-9]+)'/g)].map(x => x[1])), dyn = ['hlog'];
  for (const k of used) assert.ok(TIPS[k] || dyn.includes(k), `설명 없음: ${k}`);
  for (const k of [...HELP_BASIC, ...HELP_CONT]) assert.ok(TIPS[k], `도움말에 없는 설명: ${k}`);
  for (const k in TIPS) assert.ok(used.has(k) || HELP_BASIC.includes(k) || HELP_CONT.includes(k), `아무 데서도 안 열림: ${k}`);
  for (const [k, t] of Object.entries(TIPS)) { assert.ok(t.n && t.d && !/undefined|NaN/.test(t.d), k); assert.ok(len(t.d) <= 230, `${k} ${len(t.d)}자`); }
});
test('202 화면 왼쪽 알림은 36자 안(보상 목록은 빼고)', () => {
  const long: string[] = [];
  for (const f of ['src/main.ts', ...readdirSync('src/game').map(x => `src/game/${x}`)]) for (const m of readFileSync(f, 'utf8').matchAll(/msg\((`[^`]*`|'[^']*')/g)) {
    if (/경험치|골드/.test(m[1])) continue; const t = m[1].replace(/\$\{[^{}]*(\{[^{}]*\}[^{}]*)*\}/g, '00').slice(1, -1); if (t.length > 36) long.push(`${f}: ${t}`);
  }
  assert.deepEqual(long, []);
});
