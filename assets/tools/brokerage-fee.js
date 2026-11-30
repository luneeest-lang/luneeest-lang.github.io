(function () {
  const form = document.getElementById('tool-form');
  const { brokerageFee } = window.ToolLogic;
  const rentField = document.getElementById('rent').closest('.field');

  function won(value) {
    return ToolUI.label('wonFormat').replace('{n}', ToolUI.fmt(value));
  }

  function update() {
    const deal = document.getElementById('deal').value;
    const property = document.getElementById('property').value;
    const amount = ToolUI.num('amount');
    const rent = ToolUI.num('rent');
    rentField.hidden = deal !== 'monthly';
    ToolUI.clearErrors(form);
    ToolUI.clearOutputs(form);
    if (amount === null) return;

    const result = brokerageFee({ deal, property, amount, rent: deal === 'monthly' ? (rent === null ? 0 : rent) : 0 });
    if (result.error) {
      ToolUI.showError(form, result.error === 'invalid_rent' ? 'errorInvalidRent' : 'errorInvalidAmount');
      return;
    }
    const rate = `${ToolUI.fmtMoney(result.ratePercent, 1)}%`;
    ToolUI.setOutput('fee', won(result.fee));
    ToolUI.setOutput('rate', result.cap !== null ? ToolUI.label('rateCapFormat').replace('{rate}', rate).replace('{cap}', won(result.cap)) : rate);
    ToolUI.setOutput('base', won(result.base));
    ToolUI.setOutput('feeWithVat', won(result.feeWithVat));
  }

  ToolUI.bindAmount('amount');
  ToolUI.bindAmount('rent');
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  update();
})();
