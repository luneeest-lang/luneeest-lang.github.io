(function () {
  const form = document.getElementById('tool-form');
  const { parentalLeavePay } = window.ToolLogic;

  function won(value) {
    return ToolUI.label('wonFormat').replace('{n}', ToolUI.fmt(value));
  }

  function update() {
    const monthlyWage = ToolUI.num('monthlyWage');
    const months = ToolUI.num('months');
    const type = document.getElementById('type').value;
    ToolUI.clearErrors(form);
    ToolUI.clearOutputs(form);
    if (monthlyWage === null || months === null) return;

    const result = parentalLeavePay({ monthlyWage, months, type });
    if (result.error) {
      ToolUI.showError(form, result.error === 'invalid_months' ? 'errorInvalidMonths' : 'errorInvalidWage');
      return;
    }
    const segment = ToolUI.label('segmentFormat');
    const breakdown = result.segments
      .map((s) =>
        segment
          .replace('{range}', s.from === s.to ? String(s.from) : `${s.from}${ToolUI.label('rangeSep')}${s.to}`)
          .replace('{amount}', won(s.amount))
      )
      .join(' · ');
    ToolUI.setOutput('total', won(result.total));
    ToolUI.setOutput('breakdown', breakdown);
    ToolUI.setOutput('average', won(Math.round(result.total / months)));
    if (type === 'both' && months > 6) ToolUI.showError(form, 'noticeBothOver6');
    else if (months > 12) ToolUI.showError(form, 'noticeOver12');
  }

  ToolUI.bindAmount('monthlyWage');
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  update();
})();
