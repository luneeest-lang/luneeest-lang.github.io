(function () {
  const form = document.getElementById('tool-form');
  const { weeklyHolidayPay } = window.ToolLogic;
  const ERRORS = {
    invalid_wage: 'errorInvalidWage',
    invalid_days: 'errorInvalidDays',
    invalid_hours: 'errorInvalidHours',
    over_40: 'errorOver40',
  };

  function won(value) {
    return ToolUI.label('wonFormat').replace('{n}', ToolUI.fmt(value));
  }

  function update() {
    const hourly = ToolUI.num('hourly');
    const daysPerWeek = ToolUI.num('daysPerWeek');
    const hoursPerDay = ToolUI.num('hoursPerDay');
    ToolUI.clearErrors(form);
    ToolUI.clearOutputs(form);
    if (hourly === null || daysPerWeek === null || hoursPerDay === null) return;

    const result = weeklyHolidayPay({ hourly, daysPerWeek, hoursPerDay });
    if (result.error) {
      ToolUI.showError(form, ERRORS[result.error] || 'errorInvalidWage');
      return;
    }
    const hours = ToolUI.label('hoursFormat').replace('{n}', ToolUI.fmtMoney(result.holidayHours, result.holidayHours % 1 ? 1 : 0));
    ToolUI.setOutput('weeklyHolidayPay', won(result.weeklyHolidayPay));
    ToolUI.setOutput('holidayHours', hours);
    ToolUI.setOutput('monthlyHolidayPay', won(result.monthlyHolidayPay));
    ToolUI.setOutput('monthlyPay', won(result.monthlyPay));
    if (!result.eligible) ToolUI.showError(form, 'noticeUnder15');
  }

  ToolUI.bindAmount('hourly');
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  update();
})();
