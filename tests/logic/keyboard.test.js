const { test } = require('node:test');
const assert = require('node:assert/strict');
const { keyboardConvert } = require('../../src/logic/text');

const toKo = (text) => keyboardConvert(text, 'toKo').result;
const toEn = (text) => keyboardConvert(text, 'toEn').result;

test('영문 자판으로 친 글을 한글로 바꾼다', () => {
  assert.equal(toKo('dkssud'), '안녕');
  assert.equal(toKo('gksrmf'), '한글');
  assert.equal(toKo('dkssudgktpdy'), '안녕하세요');
});

test('겹받침과 받침 넘김을 처리한다', () => {
  assert.equal(toKo('rkqt'), '값');
  assert.equal(toKo('rkqtdl'), '값이');
  assert.equal(toKo('rkqtl'), '갑시');
  assert.equal(toKo('dlfrdj'), '읽어');
});

test('겹모음과 Shift 된소리를 처리한다', () => {
  assert.equal(toKo('ghkdlxld'), '화이팅');
  assert.equal(toKo('dhodl'), '왜이');
  assert.equal(toKo('Tkfkd'), '싸랑');
  assert.equal(toKo('dmlwk'), '의자');
});

test('자음만 있거나 한글 자판에 없는 글자는 그대로 둔다', () => {
  assert.equal(toKo('zzz'), 'ㅋㅋㅋ');
  assert.equal(toKo('rk rk!'), '가 가!');
  assert.equal(toKo('123'), '123');
});

test('Shift 자리가 따로 없는 대문자는 소문자처럼 본다', () => {
  assert.equal(toKo('DKSSUD'), '안녕');
});

test('한글을 영문 자판 글자로 바꾼다', () => {
  assert.equal(toEn('안녕'), 'dkssud');
  assert.equal(toEn('값'), 'rkqt');
  assert.equal(toEn('쌀'), 'Tkf');
  assert.equal(toEn('화이팅'), 'ghkdlxld');
  assert.equal(toEn('ㅋㅋ ok'), 'zz ok');
});

test('자동 모드는 한글이 있으면 영문으로, 없으면 한글로 바꾼다', () => {
  assert.deepEqual(keyboardConvert('dkssud', 'auto'), { result: '안녕', direction: 'toKo' });
  assert.deepEqual(keyboardConvert('안녕', 'auto'), { result: 'dkssud', direction: 'toEn' });
});

test('두 방향 변환은 서로 되돌린다', () => {
  for (const word of ['안녕하세요', '값어치', '뭘', '괜찮아', '삶']) {
    assert.equal(toKo(toEn(word)), word, word);
  }
});
