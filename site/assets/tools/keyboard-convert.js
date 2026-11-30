(function () {
  const form = document.getElementById('tool-form');
  const { keyboardConvert } = window.ToolLogic;

  function update() {
    const text = document.getElementById('text').value;
    const mode = document.getElementById('mode').value;
    const { result, direction } = keyboardConvert(text, mode);
    ToolUI.setOutput('output', result);
    ToolUI.setOutput('direction', text ? ToolUI.label(direction === 'toKo' ? 'directionToKo' : 'directionToEn') : '');
  }

  form.addEventListener('input', update);
  form.addEventListener('change', update);
  update();
})();
