const { test } = require('node:test');
const assert = require('node:assert/strict');
const { qrCode, reedSolomon, formatBits, versionBits, MAX_BYTES } = require('../../src/logic/qr');

test('리드-솔로몬 오류 정정 코드가 QR 표준 예시와 같다', () => {
  // ISO/IEC 18004 example: "01234567", version 1-M.
  const data = [0x10, 0x20, 0x0c, 0x56, 0x61, 0x80, 0xec, 0x11, 0xec, 0x11, 0xec, 0x11, 0xec, 0x11, 0xec, 0x11];
  assert.deepEqual(reedSolomon(data, 10), [0xa5, 0x24, 0xd4, 0xc1, 0xed, 0x36, 0xc7, 0x87, 0x2c, 0x55]);
});

test('형식 정보 비트가 표준 값과 같다 (오류 정정 M)', () => {
  assert.equal(formatBits(0), 0b101010000010010);
  assert.equal(formatBits(1), 0b101000100100101);
  assert.equal(formatBits(4), 0b100010111111001);
  assert.equal(formatBits(7), 0b100101010100000);
});

test('짧은 주소는 가장 작은 버전으로 만든다', () => {
  const qr = qrCode('https://moatool.com');
  assert.equal(qr.version, 2);
  assert.equal(qr.size, 25);
  assert.equal(qr.modules.length, 25);
  assert.ok(qr.modules.every((row) => row.length === 25));
});

test('세 모서리에 위치 찾기 무늬가 있다', () => {
  const { modules, size } = qrCode('hello');
  for (const [x0, y0] of [[0, 0], [size - 7, 0], [0, size - 7]]) {
    for (let i = 0; i < 7; i += 1) {
      assert.equal(modules[y0][x0 + i], true);
      assert.equal(modules[y0 + 6][x0 + i], true);
      assert.equal(modules[y0 + i][x0], true);
    }
    assert.equal(modules[y0 + 1][x0 + 1], false);
    assert.equal(modules[y0 + 3][x0 + 3], true);
  }
  for (let i = 8; i < size - 8; i += 1) assert.equal(modules[6][i], i % 2 === 0);
  assert.equal(modules[size - 8][8], true);
});

test('한글도 UTF-8로 담고, 너무 길면 오류를 낸다', () => {
  assert.ok(qrCode('모아툴 무료 계산기').version >= 1);
  assert.equal(qrCode('a'.repeat(MAX_BYTES)).version, 10);
  assert.throws(() => qrCode('a'.repeat(MAX_BYTES + 1)), { message: 'too_long' });
  assert.throws(() => qrCode(''), { message: 'empty' });
});

test('버전 7 이상은 버전 정보를 넣는다', () => {
  const qr = qrCode('a'.repeat(120));
  assert.ok(qr.version >= 7);
  // Version 7 info is 000111110010010100; bit 0 sits at (x=0, y=size-11).
  if (qr.version === 7) {
    assert.equal(qr.modules[qr.size - 11][0], false);
    assert.equal(qr.modules[0][qr.size - 11], false);
  }
});

test('버전 정보 비트가 표준 표와 같다', () => {
  assert.equal(versionBits(7), 0x07c94);
  assert.equal(versionBits(8), 0x085bc);
  assert.equal(versionBits(9), 0x09a99);
  assert.equal(versionBits(10), 0x0a4d3);
});
