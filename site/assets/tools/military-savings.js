(function () {
  const form = document.getElementById('tool-form');
  const { militarySavings } = window.ToolLogic;
  const ERRORS = {
    invalid_amount: 'errorInvalidAmount',
    over_limit: 'errorOverLimit',
    invalid_months: 'errorInvalidMonths',
    invalid_rate: 'errorInvalidRate',
  };

  function won(value) {
    return ToolUI.label('wonFormat').replace('{n}', ToolUI.fmt(value));
  }

  function update() {
    const monthly = ToolUI.num('monthly');
    const months = ToolUI.num('months');
    const rate = ToolUI.num('rate');
    ToolUI.clearErrors(form);
    ToolUI.clearOutputs(form);
    if (monthly === null || months === null || rate === null) return;

    const result = militarySavings({ monthly, months, ratePercent: rate, matchPercent: 100 });
    if (result.error) {
      ToolUI.showError(form, ERRORS[result.error] || 'errorInvalidAmount');
      return;
    }
    ToolUI.setOutput('total', won(result.total));
    ToolUI.setOutput('principal', won(result.principal));
    ToolUI.setOutput('interest', won(result.interest));
    ToolUI.setOutput('matching', won(result.matching));
  }

  ToolUI.bindAmount('monthly');
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  update();
})();
