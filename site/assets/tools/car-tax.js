(function () {
  const form = document.getElementById('tool-form');
  const { carTax } = window.ToolLogic;
  const ccField = document.getElementById('cc').closest('.field');

  function won(value) {
    return ToolUI.label('wonFormat').replace('{n}', ToolUI.fmt(value));
  }

  function years(value) {
    return ToolUI.label('yearsFormat').replace('{n}', value);
  }

  function update() {
    const fuel = document.getElementById('fuel').value;
    const cc = ToolUI.num('cc');
    const registered = document.getElementById('registered').value;
    const year = Number(document.getElementById('year').value);
    ccField.hidden = fuel === 'electric';
    ToolUI.clearErrors(form);
    ToolUI.clearOutputs(form);
    if (!registered || (fuel === 'engine' && cc === null)) return;

    const result = carTax({ fuel, cc, registered, year });
    if (result.error) {
      ToolUI.showError(form, result.error === 'invalid_cc' ? 'errorInvalidCc' : 'errorInvalidDate');
      return;
    }
    ToolUI.setOutput('annualTotal', won(result.annualTotal));
    if (result.juneLump) {
      ToolUI.setOutput('firstHalf', ToolUI.label('juneLumpFormat').replace('{amount}', won(result.juneLump.total)));
      ToolUI.setOutput('secondHalf', ToolUI.label('paidInJune'));
    } else {
      ToolUI.setOutput('firstHalf', won(result.firstHalf.total));
      ToolUI.setOutput('secondHalf', won(result.secondHalf.total));
    }
    ToolUI.setOutput('prepay', won(result.prepay.total));
    ToolUI.setOutput(
      'age',
      result.ageFirst === result.ageSecond
        ? years(result.ageFirst)
        : ToolUI.label('agePairFormat').replace('{first}', years(result.ageFirst)).replace('{second}', years(result.ageSecond))
    );
    ToolUI.setOutput(
      'breakdown',
      ToolUI.label('breakdownFormat').replace('{tax}', won(result.annualTax)).replace('{education}', won(result.annualEducation))
    );
  }

  ToolUI.bindAmount('cc');
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  update();
})();
