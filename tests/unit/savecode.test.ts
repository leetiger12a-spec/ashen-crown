// 저장 옮기기 코드(사용자 12-12 "저장 옮기기 넣어줘")
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeSave, decodeSave } from '../../src/game/savecode.ts';

const save = JSON.stringify({ cls: 'knight', lv: 25, gold: 210125, wep: { id: 'sword', e: 7, g: 1 }, opt: { hp: .4 }, note: '잿빛 왕관' });

test('내보낸 코드를 그대로 불러오면 같은 저장본', () => {
  const d = decodeSave(encodeSave(save)); assert.ok(d); assert.equal(d.json, save); assert.equal(d.lv, 25); assert.equal(d.cls, 'knight');
});
test('붙여 넣다 생긴 띄어쓰기·줄바꿈은 괜찮음', () => {
  const c = encodeSave(save), messy = '  ' + c.slice(0, 20) + '\n' + c.slice(20, 50) + ' ' + c.slice(50) + '\n';
  assert.equal(decodeSave(messy)?.json, save);
});
test('잘못된 코드는 거부(잘림·한 글자 틀림·다른 글·빈 칸·직업 없음·레벨 이상)', () => {
  const c = encodeSave(save);
  assert.equal(decodeSave(c.slice(0, -6)), null, '끝이 잘림');
  const i = c.length - 10, bad = c.slice(0, i) + (c[i] === 'A' ? 'B' : 'A') + c.slice(i + 1);
  assert.equal(decodeSave(bad), null, '한 글자 틀림');
  assert.equal(decodeSave('안녕하세요'), null); assert.equal(decodeSave(''), null);
  assert.equal(decodeSave(c, x => x === 'mage'), null, '모르는 직업');
  assert.equal(decodeSave(encodeSave(JSON.stringify({ cls: 'knight', lv: 0 }))), null, '레벨 0');
  assert.equal(decodeSave(encodeSave('[1,2]')), null, '저장본 모양 아님');
});
test('긴 저장본도(가방 가득) 코드로 옮겨짐', () => {
  const big = JSON.stringify({ cls: 'mage', lv: 60, gear: Array.from({ length: 3000 }, (_, i) => ({ id: 'ring' + i, e: i % 10, g: 2 })) });
  assert.equal(decodeSave(encodeSave(big))?.json, big);
});
test('설정에 저장 옮기기 메뉴와 현재 슬롯 덮어쓰기 확인이 있음', async () => {
  const { readFileSync } = await import('node:fs'), m = readFileSync('src/main.ts', 'utf8'), s = readFileSync('src/game/state.ts', 'utf8');
  assert.match(m, /data-v="xfer"/); assert.match(m, /한 번 더 눌러 덮어쓰기/);
  assert.match(s, /export function importSave[\s\S]{0,200}if \(!d\) return false/, '틀린 코드면 저장을 건드리지 않음');
});
