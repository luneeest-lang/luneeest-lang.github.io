(function () {
  const form = document.getElementById('tool-form');
  const { takeHomePay } = window.ToolLogic;
  const ERRORS = {
    invalid_salary: 'errorInvalidSalary',
    invalid_non_taxable: 'errorInvalidNonTaxable',
    invalid_family: 'errorInvalidFamily',
    invalid_children: 'errorInvalidChildren',
  };
  const AMOUNTS = ['annualNet', 'totalDeduction', 'pension', 'health', 'longTermCare', 'employment', 'incomeTax', 'localTax'];

  const bars = document.getElementById('deduction-bars');

  // One stacked bar: take-home share of gross pay against deductions.
  function drawBars(result) {
    if (!bars || !result.monthlyGross) return;
    const net = Math.max(0, Math.min(100, (result.monthlyNet / result.monthlyGross) * 100));
    const fmt = (value) => ToolUI.fmtMoney(value, 1);
    bars.textContent = '';
    const track = document.createElement('div');
    track.className = 'bar-track';
    const fill = document.createElement('div');
    fill.className = 'bar-fill';
    fill.style.width = `${net}%`;
    track.appendChild(fill);
    const legend = document.createElement('div');
    legend.className = 'bar-legend';
    const left = document.createElement('span');
    left.textContent = ToolUI.label('barNetFormat').replace('{p}', fmt(net));
    const right = document.createElement('span');
    right.textContent = ToolUI.label('barDeductionFormat').replace('{p}', fmt(100 - net));
    legend.append(left, right);
    bars.append(track, legend);
    bars.hidden = false;
  }

  function won(value) {
    return ToolUI.label('wonFormat').replace('{n}', ToolUI.fmt(value));
  }

  function update() {
    const annualSalary = ToolUI.num('annualSalary');
    if (annualSalary === null) {
      ToolUI.clearErrors(form);
      ToolUI.clearOutputs(form);
      if (bars) bars.hidden = true;
      return;
    }

    const result = takeHomePay({
      annualSalary,
      monthlyNonTaxable: ToolUI.num('nonTaxable') ?? 0,
      family: ToolUI.num('family') ?? 1,
      children: ToolUI.num('children') ?? 0,
    });
    if (result.error) {
      ToolUI.clearOutputs(form);
      ToolUI.showError(form, ERRORS[result.error]);
      if (bars) bars.hidden = true;
      return;
    }

    ToolUI.clearErrors(form);
    ToolUI.setOutput('monthlyNet', won(result.monthlyNet));
    for (const id of AMOUNTS) {
      ToolUI.setOutput(id, won(result[id]));
    }
    drawBars(result);
  }

  ToolUI.bindAmount('annualSalary');
  ToolUI.bindAmount('nonTaxable');
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  update();
})();
