const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseDuration, parseClock, hoursToDays, sumDurations, workDuration } = require('../../src/logic/units');

test('시간 길이는 "시:분" 또는 소수 시간으로 읽고 분으로 돌려준다', () => {
  assert.equal(parseDuration('8:30'), 510);
  assert.equal(parseDuration('7:05'), 425);
  assert.equal(parseDuration('8.5'), 510);
  assert.equal(parseDuration('10'), 600);
  assert.equal(parseDuration(' 1,000 '), 60000);
  assert.equal(parseDuration('0:45'), 45);
  assert.ok(Number.isNaN(parseDuration('8:60')));
  assert.ok(Number.isNaN(parseDuration('abc')));
  assert.ok(Number.isNaN(parseDuration('-2')));
  assert.equal(parseDuration(''), null);
});

test('시각은 "시:분" 또는 네 자리 숫자로 읽는다', () => {
  assert.equal(parseClock('09:00'), 540);
  assert.equal(parseClock('9:00'), 540);
  assert.equal(parseClock('1830'), 1110);
  assert.equal(parseClock('0:00'), 0);
  assert.equal(parseClock('24:00'), 1440);
  assert.ok(Number.isNaN(parseClock('25:00')));
  assert.ok(Number.isNaN(parseClock('12:75')));
});

test('1000시간은 41일 16시간, 약 5.95주', () => {
  const r = hoursToDays({ hours: 1000 });
  assert.equal(r.error, null);
  assert.deepEqual([r.days, r.hours, r.minutes], [41, 16, 0]);
  assert.ok(Math.abs(r.decimalDays - 41.6667) < 1e-4);
  assert.ok(Math.abs(r.weeks - 5.9524) < 1e-4);
  assert.equal(r.totalMinutes, 60000);
});

test('소수 시간도 일·시간·분으로 나눈다', () => {
  const r = hoursToDays({ hours: 100.5 });
  assert.deepEqual([r.days, r.hours, r.minutes], [4, 4, 30]);
  assert.equal(hoursToDays({ hours: 0 }).error, 'invalid_value');
  assert.equal(hoursToDays({ hours: NaN }).error, 'invalid_value');
});

test('여러 줄의 시간을 더한다 (빈 줄은 건너뜀)', () => {
  const r = sumDurations({ text: '8:30\n7:45\n\n9:00\n8\n6:15' });
  assert.equal(r.error, null);
  assert.equal(r.totalMinutes, 2370);
  assert.equal(r.count, 5);
  assert.deepEqual([r.hours, r.minutes], [39, 30]);
  assert.equal(r.decimalHours, 39.5);
});

test('읽을 수 없는 줄이 있으면 몇 번째 줄인지 알려 준다', () => {
  const r = sumDurations({ text: '8:30\n7시간\n9:00' });
  assert.equal(r.error, 'invalid_line');
  assert.equal(r.line, 2);
  assert.equal(sumDurations({ text: '  \n ' }).error, 'empty');
});

test('출근·퇴근 시각과 휴게시간으로 일한 시간을 구한다', () => {
  const r = workDuration({ start: '09:00', end: '18:30', breakMinutes: 60 });
  assert.equal(r.error, null);
  assert.equal(r.spanMinutes, 570);
  assert.equal(r.workMinutes, 510);
  assert.equal(r.overnight, false);
  assert.deepEqual([r.hours, r.minutes], [8, 30]);
  assert.equal(r.decimalHours, 8.5);
});

test('퇴근이 출근보다 이르면 다음 날 퇴근으로 본다', () => {
  const r = workDuration({ start: '22:00', end: '06:00', breakMinutes: 0 });
  assert.equal(r.workMinutes, 480);
  assert.equal(r.overnight, true);
});

test('시각이 잘못됐거나 휴게시간이 너무 길면 오류', () => {
  assert.equal(workDuration({ start: '9시', end: '18:00', breakMinutes: 0 }).error, 'invalid_time');
  assert.equal(workDuration({ start: '09:00', end: '10:00', breakMinutes: 60 }).error, 'break_too_long');
  assert.equal(workDuration({ start: '09:00', end: '18:00', breakMinutes: -10 }).error, 'invalid_break');
  assert.equal(workDuration({ start: '09:00', end: '09:00', breakMinutes: 0 }).error, 'same_time');
});
