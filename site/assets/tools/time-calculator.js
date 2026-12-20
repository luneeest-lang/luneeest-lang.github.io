(function () {
  const form = document.getElementById('tool-form');
  const { parseDuration, hoursToDays, sumDurations, workDuration } = window.ToolLogic;
  const FIELDS = { toDays: ['hours'], sum: ['durations'], work: ['start', 'end', 'breakMinutes'] };

  function n(value, digits) {
    return new Intl.NumberFormat(document.documentElement.lang, { maximumFractionDigits: digits || 0 }).format(value);
  }

  function pick(value, oneKey, manyKey) {
    return ToolUI.label(value === 1 ? oneKey : manyKey).replace('{n}', n(value));
  }

  // "41일 16시간", "39시간 30분": days are shown only when asked for.
  function parts(totalMinutes, withDays) {
    const days = withDays ? Math.floor(totalMinutes / 1440) : 0;
    const hours = Math.floor((totalMinutes - days * 1440) / 60);
    const minutes = totalMinutes % 60;
    const out = [];
    if (days) out.push(pick(days, 'dayOne', 'dayMany'));
    if (hours || (!days && !minutes)) out.push(pick(hours, 'hourOne', 'hourMany'));
    if (minutes) out.push(pick(minutes, 'minuteOne', 'minuteMany'));
    return out.join(' ');
  }

  function fill(key, value) {
    return ToolUI.label(key).replace('{n}', value);
  }

  function showFields(mode) {
    Object.entries(FIELDS).forEach(([key, ids]) => {
      ids.forEach((id) => {
        document.getElementById(id).closest('.field').hidden = key !== mode;
      });
    });
  }

  function fail(key, line) {
    ToolUI.clearOutputs(form);
    ToolUI.showError(form, key);
    if (line) {
      const el = form.querySelector('[data-error="errorInvalidLine"]');
      el.textContent = fill('errorInvalidLine', line);
    }
  }

  function update() {
    const mode = document.getElementById('mode').value;
    showFields(mode);

    if (mode === 'toDays') {
      const minutes = parseDuration(document.getElementById('hours').value);
      if (minutes === null) {
        ToolUI.clearErrors(form);
        ToolUI.clearOutputs(form);
        return;
      }
      const r = hoursToDays({ hours: minutes / 60 });
      if (Number.isNaN(minutes) || r.error) return fail('errorInvalidHours');
      ToolUI.clearErrors(form);
      ToolUI.setOutput('result', parts(r.totalMinutes, true));
      ToolUI.setOutput('decimal', fill('decimalDaysFormat', n(r.decimalDays, 2)) + ' · ' + fill('weeksFormat', n(r.weeks, 2)));
      ToolUI.setOutput('extra', fill('totalMinutesFormat', n(r.totalMinutes)));
      return;
    }

    if (mode === 'sum') {
      const r = sumDurations({ text: document.getElementById('durations').value });
      if (r.error === 'empty') {
        ToolUI.clearErrors(form);
        ToolUI.clearOutputs(form);
        return;
      }
      if (r.error) return fail('errorInvalidLine', r.line);
      ToolUI.clearErrors(form);
      ToolUI.setOutput('result', parts(r.totalMinutes, false));
      ToolUI.setOutput('decimal', fill('decimalHoursFormat', n(r.decimalHours, 2)));
      ToolUI.setOutput('extra', fill('countFormat', n(r.count)) + (r.totalMinutes >= 1440 ? ' · ' + parts(r.totalMinutes, true) : ''));
      return;
    }

    const start = document.getElementById('start').value;
    const end = document.getElementById('end').value;
    if (!start.trim() || !end.trim()) {
      ToolUI.clearErrors(form);
      ToolUI.clearOutputs(form);
      return;
    }
    const rawBreak = document.getElementById('breakMinutes').value.trim();
    const breakMinutes = rawBreak === '' ? 0 : Number(rawBreak.replace(/,/g, ''));
    const r = workDuration({ start, end, breakMinutes });
    if (r.error) {
      const key = { invalid_time: 'errorInvalidTime', invalid_break: 'errorInvalidBreak', break_too_long: 'errorBreakTooLong', same_time: 'errorSameTime' }[r.error];
      return fail(key);
    }
    ToolUI.clearErrors(form);
    ToolUI.setOutput('result', parts(r.workMinutes, false));
    ToolUI.setOutput('decimal', fill('decimalHoursFormat', n(r.decimalHours, 2)));
    ToolUI.setOutput('extra', fill('spanFormat', parts(r.spanMinutes, false)) + (r.overnight ? ' · ' + ToolUI.label('overnightNote') : ''));
  }

  form.addEventListener('input', update);
  form.addEventListener('change', update);
  update();
})();
