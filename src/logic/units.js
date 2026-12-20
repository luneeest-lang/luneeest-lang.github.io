// 1 pyeong is a square 6 ja on each side, and 1 ja is 10/33 m, so 1 pyeong = 400/121 m².
const SQM_PER_PYEONG = 400 / 121;

function convertArea({ mode, value }) {
  if (!Number.isFinite(value) || value <= 0) {
    return { error: 'invalid_value' };
  }
  if (mode === 'pyeongToSqm') {
    return { error: null, result: value * SQM_PER_PYEONG };
  }
  if (mode === 'sqmToPyeong') {
    return { error: null, result: (value * 121) / 400 };
  }
  return { error: 'invalid_mode' };
}

function percentCalc({ mode, a, b }) {
  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    return { error: 'invalid_value' };
  }
  if (mode === 'percentOf') {
    return { error: null, result: (a * b) / 100 };
  }
  if (mode === 'whatPercent') {
    if (b === 0) return { error: 'divide_by_zero' };
    return { error: null, result: (a / b) * 100 };
  }
  if (mode === 'change') {
    if (a === 0) return { error: 'divide_by_zero' };
    return { error: null, result: ((b - a) / a) * 100 };
  }
  if (mode === 'applyChange') {
    return { error: null, result: a * (1 + b / 100) };
  }
  return { error: 'invalid_mode' };
}

// Durations: "8:30" (hours:minutes) or decimal hours such as "8.5" or "1,000".
// Returns whole minutes, null for an empty value, NaN when it cannot be read.
function parseDuration(raw) {
  const text = String(raw).replace(/,/g, '').trim();
  if (text === '') return null;
  const clock = text.match(/^(\d+):([0-5]\d)$/);
  if (clock) return Number(clock[1]) * 60 + Number(clock[2]);
  if (/^\d+(\.\d+)?$/.test(text)) return Math.round(Number(text) * 60);
  return NaN;
}

// Clock times: "9:00", "09:00" or "0900". 24:00 is allowed as the end of a day.
function parseClock(raw) {
  const text = String(raw).trim();
  if (text === '') return null;
  const match = text.match(/^(\d{1,2}):(\d{2})$/) || text.match(/^(\d{2})(\d{2})$/);
  if (!match) return NaN;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (m > 59 || h > 24 || (h === 24 && m > 0)) return NaN;
  return h * 60 + m;
}

function splitMinutes(total) {
  return { days: Math.floor(total / 1440), hoursOfDay: Math.floor((total % 1440) / 60), minutes: total % 60 };
}

function hoursToDays({ hours }) {
  if (!Number.isFinite(hours) || hours <= 0) return { error: 'invalid_value' };
  const totalMinutes = Math.round(hours * 60);
  const parts = splitMinutes(totalMinutes);
  return {
    error: null,
    totalMinutes,
    days: parts.days,
    hours: parts.hoursOfDay,
    minutes: parts.minutes,
    decimalDays: totalMinutes / 1440,
    weeks: totalMinutes / 10080,
  };
}

// Adds one duration per line; blank lines are skipped.
function sumDurations({ text }) {
  const lines = String(text).split(/\r?\n/);
  let totalMinutes = 0;
  let count = 0;
  for (let i = 0; i < lines.length; i += 1) {
    const minutes = parseDuration(lines[i]);
    if (minutes === null) continue;
    if (Number.isNaN(minutes)) return { error: 'invalid_line', line: i + 1 };
    totalMinutes += minutes;
    count += 1;
  }
  if (count === 0) return { error: 'empty' };
  const parts = splitMinutes(totalMinutes);
  return {
    error: null,
    count,
    totalMinutes,
    hours: Math.floor(totalMinutes / 60),
    minutes: totalMinutes % 60,
    days: parts.days,
    hoursOfDay: parts.hoursOfDay,
    decimalHours: totalMinutes / 60,
  };
}

// Time between a start and an end clock time, minus a break. An end earlier than
// the start is read as the next day (a night shift).
function workDuration({ start, end, breakMinutes }) {
  const s = parseClock(start);
  const e = parseClock(end);
  if (s === null || e === null || Number.isNaN(s) || Number.isNaN(e)) return { error: 'invalid_time' };
  if (!Number.isFinite(breakMinutes) || breakMinutes < 0) return { error: 'invalid_break' };
  if (s === e || (s === 0 && e === 1440) || (s === 1440 && e === 0)) return { error: 'same_time' };
  const overnight = e < s;
  const spanMinutes = overnight ? e + 1440 - s : e - s;
  if (breakMinutes >= spanMinutes) return { error: 'break_too_long' };
  const workMinutes = spanMinutes - Math.round(breakMinutes);
  return {
    error: null,
    overnight,
    spanMinutes,
    workMinutes,
    hours: Math.floor(workMinutes / 60),
    minutes: workMinutes % 60,
    decimalHours: workMinutes / 60,
  };
}

const api = { convertArea, percentCalc, parseDuration, parseClock, hoursToDays, sumDurations, workDuration };
if (typeof module !== 'undefined') module.exports = api;
if (typeof window !== 'undefined') window.ToolLogic = Object.assign(window.ToolLogic || {}, api);
